import assert from "node:assert/strict";
import { test } from "./helpers/test";
import { act, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { click, flush, press, setup } from "./helpers/dom";
import { HistoryGrouped } from "../src/components/ui/history-grouped";
import { AgentPanel } from "../src/components/ui/agent/agent-panel";
import { AgentWelcome } from "../src/components/ui/agent/agent-welcome";
import { AgentTree, AgentLanes, TraceWaterfall } from "../src/components/ui/agent/agent-observe";
import { Composer, ComposerAction, ComposerHeader, ComposerModelMenu } from "../src/components/ui/agent/composer";
import { RunProgress } from "../src/components/ui/agent/agent-run";
import { ThinkingTrace } from "../src/components/ui/agent/thinking-trace";
import { Citation } from "../src/components/ui/agent/cited-answer";
import { AgentFlowchart } from "../src/components/ui/agent/agent-flowchart";
import { AgentDiffTable } from "../src/components/ui/agent/agent-diff-table";
import { InsightCards } from "../src/components/ui/agent/insight-cards";
import { RecommendationCard } from "../src/components/ui/agent/recommendation-card";
import { InlineDiff } from "../src/components/ui/agent/inline-diff";

test("AgentPanel enters from the launcher and Escape returns focus without losing host text", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  window.HTMLElement.prototype.scrollTo = () => {};
  const previous = globalThis.matchMedia;
  globalThis.matchMedia = window.matchMedia;
  t.after(() => { globalThis.matchMedia = previous; });
  function Host() {
    const [open, setOpen] = useState(false);
    return <AgentPanel title="Workspace" open={open} onOpenChange={setOpen}
      empty={<AgentWelcome title="Hello" footer="Choose an action" />} composer={<input value="Draft" readOnly />} />;
  }
  await act(async () => root.render(<Host />));
  const launcher = () => document.querySelector<HTMLButtonElement>('[data-forge-agent="launcher"]')!;
  launcher().focus();
  await click(launcher());
  const panel = document.querySelector('[role="dialog"]')!;
  assert.match(panel.textContent!, /Hello.*Choose an action/);
  assert.ok(panel.contains(document.activeElement));
  await press(document.activeElement!, "Escape");
  assert.ok(!document.querySelector('[role="dialog"]'));
  assert.ok(document.activeElement === launcher());
});

test("Agent observations distinguish inspectable items from read-only metrics", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const picked: string[] = [];
  const render = (onSelect?: (id: string) => void) => act(async () => root.render(<>
    <AgentLanes lanes={[{ id: "a", name: "Docs" }]} now={200}
      blocks={[{ id: "job", laneId: "a", title: "Index", start: 100, status: "running" }]} onSelect={onSelect} />
    <TraceWaterfall spans={[{ id: "step", name: "Review", start: 0, kind: "tool", duration: 20 }]} onSelect={onSelect} />
    <AgentTree root={{ id: "child", name: "Writer", status: "done" }} onSelect={onSelect} />
  </>));
  const buttons = () => [...document.querySelectorAll("button")].filter(node => /Index|Review|Writer/.test(node.textContent!));
  await render(id => picked.push(id));
  assert.equal(buttons().length, 3);
  assert.equal(buttons()[0].style.left, "50%");
  for (const button of buttons()) await click(button);
  assert.deepEqual(picked, ["job", "step", "child"]);
  await render();
  assert.ok(buttons().every(button => button.disabled));
  assert.match(document.body.textContent!, /Index.*Review.*Writer/);
});

test("Composer model selection emits the ID and unavailable actions cannot take focus", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const picked: string[] = [];
  const render = (disabled: boolean) => act(async () => root.render(<Composer disabled={disabled} onSend={() => {}}>
    <ComposerHeader>Choose</ComposerHeader>
    <ComposerAction label="No callback" />
    <ComposerAction label="No suggestions" toggleQuickActions />
    <ComposerModelMenu label="Model" models={[{ id: "a", label: "Alpha" }, { id: "b", label: "Beta" }]} model="a" onModelChange={id => picked.push(id)} />
  </Composer>));
  await render(false);
  assert.match(document.body.textContent!, /Choose/);
  const trigger = () => [...document.querySelectorAll("button")].find(button => button.textContent?.includes("Alpha"))!;
  await click(trigger());
  const beta = [...document.querySelectorAll('[role^="menuitem"]')].find(row => row.textContent?.includes("Beta"))!;
  await click(beta);
  assert.deepEqual(picked, ["b"]);
  assert.ok(!document.querySelector('button[aria-label="No callback"]:enabled'));
  assert.ok(!document.querySelector('button[aria-label="No suggestions"]:enabled'));
  await render(true);
  assert.ok(trigger().disabled);
});

test("Read-only history preserves item order and a single connector; empty runs have no placeholder", () => {
  const html = renderToStaticMarkup(<HistoryGrouped title="History" items={[
    { title: "Open", datetime: "Yesterday", description: "Text" },
    { title: "Close", variant: "badge", showDatetime: "bottom", datetime: "Today", tags: "Tag" },
  ]} />);
  assert.match(html, /Open.*Yesterday.*Text.*Close.*Tag.*Today/);
  assert.equal(html.match(/w-px flex-1/g)?.length, 1);
  assert.equal(renderToStaticMarkup(<RunProgress steps={[]} />), "");
  assert.match(renderToStaticMarkup(<RunProgress steps={[{ id: "one", title: "Upload", status: "failed" }]} />), /Upload/);
});

test("ThinkingTrace settles once, and citations respect explicit user activation", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  let calls = 0;
  const open = t.mock.method(window, "open", () => null);
  const render = () => act(async () => root.render(<>
    <ThinkingTrace settled rows={[{ primary: "Checked" }]} doneLabel="Done" onSettled={() => calls++} />
    <Citation locale="en" source={{ id: 2, title: "Guide", href: "/guide" }} />
  </>));
  await render();
  await render();
  await flush();
  assert.equal(calls, 1);
  assert.match(document.body.textContent!, /Done/);
  assert.equal(open.mock.callCount(), 0);
  await click(document.querySelector('[aria-label="Source 2: Guide"]')!);
  assert.deepEqual(open.mock.calls[0].arguments, ["/guide", "_blank", "noopener"]);
});

test("AgentDiffTable exposes row toggles to keyboards and applies exactly the chosen IDs", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const applied: string[][] = [];
  await act(async () => root.render(<AgentDiffTable title="Diff" columns={[{ key: "value", label: "Value" }]}
    rows={[{ id: "a", change: "add", cells: { value: "One" } }, { id: "b", change: "remove", cells: { value: "Two" } }]}
    onApply={ids => applied.push(ids)} />));
  const toggle = document.querySelector<HTMLButtonElement>("tbody button")!;
  assert.ok(toggle);
  toggle.focus();
  await click(toggle);
  assert.equal(toggle.getAttribute("aria-pressed"), "false");
  assert.ok(document.activeElement === toggle);
  await click([...document.querySelectorAll("button")].find(b => b.textContent?.includes("应用 1 项"))!);
  assert.deepEqual(applied, [["b"]]);
  assert.ok(!document.querySelector("tbody button:enabled"));
});

test("InlineDiff keeps browser shortcuts intact and Enter focuses the explicit decision", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  await act(async () => root.render(<InlineDiff segments={[{ type: "change", id: "a", before: "old", after: "new" }]} />));
  const target = document.querySelector<HTMLElement>('[role="button"]')!;
  await act(async () => target.focus());
  const select = new KeyboardEvent("keydown", { key: "a", ctrlKey: true, cancelable: true, bubbles: true });
  await act(async () => { target.dispatchEvent(select); });
  assert.ok(!select.defaultPrevented);
  await press(target, "Enter");
  assert.equal(document.activeElement?.getAttribute("aria-label"), "接受");
  await press(document.activeElement!, "Escape");
  assert.equal(document.activeElement, target);
  assert.equal(target.getAttribute("aria-expanded"), "false");
  await press(target, " ");
  assert.equal(document.activeElement?.getAttribute("aria-label"), "接受");
  await press(document.activeElement!, "r");
  assert.equal(document.activeElement, target);
  assert.match(target.getAttribute("aria-label")!, /已拒绝/);
});

test("InsightCards recovers from shrinking data and recommendations disable disconnected actions", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const cards = [{ id: "a", title: "First", body: "Line", prompt: "Explain" }, { id: "b", title: "Second", body: "Other" }];
  const render = (count: number) => act(async () => root.render(<>
    <InsightCards cards={cards.slice(0, count)} />
    <RecommendationCard title="Review" body="Notes" alternatives={[{ id: "b", label: "Choice" }]} />
  </>));
  await render(2);
  await click(document.querySelector('[aria-label="下一条洞察"]')!);
  assert.match(document.body.textContent!, /Second/);
  await render(1);
  assert.match(document.body.textContent!, /First/);
  assert.ok(!document.querySelector("button:enabled"));
});

test("workflow keyboard navigation and explicit edges select their actual destination", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const selected: string[] = [];
  const nodes = ["A", "B", "C"].map(id => ({ id, title: id, kind: "action" as const }));
  await act(async () => root.render(<AgentFlowchart nodes={nodes} onSelect={id => selected.push(id)}
    edges={[{ from: "A", to: "C", label: "direct" }, { from: "A", to: "missing" }]} />));
  const next = document.querySelectorAll("footer button");
  assert.equal(next.length, 1);
  assert.match(next[0].textContent!, /C/);
  await click(next[0]);
  const buttons = document.querySelectorAll("li button");
  assert.equal(document.activeElement, buttons[2]);
  await press(buttons[2], "ArrowUp");
  await press(buttons[1], "Home");
  assert.deepEqual(selected, ["C", "B", "A"]);
  assert.equal(buttons[0].getAttribute("aria-pressed"), "true");
});

test("newly supplied table changes are selected without reselecting excluded rows", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const render = (ids: string[]) => act(async () => root.render(<AgentDiffTable title="审核" columns={[{ key: "value", label: "Value" }]}
    rows={ids.map(id => ({ id, change: "add", cells: { value: id } }))} />));
  await render(["one"]);
  await click(document.querySelector("tbody button")!);
  await render(["one", "two"]);
  assert.deepEqual([...document.querySelectorAll("tbody button")].map(button => button.getAttribute("aria-pressed")), ["false", "true"]);
});

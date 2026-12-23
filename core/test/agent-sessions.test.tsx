import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ScheduledRuns, type RunAllocation } from "../src/components/ui/agent/scheduled-runs";
import { SelfReviewLoop } from "../src/components/ui/agent/self-review-loop";
import { ThreatModel, type ThreatFlow } from "../src/components/ui/agent/threat-model";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("ScheduledRuns respects capacity, supports keys, drag and cancellation and retains overflow", async () => {
  const env = setup();
  const changes: RunAllocation[][] = [];
  const tasks = [{ id: "a", label: "Report", detail: "Work", usage: 40 }, { id: "b", label: "Import", usage: 175 }];
  const card = () => document.querySelector<HTMLButtonElement>("[data-part='0']")!;
  const key = (key: string) => act(async () => { card().dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })); });
  try {
    await act(async () => env.root.render(<ScheduledRuns days={["Mon"]} hours={[7, 12]} locale="en" tasks={tasks}
      initial={[{ taskId: "a", session: -1, usage: 40 }, { taskId: "b", usage: 75, session: 0 }, { taskId: "b", usage: 100, session: -1 }]}
      onChange={value => changes.push(value)} />));
    await key("Enter");
    assert.match(card().textContent!, /Work/);
    for (const k of [" ", "ArrowDown", " "]) await key(k);
    assert.match(document.body.textContent!, /Not enough capacity/);
    for (const k of [" ", "ArrowRight", "Escape"]) await key(k);
    assert.equal(changes.length, 0);
    for (const k of [" ", "ArrowRight", "ArrowDown", " "]) await key(k);
    assert.equal(changes[0][0].session, 1);
    assert.equal(document.activeElement, card());
    assert.ok(document.querySelector<HTMLOptionElement>('option[value="0"]')!.disabled);
    const drag = async (node: Element, type: string) => act(async () => {
      const event = new window.Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { dataTransfer: { setData: () => undefined } });
      node.dispatchEvent(event);
    });
    await drag(card(), "dragstart");
    await drag(document.querySelector("[data-slot='-1']")!, "drop");
    assert.equal(changes[1][0].session, -1);
    await click(document.querySelector("button")!);
    assert.deepEqual(changes[2].map(part => [part.session, part.usage]), [[0, 40], [0, 60], [1, 100], [-1, 15]]);
    assert.match(renderToStaticMarkup(<ScheduledRuns tasks={tasks} days={["Mon"]} hours={[8, 9]} />), /role="alert"/);
  } finally { await env.cleanup(); }
});

test("ScheduledRuns filters by agent without freeing capacity and restores the manual plan", async () => {
  const env = setup();
  const tasks = [
    { id: "A", label: "Review", agent: "Codex", usage: 60 },
    { id: "B", label: "Ship", agent: "Claude Code", usage: 50 },
  ];
  const initial = [{ taskId: "A", usage: 60, session: 0 }, { taskId: "B", usage: 50, session: -1 }];
  const changes: RunAllocation[][] = [];
  try {
    await act(async () => env.root.render(<ScheduledRuns days={["周一"]} tasks={tasks} initial={initial} onChange={value => changes.push(value)} />));
    const agent = document.querySelector('[aria-label="Claude Code"]')!;
    await click(agent);
    assert.equal(agent.getAttribute("aria-pressed"), "true");
    assert.match(document.body.textContent!, /1 个任务/);
    assert.equal(document.querySelector('[data-part="0"]'), null);
    assert.equal(document.querySelector('[role="meter"]')!.getAttribute("aria-valuenow"), "60");
    await click(document.querySelector('[data-part="1"]')!);
    assert.ok(document.querySelector<HTMLOptionElement>('option[value="0"]')!.disabled);
    await click(agent);
    assert.match(document.body.textContent!, /2 个任务/);
    const mode = (text: string) => [...document.querySelectorAll("button")].find(button => button.textContent === text)!;
    await click(mode("自动排期"));
    assert.match(document.body.textContent!, /已全部排期/);
    await click(mode("手动"));
    assert.deepEqual(changes[1], initial);
  } finally { await env.cleanup(); }
});

test("SelfReviewLoop stops at first passing score, distinguishes limit from waiting", () => {
  const rounds = [45, 85, 95].map(score => ({ score, draft: "Draft " + score, critique: "Notes" }));
  const render = (limit: number, threshold: number) => renderToStaticMarkup(
    <SelfReviewLoop rounds={rounds} limit={limit} threshold={threshold} locale="en" motion="none" />);
  assert.match(render(3, 85), /Passed/);
  assert.doesNotMatch(render(3, 85), /Draft 95/);
  assert.match(render(2, 90), /Limit reached/);
  assert.match(render(4, 100), /Awaiting rewrite/);
  assert.match(render(0, 85), /role="alert"/);
});

test("SelfReviewLoop shows round deltas and lets readers inspect each draft without motion", async () => {
  const env = setup();
  const rounds = [58, 52, 91, 99].map(score => ({ score, draft: `稿件 ${score}`, critique: `意见 ${score}` }));
  try {
    await act(async () => env.root.render(<SelfReviewLoop title="项目周报" rounds={rounds} threshold={85} motion="none" />));
    assert.equal(document.querySelector('[role="status"]')?.textContent, "第 3 轮通过");
    assert.equal(document.querySelector('[class*="forge-review-turn"]'), null);
    const rows = document.querySelectorAll("details");
    assert.equal(rows.length, 3);
    assert.match(rows[1].textContent!, /意见 52.*-6/);
    assert.match(rows[2].textContent!, /意见 91.*\+39/);
    await click(rows[0].querySelector("summary")!);
    assert.ok(rows[0].open);
    assert.equal(rows[0].querySelector("p")?.textContent, "稿件 58");
    assert.doesNotMatch(document.body.textContent!, /稿件 99|意见 99/);
  } finally { await env.cleanup(); }
});

test("ThreatModel flags unredacted crossings even with encryption and lists both directions", async () => {
  const env = setup();
  const calls: string[] = [];
  const zones = [
    { id: "local", label: "Internal", nodes: [{ id: "agent", label: "Agent" }, { id: "db", label: "Store" }] },
    { id: "outside", label: "Vendor", nodes: [{ id: "model", label: "Model" }] },
  ];
  const flows: ThreatFlow[] = [
    { id: "read", from: "db", to: "agent", data: "Profile", encrypted: true, personalData: "raw" },
    { id: "send", from: "agent", to: "model", data: "Phone", encrypted: true, personalData: "raw" },
  ];
  const render = (flows: ThreatFlow[]) => act(async () => env.root.render(
    <ThreatModel locale="en" zones={zones} flows={flows} onMarkFixed={id => calls.push(id)} />));
  try {
    await render(flows);
    const picker = document.querySelector("select")!;
    await act(async () => {
      picker.value = "read";
      picker.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    assert.match(document.body.textContent!, /Same trust zone/);
    await click(document.querySelector('[aria-label*="Phone"]')!);
    assert.match(document.body.textContent!, /Open risks · 1/);
    assert.match(document.body.textContent!, /Redact personal data/);
    await click(document.querySelector("[aria-expanded]")!);
    assert.match(document.body.textContent!, /Store → Agent/);
    assert.match(document.body.textContent!, /Agent → Model/);
    await click(document.querySelector('[aria-label*="Phone"]')!);
    await click([...document.querySelectorAll("button")].find(button => button.textContent === "Mark fixed")!);
    assert.deepEqual(calls, ["send"]);
    await render([flows[0], { ...flows[1], fixed: true }]);
    assert.match(document.body.textContent!, /Marked fixed/);
    assert.match(document.body.textContent!, /Open risks · 0/);
    await render([{ ...flows[1], personalData: "redacted", encrypted: false }]);
    assert.match(document.body.textContent!, /Encrypt in transit/);
    await render([{ ...flows[1], to: "unknown" }]);
    assert.ok(document.querySelector('[role="alert"]'));
  } finally { await env.cleanup(); }
});

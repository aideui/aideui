import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RunningNow } from "../src/components/ui/agent/agent-ops";
import { RecommendationCard } from "../src/components/ui/agent/recommendation-card";
import { click, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("a fully paused queue remains reachable without inflating running counts", () => {
  const html = renderToStaticMarkup(<RunningNow tasks={[{ id: "t", title: "同步", status: "running", paused: true }]} />);
  assert.match(html, /1 个暂停/);
  assert.doesNotMatch(html, /运行中/);
});

test("compact recommendations close after selecting and support undo", async () => {
  const env = setup();
  try {
    const events: string[] = [];
    const render = (accepted: boolean) => act(async () => env.root.render(
      <RecommendationCard title="同步" body="说明" compact accepted={accepted}
        alternatives={[{ id: "full", label: "全量" }]} onSelectAlternative={id => events.push(id)}
        onAccept={() => events.push("accept")} onUndo={() => events.push("undo")} />
    ));
    await render(false);
    const details = document.querySelector("details")!;
    details.open = true;
    await click(details.querySelector("button")!);
    assert.equal(details.open, false);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "接受建议")!);
    await render(true);
    assert.equal(document.querySelector("details"), null);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "撤销")!);
    assert.deepEqual(events, ["full", "accept", "undo"]);
  } finally { await env.cleanup(); }
});

test("compact recommendation keeps actions available when collapsed and returns focus on Escape", async () => {
  const env = setup();
  try {
    const events: string[] = [];
    await act(async () => env.root.render(
      <RecommendationCard title="智能建议" body={<strong>增量同步</strong>} compact
        alternatives={[{ id: "incremental", label: "增量" }, { id: "full", label: "全量" }]}
        recommendedAlternativeId="incremental" selectedAlternativeId="full" onSelectAlternative={id => events.push(id)}
        onAccept={() => events.push("accept")} />
    ));
    const heading = document.querySelector("button[aria-controls]")!;
    const body = document.getElementById(heading.getAttribute("aria-controls")!)!;
    const details = document.querySelector("details")!;
    const summary = details.querySelector("summary")!;
    assert.match(heading.textContent!, /备选/);
    assert.match(details.querySelector('[role="radio"]')!.textContent!, /推荐/);
    await click(heading);
    assert.equal(heading.getAttribute("aria-expanded"), "false");
    assert.ok(body.hasAttribute("inert"));
    assert.equal(details.closest("[inert]"), null);
    const key = (node: Element, key: string) => act(async () => {
      node.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    });
    await key(summary, "ArrowDown");
    assert.ok(details.open);
    assert.equal(document.activeElement, details.querySelector('[aria-checked="true"]'));
    await key(document.activeElement!, "ArrowUp");
    assert.deepEqual(events, ["incremental"]);
    await key(document.activeElement!, "Escape");
    assert.equal(document.activeElement, summary);
    assert.equal(details.open, false);
    await click(heading);
    assert.equal(body.hasAttribute("inert"), false);
  } finally { await env.cleanup(); }
});

test("background tasks separate opening from pausing and keep the menu open on pause", async () => {
  const env = setup();
  try {
    const events: string[] = [];
    const render = (paused: boolean) => act(async () => env.root.render(
      <RunningNow defaultOpen tasks={[
        { id: "sync", title: "同步", status: "running", paused, step: 2, total: 4 },
        { id: "refund", title: "退款", status: "needs-you", step: 1, total: 3 },
      ]} onOpen={id => events.push(id)} onPausedChange={(id, value) => events.push(id + ":" + value)} />
    ));
    await render(false);
    assert.ok(document.querySelector('[aria-label="打开 退款"]'));
    assert.equal(document.querySelector('[aria-label="暂停 退款"]'), null);
    await click(document.querySelector('[aria-label="暂停 同步"]')!);
    assert.deepEqual(events, ["sync:true"]);
    assert.ok(document.querySelector('[role="menu"]'));
    await render(true);
    await click(document.querySelector('[aria-label="继续 同步"]')!);
    await click(document.querySelector('[aria-label="同步 · 已暂停 · 2/4"]')!);
    assert.deepEqual(events, ["sync:true", "sync:false", "sync"]);
    assert.equal(document.querySelector('[aria-expanded="true"]'), null);
  } finally {
    await env.cleanup();
  }
});

test("read-only background tasks describe progress without offering unavailable actions", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(
      <RunningNow defaultOpen locale="en" tasks={[
        { id: "sync", title: "Sync", status: "running", step: 0, total: 6 },
        { id: "done", title: "Archived", status: "done" },
      ]} />
    ));
    const items = document.querySelectorAll('[role="menuitem"]');
    assert.equal(items.length, 1);
    assert.equal(items[0].getAttribute("aria-disabled"), "true");
    assert.equal(items[0].getAttribute("aria-label"), "Sync · Running · 0/6");
  } finally {
    await env.cleanup();
  }
});

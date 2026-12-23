import assert from "node:assert/strict";
import { act, useState } from "react";
import { DelegateBoard, type DelegateTask } from "../src/components/ui/agent/delegate-board";
import { FanOutGrid } from "../src/components/ui/agent/fan-out-grid";
import { HandoffRelay } from "../src/components/ui/agent/handoff-relay";
import { HandoffSwimlanes } from "../src/components/ui/agent/handoff-swimlanes";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(b => b.textContent?.includes(label))!;

test("delegate previews rollover and auto balances remaining workloads", async () => {
  const env = setup();
  function Demo() {
    const [tasks, set] = useState<DelegateTask[]>([10,20,5].map((minutes,i) => ({ id: String(i), name: "job" + i, minutes })));
    return <DelegateBoard motion="none" tasks={tasks} onChange={set} startMinute={1435}
      agents={["Alpha","Beta"].map(id => ({ id, name: id, model: "M", perMinute: 0.1 }))} />;
  }
  try {
    await act(async () => env.root.render(<Demo />));
    await click(button("job0"));
    assert.match(button("Alpha").textContent!, /00:05/);
    await press(button("job0"), "ArrowRight");
    assert.equal(document.activeElement, button("Alpha"));
    await press(button("Alpha"), "ArrowRight");
    assert.equal(document.activeElement, button("Beta"));
    await press(button("Beta"), "Escape");
    assert.equal(document.activeElement, button("job0"));
    await press(button("job0"), "1");
    await click(button("自动分派"));
    assert.match(document.querySelector('ul[aria-label="Alpha"]')!.textContent!, /job0.*job2/);
    assert.match(document.querySelector('ul[aria-label="Beta"]')!.textContent!, /job1/);
    assert.match(document.body.textContent!, /3\.50/);
  } finally { await env.cleanup(); }
});

test("delegate moves queued tasks with shortcuts without duplicating the job", async () => {
  const env = setup();
  function Demo() {
    const [tasks, update] = useState<DelegateTask[]>([{ id: "queued", name: "Reassign", agentId: "Alpha", minutes: 15 }]);
    return <DelegateBoard tasks={tasks} onChange={update} startMinute={120}
      agents={["Alpha","Beta"].map(id => ({ id, name: id, model: "M", perMinute: 0.1 }))}/>;
  }
  try {
    await act(async () => env.root.render(<Demo/>));
    await press(button("Reassign"), "2");
    assert.equal(document.querySelector('ul[aria-label="Alpha"]')!.childElementCount,0);
    assert.equal(document.querySelector('ul[aria-label="Beta"]')!.childElementCount,1);
    await press(button("Reassign"),"Enter");
    assert.equal(document.activeElement,button("Alpha"));
    await press(button("Alpha"),"Enter");
    assert.equal(document.querySelector('ul[aria-label="Alpha"]')!.childElementCount,1);
    assert.match(document.querySelector('[role="status"]')!.textContent!,/Reassign → Alpha/);
  } finally { await env.cleanup(); }
});

test("fan out reports failures and retries only the selected task", async () => {
  const env = setup();
  try {
    const ids: string[] = [];
    await act(async () => env.root.render(<FanOutGrid title="Batch" cost={2}
      tasks={[{ id: "1", label: "a", state: "done" }, { id: "2", label: "b", state: "failed" }]} onRetry={id => ids.push(id)} />));
    assert.match(document.body.textContent!, /1 \/ 2/);
    const cells = document.querySelectorAll<HTMLButtonElement>('[role="group"] button');
    await press(cells[0], "End");
    assert.equal(document.activeElement, cells[1]);
    assert.equal(cells[1].tabIndex, 0);
    await press(cells[1], "Home");
    assert.equal(document.activeElement, cells[0]);
    await click(button("重试"));
    assert.deepEqual(ids, ["2"]);
  } finally { await env.cleanup(); }
});

test("fan-out highlights without removing tasks and retries only failures", async () => {
  const env = setup();
  try {
    const ids: string[] = [];
    await act(async () => env.root.render(<FanOutGrid title="Batch" cost={2}
      tasks={[{id:"a",label:"A",state:"failed"},{id:"b",label:"B",state:"pending"},{id:"c",label:"C",state:"failed"}]}
      onRetry={id => ids.push(id)} />));
    await click(button("2 失败"));
    assert.equal(button("2 失败").getAttribute("aria-pressed"), "true");
    assert.equal(document.querySelectorAll("[role=group] button[data-state]").length, 3);
    await click(button("重试失败项"));
    assert.deepEqual(ids, ["a","c"]);
  } finally { await env.cleanup(); }
});

test("relay supports manual stepping and restart", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<HandoffRelay title="Run"
      agents={["A","B"].map(id => ({ id, name: id, role: "test", mark: "111111111" }))}
      events={["A","B"].map((agentId,i) => ({ agentId, seconds: i, cost: i, label: "job" }))} />));
    await click(button("下一步"));
    assert.match(document.querySelector("li[aria-current]")!.textContent!, /A → B/);
    await click(document.querySelector<HTMLButtonElement>('button[aria-label^="A ·"]')!);
    assert.match(document.querySelector("[role=status]")!.textContent!, /2 \/ 2/);
    await click(button("跳转到"));
    assert.match(document.querySelector("[role=status]")!.textContent!, /1 \/ 2/);
    await click(button("下一步"));
    await click(button("重播"));
    await click(button("暂停"));
    assert.match(document.querySelector("[role=status]")!.textContent!, /1 \/ 2/);
  } finally { await env.cleanup(); }
});

test("swimlane approval waits for every predecessor and reports a rejection", async () => {
  const env = setup();
  try {
    const results: [string,boolean][] = [];
    for (const done of [false,true]) {
      await act(async () => env.root.render(<HandoffSwimlanes title="Run" lanes={[{ id: "a", name: "A", role: "R" }]}
        steps={[{ id: "one", label: "one", lane: "a", column: 0, state: "done" },
          { id: "two", label: "two", lane: "a", column: 1, state: done ? "done" : "running" },
          { id: "gate", label: "gate", lane: "a", column: 2, state: "running", approval: true, after: ["one","two"] }]}
        onDecision={(...args) => results.push(args)} />));
      assert.equal(Boolean(button("批准")), done);
    }
    await click(button("AR"));
    assert.match(document.body.textContent!, /任务3完成2/);
    await click(button("拒绝"));
    assert.deepEqual(results, [["gate",false]]);
  } finally { await env.cleanup(); }
});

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
    return <DelegateBoard tasks={tasks} onChange={set} startMinute={1435}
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
    assert.match(button("Alpha").textContent!, /job0.*job2/);
    assert.match(button("Beta").textContent!, /job1/);
    assert.match(document.body.textContent!, /3\.50/);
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

test("relay supports manual stepping and restart", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<HandoffRelay title="Run"
      agents={["A","B"].map(id => ({ id, name: id, role: "test", mark: "111111111" }))}
      events={["A","B"].map((agentId,i) => ({ agentId, seconds: i, cost: i, label: "job" }))} />));
    await click(button("下一步"));
    assert.match(document.querySelector("li[aria-current]")!.textContent!, /A → B/);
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
    await click(button("拒绝"));
    assert.deepEqual(results, [["gate",false]]);
  } finally { await env.cleanup(); }
});

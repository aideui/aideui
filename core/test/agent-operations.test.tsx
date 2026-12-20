import assert from "node:assert/strict";
import { act } from "react";
import { AgentMonitor, type AgentMonitorProps } from "../src/components/ui/agent/agent-monitor";
import { AgentRecap, type RecapEvent } from "../src/components/ui/agent/agent-recap";
import { AgentTaskQueue, type QueueJob } from "../src/components/ui/agent/agent-task-queue";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (name: string) => [...document.querySelectorAll("button")].find(el => el.textContent === name || el.getAttribute("aria-label") === name)!;

test("monitor restricts actions by state and presents the exact command as text", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    const step = { id: "c", title: "Preview", duration: 12000 };
    const completed = ["first", "second"].map(title => ({ id: title, title, duration: 1000 }));
    const render = (run: AgentMonitorProps["run"]) => act(async () => env.root.render(
      <AgentMonitor name="A" model="M" cost={0.25} total={3} run={run} completed={completed} onAction={a => calls.push(a)} />));
    await render({status: "running", step});
    assert.doesNotMatch(document.body.textContent!, /first/);
    await click(button("完整日志"));
    assert.match(document.body.textContent!, /first/);
    await click(button("暂停"));
    await render({status: "paused", step});
    await click(button("继续"));
    const command = "preview --title '<draft>'";
    await render({status: "approval", command, step});
    assert.equal(document.querySelector("code")?.textContent, command);
    assert.equal(button("暂停"), undefined);
    await click(button("批准"));
    await render({status: "done"});
    assert.equal(button("批准"), undefined);
    assert.deepEqual(calls, ["pause", "resume", "approve"]);
  } finally { await env.cleanup(); }
});

test("recap links events to details and restricts undo to explicitly reversible events", async () => {
  const env = setup();
  try {
    const events: RecapEvent[] = (["needs-you", "failed", "done", "done"] as const).map((status, i) => ({
      id: String(i), title: "job" + i, detail: "detail" + i, time: "10:0" + i, position: i / 4, status, canUndo: i === 3,
    }));
    const calls: unknown[] = [];
    await act(async () => env.root.render(<AgentRecap events={events} start="10:00" end="10:04" onAction={(...args) => calls.push(args)} />));
    assert.doesNotMatch(document.body.textContent!, /detail0/);
    await click(button("10:00 · job0"));
    assert.match(document.body.textContent!, /detail0/);
    await click(button("批准"));
    await click(button("重试"));
    assert.equal([...document.querySelectorAll("button")].filter(b => b.textContent === "撤销").length, 1);
    await click(button("撤销"));
    assert.deepEqual(calls, [["0","approve"],["1","retry"],["3","undo"]]);
  } finally { await env.cleanup(); }
});

test("queue reorders waiting jobs without mutating input or moving the current job", async () => {
  const env = setup();
  try {
    const [current, ...waiting] = ["current", "second", "third"].map(id => ({ id, title: id, description: "task", duration: 2000 }));
    const calls: QueueJob[][] = [];
    await act(async () => env.root.render(<AgentTaskQueue agent="A" current={current} waiting={waiting} completedToday={1} onReorder={jobs => calls.push(jobs)} />));
    assert.equal(document.querySelectorAll("li").length, 1);
    await click(button("展开全部"));
    assert.equal(document.querySelectorAll("li").length, 3);
    assert.equal(button("下移 current"), undefined);
    assert.ok(button("上移 second").disabled);
    await click(button("上移 third"));
    assert.deepEqual(calls[0].map(job => job.id), ["third", "second"]);
    const rows = document.querySelectorAll("li");
    const drag = async (row: Element, name: string) => {
      const event = Object.assign(new Event(name, { bubbles: true, cancelable: true }), { dataTransfer: { setData: () => undefined } });
      await act(async () => { row.dispatchEvent(event); });
      return event.defaultPrevented;
    };
    await drag(rows[1], "dragstart");
    assert.equal(await drag(rows[0], "dragover"), false);
    assert.equal(await drag(rows[2], "dragover"), true);
    await drag(rows[2], "drop");
    assert.deepEqual(calls[1].map(job => job.id), ["third", "second"]);
    assert.deepEqual(waiting.map(job => job.id), ["second", "third"]);
  } finally { await env.cleanup(); }
});

test("recap keeps empty lanes, pages at three events and reveals off-page timeline selections", async () => {
  const env = setup();
  const events: RecapEvent[] = Array.from({ length: 4 }, (_, i) => ({
    id: String(i), title: "event" + i, detail: "result" + i, position: i / 4, time: "10:0" + i, status: "done",
  }));
  try {
    const render = (rows: RecapEvent[]) => act(async () => env.root.render(<AgentRecap start="09:00" end="11:00" events={rows} />));
    await render(events);
    assert.equal(document.querySelectorAll("h4").length, 3);
    assert.equal(document.querySelectorAll("li").length, 3);
    assert.equal(document.querySelectorAll("section[aria-label='失败'] li").length, 0);
    await click(button("10:03 · event3"));
    assert.equal(document.querySelectorAll("li").length, 1);
    assert.match(document.querySelector("li")!.textContent!, /result3/);
    await click(button("下一组"));
    assert.equal(document.querySelectorAll("li").length, 3);
    await click(button("下一组"));
    await render(events.slice(0, 3));
    assert.equal(document.querySelectorAll("li").length, 3);
    assert.equal(button("下一组"), undefined);
    const line = document.querySelector(".forge-recap-curve");
    await click(button("回放"));
    assert.notEqual(document.querySelector(".forge-recap-curve"), line);
  } finally { await env.cleanup(); }
});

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
    await click(button("收起监控"));
    assert.equal(button("暂停"), undefined);
    assert.equal(document.activeElement?.getAttribute("aria-expanded"), "false");
    await click(document.activeElement!);
    assert.equal(document.activeElement, button("收起监控"));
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

test("recap retains lane and action focus when the host confirms a reversible event", async () => {
  const env=setup();
  try {
    const render = (done:boolean) => act(async()=>env.root.render(<AgentRecap start="18:40" end="08:10" onAction={()=>{}}
      events={[{id:"a",time:"20:00",position:.1,title:"Merge",detail:"Docs",lane:"needs-you",status:done?"done":"needs-you",canUndo:true}]} />));
    await render(false);
    assert.match(document.body.textContent!,/13 小时 30 分钟/);
    await click(button("批准 · Merge"));
    await render(true);
    assert.ok(document.activeElement===button("撤销 · Merge"));
    assert.ok(document.querySelector("section[aria-label='待你处理']")!.contains(document.activeElement));
  } finally {await env.cleanup();}
});

test("recap keeps the approved event in place while updating counts and paging its original lane", async () => {
  const env = setup();
  const events: RecapEvent[] = Array.from({ length: 4 }, (_, i) => ({
    id: String(i), title: "Task " + i, detail: "Details", position: i / 4,
    time: "10:0" + i, lane: "needs-you", status: i === 3 ? "done" : "needs-you",
    result: i === 3 ? "Approved" : undefined, count: i === 3 ? 38 : undefined,
  }));
  try {
    await act(async () => env.root.render(<AgentRecap locale="en" motion="none" start="09:00" end="11:00" events={events} />));
    assert.equal(document.querySelector<SVGElement>(".forge-recap-curve")?.style.animation, "none");
    assert.match(document.querySelector("header")!.textContent!, /1 Done/);
    assert.match(document.querySelector("h4")!.textContent!, /Needs youIn lane 4/);
    await click(button("10:03 · Task 3"));
    assert.match(document.querySelector("li")!.textContent!, /38.*Approved/);
    await click(button("Next group"));
    assert.equal(document.querySelectorAll("li").length, 3);
    assert.equal(button("10:03 · Task 3").getAttribute("aria-pressed"), "false");
  } finally { await env.cleanup(); }
});

test("recap keeps the chart page through inline review, closing and approval", async () => {
  const env = setup();
  try {
    const render = (approved: boolean) => act(async () => env.root.render(
      <AgentRecap start="09:00" end="11:00" motion="none" onAction={()=>{}}
        events={Array.from({ length: 4 }, (_, i) => ({
          id: String(i), title: "job"+i, time: "10:0"+i, position: i/4, detail: "detail"+i,
          lane: "needs-you", canUndo: true, status: approved && i===3 ? "done" : "needs-you",
        }))} />));
    await render(false);
    await click(button("10:03 · job3"));
    const hide = button("收起 · job3");
    const detail = document.getElementById(hide.getAttribute("aria-controls")!)!;
    assert.equal(detail.textContent, "detail3");
    assert.ok(!detail.classList.contains("absolute"));
    await click(hide);
    assert.ok(detail.hidden);
    assert.equal(document.querySelector("li")?.dataset.event, "3");
    await click(button("审阅 · job3"));
    await click(button("批准 · job3"));
    await render(true);
    assert.equal(document.activeElement, button("撤销 · job3"));
  } finally { await env.cleanup(); }
});

test("controlled queue announces completion and requests opening from the stack", async () => {
  const env = setup();
  try {
    const changes: boolean[] = [];
    const job = {id:"a",title:"First",description:"Task",duration:1000};
    await act(async () => env.root.render(<AgentTaskQueue agent="A" current={job} progress={1} completedToday={1}
      waiting={[{...job,id:"b"}]} open={false} onOpenChange={next=>changes.push(next)}/>));
    await click(button("展开队列"));
    assert.deepEqual(changes,[true]);
    assert.equal(document.querySelectorAll("li").length, 1);
    assert.match(document.querySelector("[aria-live]")!.textContent!,/First 已完成/);
    assert.equal(button("展开全部").getAttribute("aria-controls"),document.querySelector("ol")!.id);
  } finally { env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { AgentTrail, AgentSequence, AgentStateMachine, AgentTiming, AgentTree } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(name: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent?.includes(name) || b.getAttribute("aria-label") === name);
  assert.ok(el, name);
  return el;
}

test("sequence opens actor and message details including self calls", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentSequence title="Run" participants={[{ id: "p", name: "Lead", model: "M1" }]}
    messages={[{ id: "p", from: "p", to: "p", at: 0, label: "Plan", detail: "Draft", failed: true }]} />));
  await click(button("Lead"));
  assert.match(document.body.textContent!, /M1/);
  await click(button("Plan"));
  assert.match(document.body.textContent!, /Draft/);
  await press(button("Plan"), "Escape");
  assert.doesNotMatch(document.body.textContent!, /Draft/);
});

test("state machine limits decisions to current wait and exposes retry count", async t => {
  const env = setup();
  t.after(env.cleanup);
  const decisions: boolean[] = [];
  const render = (current: string) => act(async () => env.root.render(<AgentStateMachine title="Run"
    current={current} states={["A","B"].map((id, column) => ({ id, label: id, column, row: 0, duration: 500, visits: 2, waiting: true }))}
    transitions={[{ id: "loop", from: "A", to: "A", count: 1, detail: "Again" }]} onDecision={(_, ok) => decisions.push(ok)} />));
  await render("A");
  await click(button("A → A · 1×"));
  assert.match(document.body.textContent!, /Again/);
  await click(button("A"));
  await render("B");
  assert.doesNotMatch(document.body.textContent!, /批准/);
  await click(button("B"));
  await click(button("拒绝"));
  assert.deepEqual(decisions, [false]);
});

test("timing reveals intervals and handoffs only at their timestamps", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (now: number) => act(async () => env.root.render(<AgentTiming title="Run" now={now} duration={5000}
    lanes={[{ id: "a", name: "A", intervals: [] }, { id: "b", name: "B", intervals: [{ id: "t", start: 2000, end: 4000, kind: "tool", label: "Task" }] }]}
    handoffs={[{ id: "1", from: "a", to: "b", at: 2000 }]} />));
  await render(1999);
  assert.equal(document.querySelector("[role=img],button"), null);
  await render(2500);
  assert.ok(document.querySelector("[role=img]"));
  assert.equal(button("Task").style.width, "10%");
  await click(button("Task"));
  assert.match(document.querySelector("[role=tooltip]")!.textContent!, /Task/);
  await render(1000);
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

test("agent tree opens failed child detail and delegates retry", async t => {
  const env = setup();
  t.after(env.cleanup);
  const results: string[] = [];
  await act(async () => env.root.render(<AgentTree layout="tree" root={{ id: "a", name: "Lead", status: "running", children: [
    { id: "b", name: "Worker", status: "failed", model: "Test", detail: "Timeout" },
  ] }} onAction={(agent, action) => results.push(agent.id + action)} />));
  await click(button("折叠"));
  assert.doesNotMatch(document.body.textContent!, /Worker/);
  await click(button("展开"));
  await click(button("Worker"));
  assert.match(document.body.textContent!, /Timeout/);
  await click(button("重试"));
  assert.deepEqual(results, ["bretry"]);
});

test("sequence has one message stop and Escape restores the opener",async t=>{
  const env=setup();
  t.after(env.cleanup);
  await act(async()=>env.root.render(<AgentSequence title="Run" participants={[{id:"a",name:"A"},{id:"b",name:"B"}]}
    messages={[{id:"first",from:"a",to:"b",at:0,label:"Ask"},{id:"last",from:"b",to:"a",at:2500,label:"Reply",reply:true}]} />));
  const first=button("Ask"),last=button("Reply");
  assert.equal(document.querySelectorAll('ol button[tabindex="0"]').length,1);
  await press(first,"End");
  assert.ok(document.activeElement===last);
  await click(last);
  assert.equal(document.querySelector('[role="dialog"]')?.getAttribute("aria-label"),"Reply");
  await press(button("关闭"),"Escape");
  assert.ok(document.activeElement===last);
  await press(last,"Home");
  assert.ok(document.activeElement===first);
});

test("machine omits invalid durations, formats counts and restores focus after approval",async t=>{
  const env=setup();
  t.after(env.cleanup);
  const decisions:boolean[]=[];
  await act(async()=>env.root.render(<AgentStateMachine title="Run" current="w"
    states={[{id:"w",label:"Review",column:0,row:0,visits:1284,duration:NaN,waiting:true}]}
    transitions={[]} onDecision={(_,ok)=>decisions.push(ok)} />));
  const item=button("Review");
  assert.doesNotMatch(item.textContent!,/NaN/);
  assert.match(item.textContent!,/1,284×/);
  await click(item);
  assert.ok(document.activeElement===button("批准"));
  await click(button("批准"));
  assert.ok(document.activeElement===item);
  assert.deepEqual(decisions,[true]);
});

test("timing roves across nearby lanes and hides the detail on Escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  const step = (label: string, start: number) => ({ label, id: label, start, end: start + 1000, kind: "tool" as const });
  await act(async () => env.root.render(<AgentTiming title="Test" duration={10000} now={9000} handoffs={[]} lanes={[
    { id: "a", name: "A", intervals: [step("First", 0), step("Last", 6000)] },
    { id: "b", name: "B", intervals: [] },
    { id: "c", name: "C", intervals: [step("Far", 1000), step("Near", 7000)] },
  ]}/>));
  assert.equal(document.querySelectorAll("button[tabindex='0']").length, 1);
  await press(button("First"), "End");
  assert.equal(document.activeElement, button("Last"));
  await press(button("Last"), "ArrowDown");
  assert.equal(document.activeElement, button("Near"));
  await press(button("Near"), "ArrowLeft");
  assert.equal(document.activeElement, button("Far"));
  await press(button("Far"), "Escape");
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

test("trail folds long substeps and returns focus after dismissing a decision", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentTrail title="Run" steps={[
    { id: "task", title: "Analyze", status: "running", substeps: Array.from({length:8},(_,i)=>({
      id:String(i), title:"Sub "+i, status:i===6?"running":"done",
    })) },
    { id:"ask", title:"Submit", status:"waiting" },
  ]} onDecision={()=>{}}/>));
  assert.equal(document.querySelectorAll("ul li").length,5);
  await click(button("更早"));
  assert.equal(document.querySelectorAll("ul li").length,8);
  assert.equal(document.activeElement,button("Analyze"));
  await click(button("Analyze"));
  assert.equal(document.querySelector("ul"),null);
  const ask=document.querySelector<HTMLButtonElement>("[aria-haspopup=dialog]")!;
  await click(ask);
  assert.equal(document.activeElement,button("批准"));
  await press(button("批准"),"Escape");
  assert.equal(document.activeElement,ask);
});

test("tree totals and outstanding decisions remain accessible when folded", async t=>{
  const env=setup();
  t.after(env.cleanup);
  const actions:string[]=[];
  await act(async()=>env.root.render(<AgentTree root={{id:"root",name:"Manager",status:"running",cost:.1,
    children:[{id:"child",name:"Writer",cost:.2,status:"waiting",detail:"Review"}]}}
    layout="tree" defaultCollapsed={["root"]} onAction={(agent,action)=>actions.push(agent.id+action)}/>));
  assert.equal(document.querySelectorAll("[role=treeitem]").length,1);
  assert.match(document.querySelector("header")!.textContent!,/0\.30/);
  await click(button("待确认"));
  assert.equal(document.activeElement,button("批准"));
  await click(button("批准"));
  assert.deepEqual(actions,["childapprove"]);
});

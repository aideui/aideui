import assert from "node:assert/strict";
import { act } from "react";
import { AgentPlan, type PlanStep } from "../src/components/ui/agent/agent-run";
import { setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("touch reordering commits only on release and ignores cancelled drags", async t => {
  const env = setup();
  t.after(env.cleanup);
  const steps = ["a","b","c"].map(id => ({id,title:id}));
  const changes: PlanStep[][] = [];
  await act(async () => env.root.render(<AgentPlan motion="none" steps={steps} onChange={next => changes.push(next)} />));
  const handle = document.querySelector<HTMLButtonElement>("button[draggable]")!;
  handle.setPointerCapture = () => {};
  const pointer = (type:string,clientY:number) => act(async () => {
    handle.dispatchEvent(Object.assign(new window.Event(type,{bubbles:true}),{pointerType:"touch",isPrimary:true,pointerId:1,clientY}));
  });
  await pointer("pointerdown",10);
  await pointer("pointermove",200);
  await pointer("pointercancel",200);
  await pointer("pointerdown",10);
  await pointer("pointermove",200);
  assert.equal(changes.length,0);
  await pointer("pointerup",200);
  assert.deepEqual(changes.map(row => row.map(item => item.id)),[["b","c","a"]]);
});

test("a running plan identifies the active step and includes its recorded duration once", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentPlan mode="running" steps={[
    {id:"1",title:"收集",status:"done",duration:2000},
    {id:"2",title:"汇总",status:"running",duration:1000},
    {id:"3",title:"制图"},
  ]} />));
  assert.match(document.querySelector('li[aria-current="step"]')!.textContent!,/汇总/);
  assert.match(document.querySelector("footer")!.textContent!,/2\/3.*3\.0 秒/);
});

test("plan isolates elapsed time from status announcements and keeps reduced motion through retry", async t => {
  const env = setup();
  t.after(env.cleanup);
  const retried: string[] = [];
  const render = (status: "failed" | "running" | "done") => act(async () => env.root.render(
    <AgentPlan mode={status === "done" ? "done" : "running"} motion="none" onRetryFrom={id => retried.push(id)}
      steps={[{id:"a", title:"对账", status:"done", duration:2000},{id:"b",title:"复核",status,duration:1000}]} />
  ));
  await render("failed");
  const result = () => document.querySelector('footer [role="status"]')!.textContent!;
  assert.match(result(),/有失败/);
  await act(async () => document.querySelector<HTMLButtonElement>("li button")!.click());
  assert.deepEqual(retried,["b"]);
  await render("running");
  assert.match(result(),/执行中 · 2\/2/);
  assert.doesNotMatch(result(),/秒/);
  assert.equal(document.querySelector('[role="timer"]')?.textContent,"3.0 秒");
  assert.equal(document.querySelector("section")?.dataset.motion,"none");
  await render("done");
  assert.match(result(),/已完成/);
  assert.equal(document.querySelectorAll('li[data-step="done"]').length,2);
});

test("departing rows and add form leave the keyboard order immediately", async t => {
  const env = setup();
  t.after(env.cleanup);
  const steps = [{id:"one",title:"First"},{id:"two",title:"Second"}];
  const render = (mode: "review" | "running", count: number) => act(async () => env.root.render(
    <AgentPlan mode={mode} steps={steps.slice(0,count)} onChange={() => {}} />
  ));
  await render("review",2);
  const row = document.querySelectorAll("ol li")[1];
  const form = document.querySelector("form")!;
  assert.ok(row && form);
  await render("review",1);
  assert.ok(!row.isConnected || row.hasAttribute("inert"));
  await render("running",1);
  assert.ok(!form.isConnected || form.hasAttribute("inert"));
});

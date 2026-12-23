import assert from "node:assert/strict";
import { act } from "react";
import { AgentQueue, type AgentQueueJob } from "../src/components/ui/agent/agent-queue";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const jobs:AgentQueueJob[] = [
  { id:"one",title:"Compile",status:"running",progress:66 },
  { id:"two",title:"Test",status:"running",worker:1 },
  { id:"first",title:"Reply",status:"waiting",high:true },
  { id:"next",title:"Classify",status:"waiting",kind:"model",source:"Gmail",seconds:1.6,attempt:1,maxAttempts:3 },
];
const props = {title:"Agent jobs",jobs,workers:2,paused:true,onPausedChange:()=>{},onWorkersChange:()=>{},
  depth:[2,6,2],limitedHistory:[false,true,true],throughput:77,waitP95:13,motion:"none" as const};
const job = (id:string) => document.querySelector<HTMLButtonElement>('[data-job="'+id+'"]')!;
const button = (label:string) => [...document.querySelectorAll("button")].find(b=>b.textContent===label)!;

test("queue places unnumbered workers in free slots and scopes actions to the pinned job",async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls:string[] = [];
  await act(async () => env.root.render(<AgentQueue {...props}
    onMoveToFront={id => calls.push("first "+id)} onCancel={id => calls.push("cancel "+id)} />));
  assert.equal(document.querySelectorAll("button[data-job]").length,4);
  await click(job("next"));
  assert.match(document.querySelector('[role="dialog"]')!.textContent!,/模型调用 · Gmail.*排队位置2\/2.*尝试次数1\/3/);
  await click(button("移到队首"));
  assert.equal(document.activeElement,job("next"));
  await click(job("one"));
  assert.equal(button("移到队首"),undefined);
  await click(button("取消任务"));
  assert.deepEqual(calls,["first next","cancel one"]);
});

test("depth inspection supports keyboard navigation, counts contiguous rate limits once and clears on Escape",async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentQueue {...props} />));
  const chart = document.querySelector('[role="slider"]')!;
  assert.match(document.getElementById(chart.getAttribute("aria-describedby")!)!.textContent!,/限流 1 次/);
  await press(chart,"ArrowLeft");
  assert.equal(chart.getAttribute("aria-valuetext"),"6");
  await press(chart,"Home");
  assert.equal(chart.getAttribute("aria-valuenow"),"0");
  await press(chart,"Escape");
  assert.equal(chart.getAttribute("aria-valuenow"),"2");
});

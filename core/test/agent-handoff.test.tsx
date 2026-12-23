import assert from "node:assert/strict";
import { act } from "react";
import { AgentHandoff } from "../src/components/ui/agent/agent-handoff";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const agents = ["Research","Write","Review"].map(id => ({ id, name:id, model:"Model", role:"Role" }));
const button = (label: string) => [...document.querySelectorAll("button")].find(b => b.textContent?.includes(label))!;

test("compact handoff queue supports cancel, assignment and ignores unknown task drops", async t => {
  const env = setup();
  t.after(env.cleanup);
  const assignments: string[][] = [];
  await act(async () => env.root.render(<AgentHandoff agents={agents} transfers={[]} compactQueue
    waiting={[{id:"task",title:"Draft"}]} onAssign={(id,target) => assignments.push([id,target])} />));
  await click(document.querySelector("summary")!);
  await click(button("Draft"));
  await press(button("派给 Write"),"Escape");
  assert.equal(button("派给 Write"),undefined);
  await click(document.querySelector("summary")!);
  await click(button("Draft"));
  await click(button("派给 Review"));
  const drop = async (id:string) => act(async () => {
    document.querySelector("article")!.dispatchEvent(Object.assign(new Event("drop",{ bubbles:true, cancelable:true }),
      {dataTransfer:{getData:() => id}}));
  });
  await drop("unknown");
  await drop("task");
  assert.deepEqual(assignments,[["task","Review"],["task","Research"]]);
});

test("handoff keeps expanded packet when new handoff arrives and restores missing items", async t => {
  const env = setup();
  t.after(env.cleanup);
  const restored: string[][] = [];
  const packet = { id:"p",title:"Release",sent:["Notes","Examples"],received:["Notes"] };
  const render = (passing:boolean) => act(async () => env.root.render(<AgentHandoff agents={agents}
    transfers={[{from:"Write",to:"Review",packets:passing ? [{...packet,id:"q",title:"Policy",passing,status:"正在交接"},packet] : [packet]}]}
    onRestore={(id,item) => restored.push([id,item])} />));
  await render(false);
  await click(button("Release"));
  await render(true);
  assert.equal(button("Release").getAttribute("aria-expanded"),"true");
  assert.match(button("Policy").textContent!,/正在交接/);
  await click(button("Release").closest("li")!.querySelector('[aria-label="补回 Examples"]')!);
  assert.deepEqual(restored,[["p","Examples"]]);
  await press(button("Release"),"Escape");
  assert.equal(button("Release").getAttribute("aria-expanded"),"false");
});

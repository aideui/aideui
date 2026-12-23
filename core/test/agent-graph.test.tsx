import assert from "node:assert/strict";
import { act } from "react";
import { AgentGraph, type AgentGraphNode } from "../src/components/ui/agent/agent-graph";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("graph reports failures, exposes neighbouring work and restores focus on Escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  const inspected: (string | undefined)[] = [];
  const nodes: AgentGraphNode[] = [
    {id:"hub",kind:"agent",name:"调度",x:50,y:50,icon:null,status:"working",cost:"$0.50",callsPerMinute:29},
    {id:"dev",kind:"agent",name:"开发",x:38,y:65,icon:null,status:"error",activity:"测试失败"},
    {id:"tool",kind:"tool",name:"工具",x:10,y:65,icon:null,leaving:true},
  ];
  await act(async () => env.root.render(<AgentGraph cost="$1.49" callsPerMinute={157} nodes={nodes} connections={[{from:"hub",to:"dev"}]}
    event={{id:0,from:"hub",to:"dev",label:"测试"}} onInspect={id => inspected.push(id)} />));
  assert.match(document.querySelector("header")!.textContent!, /开发 · 失败/);
  assert.match(document.querySelector("header")!.textContent!, /0 个工具/);
  assert.equal(document.querySelectorAll("button:disabled").length,1);
  const trigger = document.querySelector<HTMLButtonElement>('button[aria-label^="调度"]')!;
  await click(trigger);
  const panel = document.querySelector<HTMLElement>('[role="dialog"]')!;
  assert.match(panel.textContent!, /测试失败/);
  assert.equal(panel.querySelector("p:last-child")?.textContent, "$0.5029 次/分钟");
  assert.doesNotMatch(panel.textContent!, /\$1\.49/);
  await press(panel,"Escape");
  assert.equal(document.activeElement,trigger);
  assert.deepEqual(inspected,["hub",undefined]);
});

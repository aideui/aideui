import assert from "node:assert/strict";
import { act } from "react";
import { AgentSequence, type SequenceMessage } from "../src/components/ui/agent/agent-sequence";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("sequence shows live work, then failure and actor totals across retries", async t => {
  const env = setup();
  t.after(env.cleanup);
  const messages: SequenceMessage[] = [
    {id:"1",from:"lead",to:"dev",at:3000,label:"准备分支"},
    {id:"2",from:"dev",to:"lead",at:8000,label:"完成",reply:true},
    {id:"3",from:"lead",to:"dev",at:12000,label:"修复"},
    {id:"4",from:"dev",to:"host",at:31000,label:"预览",frame:"retry"},
    {id:"5",from:"host",to:"dev",at:49000,label:"失败",failed:true,frame:"retry",duration:18000,detail:"cart.test.ts:14"},
    {id:"6",from:"dev",to:"host",at:52000,label:"重试",frame:"retry"},
    {id:"7",from:"host",to:"dev",at:68000,label:"成功",reply:true,frame:"retry"},
    {id:"8",from:"dev",to:"lead",at:70000,label:"提交",reply:true},
  ];
  const render = (n:number) => act(async()=>env.root.render(<AgentSequence title="结算" messages={messages.slice(0,n)}
    participants={[{id:"lead",name:"主管"},{id:"dev",name:"开发",model:"Codex"},{id:"host",name:"主机"}]}/>));
  await render(6);
  assert.match(document.querySelector("header")!.textContent!, /2 个执行中/);
  await render(8);
  assert.match(document.querySelector("header")!.textContent!, /1 次失败/);
  const opener = document.querySelectorAll("button")[1];
  await click(opener);
  assert.deepEqual([...document.querySelectorAll("dd")].map(el=>el.textContent),["4","4","2","1 分 3 秒"]);
  await press(document.querySelector<HTMLButtonElement>("[role=dialog] button")!,"Escape");
  assert.equal(document.activeElement,opener);
  await click(document.querySelectorAll<HTMLButtonElement>("ol button")[4]);
  assert.match(document.querySelector("[role=dialog]")!.textContent!,/失败.*重试.*cart.test.ts:14.*0:49.*18 秒/);
});

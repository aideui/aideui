import assert from "node:assert/strict";
import { act } from "react";
import { AgentTiming } from "../src/components/ui/agent/agent-timing";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("timing counts concurrent calls and reveals details for steps and handoffs", async t => {
  const env=setup();
  t.after(env.cleanup);
  const show=(now:number)=>act(async()=>env.root.render(<AgentTiming now={now} duration={46000} title="测试"
    lanes={[
      {id:"a",name:"开发",intervals:[{id:"plan",start:600,end:4000,kind:"thinking",label:"定位问题"},{id:"edit",start:4000,end:8000,kind:"tool",label:"edit_file"}]},
      {id:"b",name:"测试",intervals:[{id:"test",start:5000,end:10000,kind:"tool",label:"run_tests"}]},
    ]} handoffs={[{id:"send",from:"a",to:"b",at:5000,label:"验证修复"}]}/>));
  await show(0);
  assert.ok(document.body.textContent?.includes("尚未开始"));
  await show(5500);
  assert.match(document.querySelector("header")!.textContent!,/2 次工具调用/);
  const first=document.querySelector("button")!;
  await click(first);
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!,/定位问题.*0:01 – 0:04 · 3.4 秒/);
  await press(first,"ArrowRight");
  assert.match(document.activeElement!.textContent!,/edit_file/);
  const transfer=document.querySelector<HTMLElement>('[role="img"]')!;
  await act(async()=>transfer.focus());
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!,/开发 → 测试验证修复/);
  await press(transfer,"Escape");
  assert.equal(document.querySelector('[role="tooltip"]'),null);
  await show(8000);
  assert.match(document.querySelector("header")!.textContent!,/1 次工具调用/);
  await show(46000);
  assert.doesNotMatch(document.querySelector("header")!.textContent!,/工具调用/);
  assert.match(document.body.textContent!,/忙碌 7.4 秒/);
  assert.match(document.body.textContent!,/忙碌 5.0 秒/);
});

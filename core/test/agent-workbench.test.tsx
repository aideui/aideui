import assert from "node:assert/strict";
import { act } from "react";
import { AgentWorkbench } from "../src/components/ui/agent/agent-workbench";
import { click, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("workbench shows assistant metadata and only counts completed steps and distinct tools", async t => {
  const env=setup();
  t.after(env.cleanup);
  const changes:boolean[]=[];
  await act(async()=>env.root.render(<AgentWorkbench requester="林悦" assistant="办公助手" prompt="查找日程"
    model="Model 1" approvalPolicy="发送前" startedAt="09:41" onInspectChange={value=>changes.push(value)}
    files={[{name:"预算",detail:"48 KB"}]} tools={[
      {id:"a",name:"日历",scope:"工作",activity:"查询"},
      {id:"b",name:"云盘",scope:"财务",activity:"读取"},
    ]} steps={[{label:"查看",toolId:"a"},{label:"预订",toolId:"a"}]}/>));
  await click(document.querySelector<HTMLButtonElement>('[aria-label="办公助手 · 详情"]')!);
  const dialog=document.querySelector('[role="dialog"]')!;
  assert.match(dialog.textContent!,/Model 1.*发送前.*09:41.*预订.*1 步.*1 \/ 2/);
  assert.equal(changes.at(-1),true);
});

import assert from "node:assert/strict";
import { act } from "react";
import { AgentLoop } from "../src/components/ui/agent/agent-loop";
import { click, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("a second QA return and a review return stay distinct while the current visit advances", async t => {
  const env = setup();
  t.after(env.cleanup);
  const stages = ["开发","测试","评审"].map(id => ({id,name:id}));
  const visits = ["开发","测试","开发","测试","开发","测试","评审","开发"].map((stageId,index) => ({
    stageId,task:"调整 "+index,tokens:100,seconds:10,progress:.75,
  }));
  const inspect: boolean[] = [];
  await act(async () => env.root.render(<AgentLoop title="开发流程" stages={stages} visits={visits}
    returns={[{from:"测试",to:"开发",reason:"测试失败"},{from:"评审",to:"开发",reason:"修改意见"}]}
    artifacts={[]} onInspect={open => inspect.push(open)} />));
  assert.match(document.querySelector("header")!.textContent!,/轮次 4.*800 tokens/);
  assert.ok(document.querySelector('[aria-current="step"] [style*="75%"]'));
  assert.ok(document.querySelector('[aria-label="评审 → 开发 · 修改意见 × 1"]'));
  await click(document.querySelector('[aria-label="测试 → 开发 · 测试失败 × 2"]')!);
  assert.deepEqual(inspect,[true]);
  const panel = document.querySelector('[role="dialog"]')!;
  assert.match(panel.textContent!,/调整 2.*调整 4/);
  assert.doesNotMatch(panel.textContent!,/调整 7/);
});

test("loop queues previously visited downstream stages after a return while retaining their usage", async t => {
  const env = setup();
  t.after(env.cleanup);
  const stages = ["开发","测试","评审"].map(id => ({id,name:id}));
  const visits = ["开发","测试","评审","开发"].map((stageId,i) => ({stageId,task:"记录"+i,tokens:20,seconds:2}));
  await act(async () => env.root.render(<AgentLoop motion="none" title="发布" stages={stages} visits={visits}
    returns={[{from:"评审",to:"开发",reason:"需修改"}]} artifacts={[]} />));
  const buttons = document.querySelectorAll<HTMLButtonElement>("button[data-status]");
  assert.deepEqual([...buttons].map(b => b.dataset.status), ["running","queued","queued"]);
  assert.match(buttons[1].getAttribute("aria-label")!,/等待执行.*记录1.*20 tokens/);
  assert.ok(document.querySelector('section[data-motion="none"]'));
  const event = new KeyboardEvent("keydown",{ key:"ArrowRight",altKey:true,cancelable:true,bubbles:true });
  await act(async () => { buttons[0].focus(); buttons[0].dispatchEvent(event); });
  assert.equal(event.defaultPrevented,false);
  assert.equal(document.activeElement,buttons[0]);
  await act(async () => env.root.render(<AgentLoop motion="none" title="发布" stages={stages} visits={visits}
    complete returns={[]} artifacts={[]} />));
  assert.deepEqual([...buttons].map(b => b.dataset.status), ["done","done","done"]);
});

import assert from "node:assert/strict";
import { act } from "react";
import { AgentMonitor } from "../src/components/ui/agent/agent-monitor";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("monitor shows the latest three steps, retains the inspection lock and exposes retry", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: (string | boolean)[] = [];
  const completed = ["读取消息","核对政策","查看订单","读取失败"].map((title,i) => ({
    id:String(i),title,duration:2000,failed:i===3, detail:i===3 ? "订单表被锁定" : undefined,
  }));
  await act(async () => env.root.render(<AgentMonitor name="客服助手" model="GPT-5" cost={.032} total={6} visibleSteps={3}
    completed={completed} run={{status:"failed"}} onInspect={open => calls.push(open)} onRetry={() => calls.push("retry")} />));
  const find = (text: string) => [...document.querySelectorAll("button")].find(item => item.textContent === text)!;
  assert.equal(document.querySelectorAll("ol li").length,3);
  await click(find("完整日志"));
  assert.equal(document.querySelectorAll("ol li").length,4);
  await click(document.querySelector("ol button")!);
  assert.match(document.querySelector('[role="dialog"]')!.textContent!,/订单表被锁定/);
  await press(document.querySelector('[role="dialog"]')!,"Escape");
  await click(find("收起日志"));
  await click(find("重试"));
  assert.deepEqual(calls,[true,true,true,false,"retry"]);
});

test("approval counts completed steps and accepts enter or escape on the monitor", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  await act(async () => env.root.render(<AgentMonitor name="发布助手" model="Opus" cost={.064} total={6}
    completed={["a","b","c","d"].map(id => ({id,title:id,duration:2000}))}
    run={{status:"approval",step:{id:"e",title:"准备发布",duration:500},command:"demo --preview"}} onAction={action => calls.push(action)} />));
  const panel = document.querySelector("section")!;
  assert.match(panel.textContent!,/4\/6/);
  await press(panel,"Enter");
  await press(panel,"Escape");
  assert.deepEqual(calls,["approve","reject"]);
});

test("monitor preserves static mode while folding and inspecting a long history", async t => {
  const env = setup();
  t.after(env.cleanup);
  const completed = Array.from({length:80},(_,i) => ({id:String(i),title:"检查记录"+i,duration:500}));
  await act(async () => env.root.render(<AgentMonitor name="核对报告" model="Opus" cost={.1} motion="none"
    total={80} completed={completed} visibleSteps={3} run={{ status:"done" }} />));
  assert.equal(document.querySelector("section")?.dataset.motion,"none");
  await click([...document.querySelectorAll("button")].find(item => item.textContent === "完整日志")!);
  assert.equal(document.querySelectorAll("ol li").length,80);
  await click(document.querySelector('[aria-label="收起监控"]')!);
  assert.equal(document.querySelector("button")?.dataset.motion,"none");
  await click(document.activeElement!);
  assert.equal(document.querySelectorAll("ol li").length,3);
  assert.match(document.querySelector("ol li")!.textContent!,/检查记录79/);
});

"use client";

import { useEffect, useState } from "react";
import { BillingSchedule, CostWaterfall, CriticalPath, ExperimentCard, type BillingPhase, type CostStep } from "@aideui/core";

export function BillingScheduleDemo() {
  const [value, update] = useState<BillingPhase>({ start: "2026-01-01", months: "milestone", items: [
    { id: "setup", name: "初始化服务", price: 4999, repeat: "once", timing: "advance" },
  ] });
  return <div className="w-full max-w-2xl"><BillingSchedule title="创建计费计划" value={value} onChange={update} />
    <p className="mt-2 text-xs text-fg-grey-600">演示按美元计费，折扣按笔计算。里程碑按一期结算，阶段末补足最低承诺。</p>
  </div>;
}

const calls: CostStep[] = Array.from({ length: 8 }, (_, i) => ({
  id: "read" + i, name: "读取文档 " + (i + 1), kind: "tool", cost: .005, input: 1700, output: 300, duration: 800 + i * 100,
}));
export function CostWaterfallDemo() {
  const [tick, advance] = useState(3);
  const [paused, pause] = useState(false);
  const finished = tick >= 12;
  useEffect(() => {
    if (finished || paused) return;
    const timer = setInterval(() => advance(n => Math.min(12, n + 1)), 1200);
    return () => clearInterval(timer);
  }, [finished, paused]);
  return <div className="w-full min-w-0 max-w-3xl">
    <CostWaterfall title="报告生成成本" steps={[
      { id: "plan", name: "制定大纲", kind: "model", cost: .07, input: 3500, output: 500, duration: 4200 },
      { id: "research", name: "调研助手", kind: "agent", cost: .04, input: 13600, output: 2400, duration: 9200, children: calls },
      { id: "write", name: "撰写报告", kind: "model", cost: tick * .009, input: tick * 800, output: tick * 200, duration: tick * 1200, running: !finished },
      { id: "chart", name: "生成图表", kind: "tool", cost: .015, input: 500, output: 100, duration: 2100 },
    ]} />
    <div className="mt-2 flex justify-end gap-3 text-xs text-fg-blue">
      <button type="button" className="cursor-pointer" onClick={() => { if (finished) { advance(1); pause(false); } else pause(!paused); }}>{finished ? "重播" : paused ? "继续" : "暂停"}</button>
      {!finished && <button type="button" className="cursor-pointer" onClick={() => advance(12)}>查看完整记录</button>}
    </div>
  </div>;
}

export function CriticalPathDemo() {
  return <CriticalPath title="发布 v2.4" spans={[
    { id: "plan", agent: "规划", label: "拆分", duration: 12000 },
    { id: "read", agent: "调研", label: "调研", duration: 10000, after: ["plan"] },
    { id: "code", agent: "开发", label: "修复代码", duration: 36000, after: ["read"] },
    { id: "lint", agent: "静态检查", label: "检查", duration: 6000, after: ["code"] },
    { id: "test", agent: "测试", label: "运行测试", duration: 26000, after: ["lint"] },
    { id: "write", agent: "文档", label: "更新说明", duration: 32000, after: ["plan"] },
    { id: "translate", agent: "翻译", label: "翻译", duration: 30000, after: ["write"] },
    { id: "shots", agent: "截图", label: "页面快照", duration: 24000, after: ["translate"] },
    { id: "review", agent: "评审", label: "审核", duration: 18000, after: ["shots", "test"] },
  ]} />;
}

export function ExperimentCardDemo() {
  const [winner, choose] = useState<string>();
  return <ExperimentCard title="注册按钮文案" subtitle="运行中 · 第 7 天，共 14 天" metrics={[
    { id: "conversion", label: "转化率", format: { style: "percent", maximumFractionDigits: 1 } },
    { id: "revenue", label: "收入", format: { style: "currency", currency: "USD" } },
    { id: "bounce", label: "跳出率", lowerIsBetter: true, format: { style: "percent", maximumFractionDigits: 1 } },
  ]} variants={[
    { id: "A", label: "开始试用", values: { conversion: .12, revenue: 12.95, bounce: .44 } },
    { id: "B", label: "免费体验", values: { conversion: .15, revenue: 13.57, bounce: .32 } },
    { id: "C", label: "立即开始", values: { conversion: .135, revenue: 14.84, bounce: .38 } },
  ]} winner={winner} onWinnerChange={choose} />;
}

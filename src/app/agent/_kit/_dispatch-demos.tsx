"use client";

import { useEffect, useState } from "react";
import { DelegateBoard, FanOutGrid, HandoffRelay, HandoffSwimlanes, type DelegateTask, type FanOutGridProps, type HandoffStep } from "@aideui/core";
import { CodeLinear, DocumentTextLinear, MagniferLinear, StarsLinear } from "@aideui/core/icons";

const action = "rounded-lg border border-fg-grey-200 px-3 py-2 text-xs text-fg-black hover:bg-fg-grey-50 disabled:opacity-50";
const agents = [
  { id: "research", name: "调研", model: "Opus", perMinute: 0.08, icon: <MagniferLinear size={16} /> },
  { id: "write", name: "写作", model: "Sonnet", perMinute: 0.03, icon: <DocumentTextLinear size={16} /> },
  { id: "code", name: "开发", model: "GPT-5", perMinute: 0.06, icon: <CodeLinear size={16} /> },
  { id: "ops", name: "运营", model: "Flash", perMinute: 0.01, icon: <StarsLinear size={16} /> },
];
const initial: DelegateTask[] = [
  { id: "scan", name: "竞品对比", minutes: 8, agentId: "research" },
  { id: "release", name: "发布说明", minutes: 14, agentId: "write" },
  { id: "auth", name: "登录重构", minutes: 12, agentId: "code" },
  { id: "sdk", name: "升级 SDK", minutes: 12, agentId: "code" },
  { id: "test", name: "修复结账测试", minutes: 20 },
  { id: "calls", name: "整理回访", minutes: 15 },
  { id: "price", name: "更新定价页", minutes: 10 },
  { id: "crm", name: "客户去重", minutes: 12 },
];

export function DelegateBoardDemo() {
  const [tasks, update] = useState(initial);
  const [version, reset] = useState(0);
  return <div className="w-full min-w-0 max-w-2xl space-y-3">
    <DelegateBoard key={version} agents={agents} tasks={tasks} startMinute={545} onChange={update} />
    <div className="flex flex-wrap gap-2">
      <button type="button" className={action} onClick={() => update(prev => [...prev, { id: String(prev.length), name: "校对文档 " + (prev.length - 7), minutes: 5 }])}>新增任务</button>
      <button type="button" className={action} onClick={() => { update(initial); reset(version + 1); }}>重置演示</button>
    </div>
  </div>;
}

export function FanOutGridDemo() {
  const [tick, set] = useState(0);
  const [play, toggle] = useState(false);
  const [retry, setRetry] = useState<number>();
  const end = 17;
  const running = play && tick < end;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => set(tick + 1), 900);
    return () => clearTimeout(timer);
  }, [running, tick]);
  const completed = Math.min(240, 42 + tick * 12);
  const tasks: FanOutGridProps["tasks"] = Array.from({ length: 240 }, (_, i) => {
    const state = i === 45 && tick > 0 ? retry == null ? "failed" : retry === tick ? "retrying" : "done"
      : i < completed ? "done" : i < completed + 15 ? (i - completed) % 5 === 3 ? "retrying" : "running" : "pending";
    return { id: String(i), label: "线索 " + (i + 1), state };
  });
  return <div className="w-full min-w-0 space-y-4">
    <FanOutGrid title="补全客户线索" tasks={tasks} cost={0.64 + (completed - 42) * 0.015 + (retry == null ? 0 : 0.015)}
      secondsLeft={Math.ceil((end - tick) * 0.9)} onRetry={() => setRetry(tick === end ? tick - 1 : tick)} />
    <div className="flex flex-wrap gap-2">
      <button type="button" className={action} disabled={tick === end} onClick={() => toggle(!running)}>{running ? "暂停" : "连续执行"}</button>
      <button type="button" className={action} disabled={running || tick === end} onClick={() => set(tick + 1)}>下一轮</button>
      <button type="button" className={action} onClick={() => { set(0); toggle(false); setRetry(undefined); }}>重置演示</button>
    </div>
  </div>;
}

export function HandoffRelayDemo() {
  return <HandoffRelay title="分析二季度客户流失原因" agents={[
    { id: "triage", name: "分诊", role: "路由", mark: "010111101" },
    { id: "research", name: "调研", role: "分析", mark: "111101101" },
    { id: "write", name: "写作", role: "撰稿", mark: "111010111" },
    { id: "review", name: "评审", role: "复核", mark: "101010101" },
  ]} events={[
    { agentId: "triage", label: "收到客服工单", seconds: 0, cost: 0 },
    { agentId: "triage", label: "识别分析意图", seconds: 0.8, cost: 0.03 },
    { agentId: "research", label: "检索流失工单", seconds: 1.6, cost: 0.12 },
    { agentId: "research", label: "归纳六类原因", seconds: 3.8, cost: 0.89 },
    { agentId: "write", label: "生成报告", seconds: 5.2, cost: 1.14 },
    { agentId: "review", label: "核对引用并交付", seconds: 6.4, cost: 1.26 },
  ]} />;
}

const lanes = [
  { id: "me", name: "你", role: "发布审批" }, { id: "plan", name: "规划", role: "拆解任务" },
  { id: "code", name: "开发", role: "编写代码" }, { id: "write", name: "写作", role: "维护文档" },
  { id: "review", name: "评审", role: "代码检查" }, { id: "deploy", name: "部署工具", role: "生产环境" },
];
export function HandoffSwimlanesDemo() {
  const [stage, advance] = useState(1);
  const steps: HandoffStep[] = [
    { id: "plan", lane: "plan", column: 0, label: "拆解任务", state: "done" },
    { id: "code", lane: "code", column: 1, label: "修复发票", after: ["plan"], state: stage === 1 ? "running" : "done" },
    { id: "write", lane: "write", column: 1, label: "更新日志", after: ["plan"], state: stage === 1 ? "running" : "done" },
    { id: "review", lane: "review", column: 2, label: "评审 #482", after: ["code"], state: stage === 1 ? "pending" : stage === 2 ? "running" : "done" },
    { id: "approve", lane: "me", column: 3, label: "审批发布", approval: true, after: ["write", "review"],
      state: stage === -1 ? "rejected" : stage < 3 ? "pending" : stage === 3 ? "running" : "done" },
    { id: "deploy", lane: "deploy", column: 4, label: "部署到生产", after: ["approve"], state: stage < 4 ? "pending" : stage === 4 ? "running" : "done" },
  ];
  return <div className="w-full min-w-0 space-y-3">
    <HandoffSwimlanes title="发布账单修复" lanes={lanes} steps={steps} onDecision={(_, approved) => advance(approved ? 4 : -1)} />
    <div className="flex flex-wrap items-center gap-2 text-xs text-fg-black">
      {stage === -1 && <span>已拒绝，未执行部署</span>}
      {stage > 0 && stage !== 3 && stage < 5 && <button type="button" className={action} onClick={() => advance(stage + 1)}>下一步</button>}
      <button type="button" className={action} onClick={() => advance(1)}>重置演示</button>
    </div>
  </div>;
}

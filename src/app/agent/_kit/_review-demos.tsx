"use client";

import { useEffect, useState } from "react";
import { AgentCursors, AgentFindings, Button, type AgentFinding, type CursorSuggestion } from "@aideui/core";

const edits: CursorSuggestion[] = [
  { id: "title", label: "标题", agent: "编辑", cost: 0.18, before: "产品发布通知", after: "每周五，一封团队简报", comment: "突出用户收到的内容。" },
  { id: "data", label: "节省时间", agent: "分析师", cost: 0.2, before: "约四成", after: "38%", comment: "按上周试用数据修正。" },
  { id: "hero", label: "封面", agent: "设计师", cost: 0.14, before: "480 × 240", after: "602 × 176", comment: "减少首屏占用。" },
];

export function AgentCursorsDemo() {
  const [table, setTable] = useState(false);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [revision, setRevision] = useState(0);
  return <div className="w-full min-w-0 space-y-3">
    <div className="flex flex-wrap gap-2">
      {["文档", "表格"].map((label, i) => <Button key={label} size="sm" variant={table === !!i ? "primary" : "tertiary"} aria-pressed={table === !!i} onClick={() => setTable(!!i)}>{label}</Button>)}
      <Button size="sm" variant="tertiary" onClick={() => { setAccepted([]); setRevision(revision + 1); }}>重播建议</Button>
    </div>
    <AgentCursors key={revision} title="产品 / 发布简报" layout={table ? "table" : "document"}
      preview={!table && <div className="mb-4 space-y-2">
        <h4 className="text-lg font-medium">{accepted.includes("title") ? edits[0].after : edits[0].before}</h4>
        <p>团队每周整理进度的时间减少了{accepted.includes("data") ? "38%" : "约四成"}。</p>
        <div className="grid place-items-center border border-dashed border-fg-grey-400 bg-fg-grey-50 text-xs motion-safe:transition-all" style={{ width: accepted.includes("hero") ? "100%" : "80%", height: accepted.includes("hero") ? 60 : 82 }}>{accepted.includes("hero") ? edits[2].after : edits[2].before}</div>
      </div>}
      suggestions={edits.map(s => ({ ...s, accepted: accepted.includes(s.id) }))}
      onAccept={ids => setAccepted(prev => [...prev, ...ids])} />
  </div>;
}

const agents = [
  { id: "audit", name: "审计助手", task: "核对退款权限", total: 24 },
  { id: "test", name: "测试助手", task: "遍历边界金额", total: 18 },
  { id: "proof", name: "验证助手", task: "校验余额一致性", total: 12 },
  { id: "perf", name: "性能助手", task: "统计重复读取", total: 10 },
];
const findings: AgentFinding[] = [
  { id: "1", agentId: "perf", severity: "info", title: "费率可缓存", source: "rate.ts:12", time: "10:21" },
  { id: "2", agentId: "audit", severity: "critical", title: "退款缺少权限检查", source: "refund.ts:42", time: "10:22" },
  { id: "3", agentId: "test", severity: "warning", title: "零金额缺少提示", source: "form.ts:85", time: "10:23" },
  { id: "4", agentId: "proof", severity: "info", title: "余额与流水一致", source: "balance.ts:30", time: "10:24" },
];
export function AgentFindingsDemo() {
  const [step, setStep] = useState(1);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || step >= 8) return;
    const timer = window.setTimeout(() => setStep(step + 1), 1300);
    return () => window.clearTimeout(timer);
  }, [step, paused]);
  return <div className="w-full min-w-0 space-y-3">
    <AgentFindings agents={agents.map(a => ({ ...a, completed: Math.round(a.total * step / 8), task: step === 8 ? "已完成" : a.task }))}
      findings={findings.slice(0, step ? 2 + Math.floor(step / 3) : 0).reverse()} />
    <div className="flex flex-wrap gap-2">
      {step < 8 && <Button size="sm" variant="tertiary" onClick={() => setPaused(!paused)}>{paused ? "继续检查" : "暂停检查"}</Button>}
      <Button size="sm" variant="tertiary" onClick={() => { setStep(0); setPaused(false); }}>重新检查</Button>
    </div>
  </div>;
}

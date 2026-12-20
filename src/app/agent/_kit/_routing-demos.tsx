"use client";

import { useEffect, useState } from "react";
import { AgentGraph, AgentHandoff, AgentLanes, type AgentGraphNode, type LaneBlock } from "@aideui/core";
import { ChartSquareLinear, ChatRoundLineLinear, CodeLinear, DocumentTextLinear, FolderOpenLinear, LetterLinear, MagniferLinear, StarsLinear, UserLinear, UsersGroupRoundedLinear } from "@aideui/core/icons";

const action = "rounded-lg border border-fg-grey-200 bg-background px-3 py-2 text-xs text-fg-black hover:bg-fg-grey-100";
const nodes: AgentGraphNode[] = [
  { id: "me", name: "你", kind: "user", icon: <UserLinear />, x: 15, y: 50 },
  { id: "lead", name: "协调助手", detail: "Orchestrator", kind: "agent", icon: <StarsLinear />, x: 50, y: 49 },
  { id: "writer", name: "撰稿助手", detail: "Writer", kind: "agent", icon: <DocumentTextLinear />, x: 33, y: 29 },
  { id: "research", name: "调研助手", detail: "Research", kind: "agent", icon: <MagniferLinear />, x: 67, y: 29 },
  { id: "code", name: "开发助手", detail: "Coder", kind: "agent", icon: <CodeLinear />, x: 33, y: 68 },
  { id: "data", name: "分析助手", detail: "Analyst", kind: "agent", icon: <ChartSquareLinear />, x: 67, y: 68 },
  { id: "notes", name: "知识库", kind: "tool", icon: <FolderOpenLinear />, x: 50, y: 10 },
  { id: "chat", name: "团队消息", kind: "tool", icon: <ChatRoundLineLinear />, x: 9, y: 33 },
  { id: "web", name: "网络搜索", kind: "tool", icon: <MagniferLinear />, x: 91, y: 33 },
  { id: "repo", name: "代码仓库", kind: "tool", icon: <CodeLinear />, x: 15, y: 88 },
  { id: "crm", name: "客户系统", kind: "tool", icon: <UsersGroupRoundedLinear />, x: 91, y: 69 },
  { id: "mail", name: "邮件", kind: "tool", icon: <LetterLinear />, x: 54, y: 90 },
];
const connections = [
  ["me", "lead"], ["lead", "writer"], ["lead", "research"], ["lead", "code"], ["lead", "data"],
  ["writer", "chat"], ["writer", "notes"], ["research", "notes"], ["research", "web"],
  ["code", "repo"], ["data", "crm"], ["data", "mail"],
].map(([from, to]) => ({ from, to }));
const events = [
  ["research", "web", "搜索市场报告"], ["web", "research", "返回 12 个来源"],
  ["writer", "notes", "读取写作规范"], ["notes", "writer", "返回模板"],
  ["code", "repo", "检查版本"], ["repo", "code", "返回 3 项变更"],
  ["data", "crm", "读取客户摘要"], ["crm", "data", "返回 26 条记录"],
];

export function AgentGraphDemo() {
  const [run, restart] = useState(0);
  const [step, advance] = useState(0);
  const [playing, play] = useState(true);
  const [review, show] = useState(false);
  const [confirmed, confirm] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => advance(n => n + 1), 1750);
    return () => clearInterval(timer);
  }, [playing]);
  const [from, to, label] = events[step % events.length];
  return <div className="w-full space-y-3 text-sm text-fg-black">
    <AgentGraph key={run} nodes={nodes.map(n => ({ ...n, needsYou: n.id === "data" && !confirmed }))} connections={connections}
      event={{ id: step, from, to, label }} cost="$0.12" callsPerMinute={10} onReview={() => show(true)} />
    {review && <div className="flex flex-wrap items-center gap-2 rounded-xl border border-fg-yellow-200 p-3">
      <p className="mr-auto">确认分析助手生成的客户摘要？</p>
      <button type="button" className={action} onClick={() => show(false)}>稍后</button>
      <button type="button" className={action} onClick={() => { confirm(true); show(false); }}>确认摘要</button>
    </div>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className={action} onClick={() => play(!playing)}>{playing ? "暂停" : "播放"}</button>
      <button type="button" className={action} onClick={() => { play(false); advance(step + 1); }}>下一事件</button>
      <button type="button" className={action} onClick={() => { restart(n => n + 1); play(false); advance(0); show(false); confirm(false); }}>重置</button>
    </div>
  </div>;
}

const people = [
  { id: "research", name: "调研助手", model: "Research", role: "查找来源，核对事实并提炼要点。", task: "准备版本更新说明", cost: "$1.24" },
  { id: "writer", name: "撰稿助手", model: "Writer", role: "根据材料和产品语气撰写初稿。", cost: "$0.57" },
  { id: "review", name: "审核助手", model: "Reviewer", role: "发布前逐条检查表述与依据。", cost: "$0.36" },
];

export function AgentHandoffDemo() {
  const tasks = [{ id: "docs", title: "整理迁移文档" }, { id: "notes", title: "核对版本号" }];
  const [assigned, setAssignments] = useState<Record<string, string>>({});
  return <AgentHandoff waiting={tasks.filter(w => !assigned[w.id])}
    onAssign={(id, target) => setAssignments(prev => ({ ...prev, [id]: target }))}
    agents={people.map(a => ({ ...a, task: [a.task, ...tasks.filter(w => assigned[w.id] === a.id).map(w => w.title)].filter(Boolean).join(" · ") || undefined }))} transfers={[
    { from: "research", to: "writer", packets: [
      { id: "refund", title: "退款回复", sent: ["50 条回复", "退款政策"], received: ["50 条回复", "退款政策"] },
      { id: "api", title: "接口更新", sent: ["端点清单", "3 个示例", "迁移指南"], received: ["端点清单", "3 个示例"] },
      { id: "faq", title: "常见问题", sent: ["工单列表", "产品说明"], received: ["工单列表", "产品说明"] },
    ] },
    { from: "writer", to: "review", packets: [
      { id: "draft", title: "退款回复", sent: ["回复草稿", "语气规范"], received: ["回复草稿", "语气规范"] },
      { id: "notes", title: "接口更新", sent: ["第三版草稿", "3 个示例"], received: ["第三版草稿", "3 个示例"] },
      { id: "article", title: "常见问题", sent: ["帮助文章", "原始工单", "产品说明"], received: ["帮助文章"] },
    ] },
  ]} />;
}

const lanes = [...people, { id: "ops", name: "运营助手", model: "Operations" }];
const minute = 60000;
const initial: LaneBlock[] = [
  { id: "price", laneId: "research", title: "竞品定价", start: 0, end: 9 * minute, status: "done" },
  { id: "visit", laneId: "research", title: "用户访谈", start: 18 * minute, status: "running" },
  { id: "page", laneId: "writer", title: "起草定价页", start: 11 * minute, fromId: "price", status: "running" },
  { id: "pr", laneId: "review", title: "核对账单", start: minute, end: 8 * minute, status: "done" },
  { id: "sync", laneId: "ops", title: "同步失败", start: 2 * minute, end: 9 * minute, status: "failed" },
  { id: "publish", laneId: "ops", title: "发布摘要", start: 13 * minute, status: "waiting" },
];

export function AgentLanesDemo() {
  const [revision, reset] = useState(0);
  const [blocks, update] = useState(initial);
  const [time, seek] = useState(24);
  const [message, show] = useState("");
  return <div className="w-full space-y-3 text-sm text-fg-black">
    <AgentLanes key={revision} lanes={lanes} now={time * minute} duration={30 * minute} blocks={blocks}
      onSelect={id => show(blocks.find(b => b.id === id)?.title ?? "")}
      onDecision={(id, ok) => {
        update(rows => rows.map(b => b.id === id ? { ...b, status: ok ? "running" : "failed", end: ok ? undefined : time * minute } : b));
        show(ok ? "已批准，正在发布摘要" : "已驳回，停止发布");
      }} />
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={action} disabled={time === 30} onClick={() => seek(time + 1)}>推进一分钟</button>
      <button type="button" className={action} onClick={() => { reset(n => n + 1); seek(24); update(initial); show(""); }}>重置</button>
      <span role="status">{message}</span>
    </div>
  </div>;
}

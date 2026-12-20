"use client";

import { useEffect, useState } from "react";
import {
  AgentActivityLog, AgentBoard, AgentCrew, Button, type AgentLogEntry,
  type AgentBoardProject, type CrewProject, type CrewMember,
} from "@aideui/core";

const activity: AgentLogEntry[] = [
  { id: "brief", phase: "准备", lane: 0, agent: "项目助手", text: "读取需求", chip: { label: "发布计划", href: "#launch-brief" }, time: "09:12" },
  { id: "plan", lane: 0, agent: "项目助手", text: "分配计费检查和文案校对", time: "09:14" },
  { id: "pricing", phase: "并行核对", lane: 1, agent: "计费助手", text: "核对年度价格", chip: { label: "团队版" }, time: "09:15" },
  { id: "copy", parents: ["plan"], lane: 2, agent: "文案助手", text: "补全免费版使用说明", time: "09:15" },
  { id: "merge", parents: ["pricing", "copy"], phase: "汇总", lane: 0, agent: "项目助手", text: "合并两份检查结果", time: "09:17" },
  { id: "ask", lane: 0, agent: "项目助手", text: "可以把修订稿交给设计师预览吗？", decision: "pending", time: "09:18" },
];

export function AgentActivityLogDemo() {
  const [length, setLength] = useState(4);
  const [decision, setDecision] = useState<AgentLogEntry["decision"]>("pending");
  useEffect(() => {
    if (length >= activity.length) return;
    const timer = setTimeout(() => setLength(length + 1), 1400);
    return () => clearTimeout(timer);
  }, [length]);
  const entries = activity.slice(0, length).map(entry => entry.decision ? { ...entry, decision } : entry);
  return (
    <div className="w-full max-w-xl space-y-3">
      <AgentActivityLog title="更新定价页" entries={entries} onDecision={(_, choice) => setDecision(choice)} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="launch-brief" className="text-xs text-fg-grey-700">发布计划 · 核对年费与免费额度，仅在本地演示。</p>
        <Button size="sm" variant="tertiary" onClick={() => { setDecision("pending"); setLength(1); }}>重播日志</Button>
      </div>
    </div>
  );
}

const agents = [
  { id: "support", title: "客服助手", subtitle: "两条新动态" },
  { id: "engineer", title: "开发助手", subtitle: "正在核对接口" },
  { id: "writer", title: "文案助手", subtitle: "正在整理文档" },
];
const projects: AgentBoardProject[] = [
  { id: "inbox", title: "退款咨询", subtitle: "服务台", agentIds: ["support"], outputIds: ["drafts"], update: "整理六条退款问题的回复草稿。" },
  { id: "billing", title: "计费接口", subtitle: "支付服务", agentIds: ["support", "engineer"], outputIds: ["checks"], needsReview: true, update: "年度订阅续费规则已调整，等待负责人确认。" },
  { id: "guide", title: "入门指南", subtitle: "帮助中心", agentIds: ["engineer", "writer"], outputIds: ["docs"], update: "更新团队邀请步骤，增加权限说明。" },
];
const outputs = [
  { id: "drafts", title: "回复草稿", subtitle: "6 条 · 待发送" },
  { id: "checks", title: "回归记录", subtitle: "12 项 · 全部通过" },
  { id: "docs", title: "帮助文档", subtitle: "2 页 · 已更新" },
];

export function AgentBoardDemo() {
  const [review, setReview] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [detail, setDetail] = useState("");
  const [revision, setRevision] = useState(0);
  const data = projects.map(project => {
    if (project.id === "billing" && confirmed) return { ...project, needsReview: false, update: "已确认年度续费规则，回归记录已归档。", revision: 1 };
    if (project.id === "guide" && revision) return { ...project, revision, update: `第 ${revision} 次修订 · 已同步团队邀请示例。` };
    return project;
  });
  return (
    <div className="w-full max-w-4xl space-y-3">
      <AgentBoard agents={agents} projects={data} outputs={outputs} onReview={() => { setReview(true); setDetail(""); }}
        onOpen={(kind, id) => {
          setReview(false);
          const item = { agent: agents, project: data, output: outputs }[kind].find(row => row.id === id);
          const routes = data.filter(row => row.id === id || row.agentIds.includes(id) || row.outputIds.includes(id));
          setDetail([item?.title, item?.subtitle, ...routes.map(row => row.update)].join(" · "));
        }} />
      {review && <div className="space-y-2 rounded-xl border border-fg-red-300 p-3 text-sm text-fg-black">
        <p>计费接口 · 已核对 12 项用例，确认续费规则吗？仅更新演示状态。</p>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => { setConfirmed(true); setReview(false); }}>确认审阅</Button>
          <Button size="sm" variant="tertiary" onClick={() => setReview(false)}>返回</Button>
        </div>
      </div>}
      {detail && <p role="status" className="text-sm text-fg-grey-700">{detail}</p>}
      <div className="flex gap-2">
        <Button size="sm" variant="tertiary" onClick={() => { setDetail(""); setRevision(revision + 1); }}>模拟指南更新</Button>
        {confirmed && <Button size="sm" variant="tertiary" onClick={() => { setConfirmed(false); setDetail(""); }}>重置审阅</Button>}
      </div>
    </div>
  );
}

const teams: CrewProject[] = [
  { id: "checkout", title: "排查结算异常", root: {
    id: "lead", name: "负责人", role: "任务调度", status: "running", activity: "拆分复现与验证任务", used: 44000, limit: 200000, tools: ["任务分派", "日志"],
    children: [
      { id: "research", name: "排查员", role: "异常定位", status: "running", activity: "追踪购物车状态", used: 62000, limit: 200000, tools: ["检索", "调用链"],
        children: [{ id: "logs", name: "日志助手", role: "查询异常记录", status: "running", activity: "检索超时请求", used: 14000, limit: 128000, tools: ["日志检索"] }] },
      { id: "code", name: "开发者", role: "修复实现", status: "waiting", activity: "等待复现步骤", used: 32000, limit: 200000, tools: ["代码检索", "测试"],
        children: [{ id: "lint", name: "检查助手", role: "静态分析", status: "idle", activity: "等待变更", used: 3200, limit: 32000, tools: ["规范检查"] }] },
      { id: "review", name: "审阅员", role: "质量检查", status: "idle", activity: "等待修复方案", used: 6000, limit: 200000, tools: ["对比", "审阅"] },
    ],
  } },
  { id: "report", title: "整理季度报告", root: {
    id: "lead", name: "报告负责人", role: "报告编排", status: "running", activity: "合并季度数据", used: 27800, limit: 128000, tools: ["目录", "文档"],
    children: [
      { id: "data", name: "数据助手", role: "整理明细", status: "running", activity: "核对收入构成", used: 35600, limit: 128000, tools: ["表格", "计算"] },
      { id: "review", name: "校对助手", role: "文字校对", status: "waiting", activity: "等待数据汇总", used: 4500, limit: 64000, tools: ["文档"] },
    ],
  } },
];

function changeMember(node: CrewMember, id: string, change: (member: CrewMember) => CrewMember): CrewMember {
  if (node.id === id) return change(node);
  return { ...node, children: node.children?.map(child => changeMember(child, id, change)) };
}

export function AgentCrewDemo() {
  const [projects, setProjects] = useState(teams);
  const [value, setValue] = useState(teams[0].id);
  const [revision, setRevision] = useState(0);
  const target = value === "checkout" ? "code" : "review";
  function update(project: string, id: string, change: (member: CrewMember) => CrewMember) {
    setProjects(rows => rows.map(row => row.id === project ? { ...row, root: changeMember(row.root, id, change) } : row));
  }
  return (
    <div className="w-full max-w-3xl space-y-3">
      <AgentCrew projects={projects} value={value} onChange={id => { setValue(id); setRevision(0); }}
        handoff={revision ? { id: String(revision), target } : undefined}
        onSteer={(project, id, command) => update(project, id, member => command.kind === "message"
          ? { ...member, detail: "已收到指令 · " + command.text }
          : { ...member, paused: command.kind === "pause" })} />
      <Button size="sm" variant="tertiary" onClick={() => {
        setRevision(revision + 1);
        update(value, target, member => ({ ...member, status: "running", used: Math.min(member.limit, member.used + 2000),
          activity: value === "checkout" ? "根据复现记录修改结算逻辑" : "核对报告结论" }));
      }}>模拟任务交接</Button>
    </div>
  );
}

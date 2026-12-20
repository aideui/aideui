"use client";

import { useState } from "react";
import { ToolAccessMap, Tree, WorkflowRunTimeline, type AccessCall, type ToolAccessMapProps, type TreeNode, type WorkflowPhase, type WorkflowTrack } from "@aideui/core";
import { DocumentTextLinear, FolderOpenLinear } from "@aideui/core/icons";

const catalog = ["代码仓库", "终端", "支付服务", "设计稿", "数据库", "网页搜索", "知识库", "团队消息", "客户系统"];
const operations = ["拉取分支", "运行检查", "读取价格", "获取设计稿", "读取方案", "检索文档", "查询规范", "读取消息", "查询客户"];
const initial: ToolAccessMapProps["agents"] = [
  ["开发助手", "实现价格页与结算入口", [0, 1, 2, 3, 4, 5]],
  ["调研助手", "整理本季市场反馈", [4, 5, 6, 8]],
  ["写作助手", "撰写发布说明", [0, 3, 5, 6, 7]],
  ["分析助手", "核对本月转化率", [2, 4, 8]],
].map(([name, task, ids], a) => ({
  id: String(a), name: String(name), model: a % 2 ? "Research" : "Reasoning", task: String(task),
  tools: catalog.map((tool, i) => {
    const access = ids as number[];
    const position = access.indexOf(i);
    const calls: AccessCall[] = [];
    if (position >= 0 && position < access.length - 1) {
      calls.push({ id: "first", label: operations[i], status: "success", durationMs: 520 + i * 35, result: "已返回数据" });
      if (position === 0) calls.push({ id: "second", label: i === 0 ? "读取变更" : "刷新数据", status: "success", durationMs: 310, result: "已更新" });
      if (position === 1) calls.push({ id: "live", label: "检查最新版本", status: "running" });
      if (position === 2) calls[0] = { ...calls[0], status: "failed", result: "响应超时" };
    }
    return { id: String(i), name: tool, allowed: position >= 0, calls: calls.map(c => ({ ...c, input: c.label + " · 价格页" })) };
  }),
}));

export function ToolAccessMapDemo() {
  const [agents, setAgents] = useState(initial);
  function replay(agentId: string, toolId: string, callId: string, edited?: string) {
    const original = agents.find(a => a.id === agentId)?.tools.find(t => t.id === toolId)?.calls.find(c => c.id === callId)?.input;
    const replace = (change: Partial<AccessCall>) => setAgents(list => list.map(a => a.id !== agentId ? a : {
      ...a, tools: a.tools.map(tool => tool.id !== toolId ? tool : {
        ...tool, calls: tool.calls.map(c => c.id === callId ? { ...c, ...change } : c),
      }),
    }));
    replace({ status: "running", durationMs: undefined, result: "正在重放…" });
    setTimeout(() => replace({ status: "success", durationMs: 1200, result: "重放成功 · " + (edited ?? original) }), 1200);
  }
  return <ToolAccessMap agents={agents} onReplay={replay} />;
}

const file = (id: string, meta?: string): TreeNode => ({ id, label: id.split("/").at(-1), icon: <DocumentTextLinear size={16} />, meta });
const folder = (id: string, children: TreeNode[], meta?: string): TreeNode => ({ ...file(id, meta), icon: <FolderOpenLinear size={16} />, children });
const nodes = [
  folder("prompts", ["system.md", "outline.md", "review.md"].map(name => file("prompts/" + name)), "3"),
  folder("runs", [
    folder("runs/run-418", [file("runs/run-418/report.md", "12 KB"), file("runs/run-418/sources.csv", "40 行"),
      folder("runs/run-418/charts", [file("runs/run-418/charts/usage.svg")])], "今天"),
    folder("runs/run-417", [file("runs/run-417/report.md")], "昨天"),
    { ...folder("runs/run-409", [file("runs/run-409/notes.md")], "已归档"), disabled: true },
  ]),
  folder("memory", [file("memory/context.md")]), folder("knowledge", [file("knowledge/index.md")]), file("agent.yaml"),
];

export function WorkspaceTreeDemo() {
  const [selected, setSelected] = useState("runs/run-418/report.md");
  const [expanded, setExpanded] = useState(["runs", "runs/run-418"]);
  return <div className="w-full max-w-md rounded-xl border border-fg-grey-200 bg-background text-sm text-fg-black">
    <h4 className="p-3 font-medium">工作区 · research-agent</h4>
    <Tree nodes={nodes} ariaLabel="工作区文件" guides selectedId={selected}
      expandedIds={expanded} onExpandedChange={setExpanded} className="max-h-80 overflow-auto px-1"
      onSelect={(id, node) => {
        setSelected(id);
        if (node.children?.length) setExpanded(prev => prev.includes(id) ? prev.filter(key => key !== id) : [...prev, id]);
      }} />
    <p role="status" className="border-t border-fg-grey-200 p-3 text-xs text-fg-grey-700 wrap-anywhere">{selected}</p>
  </div>;
}

const start = Date.UTC(2026, 11, 14);
const at = (hours: number) => start + hours * 3600000;
const phase = (kind: WorkflowPhase["kind"], label: string, from: number, to: number, needsReview = false): WorkflowPhase =>
  ({ id: kind, kind, label, start: at(from), end: at(to), needsReview });
const now = 41 + 10 / 60;
const tracks: WorkflowTrack[] = [
  { id: "1281", title: "#1281 北岸设计", phases: [phase("lookup", "查询联系人", 1, 3), phase("agent", "准备邮件", 3, 6), phase("send", "发送", 6, 7), phase("waiting", "等待回复", 7, now)] },
  { id: "1282", title: "#1282 恒星实验室", phases: [phase("crm", "客户资料", 12, 14), phase("agent", "整理报价", 14, 19), phase("approval", "已审批", 19, 22), phase("send", "发送", 22, 23), phase("waiting", "等待回复", 23, now)] },
  { id: "1283", title: "#1283 远航物流", phases: [phase("lookup", "查询", 28, 31), phase("agent", "起草回访", 31, 34), phase("approval", "审批回访邮件", 34, now, true)] },
  { id: "1284", title: "下批 · 12 条线索", upcoming: true, phases: [phase("lookup", "获取线索", 79, 83), phase("agent", "撰写草稿", 83, 92)] },
];

export function WorkflowRunTimelineDemo() {
  const [review, setReview] = useState("");
  return <div className="w-full space-y-3">
    <WorkflowRunTimeline tracks={tracks} start={start} end={at(96)} now={at(now)} onReview={id => setReview(id)} />
    {review && <aside className="space-y-2 rounded-xl border border-fg-grey-200 p-3 text-sm text-fg-black">
      <strong>#{review} · 待审批草稿</strong>
      <p>您好，上次沟通的运输方案是否满足本月的配送安排？如需调整，我可以补充一份分区报价。</p>
      <button type="button" className="font-medium text-accent" onClick={() => setReview("")}>关闭预览</button>
    </aside>}
  </div>;
}

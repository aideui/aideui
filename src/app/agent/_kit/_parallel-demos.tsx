"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AgentBranches, AgentConsensus, AgentFinder, type FinderEntry } from "@aideui/core";

const groups = [
  [
    { id: "market", name: "市场调研", task: "检索并阅读 12 份资料", start: 6.5, end: 25, tokens: 147000, tasks: [
      { label: "检索", start: 8, end: 14, tokens: 30000 },
      { label: "阅读 12 份资料", start: 14, end: 25, tokens: 117000 },
    ] },
    { id: "competitors", name: "竞品分析", task: "对比 5 家产品", start: 6.5, end: 32.75, tokens: 84000, tasks: [
      { label: "读取 5 个网站", start: 8, end: 18, tokens: 56000 },
      { label: "比较定价", start: 18, end: 32, tokens: 28000 },
    ] },
    { id: "feedback", name: "客户反馈", task: "汇总 1,284 条工单", start: 6.5, end: 23, tokens: 57000, tasks: [
      { label: "查 CRM", start: 8, end: 13, tokens: 9000 },
      { label: "归类 1,284 条工单", start: 13, end: 23, tokens: 48000 },
    ] },
  ],
  [
    { id: "facts", name: "事实核查", task: "核对 18 条引用", start: 46.5, end: 55.75, tokens: 28000, tasks: [
      { label: "核对 18 条引用", start: 48, end: 55, tokens: 28000 },
    ] },
    { id: "style", name: "文字编辑", task: "统一语气", start: 46.5, end: 52, tokens: 17000, tasks: [
      { label: "统一语气", start: 48, end: 52, tokens: 17000 },
    ] },
  ],
];

const reportRun = {
  title: "第四季度市场报告", lead: "报告主笔", contextLimit: 200000, duration: 64, groups,
  windowSeconds: 48, loop: true, leadTasks: ["制定计划", "撰写初稿", "最终修订"],
};

export function AgentBranchesPreview() {
  return <div inert className="w-full max-w-[772px]"><AgentBranches {...reportRun} elapsed={20} leadTokens={7000} /></div>;
}

const motionQuery = "(prefers-reduced-motion: reduce)";
function listenToMotion(change: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function AgentBranchesDemo() {
  const [time, seek] = useState(20);
  const reduced = useSyncExternalStore(listenToMotion, () => window.matchMedia(motionQuery).matches, () => true);
  const [manual, play] = useState<boolean>();
  const playing = manual ?? !reduced;
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => seek(time >= 64 ? 0 : Math.min(64, time + 0.25)), time >= 64 ? 1000 : 62.5);
    return () => clearTimeout(id);
  }, [playing, time]);
  return <AgentBranches {...reportRun} leadTokens={Math.min(7200, Math.round(time * 350))}
    elapsed={time} playing={playing} onPlayingChange={next => {
      if (next && time >= 64) seek(0);
      play(next);
    }} onSeek={seconds => { play(false); seek(seconds); }} />;
}

const agents = ["架构师", "成本分析", "安全审查", "数据工程", "运维"].map((name, i) => ({ name, id: String(i) }));
const hintGlyph = { width: 14, height: 14, fill: "none", stroke: "currentColor", strokeWidth: 1.2, viewBox: "0 0 16 16" };
const options = [
  { id: "ch", name: "ClickHouse", hint: "列式存储", hintIcon: <svg {...hintGlyph}>{[1.5, 6.5, 11.5].map(x => <rect key={x} x={x} y="2" width="3" height="12" rx="1" />)}</svg> },
  { id: "pg", name: "Postgres + Timescale", hint: "自托管", hintIcon: <svg {...hintGlyph}>{[2, 9].map(y => <g key={y}><rect x="2" y={y} width="12" height="5" rx="1.5"/><circle cx="5" cy={y+2.5} r=".5"/></g>)}</svg> },
  { id: "bq", name: "BigQuery", hint: "托管服务", hintIcon: <svg {...hintGlyph}><path d="M5 13a3.2 3.2 0 0 1-.8-6.3A4.4 4.4 0 0 1 12.8 6a3.6 3.6 0 0 1-1 7Z" /></svg> },
];
const rounds = [
  [["ch", "高频聚合查询延迟更低。"], ["pg", "可沿用现有实例。"], ["pg", "现有权限审计已经覆盖。"], ["ch", "写入吞吐更高。"], ["bq", "无需维护集群。"]],
  [["ch", "满足实时分析要求。"], ["pg", "复用更省钱"], ["pg", "权限待审"], ["ch", "已验证批量导入。"], ["ch", "已有团队负责集群维护。"]],
  [["ch", "建议分区导入。"], ["ch", "预算内可运行。"], ["pg", "测试环境还没有完成审计。"], ["ch", "历史数据迁移已试跑。"], ["ch", "已有团队负责集群维护。"]],
].map(round => round.map(([optionId, reason], i) => ({ agentId: String(i), optionId, reason })));

export function AgentConsensusDemo() {
  return <AgentConsensus autoPlay loop question="分析事件应该存在哪里？" agents={agents} options={options} rounds={rounds} />;
}

export function AgentConsensusPreview() {
  return <div inert className="w-full min-w-0 [&_*]:animate-none! [&_*]:transition-none!">
    <AgentConsensus question="分析事件应该存在哪里？" agents={agents} options={options} rounds={rounds.slice(-1)} />
  </div>;
}

const call = (name: string, input: string, output: string, tokens: number, status: FinderEntry["status"] = "done"): FinderEntry =>
  ({ id: name, name, input, output, tokens, status, kind: "call" });
const folder = (name: string, children: FinderEntry[], status: FinderEntry["status"] = "done"): FinderEntry =>
  ({ id: name, name, children, tokens: 6400, cost: 0.08, model: "Aide", status, kind: "agent" });
const entries: FinderEntry[] = [
  { ...folder("规划助手", [
    folder("需求整理", [call("汇总常见问题", "最近 7 天", "共 12 个问题。", 680)]),
    folder("排期核对", [call("检查里程碑", "发布日历", "周五可发布。", 336)]),
    call("读取计划", "版本 2.4", "范围包括搜索优化与导入功能。", 860),
    call("分配任务", "开发、复核", "已创建两个工作项。", 440),
  ], "running"), progress: 0.59, tokens: 50000, cost: 1.25, model: "Claude Opus" },
  { ...folder("开发助手", [
    folder("测试助手", [call("单元测试", "导入模块", "32 项通过。", 740), call("集成测试", "文件上传", "等待服务响应。", 510, "paused")], "paused"),
    folder("代码检查", [call("检查依赖", "依赖清单", "未发现冲突。", 640)]),
    folder("导入优化", [folder("性能测试", [call("压测报告", "一万行数据", "导入耗时 3.2 秒。", 2340)]), call("检查编码", "输入文件", "编码为 UTF-8。", 826)]),
    call("读取变更", "分支 release-2.4", "更新搜索和文件导入逻辑。", 1620),
  ], "running"), progress: 0.61, tokens: 134000, cost: 3.15, model: "GPT-5 Codex" },
  { ...folder("文档助手", [
    folder("链接检查", [call("检查链接", "发布说明", "帮助页返回 404。", 410, "failed")], "failed"),
    folder("文案校对", [call("术语检查", "发布说明", "已统一数据导入术语。", 1090)]),
    call("更新说明", "版本 2.4", "发布说明已生成。", 930),
  ], "paused"), tokens: 22650, cost: .33, model: "Gemini Pro" },
  { ...folder("审查助手", [], "paused"), tokens: 0, cost: 0, model: "Claude Opus" },
  { ...folder("发布助手", [folder("发布检查", [call("检查发布条件", "检查测试与文档", "等待测试结果。", 220, "paused"), call("构建清单", "发布文件", "已生成清单。", 1560)], "paused")]), tokens: 0, cost: 0, model: "Claude Sonnet" },
  { ...folder("支持助手", []), tokens: 0, cost: 0, model: "Gemini Flash" },
];

const runDescription = "今天 08:52 开始 · 已运行 1 小时 48 分";

export function AgentFinderPreview() {
  return <div inert className="w-full min-w-0">
    <AgentFinder motion="none" title="发布 v2.4" description={runDescription} entries={entries} />
  </div>;
}

function advanceRun(items: FinderEntry[]): FinderEntry[] {
  return items.map(item => {
    const entry = item.kind === "agent" ? { ...item, children: advanceRun(item.children) } : item;
    if (entry.status !== "running") return entry;
    const progress = Math.min(1, (entry.progress ?? 0) + .008);
    return { ...entry, progress, status: progress === 1 ? "done" : "running",
      tokens: entry.tokens + (entry.id === "开发助手" ? 1328 : 444), cost: (entry.cost ?? 0) + .02 };
  });
}

export function AgentFinderDemo() {
  const [items, set] = useState(entries);
  useEffect(() => {
    const timer = setInterval(() => set(advanceRun), 1500);
    return () => clearInterval(timer);
  }, []);
  return <AgentFinder title="发布 v2.4" description={runDescription} entries={items} onAction={(entry, action) => {
    function update(list: FinderEntry[]): FinderEntry[] {
      return list.filter(item => item.id !== entry.id || action !== "remove").map(item => {
        if (item.id === entry.id) return action === "pause" ? { ...item, status: "paused" } : { ...item, progress: 0, status: "running" };
        return item.kind === "agent" ? { ...item, children: update(item.children) } : item;
      });
    }
    set(update);
  }} />;
}

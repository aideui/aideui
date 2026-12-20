"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AgentBranches, AgentConsensus, AgentFinder, type FinderEntry } from "@aideui/core";

const groups = [
  [
    { id: "facts", name: "事实核查", task: "核对 18 条引用", start: 9, end: 25, tokens: 820 },
    { id: "style", name: "文字编辑", task: "统一报告语气", start: 9, end: 21, tokens: 580 },
  ],
  [
    { id: "market", name: "市场调研", task: "读取 12 份资料", start: 35, end: 59, tokens: 3800 },
    { id: "competitors", name: "竞品分析", task: "对比 5 家产品", start: 35, end: 54, tokens: 2300 },
    { id: "feedback", name: "客户反馈", task: "汇总支持工单", start: 35, end: 56, tokens: 3100 },
  ],
];

const motionQuery = "(prefers-reduced-motion: reduce)";
function listenToMotion(change: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

export function AgentBranchesDemo() {
  const [time, seek] = useState(46);
  const reduced = useSyncExternalStore(listenToMotion, () => window.matchMedia(motionQuery).matches, () => true);
  const [manual, play] = useState<boolean>();
  const playing = manual ?? !reduced;
  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => seek(time === 64 ? 0 : time + 1), time === 64 ? 1000 : 500);
    return () => clearTimeout(id);
  }, [playing, time]);
  return <div className="w-full space-y-4">
    <AgentBranches title="第四季度市场报告" lead="报告主笔" leadTokens={Math.min(7200, time * 160)}
      contextLimit={8000} duration={64} elapsed={time} groups={groups} />
    <div className="flex items-center gap-3">
      <button type="button" className="rounded-lg border border-fg-grey-200 px-3 py-2 text-sm text-fg-black" onClick={() => {
        if (!playing && time === 64) seek(0);
        play(!playing);
      }}>{playing ? "暂停" : time === 64 ? "重播" : "播放"}</button>
      <input type="range" aria-label="回放进度" min={0} max={64} value={time} className="min-w-0 flex-1 accent-accent"
        onChange={e => { play(false); seek(Number(e.target.value)); }} />
    </div>
  </div>;
}

const agents = ["架构师", "成本分析", "安全审查", "数据工程", "运维"].map((name, i) => ({ name, id: String(i) }));
const options = [
  { id: "ch", name: "ClickHouse", hint: "列式存储" },
  { id: "pg", name: "Postgres", hint: "自托管" },
  { id: "bq", name: "BigQuery", hint: "托管服务" },
];
const rounds = [
  [["ch", "高频聚合查询延迟更低。"], ["pg", "可沿用现有实例。"], ["pg", "现有权限审计已经覆盖。"], ["ch", "写入吞吐更高。"], ["bq", "无需维护集群。"]],
  [["ch", "满足实时分析要求。"], ["ch", "压测后单位存储成本更低。"], ["pg", "仍需完成列级权限审查。"], ["ch", "已验证批量导入。"], ["bq", "自建服务需要额外值班。"]],
  [["ch", "建议分区导入。"], ["ch", "预算内可运行。"], ["pg", "测试环境还没有完成审计。"], ["ch", "历史数据迁移已试跑。"], ["ch", "已有团队负责集群维护。"]],
].map(round => round.map(([optionId, reason], i) => ({ agentId: String(i), optionId, reason })));

export function AgentConsensusDemo() {
  return <AgentConsensus question="分析事件应该存在哪里？" agents={agents} options={options} rounds={rounds} />;
}

const call = (name: string, input: string, output: string, tokens: number, status: FinderEntry["status"] = "done"): FinderEntry =>
  ({ id: name, name, input, output, tokens, status, kind: "call" });
const folder = (name: string, children: FinderEntry[], status: FinderEntry["status"] = "done"): FinderEntry =>
  ({ id: name, name, children, tokens: 320, status, kind: "agent" });
const entries = [
  folder("规划助手", [call("读取计划", "版本 2.4", "范围包括搜索优化与导入功能。", 860), call("分配任务", "开发、复核", "已创建两个工作项。", 440)]),
  folder("开发助手", [call("读取变更", "分支 release-2.4", "更新搜索和文件导入逻辑。", 1620),
    folder("测试助手", [call("单元测试", "导入模块", "32 项通过。", 740), call("集成测试", "文件上传", "等待服务响应。", 510, "running")], "running")], "running"),
  folder("文档助手", [call("更新说明", "版本 2.4", "发布说明已生成。", 930)]),
  folder("审查助手", [call("检查依赖", "依赖清单", "未发现冲突。", 640), call("检查链接", "发布说明", "帮助页返回 404。", 410, "failed")], "failed"),
  folder("发布助手", [call("检查发布条件", "检查测试与文档", "等待测试结果。", 220, "running")], "running"),
  folder("支持助手", [call("汇总常见问题", "最近 7 天", "共 12 个问题。", 680)]),
];

export function AgentFinderDemo() {
  const [items, set] = useState(entries);
  return <AgentFinder title="发布 2.4" description="运行记录 · 09:42 开始" entries={items} onAction={(entry, action) => {
    function update(list: FinderEntry[]): FinderEntry[] {
      return list.filter(item => item !== entry || action !== "remove").map(item => {
        if (item === entry) return { ...item, status: action === "pause" ? "paused" : "running" };
        return item.kind === "agent" ? { ...item, children: update(item.children) } : item;
      });
    }
    set(update(items));
  }} />;
}

"use client";

import { useEffect, useState } from "react";
import { AgentTimeSplit, BeliefTrail, BreakdownChart, CommitTrail, type BeliefSource, type CommitEntry } from "@aideui/core";

export function AgentTimeSplitDemo() {
  return <AgentTimeSplit title="客服助手 · 本周" minutes={{ working: 1489, tools: 381, waiting: 641, idle: 219 }}
    href="/agent/workflow-run-timeline" />;
}

const trails: { question: string; sources: BeliefSource[] }[] = [
  { question: "周五可以发布吗？", sources: [
    { id: "a", title: "发布计划", domain: "计划与实际", reason: "里程碑已按期完成。", probability: .66, href: "/agent/plan-vs-actual" },
    { id: "b", title: "回归结果", domain: "测试记录", reason: "批量导出仍有失败。", probability: .38 },
    { id: "c", title: "修复记录", domain: "提交历史", reason: "修复已合并，单元测试通过。", probability: .72, href: "/agent/commit-trail" },
    { id: "d", title: "灰度回放", domain: "运行记录", reason: "两轮回放均未复现问题。", probability: .92, href: "/agent/workflow-run-timeline" },
  ] },
  { question: "需要新增客服席位吗？", sources: [
    { id: "e", title: "工单量", domain: "客服周报", reason: "待处理工单增加了两成。", probability: .68 },
    { id: "f", title: "耗时分布", domain: "周报", reason: "等待时间主要来自审批。", probability: .34, href: "/agent/agent-time-split" },
    { id: "g", title: "排班表", domain: "运营记录", reason: "晚班还可处理 40 条工单。", probability: .12 },
  ] },
];

export function BeliefTrailDemo() {
  const [topic, setTopic] = useState(0);
  const [read, setRead] = useState(1);
  const trail = trails[topic];
  useEffect(() => {
    if (read >= trail.sources.length) return;
    const timer = setTimeout(() => setRead(n => n + 1), 1200);
    return () => clearTimeout(timer);
  }, [read, trail]);
  return <div className="grid w-full min-w-0 gap-3">
    <div className="flex flex-wrap gap-3 text-sm">
      {["发布计划", "客服排班"].map((name, i) => <button key={name} type="button" aria-pressed={topic === i}
        className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-accent-soft" onClick={() => { setTopic(i); setRead(0); }}>{name}</button>)}
      <button type="button" className="ml-auto cursor-pointer text-fg-blue" onClick={() => setRead(0)}>重播</button>
    </div>
    <BeliefTrail key={topic} question={trail.question} sources={trail.sources} read={read} />
  </div>;
}

const records = [[3, 6, 6, 8, 3], [1, 7, 12, 11, 5], [4, 5, 11, 9, 5], [0, 1, 5, 4, 2], [7, 15, 22, 28, 26], [0, 1, 2, 2, 1]]
  .flatMap((row, i) => row.map((value, j) => ({
    dimensions: { 状态: ["积压", "待办", "进行中", "评审", "完成", "暂停"][i], 优先级: ["紧急", "高", "中", "低", "未定"][j], 团队: ["研发", "设计", "运营"][(i + j) % 3] },
    measures: { 任务数: value, 工时: value * (5 - j) },
  })));

export function BreakdownChartDemo() {
  return <BreakdownChart title="迭代 24" records={records} />;
}

const commits: CommitEntry[] = [
  { id: "2c43a6d", message: "重试失败的回调请求", author: "林安", time: "12 分钟前", details: "queue.ts · 最多重试三次" },
  { id: "481cbed", message: "更新版本号", author: "发布助手", time: "26 分钟前", kind: "release" },
  { id: "87b12dc", message: "合并发票导出分支", author: "周宁", time: "38 分钟前", kind: "merge", children: [
    { id: "318fb0c", message: "发票明细改为表格", author: "周宁", time: "41 分钟前" },
    { id: "a1c9f30", message: "嵌入中文字体", author: "林安", time: "42 分钟前" },
    { id: "4c7ed83", message: "接入导出路由", author: "周宁", time: "43 分钟前" },
  ] },
  { id: "3013a76", message: "修正金额舍入", author: "林安", time: "44 分钟前", kind: "fix" },
  { id: "02832db", message: "合并税率分支", author: "周宁", time: "48 分钟前", kind: "merge", children: [
    { id: "c326a58", message: "更新地区税率表", author: "林安", time: "51 分钟前" },
  ] },
];

export function CommitTrailDemo() {
  return <CommitTrail branch="main" commits={commits} defaultExpanded={["87b12dc"]} committing />;
}

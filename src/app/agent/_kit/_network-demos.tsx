"use client";

import { useEffect, useState } from "react";
import { AgentFlameGraph, AgentMetroMap, AgentOverlapMap, AgentQueue, type AgentQueueJob, type FlameSpan, type MetroStop } from "@aideui/core";

function span(label: string, ms: number, tokens: number, cost: number, children?: FlameSpan[]): FlameSpan {
  return { id: label, label, ms, tokens, cost, children };
}

export function AgentFlameGraphDemo() {
  const [retry, setRetry] = useState(false);
  const root = span("发布助手", 95000, 137500, 2.5, [
    span("任务规划", 18000, 42000, .72, [span("生成计划", 13000, 38000, .65)]),
    span("调研", 29000, 37000, .56, [span("检索", 11000, 8000, .12), span("分析文档", 17000, 26000, .42, [
      span("读取", 6000, 5000, .08), span("摘要", 10000, 20000, .31)])]),
    span("开发", 47000, 55000, 1.18, [span("生成补丁", 21000, 35000, .81),
      span("测试", 25000, 19000, .36, [{ ...span(retry ? "回归通过" : "回归失败", 16000, 10000, .15), id: "test", failed: !retry },
        span("测试报告", 8000, 8000, .18)])]),
  ]);
  return <AgentFlameGraph title="发布 v2.4" root={root} onRetry={() => setRetry(true)} />;
}

const network: MetroStop[] = [
  { id: "brief", label: "需求", x: 7, y: 50 }, { id: "split", label: "分工", x: 21, y: 50, below: true },
  { id: "search", label: "检索", x: 7, y: 16 }, { id: "read", label: "文档", x: 28, y: 16 },
  { id: "fix", label: "开发", x: 41, y: 32 }, { id: "test", label: "测试", x: 53, y: 32 },
  { id: "track", label: "跟进", x: 43, y: 50, below: true }, { id: "notes", label: "撰写", x: 34, y: 79, below: true },
  { id: "proof", label: "校对", x: 52, y: 79, below: true }, { id: "review", label: "评审", x: 65, y: 50 },
  { id: "qa", label: "压测", x: 77, y: 79, below: true }, { id: "sign", label: "签核", x: 83, y: 50, status: "waiting", detail: "确认发布 v2.4 到演示环境。" },
  { id: "prod", label: "发布", x: 93, y: 23 },
];
export function AgentMetroMapDemo() {
  const [stops, setStops] = useState(network);
  const decision = stops.find(s => s.id === "sign")?.status;
  return <AgentMetroMap title="发布 v2.4" stops={stops} lines={[
    { id: "lead", label: "规划", stops: ["brief", "split", "track", "review", "sign"], running: decision === "waiting" },
    { id: "dev", label: "开发", stops: ["split", "fix", "test", "review"], running: true },
    { id: "research", label: "调研", stops: ["search", "read", "fix"], running: true },
    { id: "writer", label: "写作", stops: ["split", "notes", "proof", "review"], running: true },
    { id: "qa", label: "质检", stops: ["review", "qa", "sign"] },
    { id: "ship", label: "运维", stops: ["sign", "prod"], running: decision === "approved" },
  ]} onDecision={(stop, ok) => setStops(old => old.map(s => s.id === stop.id ? { ...s, status: ok ? "approved" : "rejected" } : s))} />;
}

export function AgentOverlapMapDemo() {
  return <AgentOverlapMap title="协作冲突 · 6" agents={["林悦", "周宁", "陈言", "贺明", "李晗", "唐佳", "陆洋", "王睿", "叶青"].map((name, i) =>
    ({ name, id: String(i), side: i < 4 ? "left" : "right", model: ["Codex", "Claude", "Gemini"][i % 3] }))}
    conflicts={[
      { id: "file", agents: ["0", "4"], severity: "decision", label: "同一文件", detail: "两人正在修改发布配置，请确定合并顺序。" },
      { id: "sync", agents: ["1", "4"], severity: "warning", label: "未同步", detail: "回归分支落后主分支两个版本。" },
      { id: "version", agents: ["1", "5"], severity: "decision", label: "版本冲突", detail: "发布说明与依赖清单的目标版本不同。" },
      { id: "test", agents: ["2", "6"], severity: "info", label: "同一测试", detail: "两人都运行了登录回归测试。" },
      { id: "repeat", agents: ["3", "5"], severity: "warning", label: "重复执行", detail: "文档索引任务被重复调度。" },
      { id: "doc", agents: ["3", "7"], severity: "info", label: "同一文档", detail: "两人同时查阅发布说明。" },
    ]} />;
}

type Work = AgentQueueJob & { created: number; started?: number; ended?: number };
function createJob(i: number, created: number): Work {
  const title = ["更新路线图", "索引文档", "处理反馈", "检查链接", "生成摘要", "修复构建"][i % 6];
  return { id: String(i), created, status: "waiting", high: i % 6 === 5, title: title + " " + i, detail: "演示作业 #" + i + " · " + title };
}
function advance(state: { jobs: Work[]; tick: number; depth: number[] }, workers: number) {
  const tick = state.tick + 1;
  const jobs = state.jobs.map((job): Work => {
    if (job.status !== "running") return job;
    const progress = (job.progress ?? 0) + 10 + Number(job.id) % 6;
    return progress >= 100 ? { ...job, status: Number(job.id) % 7 === 0 ? "failed" : "done", ended: tick } : { ...job, progress };
  });
  const waiting = jobs.filter(j => j.status === "waiting").sort((a, b) => Number(!!b.high) - Number(!!a.high));
  for (let i = 1; i <= workers && waiting.length; i++) {
    if (jobs.filter(j => j.status === "running").length >= workers) break;
    if (jobs.some(j => j.status === "running" && j.worker === i)) continue;
    const next = waiting.shift()!;
    jobs[jobs.indexOf(next)] = { ...next, status: "running", started: tick, worker: i };
  }
  if (jobs.length < 36 && waiting.length < 6 && (tick % 2 === 0 || tick % 11 === 0)) jobs.push(createJob(jobs.length, tick));
  return { jobs, tick, depth: [...state.depth.slice(-39), jobs.filter(j => j.status === "waiting").length] };
}
function startQueue(workers: number) {
  return advance({ tick: 0, jobs: Array.from({ length: 7 }, (_, i) => createJob(i, 0)), depth: [7] }, workers);
}

export function AgentQueueDemo() {
  const [workers, setWorkers] = useState(4);
  const [paused, setPaused] = useState(false);
  const [state, update] = useState(() => startQueue(4));
  const finished = state.jobs.every(j => j.ended !== undefined);
  useEffect(() => {
    if (paused || finished) return;
    const timer = setInterval(() => update(prev => advance(prev, workers)), 1000);
    return () => clearInterval(timer);
  }, [paused, workers, finished]);
  const waits = state.jobs.flatMap(job => job.started === undefined ? [] : [job.started - job.created]).sort((a, b) => a - b);
  return <AgentQueue title="智能体作业" workers={workers} onWorkersChange={setWorkers} paused={paused} onPausedChange={setPaused}
    onReplay={finished ? () => { update(startQueue(workers)); setPaused(false); } : undefined}
    jobs={state.jobs} depth={state.depth} waitP95={waits[Math.ceil(waits.length * .95) - 1] ?? 0}
    throughput={state.jobs.filter(j => j.ended && j.ended > state.tick - 60).length} />;
}

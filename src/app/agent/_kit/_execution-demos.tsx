"use client";

import { useEffect, useState } from "react";
import { ParallelAttempts, RateLimitPlanner, RerankList, RunTransit, type PlannedRun } from "@aideui/core";

function useReplay(end: number, delay: number, start = 0) {
  const [tick, setTick] = useState(start);
  const [paused, pause] = useState(false);
  useEffect(() => {
    if (paused || tick >= end) return;
    const id = setTimeout(() => setTick(n => Math.min(n + 1, end)), delay);
    return () => clearTimeout(id);
  }, [tick, end, delay, paused]);
  return { tick, paused, pause, seek: setTick };
}

const action = "cursor-pointer rounded-lg px-2 py-1 text-sm text-fg-blue hover:bg-fg-grey-100";

const models = [
  { model: "Opus", strategy: "按退避策略重试", cost: .30, score: 87 },
  { model: "GPT", strategy: "模拟支付接口", cost: .26, score: 96 },
  { model: "Gemini", strategy: "等待网络请求结束", cost: .31, score: 91 },
];

export function ParallelAttemptsDemo() {
  const { tick, seek } = useReplay(24, 450, 7);
  const [selected, setSelected] = useState<string>();
  return <div className="grid w-full min-w-0 grid-cols-1 gap-2">
    <ParallelAttempts task="修复偶发失败的结账测试" selected={selected} onSelect={setSelected}
      attempts={models.map((model, i) => {
        const progress = Math.min(100, Math.round(tick * 100 / [20, 16, 24][i]));
        return { ...model, id: model.model, progress, cost: model.cost * progress / 100,
          status: progress === 100 ? "评分完成" : progress < 40 ? "修改代码" : "运行测试 " + Math.floor(progress / 5) + "/20" };
      })} />
    <div className="flex flex-wrap justify-between gap-2">
      <span role="status" className="text-sm">{selected && "已采用 " + selected}</span>
      <button className={action} type="button" onClick={() => { setSelected(undefined); seek(tick === 24 ? 0 : 24); }}>{tick === 24 ? "重播" : "完成评分"}</button>
    </div>
  </div>;
}

const initial: PlannedRun[] = [
  { id: "mail", label: "邮件分类", start: 480, duration: 180, rate: 45000 },
  { id: "leads", label: "线索调研", start: 600, duration: 300, rate: 82000 },
  { id: "report", label: "撰写报告", start: 690, duration: 240, rate: 74000 },
  { id: "review", label: "代码审查", start: 1110, duration: 180, rate: 38000 },
];

export function RateLimitPlannerDemo() {
  const [runs, setRuns] = useState(initial);
  return <div className="grid w-full min-w-0 grid-cols-1 gap-2">
    <RateLimitPlanner runs={runs} limit={120000} onChange={setRuns}
      onAdd={() => setRuns([...runs, { id: String(runs.length), label: "任务 " + (runs.length + 1), start: 600, duration: 150, rate: 52000 }])} />
    <button type="button" className={action + " justify-self-end"} onClick={() => setRuns(initial)}>恢复排程</button>
  </div>;
}

const chunks = [
  { id: "1", title: "创建密钥", excerpt: "在工作区设置中创建密钥，完成后复制并妥善保存。", similarity: .97, relevance: .31 },
  { id: "2", title: "轮换操作指南", excerpt: "先部署新密钥并验证请求成功，再撤销原密钥。", similarity: .94, relevance: .96 },
  { id: "3", title: "版本记录", excerpt: "新版本支持两把密钥同时生效，重叠期最长一天。", similarity: .91, relevance: .88 },
  { id: "4", title: "高峰期切换", excerpt: "先让少量实例切换到新凭据，再逐步更新其余实例。", similarity: .85, relevance: .93 },
  { id: "5", title: "安全说明", excerpt: "密钥由管理员分配，只展示末尾四位。", similarity: .81, relevance: .42 },
  { id: "6", title: "故障处理", excerpt: "发现鉴权失败时检查各实例所用版本。", similarity: .76, relevance: .73 },
];

export function RerankListDemo() {
  const { tick, paused, pause, seek } = useReplay(chunks.length, 1400);
  return <div className="grid w-full min-w-0 max-w-xl grid-cols-1 gap-2">
    <RerankList query="如何在不中断服务的情况下轮换密钥？" chunks={chunks} evaluated={tick} keep={3} paused={paused} onPauseChange={pause} />
    <button type="button" className={action + " justify-self-end"} onClick={() => { pause(false); seek(0); }}>重播</button>
  </div>;
}

export function RunTransitDemo() {
  const { tick, paused, pause, seek } = useReplay(60, 1000, 10);
  return <div className="grid w-full min-w-0 max-w-xl grid-cols-1 gap-2">
    <RunTransit title="客户资料迁移" from={{ name: "Postgres", region: "华东 1" }} to={{ name: "Supabase", region: "华南 1" }}
      progress={Math.round(tick / 60 * 100)} remaining={60 - tick} state={paused ? "failed" : tick === 60 ? "completed" : "running"}
      href="/agent/workflow-run-timeline" />
    <div className="flex justify-end gap-2">
      {tick < 60 && <button className={action} type="button" onClick={() => pause(!paused)}>{paused ? "重试" : "模拟失败"}</button>}
      <button className={action} type="button" onClick={() => { pause(false); seek(tick === 60 ? 0 : 60); }}>{tick === 60 ? "重播" : "完成迁移"}</button>
    </div>
  </div>;
}

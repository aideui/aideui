"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { motion as animated } from "motion/react";
import { TrendChart } from "./trend-chart";

export type AgentQueueJob = {
  id: string;
  title: string;
  status: "waiting" | "running" | "done" | "failed";
  high?: boolean;
  worker?: number;
  progress?: number;
  detail?: string;
};
export type AgentQueueProps = {
  title: ReactNode;
  jobs: AgentQueueJob[];
  workers: number;
  maxWorkers?: number;
  paused: boolean;
  onReplay?: () => void;
  onPausedChange: (paused: boolean) => void;
  onWorkersChange: (workers: number) => void;
  depth: number[];
  throughput: number;
  waitP95: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function AgentQueue({ title, jobs, workers, maxWorkers = 6, paused, onReplay, onPausedChange, onWorkersChange,
  depth, throughput, waitP95, locale = "zh", motion, className }: AgentQueueProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [pin, setPin] = useState<string>();
  const selected = jobs.find(j => j.id === pin);
  const waiting = jobs.filter(j => j.status === "waiting").sort((a, b) => Number(!!b.high) - Number(!!a.high));
  const running = jobs.filter(j => j.status === "running");
  const labels = { waiting: text("排队", "Waiting"), running: text("执行中", "Running"), done: text("完成", "Done"), failed: text("失败", "Failed") };
  const rows = Math.max(3, workers, waiting.length, ...running.map(j => j.worker ?? 0));
  const metrics = [
    [labels.waiting, waiting.length], [labels.running, running.length > workers ? String(running.length) : running.length + "/" + workers],
    [text("吞吐量", "Throughput"), throughput + text("/分", "/min")], [text("等待 P95", "Wait P95"), waitP95 + "s"],
  ];
  return <AgentCard title={title} className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") setPin(undefined); }}>
    <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
      <button type="button" className="cursor-pointer rounded-md bg-fg-grey-100 px-3 py-1.5" onClick={() => {
        if (onReplay) { setPin(undefined); onReplay(); }
        else onPausedChange(!paused);
      }}>{onReplay ? text("重播", "Replay") : paused ? text("恢复", "Resume") : text("暂停", "Pause")}</button>
      <button type="button" aria-label={text("减少工作位", "Remove worker")} disabled={workers <= 1} className="size-7 cursor-pointer rounded-md bg-fg-grey-100 disabled:opacity-40" onClick={() => onWorkersChange(workers - 1)}>−</button>
      <span>{workers}</span>
      <button type="button" aria-label={text("增加工作位", "Add worker")} disabled={workers >= maxWorkers} className="size-7 cursor-pointer rounded-md bg-fg-grey-100 disabled:opacity-40" onClick={() => onWorkersChange(workers + 1)}>+</button>
    </div>
    {running.length > workers && <p role="status" className="mt-2 text-xs text-fg-grey-600">
      {text("在途作业继续执行，空闲后缩减至 ", "Active jobs will finish before scaling down to ")}{workers}{text(" 个工作位", " workers")}
    </p>}
    <dl className="my-4 grid grid-cols-2 gap-2 text-sm tabular-nums sm:grid-cols-4">
      {metrics.map(([label, value]) => <div key={label}><dt className="text-xs text-fg-grey-600">{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <div className="relative text-xs" style={{ height: rows * 40 }}>
      {Array.from({ length: workers }, (_, i) => <div key={i} className="absolute left-[36%] flex h-8 w-[40%] items-center rounded-md border border-dashed border-fg-grey-200 px-1 text-fg-grey-600" style={{ top: i * 40 }}>#{i + 1}</div>)}
      {(["done", "failed"] as const).map((status, i) => <div key={status} style={{ top: i * 56 }}
        className={cn("absolute right-0 w-[21%] text-center", i ? "text-fg-red" : "text-fg-green-700")}>
        {labels[status]}<div className="text-base tabular-nums">{jobs.filter(j => j.status === status).length}</div></div>)}
      {[...waiting, ...running, ...jobs.filter(j => j.status === "done" || j.status === "failed")].map(job => {
        const busy = job.status === "running";
        const ended = !busy && job.status !== "waiting";
        const row = busy ? (job.worker ?? running.indexOf(job) + 1) - 1 : waiting.indexOf(job);
        return <animated.button key={job.id} type="button" disabled={ended} aria-hidden={ended} aria-pressed={pin === job.id}
          aria-label={job.title + " · " + labels[job.status]} title={job.title} initial={!reduced && job.high && !busy && !ended ? { top: (waiting.length - 1) * 40, left: "0%", width: "33%", opacity: 0 } : false}
          animate={{ top: ended ? job.status === "done" ? 0 : 56 : row * 40, left: ended ? "79%" : busy ? "36%" : "0%",
            width: ended ? "21%" : busy ? "40%" : "33%", opacity: ended ? 0 : 1 }}
          transition={{ duration: reduced ? 0 : .38 }}
          onClick={() => setPin(pin === job.id ? undefined : job.id)}
          className="absolute h-8 cursor-pointer truncate rounded-md border border-fg-grey-200 bg-fg-grey-50 px-1 text-left disabled:pointer-events-none aria-pressed:border-fg-blue">
          {busy && <span className="absolute inset-y-0 left-0 bg-fg-cyan-100" style={{ width: Math.max(0, Math.min(100, job.progress ?? 0)) + "%" }} />}
          <span className="relative">{job.high && <strong className="text-fg-yellow-700">↑ </strong>}{busy && "#" + (row + 1) + " "}{job.title}</span>
        </animated.button>;
      })}
    </div>
    {selected && <div className="my-2 rounded-lg bg-fg-grey-50 p-2 text-xs">
      <button type="button" className="float-end cursor-pointer" aria-label={text("关闭", "Close")} onClick={() => setPin(undefined)}>×</button>
      <strong>{selected.title} · {labels[selected.status]}</strong><p>{selected.detail}</p>
    </div>}
    <p className="my-2 text-xs text-fg-grey-600">{text("队列深度", "Queue depth")}</p>
    <TrendChart label={text("队列深度", "Queue depth")} variant="sparkline" locale={locale} motion={motion}
      points={depth.map((value, i) => ({ label: String(i + 1), value }))} />
  </AgentCard>;
}

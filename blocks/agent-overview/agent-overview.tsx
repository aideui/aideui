"use client";

import { useState, type KeyboardEvent } from "react";
import {
  AgentTimeSplit,
  LatencyRange,
  TokenBudget,
  ToolActivity,
  type ActivityDay,
  type BudgetRun,
  type LatencySample,
} from "@aideui/core";

const tools = ["检索", "文档", "日历", "邮件", "代码"];
const days = Array.from({ length: 14 }, (_, i) => ({
  date: "12-" + String(i + 4).padStart(2, "0"),
  counts: Object.fromEntries(tools.map((t, j) => [t, (i * 17 + j * 9) % 38])),
}));
const runs = Array.from({ length: 24 }, (_, i) => ({
  id: "运行 " + (i + 1),
  model: ["Orion", "Echo", "Nova"][i % 3],
  tokens: i === 16 ? 290000 : 82000 + ((i * 39000) % 150000),
}));
const samples = Array.from({ length: 14 }, (_, i) => ({
  id: String(i),
  hour: i + 9 + ":00",
  p50: 420 + i * 47,
  p95: 1200 + i * 68 + (i === 9 ? 860 : 0),
}));
const titles = ["工具调用", "本周时间分配", "每次运行用量", "响应时间", "客户数据迁移", "下次运行"];

export interface AgentOverviewProps {
  activity?: ActivityDay[];
  toolNames?: string[];
  budgetRuns?: BudgetRun[];
  limit?: number;
  latency?: LatencySample[];
  minutes?: { working: number; tools: number; waiting: number; idle: number };
  migration?: { source: string; destination: string; completed: number; total: number };
  next?: { label: string; start: string; end: string; note: string };
  onOpen?: (card: string) => void;
}

function navigate(e: KeyboardEvent<HTMLElement>) {
  if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
  const points = Array.from(e.currentTarget.querySelectorAll("button[aria-pressed]"));
  const index = points.indexOf(e.target as Element);
  if (index < 0) return;
  e.preventDefault();
  (points[index + (e.key === "ArrowLeft" ? -1 : 1)] as HTMLButtonElement | undefined)?.focus();
}

export function AgentOverview({
  activity = days,
  toolNames = tools,
  budgetRuns = runs,
  limit = 250000,
  latency = samples,
  minutes = { working: 1482, tools: 378, waiting: 621, idle: 239 },
  migration = { source: "业务库", destination: "分析库", completed: 18400, total: 32000 },
  next = { label: "更新客户索引", start: "09:00", end: "10:00", note: "每天运行 · 北京时间" },
  onOpen,
}: AgentOverviewProps) {
  const [detail, view] = useState<number>();
  const open = (i: number) => () => (onOpen ? onOpen(titles[i]) : view(i));
  const action = (i: number) => (
    <button
      type="button"
      className="cursor-pointer text-xs text-fg-blue"
      aria-label={"打开" + titles[i]}
      onClick={open(i)}
    >
      打开 ↗
    </button>
  );
  const ratio = migration.total ? Math.min(100, Math.round((100 * migration.completed) / migration.total)) : 0;
  const summaries = [
    activity.map((day) => day.date + " · " + toolNames.map((t) => t + " " + (day.counts[t] ?? 0)).join(" · ")),
    [
      "工作 " + minutes.working + " 分钟",
      "工具 " + minutes.tools + " 分钟",
      "等待 " + minutes.waiting + " 分钟",
      "空闲 " + minutes.idle + " 分钟",
    ],
    budgetRuns.map((r) => r.id + " · " + r.model + " · " + r.tokens + " tokens"),
    latency.map((s) => s.hour + " · P50 " + s.p50 + " ms · P95 " + s.p95 + " ms"),
    [
      migration.source + " → " + migration.destination,
      "已迁移 " + migration.completed + " 条",
      "剩余 " + (migration.total - migration.completed) + " 条",
    ],
    [next.label, next.start + " – " + next.end, next.note],
  ];
  return (
    <section aria-label="智能体运行概览" className="mx-auto grid max-w-6xl min-w-0 gap-4 md:grid-cols-2">
      <ToolActivity className="min-w-0" title={titles[0]} action={action(0)} days={activity} tools={toolNames} />
      <div className="min-w-0" onKeyDown={navigate}>
        <AgentTimeSplit className="h-full" title={titles[1]} onOpen={open(1)} minutes={minutes} />
      </div>
      <TokenBudget className="min-w-0" title={titles[2]} action={action(2)} runs={budgetRuns} limit={limit} />
      <LatencyRange className="min-w-0" title={titles[3]} samples={latency} target={2000} onOpen={open(3)} />
      {[4, 5].map((i) => (
        <article key={i} className="rounded-xl border border-fg-grey-200 bg-background p-4 text-sm">
          <div className="mb-5 flex justify-between">
            <strong>{titles[i]}</strong>
            {action(i)}
          </div>
          {i === 4 ? (
            <>
              <div className="mb-3 flex justify-between">
                <span>{migration.source}</span>
                <span>{ratio}%</span>
                <span>{migration.destination}</span>
              </div>
              <progress className="w-full accent-fg-blue" max={100} value={ratio} aria-label="迁移进度" />
              <p className="mt-2 text-xs text-fg-grey-600">
                {migration.completed.toLocaleString("en-US")} / {migration.total.toLocaleString("en-US")} 条
              </p>
            </>
          ) : (
            <>
              <div className="flex justify-between text-xs">
                <span>{next.start}</span>
                <span>{next.end}</span>
              </div>
              <div className="my-2 rounded-lg border-l-4 border-fg-violet-400 bg-fg-grey-50 p-2">{next.label}</div>
              <p className="text-xs text-fg-grey-600">{next.note}</p>
            </>
          )}
        </article>
      ))}
      {detail !== undefined && (
        <dialog
          ref={(el) => {
            if (el && !el.open) {
              if (el.showModal) el.showModal();
              else el.open = true;
            }
          }}
          onCancel={() => view(undefined)}
          aria-label={titles[detail]}
          className="fixed inset-0 m-auto max-h-[75vh] w-96 max-w-[90vw] overflow-auto rounded-xl bg-background p-5 text-fg-black shadow-lg backdrop:bg-black/30"
        >
          <div className="mb-3 flex justify-between">
            <strong>{titles[detail]}</strong>
            <button type="button" className="cursor-pointer text-fg-blue" onClick={() => view(undefined)}>
              关闭
            </button>
          </div>
          {summaries[detail].map((line, i) => (
            <p key={i} className="border-t border-fg-grey-200 py-2 text-sm">
              {line}
            </p>
          ))}
        </dialog>
      )}
    </section>
  );
}

"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, sharePercentages, type AgentLocale } from "./agent-utils";

export type ModelUsageRecord = {
  provider: string;
  model: string;
  task: string;
  tokens: number;
  cost: number;
  requests: number;
};
type Metric = "tokens" | "cost" | "requests";
export type ModelUsageProps = {
  title: ReactNode;
  records: ModelUsageRecord[];
  currency?: string;
  /** Previous totals for the same reporting interval. */
  previous?: Partial<Record<Metric, number>>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const fills = ["bg-fg-red-500", "bg-fg-yellow-500", "bg-fg-green-500", "bg-fg-blue-500", "bg-fg-violet-400"];

export function ModelUsage({ title, records, previous, currency = "USD", locale = "zh", motion = "auto", className }: ModelUsageProps) {
  const [metric, setMetric] = useState<Metric>("tokens");
  const [selected, setSelected] = useState<string>();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const metrics = { tokens: "Tokens", cost: text("费用", "Cost"), requests: text("请求", "Requests") };
  const fmt = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, notation: "compact",
    ...(metric === "cost" ? { style: "currency", currency } : {}) });
  function group(rows: ModelUsageRecord[], key: "task" | "model" | "provider") {
    const map = new Map<string, number>();
    for (const row of rows) {
      const value = row[metric];
      map.set(row[key], (map.get(row[key]) ?? 0) + (Number.isFinite(value) && value > 0 ? value : 0));
    }
    return Array.from(map, ([name, value]) => ({ name, value }));
  }
  const providers = group(records, "provider");
  const total = providers.reduce((sum, p) => sum + p.value, 0);
  const max = providers.reduce((largest, p) => Math.max(largest, p.value), 0) || 1;
  const baseline = previous?.[metric];
  const change = baseline && Number.isFinite(baseline) && baseline > 0 ? (total / baseline - 1) * 100 : undefined;
  const active = providers.find(p => p.name === selected);
  const rows = active ? records.filter(row => row.provider === active.name) : records;
  const tasks = group(rows, "task");
  const percentages = sharePercentages(tasks.map(task => task.value));
  const subtotal = active?.value ?? total;
  return <AgentCard className={cn("w-full", className)}>
    <div className="grid min-w-0 grid-cols-1 gap-4 text-xs tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{title} <strong className="text-sm">{fmt.format(total)}</strong>
          {change !== undefined && <span className={cn("ml-2", change < 0 ? "text-fg-red" : "text-fg-green-500")}>
            {text("较上期 ", "vs prior ")}{change > 0 ? "+" : ""}{change.toFixed(1)}%
          </span>}
        </span>
        <div className="flex flex-wrap gap-1">{(Object.keys(metrics) as Metric[]).map(key => <button key={key} type="button"
          aria-pressed={metric === key} onClick={() => setMetric(key)} className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100">{metrics[key]}</button>)}</div>
      </div>
      <div className="overflow-x-auto">
        <div className="flex gap-2" style={{ minWidth: providers.length * 72 }}>
          {providers.map((p, i) => <button type="button" ref={node => { buttons.current[i] = node; }} key={p.name}
            className={cn("flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2 rounded-lg p-1", active === p && "bg-accent-soft")}
            aria-pressed={p === active} onClick={() => setSelected(active === p ? undefined : p.name)}
            onKeyDown={e => {
              if (e.key === "Escape") { setSelected(undefined); return; }
              if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const index = e.key === "Home" ? 0 : e.key === "End" ? providers.length - 1 :
                Math.max(0, Math.min(providers.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
              setSelected(providers[index].name);
              buttons.current[index]?.focus();
            }}>
            <span className="flex h-40 w-full flex-col items-center justify-end gap-1">
              {fmt.format(p.value)}
              <span className={cn("flex w-3/5 max-w-20 flex-col-reverse overflow-hidden rounded-t-md", !reduced && "transition-[height] duration-300")}
                style={{ height: 135 * p.value / max }}>
                {group(records.filter(row => row.provider === p.name), "model").map((model, j) =>
                  <i aria-hidden key={model.name} className={cn(model.value > 0 && "border-t border-background", fills[i % fills.length])}
                    style={{ height: p.value ? model.value / p.value * 100 + "%" : 0, opacity: Math.max(.25, 1 - .26 * j) }} />)}
              </span>
            </span>
            <span className="max-w-full truncate">{p.name}</span>
          </button>)}
        </div>
      </div>
      <div role="status" className="grid gap-2 border-t border-fg-grey-100 pt-3">
        <strong>{active?.name ?? text("全部模型", "All models")} · {fmt.format(subtotal)}</strong>
        {active && <div className="flex flex-wrap gap-2">{group(rows, "model").map(model =>
          <span key={model.name} className="rounded-lg bg-fg-grey-100 px-2 py-1">{model.name} · {fmt.format(model.value)}</span>)}</div>}
        <div className="grid gap-3 sm:grid-cols-2">{tasks.map((task, i) => {
          const percent = subtotal ? task.value / subtotal * 100 : 0;
          return <div key={task.name} className="flex items-center gap-2">
            <span className="w-16 truncate">{task.name}</span>
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-fg-grey-100"><i className={cn("block h-full", fills[i % fills.length])} style={{ width: percent + "%" }} /></span>
            <span className="w-10 text-right">{percentages[i]}%</span>
          </div>;
        })}</div>
      </div>
    </div>
  </AgentCard>;
}

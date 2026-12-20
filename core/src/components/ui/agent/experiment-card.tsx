"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

import { AnimatedNumber } from "../../../internal/animated-number";
import type { MotionPreference } from "../../../lib/motion";

export type ExperimentMetric = { id: string; label: string; lowerIsBetter?: boolean; format?: Intl.NumberFormatOptions };
export type ExperimentVariant = { id: string; label: string; values: Record<string, number> };
export type ExperimentCardProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  metrics: ExperimentMetric[];
  variants: ExperimentVariant[];
  winner?: string;
  onWinnerChange?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ExperimentCard({ title, subtitle, metrics, variants, winner, onWinnerChange, locale = "zh", motion, className }: ExperimentCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [hover, setHover] = useState(false);
  const [metricId, setMetric] = useState<string>();
  const metric = metrics.find(m => m.id === metricId) ?? metrics[0];
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const open = expanded || hover;
  const picked = variants.find(v => v.id === winner);
  if (!metric || !variants.length) return <AgentCard title={title} className={className}>{text("暂无实验数据", "No experiment data")}</AgentCard>;
  const value = (v: ExperimentVariant) => v.values[metric.id];
  const valid = variants.filter(v => Number.isFinite(value(v)));
  const best = [...valid].sort((a,b) => metric.lowerIsBetter ? value(a) - value(b) : value(b) - value(a))[0];
  const base = value(variants[0]);
  const max = Math.max(1e-9, ...valid.map(v => Math.abs(value(v))));
  const lift = (v: ExperimentVariant) => {
    if (!base || !Number.isFinite(base) || !Number.isFinite(value(v))) return "—";
    const change = (value(v) - base) / Math.abs(base);
    return change.toLocaleString(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
  };
  return <AgentCard className={cn("w-full max-w-sm", className)}
    onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
    onKeyDown={e => { if (e.key === "Escape") { setExpanded(false); setHover(false); e.currentTarget.querySelector("button")?.focus(); } }}>
    <button type="button" aria-expanded={open} className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 text-left"
      onClick={() => { setExpanded(!expanded); setHover(false); }}>
      <span className="flex min-w-0 flex-col gap-1"><strong className="text-sm">{title}</strong><span className="text-xs text-fg-grey-600">{subtitle}</span></span>
      <span className="rounded-md bg-fg-green-50 px-2 py-1 text-xs text-fg-green-700">
        {picked ? text("已选 ", "Winner ") + picked.id : best ? best.id + " · " + lift(best) : "—"}
      </span>
    </button>
    {open && <div className="mt-4 space-y-3 text-xs" onFocus={() => setExpanded(true)}>
      <div className="flex flex-wrap gap-1">{metrics.map(m => <button key={m.id} type="button" aria-pressed={metric === m}
        onClick={() => { setMetric(m.id); setExpanded(true); }} className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-100">{m.label}</button>)}</div>
      {variants.map((v, i) => <button type="button" key={v.id} aria-label={text("选择 ", "Choose ") + v.id + " " + v.label}
        disabled={!onWinnerChange || !Number.isFinite(value(v))} aria-pressed={v === picked} onClick={() => { setExpanded(true); onWinnerChange?.(v.id); }}
        className="block w-full space-y-2 rounded-md p-1 text-left enabled:cursor-pointer enabled:hover:bg-fg-grey-50 aria-pressed:ring-1 aria-pressed:ring-fg-blue">
        <span className="flex flex-wrap items-center gap-2">
          <strong>{v.id}</strong><span className="mr-auto">{v.label}</span>
          {Number.isFinite(value(v)) ? <AnimatedNumber value={value(v)} formatOptions={metric.format} locale={locale} motion={motion} /> : "—"}
          <span className={cn("rounded-md px-1", best === v ? "bg-fg-green-50 text-fg-green-700" : "text-fg-grey-600")}>{i ? lift(v) : text("基准", "Base")}</span>
        </span>
        <span className="block h-1 rounded-full bg-fg-grey-100">
          <span className={cn("block h-full rounded-full motion-safe:transition-[width]", ["bg-fg-grey-400", "bg-fg-blue-400", "bg-fg-cyan-500"][i % 3])}
            style={{ width: (Number.isFinite(value(v)) ? Math.abs(value(v)) / max * 100 : 0) + "%" }} />
        </span>
      </button>)}
      <p role="status" className="border-t border-fg-grey-100 pt-3 text-fg-grey-600">{picked ? text("获胜方案 · ", "Winner · ") + picked.label : onWinnerChange ? text("点击方案选出赢家", "Pick a winner") : text("只读", "Read only")}</p>
    </div>}
  </AgentCard>;
}

"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { sharePercentages, pick, type AgentLocale } from "./agent-utils";

import { AnimatedNumber } from "../../../internal/animated-number";
import { TrendChart, type TrendPoint } from "./trend-chart";

export type UsagePeriod = {
  label: string;
  credits: number;
  categories: { name: string; used: number }[];
  daily: TrendPoint[];
  limits: { name: string; used: number; max: number }[];
};

export type UsageMeterProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  periods: UsagePeriod[];
  threshold?: number;
  onPeriodChange?: (period: UsagePeriod) => void;
  onUpgrade?: (period: UsagePeriod) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const shades = ["bg-fg-blue-500", "bg-fg-blue-400", "bg-fg-blue-300", "bg-fg-cyan-300", "bg-fg-grey-300"];
const positive = (n: number) => Number.isFinite(n) ? Math.max(0, n) : 0;
const ratio = (used: number, limit: number) => limit > 0 ? used / limit : used > 0 ? 1 : 0;

export function UsageMeter({ title, subtitle, periods, threshold = .9, onPeriodChange, onUpgrade, locale = "zh", motion = "auto", className }: UsageMeterProps) {
  const [selected, setSelected] = useState<string>();
  const [active, setActive] = useState<string>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const period = periods.find(item => item.label === selected) ?? periods[0];
  if (!period) return <AgentCard title={title} className={className}>{text("暂无用量", "No usage")}</AgentCard>;
  const values = period.categories.map(item => positive(item.used));
  const shares = sharePercentages(values);
  const total = values.reduce((a, b) => a + b, 0);
  const cap = positive(period.credits);
  const fraction = ratio(total, cap);
  const highest = Math.max(fraction, ...period.limits.map(limit => ratio(positive(limit.used), positive(limit.max))));
  const format = new Intl.NumberFormat(locale);
  const amount = (value: number) => <AnimatedNumber value={value} locale={locale} motion={motion} />;
  const focused = period.categories.findIndex(item => item.name === active);
  return <AgentCard title={title} subtitle={subtitle} className={cn("w-full", className)}
    footer={highest >= threshold && <div className="flex flex-wrap items-center justify-between gap-2">
      <SoftBadge tone={highest >= 1 ? "red" : "yellow"}>{highest >= 1 ? text("已达上限", "Limit reached") : text("接近上限", "Near limit")}</SoftBadge>
      {onUpgrade && <button type="button" className="cursor-pointer rounded-lg bg-fg-blue px-3 py-2 text-xs text-white" onClick={() => onUpgrade(period)}>{text("调整套餐", "Upgrade")}</button>}
    </div>}>
    <div className="grid grid-cols-1 gap-3 text-xs tabular-nums">
      <div className="flex flex-wrap gap-1">{periods.map(item => <button key={item.label} type="button" aria-pressed={item === period}
        onClick={() => { setSelected(item.label); onPeriodChange?.(item); setActive(undefined); }} className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100">{item.label}</button>)}</div>
      <div role="status" className="flex flex-wrap items-center gap-2">
        <strong className="inline-flex text-xl">{amount(total)}</strong> / {format.format(cap)} {text("积分", "credits")}
        <span className={cn("ml-auto", fraction >= 1 && "text-fg-red")}>{cap ? Math.round(fraction * 100) + "%" : "—"}</span>
      </div>
      <div className="relative">
        <div className="flex h-3 overflow-hidden rounded-full bg-fg-grey-100">
          {period.categories.map((item, i) => <button type="button" key={item.name} aria-label={item.name + " " + values[i]}
            onMouseEnter={() => setActive(item.name)} onMouseLeave={() => setActive(undefined)} onFocus={() => setActive(item.name)} onBlur={() => setActive(undefined)}
            onClick={() => setActive(item.name)}
            className={cn("cursor-pointer", shades[i % shades.length], active && active !== item.name && "opacity-40", !reduced && "transition-[width] duration-300")}
            style={{ width: values[i] / (Math.max(total, cap) || 1) * 100 + "%", transformOrigin: "left", animation: reduced ? undefined : "forge-meter-fill 420ms ease-out" }} />)}
        </div>
        {focused >= 0 && <span role="tooltip" className="pointer-events-none absolute bottom-full left-0 rounded-lg bg-background px-2 py-1 shadow-sm">{active} · {format.format(values[focused])} · {shares[focused]}%</span>}
      </div>
      {period.categories.map((item, i) => <div key={item.name} className={cn("flex items-center gap-2", active === item.name && "font-semibold text-fg-blue")}>
        <i className={cn("size-2 rounded-sm", shades[i % shades.length])} /><span className="mr-auto">{item.name}</span>{amount(values[i])}<span className="w-9 text-right text-fg-grey-700">{shares[i]}%</span>
      </div>)}
      <span className="text-fg-grey-700">{text("每日用量", "Daily usage")}</span>
      <TrendChart variant="sparkline" points={period.daily} label={text("每日用量", "Daily usage")} locale={locale} motion={motion} />
      <div className="grid grid-cols-3 gap-2">{period.limits.map(limit => {
        const used = ratio(positive(limit.used), positive(limit.max));
        return <div key={limit.name} className="grid gap-1">
          <strong>{limit.name}</strong><span>{limit.used} / {limit.max}</span>
          <span className="h-1 overflow-hidden rounded-full bg-fg-grey-100"><i className={cn("block h-full", used >= 1 ? "bg-fg-red" : "bg-fg-blue-400")} style={{ width: Math.min(100, used * 100) + "%" }} /></span>
        </div>;
      })}</div>
    </div>
  </AgentCard>;
}

"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, sharePercentages, type AgentLocale } from "./agent-utils";

import { motion as animated } from "motion/react";
import { AnimatedNumber } from "../../../internal/animated-number";

export type BreakdownPeriod = {
  label: string;
  /** Percentage change relative to the previous period. */
  change?: number;
  items: { id: string; label: string; value: number }[];
};

export type CompactBreakdownProps = {
  title: ReactNode;
  periods: BreakdownPeriod[];
  defaultPeriod?: string;
  formatOptions?: Intl.NumberFormatOptions;
  onPeriodChange?: (label: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const shades = ["bg-fg-blue-500", "bg-fg-blue-400", "bg-fg-blue-300", "bg-fg-cyan-300", "bg-fg-grey-300"];

export function CompactBreakdown({ title, periods, defaultPeriod, formatOptions, onPeriodChange, locale = "zh", motion = "auto", className }: CompactBreakdownProps) {
  const [choice, setChoice] = useState(defaultPeriod);
  const reduced = useReducedMotion(motion);
  const period = periods.find(p => p.label === choice) ?? periods[0];
  const colors = Array.from(new Set(periods.flatMap(p => p.items.map(item => item.id))));
  const items = (period?.items ?? []).map(item => ({
    ...item, color: shades[colors.indexOf(item.id) % shades.length],
    value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0,
  })).sort((a, b) => b.value - a.value);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const percentages = sharePercentages(items.map(item => item.value));
  const share = (value: number) => total > 0 ? 100 * value / total : 0;
  const amount = (value: number) => <AnimatedNumber value={value} locale={locale} formatOptions={formatOptions} motion={motion} />;
  return <AgentCard size="sm" className={cn("w-full", className)}
    footer={total > 0 && <span className="text-xs text-fg-grey-700">{pick(locale, "占比最高", "Largest")} · {items[0].label}</span>}>
    <div className="grid min-w-0 grid-cols-1 gap-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>{title}</strong>
        <div className="flex flex-wrap gap-1">{periods.map(p => <button type="button" key={p.label} aria-pressed={p === period}
          className="cursor-pointer rounded-lg px-2 py-1 text-xs aria-pressed:bg-fg-grey-100"
          onClick={() => { setChoice(p.label); onPeriodChange?.(p.label); }}>{p.label}</button>)}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2" role="status">
        <strong className="inline-flex text-2xl">{amount(total)}</strong>
        {period?.change !== undefined && Number.isFinite(period.change) && <SoftBadge tone={period.change < 0 ? "red" : "green"}>
          {period.change > 0 ? "+" : ""}{period.change}%
        </SoftBadge>}
      </div>
      <div aria-hidden className="flex h-2 overflow-hidden rounded-full bg-fg-grey-100">
        {items.map(item => <animated.i key={item.id} layout={!reduced} className={item.color}
          style={{ width: share(item.value) + "%" }} />)}
      </div>
      <ol className="grid gap-3">{items.map((item, index) => <animated.li layout={!reduced && "position"} key={item.id}
        className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
        <i aria-hidden className={cn("size-2 rounded-sm", item.color)} />
        <span className="min-w-14 flex-1 truncate" title={item.label}>{item.label}</span>
        {amount(item.value)}
        <span className="w-9 text-right text-fg-grey-700">{percentages[index]}%</span>
      </animated.li>)}</ol>
    </div>
  </AgentCard>;
}

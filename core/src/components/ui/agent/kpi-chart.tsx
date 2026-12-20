"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type KpiSeries = { label: string; values: number[] };
export type KpiChartProps = {
  title: ReactNode;
  value: number;
  change?: number;
  dates: string[];
  series: KpiSeries[];
  formatOptions?: Intl.NumberFormatOptions;
  locale?: AgentLocale;
  className?: string;
};

const strokes = ["text-fg-blue-500", "text-fg-red-400", "text-fg-violet-400", "text-fg-green-500", "text-fg-grey-500"];

export function KpiChart({ title, value, change, dates, series, formatOptions, locale = "zh", className }: KpiChartProps) {
  const [cursor, setCursor] = useState<number>();
  const fmt = new Intl.NumberFormat(locale, formatOptions);
  const numbers = series.flatMap(item => item.values.slice(0, dates.length)).filter(Number.isFinite);
  const min = Math.min(0, ...numbers);
  const max = Math.max(0, ...numbers);
  const span = max - min || 1;
  const x = (index: number) => dates.length > 1 ? index / (dates.length - 1) * 100 : 50;
  const y = (n: number) => 100 * (max - n) / span;
  const current = cursor !== undefined && dates[cursor] !== undefined ? cursor : undefined;
  const detail = (index: number) => series.map((item, i) => ({
    label: item.label, color: strokes[i % strokes.length],
    value: Number.isFinite(item.values[index]) ? fmt.format(item.values[index]) : "—",
  }));
  return <AgentCard title={title} className={cn("w-full", className)}>
    <div className="flex flex-wrap items-center gap-2 tabular-nums">
      <strong className="text-2xl">{fmt.format(value)}</strong>
      {change !== undefined && <SoftBadge tone={change < 0 ? "red" : "green"}>{change > 0 ? "+" : ""}{fmt.format(change)}</SoftBadge>}
    </div>
    {dates.length > 0 && <div className="mt-5 flex gap-2 text-xs text-fg-grey-700">
      <div className="flex h-40 flex-col justify-between">{[max, (max + min) / 2, min].map((n, i) => <span key={i}>{fmt.format(n)}</span>)}</div>
      <div className="min-w-0 flex-1">
        <div className="relative h-40 cursor-crosshair" role="slider" tabIndex={0}
          aria-label={pick(locale, "按日期查看指标", "View metrics by date")} aria-valuemin={1} aria-valuemax={dates.length}
          aria-valuenow={(current ?? 0) + 1} aria-valuetext={[dates[current ?? 0], ...detail(current ?? 0).map(item => item.label + " " + item.value)].join(" · ")}
          onFocus={() => setCursor(0)} onBlur={() => setCursor(undefined)}
          onPointerMove={e => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width) setCursor(Math.round(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)) * (dates.length - 1)));
          }}
          onPointerLeave={() => setCursor(undefined)}
          onKeyDown={e => {
            const index = current ?? 0;
            if (e.key === "Escape") setCursor(undefined);
            else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
              e.preventDefault();
              setCursor(e.key === "Home" ? 0 : e.key === "End" ? dates.length - 1 :
                Math.min(dates.length - 1, Math.max(0, index + (e.key === "ArrowLeft" ? -1 : 1))));
            }
          }}>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full overflow-visible">
            {[0, 50, 100].map(level => <line key={level} x1="0" x2="100" y1={level} y2={level} stroke="currentColor" className="text-fg-grey-200" vectorEffect="non-scaling-stroke" />)}
            {series.map((item, i) => <path key={item.label} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke"
              className={strokes[i % strokes.length]} d={dates.map((_, j) => Number.isFinite(item.values[j])
                ? (Number.isFinite(item.values[j - 1]) ? "L" : "M") + x(j) + " " + y(item.values[j]) : "").join(" ")} />)}
          </svg>
          {current !== undefined && <>
            <div className="pointer-events-none absolute inset-y-0 border-l border-dashed border-fg-grey-500" style={{ left: x(current) + "%" }} />
            <div role="tooltip" className="pointer-events-none absolute top-0 z-10 grid w-36 max-w-full gap-1 rounded-lg border border-fg-grey-200 bg-background p-2 text-fg-black shadow-sm"
              style={{ left: x(current) + "%", transform: "translateX(-" + x(current) + "%)" }}>
              <strong>{dates[current]}</strong>
              {detail(current).map(item => <span key={item.label} className="flex items-center gap-1">
                <i className={cn("size-2 shrink-0 rounded-full bg-current", item.color)} /><span className="truncate">{item.label}</span><span className="ml-auto">{item.value}</span>
              </span>)}
            </div>
          </>}
        </div>
        <div className="mt-2 flex justify-between gap-1">{Array.from(new Set([0, Math.floor((dates.length - 1) / 2), dates.length - 1])).map(i => <span key={i} className="truncate">{dates[i]}</span>)}</div>
      </div>
    </div>}
    <div className="mt-4 flex flex-wrap gap-3 text-xs">{series.map((item, i) => <span key={item.label} className="inline-flex items-center gap-1">
      <i className={cn("size-2 rounded-full bg-current", strokes[i % strokes.length])} />{item.label}
    </span>)}</div>
  </AgentCard>;
}

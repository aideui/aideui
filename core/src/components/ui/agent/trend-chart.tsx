"use client";

import { useId, useState } from "react";
import { motion as animated } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type TrendPoint = { label: string; value: number; previous?: number };
export type TrendChartProps = {
  label: string;
  points: TrendPoint[];
  variant?: "line" | "area" | "bar" | "sparkline";
  /** Pass null when no point is active in a synchronized group. */
  activeIndex?: number | null;
  onActiveIndexChange?: (index: number | null) => void;
  formatOptions?: Intl.NumberFormatOptions;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function TrendChart({ label, points, variant = "line", activeIndex, onActiveIndexChange, formatOptions, locale = "zh", motion = "auto", className }: TrendChartProps) {
  const reduced = useReducedMotion(motion);
  const gradient = useId();
  const [local, setLocal] = useState<number | null>(null);
  const active = activeIndex === undefined ? local : activeIndex;
  const index = active !== null && points[active] ? active : null;
  const fmt = new Intl.NumberFormat(locale, formatOptions);
  const tiny = variant === "sparkline";
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const count = points.length;
  if (!count) return <div className={className}>{text("暂无数据", "No data")}</div>;
  const values = points.flatMap(p => [p.value, p.previous ?? 0]).filter(Number.isFinite);
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const x = (i: number) => (i + .5) * 100 / count;
  const y = (n: number) => 96 - 92 * ((Number.isFinite(n) ? n : 0) - low) / (high - low || 1);
  const line = points.map((p, i) => (i ? "L" : "M") + x(i) + " " + y(p.value)).join(" ");
  const previous = points.map((p, i) => p.previous === undefined ? "" :
    (points[i - 1]?.previous === undefined ? "M" : "L") + x(i) + " " + y(p.previous)).join(" ");
  const transition = { duration: reduced ? 0 : .32 };
  function select(next: number | null) {
    if (activeIndex === undefined) setLocal(next);
    onActiveIndexChange?.(next);
  }
  const point = points[index ?? count - 1];
  const detail = point.label + " · " + fmt.format(point.value) + (point.previous !== undefined ? text(" · 上期 ", " · Prior ") + fmt.format(point.previous) : "");
  return <div className={cn("min-w-0 text-xs tabular-nums text-fg-grey-700", className)}>
    <div className={cn("relative cursor-crosshair rounded-md", tiny ? "h-12" : "h-44")}
      role="slider" aria-label={label} tabIndex={0} aria-valuemin={1} aria-valuemax={count} aria-valuenow={(index ?? count - 1) + 1} aria-valuetext={detail}
      onPointerMove={event => {
        const rect = event.currentTarget.getBoundingClientRect();
        if (rect.width) select(Math.max(0, Math.min(count - 1, Math.floor((event.clientX - rect.left) / rect.width * count))));
      }}
      onPointerLeave={() => select(null)} onBlur={() => select(null)} onFocus={() => select(index ?? count - 1)}
      onKeyDown={event => {
        if (event.key === "Escape") select(null);
        else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          select(event.key === "Home" ? 0 : event.key === "End" ? count - 1 :
            Math.min(count - 1, Math.max(0, (index ?? count - 1) + (event.key === "ArrowRight" ? 1 : -1))));
        }
      }}>
      <svg aria-hidden className="absolute size-full overflow-visible text-fg-blue-500" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".28" /><stop offset="1" stopColor="currentColor" stopOpacity=".02" />
        </linearGradient></defs>
        {!tiny && [4, 50, 96].map(level => <line key={level} x1={0} x2={100} y1={level} y2={level} vectorEffect="non-scaling-stroke" stroke="currentColor" className="text-fg-grey-100" />)}
        {previous.trim() && !tiny && <path d={previous} vectorEffect="non-scaling-stroke" stroke="currentColor" strokeDasharray="4 3" className="text-fg-grey-500" fill="none" />}
        <animated.path initial={false} animate={{ d: line + " L" + x(count - 1) + " " + y(0) + " L" + x(0) + " " + y(0) + " Z", opacity: variant === "area" ? 1 : 0 }}
          transition={transition} fill={"url(#" + gradient + ")"} />
        <animated.path initial={false} animate={{ d: line, opacity: variant === "bar" ? 0 : 1 }} transition={transition}
          stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2" fill="none" />
        {points.map((p, i) => <animated.rect key={p.label} initial={false} x={x(i) - 30 / count} width={60 / count}
          animate={{ y: variant === "bar" ? Math.min(y(0), y(p.value)) : y(0), height: variant === "bar" ? Math.abs(y(0) - y(p.value)) : 0 }}
          transition={transition} fill="currentColor" />)}
      </svg>
      {(index !== null || count === 1) && <span aria-hidden className="pointer-events-none absolute size-2 -translate-1/2 rounded-full bg-fg-blue" style={{ left: x(index ?? 0) + "%", top: y(point.value) + "%" }} />}
      {index !== null && <div role="tooltip" className={cn("pointer-events-none absolute z-10 w-max max-w-full rounded-lg bg-background px-2 py-1 shadow-sm", tiny ? "-top-6" : "top-0")}
        style={{ left: x(index) + "%", transform: "translateX(-" + x(index) + "%)" }}>{tiny ? fmt.format(point.value) : detail}</div>}
    </div>
    {!tiny && <div className="flex justify-between gap-2">{Array.from(new Set([0, Math.floor(count / 2), count - 1])).map(i => <span key={i} className="truncate">{points[i].label}</span>)}</div>}
  </div>;
}

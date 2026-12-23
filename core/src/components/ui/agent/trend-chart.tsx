"use client";

import { useEffect, useId, useRef, useState, type PointerEvent } from "react";
import { motion as animated } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type TrendPoint = { label: string; detailLabel?: string; value: number; previous?: number };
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
  const [plotWidth, setPlotWidth] = useState(510);
  const drawing = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (reduced || variant === "bar") return;
    const reveal = drawing.current?.animate?.([
      { clipPath: "inset(-10% 100% -10% 0px)" },
      { clipPath: "inset(-10% -2% -10% 0px)" },
    ], { duration: 1100, easing: "cubic-bezier(0.22,1,0.36,1)", fill: "backwards" });
    return () => reveal?.cancel();
  }, [count, reduced, variant]);
  useEffect(() => {
    const svg = drawing.current;
    if (variant !== "bar" || !svg || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setPlotWidth(entry.contentRect.width);
    });
    observer.observe(svg);
    return () => observer.disconnect();
  }, [count, variant]);
  if (!count) return <div className={className}>{text("暂无数据", "No data")}</div>;
  const values = points.flatMap(p => tiny || p.previous === undefined ? [p.value] : [p.value, p.previous]).filter(Number.isFinite);
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const unit = 10 ** Math.floor(Math.log10(Math.max(Math.abs(min), Math.abs(max)) || 1));
  const low = tiny ? min : Math.floor(Math.min(min, 0) / unit) * unit;
  const high = tiny ? max : Math.ceil(Math.max(max, 0) / unit) * unit;
  const bars = variant === "bar";
  const x = (i: number) => bars ? (i + .5) * 100 / count : count === 1 ? 50 : i * 100 / (count - 1);
  const y = (value: number) => {
    if (high === low) return tiny ? 50 : 100;
    const ratio = (high - (Number.isFinite(value) ? value : 0)) / (high - low);
    return tiny ? 10 + ratio * 80 : ratio * 100;
  };
  const ticks = high === low ? [0] : [high, (high + low) / 2, low];
  const baseline = tiny ? 100 : y(0);
  const line = points.map((p, i) => (i ? "L" : "M") + x(i) + " " + y(p.value)).join(" ");
  const previous = points.map((p, i) => p.previous === undefined ? "" :
    (points[i - 1]?.previous === undefined ? "M" : "L") + x(i) + " " + y(p.previous)).join(" ");
  const transition = { duration: reduced ? 0 : .32 };
  function select(next: number | null) {
    if (activeIndex === undefined) setLocal(next);
    onActiveIndexChange?.(next);
  }
  const point = points[index ?? count - 1];
  const date = tiny ? point.label : point.detailLabel ?? point.label;
  const detail = date + " · " + fmt.format(point.value) + (point.previous !== undefined ? text(" · 上期 ", " · Prior ") + fmt.format(point.previous) : "");
  const position = x(index ?? 0);
  const axis = new Intl.NumberFormat(locale, { maximumFractionDigits: 2, ...formatOptions });
  function inspect(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const fraction = (event.clientX - rect.left) / rect.width;
    select(Math.max(0, Math.min(count - 1, bars ? Math.floor(fraction * count) : Math.round(fraction * (count - 1)))));
  }
  const markerMotion = !reduced && "transition-[left,top,opacity] duration-[90ms,90ms,140ms] starting:opacity-0";
  const tipWidth = tiny ? 96 : 154;
  const offset = tiny ? 8 : 14;
  const tipLeft = position <= 50 ? position + "% + " + offset + "px" : position + "% - " + (tipWidth + offset) + "px";
  return <div className={cn("min-w-0 text-[11px] leading-4 text-fg-grey-600 tabular-nums", !tiny && "grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-2", className)}>
    {!tiny && <div aria-hidden className="relative grid max-w-20 text-right leading-4">
      {ticks.map(tick => <span key={tick} className="col-start-1 row-start-1 block truncate self-start" style={{ position: "relative", top: y(tick) + "%", transform: "translateY(-50%)" }}>{axis.format(tick)}</span>)}
    </div>}
    <div className={cn("relative cursor-crosshair touch-pan-y rounded", tiny ? "h-10" : "h-[152px]")}
      role="slider" aria-label={label} tabIndex={0} aria-valuemin={1} aria-valuemax={count} aria-valuenow={(index ?? count - 1) + 1} aria-valuetext={detail}
      onPointerMove={inspect} onPointerDown={inspect}
      onPointerCancel={() => select(null)}
      onPointerLeave={() => select(null)} onBlur={() => select(null)} onFocus={() => select(index ?? count - 1)}
      onKeyDown={event => {
        if (event.key === "Escape") select(null);
        else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
          event.preventDefault();
          select(event.key === "Home" ? 0 : event.key === "End" ? count - 1 :
            Math.min(count - 1, Math.max(0, (index ?? count - 1) + (event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : -1))));
        }
      }}>
      {!tiny && ticks.map(level => <span key={level} aria-hidden className="pointer-events-none absolute inset-x-0 h-px bg-foreground/[0.06]" style={{ top: y(level) + "%" }} />)}
      <svg ref={drawing} aria-hidden className="absolute size-full overflow-visible text-foreground" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs><linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity={tiny ? .16 : .2} /><stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient></defs>
        <animated.path initial={false} animate={{ d: line + " L" + x(count - 1) + " " + baseline + " L" + x(0) + " " + baseline + " Z", opacity: variant === "area" || tiny ? 1 : 0 }}
          transition={transition} fill={"url(#" + gradient + ")"} />
        <animated.path initial={false} animate={{ d: line, opacity: bars ? 0 : 1 }} transition={transition}
          stroke="currentColor" vectorEffect="non-scaling-stroke" strokeWidth="2" strokeLinejoin="round" fill="none" />
        {previous.trim() && !tiny && !bars && <animated.path initial={false} animate={{ d: previous }} transition={transition}
          vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth="2" strokeDasharray="3 3" className="text-foreground/30" fill="none" />}
        {bars && points.map((p, i) => {
          const paired = p.previous !== undefined;
          const pixel = 100 / plotWidth;
          const slot = Math.min(28 * pixel, (paired ? 25 : 50) / count);
          const gap = Math.min(pixel, slot / 3);
          const width = slot - 2 * gap;
          return <g key={i} className={reduced ? undefined : "transition-opacity duration-[140ms]"} opacity={index === null || index === i ? 1 : .4}>
            {[p.value, p.previous].map((v, j) => v !== undefined && <animated.rect key={j}
              rx={Math.min(.5, width / 2)} ry={1.5} x={x(i) + (!paired ? -width / 2 : j ? gap : gap - slot)} width={width}
              initial={reduced ? false : { y: baseline, height: 0 }}
              animate={{ y: Math.min(baseline, y(v)), height: Math.abs(baseline - y(v)) }}
              transition={{ ...transition, delay: reduced ? 0 : Math.min(i, 30) * .018 }} fill="currentColor" className={j ? "text-fg-grey-300" : undefined} />)}
          </g>;
        })}
      </svg>
      {index !== null && !bars && !tiny && <span aria-hidden className={cn("pointer-events-none absolute -top-1 bottom-0 w-px -translate-x-1/2 bg-foreground/20", markerMotion)} style={{ left: position + "%" }} />}
      {!bars && (index !== null || count === 1) && [point.value, tiny ? undefined : point.previous].map((value, i) =>
        value !== undefined && <span key={i} aria-hidden className={cn("pointer-events-none absolute -translate-1/2 rounded-full ring-2 ring-background", tiny || i ? "size-1.5" : "size-2", i ? "bg-fg-grey-500" : "bg-foreground", markerMotion)}
          style={{ left: position + "%", top: y(value) + "%" }} />)}
      {index !== null && <div role="tooltip"
        className={cn("pointer-events-none absolute z-10 max-w-full",
          tiny ? "flex -translate-y-1/2 items-center justify-center gap-1.5 rounded-[5px] bg-foreground px-[7px] py-0.5 text-background" :
            "-top-2 grid rounded-[10px] bg-background px-2.5 py-2 text-xs leading-5 text-fg-black shadow-md ring-1 ring-fg-grey-200",
          !reduced && "transition-[left,top,opacity,scale] duration-[90ms,90ms,140ms,180ms] starting:scale-[0.98] starting:opacity-0")}
        style={{ width: tipWidth, left: "clamp(0px, calc(" + tipLeft + "), 100% - " + tipWidth + "px)", top: tiny ? y(point.value) + "%" : undefined }}>
        {tiny ? <><span className="truncate font-medium">{fmt.format(point.value)}</span><span className="truncate">{point.label}</span></> : <>
          <strong className="mb-1.5 truncate text-[13px] font-medium">{date}</strong>
          {[point.value, point.previous].map((v, i) => v !== undefined && <span key={i} className="flex items-center gap-2">
            <span aria-hidden className={cn("w-2 shrink-0", i ? "border-t-2 border-dashed border-fg-grey-500" : "h-2 rounded-sm bg-foreground")} />
            <span className={cn("shrink-0 text-fg-grey-700", labelTracking(text("本期", "Current")))}>{i ? text("上期", "Prior") : text("本期", "Current")} </span>
            <span className="ml-auto truncate pl-4">{fmt.format(v)}</span>
          </span>)}
        </>}
      </div>}
    </div>
    {!tiny && <div aria-hidden className="relative col-start-2 h-4">{Array.from(new Set([0, Math.floor(count / 2), count - 1])).map(i => <span key={i} className={cn("absolute max-w-[32%] truncate", !bars && i === 0 ? "left-0" : !bars && i === count - 1 ? "right-0" : "-translate-x-1/2")}
        style={bars || (i > 0 && i !== count - 1) ? { left: "clamp(1.75em, " + x(i) + "%, 100% - 1.75em)" } : undefined}>{points[i].label}</span>)}</div>}
  </div>;
}

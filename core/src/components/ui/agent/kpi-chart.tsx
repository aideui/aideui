"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type KpiSeries = { label: string; values: number[] };
export type KpiChartProps = {
  title: ReactNode;
  value: number;
  change?: number;
  dates: string[];
  /** Optional full dates for the tooltip and spoken values. */
  dateLabels?: string[];
  series: KpiSeries[];
  formatOptions?: Intl.NumberFormatOptions;
  numberLocale?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const strokes = ["text-foreground", "text-[color:color-mix(in_oklch,var(--fg-red-500)_46%,var(--fg-violet-400))]",
  "text-fg-violet-400", "text-[color:color-mix(in_srgb,var(--fg-green-600),var(--fg-cyan-600))]", "text-fg-grey-600"];

export function KpiChart({ title, value, change, dates, dateLabels, series, formatOptions, numberLocale, locale = "zh", motion, className }: KpiChartProps) {
  // Retain the last position while fading out, but immediately remove the tooltip role.
  const [cursor, setPosition] = useState<number>();
  const [open, setOpen] = useState(false);
  const setCursor = (index: number | undefined) => {
    if (index !== undefined) setPosition(index);
    setOpen(index !== undefined);
  };
  const slider = useRef<HTMLDivElement>(null);
  const lines = useRef<SVGGElement>(null);
  const titleId = useId();
  const reduced = useReducedMotion(motion);
  useEffect(() => {
    if (reduced || !lines.current?.animate) return;
    const draw = lines.current.animate([{clipPath:"inset(-10% 100% -10% 0px)"},{clipPath:"inset(-10% -2% -10% 0px)"}],{duration:1100,easing:"cubic-bezier(.22,1,.36,1)"});
    return () => draw.cancel();
  }, [reduced,dates.length]);

  const current = cursor !== undefined && dates[cursor] !== undefined ? cursor : undefined;
  const visible = open && current !== undefined;
  useEffect(() => {
    if (!visible) return;
    const dismiss = (event: PointerEvent) => {
      if (!slider.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown",dismiss);
    return () => document.removeEventListener("pointerdown",dismiss);
  }, [visible]);

  const fmt = new Intl.NumberFormat(numberLocale ?? locale, formatOptions);
  const format = (n:number) => fmt.formatToParts(n).map(part => part.type === "compact" && part.value === "K" ? "k" : part.value).join("");
  const numbers = series.flatMap(item => item.values.slice(0, dates.length)).filter(Number.isFinite);
  const min = Math.min(0, ...numbers);
  const peak = Math.max(0, ...numbers);
  const step = peak ? 10 ** Math.floor(Math.log10(peak)) || 1 : 1;
  const max = Math.ceil(peak/step)*step;
  const span = max - min || 1;
  const x = (index: number) => dates.length > 1 ? index / (dates.length - 1) * 100 : 50;
  const y = (n: number) => 100 * (max - n) / span;
  const date = (index:number) => dateLabels?.[index] ?? dates[index];
  const detail = series.map((item, i) => {
    const n = item.values[current ?? 0];
    return { label:item.label, color:strokes[i%strokes.length], index:i,
      order:Number.isFinite(n) ? n : -Infinity, value:Number.isFinite(n) ? format(n) : "—" };
  }).sort((a,b)=>b.order-a.order);
  const point = (element: HTMLDivElement, clientX: number) => {
    const rect = element.getBoundingClientRect();
    if (rect.width) setCursor(Math.round(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * (dates.length - 1)));
  };
  const marker = cn(!reduced && "ease-out starting:opacity-0", !visible && "opacity-0");
  const ticks = Array.from(new Set([0, Math.floor((dates.length - 1) / 2), dates.length - 1]));
  return <section aria-labelledby={titleId} className={cn("w-full min-w-0 max-w-[440px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200",className)}>
    <div className="px-4 pt-3.5 pb-3">
      <h3 id={titleId} dir="auto" title={typeof title === "string" ? title : undefined} className={cn("text-[15px] leading-6 font-medium wrap-anywhere", labelTracking(title))}>{title}</h3>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 tabular-nums">
        <strong className="text-2xl leading-8 font-medium tracking-[-0.02em] wrap-anywhere">{format(value)}</strong>
        {change !== undefined && <span className={cn("rounded-[5px] px-1.5 py-0.5 text-xs leading-4 font-medium wrap-anywhere",change < 0 ? "bg-fg-red/10 text-fg-red" : change > 0 ? "bg-fg-green-500/10 text-fg-green-700" : "bg-fg-grey-100 text-fg-grey-700")}>{change > 0 ? "+" : ""}{format(change)}</span>}
      </div>
      {dates.length > 0 && <div className="mt-5 flex gap-2.5 text-[11px] leading-4 text-fg-grey-700">
        <div aria-hidden="true" className="-mt-2 flex h-[140px] max-w-1/3 flex-col justify-between text-right tabular-nums [&>span]:truncate">{[max, (max + min) / 2, min].map((n, i) => <span key={i}>{format(n)}</span>)}</div>
        <div className="min-w-0 flex-1">
          <span id={titleId + "-hint"} className="sr-only">{pick(locale, "用方向键逐日查看，Home 和 End 跳到首尾，Esc 关闭提示。", "Use arrow keys to read each day, Home or End to jump, and Escape to dismiss.")}</span>
          <div aria-describedby={titleId + "-hint"} ref={slider} className="relative h-[124px] cursor-crosshair touch-pan-y rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent" role="slider" tabIndex={0}
            aria-label={pick(locale, "按日期查看指标", "View metrics by date")} aria-valuemin={1} aria-valuemax={dates.length}
            aria-valuenow={(current ?? 0) + 1} aria-valuetext={[date(current ?? 0), ...detail.map(item => item.label + " " + item.value)].join(" · ")}
            onFocus={() => setCursor(current ?? 0)} onBlur={() => setCursor(undefined)}
            onPointerDown={event => {
              if (event.pointerType === "touch") event.currentTarget.setPointerCapture?.(event.pointerId);
              point(event.currentTarget,event.clientX);
            }}
            onPointerMove={event => point(event.currentTarget,event.clientX)}
            onPointerCancel={() => setCursor(undefined)}
            onPointerLeave={event => { if (event.pointerType !== "touch") setCursor(undefined); }}
            onKeyDown={event => {
              const index = current ?? 0;
              if (event.key === "Escape" && visible) {
                event.stopPropagation();
                setCursor(undefined);
              } else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
                event.preventDefault();
                setCursor(event.key === "Home" ? 0 : event.key === "End" ? dates.length - 1 :
                  Math.min(dates.length - 1, Math.max(0, index + (event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 1))));
              }
            }}>
            <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full overflow-visible">
              {[0, 50, 100].map(level => <line key={level} x1="0" x2="100" y1={level} y2={level} stroke="currentColor" strokeWidth=".5" className="text-foreground/10" vectorEffect="non-scaling-stroke" />)}
              <g ref={lines} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
                {series.map((item, i) => <path key={item.label+i} stroke="currentColor" vectorEffect="non-scaling-stroke"
                  className={strokes[i % strokes.length]} d={dates.map((_, j) => Number.isFinite(item.values[j])
                    ? (Number.isFinite(item.values[j - 1]) ? "L" : "M") + x(j) + " " + y(item.values[j]) : "").join(" ")} />)}
              </g>
            </svg>
            {current !== undefined && <div aria-hidden className={cn(marker, "pointer-events-none absolute -top-1 bottom-0 w-px -translate-x-1/2 bg-foreground/15", !reduced && "transition-[left,opacity] duration-[90ms,140ms]")} style={{left:x(current)+"%"}}/>}
            {series.map((item,i)=>dates.map((label,j)=>{
              const n = item.values[j];
              const isolated = !Number.isFinite(item.values[j-1]) && (j+1 >= dates.length || !Number.isFinite(item.values[j+1]));
              if (!Number.isFinite(n) || (current!==j && !isolated)) return null;
              return <span key={j===current ? "selected" : label+j} aria-hidden className={cn("pointer-events-none absolute size-2 -translate-1/2 rounded-full bg-current ring-1 ring-background",strokes[i%strokes.length],j===current && !isolated && marker,j===current && !reduced && "transition-[left,top,opacity] duration-[90ms,90ms,140ms]")} style={{left:x(j)+"%",top:y(n)+"%"}}/>;
            }))}
            {current !== undefined && <div role={visible ? "tooltip" : undefined} aria-hidden={!visible} data-side={x(current)<50 ? "right" : "left"}
              className={cn("pointer-events-none absolute -top-2 z-10 grid grid-cols-1 w-40 max-w-full rounded-[10px] bg-background px-2.5 pt-1.5 pb-2 text-fg-black shadow-lg ring-1 ring-foreground/[.06]", !visible && "scale-[.98] opacity-0",
                !reduced && "transition-[left,opacity,scale] duration-[90ms,140ms,180ms] ease-out starting:scale-[.98] starting:opacity-0")}
              style={{left:"clamp(0px, "+x(current)+"% "+(x(current)<50 ? "+ 14px" : "- 174px")+", max(0px, 100% - 160px))"}}>
              <strong className="mb-1 truncate border-b border-foreground/[.06] pb-1 text-[13px] leading-5 font-medium">{date(current)}</strong>
              {detail.map(item => <span key={item.index} className="flex min-w-0 items-center gap-2 text-xs leading-5">
                <i className={cn("size-2 shrink-0 rounded-[2px] bg-current", item.color)} /><span dir="auto" className={cn("truncate text-fg-grey-700",labelTracking(item.label))}>{item.label}</span><span className="ml-auto truncate text-right tabular-nums">{item.value}</span>
              </span>)}
            </div>}
          </div>
          <div aria-hidden="true" className="relative mt-2 h-4">
            {ticks.map(i => {
              const left = x(i);
              const edge = left === 0 || left === 100;
              const limit = ticks.length < 3 ? 100 / ticks.length : edge ? Math.abs(left - x(ticks[1])) * .65 : Math.min(left, 100 - left) * .7;
              return <span key={i} className={cn("absolute w-max truncate", left === 100 ? "-translate-x-full" : left !== 0 && "-translate-x-1/2")}
                style={{left:left+"%", maxWidth:"calc("+limit+"% - 2px)"}}>{dates[i]}</span>;
            })}
          </div>
        </div>
      </div>}
    </div>
    <details className="pt-[.5px] text-xs shadow-[inset_0_.5px_var(--fg-grey-200)]">
      <summary className="cursor-pointer list-none px-4 py-2.5 leading-4 text-fg-grey-700 hover:text-fg-black focus-visible:outline-accent [&::-webkit-details-marker]:hidden">{pick(locale,"前 "+series.length+" 个渠道","Top "+series.length+" channels")}</summary>
      <div className="flex flex-wrap gap-x-3 gap-y-1 px-4 pb-3 leading-[18px]">{series.map((item, i) => <span key={item.label+i} className={cn("inline-flex min-w-0 items-center gap-1 wrap-anywhere", labelTracking(item.label))}>
        <i className={cn("size-2 shrink-0 rounded-[2px] bg-current", strokes[i % strokes.length])} />{item.label}
      </span>)}</div>
    </details>
  </section>;
}

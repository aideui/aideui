"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";


const slide = "cubic-bezier(.32,.72,.24,1)";

export type LatencySample = { id: string; hour: string; p50: number; p95: number };
export type LatencyRangeProps = {
  title: ReactNode;
  samples: LatencySample[];
  target: number;
  windowSize?: number;
  onOpen?: () => void;
  /** Set only when the open action toggles an inline panel. */
  expanded?: boolean;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function LatencyRange({ title, samples, target, windowSize = 16, onOpen, expanded, locale = "zh", motion, className }: LatencyRangeProps) {
  const [selected, setSelected] = useState<string>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const visible = samples.slice(-Math.max(1, Math.floor(windowSize)));
  const latest = visible.at(-1);
  const bars = useRef<HTMLDivElement>(null);
  const previous = useRef<string[]>([]);
  useLayoutEffect(() => () => { previous.current = []; }, []);
  const ids = JSON.stringify(visible.map(s=>s.id));
  useLayoutEffect(()=>{
    const node = bars.current;
    const next: string[] = JSON.parse(ids);
    const last = previous.current;
    previous.current = next;
    if (!node || !node.animate || reduced) return;
    const entering: Animation[] = [];
    node.querySelectorAll<HTMLElement>("[data-latency-bar]").forEach((bar, index) => {
      if (last.includes(next[index])) return;
      entering.push(bar.animate(
        [{transform: "scaleY(.2)", opacity: 0}, {transform: "none", opacity: 1}],
        {duration: 520, delay: index * 30, easing: slide, fill: "backwards"}
      ));
    });
    const cancel = () => {
      entering.forEach(animation => animation.cancel());
    };
    if (next.length !== last.length || next.length < 2 || last[1] !== next[0]) return cancel;
    // Translate the entire incoming window together so adjacent ranges never overlap.
    const effect = node.animate([{transform:"translateX("+100/next.length+"%)"},{transform:"translateX(0)"}],
      {duration:620, easing:slide});
    return () => { effect.cancel(); cancel(); };
  },[ids,reduced]);
  const active = visible.find(s => s.id === selected);
  if (selected !== undefined && !active) setSelected(undefined);
  const sample = active ?? latest;
  // Limit an isolated spike to 125% of the next highest range. Mark the
  // clipped tip and keep exact numbers in the tooltip and accessible label.
  const peaks = visible.map(s => s.p95).sort((a,b) => b - a);
  const domain = Math.max(1, target, ...visible.map(s => Math.min(s.p50,s.p95)), peaks[1] ?? peaks[0] ?? 0);
  const max = Math.max(target * 1.25, domain, Math.min(peaks[0] ?? 0, domain * 1.25));
  const transition = reduced ? "none" : `bottom 620ms ${slide}, height 620ms ${slide}`;
  const short = (n: number) => (n / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const percent = (n: number) => n / max * 100 + "%";
  const duration = (n: number) => (n / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 3 });
  const seconds = (n: number) => duration(n) + "s";
  const label = (s: LatencySample) => s.hour + " · P50 " + seconds(s.p50) + " · P95 " + seconds(s.p95);
  const every = Math.max(1, Math.ceil(visible.length / 4));
  const openLabel = text("打开","Open");
  const state = sample && sample.p95 > target ? text("超过目标 " + seconds(target), "Above the " + seconds(target) + " target") : text("目标内", "Stable range");
  return <section data-motion={motion ?? "auto"} className={cn("forge-surface-card @container w-full min-w-0 max-w-[500px] rounded-xl bg-foreground/[0.035] p-0.5 text-sm text-fg-black ring-1 ring-inset ring-fg-grey-100", className)}>
    <header className="flex min-h-12 items-center gap-2.5 pr-2.5 pl-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-background shadow-sm ring-1 ring-fg-grey-100">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M1.5 8.5h2.6l1.6-4 2.6 8 1.8-5.5 1 1.5h3.4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6"/>
        </svg>
      </span>
      <h3 className={cn("mr-auto min-w-0 font-medium leading-5 wrap-anywhere",labelTracking(title))}>{title}</h3>
      {onOpen && <button type="button" aria-expanded={expanded} className={cn("group inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-background pr-2 pl-2.5 text-[13px] font-medium shadow-sm ring-1 ring-fg-grey-100 hover:bg-fg-grey-100 focus-visible:outline-accent",labelTracking(openLabel), !reduced && "transition-colors duration-[160ms]")} onClick={onOpen}>{openLabel}<ArrowRightLinear size={14} className={cn("text-fg-grey-600 group-hover:text-foreground group-aria-expanded:rotate-90",!reduced && "transition-[color,rotate] duration-[160ms]")}/></button>}
    </header>
    {!sample ? <p className="p-4">{text("暂无样本", "No samples")}</p> : <div className="grid items-stretch rounded-[10px] bg-background text-[13px] shadow-sm ring-1 ring-inset ring-fg-grey-100 @[408px]:grid-cols-[40%_60%]">
      <div className="flex flex-col items-start justify-center gap-0.5 border-fg-grey-100 p-[18px] tabular-nums @[408px]:border-r">
        <p className="mb-2.5 flex min-h-[22px] max-w-full items-center gap-1 rounded-md bg-background px-2 text-[11px] leading-4 font-medium shadow-sm ring-1 ring-fg-grey-100">
          <span className={cn("truncate",!active && labelTracking(text("最新","Now")))}>{active ? active.hour : text("最新", "Now")}</span> <span aria-hidden="true" className="text-fg-grey-500">·</span>
          <b className={cn("font-medium", sample.p95 > target && "text-fg-red")}>{short(sample.p95)}s</b>
        </p>
        <strong className="text-lg font-medium leading-6">{short(sample.p50)} – {short(sample.p95)}s</strong>
        <p className={cn("text-xs leading-4",labelTracking(state), sample.p95 > target ? "text-fg-red" : "text-fg-grey-600")}>{state}</p>
      </div>
      <div role="group" aria-label={text(`每小时延迟，共 ${visible.length} 小时，用方向键逐个查看`, `Latency by hour, ${visible.length} hours – arrow keys show each one`)} className="relative min-w-0 px-3.5 py-4">
        <div className="relative h-24 overflow-hidden">
          <span className="pointer-events-none absolute inset-x-0 border-t border-fg-red/50" style={{ bottom: percent(target), transition }} />
          <div ref={bars} className="absolute inset-0 flex">
          {visible.map((s,i) => {
            const current = s === latest;
            const high = s.p95 > target;
            const peak = Math.min(max, s.p95);
            const range = Math.max(0, peak - s.p50);
            return <button type="button" key={s.id} data-sample-id={s.id} tabIndex={s === sample ? 0 : -1} aria-label={label(s)} aria-current={current ? "time" : undefined}
              className="relative flex min-w-0 flex-1 cursor-pointer justify-center rounded-md hover:bg-foreground/[0.035] focus-visible:outline-accent focus-visible:-outline-offset-2"
              onMouseEnter={() => setSelected(s.id)}
              onMouseLeave={() => {
                const focused = bars.current?.querySelector<HTMLButtonElement>("button:focus");
                setSelected(previous => previous === s.id ? focused?.dataset.sampleId : previous);
              }}
              onFocus={() => setSelected(s.id)}
              onBlur={() => setSelected(undefined)} onClick={() => setSelected(s.id)} onKeyDown={e => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  bars.current?.querySelector<HTMLButtonElement>('[aria-current="time"]')?.focus({preventScroll:true});
                  setSelected(undefined);
                  return;
                }
                const index = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : e.key === "End" ? visible.length - 1 : e.key === "Home" ? 0 : -1;
                const node = e.currentTarget.parentElement?.querySelectorAll("button")[index];
                if (node) {
                  e.preventDefault();
                  node.focus();
                  // Moving focus in a background tab need not dispatch a focus event.
                  setSelected(visible[index].id);
                }
              }}>
              <span data-latency-bar="" className={cn("absolute min-h-1 w-1.5 max-w-full overflow-hidden rounded-full",
                current || active === s ? "bg-foreground" : "bg-foreground/25",
                active === s && "ring-1 ring-foreground ring-offset-1 ring-offset-background")}
                style={{ bottom: percent(Math.min(s.p50,s.p95)), height: percent(range), transition: reduced ? "none" : transition + ", background-color 200ms ease" }}>
                {high && <span className="absolute inset-x-0 top-0 bg-fg-red" style={{ transition, height: (range > 0 ? Math.min(1, (peak - target) / range) * 100 : 100) + "%" }} />}
                {s.p95 > max && <span data-clipped="" className="absolute inset-x-0 top-1 h-0.5 -rotate-[20deg] bg-background" />}
              </span>
            </button>;
          })}
          </div>
        </div>
        <div aria-hidden className="mt-2 flex h-3.5 text-[10px] text-fg-grey-600 tabular-nums">
          {visible.map((s,i) => <span key={s.id} className="flex min-w-0 flex-1 justify-center leading-[14px]">
            {(visible.length-i-1)%every===0 && <span className="whitespace-nowrap">{s.hour.replace(/:00$/,"")}</span>}
          </span>)}
        </div>
        {active && <span role="tooltip" className="pointer-events-none absolute inset-x-0 top-0 z-10 bg-background/95 text-center text-[11px] leading-4 tabular-nums wrap-anywhere">{label(active)}</span>}
      </div>
    </div>}
  </section>;
}

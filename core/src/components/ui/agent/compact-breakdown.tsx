"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { useMovingIndicator, useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, sharePercentages, type AgentLocale } from "./agent-utils";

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
  period?: string;
  totalLabel?: string;
  footer?: ReactNode;
  formatOptions?: Intl.NumberFormatOptions;
  onPeriodChange?: (label: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const shades = ["bg-foreground", "bg-foreground/75", "bg-foreground/55", "bg-foreground/35", "bg-foreground/15"];
const ease = [0.22, 1, 0.36, 1] as const;

export function CompactBreakdown({ title, periods, defaultPeriod, period: controlled, totalLabel, footer, formatOptions, onPeriodChange, locale = "zh", motion = "auto", className }: CompactBreakdownProps) {
  const [choice, setChoice] = useState(defaultPeriod);
  const heading = useId();
  const [focus, setFocus] = useState<string>();
  const [hover, setHover] = useState<string>();
  const reduced = useReducedMotion(motion);
  const period = periods.find(p => p.label === (controlled ?? choice)) ?? periods[0];
  const options = useRef<HTMLDivElement>(null);
  const indicator = useMovingIndicator(options, '[aria-checked="true"]', period?.label);
  const move = { duration: reduced ? 0 : .56, ease };
  const colors = Array.from(new Set(periods.flatMap(p => p.items.map(item => item.id))));
  const items = (period?.items ?? []).map(item => ({
    ...item, color: shades[colors.indexOf(item.id) % shades.length],
    value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0,
  })).sort((a, b) => b.value - a.value);
  const total = items.reduce((sum, item) => sum + item.value, 0);
  const percentages = sharePercentages(items.map(item => item.value));
  const share = (value: number) => total > 0 ? 100 * value / total : 0;
  const amount = (value: number, immediate = false) => <AnimatedNumber value={value} locale={locale} formatOptions={formatOptions} motion={immediate ? "none" : motion} />;
  const active = items.find(item => item.id === (hover ?? focus));
  const caption = active?.label ?? totalLabel ?? pick(locale, "总计", "Total");
  const largest = pick(locale, "占比最高", "Largest");
  const enter = reduced ? false : {opacity:0,y:4,filter:"blur(2px)"};
  const shown = {opacity:1,y:0,filter:"none"};
  const delta = period?.change;
  function select(label: string) {
    setHover(undefined);
    setFocus(undefined);
    setChoice(label);
    onPeriodChange?.(label);
  }
  return <section data-motion={reduced ? "none":"auto"} aria-labelledby={heading} className={cn("w-full max-w-[360px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-[0_0_0_0.5px_rgba(0,0,0,0.06),0_1px_1px_-1px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.05)] dark:ring-1 dark:ring-fg-grey-200", className)}>
    <div className="p-4 pb-2.5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h3 id={heading} className={cn("text-[15px] leading-6 font-medium [overflow-wrap:anywhere]",labelTracking(title))}>{title}</h3>
        {periods.length > 1 && <div ref={options} role="radiogroup" aria-label={pick(locale,"统计周期","Period")} className="relative isolate flex flex-wrap gap-1">
          <span ref={indicator} aria-hidden className="forge-moving-indicator rounded-md bg-fg-black/[0.06]"
            style={{ transition: reduced ? "none" : "translate 200ms cubic-bezier(.25,.9,.3,1), width 200ms cubic-bezier(.25,.9,.3,1)" }} />
          {periods.map((p, i) => <button type="button" key={p.label} role="radio" title={p.label} tabIndex={p === period ? 0 : -1} aria-checked={p === period}
            className={cn("relative min-h-7 max-w-full cursor-pointer rounded-md px-2.5 py-1 font-medium text-fg-grey-700 ring-1 ring-inset ring-fg-black/[.06] hover:bg-fg-black/[.03] aria-checked:text-fg-black aria-checked:ring-transparent [overflow-wrap:anywhere] [@media(pointer:coarse)]:min-h-9",
              !reduced && "transition-colors duration-[90ms]")}
            onClick={() => select(p.label)} onKeyDown={event => {
              const n = periods.length;
              const next = { ArrowLeft: (i+n-1)%n, ArrowRight: (i+1)%n, ArrowUp: (i+n-1)%n, ArrowDown: (i+1)%n, Home: 0, End: n-1 }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
              select(periods[next].label);
            }}>{p.label}</button>)}
        </div>}
      </header>
      <div className="mt-3.5" role="status" aria-atomic="true">
        <div className="flex min-h-8 flex-wrap items-center gap-2">
          <strong className="inline-flex max-w-full overflow-x-auto text-2xl font-medium leading-8">{amount(active?.value ?? total,!!active)}</strong>
          {active ? <span className="text-xs text-fg-grey-700">{percentages[items.indexOf(active)]}%</span>
            : delta !== undefined && Number.isFinite(delta) && <animated.span key={period.label}
              initial={reduced ? false : { opacity: 0, scale: .85 }} animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduced ? 0 : .38, ease }}
              className={cn("inline-flex h-5 items-center gap-0.5 rounded-[5px] pr-1.5 pl-1 text-xs font-medium", delta < 0 ? "bg-fg-red-50 text-fg-red-700" : "bg-fg-green-50 text-fg-green-700")}>
              {delta !== 0 && <><span className="sr-only">{delta > 0 ? pick(locale, "上升", "Up") : pick(locale, "下降", "Down")}</span>
                <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={delta < 0 ? "rotate-180" : undefined}>
                  <path d="M6 9.5v-7m-3 3 3-3 3 3" />
                </svg></>}{Math.abs(delta)}%
            </animated.span>}
        </div>
        <p className="mt-0.5 flex h-[18px] text-xs leading-[18px] text-fg-grey-700">
          <animated.span key={active?.id ?? period?.label} initial={enter} animate={shown} transition={{duration:reduced ? 0 : .26,ease}}
            className={cn("inline-flex min-w-0 items-center gap-1.5",labelTracking(caption))}>
            {active && <i aria-hidden className={cn("size-2 shrink-0 rounded-[2px]",active.color)} />}
            <span className="truncate" title={caption}>{caption}</span>
          </animated.span>
        </p>
      </div>
      <div aria-hidden className="mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-[3px]" onPointerLeave={() => setHover(undefined)} onPointerCancel={()=>setHover(undefined)}>
        {items.map(item => <animated.i key={item.id} layout={!reduced} transition={move}
          onPointerEnter={() => setHover(item.id)} onPointerUp={e=>{if(e.pointerType==="touch")setHover(undefined);}}
          className={cn("min-w-0 rounded-[1px]", item.color, !reduced && "transition-opacity duration-[160ms]", active && active !== item && "opacity-30")}
          style={{ flexGrow: share(item.value) }} />)}
      </div>
      <ol className="-mx-2 mt-2.5">{items.map((item, index) => <animated.li layout={!reduced && "position"} transition={move} key={item.id}
        tabIndex={0} onFocus={() => { setHover(undefined);setFocus(item.id); }} onBlur={() => setFocus(undefined)}
        onKeyDown={event=>{
          if(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)return;
          if(event.key==="Escape"){
            event.preventDefault();
            setHover(undefined);
            setFocus(undefined);
            options.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
            return;
          }
          const next={Home:0,End:items.length-1,ArrowUp:index-1,ArrowDown:index+1}[event.key];
          if(next===undefined)return;
          event.preventDefault();
          event.currentTarget.parentElement?.querySelectorAll<HTMLElement>("li")[next]?.focus();
        }}
        onPointerEnter={() => setHover(item.id)} onPointerLeave={() => setHover(undefined)} onPointerCancel={()=>setHover(undefined)}
        className={cn("flex min-h-8 flex-wrap items-center gap-x-2.5 rounded-md px-2 tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground [@media(pointer:coarse)]:min-h-10", !reduced && "transition-[background-color,opacity] duration-[90ms,160ms]", active === item && "bg-fg-black/[.04]", active && active !== item && "opacity-60")}>
        <i aria-hidden className={cn("size-2 rounded-[2px]", item.color)} />
        <span className={cn("min-w-14 flex-1 truncate",labelTracking(item.label))} title={item.label}>{item.label}</span>
        <span className="max-w-full overflow-x-auto font-medium">{amount(item.value)}</span>
        <span className="w-[34px] text-right text-xs leading-4 text-fg-grey-700">{percentages[index]}%</span>
      </animated.li>)}</ol>
    </div>
    {footer !== null && (footer !== undefined || total > 0) && <footer className="flex min-h-10 items-center border-t border-fg-black/[.06] px-4 py-2 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">
      {footer ?? <animated.span key={items[0]?.id} initial={enter} animate={shown} transition={{duration:reduced ? 0 : .32,ease}}>
        <span className={labelTracking(largest)}>{largest}</span> · <span className={cn("font-medium text-fg-black",labelTracking(items[0]?.label))}>{items[0]?.label}</span>
      </animated.span>}
    </footer>}
  </section>;
}

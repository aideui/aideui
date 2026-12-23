"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useMovingIndicator, useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, sharePercentages, pick, type AgentLocale } from "./agent-utils";

import { AnimatedNumber } from "../../../internal/animated-number";
import type { TrendPoint } from "./trend-chart";

export type UsagePeriod = {
  label: string;
  credits: number;
  categories: { name: string; used: number }[];
  daily: TrendPoint[];
  /** Reserve empty bars for days that have not elapsed yet. */
  dailySlots?: number;
  /** Use Infinity for an unlimited resource. */
  limits: { name: string; used: number; max: number; unit?: string }[];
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

const shades = ["bg-foreground", "bg-fg-grey-700", "bg-fg-grey-500", "bg-fg-grey-400", "bg-fg-grey-300"];
const positive = (n: number) => Number.isFinite(n) ? Math.max(0, n) : 0;
const ratio = (used: number, limit: number) => limit > 0 ? used / limit : used > 0 ? 1 : 0;

export function UsageMeter({ title, subtitle, periods, threshold = .9, onPeriodChange, onUpgrade, locale = "zh", motion = "auto", className }: UsageMeterProps) {
  const [selected, setSelected] = useState<string>();
  const [active, setActive] = useState<string>();
  const [day, inspect] = useState<number>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const period = periods.find(item => item.label === selected) ?? periods[0];
  const heading = useId();
  const options = useRef<HTMLDivElement>(null);
  const indicator = useMovingIndicator(options, '[aria-checked="true"]', period?.label);
  const root = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const card = root.current;
    if (reduced || !card?.animate) return;
    const easing = "cubic-bezier(.22,1,.36,1)";
    const animations: Animation[] = [];
    card.querySelectorAll<HTMLElement>("[data-day]").forEach((bar, i) => {
      animations.push(bar.animate([{ transform: "scaleY(0)" }, { transform: "none" }],
        { duration: 520, delay: Math.min(i, 29) * 18, fill: "backwards", easing }));
    });
    card.querySelectorAll<HTMLElement>("[data-enter]").forEach(el => {
      animations.push(el.animate([{ opacity: 0, filter: "blur(2px)", transform: "translateY(3px)" },
        { opacity: 1, filter: "none", transform: "none" }], { duration: Number(el.dataset.enter), easing }));
    });
    card.querySelectorAll<HTMLElement>("[data-dot]").forEach(el => {
      animations.push(el.animate([{ transform: "scale(.3)" }, { transform: "scale(1.25)", offset: .6 },
        { transform: "none" }], { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" }));
    });
    return () => animations.forEach(animation => animation.cancel());
  }, [period?.label, reduced]);
  const card = cn("forge-surface-card @container w-full min-w-0 max-w-[460px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black tabular-nums shadow-xs ring-1 ring-fg-grey-200", className);
  if (!period) return <section className={cn(card, "p-4")}><h3>{title}</h3>{text("暂无用量", "No usage")}</section>;
  const values = period.categories.map(item => positive(item.used));
  const shares = sharePercentages(values);
  const total = values.reduce((a, b) => a + b, 0);
  const cap = positive(period.credits);
  const fraction = ratio(total, cap);
  const limits = period.limits.map(limit => ({
    ...limit,
    used: positive(limit.used),
    fraction: limit.max === Infinity ? 0 : ratio(positive(limit.used), positive(limit.max)),
  }));
  const highest = Math.max(fraction, ...limits.map(limit => limit.fraction));
  const format = new Intl.NumberFormat(locale);
  const amount = (value: number) => <AnimatedNumber value={value} locale={locale} motion={motion} />;
  const focused = period.categories.findIndex(item => item.name === active);
  const tipPosition = focused < 0 ? 0 : (values.slice(0, focused).reduce((a, b) => a + b, 0) + values[focused] / 2) / (Math.max(total, cap) || 1) * 100;
  const daily = period.daily;
  const slots = Math.max(daily.length, Math.min(366, Math.floor(positive(period.dailySlots ?? 0))));
  const peak = daily.reduce((n, point) => Math.max(n, positive(point.value)), 1);
  const average = Math.round(daily.reduce((n, point) => n + positive(point.value), 0) / Math.max(1, daily.length));
  const point = day != null ? daily[day] : undefined;
  const dayIndex = point && day != null ? day : daily.length - 1;
  const describeDay = (point: TrendPoint) => point.label + " · " + format.format(point.value) +
    (point.previous == null ? "" : " · " + text("上期 ", "Previous ") + format.format(point.previous));
  const remaining = format.format(Math.abs(cap - total));
  const action = "relative min-h-7 max-w-full cursor-pointer rounded-md px-2.5 py-1 font-medium ring-1 ring-inset ring-fg-black/[.06] hover:bg-fg-black/[.03] [overflow-wrap:anywhere] focus-visible:outline-2 focus-visible:outline-offset-2";
  function choose(item: UsagePeriod) {
    setSelected(item.label);
    setActive(undefined);
    inspect(undefined);
    onPeriodChange?.(item);
  }
  return <section ref={root} className={card} aria-labelledby={heading}>
    <div className="p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 [overflow-wrap:anywhere]">
          <h3 id={heading} className={cn("text-[15px] leading-6 font-medium", labelTracking(title))}>{title}</h3>
          {subtitle && <div className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{subtitle}</div>}
        </div>
        <div ref={options} role="radiogroup" aria-label={text("统计周期", "Period")} className="relative isolate flex max-w-full flex-wrap gap-2">
          <span ref={indicator} aria-hidden className="forge-moving-indicator rounded-md bg-fg-black/[.06]"
            style={{ transition: reduced ? "none" : "translate 320ms cubic-bezier(.22,1,.36,1), width 320ms cubic-bezier(.22,1,.36,1), height 320ms cubic-bezier(.22,1,.36,1)" }} />
          {periods.map((item, i) => <button key={item.label} type="button" role="radio" aria-checked={item === period} tabIndex={item === period ? 0 : -1}
            className={cn(action, labelTracking(item.label), "text-fg-grey-700 aria-checked:ring-transparent aria-checked:text-fg-black", !reduced && "transition-colors duration-200")}
            onClick={() => choose(item)}
            onKeyDown={e => {
              const next = e.key === "ArrowRight" || e.key === "ArrowDown" ? (i + 1) % periods.length :
                e.key === "ArrowLeft" || e.key === "ArrowUp" ? (i + periods.length - 1) % periods.length :
                e.key === "Home" ? 0 : e.key === "End" ? periods.length - 1 : -1;
              if (!periods[next]) return;
              e.preventDefault();
              choose(periods[next]);
              e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
            }}>{item.label}</button>)}
        </div>
      </header>
      <div role="status" className="mt-3.5 flex min-h-8 flex-wrap items-center gap-2">
        <span className="inline-flex h-8 items-center text-2xl leading-8 font-medium">{amount(total)}</span>
        <span className="mt-2 text-xs leading-4 text-fg-grey-700">/ {format.format(cap)} {text("积分", "credits")}</span>
        <span className={cn("ml-auto inline-flex items-center gap-1.5 rounded-[5px] px-1.5 py-0.5 text-xs leading-4 font-medium",
          fraction >= 1 ? "bg-fg-red/10 text-fg-red" : "bg-fg-black/[.06] text-fg-grey-700", !reduced && "transition-colors duration-[260ms]")}>
          {fraction >= 1 && <span data-dot aria-hidden className="size-1.5 rounded-full bg-fg-red" />}
          {cap ? Math.round(fraction * 100) + "%" : "—"}</span>
      </div>
      <div className="relative mt-2.5 py-1">
        <div role="group" aria-label={text("按方向键查看分类", "Use arrow keys to inspect categories")} className="flex h-2 overflow-hidden rounded bg-fg-black/[.06]">
          {period.categories.map((item, i) => <button type="button" key={item.name} aria-label={item.name + " " + values[i]}
            onMouseEnter={() => setActive(item.name)} onMouseLeave={() => setActive(undefined)} onFocus={() => setActive(item.name)} onBlur={() => setActive(undefined)}
            onKeyDown={e => {
              if (e.key === "Escape") { setActive(undefined); return; }
              const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 :
                e.key === "Home" ? 0 : e.key === "End" ? values.length - 1 : null;
              if (next === null) return;
              e.preventDefault();
              e.currentTarget.parentElement?.querySelectorAll("button")[(next + values.length) % values.length]?.focus();
            }} onClick={() => setActive(item.name)}
            className={cn("cursor-pointer shadow-[inset_-1px_0_var(--background)] focus-visible:-outline-offset-2", shades[i % shades.length],
              active && active !== item.name && "opacity-40", !reduced && "transition-[width,opacity] duration-300")}
            style={{ width: values[i] / (Math.max(total, cap) || 1) * 100 + "%", transformOrigin: "left", animation: reduced ? undefined : "forge-meter-fill 420ms ease-out" }} />)}
        </div>
        {focused >= 0 && <span role="tooltip" className="pointer-events-none absolute bottom-full z-10 w-max max-w-full rounded-lg bg-background px-2.5 py-1.5 shadow-md ring-1 ring-fg-grey-200 [overflow-wrap:anywhere]"
          style={{ left: tipPosition + "%",
            transform: "translateX(-" + tipPosition + "%)" }}>{active} · {format.format(values[focused])} · {shares[focused]}%</span>}
      </div>
      <div className="mt-2.5">
        {period.categories.map((item, i) => <div key={item.name}
          className={cn("grid grid-rows-[1fr]", !reduced && "transition-[grid-template-rows,opacity] duration-[380ms] ease-[cubic-bezier(.22,1,.36,1)] starting:grid-rows-[0fr] starting:opacity-0")}>
          <div className="-mx-2 min-h-0 overflow-hidden px-2">
            <div onMouseEnter={() => setActive(item.name)} onMouseLeave={() => setActive(undefined)}
              className={cn("-mx-2 flex min-h-8 items-center gap-2.5 rounded-md px-2", focused === i && "bg-fg-grey-50", !reduced && "transition-colors duration-200")}>
              <span className={cn("size-2 shrink-0 rounded-[2px]", shades[i % shades.length])} />
              <span className={cn("mr-auto min-w-0 [overflow-wrap:anywhere]", labelTracking(item.name))}>{item.name}</span>
              <span className="inline-flex font-medium">{amount(values[i])}</span>
              <span className="w-10 text-right text-xs leading-4 text-fg-grey-700">{shares[i]}%</span>
            </div>
          </div>
        </div>)}
      </div>
      {daily.length > 0 && <div className="mt-3.5">
        <div className="flex flex-wrap justify-between gap-x-2 text-xs leading-4 text-fg-grey-700">
          <span className={labelTracking(text("每日用量", "Per day"))}>{text("每日用量", "Per day")}</span>
          {point ? <span role="tooltip" className="text-fg-black">{describeDay(point)}</span>
            : <span data-enter="220">{text("日均 ", "Avg ")}<strong className="font-medium text-fg-black">{format.format(average)}</strong> {text("积分", "credits")}</span>}
        </div>
        <div role="slider" tabIndex={0} aria-label={text("每日用量", "Daily usage")} aria-valuemin={1}
          aria-valuemax={daily.length} aria-valuenow={dayIndex + 1} aria-valuetext={describeDay(daily[dayIndex])}
          className={cn("mt-2 flex h-8 items-end rounded focus-visible:outline-2 focus-visible:outline-offset-2", slots <= 7 ? "gap-[5px]" : slots <= 60 ? "gap-0.5" : "gap-0")}
          onFocus={() => inspect(dayIndex)} onBlur={() => inspect(undefined)} onMouseLeave={() => inspect(undefined)}
          onKeyDown={e => {
            if (e.key === "Escape") { inspect(undefined); return; }
            const next = e.key === "Home" ? 0 : e.key === "End" ? daily.length - 1 :
              e.key === "ArrowLeft" || e.key === "ArrowDown" ? dayIndex - 1 :
              e.key === "ArrowRight" || e.key === "ArrowUp" ? dayIndex + 1 : null;
            if (next == null) return;
            e.preventDefault();
            inspect(Math.max(0, Math.min(daily.length - 1, next)));
          }}>
          {Array.from({ length: slots }, (_, i) => <span key={i} className="flex h-full min-w-0 flex-1 items-end"
            onMouseEnter={() => inspect(daily[i] ? i : undefined)} onClick={() => inspect(daily[i] ? i : undefined)}>
            <span data-day className={cn("min-h-0.5 w-full origin-bottom rounded-[2px]", !daily[i] ? "bg-fg-grey-100" : day === i ? "bg-foreground" : "bg-fg-grey-300",
              !reduced && "transition-[height,background-color] duration-[260ms]")}
              style={{ height: positive(daily[i]?.value ?? 0) / peak * 100 + "%" }} />
          </span>)}
        </div>
      </div>}
      {limits.length > 0 && <div className="mt-4 grid grid-cols-1 gap-x-[18px] gap-y-3 border-t border-fg-grey-200 pt-3.5 @[240px]:grid-cols-2 @[340px]:grid-cols-3">
        {limits.map(limit => {
          const warn = limit.fraction >= threshold;
          const reached = limit.fraction >= 1;
          return <div key={limit.name} className="min-w-0 [overflow-wrap:anywhere]">
            <div className={cn("flex items-center gap-1.5 text-xs leading-4 text-fg-grey-700", labelTracking(limit.name))}>{limit.name}
              {warn && <span data-dot className={cn("size-1.5 shrink-0 rounded-full", reached ? "bg-fg-red" : "bg-fg-yellow-500")}>
                <span className="sr-only">{reached ? text("已达上限", "Limit reached") : text("接近上限", "Near limit")}</span>
              </span>}
            </div>
            <div className="flex flex-wrap items-center gap-x-1 text-fg-grey-700">
              <span className={cn("inline-flex font-medium text-fg-black", reached && "text-fg-red")}>{amount(limit.used)}</span>
              <span>/ {limit.max === Infinity ? "∞" : format.format(positive(limit.max))} {limit.unit}</span>
            </div>
            {limit.max === Infinity ? <div className="mt-1.5 h-1 rounded-sm text-fg-grey-200 [background:repeating-linear-gradient(-45deg,currentColor_0_3px,transparent_3px_6px)]" /> :
              <div role="meter" aria-label={limit.name} aria-valuemin={0} aria-valuemax={positive(limit.max) || 1}
                aria-valuenow={Math.min(limit.used, positive(limit.max))} aria-valuetext={format.format(limit.used) + " / " + format.format(positive(limit.max)) + " " + (limit.unit ?? "")}
                className="mt-1.5 h-1 overflow-hidden rounded-sm bg-fg-black/[.06]">
                <div className={cn("h-full origin-left", reached ? "bg-fg-red" : warn ? "bg-fg-yellow-500" : "bg-foreground", !reduced && "transition-[width] duration-300")}
                  style={{ width: Math.min(100, limit.fraction * 100) + "%", animation: reduced ? undefined : "forge-meter-fill 420ms ease-out" }} />
              </div>}
          </div>;
        })}
      </div>}
    </div>
    <footer className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-t border-fg-grey-200 py-1.5 pr-2 pl-4 text-xs leading-4">
      <span data-enter="260" className={highest >= 1 ? "text-fg-red" : "text-fg-grey-700"}>
        {total > cap ? text("超出 " + remaining + " 积分", remaining + " credits over") : text("剩余 " + remaining + " 积分", remaining + " credits left")}
        {highest >= 1 && text(" · 已达上限", " · Limit reached")}
      </span>
      {highest >= threshold && onUpgrade && <button type="button" className={cn(action, "text-[13px] leading-5 shadow-xs", labelTracking(text("调整套餐", "Upgrade")), highest >= 1 && "text-fg-red", !reduced && "transition-colors duration-[280ms]")} onClick={() => onUpgrade(period)}><span className="block" data-enter="260">{text("调整套餐", "Upgrade")}</span></button>}
    </footer>
  </section>;
}

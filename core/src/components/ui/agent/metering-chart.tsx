"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { sharePercentages, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { AnimatedNumber } from "../../../internal/animated-number";

export type MeteringDay = {
  id: string;
  date: string;
  volume: number;
  categories: { label: string; events: number }[];
};
export type MeteringChartProps = {
  title: ReactNode;
  days: MeteringDay[];
  currency?: string;
  live?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const count = (day: MeteringDay) => day.categories.reduce((sum, c) => sum + c.events, 0);

export function MeteringChart({ title, days, currency = "USD", live, motion, locale = "zh", className }: MeteringChartProps) {
  const [hover, setHover] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const active = days.find(d => d.id === hover);
  const shares = sharePercentages(active?.categories.map(c => c.events) ?? []);
  const total = days.reduce((sum, d) => sum + d.volume, 0);
  const events = days.map(count);
  const peak = Math.max(1, ...events);
  const ceiling = Math.ceil(peak / 3) * 3;
  const axis = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  return <AgentCard title={title} className={cn("w-full", className)} action={live && <span className="rounded-md bg-fg-blue-50 px-2 py-1 text-xs text-fg-blue">{text("实时", "Live")}</span>}>
    <div className="flex flex-wrap gap-3 text-xs">
      <div>{text("总金额", "Volume")} <AnimatedNumber value={total} motion={motion} locale={locale} formatOptions={{ style: "currency", currency }} /></div>
      <div>{text("调用次数", "Events")} <AnimatedNumber value={events.reduce((a,b) => a+b,0)} motion={motion} locale={locale} /></div>
    </div>
    {!days.length ? <p className="mt-4 text-sm">{text("暂无用量", "No usage")}</p> : <div className="relative mt-5 text-xs">
      <div className="relative ml-10 flex h-40">
        {[0,1,2,3].map(n => <div key={n} style={{ bottom: 100 * n / 3 + "%" }} className="pointer-events-none absolute inset-x-0 border-t border-fg-grey-100">
          <span className="absolute -left-10 -translate-y-1/2 text-fg-grey-600">{axis.format(ceiling * n / 3)}</span>
        </div>)}
        {days.map((d, i) => <button type="button" key={d.id} aria-label={d.date + " · " + events[i]} aria-current={live && i === days.length-1 ? "date" : undefined}
          onMouseEnter={() => setHover(d.id)} onMouseLeave={() => setHover(undefined)} onFocus={() => setHover(d.id)}
          onClick={() => setHover(d.id)} onBlur={() => setHover(undefined)} onKeyDown={e => {
            if (e.key === "Escape") setHover(undefined);
            const index = e.key === "ArrowLeft" ? i-1 : e.key === "ArrowRight" ? i+1 : -1;
            if (index >= 0) e.currentTarget.parentElement?.querySelectorAll("button")[index]?.focus();
          }}
          className="relative flex min-w-0 flex-1 cursor-pointer items-end justify-center rounded-md hover:bg-fg-grey-50">
          <span className={cn("w-2/3 max-w-5 rounded-t-md bg-linear-to-t from-fg-blue-100 to-fg-blue-300",
            i >= days.length / 3 && "to-fg-violet-300", i === days.length-1 && live && "from-fg-blue-400 to-fg-blue-500",
            active === d && "ring-1 ring-fg-blue", !reduced && "transition-[height] duration-500")}
            style={{ height: events[i] / ceiling * 100 + "%" }} />
        </button>)}
      </div>
      <div className="mt-2 ml-10 flex justify-between text-fg-grey-600">{days.filter((_,i) => i === 0 || i === days.length-1 || i === Math.floor(days.length/2)).map(d => <span key={d.id}>{d.date}</span>)}</div>
      {active && <div role="tooltip" className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 space-y-1 rounded-lg border border-fg-grey-200 bg-background p-3 shadow-sm">
        <strong className="whitespace-nowrap">{active.date} · {count(active).toLocaleString(locale)}</strong>
        {active.categories.map((c,i) => <div key={c.label} className="flex justify-between gap-3"><span>{c.label}</span><span>{shares[i]}%</span></div>)}
      </div>}
    </div>}
  </AgentCard>;
}

"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type TimingLane = {
  id: string;
  name: string;
  intervals: { id: string; start: number; end: number; kind: "thinking" | "tool" | "waiting"; label: string; detail?: string }[];
};
export type TimingHandoff = { id: string; from: string; to: string; at: number };
export type AgentTimingProps = {
  title: ReactNode;
  lanes: TimingLane[];
  handoffs: TimingHandoff[];
  now: number;
  duration: number;
  locale?: AgentLocale;
  className?: string;
};

const levels = { thinking: 27, tool: 10, waiting: 39 };
const colors = ["text-fg-blue", "text-fg-cyan-500", "text-fg-green-600", "text-fg-grey-600"];

export function AgentTiming({ title, lanes, handoffs, now, duration, locale = "zh", className }: AgentTimingProps) {
  const [active, setActive] = useState<{ lane: string; interval: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const end = Math.max(1, duration);
  const time = Math.min(end, Math.max(0, now));
  const percent = (n: number) => 100 * Math.min(time, Math.max(n, 0)) / end;
  const kinds = { thinking: text("思考", "Thinking"), tool: text("调用工具", "Tool"), waiting: text("等待", "Waiting") };
  const lane = lanes.find(l => l.id === active?.lane);
  const interval = lane?.intervals.find(item => item.id === active?.interval && item.start <= time);
  return <AgentCard title={title} subtitle={formatDuration(time, locale) + " / " + formatDuration(end, locale)} className={cn("w-full", className)}>
    <div className="overflow-x-auto py-1 text-xs" onKeyDown={e => { if (e.key === "Escape") setActive(undefined); }}>
      <div className="relative mr-5 ml-20" style={{ minWidth: Math.max(260, ...lanes.map(l => l.intervals.length * 100)) }}>
        {[0,25,50,75,100].map(tick => <div key={tick} className="absolute inset-y-0 border-l border-fg-grey-100" style={{ left: tick + "%" }}>
          <span className="absolute bottom-0 -translate-x-1/2 text-fg-grey-600">{Number((tick * end / 100000).toFixed(1))}s</span>
        </div>)}
        {lanes.map((l, index) => {
          const visible = l.intervals.filter(item => item.start <= time && item.end > item.start);
          const live = visible.find(item => item.end > time);
          return <div key={l.id} className="relative h-16">
            <div className="absolute top-3 -left-20 w-[4.5rem]">
              <strong className="block truncate">{l.name}</strong><span className="text-fg-grey-600">{live ? kinds[live.kind] : text("空闲", "Idle")}</span>
            </div>
            <svg aria-hidden viewBox="0 0 100 64" preserveAspectRatio="none" className={cn("absolute size-full", colors[index % colors.length])}>
              <path d="M0 54H100" fill="none" stroke="currentColor" opacity=".2" vectorEffect="non-scaling-stroke" />
              {visible.map(item => {
                const start = percent(item.start), stop = percent(item.end);
                return <path key={item.id} d={`M${start} 54 V${levels[item.kind]} H${stop}` + (item.end <= time ? " V54" : "")}
                  fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"
                  className={item.kind === "waiting" ? "text-fg-yellow-500" : undefined} />;
              })}
            </svg>
            {visible.map(item => {
              const show = () => setActive({ lane: l.id, interval: item.id });
              return <button key={item.id} type="button" aria-label={l.name + " · " + item.label}
                className={cn("absolute cursor-pointer truncate rounded-t-md bg-fg-blue-50 text-left", item.kind === "waiting" && "bg-fg-yellow-50", interval === item && "ring-1 ring-fg-blue")}
                style={{ top: levels[item.kind] + 1, bottom: 10, left: percent(item.start) + "%", width: percent(item.end) - percent(item.start) + "%" }}
                onMouseEnter={show} onFocus={show} onClick={show} onBlur={() => setActive(undefined)}
                onMouseLeave={e => { if (!e.currentTarget.matches(":focus")) setActive(undefined); }}>{item.label}</button>;
            })}
          </div>;
        })}
        {handoffs.filter(h => h.at <= time).map(h => {
          const from = lanes.findIndex(l => l.id === h.from), to = lanes.findIndex(l => l.id === h.to);
          if (from < 0 || to < 0 || from === to) return null;
          return <span key={h.id} role="img" aria-label={lanes[from].name + " → " + lanes[to].name}
            className="forge-fade-up pointer-events-none absolute border-l border-dashed border-fg-grey-500"
            style={{ left: percent(h.at) + "%", top: Math.min(from,to) * 64 + 54, height: Math.abs(from-to) * 64 }}>
            <span className={cn("absolute -left-1 size-2 rotate-45 border-fg-grey-500", from < to ? "bottom-0 border-r border-b" : "top-0 border-t border-l")} />
          </span>;
        })}
        <span className="pointer-events-none absolute top-0 bottom-6 border-l border-fg-blue-400" style={{ left: percent(time) + "%" }} />
        <div className="h-6" />
      </div>
    </div>
    {lane && interval && <div role="tooltip" className="mt-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <strong>{lane.name} · {interval.label}</strong>
      <p>{kinds[interval.kind]} · {formatDuration(Math.min(time, interval.end) - interval.start, locale)}</p>
      {interval.detail}
    </div>}
  </AgentCard>;
}

"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";

export type MetroStop = {
  id: string;
  label: string;
  x: number;
  y: number;
  below?: boolean;
  detail?: string;
  status?: "waiting" | "approved" | "rejected";
};
export type MetroLine = { id: string; label: string; stops: string[]; running?: boolean };
export type AgentMetroMapProps = {
  title: ReactNode;
  stops: MetroStop[];
  lines: MetroLine[];
  onDecision?: (stop: MetroStop, approved: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = ["text-fg-blue-500", "text-fg-cyan-500", "text-fg-yellow-500", "text-fg-green-600", "text-fg-grey-500"];

export function AgentMetroMap({ title, stops, lines, onDecision, locale = "zh", motion, className }: AgentMetroMapProps) {
  const reduced = useReducedMotion(motion);
  const [selected, select] = useState<{ kind: "line" | "stop"; id: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const byId = new Map(stops.map(s => [s.id, s]));
  const station = selected?.kind === "stop" ? byId.get(selected.id) : undefined;
  const active = selected?.kind === "line" ? lines.find(l => l.id === selected.id) : undefined;
  const related = (s: MetroStop) => lines.filter(l => l.stops.includes(s.id));
  const names = (line: MetroLine) => line.stops.map(id => byId.get(id)?.label).filter(Boolean).join(" → ");
  return <AgentCard title={title} className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") select(undefined); }}>
    <div className="flex flex-wrap gap-2">
      {lines.map((l, i) => <button key={l.id} type="button" aria-pressed={active === l}
        className="flex cursor-pointer items-center gap-1 rounded-lg border border-fg-grey-200 px-2 py-1 text-xs aria-pressed:bg-fg-grey-100"
        onClick={() => select({ kind: "line", id: l.id })}>
        <span className={cn("h-1 w-4 rounded-full bg-current", colors[i % colors.length])} />{l.label}</button>)}
    </div>
    <div className="overflow-x-auto">
      <div className="relative h-64 min-w-[32rem]">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute size-full">
          {lines.map((l, i) => {
            const points = l.stops.map(id => byId.get(id)).filter((s): s is MetroStop => !!s);
            if (!points.length) return null;
            const d = "M" + points.map(s => s.x + "," + s.y).join(" L");
            return <g key={l.id} className={cn(colors[i % colors.length], (active && active !== l || station && !l.stops.includes(station.id)) && "opacity-25")}>
              <path d={d} stroke="currentColor" strokeWidth="3" vectorEffect="non-scaling-stroke" fill="none" strokeLinejoin="round" opacity=".55" />
              {l.running && !reduced && points.length > 1 && <ellipse rx="1.1" ry="2" fill="currentColor">
                <animateMotion path={d} dur={6 + i + "s"} repeatCount="indefinite" />
              </ellipse>}
            </g>;
          })}
        </svg>
        {stops.map(s => {
          const interchange = related(s).length > 1;
          return <button key={s.id} type="button" aria-pressed={station === s} style={{ left: s.x + "%", top: s.y + "%" }}
            onClick={() => select({ kind: "stop", id: s.id })}
            className="absolute grid size-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-xs aria-pressed:ring-2 aria-pressed:ring-fg-blue">
            <span className={cn("size-3 rounded-full border-2 border-fg-grey-400 bg-fg-grey-50", interchange && "size-4 border-fg-grey-700",
              s.status === "waiting" && "border-fg-yellow-500 bg-fg-yellow-200", s.status === "rejected" && "bg-fg-red-400", s.status === "approved" && "bg-fg-green-400")} />
            <span className={cn("absolute max-w-16 truncate", s.below ? "top-full" : "bottom-full")}>{s.label}</span>
          </button>;
        })}
      </div>
    </div>
    {(active || station) && <div className="space-y-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <button type="button" className="float-end cursor-pointer" aria-label={text("关闭", "Close")} onClick={() => select(undefined)}>×</button>
      <strong>{active?.label ?? station?.label}</strong>
      {active && <p>{names(active)}</p>}
      {station && <><p>{related(station).map(l => l.label).join(" · ")}</p><p>{station.detail}</p>
        {station.status === "waiting" && <div className="flex flex-wrap items-center gap-3">
          {text("待审批", "Waiting")}
          {onDecision && <><button type="button" className="cursor-pointer text-fg-blue" onClick={() => onDecision(station, true)}>{text("批准", "Approve")}</button>
            <button type="button" className="cursor-pointer text-fg-red" onClick={() => onDecision(station, false)}>{text("拒绝", "Reject")}</button></>}
        </div>}
        {station.status === "approved" && text("已批准", "Approved")}
        {station.status === "rejected" && text("已拒绝", "Rejected")}</>}
    </div>}
  </AgentCard>;
}

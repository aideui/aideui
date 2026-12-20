"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { pick, formatDuration, type AgentLocale } from "./agent-utils";
import type { AgentLanesProps, LaneBlock } from "./agent-observe";

export type BlockedOnYouProps = {
  title?: ReactNode;
  lanes: AgentLanesProps["lanes"];
  /** Non-overlapping intervals per lane. A waiting interval without an end needs a decision. */
  blocks: LaneBlock[];
  /** Elapsed milliseconds, updated by the host. */
  now: number;
  /** Visible range in milliseconds, including future space. */
  windowMs?: number;
  /** Minute of day at the left edge, e.g. 540 for 09:00. */
  startMinute?: number;
  /** Record the end time on the matching waiting block after approval succeeds. */
  onApprove: (id: string) => void;
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-fg-blue-50", "bg-fg-violet-50", "bg-fg-cyan-50", "bg-fg-yellow-50"];
const stripe = "repeating-linear-gradient(125deg,transparent 0 4px,color-mix(in srgb,var(--fg-red-300),var(--fg-violet-300)) 4px 5px)";

export function BlockedOnYou({ title, lanes, blocks, now, windowMs, startMinute = 0, onApprove, busy, locale = "zh", className }: BlockedOnYouProps) {
  const [open, setOpen] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const range = Math.max(1, now, windowMs ?? 0);
  const pct = (ms: number) => `${100 * ms / range}%`;
  const clock = (ms: number) => {
    const minutes = (startMinute + Math.floor(ms / 60000)) % 1440;
    return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, "0")).join(":");
  };
  const duration = (b: LaneBlock) => Math.max(0, Math.min(now, b.end ?? now) - Math.max(0, b.start));
  const rows = lanes.map(lane => {
    const items = blocks.filter(b => b.laneId === lane.id && b.start <= now && (b.end ?? now) >= 0);
    const waits = items.filter(b => b.status === "waiting");
    return { lane, items, total: waits.reduce((sum, b) => sum + duration(b), 0), pending: waits.filter(b => b.end === undefined) };
  });
  const pending = rows.flatMap(row => row.pending);
  const selected = pending.find(b => b.id === open);
  const total = formatDuration(rows.reduce((sum, row) => sum + row.total, 0), locale);
  const grid = "grid grid-cols-[7rem_1fr_6rem] items-center gap-2";
  return (
    <AgentCard title={title ?? text("等待你确认", "Blocked on you")} className={cn("w-full", className)}
      subtitle={<span role="status">{text(`${pending.length} 项待确认 · 累计等待 ${total}`, `${pending.length} waiting · ${total} lost`)}</span>}>
      <div className="overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={text("智能体工作与等待时间", "Work and wait timeline")}>
        <div className="flex min-w-[42rem] flex-col gap-3 text-xs text-fg-grey-700">
          <div className={grid}>
            <span>{text("智能体", "Agent")}</span>
            <div className="relative flex justify-between">
              {Array.from({ length: 7 }, (_, i) => <span key={i}>{clock(range * i / 6)}</span>)}
              <span className="absolute rounded-md bg-fg-black px-1 text-white" style={{ left: `clamp(0px, ${pct(now)} - 18px, 100% - 36px)` }}>{clock(now)}</span>
            </div>
            <span className="text-right">{text("累计等待", "Waited")}</span>
          </div>
          {rows.map(({ lane, items, total: waited }, i) => (
            <div key={lane.id} className={grid}>
              <span className="sticky left-0 z-10 flex items-center gap-1 bg-background py-2 font-medium text-fg-black">{lane.icon}<span className="truncate" title={lane.name}>{lane.name}</span></span>
              <div className="relative h-8 rounded-lg bg-fg-grey-50">
                {items.map(b => {
                  const active = b.status === "waiting" && b.end === undefined;
                  const label = `${lane.name} · ${b.title} · ${formatDuration(duration(b), locale)}`;
                  const style = { left: pct(Math.max(0, b.start)), width: pct(duration(b)) };
                  if (b.status !== "waiting") return <span key={b.id} title={label} style={style} className={cn("absolute inset-y-0 truncate rounded-lg px-1.5 leading-8 text-fg-black", colors[i % colors.length])}>{b.title}</span>;
                  const waitStyle = { ...style, backgroundImage: stripe };
                  const waitClass = "absolute inset-y-0 truncate rounded-lg bg-fg-red-50 text-center font-medium leading-8 text-fg-black";
                  return active ? (
                    <button key={b.id} type="button" aria-expanded={open === b.id} aria-label={label} title={label}
                      className={cn(waitClass, "z-10 min-w-5 cursor-pointer outline outline-1 -outline-offset-1 outline-fg-red-300 focus-visible:outline-accent")}
                      style={{ ...waitStyle, left: `min(${style.left}, 100% - 1.25rem)` }}
                      onClick={() => setOpen(open === b.id ? undefined : b.id)}>{formatDuration(duration(b), locale)}</button>
                  ) : <span key={b.id} title={label} className={waitClass} style={waitStyle}>{formatDuration(duration(b), locale)}</span>;
                })}
                <span aria-hidden="true" className="pointer-events-none absolute -inset-y-1 w-px bg-fg-grey-500" style={{ left: pct(now) }} />
              </div>
              <span className="text-right tabular-nums">{formatDuration(waited, locale)}</span>
            </div>
          ))}
        </div>
      </div>
      {selected && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-fg-grey-50 p-3 text-sm">
        <span className="min-w-0 [overflow-wrap:anywhere]">{selected.title}</span>
        <Button size="sm" disabled={busy} onClick={() => onApprove(selected.id)}>{text("批准", "Approve")}</Button>
      </div>}
    </AgentCard>
  );
}

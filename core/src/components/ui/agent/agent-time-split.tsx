"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentTimeSplitProps = {
  title: ReactNode;
  /** Non-negative minutes in each activity. */
  minutes: { working: number; tools: number; waiting: number; idle: number };
  /** Navigation destination. Takes precedence over onOpen. */
  href?: string;
  onOpen?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function AgentTimeSplit({ title, minutes, href, onOpen, locale = "zh", motion = "auto", className }: AgentTimeSplitProps) {
  const [active, setActive] = useState<string>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const parts = [
    { key: "working", name: text("工作", "Working"), color: "bg-fg-blue-500" },
    { key: "tools", name: text("工具调用", "Tool calls"), color: "bg-fg-violet-400" },
    { key: "waiting", name: text("等你确认", "Waiting on you"), color: "bg-fg-red-400" },
    { key: "idle", name: text("空闲", "Idle"), color: "bg-fg-yellow-500" },
  ] as const;
  const values = parts.map(({ key }) => Number.isFinite(minutes[key]) ? Math.max(0, Math.round(minutes[key])) : 0);
  const total = values.reduce((sum, value) => sum + value, 0);
  const duration = (value: number) => Math.floor(value / 60) + text("时 ", "h ") + value % 60 + text("分", "m");
  // Round cumulative boundaries so the strip always contains exactly sixty ticks.
  const ends = values.map((_, i) => total ? Math.round(values.slice(0, i + 1).reduce((a, b) => a + b, 0) / total * 60) : 0);
  return <AgentCard title={title} className={cn("w-full", className)}
    action={href ? <a className="text-sm text-fg-blue" href={href}>{text("打开", "Open")} ↗</a> : onOpen && <button type="button" className="cursor-pointer text-sm text-fg-blue" onClick={onOpen}>{text("打开", "Open")} ↗</button>}>
    <div className="grid gap-4 tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong className="text-lg">{duration(total)}</strong>
        <div className="flex flex-wrap gap-3 text-xs text-fg-grey-700">
          {parts.map(part => <span key={part.key} className="inline-flex items-center gap-1"><i className={cn("size-2 rounded-sm", part.color)} />{part.name}</span>)}
        </div>
      </div>
      <div aria-hidden className="flex h-6 gap-px" onMouseLeave={() => setActive(undefined)}>
        {Array.from({ length: 60 }, (_, i) => {
          const part = parts[ends.findIndex(end => end > i)];
          return <i key={i} data-activity={part?.key} onMouseEnter={() => setActive(part?.key)}
            className={cn("flex-1 rounded-sm", part?.color ?? "bg-fg-grey-200", active && active !== part?.key && "opacity-25")}
            style={reduced ? undefined : { animation: "forge-activity-grow 280ms ease-out " + i * 9 + "ms backwards" }} />;
        })}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {parts.map((part, i) => <button type="button" key={part.key} aria-pressed={active === part.key}
          onMouseEnter={() => setActive(part.key)} onMouseLeave={() => setActive(undefined)}
          onFocus={() => setActive(part.key)} onBlur={() => setActive(undefined)}
          onClick={() => setActive(part.key)} onKeyDown={e => { if (e.key === "Escape") setActive(undefined); }}
          className={cn("flex min-w-0 cursor-pointer gap-2 rounded-md p-1 text-left text-xs", active === part.key && "bg-fg-grey-100")}>
          <i className={cn("w-0.5 shrink-0 rounded", part.color)} />
          <span><span className="sr-only">{part.name}</span><strong className="block">{duration(values[i])}</strong>
            <span className="text-fg-grey-700">{total ? Math.round(values[i] / total * 100) : 0}%</span></span>
        </button>)}
      </div>
    </div>
  </AgentCard>;
}

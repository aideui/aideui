"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatTokens, pick, type AgentLocale } from "./agent-utils";

export type RewindAttempt = {
  id: string;
  name: string;
  start: number;
  from?: { attempt: string; checkpoint: string };
  checkpoints: { id: string; label: string; at: number; tokens: number }[];
};
export type RewindBranchesProps = {
  title: ReactNode;
  attempts: RewindAttempt[];
  now: number;
  duration: number;
  capacity: number;
  locale?: AgentLocale;
  className?: string;
};

export function RewindBranches({ title, attempts, now, duration, capacity, locale = "zh", className }: RewindBranchesProps) {
  const [highlight, setHighlight] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const time = Math.max(0, Math.min(now, duration));
  const x = (ms: number) => 100 * ms / Math.max(duration,1);
  const started = attempts.filter(a => a.start <= time);
  const current = started.at(-1);
  const byId = new Map(started.map(a => [a.id,a]));
  const focused = byId.get(highlight ?? "");
  // Each ancestor contributes only the prefix retained at the fork.
  function lineage(leaf?: RewindAttempt) {
    const limits = new Map<string,number>();
    let branch = leaf;
    let cutoff = time;
    while (branch && !limits.has(branch.id)) {
      limits.set(branch.id, cutoff);
      const source = branch.from;
      if (!source) break;
      const parent = byId.get(source.attempt);
      const fork = parent?.checkpoints.find(c => c.id === source.checkpoint);
      if (!fork || fork.at > branch.start) break;
      cutoff = fork.at;
      branch = parent;
    }
    return limits;
  }
  const retained = lineage(current);
  const highlighted = lineage(focused);
  const tokens = (a: RewindAttempt, limit: number) => a.checkpoints.reduce((sum,c) => sum + (c.at <= limit ? c.tokens : 0),0);
  const used = started.reduce((sum,a) => sum + tokens(a, retained.get(a.id) ?? -1),0);
  const discarded = started.reduce((sum,a) => sum + tokens(a,time),0) - used;
  return <AgentCard title={title} className={cn("w-full", className)}>
    <div className="mb-4 flex flex-wrap justify-between gap-2 text-xs"><span>{current?.name}</span><span>{time/1000}s / {duration/1000}s</span></div>
    <div className="overflow-x-auto">
      <div className="relative mr-6 ml-20 min-w-[24rem] pt-6 text-xs">
        {[0,25,50,75,100].map(tick => <span key={tick} className="absolute inset-y-0 border-l border-fg-grey-100" style={{ left: tick + "%" }}>
          <span className="absolute -translate-x-1/2 text-fg-grey-600">{Number((duration * tick / 100000).toFixed(1))}s</span>
        </span>)}
        <svg aria-hidden className="absolute top-6 w-full" height={attempts.length*68} viewBox={`0 0 100 ${Math.max(1,attempts.length*68)}`} preserveAspectRatio="none">
          {attempts.map((a,i) => {
            const parentIndex = attempts.findIndex(p => p.id === a.from?.attempt);
            const checkpoint = attempts[parentIndex]?.checkpoints.find(c => c.id === a.from?.checkpoint);
            if (!checkpoint || a.start > time) return null;
            const start = x(checkpoint.at), end = x(a.start);
            const y = parentIndex*68+34, dest = i*68+34;
            return <path key={a.id} d={`M${start} ${y} C${start} ${dest} ${end} ${dest} ${end} ${dest}`}
              vectorEffect="non-scaling-stroke" fill="none" strokeWidth="1.5" stroke="currentColor"
              className={highlighted.has(a.id) || (!focused && retained.has(a.id)) ? "text-fg-blue" : "text-fg-grey-300"} />;
          })}
        </svg>
        {attempts.map((a,i) => {
          const cutoff = retained.get(a.id) ?? -1;
          const end = Math.min(time, attempts[i+1]?.start ?? duration);
          return <div key={a.id} className={cn("relative flex h-[68px] items-center", focused && !highlighted.has(a.id) && "opacity-40")}>
            <button type="button" disabled={a.start > time} className="absolute -left-20 max-w-20 cursor-pointer truncate rounded-lg px-1 py-2 disabled:opacity-40 aria-pressed:text-fg-blue"
              aria-pressed={highlighted.has(a.id)} onFocus={() => setHighlight(a.id)} onBlur={() => setHighlight(undefined)}
              onClick={() => setHighlight(a.id)} onKeyDown={e => { if (e.key === "Escape") setHighlight(undefined); }}>{a.name}</button>
            {a.start <= time && <>
              <span className="absolute border-t-2 border-dashed border-fg-grey-300" style={{ left: x(a.start)+"%", width: x(end-a.start)+"%" }} />
              {cutoff >= a.start && <span className="absolute h-0.5 bg-fg-blue" style={{ left: x(a.start)+"%", width: x(Math.min(cutoff,end)-a.start)+"%" }} />}
              {a.checkpoints.filter(c => c.at <= time).map(c => <span key={c.id} title={c.label + " · " + c.tokens}
                className={cn("absolute size-2 -translate-x-1/2 rounded-full bg-fg-blue", c.at > cutoff && "bg-fg-grey-400")}
                style={{ left: x(c.at)+"%" }}>
                <span className={cn("absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap", c.at > cutoff && "text-fg-grey-500 line-through")}>{c.label}</span>
              </span>)}
            </>}
          </div>;
        })}
        <span className="pointer-events-none absolute inset-y-0 border-l border-fg-blue-300" style={{ left: x(time)+"%" }} />
      </div>
    </div>
    <div className="mt-3 space-y-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <output className="flex flex-wrap justify-between gap-2"><span>{text("上下文","Context")} {formatTokens(used)} / {formatTokens(capacity)}</span><span>{text("已丢弃","Discarded")} {formatTokens(discarded)}</span></output>
      {attempts.map(a => {
        const n = tokens(a,retained.get(a.id) ?? -1);
        return <div key={a.id} className="flex items-center gap-2"><span>{a.name}</span><span className="h-1.5 flex-1 rounded-full bg-fg-grey-200">
          <span className="block h-full rounded-full bg-fg-blue-400 motion-safe:transition-[width]" style={{ width: Math.min(100, n/Math.max(1,capacity)*100)+"%" }} />
        </span>{formatTokens(n)}</div>;
      })}
    </div>
  </AgentCard>;
}

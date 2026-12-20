"use client";

import { type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

import { motion as animated } from "motion/react";

export type ParallelAttempt = {
  id: string;
  model: string;
  strategy: string;
  status: string;
  progress: number;
  cost: number;
  score?: number;
  failed?: boolean;
};

export type ParallelAttemptsProps = {
  task: ReactNode;
  attempts: ParallelAttempt[];
  selected?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ParallelAttempts({ task, attempts, selected, onSelect, currency = "USD", locale = "zh", motion = "auto", className }: ParallelAttemptsProps) {
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const format = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol" });
  const cost = (n: number) => Number.isFinite(n) ? Math.max(0, n) : 0;
  const complete = attempts.filter(a => !a.failed && a.progress >= 100 && Number.isFinite(a.score));
  const settled = complete.length + attempts.filter(a => a.failed).length;
  const done = settled === attempts.length;
  const best = done ? complete.sort((a, b) => b.score! - a.score!)[0] : undefined;
  return <AgentCard title={task} className={cn("w-full", className)}
    subtitle={text("并行尝试", "Best of") + " · " + attempts.length}
    action={<span role="status" className="text-xs tabular-nums">{settled}/{attempts.length} · {format.format(attempts.reduce((n, a) => n + cost(a.cost), 0))}</span>}>
    <ol className="grid grid-cols-1 gap-3">
      {attempts.map((attempt, index) => {
        const progress = Number.isFinite(attempt.progress) ? Math.min(100, Math.max(0, attempt.progress)) : 0;
        const scored = complete.includes(attempt);
        const chosen = selected === attempt.id;
        return <animated.li key={attempt.id} initial={reduced ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduced ? 0 : .24, delay: reduced ? 0 : index * .09 }}
          className={cn("grid grid-cols-1 items-center gap-3 rounded-xl border p-3 text-xs sm:grid-cols-[minmax(0,1fr)_minmax(100px,1fr)_auto]", chosen ? "border-fg-blue" : "border-fg-grey-200")}>
          <div className="grid gap-1">
            <div className="flex flex-wrap items-center gap-2"><strong>{attempt.model}</strong>{best === attempt && <SoftBadge tone="green">{text("最高分", "Best")}</SoftBadge>}</div>
            <span className="break-words text-fg-grey-700">{attempt.strategy}</span>
            <span className={attempt.failed ? "text-fg-red" : "text-fg-blue"}>{attempt.status}</span>
          </div>
          <div role="progressbar" aria-label={attempt.model} aria-valuenow={progress} className="h-2 overflow-hidden rounded-full bg-fg-grey-100">
            <div className={cn("h-full rounded-full", attempt.failed ? "bg-fg-red" : "bg-fg-blue-400", !reduced && "transition-[width] duration-300")} style={{ width: progress + "%" }}>
              {!attempt.failed && progress < 100 && !reduced && <div className="forge-shimmer h-full opacity-60" />}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 tabular-nums sm:justify-end">
            <span>{scored ? attempt.score + text(" 分", " pts") : Math.round(progress) + "%"} · {format.format(cost(attempt.cost))}</span>
            {done && scored && onSelect && <button type="button" aria-pressed={chosen} onClick={() => onSelect(attempt.id)}
              className="cursor-pointer rounded-lg bg-accent-soft px-2 py-1 text-fg-blue">{chosen ? text("已采用", "Selected") : text("采用此方案", "Use this one")}</button>}
          </div>
        </animated.li>;
      })}
    </ol>
  </AgentCard>;
}

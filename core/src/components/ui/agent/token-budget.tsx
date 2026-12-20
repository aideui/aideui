"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type BudgetRun = { id: string; model: string; tokens: number };
export type TokenBudgetProps = {
  title: ReactNode;
  runs: BudgetRun[];
  limit: number;
  action?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-fg-green-500", "bg-fg-blue-400", "bg-fg-violet-400", "bg-fg-yellow-500"];
const count = (n: number) => n.toLocaleString("en-US");

export function TokenBudget({ title, runs, limit, action, locale = "zh", className }: TokenBudgetProps) {
  const [id, select] = useState<string>();
  const active = runs.find((r) => r.id === id);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const max = Math.max(1, limit, ...runs.map((r) => r.tokens));
  const models = [...new Set(runs.map((r) => r.model))];
  const mean = Math.round(runs.reduce((n, r) => n + r.tokens, 0) / Math.max(1, runs.length));
  const detail = (r: BudgetRun) =>
    r.id +
    " · " +
    r.model +
    " · " +
    count(r.tokens) +
    " tokens · " +
    text("超出 ", "Over ") +
    count(Math.max(0, r.tokens - limit));
  return (
    <AgentCard title={title} action={action} className={cn("w-full text-xs tabular-nums", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
        <div>
          <strong className="text-xl">{count(mean)}</strong> {text("平均用量", "avg / run")}
        </div>
        <span>
          {text("限额", "Limit")} {count(limit)}
        </span>
        <span className="text-fg-red">
          {runs.filter((r) => r.tokens > limit).length} {text("次超限", "over budget")}
        </span>
      </div>
      <div className="overflow-x-auto py-3">
        <div className="relative flex h-28" style={{ minWidth: runs.length * 14 }}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-fg-red-400 motion-safe:transition-all motion-safe:duration-500"
            style={{ bottom: (100 * limit) / max + "%" }}
          />
          {runs.map((r, i) => (
            <button
              type="button"
              key={r.id}
              aria-label={detail(r)}
              onFocus={() => select(r.id)}
              onMouseEnter={() => select(r.id)}
              onClick={() => select(r.id)}
              onKeyDown={(e) => {
                const next =
                  e.key === "ArrowRight"
                    ? i + 1
                    : e.key === "ArrowLeft"
                      ? i - 1
                      : e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? runs.length - 1
                          : -1;
                if (runs[next]) {
                  e.preventDefault();
                  select(runs[next].id);
                  e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                }
              }}
              className={cn(
                "flex flex-1 cursor-pointer flex-col items-center justify-end rounded focus-visible:outline-offset-[-2px] motion-safe:starting:translate-x-4 motion-safe:transition-transform motion-safe:duration-500",
                active === r && "bg-fg-grey-50",
              )}
            >
              <span
                className="w-2 rounded-t bg-fg-red-400 motion-safe:transition-all motion-safe:duration-500"
                style={{ height: (100 * Math.max(0, r.tokens - limit)) / max + "%" }}
              />
              <span
                className={cn(
                  "w-2 motion-safe:transition-all motion-safe:duration-500",
                  r.tokens <= limit && "rounded-t",
                  colors[models.indexOf(r.model) % colors.length],
                )}
                style={{ height: (100 * Math.min(r.tokens, limit)) / max + "%" }}
              />
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 text-xs">
        {models.map((m, i) => (
          <span key={m} className="flex items-center gap-1">
            <span className={cn("size-2 rounded-full", colors[i % colors.length])} />
            {m}
          </span>
        ))}
      </div>
      <output className="mt-2 block min-h-5 text-xs text-fg-grey-600">{active && detail(active)}</output>
    </AgentCard>
  );
}

"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type BudgetRun = { id: string; model: string; tokens: number };
export type TokenBudgetProps = {
  title: ReactNode;
  runs: BudgetRun[];
  limit: number;
  action?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-fg-green-500", "bg-foreground", "bg-fg-violet-400", "bg-fg-yellow-500"];
const count = (n: number) => n.toLocaleString("en-US");
const compact = (n: number) => n >= 100000 ? count(Math.round(n / 1000)) + "k" : n >= 1000 ? count(Math.round(n / 100) / 10) + "k" : count(n);

export function TokenBudget({ title, runs, limit, action, locale = "zh", className }: TokenBudgetProps) {
  const [id, select] = useState<string>();
  const [hovered, hover] = useState<string>();
  const focused = runs.find(r => r.id === id);
  const active = runs.find(r => r.id === hovered) ?? focused;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const max = runs.reduce((n, r) => Math.max(n, r.tokens), Math.max(1, limit * 1.25));
  // Keep the legend and its colors stable when the oldest sample rolls off.
  const [initialModels] = useState(() => [...new Set(runs.map(r => r.model))]);
  const present = new Set(runs.map(r => r.model));
  const models = [...new Set([...initialModels, ...present])];
  const mean = Math.round(runs.reduce((n, r) => n + r.tokens, 0) / Math.max(1, runs.length));
  const over = runs.filter((r) => r.tokens > limit).length;
  const threshold = (100 * limit) / max + "%";
  const detail = (r: BudgetRun) =>
    r.id + " · " + r.model + " · " + count(r.tokens) + " tokens · " +
    text("超出 ", "Over ") + count(Math.max(0, r.tokens - limit));

  return (
    <div className={cn("forge-surface-card @container w-full min-w-0 max-w-[500px] rounded-xl bg-fg-grey-50 p-0.5 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
      <header className="flex min-h-12 items-center gap-2.5 py-2 pr-2.5 pl-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-background shadow-xs ring-1 ring-inset ring-fg-grey-200">
          <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
            <ellipse cx="8" cy="5" rx="5.25" ry="2.5" />
            <path d="M2.75 5v6a5.25 2.5 0 0 0 10.5 0V5M2.75 8a5.25 2.5 0 0 0 10.5 0" />
          </svg>
        </span>
        <div className={cn("min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]", labelTracking(title))}>{title}</div>
        {action}
      </header>
      <div className="rounded-[10px] bg-background px-[18px] py-[13px] text-xs leading-[18px] tabular-nums ring-1 ring-inset ring-fg-grey-200">
        <div className="grid">
          <div className={cn("col-start-1 row-start-1 flex min-h-[26px] flex-wrap items-center justify-between gap-x-3 gap-y-1", active && "opacity-0")}>
            <div className="flex items-baseline gap-1 text-fg-grey-700">
              <span className="text-lg font-medium leading-6 tracking-[-0.2px] text-fg-black" title={count(mean)}>{runs.length ? compact(mean) : "—"}</span>
              <span className={labelTracking(text("次均用量", "avg / run"))}>{text("次均用量", "avg / run")}</span>
            </div>
            <div className="order-last flex w-full items-center before:h-px before:flex-1 before:bg-fg-grey-200 after:h-px after:flex-1 after:bg-fg-grey-200 @[380px]:order-none @[380px]:w-auto @[380px]:flex-1">
              <span className="rounded-md bg-background px-2 py-0.5 font-medium shadow-xs ring-1 ring-inset ring-fg-grey-200" title={count(limit)}>
                <span className={labelTracking(text("限额", "Limit"))}>{text("限额", "Limit")}</span> · <span className={over ? "text-fg-red" : undefined}>{compact(limit)}</span>
              </span>
            </div>
            <span className={over ? "text-fg-red" : "text-fg-grey-700"}>{over} {text("次超限", "over budget")}</span>
          </div>
          <output className={active ? "pointer-events-none z-20 col-start-1 row-start-1 grid place-items-center rounded-md bg-foreground px-2 text-center text-background [overflow-wrap:anywhere]" : "sr-only"}>
            {active && detail(active)}
          </output>
        </div>
        <div role="group" aria-label={text(`每次用量，共 ${runs.length} 次。用左右方向键查看，Esc 关闭详情。`,
          `Tokens per run, ${runs.length} runs. Arrow keys show each run. Escape closes details.`)}
          className="relative mt-2 flex gap-0.5" onMouseLeave={() => hover(undefined)}>
          <div aria-hidden className="relative min-w-[30px] shrink-0 text-xs leading-4 text-fg-grey-700">
            <span className="invisible">{compact(limit)}</span>
            <span className={cn("absolute left-0 translate-y-1/2 motion-safe:transition-[bottom] motion-safe:duration-[620ms]", over > 0 && "text-fg-red")} style={{ bottom: threshold }}>{compact(limit)}</span>
            {limit / max > 0.35 && <span className="absolute bottom-0 translate-y-1/2">0</span>}
          </div>
          <div className="min-w-0 flex-1 overflow-x-auto">
            <div className="relative h-14 overflow-clip" style={{ minWidth: runs.length * 14 }}>
              <div aria-hidden className={cn("pointer-events-none absolute inset-x-0 z-10 border-t motion-safe:transition-[bottom] motion-safe:duration-[620ms]",
                over ? "border-fg-red/60" : "border-fg-grey-400")} style={{ bottom: threshold }} />
              {runs.map((r, i) => (
                <button type="button" key={r.id} aria-label={detail(r)}
                  tabIndex={(focused ? focused === r : i === 0) ? 0 : -1}
                  style={{ left: 100 * i / runs.length + "%", width: 100 / runs.length + "%" }}
                  onFocus={() => select(r.id)} onBlur={() => select(undefined)}
                  onMouseEnter={() => hover(r.id)} onClick={() => select(r.id)}
                  onKeyDown={(e) => {
                    if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing) return;
                    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1
                      : e.key === "Home" ? 0 : e.key === "End" ? runs.length - 1 : -1;
                    if (runs[next]) {
                      e.preventDefault();
                      hover(undefined);
                      e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                    }
                    if (e.key === "Escape") { hover(undefined); select(undefined); }
                  }}
                  className={cn("absolute inset-y-0 flex cursor-pointer flex-col items-center justify-end rounded focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-[left,background-color] motion-safe:duration-[620ms,200ms]",
                    active === r && "bg-fg-grey-100")}>
                  <span aria-hidden className="flex h-full w-[5px] origin-bottom flex-col justify-end motion-safe:starting:scale-y-[0.1] motion-safe:starting:opacity-0 motion-safe:transition-[scale,opacity] motion-safe:duration-[520ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0.24,1)]"
                    style={{ transitionDelay: Math.min(i, 25) * 22 + "ms" }}>
                    <span className="rounded-t-[2.5px] bg-fg-red motion-safe:transition-[height] motion-safe:duration-[620ms]"
                      style={{ height: (100 * Math.max(0, r.tokens - limit)) / max + "%" }} />
                    <span className={cn("rounded-b-[1px] motion-safe:transition-[height] motion-safe:duration-[620ms]", r.tokens <= limit && "rounded-t-[2.5px]",
                      colors[models.indexOf(r.model) % colors.length])} style={{ height: (100 * Math.min(r.tokens, limit)) / max + "%" }} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 pl-8 text-fg-grey-700">
          {models.map((m, i) => present.has(m) && (
            <span key={m} className="flex min-w-0 items-center gap-1.5 [overflow-wrap:anywhere]">
              <span className={cn("size-2 shrink-0 rounded-[2px]", colors[i % colors.length])} />{m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

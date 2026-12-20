"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ActivityDay = { date: string; counts: Record<string, number> };
export type ToolActivityProps = {
  title: ReactNode;
  days: ActivityDay[];
  tools: string[];
  action?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-fg-blue", "bg-fg-violet-400", "bg-fg-red-400", "bg-fg-green-500", "bg-fg-yellow-500"];

export function ToolActivity({ title, days, tools, action, locale = "zh", className }: ToolActivityProps) {
  const [active, select] = useState<{ date: string; tool: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const sum = (day: ActivityDay) => tools.reduce((n, t) => n + (day.counts[t] ?? 0), 0);
  const current = days.find((day) => day.date === active?.date);
  const detail = (day: ActivityDay, t: string) =>
    day.date + " · " + t + " · " + (day.counts[t] ?? 0) + text(" 次调用", " calls");
  return (
    <AgentCard title={title} action={action} className={cn("w-full", className)}>
      <div className="flex flex-wrap items-center gap-4 text-xs tabular-nums">
        <div className="space-y-1">
          <div>
            {text("今日", "Today")} {days.length ? sum(days[days.length - 1]) : 0}
          </div>
          <div>
            <strong className="text-xl">{days.reduce((n, d) => n + sum(d), 0).toLocaleString("en-US")}</strong>{" "}
            {text("次调用", "calls")}
          </div>
          <div className="text-fg-grey-600">
            {days.length} {text("天", "days")} · {tools.length} {text("种工具", "tools")}
          </div>
        </div>
        <div className="min-w-0 flex-1 basis-72 overflow-x-auto">
          <div style={{ minWidth: days.length * 20 }}>
            {tools.map((tool, y) => {
              const peak = Math.max(1, ...days.map((d) => d.counts[tool] ?? 0));
              return (
                <div key={tool} className="flex">
                  {days.map((day, x) => {
                    const n = day.counts[tool] ?? 0;
                    return (
                      <button
                        type="button"
                        key={day.date}
                        aria-label={detail(day, tool)}
                        className="grid h-6 flex-1 cursor-pointer place-items-center rounded focus-visible:outline-offset-[-2px]"
                        onMouseEnter={() => select({ date: day.date, tool })}
                        onFocus={() => select({ date: day.date, tool })}
                        onClick={() => select({ date: day.date, tool })}
                        onKeyDown={(e) => {
                          const col = x + Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
                          const row = y + Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
                          if (e.key.startsWith("Arrow") && days[col] && tools[row]) {
                            e.preventDefault();
                            select({ date: days[col].date, tool: tools[row] });
                            e.currentTarget.parentElement?.parentElement
                              ?.querySelectorAll("button")
                              [row * days.length + col]?.focus();
                          }
                        }}
                      >
                        <span
                          key={n}
                          className={cn(
                            "size-2.5 rounded-full",
                            n ? colors[y % colors.length] : "bg-fg-grey-200",
                            n > 0 && "motion-safe:animate-[forge-checklist-pop_360ms_ease-out]",
                          )}
                          style={{ opacity: n ? 0.25 + (0.75 * n) / peak : 1 }}
                        />
                      </button>
                    );
                  })}
                </div>
              );
            })}
            <div className="flex text-fg-grey-600">
              {days.map((d, i) => (
                <span key={d.date} className="flex-1 text-center">
                  {i % 4 === 0 || i === days.length - 1 ? d.date.slice(-2) : ""}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
      <output className="mt-2 block min-h-5 text-xs">{current && active && detail(current, active.tool)}</output>
    </AgentCard>
  );
}

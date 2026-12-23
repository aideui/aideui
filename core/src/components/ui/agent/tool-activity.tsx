"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ActivityDay = { date: string; counts: Record<string, number> };
export type ToolActivityProps = {
  title: ReactNode;
  days: ActivityDay[];
  tools: string[];
  action?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-foreground", "bg-[color-mix(in_srgb,var(--fg-violet-500)_45%,var(--fg-red))]", "bg-fg-violet-400", "bg-fg-green-500", "bg-fg-yellow-500"];

function revealDot(dot: HTMLSpanElement | null) {
  if (!dot?.animate || dot.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const easing = "cubic-bezier(.32,.72,.24,1)";
  const frames: Keyframe[] = [{ opacity: 0, transform: "scale(.3)", easing }];
  if (dot.hasAttribute("data-used")) frames.push({ offset: .6, opacity: 1, transform: "scale(1.6)", easing });
  frames.push({ opacity: 1, transform: "none" });
  const effect = dot.animate(frames, { duration: 360, delay: Number(dot.dataset.delay), fill: "both" });
  return () => effect.cancel();
}

type Cell = { date: string; tool: string };

export function ToolActivity({ title, days, tools, action, locale = "zh", className }: ToolActivityProps) {
  const [focus, select] = useState<Cell>();
  const [hover, highlight] = useState<Cell>();
  const active = hover ?? focus;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const sum = (day: ActivityDay) => tools.reduce((n, t) => n + (day.counts[t] ?? 0), 0);
  const current = active && tools.includes(active.tool) ? days.find((day) => day.date === active.date) : undefined;
  const focusedDay = focus && tools.includes(focus.tool) ? days.find(day => day.date === focus.date) : undefined;
  const total = days.reduce((n, day) => n + sum(day), 0).toLocaleString("en-US");
  const today = days.length ? sum(days[days.length - 1]) : 0;
  const detail = (day: ActivityDay, t: string) =>
    day.date + " · " + t + " · " + (day.counts[t] ?? 0) + text(" 次调用", " calls");
  return (
    <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[500px] rounded-xl bg-fg-grey-50 p-0.5 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
      <div className="flex min-h-12 items-center gap-2.5 py-2 pr-2.5 pl-3">
        <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-background ring-1 ring-inset ring-fg-grey-200">
          <svg aria-hidden viewBox="0 0 16 16" fill="currentColor" className="size-4"><path d="M9.5 1.5 3 9h4.5l-1 5.5L13 7H8.5z" /></svg>
        </span>
        <div className={cn("min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]", labelTracking(title))}>{title}</div>
        {action}
      </div>
      <div className="grid min-h-[150px] grid-cols-1 rounded-[10px] bg-background tabular-nums ring-1 ring-inset ring-fg-grey-200 @min-[440px]:grid-cols-[40%_60%]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-fg-grey-200 p-[18px] text-fg-grey-700 @min-[440px]:flex-col @min-[440px]:flex-nowrap @min-[440px]:items-start @min-[440px]:justify-center @min-[440px]:border-r @min-[440px]:border-b-0">
          <div className="inline-flex min-h-[22px] items-center gap-1 rounded-md bg-background px-2 text-xs font-medium leading-4 text-fg-black ring-1 ring-inset ring-fg-grey-200 @min-[440px]:mb-2.5">
            <span className={labelTracking(text("今日", "Today"))}>{text("今日", "Today")}</span>{" "}
            <span className="text-fg-grey-500">·</span>{" "}
            <span className="text-fg-black">{today}</span>
          </div>
          <div className="text-lg leading-6 [overflow-wrap:anywhere]">
            <span className="font-medium text-fg-black">{total}</span>{" "}
            {text("次调用", "calls")}
          </div>
          <div className="text-xs leading-4">{days.length} {text("天", "days")} · {tools.length} {text("种工具", "tools")}</div>
        </div>
        <div role="group" aria-label={text("工具调用次数，使用方向键逐日查看各工具", "Tool calls, use arrow keys to explore each day and tool")}
          className="relative min-w-0 self-center px-3.5 py-4">
          <div className="overflow-x-auto" onMouseLeave={() => highlight(undefined)}>
            <div style={{ minWidth: days.length * 16 }}>
              {tools.map((tool, y) => {
                const peak = days.reduce((max, d) => Math.max(max, d.counts[tool] ?? 0), 1);
                return (
                  <div key={tool} className="flex">
                    {days.map((day, x) => {
                      const n = day.counts[tool] ?? 0;
                      const selected = current === day && active?.tool === tool;
                      return (
                        <button type="button" key={day.date} aria-label={detail(day, tool)}
                          tabIndex={(focusedDay ? focusedDay === day && focus?.tool === tool : x === 0 && y === 0) ? 0 : -1}
                          className={cn("grid h-6 flex-1 cursor-pointer place-items-center rounded-sm focus-visible:outline-offset-[-2px] @min-[440px]:h-[16.4px]", selected && "bg-fg-grey-100")}
                          onMouseEnter={() => highlight({ date: day.date, tool })}
                          onFocus={() => { highlight(undefined); select({ date: day.date, tool }); }}
                          onBlur={() => select(undefined)}
                          onClick={() => select({ date: day.date, tool })}
                          onKeyDown={(e) => {
                            const col = e.key === "Home" ? 0 : e.key === "End" ? days.length - 1 :
                              x + Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
                            const row = y + Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
                            if (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End") {
                              e.preventDefault();
                              if (days[col] && tools[row]) e.currentTarget.parentElement?.parentElement
                                ?.querySelectorAll("button")[row * days.length + col]?.focus();
                            }
                            if (e.key === "Escape") { select(undefined); highlight(undefined); }
                          }}>
                          <span ref={revealDot} key={n} data-delay={14 * (x + y)} data-used={n > 0 || undefined}
                            className="grid size-[7px] place-items-center">
                            <span className={cn("size-full rounded-full motion-safe:transition-[opacity,transform] motion-safe:duration-200",
                              n > 0 ? colors[y % colors.length] : "bg-foreground/[.08]", selected && "scale-150 ring-1 ring-foreground ring-offset-1 ring-offset-background")}
                              style={{ opacity: n > 0 && !selected ? .35 + .65 * n / peak : 1 }} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
              <div aria-hidden className="mt-2.5 flex text-xs leading-[14px] text-fg-grey-700">
                {days.map((d, i) => (
                  <span key={d.date} className="min-w-0 flex-1 text-center">
                    {(days.length - 1 - i) % 4 === 0 ? d.date.slice(-2) : ""}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <output className={current ? "pointer-events-none absolute inset-x-2 bottom-[calc(100%-1rem)] rounded-md bg-foreground px-2 py-1 text-center text-background [overflow-wrap:anywhere]" : "sr-only"}>
            {current && active && detail(current, active.tool)}
          </output>
        </div>
      </div>
    </section>
  );
}

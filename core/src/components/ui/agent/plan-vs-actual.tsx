"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type TimedPlanStep = {
  id: string;
  label: string;
  /** Planned duration in milliseconds. List dependencies before their consumers. */
  duration: number;
  dependsOn?: string[];
  /** Actual offsets in milliseconds since the run started. */
  start?: number;
  end?: number;
};

export type PlanVsActualProps = {
  title?: ReactNode;
  steps: TimedPlanStep[];
  /** Milliseconds since the start of the run. */
  now: number;
  cost?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function clock(ms: number) {
  const seconds = Math.round(Math.abs(ms) / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

export function PlanVsActual({ title, steps, now, cost, locale = "zh", motion = "auto", className }: PlanVsActualProps) {
  const [selected, setSelected] = useState<string>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const ends = new Map<string, { planned: number; expected: number }>();
  const rows = steps.map(step => {
    const parents = (step.dependsOn ?? []).map(id => ends.get(id));
    const plannedStart = Math.max(0, ...parents.map(p => p?.planned ?? 0));
    const planned = plannedStart + step.duration;
    const actual = step.start === undefined ? 0 : Math.max(0, (step.end ?? now) - step.start);
    const expected = step.start === undefined
      ? Math.max(now, ...parents.map(p => p?.expected ?? 0)) + step.duration
      : step.end ?? Math.max(now, step.start + step.duration);
    ends.set(step.id, { planned, expected });
    return { ...step, plannedStart, actual, invalid: parents.includes(undefined) };
  });
  const planned = Math.max(0, ...Array.from(ends.values(), item => item.planned));
  const expected = Math.max(0, ...Array.from(ends.values(), item => item.expected));
  const span = Math.max(1000, planned, expected, now);
  const pct = (duration: number) => 100 * duration / span + "%";
  const delta = expected - planned;
  const active = rows.find(step => step.id === selected);
  const dependencies = rows.filter(step => active?.dependsOn?.includes(step.id));
  const consumers = rows.filter(step => active && step.dependsOn?.includes(active.id));
  const labels = (list: TimedPlanStep[]) => list.map(step => step.label).join(" / ") || text("无", "None");
  const grid = "grid grid-cols-[9rem_1fr_4rem] items-center gap-2";
  if (rows.some(row => row.invalid) || ends.size !== steps.length) return <p role="alert">{text("请检查步骤编号及依赖顺序", "Check step IDs and dependency order")}</p>;
  return (
    <AgentCard title={title ?? text("计划与实际", "Plan vs actual")} className={cn("w-full", className)}
      subtitle={<span>{clock(now)} / {clock(planned)} {cost}</span>}
      action={<SoftBadge tone={delta > 0 ? "yellow" : "green"}>
        {delta ? (delta > 0 ? text("延后 ", "Late ") : text("提前 ", "Ahead ")) + clock(delta) : text("按计划", "On time")}
      </SoftBadge>}>
      <div className="overflow-x-auto pb-2 text-xs text-fg-grey-700">
        <div className="min-w-[34rem]">
          <div className={grid}>
            <span>{text("步骤", "Step")}</span>
            <span className="flex justify-between tabular-nums">{[0,1,2,3,4].map(i => <span key={i}>{clock(span * i / 4)}</span>)}</span>
            <span className="text-right">{text("耗时", "Elapsed")}</span>
          </div>
          {rows.map(step => {
            const late = step.actual > step.duration;
            const related = dependencies.includes(step) || consumers.includes(step);
            return (
              <button key={step.id} type="button" aria-pressed={active === step}
                className={cn(grid, "w-full rounded-lg py-2 text-left focus-visible:outline-accent focus-visible:-outline-offset-2",
                  active === step ? "bg-accent-soft" : related && "bg-fg-grey-100")}
                onClick={() => setSelected(step.id)} onFocus={() => setSelected(step.id)} onMouseEnter={() => setSelected(step.id)}>
                <span className="truncate font-medium text-fg-black" title={step.label}>{step.label}</span>
                <span aria-hidden="true" className="relative h-5">
                  <span className="absolute inset-y-0 rounded border border-dashed border-fg-grey-400" style={{ left: pct(step.plannedStart), width: pct(step.duration) }} />
                  {step.start !== undefined && <span className={cn("absolute inset-y-1 rounded", late ? "bg-fg-yellow-500" : "bg-fg-violet-300", !reduced && "transition-[width] duration-300")}
                    style={{ left: pct(step.start), width: pct(step.actual) }} />}
                  <span className="absolute -inset-y-2 w-px bg-fg-grey-500" style={{ left: pct(expected) }} />
                </span>
                <span className="text-right tabular-nums">{step.start === undefined ? "—" : clock(step.actual)}</span>
                <span className="sr-only">{text("计划", "Planned")} {clock(step.duration)} {late && text("已超时", "Overrun")}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-fg-grey-700">
        <span>{text("虚线 · 计划", "Dashed · Plan")} {clock(planned)}</span>
        <span>{text("实线 · 实际", "Solid · Actual")}</span>
        <span className="text-fg-yellow-700">{text("超时", "Overrun")}</span>
        <span className="ml-auto font-medium text-fg-black">{text("预计完成", "ETA")} {clock(expected)}</span>
      </div>
      {active && <p role="status" className="mt-3 text-xs text-fg-grey-700 [overflow-wrap:anywhere]">{active.label} · {text("依赖", "Depends on")} {labels(dependencies)} · {text("后续", "Unblocks")} {labels(consumers)}</p>}
    </AgentCard>
  );
}

"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type PlannedRun = {
  id: string;
  label: string;
  /** Minutes from midnight, snapped to the nearest quarter hour. */
  start: number;
  /** Minutes, rounded up to whole quarter hours. */
  duration: number;
  /** Constant tokens per minute while active. */
  rate: number;
};
export type RateLimitPlannerProps = {
  title?: ReactNode;
  runs: PlannedRun[];
  limit: number;
  onChange: (runs: PlannedRun[]) => void;
  onAdd?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const slots = 96;
const positive = (n: number) => Number.isFinite(n) ? Math.max(0, n) : 0;
const clock = (slot: number) => String(Math.floor(slot / 4)).padStart(2, "0") + ":" + String(slot % 4 * 15).padStart(2, "0");
function normalize(run: PlannedRun) {
  const length = Math.max(1, Math.min(slots, Math.ceil(positive(run.duration) / 15)));
  const start = Math.min(slots - length, Math.round(positive(run.start) / 15));
  return { ...run, length, start, rate: positive(run.rate) };
}
type SlotRun = ReturnType<typeof normalize>;
function loadAt(runs: SlotRun[]) {
  const load = Array<number>(slots).fill(0);
  for (const run of runs) for (let i = run.start; i < run.start + run.length; i++) load[i] += run.rate;
  return load;
}

// Place the heaviest runs first. Break ties by overlap and then proximity to the original time.
function spread(runs: SlotRun[]) {
  const placed: SlotRun[] = [];
  for (const run of [...runs].sort((a, b) => b.rate - a.rate || b.length - a.length)) {
    const load = loadAt(placed);
    let peak = Infinity, sum = Infinity, best = run.start;
    for (let start = 0; start <= slots - run.length; start++) {
      const window = load.slice(start, start + run.length);
      const max = Math.max(...window);
      const overlap = window.reduce((a, b) => a + b, 0);
      if (max < peak || (max === peak && (overlap < sum || (overlap === sum && Math.abs(start - run.start) < Math.abs(best - run.start))))) {
        best = start;
        peak = max;
        sum = overlap;
      }
    }
    placed.push({ ...run, start: best });
  }
  return Math.max(...loadAt(placed)) < Math.max(...loadAt(runs)) ? placed : runs;
}

export function RateLimitPlanner({ title, runs, limit, onChange, onAdd, locale = "zh", motion = "auto", className }: RateLimitPlannerProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const drag = useRef<{ pointer: number; id: string; x: number; start: number; width: number } | null>(null);
  const [preview, setPreview] = useState<{ id: string; start: number }>();
  const [hover, setHover] = useState<number>();
  const scheduled = runs.map(normalize);
  const displayed = scheduled.map(run => run.id === preview?.id ? { ...run, start: Math.min(slots - run.length, preview.start) } : run);
  const load = loadAt(displayed);
  const peak = Math.max(...load);
  const cap = positive(limit);
  const max = Math.max(cap, peak, 1);
  const active = hover ?? load.indexOf(peak);
  const format = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const y = (n: number) => 100 - n / max * 96;
  function move(id: string, start: number) {
    onChange(runs.map(run => run.id === id ? { ...run, start: start * 15 } : run));
  }
  function position(clientX: number, run: SlotRun) {
    const origin = drag.current;
    if (!origin) return run.start;
    return Math.min(slots - run.length, Math.max(0, origin.start + Math.round((clientX - origin.x) / origin.width * slots)));
  }
  function cancel() { drag.current = null; setPreview(undefined); }
  return <AgentCard title={title ?? text("限流排程", "Rate limit")} className={cn("w-full", className)}
    subtitle={format.format(cap) + " tokens/min"}
    action={<button type="button" disabled={!!preview || runs.length < 2} className="cursor-pointer text-sm text-fg-blue disabled:opacity-50" onClick={() => {
      const next = new Map(spread(scheduled).map(run => [run.id, run.start]));
      onChange(runs.map(run => ({ ...run, start: next.get(run.id)! * 15 })));
    }}>{text("自动错峰", "Spread out")}</button>}>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
      <span role="status"><SoftBadge tone={peak > cap ? "red" : "green"}>{peak > cap ? text("超限", "Over limit") : text("限额内", "Within limit")} · {text("峰值 ", "Peak ")}{format.format(peak)}</SoftBadge></span>
      <span>{clock(active)} · {format.format(load[active])}</span>
    </div>
    <div className="@container mt-4 overflow-x-auto">
      <div className="grid grid-cols-1 @lg:grid-cols-[120px_minmax(0,1fr)] items-center gap-y-3 pb-2 text-xs tabular-nums">
        <span className="hidden text-fg-grey-700 @lg:block">Tokens/min</span>
        <div className="relative h-32 border-b border-fg-grey-200" onPointerLeave={() => setHover(undefined)}
          onPointerMove={e => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width) setHover(Math.max(0, Math.min(slots - 1, Math.floor((e.clientX - rect.left) / rect.width * slots))));
          }}>
          {load.map((value, i) => value > cap && <span key={i} aria-hidden className="absolute text-fg-red"
            style={{ left: i / slots * 100 + "%", width: 100 / slots + "%", top: y(value) + "%", height: y(cap) - y(value) + "%",
              backgroundImage: "repeating-linear-gradient(135deg,currentColor 0 1px,transparent 1px 4px)" }} />)}
          <svg aria-hidden className="absolute size-full" viewBox="0 0 96 100" preserveAspectRatio="none">
            <line x1={0} x2={slots} y1={y(cap)} y2={y(cap)} strokeDasharray="4 3" stroke="currentColor" className="text-fg-red" vectorEffect="non-scaling-stroke" />
            <path d={"M0 100 " + load.map((n, i) => "V" + y(n) + "H" + (i + 1)).join(" ")} fill="none" stroke="currentColor" strokeWidth={2} className="text-fg-violet-400" vectorEffect="non-scaling-stroke" />
          </svg>
          <span aria-hidden className="absolute inset-y-0 w-px bg-fg-grey-500" style={{ left: active / slots * 100 + "%" }} />
        </div>
        <span className="hidden @lg:block" /><div className="flex justify-between text-fg-grey-700">{[0, 4, 8, 12, 16, 20, 24].map(h => <span key={h} className={h % 8 ? "hidden @lg:inline" : undefined}>{clock(h * 4)}</span>)}</div>
        {displayed.map((run, i) => <div key={run.id} className="col-span-full grid grid-cols-subgrid items-center gap-y-1">
          <span className="flex gap-1 pr-2"><span className="flex-1 truncate" title={run.label}>{run.label}</span>
            <span className="@lg:hidden">{format.format(run.rate)} · </span>{clock(run.start)}
          </span>
          <div className="relative h-7 rounded bg-fg-grey-50">
            <div role="slider" title={run.label + " · " + run.rate + " tokens/min"} tabIndex={0} aria-label={run.label} aria-valuemin={0} aria-valuemax={(slots - run.length) * 15}
              aria-valuenow={run.start * 15} aria-valuetext={clock(run.start) + " · " + run.rate + " tokens/min"}
              className={cn("absolute inset-y-0 flex touch-none cursor-grab select-none items-center justify-center rounded active:cursor-grabbing",
                ["bg-fg-blue-100", "bg-fg-violet-100", "bg-fg-green-100", "bg-fg-yellow-100"][i % 4], !reduced && !preview && "transition-[left] duration-300")}
              style={{ left: run.start / slots * 100 + "%", width: run.length / slots * 100 + "%" }}
              onPointerDown={e => {
                const width = e.currentTarget.parentElement?.getBoundingClientRect().width;
                if (!width || drag.current || e.button !== 0) return;
                try {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                } catch (error) {
                  // A pointer can end before capture, leaving only events delivered to this bar.
                  if (!(error instanceof Error && error.name === "NotFoundError")) throw error;
                }
                drag.current = { pointer: e.pointerId, id: run.id, x: e.clientX, start: run.start, width };
                setPreview({ id: run.id, start: run.start });
              }}
              onPointerMove={e => {
                if (drag.current?.pointer === e.pointerId && drag.current.id === run.id) setPreview({ id: run.id, start: position(e.clientX, run) });
              }}
              onPointerUp={e => {
                if (drag.current?.pointer !== e.pointerId || drag.current.id !== run.id) return;
                const start = position(e.clientX, run);
                cancel();
                move(run.id, start);
              }}
              onPointerCancel={cancel} onLostPointerCapture={cancel}
              onKeyDown={e => {
                if (e.key === "Escape") { cancel(); return; }
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
                e.preventDefault();
                const next = e.key === "Home" ? 0 : e.key === "End" ? slots : run.start + (e.key === "ArrowLeft" ? -1 : 1);
                move(run.id, Math.min(slots - run.length, Math.max(0, next)));
              }}>
              <span className="hidden truncate @lg:inline">{format.format(run.rate)}</span>
            </div>
          </div>
        </div>)}
      </div>
    </div>
    {onAdd && <button type="button" className="mt-3 cursor-pointer text-sm text-fg-blue" onClick={onAdd}>+ {text("添加任务", "Add run")}</button>}
  </AgentCard>;
}

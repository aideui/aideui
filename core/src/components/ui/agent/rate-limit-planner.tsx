"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { CloseCircleLinear, PlusLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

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
  onRemove?: (id: string) => void;
  /** Optional percentage change to apply to the forecast only. */
  forecastPercent?: number;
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

export function RateLimitPlanner({ title, runs, limit, onChange, onAdd, onRemove, forecastPercent, locale = "zh", motion = "auto", className }: RateLimitPlannerProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const drag = useRef<{ pointer: number; id: string; x: number; start: number; width: number } | null>(null);
  const [preview, setPreview] = useState<{ id: string; start: number }>();
  const [hover, setHover] = useState<number>();
  const [pointed, setPointed] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const gradient = useId();
  const scheduled = runs.map(normalize);
  const displayed = scheduled.map(run => run.id === preview?.id ? { ...run, start: Math.min(slots - run.length, preview.start) } : run);
  const selected = displayed.find(run => run.id === (preview?.id ?? pointed ?? focused));
  const load = loadAt(displayed);
  const peak = Math.max(...load);
  const cap = positive(limit);
  const max = Math.max(cap, peak, 1);
  const active = hover ?? load.indexOf(peak);
  const format = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
  const y = (n: number) => 100 - n / max * 78;
  function move(id: string, start: number) {
    onChange(runs.map(run => run.id === id ? { ...run, start: start * 15 } : run));
  }
  function position(clientX: number, run: SlotRun) {
    const origin = drag.current;
    if (!origin) return run.start;
    return Math.min(slots - run.length, Math.max(0, origin.start + Math.round((clientX - origin.x) / origin.width * slots)));
  }
  function cancel() { drag.current = null; setPreview(undefined); }
  const total = load.reduce((sum, n) => sum + n * 15, 0);
  const forecast = forecastPercent != null && Number.isFinite(forecastPercent) ? peak * Math.max(0, 1 + forecastPercent / 100) : undefined;
  const percent = (n: number) => cap ? " (" + Math.round(n / cap * 100) + "%)" : "";
  const heading = title ?? text("限流排程", "Rate limit");
  const line = "M0 100 " + load.map((n, i) => "V" + y(n) + "H" + (i + 1)).join(" ") + "V100";
  const cursor = active / slots * 100 + "%";
  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[760px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <header className="flex flex-wrap items-start gap-2 px-4 pt-4">
      <div className="mr-auto min-w-0 [overflow-wrap:anywhere]">
        <h3 className={cn("text-[15px] leading-6 font-medium", labelTracking(heading))}>{heading}</h3>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{runs.length} {text("项任务", "runs")} · {format.format(total)} tokens · {format.format(cap)} / min</p>
      </div>
      <span role="status" className={cn("mt-[3px] rounded-md px-2 py-[3px] text-xs leading-4 font-medium tabular-nums", peak > cap ? "bg-fg-red/10 text-fg-red" : peak > cap * 0.8 ? "bg-fg-yellow-600/10 text-fg-yellow-800" : "bg-fg-grey-100")}>
        {peak > cap ? text("超限", "Over limit") : peak > cap * 0.8 ? text("接近限额", "Close to limit") : text("限额内", "Within limit")} · {text("峰值 ", "Peak ")}{format.format(peak)}{percent(peak)}
      </span>
      <button type="button" disabled={!!preview || runs.length < 2} className={cn("flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-fg-grey-200 px-2.5 text-[12.5px] font-medium hover:bg-fg-grey-50 disabled:opacity-50", labelTracking(text("自动错峰", "Spread out")))} onClick={() => {
        const next = new Map(spread(scheduled).map(run => [run.id, run.start]));
        onChange(runs.map(run => ({ ...run, start: next.get(run.id)! * 15 })));
      }}><svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="text-fg-grey-700">
        <path d="M2 12Q5 1 8 9T14 4M2 14H14" />
      </svg>{text("自动错峰", "Spread out")}</button>
    </header>
    <div className="grid grid-cols-1 items-center px-4 pt-[30px] pb-1 text-xs leading-5 tabular-nums @lg:pl-0 @lg:grid-cols-[196px_minmax(0,1fr)]">
      <div className="relative hidden h-[132px] @lg:block">
        <span className="absolute right-2 -translate-y-1/2 text-fg-red" style={{ top: y(cap) + "%" }}>{format.format(cap)}</span>
        {cap / max > 0.85 && <span className="absolute right-2 -translate-y-1/2 text-fg-grey-700" style={{ top: y(cap * 0.8) + "%" }}>{format.format(cap * 0.8)}</span>}
      </div>
      <div className="relative h-[132px] border-b border-fg-grey-200" onPointerLeave={() => setHover(undefined)}
        onPointerMove={e => {
          const rect = e.currentTarget.getBoundingClientRect();
          if (rect.width) setHover(Math.max(0, Math.min(slots - 1, Math.floor((e.clientX - rect.left) / rect.width * slots))));
        }}>
          {load.map((value, i) => value > cap && <span key={i} aria-hidden className="absolute text-fg-red"
            style={{ left: i / slots * 100 + "%", width: 100 / slots + "%", top: y(value) + "%", height: y(cap) - y(value) + "%",
              backgroundImage: "repeating-linear-gradient(135deg,currentColor 0 1px,transparent 1px 4px)" }} />)}
          <svg aria-hidden className="absolute size-full" viewBox="0 0 96 100" preserveAspectRatio="none">
            <line x1={0} x2={slots} y1={y(cap * 0.8)} y2={y(cap * 0.8)} strokeDasharray="2 3" stroke="currentColor" className="text-fg-grey-300" vectorEffect="non-scaling-stroke" />
            <line x1={0} x2={slots} y1={y(cap)} y2={y(cap)} strokeDasharray="4 3" stroke="currentColor" className="text-fg-red" vectorEffect="non-scaling-stroke" />
            <defs>
              <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
                <stop stopColor="currentColor" stopOpacity={0.12} />
                <stop offset="100%" stopColor="currentColor" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <path d={line} fill={`url(#${gradient})`} stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" className={selected ? "text-fg-grey-400" : "text-fg-black"} vectorEffect="non-scaling-stroke" />
            {selected && <path d={`M${selected.start} 100 V${y(selected.rate)} h${selected.length} V100`} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
          </svg>
          <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-fg-grey-400" style={{ left: cursor }} />
          <span className="pointer-events-none absolute rounded bg-fg-grey-100 px-1.5 font-medium whitespace-nowrap" style={{ left: `clamp(0px, calc(${cursor} - 56px), 100% - 124px)`, bottom: `calc(${100 - y(load[active])}% + 7px)` }}>
            {hover === undefined && text("峰值 ", "Peak ")}{format.format(load[active])} · {clock(active)}
          </span>
      </div>
      <div className="col-start-1 flex h-[26px] justify-between pt-1 text-fg-grey-700 @lg:col-start-2">{[0, 3, 6, 9, 12, 15, 18, 21].map(h => <span key={h} className={cn("flex-1", h % 6 !== 0 && "hidden @lg:block")}>{clock(h * 4)}</span>)}</div>
      {displayed.map((run, i) => <div key={run.id} onPointerEnter={() => setPointed(run.id)} onPointerLeave={() => setPointed(undefined)}
        onFocus={() => setFocused(run.id)} onBlur={() => setFocused(undefined)}
        className={cn("group col-span-full grid grid-cols-subgrid items-center py-1 @lg:py-0", run === selected && "bg-fg-grey-50")}>
        <div className="flex items-center gap-2 pr-2 @lg:pl-4">
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className={run === selected ? "text-fg-black" : "text-fg-grey-700"}>
            {[3, 7, 5, 9].map((_, j, heights) => {
              const h = heights[(i + j) % heights.length];
              return <rect key={j} x={j * 4} y={12 - h} width="2" height={h} rx="1" />;
            })}
          </svg>
          <span className={cn("min-w-0 flex-1 truncate text-[13px]", labelTracking(run.label), run === selected && "font-medium")} title={run.label}>{run.label}</span>
          <span className={cn("text-fg-grey-700", run.length >= 9 && "@lg:hidden")}>{format.format(run.rate)}</span><span className={run === selected ? "font-medium" : "text-fg-grey-700"}>{clock(run.start)}</span>
          {onRemove && <button type="button" className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-fg-grey-700 hover:text-fg-red focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" aria-label={text("删除任务：", "Remove run: ") + run.label} onClick={() => onRemove(run.id)}><CloseCircleLinear size={14} /></button>}
        </div>
        <div className="relative h-[34px]" style={{ backgroundImage: "linear-gradient(to right, var(--fg-grey-100) 1px, transparent 1px)", backgroundSize: "12.5% 100%" }}>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 hidden w-px bg-fg-grey-400 @lg:block" style={{ left: cursor }} />
            <div role="slider" title={run.label + " · " + run.rate + " tokens/min"} tabIndex={0} aria-label={run.label} aria-valuemin={0} aria-valuemax={(slots - run.length) * 15}
              aria-valuenow={run.start * 15} aria-valuetext={clock(run.start) + " · " + run.rate + " tokens/min"}
              className={cn("absolute inset-y-1 flex touch-none cursor-grab items-center justify-end rounded select-none active:cursor-grabbing",
                run === selected ? "text-fg-black" : "text-fg-grey-700", !reduced && !preview && "transition-[left] duration-300 motion-reduce:transition-none")}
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
              onPointerCancel={e => { if (drag.current?.pointer === e.pointerId) cancel(); }} onLostPointerCapture={e => { if (drag.current?.pointer === e.pointerId) cancel(); }}
              onKeyDown={e => {
                if (e.key === "Escape") { cancel(); return; }
                if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
                e.preventDefault();
                const next = e.key === "Home" ? 0 : e.key === "End" ? slots : run.start + (e.key === "ArrowLeft" ? -1 : 1);
                move(run.id, Math.min(slots - run.length, Math.max(0, next)));
              }}>
              <span aria-hidden className="absolute inset-x-0 inset-y-[5px] rounded border border-current/30 bg-current/10" />
              {run.length >= 9 && <span className="relative hidden truncate pr-1.5 text-[11px] font-medium @lg:block">{format.format(run.rate)}</span>}
            </div>
          </div>
        </div>)}
      {onAdd && <button type="button" className={cn("col-span-full flex h-[34px] w-fit cursor-pointer items-center gap-1.5 text-[12.5px] text-fg-grey-700 hover:text-fg-black @lg:pl-4", labelTracking(text("添加任务", "Add run")))} onClick={onAdd}><PlusLinear size={14} />{text("添加任务", "Add run")}</button>}
    </div>
    <footer className="mt-0.5 flex min-h-12 flex-wrap items-start gap-x-2 px-4 py-3 text-[12.5px] leading-[18px] text-fg-grey-700 tabular-nums">
      <span>{clock(load.indexOf(peak))} · {text("峰值 ", "Peak ")}{format.format(peak)} tokens/min</span>
      {forecast !== undefined && <span className={forecast > cap ? "text-fg-red" : undefined}>
        {text("用量变化 ", "Usage change ")}{forecastPercent! > 0 && "+"}{forecastPercent}% · {text("预计峰值 ", "Projected peak ")}{format.format(forecast)}{percent(forecast)}
      </span>}
    </footer>
  </section>;
}

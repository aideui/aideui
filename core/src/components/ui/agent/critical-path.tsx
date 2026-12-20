"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type CriticalSpan = { id: string; agent: string; label: string; duration: number; after?: string[] };
export type CriticalPathProps = {
  title: ReactNode;
  spans: CriticalSpan[];
  step?: number;
  locale?: AgentLocale;
  className?: string;
};

type Scheduled = { span: CriticalSpan; start: number; end: number; critical: boolean };

// Resolve dependencies independently of input order. Walk every tied longest branch.
function schedule(spans: CriticalSpan[], durations: Map<string, number>) {
  const byId = new Map(spans.map(s => [s.id, s]));
  if (byId.size !== spans.length) return null;
  const times = new Map<string, Scheduled>();
  const visiting = new Set<string>();
  function visit(id: string): number {
    const prior = times.get(id);
    if (prior) return prior.end;
    const span = byId.get(id);
    if (!span || visiting.has(id)) return NaN;
    visiting.add(id);
    const start = Math.max(0, ...(span.after ?? []).map(visit));
    visiting.delete(id);
    const end = start + (durations.get(id) ?? span.duration);
    times.set(id, { span, start, end, critical: false });
    return end;
  }
  const total = Math.max(0, ...spans.map(s => visit(s.id)));
  if (!Number.isFinite(total) || spans.some(s => s.duration <= 0)) return null;
  function mark(row: Scheduled) {
    if (row.critical) return;
    row.critical = true;
    for (const id of row.span.after ?? []) {
      const prev = times.get(id)!;
      if (prev.end === row.start) mark(prev);
    }
  }
  const rows = spans.map(s => times.get(s.id)!);
  rows.filter(r => r.end === total).forEach(mark);
  return { total, rows, times };
}

export function CriticalPath({ title, spans, step = 1000, locale = "zh", className }: CriticalPathProps) {
  const [changes, setChanges] = useState(new Map<string, number>());
  const drag = useRef<{ id: string; pointer: number; x: number; scale: number; duration: number; before: Map<string, number> } | null>(null);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const baseline = schedule(spans, new Map());
  const plan = schedule(spans, changes);
  if (!baseline || !plan) return <AgentCard title={title} className={className}><p role="alert">{text("检查时长、重复标识、缺失依赖或循环依赖。", "Check durations, duplicate IDs, missing dependencies or cycles.")}</p></AgentCard>;
  const tick = Number.isFinite(step) && step > 0 ? step : 1000;
  const scale = Math.max(tick, baseline.total * 1.1, plan.total * 1.05);
  const delta = plan.total - baseline.total;
  const fmt = (n: number) => formatDuration(n, locale);
  const adjust = (span: CriticalSpan, duration: number) => {
    const next = Math.max(Math.min(span.duration, tick), Math.min(span.duration * 2, duration));
    setChanges(prev => {
      const copy = new Map(prev);
      if (next === span.duration) copy.delete(span.id);
      else copy.set(span.id, next);
      return copy;
    });
  };
  const cancel = () => {
    if (drag.current) setChanges(drag.current.before);
    drag.current = null;
  };
  return <AgentCard title={title} className={cn("w-full", className)}>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
      <output className="tabular-nums">{text("关键路径", "Critical path")} · {plan.rows.filter(r => r.critical).length} · {fmt(plan.total)}
        {delta !== 0 && (delta < 0 ? text(" · 提前 ", " · Faster by ") : text(" · 延后 ", " · Slower by ")) + fmt(Math.abs(delta))}</output>
      <button type="button" className="cursor-pointer text-fg-blue disabled:text-fg-grey-500" disabled={!changes.size} onClick={() => setChanges(new Map())}>{text("重置", "Reset")}</button>
    </div>
    <div className="overflow-x-auto text-xs">
      <div className="relative mr-6 ml-24 min-w-[28rem] pt-7">
        {[0,25,50,75,100].map(n => <span key={n} className="absolute inset-y-0 border-l border-fg-grey-100" style={{ left: n + "%" }}>
          <span className="absolute -translate-x-1/2 text-fg-grey-600">{Number((scale * n / 100000).toFixed(1))}s</span>
        </span>)}
        <svg aria-hidden className="pointer-events-none absolute top-7 w-full" height={plan.rows.length * 44} viewBox={`0 0 100 ${Math.max(1, plan.rows.length * 44)}`} preserveAspectRatio="none">
          {plan.rows.map((r, i) => r.span.after?.map(id => {
            const prev = plan.times.get(id)!;
            const x = prev.end / scale * 100;
            const y = plan.rows.indexOf(prev) * 44 + 22;
            const critical = r.critical && prev.critical && r.start === prev.end;
            return <path key={id} d={`M${x} ${y} V${i * 44 + 22} H${r.start / scale * 100}`} vectorEffect="non-scaling-stroke"
              stroke="currentColor" fill="none" strokeDasharray={critical ? undefined : "3 3"} className={critical ? "text-fg-grey-600" : "text-fg-grey-300"} />;
          }))}
        </svg>
        <span className="absolute inset-y-0 border-l border-fg-grey-600" style={{ left: plan.total / scale * 100 + "%" }} />
        {plan.rows.map(({ span, start, end, critical }) => {
          const duration = end - start;
          const description = span.label + " · " + fmt(duration) + (critical ? text(" · 关键", " · Critical") : "");
          return <div key={span.id} className="relative flex h-11 items-center border-t border-fg-grey-100">
            <span className="absolute -left-24 w-20 truncate" title={span.agent}>{span.agent}</span>
            <div title={description} className={cn("absolute flex h-6 items-center rounded-md", critical ? "bg-fg-blue-100 text-fg-blue-800" : "bg-fg-grey-100 text-fg-grey-600")}
              style={{ left: start / scale * 100 + "%", width: duration / scale * 100 + "%" }}>
              <span className="truncate px-1">{span.label}</span>
              <span role="slider" aria-label={span.label} aria-valuetext={description} aria-valuenow={duration}
                aria-valuemin={Math.min(span.duration, tick)} aria-valuemax={span.duration * 2} tabIndex={0}
                className="absolute -right-2 grid h-8 w-4 cursor-ew-resize touch-none place-items-center rounded-md"
                onKeyDown={e => {
                  if (e.key === "Escape") { cancel(); return; }
                  const next = ({ ArrowLeft: duration - tick, ArrowDown: duration - tick, ArrowRight: duration + tick, ArrowUp: duration + tick, Home: 0, End: span.duration * 2 } as Record<string, number>)[e.key];
                  if (typeof next === "number") { e.preventDefault(); adjust(span, next); }
                }}
                onPointerDown={e => {
                  if (!e.isPrimary || e.button !== 0) return;
                  const width = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width;
                  if (!width) return;
                  if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.focus({ preventScroll: true });
                  drag.current = { id: span.id, pointer: e.pointerId, x: e.clientX, scale: scale / width, duration, before: changes };
                }}
                onPointerMove={e => {
                  const d = drag.current;
                  if (d?.id === span.id && d.pointer === e.pointerId) adjust(span, d.duration + Math.round((e.clientX - d.x) * d.scale / tick) * tick);
                }}
                onPointerUp={e => { if (drag.current?.pointer === e.pointerId) drag.current = null; }} onPointerCancel={cancel} onLostPointerCapture={cancel}>
                <span className="size-2 rounded-full border border-current bg-background" />
              </span>
            </div>
          </div>;
        })}
      </div>
    </div>
    <p className="mt-2 text-xs text-fg-grey-600">{text("拖动色条末端或使用方向键，预览总耗时变化。", "Drag a handle or use arrow keys to preview the total time.")}</p>
  </AgentCard>;
}

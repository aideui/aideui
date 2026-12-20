"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

type Position = { id: string; label: string; column: number; row: number };
export type PetriPlace = Position & { tokens: number };
export type PetriStep = Position & { agent: string; inputs: string[]; outputs: string[]; human?: boolean; fired?: number };
export type PetriNetProps = {
  title: ReactNode;
  places: PetriPlace[];
  steps: PetriStep[];
  paused: boolean;
  intervalMs?: number;
  onPauseChange: (value: boolean) => void;
  onReset: () => void;
  onFire: (step: PetriStep, next: PetriPlace[]) => void;
  locale?: AgentLocale;
  className?: string;
};

// Repeated arcs consume multiple tokens from the same place.
function transition(places: PetriPlace[], step: PetriStep) {
  const marking = new Map(places.map(p => [p.id, p.tokens]));
  for (const id of step.inputs) {
    const n = marking.get(id);
    if (!n || n < 1) return;
    marking.set(id, n - 1);
  }
  for (const id of step.outputs) {
    const n = marking.get(id);
    if (n === undefined) return;
    marking.set(id, n + 1);
  }
  return places.map(p => ({ ...p, tokens: marking.get(p.id)! }));
}

export function PetriNet({ title, places, steps, paused, intervalMs, onPauseChange, onReset, onFire, locale = "zh", className }: PetriNetProps) {
  const [focus, select] = useState<string>();
  const marker = useId();
  useEffect(() => {
    if (paused || !intervalMs || intervalMs <= 0) return;
    const step = steps.find(s => !s.human && transition(places, s));
    if (!step) return;
    const timer = setTimeout(() => {
      const marking = transition(places, step);
      if (marking) onFire(step, marking);
    }, intervalMs);
    return () => clearTimeout(timer);
  }, [intervalMs, paused, places, steps, onFire]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const active = steps.find(s => s.id === focus);
  const next = active && transition(places, active);
  const byId = new Map(places.map(p => [p.id, p]));
  const all = [...places, ...steps];
  const x = (item: Position) => 62 + 114 * item.column;
  const y = (item: Position) => 48 + 104 * item.row;
  const labels = (ids: string[]) => ids.map(id => byId.get(id)?.label ?? id).join(" + ") || "—";
  return <AgentCard title={title} className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") select(undefined); }}>
    <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
      <output className="mr-auto">{places.reduce((n,p) => n+p.tokens,0)} tokens · {steps.filter(s => s.fired).length}/{steps.length} {text("已触发", "fired")}</output>
      <button type="button" className="cursor-pointer text-fg-blue" onClick={() => onPauseChange(!paused)}>{paused ? text("继续", "Resume") : text("暂停", "Pause")}</button>
      <button type="button" className="cursor-pointer text-fg-blue" onClick={() => { select(undefined); onReset(); }}>{text("重置", "Reset")}</button>
    </div>
    <div className="overflow-x-auto">
      <div className="relative mx-auto text-xs" style={{ width: Math.max(0,...all.map(x)) + 62, height: Math.max(0,...all.map(y)) + 52 }}>
        <svg aria-hidden className="absolute size-full">
          <defs><marker id={marker} refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor" /></marker></defs>
          {steps.map(s => [...s.inputs, ...s.outputs].map((id,i) => {
            const p = byId.get(id);
            if (!p) return null;
            const input = i < s.inputs.length;
            const direction = x(p) < x(s) ? -1 : 1;
            const a = x(p) - direction * 13, b = x(s) + direction * 57, mid = (a+b)/2;
            const d = input ? `M${a} ${y(p)} C${mid} ${y(p)} ${mid} ${y(s)} ${b} ${y(s)}` : `M${b} ${y(s)} C${mid} ${y(s)} ${mid} ${y(p)} ${a} ${y(p)}`;
            return <path key={s.id+i} d={d} fill="none" stroke="currentColor" markerEnd={"url(#"+marker+")"}
              className={p.tokens && input ? "text-fg-blue" : "text-fg-grey-300"} />;
          }))}
        </svg>
        {places.map(p => <div key={p.id} className="absolute grid size-6 place-items-center rounded-full border border-fg-grey-300 bg-background"
          style={{ top: y(p)-12, left: x(p)-12 }} aria-label={p.label + " · " + p.tokens}>
          {p.tokens > 0 && <span className="rounded-full bg-fg-blue px-1 text-white">{p.tokens}</span>}
          <span className="absolute top-7 whitespace-nowrap text-fg-grey-700">{p.label}</span>
        </div>)}
        {steps.map(s => {
          const ready = !!transition(places,s);
          return <button key={s.id} type="button" aria-label={s.label} aria-expanded={active === s}
            onClick={() => select(active === s ? undefined : s.id)} style={{ left: x(s)-56, top: y(s)-38 }}
            className={cn("absolute flex h-[76px] w-28 cursor-pointer flex-col justify-center gap-1 rounded-xl border border-fg-grey-200 bg-background px-2 text-left aria-expanded:ring-2 aria-expanded:ring-fg-blue",
              ready && (s.human ? "border-fg-yellow-400" : "border-fg-blue"))}>
            <span className="max-w-full truncate text-fg-grey-600">{s.agent}</span>
            <strong className="max-w-full truncate">{s.label}</strong>
            <span className={ready ? "text-fg-blue" : "text-fg-grey-600"}>{ready ? s.human ? text("待审批","Approval") : text("就绪","Ready") : s.fired ? text("已完成","Done") : text("等待输入","Waiting")}</span>
          </button>;
        })}
      </div>
    </div>
    {active && <div className="mt-3 space-y-2 rounded-xl bg-fg-grey-50 p-3 text-xs">
      <strong>{active.label}</strong>
      <p>{text("需要 · ", "Requires · ")}{labels(active.inputs)}</p>
      <p>{text("产出 · ", "Produces · ")}{labels(active.outputs)}</p>
      <button type="button" disabled={!next} className="cursor-pointer rounded-md bg-fg-blue px-3 py-1.5 text-white disabled:opacity-40"
        onClick={() => { if (next) onFire(active, next); }}>{active.human ? text("批准", "Approve") : text("触发", "Fire")}</button>
    </div>}
  </AgentCard>;
}

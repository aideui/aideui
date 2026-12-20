"use client";

import { useId, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type AgentStateNode = {
  id: string;
  label: string;
  column: number;
  row: number;
  visits: number;
  duration: number;
  tool?: string;
  waiting?: boolean;
  detail?: string;
};
export type AgentTransition = { id: string; from: string; to: string; count: number; detail?: string };
export type AgentStateMachineProps = {
  title: ReactNode;
  states: AgentStateNode[];
  transitions: AgentTransition[];
  current: string;
  onDecision?: (state: AgentStateNode, approved: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};

function route(a: AgentStateNode, b: AgentStateNode) {
  const x = a.column * 182 + 80, y = a.row * 122 + 84;
  const dx = (b.column - a.column) * 182, dy = (b.row - a.row) * 122;
  const sx = Math.sign(dx), sy = Math.sign(dy);
  if (a === b) return { d: `M${x-22} ${y-31} v-33 h44 v33`, x, y: y - 64 };
  if (!dy && Math.abs(dx) === 182) return { d: `M${x+sx*63} ${y} H${x+dx-sx*63}`, x: x + dx/2, y };
  if (!dx) return { d: `M${x} ${y+sy*31} V${y+dy-sy*31}`, x, y: y + dy/2 };
  if (!dy) return { d: `M${x} ${y-31} v-33 h${dx} v33`, x: x + dx/2, y: y - 64 };
  return { d: `M${x+sx*63} ${y} H${x+dx} V${y+dy-sy*31}`, x: x + dx, y: y + dy/2 };
}

export function AgentStateMachine({ title, states, transitions, current, onDecision, locale = "zh", className }: AgentStateMachineProps) {
  const marker = useId();
  const [selection, select] = useState<{ kind: "state" | "edge"; id: string }>();
  const byId = new Map(states.map(s => [s.id, s]));
  const node = selection?.kind === "state" ? byId.get(selection.id) : undefined;
  const edge = selection?.kind === "edge" ? transitions.find(t => t.id === selection.id) : undefined;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const label = (t: AgentTransition) => byId.get(t.from)?.label + " → " + byId.get(t.to)?.label + " · " + t.count + "×";
  const stats = (s: AgentStateNode) => s.visits ? formatDuration(s.duration, locale) + " · " + s.visits + "×" : text("未到达", "Not reached");
  return <AgentCard title={title} subtitle={text("当前状态 · ", "Current · ") + (byId.get(current)?.label ?? "—")}
    className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") select(undefined); }}>
    <div className="overflow-x-auto">
      <div className="relative mx-auto text-xs" style={{ width: 160 + 182 * Math.max(0, ...states.map(s => s.column)), height: 136 + 122 * Math.max(0, ...states.map(s => s.row)) }}>
        <svg aria-hidden className="absolute size-full">
          <defs><marker id={marker} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="currentColor" d="M0 0 L6 3 L0 6Z" /></marker></defs>
          {transitions.map(t => {
            const a = byId.get(t.from), b = byId.get(t.to);
            return a && b && <path key={t.id} d={route(a,b).d} fill="none" stroke="currentColor" strokeWidth="1.5"
              markerEnd={"url(#" + marker + ")"} className={cn(t.count ? "text-fg-grey-500" : "text-fg-grey-300", edge === t && "text-fg-blue")} />;
          })}
        </svg>
        {states.map(s => <button type="button" key={s.id} style={{ left: s.column * 182 + 18, top: s.row * 122 + 54 }}
          aria-current={current === s.id ? "step" : undefined} aria-pressed={node === s} onClick={() => select({ kind: "state", id: s.id })}
          className={cn("absolute flex h-[60px] w-[124px] cursor-pointer flex-col justify-center gap-1 rounded-xl border border-fg-grey-200 bg-background px-2 text-left aria-pressed:border-fg-blue",
            s.waiting && "bg-fg-yellow-50", current === s.id && "border-fg-blue ring-4 ring-fg-blue-100")}>
          <strong className="max-w-full truncate">{s.label}</strong><span className="text-fg-grey-600">{stats(s)}</span>
        </button>)}
        {transitions.map(t => {
          const a = byId.get(t.from), b = byId.get(t.to);
          if (!a || !b) return null;
          const { x, y } = route(a,b);
          return <button type="button" key={t.id} aria-label={label(t)} style={{ left: x, top: y }} aria-pressed={edge === t}
            className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-md bg-fg-grey-50 px-1.5 py-1 tabular-nums aria-pressed:text-fg-blue"
            onClick={() => select({ kind: "edge", id: t.id })}>{t.count}×</button>;
        })}
      </div>
    </div>
    {(node || edge) && <div className="mt-2 space-y-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <button type="button" className="float-end cursor-pointer" aria-label={text("关闭", "Close")} onClick={() => select(undefined)}>×</button>
      <strong>{edge ? label(edge) : node?.label}</strong>
      {node && <p>{[node.tool, stats(node)].filter(Boolean).join(" · ")}</p>}
      <p>{node?.detail ?? edge?.detail}</p>
      {node?.waiting && node.id === current && onDecision && <div className="flex gap-4">
        <button type="button" className="cursor-pointer text-fg-blue" onClick={() => { onDecision(node, true); select(undefined); }}>{text("批准", "Approve")}</button>
        <button type="button" className="cursor-pointer text-fg-red" onClick={() => { onDecision(node, false); select(undefined); }}>{text("拒绝", "Reject")}</button>
      </div>}
    </div>}
  </AgentCard>;
}

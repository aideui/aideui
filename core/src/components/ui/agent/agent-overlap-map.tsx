"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type OverlapAgent = { id: string; name: string; model: string; side: "left" | "right" };
export type AgentConflict = {
  id: string;
  label: string;
  agents: string[];
  severity: "decision" | "warning" | "info";
  detail: string;
};
export type AgentOverlapMapProps = {
  title: ReactNode;
  agents: OverlapAgent[];
  conflicts: AgentConflict[];
  locale?: AgentLocale;
  className?: string;
};

const priority = { decision: 0, warning: 1, info: 2 };
const tones = {
  decision: "bg-fg-red-50 text-fg-red-700",
  warning: "bg-fg-yellow-50 text-fg-yellow-700",
  info: "bg-fg-grey-100 text-fg-grey-700",
};
const center = (index: number, count: number) => (index + .5) * 100 / count;

export function AgentOverlapMap({ title, agents, conflicts, locale = "zh", className }: AgentOverlapMapProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [hover, setHover] = useState<string>();
  const [focus, setFocus] = useState<string>();
  const [chosen, choose] = useState<string>();
  const active = hover ?? focus ?? chosen;
  const selected = conflicts.find(c => c.id === chosen);
  const ranked = [...conflicts].sort((a, b) => priority[a.severity] - priority[b.severity]);
  const idle = agents.filter(a => !conflicts.some(c => c.agents.includes(a.id)));
  const sides = (["left", "right"] as const).map(side => agents.filter(a => a.side === side && !idle.includes(a)));
  const height = Math.max(1, ranked.length, ...sides.map(side => side.length)) * 46;
  const levels = { decision: text("待决策", "Decision"), warning: text("提醒", "Warning"), info: text("提示", "Info") };
  return <AgentCard title={title} className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") choose(undefined); }}>
    <div className="flex flex-wrap gap-2 text-xs">{Object.entries(levels).map(([key, label]) =>
      <span key={key} className={cn("rounded-full px-2 py-1", tones[key as keyof typeof tones])}>{label}</span>)}</div>
    <div className="relative my-2 text-xs" style={{ height }}>
      <svg aria-hidden className="absolute size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {ranked.map((c, i) => sides.map((side, k) => side.map((a, j) => {
          if (!c.agents.includes(a.id)) return null;
          const y = center(i, ranked.length);
          const end = center(j, side.length);
          const mid = k ? 67 : 33;
          return <path key={c.id + ":" + a.id} d={`M50 ${y} C${mid} ${y} ${mid} ${end} ${k ? 74 : 26} ${end}`}
            fill="none" vectorEffect="non-scaling-stroke" stroke="currentColor" strokeWidth={active === c.id ? 2 : 1}
            opacity={active ? active === c.id ? 1 : .12 : .5} strokeDasharray={c.severity === "info" ? "3 3" : undefined}
            className={cn("transition-opacity", tones[c.severity])} />;
        })))}
      </svg>
      {sides.map((side, k) => side.map((a, j) => <div key={a.id} style={{ top: center(j, side.length) + "%" }}
        title={a.name + " · " + a.model}
        className={cn("absolute flex w-[27%] -translate-y-1/2 flex-wrap items-center gap-x-2 rounded-md border border-fg-grey-200 bg-fg-grey-50 px-1.5 py-1", k ? "right-0" : "left-0")}>
        <strong className="truncate">{a.name}</strong><span className="truncate text-fg-grey-600">{a.model}</span>
      </div>))}
      {ranked.map((c, i) => <button key={c.id} type="button" style={{ top: center(i, ranked.length) + "%" }}
        onMouseEnter={() => setHover(c.id)} onMouseLeave={() => setHover(undefined)}
        onFocus={() => setFocus(c.id)} onBlur={() => setFocus(undefined)}
        onClick={() => choose(c.id)} aria-expanded={chosen === c.id}
        className={cn("absolute left-1/2 max-w-[34%] -translate-x-1/2 -translate-y-1/2 cursor-pointer truncate rounded-full px-2 py-1", tones[c.severity])}>{c.label}</button>)}
    </div>
    {selected && <div className="space-y-1 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <button type="button" className="float-end cursor-pointer" aria-label={text("关闭", "Close")} onClick={() => choose(undefined)}>×</button>
      <strong>{selected.label} · {levels[selected.severity]}</strong>
      <p>{agents.filter(a => selected.agents.includes(a.id)).map(a => a.name + " / " + a.model).join(" · ")}</p>
      <p>{selected.detail}</p>
    </div>}
    {!!idle.length && <p className="text-xs text-fg-grey-600">{text("无冲突", "In sync")} · {idle.map(a => a.name).join("、")}</p>}
  </AgentCard>;
}

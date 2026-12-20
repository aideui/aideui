"use client";

import { useState } from "react";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentBranch = {
  id: string;
  name: string;
  task: string;
  /** Start and finish in seconds relative to the beginning of the run. */
  start: number;
  end: number;
  tokens: number;
};
export type AgentBranchesProps = {
  title: string;
  lead: string;
  leadTokens: number;
  contextLimit: number;
  duration: number;
  elapsed: number;
  /** Each group forks together and rejoins when its last agent finishes. */
  groups: AgentBranch[][];
  locale?: AgentLocale;
  className?: string;
};

const colors = ["text-fg-violet", "text-fg-cyan-500", "text-fg-yellow-700", "text-fg-green-500"];
const time = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

export function AgentBranches({ title, lead, leadTokens, contextLimit, duration, elapsed, groups, locale = "zh", className }: AgentBranchesProps) {
  const [selected, select] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!(duration > 0 && contextLimit > 0)) return null;
  const now = Math.max(0, Math.min(duration, elapsed));
  const runs = groups.filter(group => group.length).map(group => ({
    group, fork: Math.min(...group.map(b => b.start)), join: Math.max(...group.map(b => b.end)),
  }));
  const agents = runs.flatMap(({ group }) => group);
  const live = agents.filter(b => b.start <= now && b.end > now);
  const active = agents.find(b => b.id === selected);
  const status = (b: AgentBranch) => now < b.start ? t("未开始", "Queued") : now < b.end ? t("执行中", "Running") : t("已完成", "Done");
  const x = (seconds: number) => Math.max(0, Math.min(100, seconds / duration * 100));
  const depth = Math.max(1, ...runs.map(r => r.group.length));
  const height = 54 + depth * 62;
  const usage = [{ id: "lead", name: lead, tokens: leadTokens }, ...agents.map(b => ({
    ...b, tokens: Math.round(b.tokens * Math.min(1, Math.max(0, (now - b.start) / Math.max(b.end - b.start, 1)))),
  }))];
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-sm text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-2">
      <strong>{title}</strong>
      <span className="text-xs text-fg-grey-800">{live.length ? t(`等待 ${live.length} 个助手汇合`, `Waiting for ${live.length} agents`) : now === duration ? t("已完成", "Complete") : t("主线执行中", "Lead running")}</span>
      <span className="ml-auto tabular-nums">{time(now)} / {time(duration)}</span>
    </header>
    <div className="overflow-x-auto rounded-xl border border-fg-grey-200">
      <div className="min-w-[43rem] px-4 py-3">
        <div className="flex justify-between text-xs tabular-nums text-fg-grey-800">
          {[0, 1, 2, 3, 4].map(i => <span key={i}>{time(duration * i / 4)}</span>)}
        </div>
        <div className="relative mt-2" style={{ height }}>
          <svg className="absolute inset-0 size-full" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" aria-hidden>
            <path d="M0 26H1000" fill="none" stroke="currentColor" className="text-fg-grey-300" />
            <path d={`M0 26H${x(now) * 10}`} stroke="currentColor" strokeWidth="2" className="text-fg-blue" />
            {runs.map(({ group, fork, join }) => <g key={group[0].id} opacity={fork > now ? .4 : 1}>
              <path d={`M${x(fork)*10} 26H${x(join)*10}`} stroke="currentColor" strokeWidth="3" strokeDasharray="4 4" className="text-background" />
              {group.map((b, i) => {
                const a = x(fork) * 10, z = x(join) * 10, y = 88 + i * 62;
                const bend = Math.min(54, (z - a) / 4);
                const offset = bend * (group.length - i) / (group.length + 1);
                return <path key={b.id} className={colors[agents.indexOf(b) % colors.length]}
                  d={`M${a} 26 Q${a+offset} 26 ${a+offset} 42 V${y-16} Q${a+offset} ${y} ${a+bend} ${y} H${z-bend} Q${z-offset} ${y} ${z-offset} ${y-16} V42 Q${z-offset} 26 ${z} 26`}
                  stroke="currentColor" fill="none" strokeWidth="1.6" strokeDasharray={now < b.end ? "5 3" : undefined} />;
              })}
            </g>)}
          </svg>
          <span className="absolute top-3 rounded-lg bg-fg-blue-50 px-2 py-1 text-xs font-medium">{lead}</span>
          {runs.map(({ group, fork, join }) => group.map((b, i) => (
            <button key={b.id} type="button" title={b.name + " · " + b.task} aria-pressed={active === b}
              onClick={() => select(active === b ? undefined : b.id)}
              style={{ left: x(fork) + "%", width: (x(join) - x(fork)) + "%", top: 65 + i * 62 }}
              className={cn("absolute px-5 text-left text-xs", b.start > now && "opacity-60")}>
              <span className={cn("block rounded-lg border border-fg-grey-200 bg-background px-2 py-1", live.includes(b) && "border-fg-blue", active === b && "ring-1 ring-fg-black")}>
                <span className="flex items-center gap-1.5 font-medium">
                  <span className={cn("size-2 shrink-0 rounded-full bg-current", colors[agents.indexOf(b) % colors.length])} />
                  <span className="truncate">{b.name}</span>
                </span>
                <span className="block truncate text-fg-grey-800">{b.task}</span>
              </span>
            </button>
          )))}
          <div className="pointer-events-none absolute inset-y-0 border-l border-dashed border-fg-grey-500" style={{ left: x(now) + "%" }} />
        </div>
      </div>
    </div>
    {active && <p className="text-xs">{active.name} · {active.task} · {time(active.start)}–{time(active.end)} · {status(active)}</p>}
    <div className="flex flex-wrap justify-between gap-1 text-xs text-fg-grey-800">
      <span>{t("上下文用量估算", "Estimated context usage")}</span><span>{t("每个助手", "Per agent")} {contextLimit} tokens</span>
    </div>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-x-6 gap-y-2">
      {usage.map((row, i) => <div key={row.id} className="flex items-center gap-2 text-xs">
        <span className="w-20 truncate">{row.name}</span>
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg-grey-100">
          <span style={{ width: Math.min(100, row.tokens / contextLimit * 100) + "%" }} className={cn("block h-full rounded-full bg-current", i ? colors[(i - 1) % colors.length] : "text-fg-blue")} />
        </span>
        <span className="w-12 text-right tabular-nums">{row.tokens}</span>
      </div>)}
    </div>
  </section>;
}

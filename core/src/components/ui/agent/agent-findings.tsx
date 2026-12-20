"use client";

import { useState } from "react";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentCheck = { id: string; name: string; task: string; completed: number; total: number };
export type AgentFinding = {
  id: string;
  agentId: string;
  severity: "critical" | "warning" | "info";
  title: string;
  source: string;
  time: string;
};
export type AgentFindingsProps = {
  agents: AgentCheck[];
  /** Newest first. Counts include findings outside the visible feed. */
  findings: AgentFinding[];
  limit?: number;
  locale?: AgentLocale;
  className?: string;
};

export function AgentFindings({ agents, findings, limit = 4, locale = "zh", className }: AgentFindingsProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [filter, setFilter] = useState<string>();
  const [opened, open] = useState<AgentFinding>();
  const agent = agents.find(a => a.id === filter);
  const feed = agent ? findings.filter(item => item.agentId === agent.id) : findings;
  const checks = agents.map(agent => {
    const total = Math.max(0, agent.total);
    return { ...agent, total, completed: Math.max(0, Math.min(total, agent.completed)) };
  });
  const labels = { critical: t("严重", "Critical"), warning: t("警告", "Warning"), info: t("提示", "Info") };
  const tones = { critical: "text-fg-red-500", warning: "text-fg-yellow-800", info: "text-fg-blue-800" };
  function counts(items: AgentFinding[]) {
    return <span className="flex shrink-0 gap-2 text-xs">
      {(["critical", "warning"] as const).map(level => {
        const count = items.filter(item => item.severity === level).length;
        return <span key={level} className={count ? tones[level] : "text-fg-grey-600"}>{labels[level]} {count}</span>;
      })}
    </span>;
  }
  return <section className={cn("forge-surface-card w-full min-w-0 rounded-2xl border border-fg-grey-200 bg-background text-sm text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-fg-grey-200 p-4">
      <h3 className="font-medium">{t("联合检查", "Verification")} <span className="text-xs text-fg-grey-700">{checks.reduce((n, a) => n + a.completed, 0)} / {checks.reduce((n, a) => n + a.total, 0)}</span></h3>
      {counts(findings)}
    </header>
    <ul className="space-y-4 p-4">
      {checks.map(a => <li key={a.id} className="flex flex-wrap items-center gap-2">
        <button type="button" aria-pressed={a.id === agent?.id} className="min-w-0 flex-[2_1_10rem] rounded-lg text-left hover:underline aria-pressed:text-fg-blue" onClick={() => setFilter(agent?.id === a.id ? undefined : a.id)}>
          <strong className="font-medium">{a.name}</strong><span className="block text-xs text-fg-grey-700">{a.task}</span></button>
        <div role="progressbar" aria-label={a.name} aria-valuenow={a.completed} aria-valuemin={0} aria-valuemax={a.total}
          className="h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-fg-grey-100">
          <div className="h-full rounded-full bg-fg-blue-400 motion-safe:transition-all" style={{ width: (a.total ? 100 * a.completed / a.total : 0) + "%" }} />
        </div>
        <span className="text-xs tabular-nums">{a.completed}/{a.total}</span>
        {counts(findings.filter(item => item.agentId === a.id))}
      </li>)}
    </ul>
    <div className="border-t border-fg-grey-200 p-4">
      <h4 className="mb-2 text-xs text-fg-grey-700">{t("最新发现", "Latest findings")}{agent && <button type="button" className="ml-2 underline" onClick={() => setFilter(undefined)}>{agent.name} ×</button>}</h4>
      <ul aria-live="polite" className="space-y-3">
        {!feed.length && <li>{t("暂无发现", "No findings yet")}</li>}
        {feed.slice(0, Math.max(1, limit)).map(item => <li key={item.id} className="flex flex-wrap items-baseline gap-2 text-xs motion-safe:animate-[forge-fade-up_250ms_ease-out]">
          <span className={tones[item.severity]}>{labels[item.severity]}</span>
          <button type="button" aria-haspopup="dialog" className="text-left text-sm hover:underline" onClick={() => open(item)}>{item.title}</button>
          <span className="text-fg-grey-700">{agents.find(a => a.id === item.agentId)?.name ?? item.agentId} · {item.source}</span>
          <span className="ml-auto text-fg-grey-700">{item.time}</span>
        </li>)}
      </ul>
    </div>
    <Modal open={!!opened} locale={locale} title={opened?.title ?? ""} onOpenChange={value => { if (!value) open(undefined); }}>
      {opened && <div className="space-y-2 text-sm"><p className={tones[opened.severity]}>{labels[opened.severity]} · {opened.time}</p>
        <p>{agents.find(a => a.id === opened.agentId)?.name} · {agents.find(a => a.id === opened.agentId)?.task}</p>
        <p>{t("依据", "Source")} · {opened.source}</p></div>}
    </Modal>
  </section>;
}

"use client";

import { useState } from "react";
import { Modal } from "../modal";
import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { SoftBadge } from "../../../internal/agent-kit";
import { AgentLinks } from "./agent-links";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type FleetAgent = {
  /** Unique across the fleet. Metrics exclude descendants. */
  id: string;
  name: string;
  model: string;
  task: string;
  status: "running" | "needs-you" | "done" | "failed";
  cost: number;
  duration: number;
  taskCount?: number;
  children?: FleetAgent[];
};

export type AgentFleetProps = {
  agents: FleetAgent[];
  onTaskAction?: (id: string, action: "approve" | "reject" | "retry" | "dismiss") => void;
  onAnswer?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

function descendants(agent: FleetAgent): FleetAgent[] {
  return [agent, ...(agent.children ?? []).flatMap(descendants)];
}

export function AgentFleet({ agents, onAnswer, onTaskAction, locale = "zh", className }: AgentFleetProps) {
  const reduced = useReducedMotion();
  const [selected, setSelected] = useState<string>();
  const [collapsed, collapse] = useState(false);
  const [opened, open] = useState<string>();
  const current = agents.find(a => a.id === selected) ?? agents[0];
  const all = agents.flatMap(descendants);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { running: t("运行中", "Running"), "needs-you": t("待回复", "Needs you"), done: t("已完成", "Done"), failed: t("失败", "Failed") };
  const tones = { running: "blue", "needs-you": "yellow", done: "green", failed: "red" } as const;
  const task = all.find(a => a.id === opened);
  const branch = current && !collapsed ? descendants(current) : [];
  const edges = branch.flatMap(a => (a.children ?? []).map(child => ({ from: a.id, to: child.id, color: "text-fg-blue-400" })));

  function card(a: FleetAgent, lead: boolean) {
    const group = lead ? descendants(a) : [a];
    const summary = (["needs-you", "failed", "running", "done"] as const).flatMap(state => {
      const n = group.slice(1).filter(item => item.status === state).length;
      return n ? [labels[state] + " " + n] : [];
    });
    const body = <>
      <span className="flex flex-wrap items-start justify-between gap-1">
        <span><strong className="block font-medium">{a.name}</strong><span className="text-xs text-fg-grey-700">{a.model}</span></span>
        <SoftBadge tone={tones[a.status]}>{labels[a.status]}</SoftBadge>
      </span>
      <span className="my-2 block text-xs">{a.task}</span>
      <span className="flex flex-wrap justify-between gap-1 text-xs text-fg-grey-700">
        <span>{summary.join(" · ") || (a.taskCount != null ? t(a.taskCount + " 项任务", a.taskCount + " tasks") : "")}</span>
        <span className="tabular-nums">${group.reduce((n, item) => n + item.cost, 0).toFixed(2)} · {formatDuration(a.duration, locale)}</span>
      </span>
    </>;
    return <div data-link-node={a.id} className={cn("rounded-xl border bg-background text-sm [overflow-wrap:anywhere] motion-safe:transition-colors", lead && a === current ? "border-fg-blue-400" : "border-fg-grey-200")}>
      {lead ? <button type="button" aria-pressed={a === current && !collapsed} aria-expanded={a === current && !collapsed} onClick={() => { collapse(a === current && !collapsed); setSelected(a.id); }}
        className="block w-full rounded-xl p-3 text-left hover:bg-fg-grey-50">{body}</button> : <button type="button" aria-haspopup="dialog" className="w-full rounded-xl p-3 text-left hover:bg-fg-grey-50" onClick={() => open(a.id)}>{body}</button>}
      {onAnswer && a.status === "needs-you" && <button type="button" className="mx-3 mb-3 rounded-full border border-fg-grey-300 px-3 py-1 text-xs" onClick={() => onAnswer(a.id)}>{t("回复", "Answer")} · {a.name}</button>}
    </div>;
  }

  function tree(nodes: FleetAgent[]): React.ReactNode {
    return <ul className="space-y-2">{nodes.map(a => <li key={a.id}>
      {card(a, false)}
      {!!a.children?.length && <div className="ml-6 mt-2">{tree(a.children)}</div>}
    </li>)}</ul>;
  }

  return <section className={cn("forge-surface-card w-full min-w-0 rounded-2xl border border-fg-grey-200 bg-background p-3 text-fg-black", className)}>
    <header className="mb-3 flex flex-wrap items-center gap-3 text-xs">
      <h3 className="mr-auto text-sm font-medium">{t("助手集群", "Fleet")}</h3>
      <span>{agents.length} {t("负责人", "leads")} · {all.length - agents.length} {t("子助手", "subagents")}</span>
      <span>{labels.running} {all.filter(a => a.status === "running").length}</span>
      <span>{labels["needs-you"]} {all.filter(a => a.status === "needs-you").length}</span>
      <strong>${all.reduce((n, a) => n + a.cost, 0).toFixed(2)}</strong>
    </header>
    {current ? <div className="overflow-x-auto pb-1">
      <div className="relative grid min-w-[26rem] grid-cols-2 items-start gap-8 p-1">
        <AgentLinks horizontal edges={edges} />
        <ul className="relative space-y-2">{agents.map(a => <li key={a.id}>{card(a, true)}</li>)}</ul>
        {!collapsed && <motion.div key={current.id} initial={reduced ? false : { opacity: 0 }} animate={{ opacity: 1 }} aria-label={current.name} className="relative">
          {current.children?.length ? tree(current.children) : <p className="p-3 text-xs text-fg-grey-700">{t("未分配子助手", "No subagents")}</p>}
        </motion.div>}
      </div>
    </div> : <p className="text-xs">{t("暂无助手", "No agents")}</p>}
    <Modal open={!!task} onOpenChange={v => { if (!v) open(undefined); }} title={task?.name ?? ""} locale={locale}>
      {task && <div className="space-y-3 text-sm"><p>{task.task}</p><p>{task.model} · {labels[task.status]} · {formatDuration(task.duration, locale)}</p>
        {onTaskAction && <div className="flex gap-2">
          {(task.status === "failed" ? (["retry", "dismiss"] as const) : task.status === "needs-you" ? (["approve", "reject"] as const) : []).map(action =>
            <button type="button" key={action} className="rounded-lg border border-fg-grey-200 px-3 py-2" onClick={() => { onTaskAction(task.id, action); open(undefined); }}>
              {{ retry: t("重试", "Retry"), dismiss: t("忽略", "Dismiss"), approve: t("批准", "Approve"), reject: t("拒绝", "Reject") }[action]}
            </button>)}
        </div>}
      </div>}
    </Modal>
  </section>;
}

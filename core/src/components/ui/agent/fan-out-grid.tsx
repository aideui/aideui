"use client";

import { useState } from "react";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

const colors = {
  done: "bg-fg-green-400", running: "bg-fg-blue", retrying: "bg-fg-yellow-500",
  failed: "bg-fg-red", pending: "bg-fg-grey-100",
};
export type FanOutGridProps = {
  title: string;
  tasks: { id: string; label: string; state: keyof typeof colors }[];
  cost: number;
  secondsLeft?: number;
  onRetry?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function FanOutGrid({ title, tasks, cost, secondsLeft, onRetry, locale = "zh", className }: FanOutGridProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { done: t("完成", "Done"), running: t("执行中", "Running"), retrying: t("重试中", "Retrying"),
    failed: t("失败", "Failed"), pending: t("排队", "Pending") };
  const [focus, setFocus] = useState<string>();
  const [opened, open] = useState<string>();
  const current = tasks.find(task => task.id === focus) ?? tasks[0];
  const run = tasks.find(task => task.id === opened);
  const counts = { done: 0, running: 0, retrying: 0, failed: 0, pending: 0 };
  for (const task of tasks) counts[task.state]++;
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-xs text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-3">
      <strong className="mr-auto">{title}</strong><span>{counts.done} / {tasks.length}</span>
      <span>${cost.toFixed(2)}</span>
      {secondsLeft != null && <span>{t("剩余约", "Remaining")} {secondsLeft}s</span>}
    </header>
    <div className="space-y-4 rounded-xl border border-fg-grey-200 p-3">
      <div role="group" aria-label={title} className="grid gap-1" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(10px,1fr))" }}>
        {tasks.map((task, i) => <button type="button" key={task.id} tabIndex={task === current ? 0 : -1}
          title={task.label + " · " + labels[task.state]} aria-label={task.label + " · " + labels[task.state]}
          aria-haspopup="dialog" onFocus={() => setFocus(task.id)} onClick={() => open(task.id)}
          onKeyDown={event => {
            const grid = event.currentTarget.parentElement!;
            const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
            const jumps: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowUp: i - columns, ArrowDown: i + columns, Home: 0, End: tasks.length - 1 };
            if (!Object.hasOwn(jumps, event.key)) return;
            event.preventDefault();
            (grid.children[jumps[event.key]] as HTMLElement | undefined)?.focus();
          }}
          className={cn("aspect-square cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:outline-fg-black", colors[task.state], task.state === "running" && "motion-safe:animate-pulse")} />)}
      </div>
      <div className="flex flex-wrap gap-3">
        {(Object.keys(labels) as Array<keyof typeof labels>).map(state => <span key={state} className="flex items-center gap-1">
          <span className={cn("size-2.5 rounded-sm", colors[state])} />{labels[state]} {counts[state]}
        </span>)}
      </div>
      {current && <p role="status">{current.label} · {labels[current.state]}</p>}
      <Modal open={!!run} onOpenChange={value => { if (!value) open(undefined); }} title={run?.label ?? ""} locale={locale}>
        {run && <div className="space-y-3 text-sm"><p>{title} · {t("运行", "Run")} {run.id} · {labels[run.state]}</p>
          {run.state === "failed" && onRetry && <button className="rounded-lg border border-fg-grey-200 px-3 py-2" type="button" onClick={() => onRetry(run.id)}>{t("重试", "Retry")}</button>}
        </div>}
      </Modal>
      {tasks.filter(task => task.state === "failed").map(task => <div key={task.id} className="flex items-center justify-between gap-2">
        <span className="text-fg-red">{task.label} · {labels.failed}</span>
        {onRetry && <button type="button" className="rounded-lg border border-fg-grey-200 px-3 py-1.5" onClick={() => onRetry(task.id)}>{t("重试", "Retry")}</button>}
      </div>)}
    </div>
  </section>;
}

"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type DelegateTask = { id: string; name: string; minutes: number; agentId?: string };
export type DelegateBoardProps = {
  tasks: DelegateTask[];
  agents: { id: string; name: string; model: string; perMinute: number; icon?: ReactNode }[];
  /** Minutes since midnight at the start of the queue. */
  startMinute: number;
  onChange: (tasks: DelegateTask[]) => void;
  locale?: AgentLocale;
  className?: string;
};

function clock(minute: number) {
  const value = Math.ceil(minute) % 1440;
  return [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export function DelegateBoard({ tasks, agents, startMinute, onChange, locale = "zh", className }: DelegateBoardProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [auto, toggle] = useState(false);
  const [selected, select] = useState<string>();
  const [over, hover] = useState<string>();
  const pending = tasks.filter(task => !agents.some(a => a.id === task.agentId));
  const active = pending.find(task => task.id === selected);
  const queues = agents.map(a => {
    const jobs = tasks.filter(task => task.agentId === a.id);
    return { ...a, jobs, minutes: jobs.reduce((sum, job) => sum + job.minutes, 0) };
  });
  useEffect(() => {
    if (!auto || !agents.length) return;
    const loads = agents.map(a => ({ id: a.id, minutes: 0 }));
    const known = new Map(loads.map(a => [a.id, a]));
    for (const job of tasks) {
      const owner = known.get(job.agentId ?? "");
      if (owner) owner.minutes += job.minutes;
    }
    if (tasks.every(job => known.has(job.agentId ?? ""))) return;
    const queued = tasks.filter(job => known.has(job.agentId ?? ""));
    const additions = tasks.filter(job => !known.has(job.agentId ?? "")).map(job => {
      const first = loads.reduce((a, b) => a.minutes <= b.minutes ? a : b);
      first.minutes += job.minutes;
      return { ...job, agentId: first.id };
    });
    onChange([...queued, ...additions]);
  }, [agents, auto, tasks, onChange]);

  function reset() { select(undefined); hover(undefined); }
  const board = useRef<HTMLElement>(null);
  function keys(event: KeyboardEvent<HTMLButtonElement>, task: DelegateTask | undefined, index = -1) {
    if (!task || auto || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const targets = board.current?.querySelectorAll<HTMLButtonElement>("[data-delegate-agent]");
    if (!targets?.length) return;
    if (/^[1-9]$/.test(event.key) && agents[Number(event.key) - 1]) {
      event.preventDefault();
      const i = Number(event.key) - 1;
      targets[i].focus();
      assign(agents[i].id, task);
    } else if (event.key === "Escape" && active) {
      event.preventDefault();
      board.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
      reset();
    } else if (active && /^Arrow(Left|Right|Up|Down)$/.test(event.key)) {
      event.preventDefault();
      const delta = /Left|Up/.test(event.key) ? -1 : 1;
      targets[((index < 0 && delta < 0 ? 0 : index) + delta + targets.length) % targets.length].focus();
    }
  }
  function assign(id: string, job = active) {
    if (!job) return;
    onChange([...tasks.filter(task => task !== job), { ...job, agentId: id }]);
    reset();
  }
  return <section ref={board} className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black", className)}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <strong>{t("任务委派", "Delegate")}</strong>
      <button type="button" role="switch" aria-checked={auto} onClick={() => { reset(); toggle(!auto); }}
        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-fg-grey-50">
        {t("自动分派", "Auto")}
        <span className={cn("flex w-7 rounded-full p-0.5", auto ? "justify-end bg-fg-blue" : "bg-fg-grey-400")}><span className="size-3 rounded-full bg-background" /></span>
      </button>
    </header>
    <p role="status">{auto ? t("优先分给最早空闲的助手", "Assign to the first available agent") :
      active ? t("方向键选择助手，回车确认，Esc 取消", "Choose with arrows, Enter to assign, Esc to cancel") + " · " + active.name : t("拖动或点选任务和助手，也可聚焦任务后按数字键指派", "Drag or click to assign, or press a number on a task")}</p>
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)] items-start gap-3">
      <div className="space-y-2 rounded-xl bg-fg-grey-50 p-2">
        <p>{t("待分派", "Unassigned")} · {pending.length}</p>
        {pending.map(task => <button key={task.id} type="button" draggable={!auto} disabled={auto}
          onKeyDown={event => keys(event, task)} aria-pressed={task === active} onClick={() => select(task === active ? undefined : task.id)}
          onDragStart={e => { e.dataTransfer.setData("text/plain", task.id); e.dataTransfer.effectAllowed = "move"; select(task.id); }}
          onDragEnd={reset} className="w-full cursor-grab space-y-1 rounded-lg border border-fg-grey-200 bg-background p-2 text-left wrap-anywhere aria-pressed:border-fg-blue">
          <strong className="block">{task.name}</strong><span>{task.minutes} min</span>
        </button>)}
      </div>
      <div className="min-w-0 space-y-2">
        <p>{t("队列费用", "Queue cost")} · ${queues.reduce((sum, a) => sum + a.minutes * a.perMinute, 0).toFixed(2)}</p>
        {queues.map((a, i) => <button key={a.id} data-delegate-agent={i} onKeyDown={event => keys(event, active, i)} type="button" aria-disabled={!active} onClick={() => assign(a.id)}
          onDragOver={e => { if (active) { e.preventDefault(); hover(a.id); } }}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hover(undefined); }}
          onDrop={e => { e.preventDefault(); if (active && e.dataTransfer.getData("text/plain") === active.id) assign(a.id); }}
          className={cn("block w-full space-y-1 rounded-xl border border-transparent p-2 text-left wrap-anywhere", active && "border-fg-grey-200 hover:border-fg-blue", over === a.id && "bg-fg-grey-50")}>
          <span className="flex flex-wrap items-center gap-1">{i < 9 && <kbd className="text-fg-grey-700">{i + 1}</kbd>}{a.icon}<strong>{a.name}</strong>
            <span className="ml-auto">{a.minutes ? t("忙至 ", "Busy until ") + clock(startMinute + a.minutes) : t("空闲", "Free")}</span>
          </span>
          <span className="block text-fg-grey-800">{a.model} · ${a.perMinute.toFixed(2)}/min</span>
          <span className="flex flex-wrap gap-1">{a.jobs.map(job => <span key={job.id} className="rounded bg-fg-grey-50 px-1.5 py-1">{job.name}</span>)}</span>
          {active && <span className="block font-medium">→ {clock(startMinute + a.minutes + active.minutes)} · +${(active.minutes * a.perMinute).toFixed(2)}</span>}
        </button>)}
      </div>
    </div>
  </section>;
}

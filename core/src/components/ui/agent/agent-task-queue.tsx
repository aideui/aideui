"use client";

import { useState } from "react";
import { AltArrowDownLinear, AltArrowUpLinear } from "../../../icons";
import { Spinner, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type QueueJob = { id: string; title: string; description: string; duration: number; tools?: number };
export type AgentTaskQueueProps = {
  agent: string;
  /** Duration is elapsed time for the current job and estimated time for waiting jobs. */
  current?: QueueJob;
  waiting: QueueJob[];
  completedToday: number;
  onRemove?: (id: string) => void;
  onReorder?: (jobs: QueueJob[]) => void;
  locale?: AgentLocale;
  className?: string;
};

export function AgentTaskQueue({ agent, current, waiting, completedToday, onRemove, onReorder, locale = "zh", className }: AgentTaskQueueProps) {
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const visible = expanded ? waiting : current ? [] : waiting.slice(0, 1);
  const hidden = waiting.length - visible.length;

  function move(id: string, to: number) {
    const from = waiting.findIndex(job => job.id === id);
    if (!onReorder || from < 0 || from === to || to < 0 || to >= waiting.length) return;
    const jobs = waiting.slice();
    jobs.splice(to, 0, ...jobs.splice(from, 1));
    onReorder(jobs);
  }

  function card(job: QueueJob, index: number) {
    const running = index === -1;
    const sortable = !running && expanded && !!onReorder && waiting.length > 1;
    return <li key={job.id} draggable={sortable}
      onDragStart={e => {
        if (!sortable) return;
        e.dataTransfer.setData("text/plain", job.id);
        e.dataTransfer.effectAllowed = "move";
        setDragging(job.id);
      }}
      onDragOver={e => { if (sortable && dragging) e.preventDefault(); }}
      onDrop={e => {
        if (!sortable || !dragging) return;
        e.preventDefault();
        move(dragging, index);
        setDragging(undefined);
      }}
      onDragEnd={() => setDragging(undefined)}
      onKeyDown={e => {
        if (!sortable || !e.altKey || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        move(job.id, index + (e.key === "ArrowUp" ? -1 : 1));
      }}
      className={cn("relative space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3", sortable && "cursor-grab", dragging === job.id && "opacity-50")}>
      <div className="flex items-center gap-2">
        {running ? <Spinner size={14} /> : <span className="text-xs text-fg-grey-700">{index + 1}</span>}
        <strong className="min-w-0 flex-1 text-sm font-medium">{job.title}</strong>
        {sortable && <span className="flex gap-1">
          {[-1, 1].map(delta => <button key={delta} type="button" className={iconAction}
            disabled={index + delta < 0 || index + delta >= waiting.length}
            aria-label={(delta < 0 ? t("上移", "Move up") : t("下移", "Move down")) + " " + job.title}
            onClick={() => move(job.id, index + delta)}>
            {delta < 0 ? <AltArrowUpLinear size={15} /> : <AltArrowDownLinear size={15} />}
          </button>)}
        </span>}
      </div>
      <p className="leading-5 text-fg-grey-700">{job.description}</p>
      <div className="flex flex-wrap gap-2 text-fg-grey-700">
        <span className="mr-auto">{running ? t("执行中", "Working now") : index === 0 ? t("下一项", "Up next") : t("等待中", "Queued")}</span>
        <span>{!running && t("预计 ", "Est. ")}{formatDuration(job.duration, locale)}</span>
        {sortable && index > 0 && <button className={rowAction} type="button" onClick={() => move(job.id, 0)}>{t("优先执行", "Run next")}</button>}
        {!running && onRemove && <button className={rowAction} type="button" data-remove-job aria-label={t("移除 ", "Remove ") + job.title} onClick={event => {
          const list = event.currentTarget.closest("ol")!;
          const buttons = list.querySelectorAll<HTMLButtonElement>("[data-remove-job]");
          const next = buttons[index + 1] ?? buttons[index - 1] ?? list.closest("section")?.querySelector<HTMLElement>("h3");
          next?.focus();
          onRemove(job.id);
        }}>{t("移除", "Remove")}</button>}
        {job.tools != null && <span>{t("工具", "Tools")} {job.tools}</span>}
      </div>
    </li>;
  }

  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center gap-2">
      <h3 tabIndex={-1} className="text-sm font-medium">{agent}</h3>
      <span className="mr-auto text-fg-grey-700">{t(waiting.length + " 项等待", waiting.length + " waiting")}</span>
      {waiting.length > 0 && <button type="button" className={rowAction} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? t("收起", "Collapse") : t("展开全部", "Show all")}
      </button>}
    </header>
    {!current && !waiting.length ? <p role="status">{t("队列已清空", "Queue empty")}</p> : <div className={cn("relative", hidden > 0 && "pb-3")}>
      {[2, 1].map(level => hidden >= level && <div key={level} aria-hidden="true" className="absolute h-8 rounded-xl border border-fg-grey-200 bg-fg-grey-50" style={{ insetInline: level * 8, bottom: 12 - level * 6 }} />)}
      <ol className="relative space-y-2">
        {current && card(current, -1)}
        {visible.map(card)}
      </ol>
    </div>}
    <footer className="flex flex-wrap justify-between gap-2 text-fg-grey-700">
      <span>{t("今日完成 " + completedToday + " 项", completedToday + " done today")}</span>
      <span>{expanded && onReorder && waiting.length > 1 ? t("拖动或 Alt + ↑/↓ 调序", "Drag or Alt + ↑/↓ to reorder") : t("逐项执行", "One at a time")}</span>
    </footer>
  </section>;
}

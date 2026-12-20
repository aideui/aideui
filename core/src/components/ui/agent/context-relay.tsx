"use client";

import { AgentCard, Spinner } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatTokens, pick, type AgentLocale } from "./agent-utils";

export type RelayTask = { id: string; label: string; tokens: number; source?: string };
export type ContextRelayProps = {
  tasks: RelayTask[];
  completed: number;
  /** Index of the first task transferred to the next instance. */
  splitAt: number;
  limit: number;
  note: string;
  /** Only true once the receiving instance has accepted the handoff. */
  transferred: boolean;
  agent?: string;
  locale?: AgentLocale;
  className?: string;
};

/** A two-instance handoff. A task belongs to exactly one queue at a time. */
export function ContextRelay({ tasks, completed, splitAt, limit, note, transferred, agent, locale = "zh", className }: ContextRelayProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const split = Math.min(tasks.length, Math.max(0, Math.floor(splitAt)));
  const count = Math.max(0, Math.min(transferred ? tasks.length : split, Math.floor(completed)));
  const handoff = split < tasks.length && count >= split;
  const received = handoff && transferred;
  const moving = handoff && !received;
  const column = (second: boolean) => {
    const start = second ? split : 0;
    const list = second ? (received ? tasks.slice(split) : []) : (received ? tasks.slice(0, split) : tasks);
    const waiting = second && !received;
    const used = list.slice(0, Math.max(0, count - start)).reduce((sum, task) => sum + Math.max(0, task.tokens), 0);
    const percent = limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : 0;
    const name = `${agent ?? t("调研助手", "Researcher")} #${second ? 2 : 1}`;
    return <section aria-label={name} className="min-w-0 flex-1">
      <div className={cn("rounded-xl border p-3", waiting ? "border-dashed border-fg-grey-200 bg-fg-grey-50" : "border-fg-grey-200")}>
        <p className="text-sm font-medium">{name}</p>
        <p className="my-1 text-xs text-fg-grey-700">{waiting ? t("等待交接", "Waiting") : `${formatTokens(used)} / ${formatTokens(limit)}`}</p>
        <div role="progressbar" aria-label={name} aria-valuenow={percent} className="h-1.5 overflow-hidden rounded-full bg-fg-grey-100">
          <div className="h-full rounded-full bg-fg-blue-500 transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <p className="mb-2 mt-3 text-xs text-fg-grey-700">{t("任务队列", "Tasks")} · {list.length}</p>
      <ol className="space-y-2">{list.map((task, i) => {
        const done = i + start < count;
        const active = i + start === count && !moving;
        return <li key={task.id} aria-current={active ? "step" : undefined}
          className={cn("rounded-xl border p-2 text-xs leading-5", active ? "border-accent bg-accent-soft" : "border-fg-grey-200", second && "forge-fade-up")}>
          <p className="font-medium">{task.label}</p>
          {task.source && <p className="text-fg-grey-700">{task.source}</p>}
          <div className="flex flex-wrap items-center justify-between gap-1 text-fg-grey-700">
            <span className="inline-flex items-center gap-1">{active && <Spinner size={12} />}{done ? t("已完成", "Done") : active ? t("处理中", "Working") : t("等待", "Queued")}</span>
            <span>{formatTokens(task.tokens)}</span>
          </div>
        </li>;
      })}</ol>
    </section>;
  };
  return <AgentCard className={cn("w-full [overflow-wrap:anywhere]", className)} title={t("上下文交接", "Context relay")}
    subtitle={<span role="status">{count}/{tasks.length} · {moving ? t("正在交接", "Handing off") : count === tasks.length ? t("全部完成", "Complete") : t("处理中", "Working")}</span>}>
    <div className="flex flex-col gap-2 sm:flex-row sm:gap-0">
      {column(false)}
      <div aria-hidden className="flex flex-col items-center justify-center gap-1 text-xs text-fg-grey-700 sm:w-14 sm:justify-start sm:pt-7">
        <span>{t("交接", "Handoff")}</span>
        <span className="relative h-6 w-0.5 bg-fg-grey-200 sm:h-0.5 sm:w-full">
          <span className={cn("absolute inset-0 origin-top bg-fg-blue-500 transition-transform duration-700 motion-reduce:transition-none sm:origin-left", handoff ? "scale-100" : "scale-0")} />
        </span>
      </div>
      {column(true)}
    </div>
    {handoff && <p className="forge-fade-up mt-3 rounded-xl bg-fg-blue-50 p-3 text-xs leading-5"><strong>{t("交接说明", "Handoff note")}</strong> · {note}</p>}
  </AgentCard>;
}

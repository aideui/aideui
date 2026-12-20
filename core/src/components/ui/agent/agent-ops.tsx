"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { AnimatePresence, motion as animated } from "motion/react";
import { useState, type ReactNode } from "react";
import { AltArrowDownLinear, CheckCircleLinear, ClockCircleLinear, DangerTriangleLinear, PlusLinear } from "../../../icons";
import { AgentCard, Disclosure, DisclosurePanel, DisclosureTrigger, SoftBadge, Spinner, accentButton, iconAction, type AgentTone } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { TabBar } from "../tab-bar";
import { formatDuration, pick, useElapsed, type AgentLocale } from "./agent-utils";

export type AgentTaskState = "running" | "needs-you" | "failed" | "done";

export type InboxTask = {
  id: string;
  title: string;
  /** Which agent works on it. */
  agent?: string;
  status: AgentTaskState;
  startedAt?: number | Date;
  duration?: number;
  /** One line on where it stands, e.g. "等你确认退款金额". */
  summary?: string;
  /** The last few things it did, shown when the row opens. */
  recent?: string[];
};

const STATE: Record<AgentTaskState, { zh: string; en: string; tone: AgentTone }> = {
  "needs-you": { zh: "待你处理", en: "Needs you", tone: "yellow" },
  running: { zh: "运行中", en: "Running", tone: "blue" },
  failed: { zh: "失败", en: "Failed", tone: "red" },
  done: { zh: "已完成", en: "Done", tone: "green" },
};

function StateIcon({ status }: { status: AgentTaskState }) {
  if (status === "running") return <span className="flex size-4 shrink-0 items-center justify-center"><Spinner size={13} /></span>;
  if (status === "needs-you") return <ClockCircleLinear size={16} color="var(--fg-yellow-700)" className="shrink-0" />;
  if (status === "failed") return <DangerTriangleLinear size={16} color="var(--fg-red)" className="shrink-0" />;
  return <CheckCircleLinear size={16} color="var(--fg-green-500)" className="shrink-0" />;
}

function TaskClock({ task, locale }: { task: InboxTask; locale: AgentLocale }) {
  const elapsed = useElapsed(task.startedAt, task.status === "running");
  const time = task.duration ?? elapsed;
  return time === undefined ? null : <span className="shrink-0 tabular-nums text-xs text-fg-grey-500">{formatDuration(time, locale)}</span>;
}

/* ───────────────────────── AgentInbox ───────────────────────── */

export type AgentInboxProps = {
  /** Board groups tasks by state. List keeps the status filters. */
  view?: "list" | "board";
  tasks: InboxTask[];
  title?: ReactNode;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onRetry?: (id: string) => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

const ORDER: AgentTaskState[] = ["needs-you", "running", "failed", "done"];

/**
 * All background agent tasks in one list: tabs with counts, what needs you first, live clocks, and
 * rows that open to their last steps with approve, reject, retry or open.
 */
export function AgentInbox({ view = "list", tasks, title, onApprove, onReject, onRetry, onOpen, locale = "zh", motion = "auto", size = "md", className }: AgentInboxProps) {
  const reduced = useReducedMotion(motion);
  const [filter, setFilter] = useState<AgentTaskState | "all">("all");
  const [open, setOpen] = useState<string>();
  const filters = ["all", ...ORDER] as const;
  const count = (state: AgentTaskState | "all") => (state === "all" ? tasks.length : tasks.filter(task => task.status === state).length);
  const shown = [...(filter === "all" ? tasks : tasks.filter(task => task.status === filter))].sort((left, right) => ORDER.indexOf(left.status) - ORDER.indexOf(right.status));
  const waiting = count("needs-you");

  const board = view === "board";
  const columns = ORDER.filter(state => count(state) > 0);
  function renderRows(items: InboxTask[]) {
    return (
      <ul className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {items.map(task => {
            const expanded = open === task.id;
            return (
              <animated.li
                key={task.id}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
                data-status={task.status}
                className={cn("flex flex-col rounded-xl transition-colors", board && "border border-fg-grey-200 bg-background", expanded && "bg-fg-grey-50")}
              >
                <Disclosure open={expanded} onOpenChange={next => setOpen(next ? task.id : undefined)} className="contents">
                  <DisclosureTrigger className={cn("flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-fg-grey-50", board && "flex-wrap gap-2")}>
                    <StateIcon status={task.status} />
                    <span className={cn("flex min-w-0 flex-1 flex-col", board && "basis-[75%]")}>
                      <span className={cn("text-sm font-medium text-fg-black", board ? "[overflow-wrap:anywhere]" : "truncate")}>{task.title}</span>
                      {(task.agent || task.summary) && <span className={cn("text-xs text-fg-grey-700", board ? "[overflow-wrap:anywhere]" : "truncate")}>{[task.agent, task.summary].filter(Boolean).join(" · ")}</span>}
                    </span>
                    <span className={cn("flex shrink-0 flex-col items-end gap-0.5", board && "mr-auto flex-row items-center gap-2")}>
                      <SoftBadge tone={STATE[task.status].tone}>{pick(locale, STATE[task.status].zh, STATE[task.status].en)}</SoftBadge>
                      <TaskClock task={task} locale={locale} />
                    </span>
                    <AltArrowDownLinear size={12} color="var(--fg-grey-500)" className={cn("shrink-0 transition-transform", expanded && "rotate-180")} />
                  </DisclosureTrigger>
                  <DisclosurePanel motion={motion}>
                    <div className={cn("flex flex-col gap-3 px-3 pb-3 [overflow-wrap:anywhere]", !board && "pl-10")}>
                      {task.recent && task.recent.length > 0 && (
                        <ol className="flex flex-col gap-1 border-l border-fg-grey-200 pl-3 text-xs text-fg-grey-700">{task.recent.map((line, index) => <li key={index}>{line}</li>)}</ol>
                      )}
                      <div className="flex flex-wrap justify-end gap-2">
                        {onOpen && <Button size="sm" variant="tertiary" color="grey" onClick={() => onOpen(task.id)}>{pick(locale, "查看详情", "Open")}</Button>}
                        {task.status === "needs-you" && onReject && <Button size="sm" variant="tertiary" color="grey" onClick={() => onReject(task.id)}>{pick(locale, "驳回", "Reject")}</Button>}
                        {task.status === "needs-you" && onApprove && <button type="button" className={accentButton} onClick={() => onApprove(task.id)}>{pick(locale, "批准", "Approve")}</button>}
                        {task.status === "failed" && onRetry && <button type="button" className={accentButton} onClick={() => onRetry(task.id)}>{pick(locale, "重试", "Retry")}</button>}
                      </div>
                    </div>
                  </DisclosurePanel>
                </Disclosure>
              </animated.li>
            );
          })}
        </AnimatePresence>
        {!items.length && <li className="flex flex-col items-center gap-1 py-8 text-center"><CheckCircleLinear size={20} color="var(--fg-grey-400)" /><span className="text-sm text-fg-grey-500">{pick(locale, "这里没有任务", "Nothing here")}</span></li>}
      </ul>
    );
  }

  return (
    <AgentCard
      size={size}
      className={className}
      title={title ?? pick(locale, "智能体任务", "Agent tasks")}
      subtitle={waiting ? pick(locale, `${waiting} 项等你处理`, `${waiting} need you`) : pick(locale, "没有等你处理的任务", "Nothing needs you")}
      bodyClassName={size === "sm" ? "pt-1 pb-3" : "pt-1 pb-4"}
    >
      {board ? columns.length ? (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-3 pb-2">
          {columns.map(state => (
            <section key={state} className="min-w-0 rounded-xl bg-fg-grey-50 p-1.5">
              <h4 className="flex justify-between px-2 py-2 text-xs font-medium text-fg-grey-700">
                {pick(locale, STATE[state].zh, STATE[state].en)} <span>{count(state)}</span>
              </h4>
              {renderRows(tasks.filter(task => task.status === state))}
            </section>
          ))}
        </div>
      ) : renderRows([]) : <div className="flex flex-col gap-2">
        <div className="-mx-1 overflow-x-auto px-1">
          <TabBar
            className="min-w-max"
            ariaLabel={pick(locale, "按状态筛选", "Filter by status")}
            motion={motion}
            tabs={filters.map(state => ({ label: state === "all" ? pick(locale, "全部", "All") : pick(locale, STATE[state].zh, STATE[state].en), badge: count(state) || undefined, active: filter === state }))}
            onChange={index => setFilter(filters[index])}
          />
        </div>
        {renderRows(shown)}
      </div>}
    </AgentCard>
  );
}

/* ───────────────────────── RunningNow ───────────────────────── */

export type RunningNowProps = {
  tasks: (InboxTask & { paused?: boolean; step?: number; total?: number })[];
  onPausedChange?: (id: string, paused: boolean) => void;
  onOpenTasks?: () => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

/** Background agent work at a glance for a header: "3 个运行中 · 2 个待你处理", opening to the list. */
export function RunningNow({ tasks, onOpen, onPausedChange, onOpenTasks, locale = "zh", className }: RunningNowProps) {
  const [open, setOpen] = useState(false);
  const active = tasks.filter(task => task.status === "needs-you" || task.status === "running");
  const running = active.filter(task => task.status === "running" && !task.paused).length;
  const waiting = active.filter(task => task.status === "needs-you").length;
  const paused = active.length - running - waiting;
  if (!active.length) return null;

  return (
    <div className={cn("relative inline-flex tracking-fg", className)}>
      <MenuPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
      <MenuPrimitive.Trigger className="inline-flex min-h-9 flex-wrap items-center justify-center gap-1.5 rounded-full bg-background px-2.5 text-xs font-medium text-fg-black outline outline-1 outline-offset-[-1px] outline-fg-grey-200 transition-colors hover:bg-fg-grey-50">
        {running > 0 && <span className="inline-flex items-center gap-1.5"><Spinner size={12} />{pick(locale, `${running} 个运行中`, `${running} running`)}</span>}
        {paused > 0 && <span>{pick(locale, `${paused} 个暂停`, `${paused} paused`)}</span>}
        {running > 0 && waiting > 0 && <span className="h-3 w-px bg-fg-grey-200" />}
        {waiting > 0 && <span className="inline-flex items-center gap-1.5 text-fg-yellow-700"><span className="forge-pulse-dot size-1.5 rounded-full bg-fg-yellow-500" />{pick(locale, `${waiting} 个待你处理`, `${waiting} need you`)}</span>}
      </MenuPrimitive.Trigger>
      <MenuPrimitive.Portal>
        <MenuPrimitive.Positioner side="bottom" align="end" sideOffset={8} collisionPadding={8} className="z-50">
        <MenuPrimitive.Popup data-motion="auto" className="forge-popup flex max-h-(--available-height) overflow-y-auto w-80 max-w-[calc(100vw-2rem)] flex-col rounded-2xl bg-background p-1.5 shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
          <div className="px-3 py-2 text-xs text-fg-grey-700">{pick(locale, "后台任务", "Background tasks")} · {active.length}</div>
          {active.map(task => {
            const canPause = task.status === "running" && !!onPausedChange;
            const stopped = task.status === "running" && task.paused;
            const action = stopped ? pick(locale, "继续", "Resume") : pick(locale, "暂停", "Pause");
            return (
              <MenuPrimitive.Item key={task.id} closeOnClick={!canPause} disabled={!canPause && !onOpen}
                onClick={() => canPause ? onPausedChange?.(task.id, !stopped) : onOpen?.(task.id)}
                className="flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left outline-none data-highlighted:bg-fg-grey-100 data-disabled:cursor-default">
                {stopped ? <ClockCircleLinear size={16} className="shrink-0 text-fg-grey-600" /> : <StateIcon status={task.status} />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium text-fg-black">{task.title}</span>
                  <span className="truncate text-xs text-fg-grey-700">{stopped && pick(locale, "已暂停 · ", "Paused · ")}{task.summary}</span>
                </span>
                {task.step != null && task.total != null ? <span className="text-xs tabular-nums text-fg-grey-700">{task.step}/{task.total}</span> : !stopped && <TaskClock task={task} locale={locale} />}
                {(canPause || onOpen) && <span className="text-xs font-medium text-fg-black">{canPause ? action : pick(locale, "打开", "Open")}</span>}
              </MenuPrimitive.Item>
            );
          })}
          {onOpenTasks && <MenuPrimitive.Item onClick={onOpenTasks} className="cursor-pointer rounded-xl border-t border-fg-grey-200 px-3 py-2 text-sm text-fg-black outline-none data-highlighted:bg-fg-grey-100">{pick(locale, "查看全部任务", "Open tasks")}</MenuPrimitive.Item>}
        </MenuPrimitive.Popup>
        </MenuPrimitive.Positioner>
      </MenuPrimitive.Portal>
      </MenuPrimitive.Root>
    </div>
  );
}

/* ───────────────────────── AwaySummary ───────────────────────── */

export type AwayItem = {
  id: string;
  title: string;
  kind: "needs-you" | "failed" | "done";
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export type AwaySummaryProps = {
  /** How long the user was away, in milliseconds. */
  awayFor: number;
  items: AwayItem[];
  /** Initially show this many items in priority order. */
  limit?: number;
  onDismiss?: () => void;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

/** "While you were away": how long, what needs you first, what failed, and what got done. */
export function AwaySummary({ awayFor, items, limit, onDismiss, locale = "zh", size = "md", className }: AwaySummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const groups = [
    { kind: "needs-you" as const, zh: "需要你处理", en: "Needs you" },
    { kind: "failed" as const, zh: "没做成", en: "Failed" },
    { kind: "done" as const, zh: "已完成", en: "Done" },
  ].map(group => ({ ...group, items: items.filter(item => item.kind === group.kind) })).filter(group => group.items.length);

  const shown = Math.max(1, Math.floor(limit ?? items.length));
  const visible = new Set(groups.flatMap(g => g.items).slice(0, expanded ? items.length : shown));
  return (
    <AgentCard
      size={size}
      className={cn("forge-fade-up", className)}
      aria-label={pick(locale, "离开期间", "While you were away")}
      title={pick(locale, `你离开了 ${formatDuration(awayFor, locale)}`, `You were away for ${formatDuration(awayFor, locale)}`)}
      subtitle={groups.map(group => pick(locale, `${group.zh} ${group.items.length} 项`, `${group.items.length} ${group.en.toLowerCase()}`)).join(pick(locale, "，", ", "))}
      action={onDismiss && <button type="button" aria-label={pick(locale, "知道了", "Dismiss")} onClick={onDismiss} className={iconAction}><PlusLinear size={16} className="rotate-45" /></button>}
    >
      <div className="flex flex-col gap-4">
        {groups.map(group => group.items.some(item => visible.has(item)) && (
          <div key={group.kind} className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-fg-grey-500">{pick(locale, group.zh, group.en)}</span>
            {group.items.filter(item => visible.has(item)).map(item => (
              <div key={item.id} className={cn("flex min-w-0 flex-wrap items-center gap-3 rounded-xl px-3 py-2.5 outline outline-1 outline-offset-[-1px]", item.kind === "needs-you" ? "bg-fg-yellow-50 outline-fg-yellow-200" : "bg-background outline-fg-grey-200")}>
                <StateIcon status={item.kind} />
                <span className="flex min-w-0 flex-[1_1_7rem] flex-col [overflow-wrap:anywhere]">
                  <span className="text-sm font-medium text-fg-black">{item.title}</span>
                  {item.detail && <span className="text-xs text-fg-grey-700">{item.detail}</span>}
                </span>
                {item.onAction && (item.kind === "needs-you"
                  ? <button type="button" className={accentButton} onClick={item.onAction}>{item.actionLabel ?? pick(locale, "去处理", "Open")}</button>
                  : <Button size="sm" variant="tertiary" color="grey" onClick={item.onAction}>{item.actionLabel ?? pick(locale, "查看", "Open")}</Button>)}
              </div>
            ))}
          </div>
        ))}
        {items.length > shown && <button type="button" className="self-start text-xs font-medium text-fg-grey-700 underline underline-offset-4"
          aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {expanded ? pick(locale, "收起", "Show less") : pick(locale, `再看 ${items.length - shown} 项`, `Show ${items.length - shown} more`)}
        </button>}
      </div>
    </AgentCard>
  );
}

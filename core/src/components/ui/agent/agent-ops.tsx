"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { motion as animated } from "motion/react";
import { useId, useRef, useLayoutEffect, useState, type ReactNode } from "react";
import { StarsLinear, MagniferLinear, CheckCircleLinear, ClockCircleLinear, DangerTriangleLinear, AltArrowDownLinear, AltArrowRightLinear, PauseLinear, PlayBoldDuotone, ClipboardListBoldDuotone } from "../../../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger, Spinner, accentButton, type AgentTone } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { TabBar } from "../tab-bar";
import { formatDuration, labelTracking, pick, useElapsed, type AgentLocale } from "./agent-utils";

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
  model?: string;
  searches?: number;
  toolCalls?: number;
  recentTimes?: string[];
};

const STATE: Record<AgentTaskState, { zh: string; en: string; tone: AgentTone }> = {
  "needs-you": { zh: "待你处理", en: "Needs you", tone: "yellow" },
  running: { zh: "运行中", en: "Running", tone: "blue" },
  failed: { zh: "失败", en: "Failed", tone: "red" },
  done: { zh: "已完成", en: "Done", tone: "green" },
};

function TaskClock({ task, locale }: { task: InboxTask; locale: AgentLocale }) {
  const elapsed = useElapsed(task.startedAt, task.status === "running");
  const time = task.duration ?? elapsed;
  return time === undefined ? null : <span className="shrink-0 tabular-nums text-xs text-fg-grey-700">{formatDuration(time, locale)}</span>;
}

/* ───────────────────────── AgentInbox ───────────────────────── */

export type AgentInboxProps = {
  /** Board groups tasks by state. List keeps the status filters. */
  view?: "list" | "board" | "grouped";
  defaultOpenId?: string;
  /** Set to null to collapse all task details in controlled mode. */
  expandedId?: string | null;
  onExpandedChange?: (id: string | null) => void;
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
const inboxEase = [.32, .72, .24, 1] as const;
const inboxAction = cn(accentButton, "min-h-7 cursor-pointer rounded-lg px-3 py-1 text-[13px] leading-5 motion-safe:transition-colors motion-safe:duration-[160ms] focus-visible:outline-2 pointer-coarse:min-h-10");

function InboxClock({ task, locale }: { task: InboxTask; locale: AgentLocale }) {
  const elapsed = useElapsed(task.startedAt, task.status === "running" || task.status === "needs-you");
  const time = task.duration ?? elapsed;
  if (time == null) return null;
  const seconds = Math.floor(time/1000);
  const rest = String(seconds%60).padStart(2,"0");
  return <span className="shrink-0 whitespace-nowrap tabular-nums">{seconds < 60
    ? pick(locale, seconds+" 秒", seconds+"s")
    : pick(locale, Math.floor(seconds/60)+" 分 "+rest+" 秒", Math.floor(seconds/60)+"m "+rest+"s")}</span>;
}

/**
 * All background agent tasks in one list: tabs with counts, what needs you first, live clocks, and
 * rows that open to their last steps with approve, reject, retry or open.
 */
export function AgentInbox({ view = "list", tasks, defaultOpenId, expandedId, onExpandedChange, title, onApprove, onReject, onRetry, onOpen, locale = "zh", motion = "auto", size = "md", className }: AgentInboxProps) {
  const reduced = useReducedMotion(motion);
  const inboxId = useId();
  const [filter, setFilter] = useState<AgentTaskState | "all">("all");
  const [localOpen, setLocalOpen] = useState(defaultOpenId);
  const open = expandedId === undefined ? localOpen : expandedId;
  function setOpen(id?: string) {
    if (expandedId === undefined) setLocalOpen(id);
    onExpandedChange?.(id ?? null);
  }
  const root = useRef<HTMLElement>(null);
  const restore = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!restore.current) return;
    const target = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-inbox-id]") ?? [])
      .find(node => node.dataset.inboxId === restore.current);
    const button = target?.querySelector<HTMLButtonElement>("button[aria-expanded]") ??
      root.current?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]');
    if (document.activeElement === document.body) button?.focus({preventScroll:true});
    restore.current = undefined;
  }, [tasks]);
  const filters = ["all", ...ORDER] as const;
  const count = (state: AgentTaskState | "all") => (state === "all" ? tasks.length : tasks.filter(task => task.status === state).length);
  const shown = [...(filter === "all" ? tasks : tasks.filter(task => task.status === filter))].sort((left, right) => ORDER.indexOf(left.status) - ORDER.indexOf(right.status));
  const waiting = count("needs-you");

  const board = view === "board";
  const grouped = view !== "list";
  const groups = (["needs-you", "running", "done"] as const).map(state => ({
    state, items: tasks.filter(task => task.status === state || (state === "needs-you" && task.status === "failed")),
  }));
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const colors = { running: "text-fg-black", failed: "text-fg-red", done: "text-fg-green-700", "needs-you": "text-fg-yellow-700" };
  function renderRows(items: InboxTask[]) {
    return (
      <ul className="flex flex-col gap-1.5">
        {items.map(task => {
          const expanded = open === task.id;
          const stateLabel = t(STATE[task.status].zh, STATE[task.status].en);
          const timed = task.duration != null || task.startedAt != null;
          const compact = board && timed && (task.status === "running" || task.status === "done");
          return (
            <animated.li
              key={task.id}
              layout={reduced ? false : "position"}
              layoutId={reduced ? undefined : inboxId + "-" + task.id}
              initial={false}
              transition={{ layout: { duration: .56, ease: inboxEase } }}
              data-status={task.status}
              data-inbox-id={task.id}
              onKeyDown={e => {
                if (e.key !== "Escape" || !expanded || e.nativeEvent.isComposing) return;
                e.stopPropagation();
                setOpen(undefined);
                e.currentTarget.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
              }}
              className={cn("relative flex min-w-0 flex-col rounded-[10px] bg-background shadow-xs ring-inset motion-safe:transition-shadow motion-safe:duration-200", expanded && "z-10 shadow-sm ring-1 ring-fg-grey-300")}
            >
              <Disclosure open={expanded} onOpenChange={next => setOpen(next ? task.id : undefined)} className="contents">
                <DisclosureTrigger className={cn("flex w-full min-w-0 cursor-pointer flex-col gap-1.5 rounded-[10px] text-left hover:bg-fg-black/[0.025] focus-visible:outline-2 pointer-coarse:py-4", size === "sm" ? "p-2" : "p-3 pr-3.5")}>
                  <span className="flex w-full items-center gap-2.5 text-sm leading-5 font-medium text-fg-black">
                    <StarsLinear size={16} className={cn("shrink-0",!reduced && "transition-colors duration-300",colors[task.status])} /><span className={cn("min-w-0", labelTracking(task.title), expanded ? "wrap-anywhere" : "truncate")}>{task.title}</span>
                  </span>
                  {task.summary && <span className={cn("mt-0.5 text-xs leading-[18px] text-fg-grey-800 wrap-anywhere", !expanded && "line-clamp-2", board ? "@min-[620px]:min-h-[36px] @max-[620px]:pl-6.5" : "pl-6.5")}>{task.summary}</span>}
                  <span className={cn("mt-1 flex w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-5 text-fg-grey-700", board ? "@max-[620px]:pl-6.5" : "pl-6.5")}>
                    <span className="flex items-center gap-1.5">
                      <animated.span key={task.status} aria-hidden className={cn("grid size-3 place-items-center",colors[task.status])}
                        initial={reduced ? false : {opacity:0,scale:.6}} animate={{opacity:1,scale:1}} transition={{duration:.36,ease:inboxEase}}>
                        {task.status === "running" ? <span className={cn("size-2.5 rounded-full border-[1.5px] border-current border-t-fg-grey-300",!reduced && "animate-[spin_900ms_linear_infinite]")} /> : task.status === "done" ? <CheckCircleLinear size={12} /> : task.status === "failed" ? <DangerTriangleLinear size={12} /> : <ClockCircleLinear size={12} />}
                      </animated.span>
                      <span className={cn("whitespace-nowrap", colors[task.status], labelTracking(stateLabel), compact && "@min-[620px]:sr-only")}>{stateLabel}</span>
                      {timed && <span aria-hidden className={cn("-mx-1", compact && "@min-[620px]:hidden")}>·</span>}
                      <InboxClock task={task} locale={locale} />
                    </span>
                    <span className="ml-auto flex items-center gap-2 tabular-nums">
                      {task.searches != null && <span className="flex items-center gap-1"><span className="sr-only">{t("搜索", "Search")}</span><MagniferLinear size={12} /> {task.searches}</span>}
                      {task.toolCalls != null && <span className="flex items-center gap-1 border-l border-fg-grey-200 pl-2"><span className="sr-only">{t("工具调用", "Tool calls")}</span><svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M14 4.4a4 4 0 0 1-5 5l-5 5a1.7 1.7 0 0 1-2.4-2.4l5-5a4 4 0 0 1 5-5L9 4.6 11.4 7Z" /></svg> {task.toolCalls}</span>}
                    </span>
                  </span>
                </DisclosureTrigger>
                <DisclosurePanel motion={motion} className="forge-inbox-panel">
                  <div className="mr-3.5 ml-3 flex flex-col gap-1.5 border-t border-fg-grey-200 pt-2.5 pb-3 text-xs wrap-anywhere">
                    {(task.agent || task.model) && <p className="flex items-center gap-1.5 leading-5 text-fg-grey-700"><StarsLinear size={13} />{[task.agent, task.model].filter(Boolean).join(" · ")}</p>}
                    {!!task.recent?.length && (
                      <ol className="ml-1 space-y-1.5 border-l border-fg-grey-200 pl-3 text-xs leading-[18px] text-fg-grey-800">{task.recent.map((line, index) => <li key={index} className="relative flex items-baseline gap-1.5">
                        <span aria-hidden className={cn("absolute top-1.5 -left-[15px] size-[5px] rounded-full bg-current ring-2 ring-background",index === task.recent!.length-1 ? colors[task.status] : "text-fg-grey-500")} /><span className="min-w-0">{line}</span>
                        {task.recentTimes?.[index] && <span className="ml-auto shrink-0 whitespace-nowrap text-xs tabular-nums text-fg-grey-700">{task.recentTimes[index]}</span>}
                      </li>)}</ol>
                    )}
                    <div className="mt-1 flex flex-wrap justify-end gap-1.5" onClickCapture={() => { restore.current = task.id; }}>
                      {onOpen && <Button size="sm" variant="tertiary" color="grey" onClick={() => onOpen(task.id)}>{pick(locale, "查看详情", "Open")}</Button>}
                      {task.status === "needs-you" && onReject && <Button size="sm" variant="tertiary" color="grey" onClick={() => onReject(task.id)}>{pick(locale, "驳回", "Reject")}</Button>}
                      {task.status === "needs-you" && onApprove && <button type="button" className={cn(inboxAction, locale === "zh" && "tracking-[0.04em]")} onClick={() => onApprove(task.id)}>{pick(locale, "批准", "Approve")}</button>}
                      {task.status === "failed" && onRetry && <button type="button" className={cn(inboxAction, locale === "zh" && "tracking-[0.04em]")} onClick={() => onRetry(task.id)}>{pick(locale, "重试", "Retry")}</button>}
                    </div>
                  </div>
                </DisclosurePanel>
              </Disclosure>
            </animated.li>
          );
        })}
        {!items.length && <li className="flex flex-col items-center gap-1 py-8 text-center"><CheckCircleLinear size={20} color="var(--fg-grey-400)" /><span className="text-sm text-fg-grey-500">{pick(locale, "这里没有任务", "Nothing here")}</span></li>}
      </ul>
    );
  }

  const needs = waiting + count("failed");
  return (
    <section ref={root} className={cn("@container mx-auto w-full max-w-[718px] min-w-0 text-fg-black", className)} aria-label={t("智能体任务", "Agent tasks")}>
      {(title || !grouped) && <h3 className={cn("mb-2 text-sm font-medium", labelTracking(title ?? t("智能体任务", "Agent tasks")))}>{title ?? t("智能体任务", "Agent tasks")}</h3>}
      <span className="sr-only" role="status">{t(`${needs} 项待你处理，${count("running")} 项运行中`, `${needs} need you, ${count("running")} running`)}</span>
      {grouped ? tasks.length ? (
        <animated.div initial={reduced ? false : {opacity:.4}} animate={{opacity:1}} transition={{duration:.32}} className={cn("grid grid-cols-1 items-start gap-3 overflow-clip [overflow-clip-margin:4px]", board && "@min-[620px]:grid-cols-3 @min-[620px]:gap-2")}>
          {groups.map(({ state, items }) => (
            <section key={state} aria-label={t(STATE[state].zh, STATE[state].en)} className={cn("min-w-0 rounded-[14px] bg-fg-black/[0.04] p-1", !items.length && (board ? "@max-[620px]:hidden" : "hidden"))}>
              <h4 className={cn("flex h-[34px] items-center gap-1.5 pr-2 pl-2.5 text-xs font-medium leading-5 text-fg-grey-800", board && "@min-[620px]:justify-between")}>
                <StarsLinear size={14} className="text-fg-grey-700" /><span className={labelTracking(t(STATE[state].zh, STATE[state].en))}>{t(STATE[state].zh, STATE[state].en)}</span> <span className="min-w-5 rounded-md bg-fg-black/5 px-1 text-center leading-[18px] tabular-nums">{items.length}</span>
              </h4>
              {items.length > 0 && renderRows(items)}
            </section>
          ))}
        </animated.div>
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
    </section>
  );
}

/* ───────────────────────── RunningNow ───────────────────────── */

export type RunningNowProps = {
  tasks: (InboxTask & { paused?: boolean; step?: number; total?: number })[];
  defaultOpen?: boolean;
  onPausedChange?: (id: string, paused: boolean) => void;
  onOpenTasks?: () => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

/** Background agent work at a glance for a header: "3 个运行中 · 2 个待你处理", opening to the list. */
export function RunningNow({ tasks, defaultOpen = false, onOpen, onPausedChange, onOpenTasks, locale = "zh", className }: RunningNowProps) {
  const [open, setOpen] = useState(defaultOpen);
  const reduced = useReducedMotion();
  const [panel, setPanel] = useState<HTMLDivElement | null>(null);
  const active = tasks.filter(task => task.status === "needs-you" || task.status === "running");
  useLayoutEffect(() => {
    if (!panel?.animate || reduced || !open) return;
    const entrance = panel.animate([
      { opacity: 0, transform: "translateY(-4px) scale(.98)" },
      { opacity: 1, transform: "none" },
    ], { duration: 180, easing: "cubic-bezier(.22,1,.36,1)" });
    return () => entrance.cancel();
  }, [open, reduced, panel]);
  const running = active.filter(task => task.status === "running" && !task.paused).length;
  const waiting = active.filter(task => task.status === "needs-you").length;
  const paused = active.length - running - waiting;
  if (!active.length) return null;

  const text = (zh: string, en: string) => pick(locale, zh, en);
  const heading = text("后台任务", "Background tasks");
  const runningLabel = text(`${running} 个运行中`, `${running} running`);
  const waitingLabel = text(`${waiting} 个待你处理`, `${waiting} ${waiting === 1 ? "needs" : "need"} you`);
  const pausedLabel = text(`${paused} 个暂停`, `${paused} paused`);
  const counts = [running && runningLabel, waiting && waitingLabel, paused && pausedLabel].filter(Boolean).join(", ");
  const item = "cursor-pointer rounded-md outline-none data-highlighted:bg-fg-grey-100 data-disabled:cursor-default focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-foreground motion-safe:transition-colors motion-safe:duration-[140ms]";
  const countLabel = (count: number, label: string) => (
    <span className="inline-flex items-center gap-1 overflow-hidden">
      <span key={count} className="font-medium tabular-nums motion-safe:animate-[forge-review-in_340ms_cubic-bezier(.22,1,.36,1)]">{count}</span>
      <span className={labelTracking(label)}>{label}</span>
    </span>
  );

  return (
    <div className={cn("relative inline-flex min-w-0", className)}>
      <MenuPrimitive.Root open={open} onOpenChange={setOpen} modal={false}>
        <MenuPrimitive.Trigger aria-label={heading + ": " + counts}
          className="inline-flex min-h-7 flex-wrap items-center justify-center gap-2 rounded-md bg-background pr-2 pl-2.5 text-xs leading-[18px] text-fg-grey-700 shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors motion-safe:duration-[140ms]">
          {running > 0 && <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full border-2 border-fg-black border-t-fg-grey-400 motion-safe:animate-spin" />{countLabel(running, text("个运行中", "running"))}</span>}
          {!running && !waiting && <span>{pausedLabel}</span>}
          {running > 0 && waiting > 0 && <span aria-hidden className="text-fg-grey-500">·</span>}
          {waiting > 0 && <span className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-fg-grey-700" />{countLabel(waiting, text("个待你处理", waiting === 1 ? "needs you" : "need you"))}</span>}
          <AltArrowDownLinear size={12} className={cn("motion-safe:transition-transform motion-safe:duration-200", open && "rotate-180")} aria-hidden />
        </MenuPrimitive.Trigger>
        <span role="status" className="sr-only">{counts}</span>
        <MenuPrimitive.Portal>
          <MenuPrimitive.Positioner side="bottom" align="end" sideOffset={2} collisionPadding={8} className="z-50 data-anchor-hidden:invisible">
            <MenuPrimitive.Popup ref={setPanel} aria-label={heading}
              className="forge-popup flex max-h-(--available-height) w-[340px] max-w-[calc(100vw-1rem)] flex-col overflow-y-auto rounded-[10px] bg-background p-1 text-[13px] leading-5 text-fg-black shadow-lg motion-safe:data-ending-style:opacity-0 motion-safe:data-ending-style:transition-opacity motion-safe:data-ending-style:duration-150 ring-1 ring-fg-grey-200">
              <div className="flex min-h-7 shrink-0 items-center gap-1.5 px-2 text-xs font-medium leading-[18px] text-fg-grey-700"><span className={labelTracking(heading)}>{heading}</span> <span className="tabular-nums">{active.length}</span></div>
              {active.map(task => {
                const needsYou = task.status === "needs-you";
                const stopped = !needsYou && task.paused;
                const action = stopped ? text("继续", "Resume") : text("暂停", "Pause");
                const state = needsYou ? text("待你处理", "Needs you") : stopped ? text("已暂停", "Paused") : text("运行中", "Running");
                const { step, total } = task;
                const hasSteps = step != null && total != null && total > 0 && Number.isFinite(step) && Number.isFinite(total);
                const steps = hasSteps ? `${step}/${total}` : undefined;
                const fraction = hasSteps ? Math.max(0, Math.min(1, step / total)) : 0;
                const label = [task.title, state, task.summary, steps].filter(Boolean).join(" · ");
                return (
                  <div key={task.id} className="flex min-h-[52px] shrink-0 items-center rounded-md pr-1.5 hover:bg-fg-grey-50 motion-safe:transition-colors motion-safe:duration-[140ms]">
                    <MenuPrimitive.Item disabled={!onOpen} aria-label={label} title={label} onClick={() => onOpen?.(task.id)}
                      className={cn(item, "flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 pr-1.5 pl-[9px]")}>
                      <svg aria-hidden viewBox="0 0 14 14" className={cn("size-3.5 shrink-0 -rotate-90 motion-safe:transition-colors motion-safe:duration-[400ms]", stopped ? "text-fg-grey-500" : needsYou ? "text-fg-grey-700" : "text-fg-black")}>
                        <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                        <circle className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.22,1,.36,1)]" cx="7" cy="7" r="2" fill="none" stroke="currentColor" strokeWidth="4" pathLength="1" strokeDasharray={`${fraction} 1`}/>
                      </svg>
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className={cn("truncate font-medium",labelTracking(task.title))}>{task.title}</span>
                        <span className="overflow-hidden text-xs leading-[18px] text-fg-grey-700">
                          <span key={label} className="block truncate motion-safe:animate-[forge-review-in_340ms_cubic-bezier(.22,1,.36,1)]">{[stopped && state, task.summary].filter(Boolean).join(" · ")}</span>
                        </span>
                      </span>
                      {needsYou ? <span className="shrink-0 rounded-[5px] bg-fg-grey-100 px-1.5 text-xs font-medium leading-[18px] text-fg-grey-800 motion-safe:animate-[forge-surface-in_260ms_cubic-bezier(.22,1,.36,1)]">{state}</span>
                        : steps ? <span className="shrink-0 text-xs leading-[18px] tabular-nums text-fg-grey-700">{steps}</span> : !stopped && <TaskClock task={task} locale={locale} />}
                    </MenuPrimitive.Item>
                    {needsYou && onOpen && <MenuPrimitive.Item aria-label={text("打开", "Open") + " " + task.title} onClick={() => onOpen(task.id)}
                      className={cn(item, "inline-flex h-7 shrink-0 items-center px-2 text-xs font-medium leading-[18px] shadow-xs ring-1 ring-inset ring-fg-grey-200 motion-safe:animate-[forge-surface-in_260ms_cubic-bezier(.22,1,.36,1)]")}>{text("打开", "Open")}</MenuPrimitive.Item>}
                    {!needsYou && onPausedChange && <MenuPrimitive.Item closeOnClick={false} title={action} aria-label={action + " " + task.title}
                      onClick={() => onPausedChange(task.id, !stopped)} className={cn(item, "ml-1.5 grid size-7 shrink-0 place-items-center text-fg-grey-600 hover:text-fg-black")}>
                      {stopped ? <PlayBoldDuotone size={14} aria-hidden /> : <PauseLinear size={14} aria-hidden />}
                    </MenuPrimitive.Item>}
                  </div>
                );
              })}
              {onOpenTasks && <div className="-mx-1 mt-1 shrink-0 border-t border-fg-grey-200 px-1 pt-1">
                <MenuPrimitive.Item onClick={onOpenTasks} className={cn(item, "flex min-h-8 items-center gap-2 pr-2 pl-[9px]")}>
                <ClipboardListBoldDuotone size={14} className="text-fg-grey-700" aria-hidden />{text("查看全部任务", "Open Tasks")}<AltArrowRightLinear className="ml-auto text-fg-grey-600" size={12} aria-hidden />
                </MenuPrimitive.Item>
              </div>}
            </MenuPrimitive.Popup>
          </MenuPrimitive.Positioner>
        </MenuPrimitive.Portal>
      </MenuPrimitive.Root>
    </div>
  );
}

/* ───────────────────────── AwaySummary ───────────────────────── */

export type AwayItem = {
  busy?: boolean;
  id: string;
  title: string;
  kind: "needs-you" | "failed" | "done";
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
};

export type AwaySummaryProps = {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** How long the user was away, in milliseconds. */
  awayFor: number;
  items: AwayItem[];
  /** Initially show this many items in priority order. */
  limit?: number;
  onDismiss?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

/** "While you were away": how long, what needs you first, what failed, and what got done. */
export function AwaySummary({ awayFor, items, collapsed, defaultCollapsed=false, onCollapsedChange, limit=5, onDismiss, locale = "zh", motion, size = "md", className }: AwaySummaryProps) {
  const [expanded, setExpanded] = useState(false);
  const groups = [
    { kind: "needs-you" as const, zh: "需要你处理", en: "Needs you" },
    { kind: "failed" as const, zh: "没做成", en: "Failed" },
    { kind: "done" as const, zh: "已完成", en: "Done" },
  ].map(group => ({ ...group, items: items.filter(item => item.kind === group.kind) })).filter(group => group.items.length);

  const shown = Math.max(1, Math.floor(limit ?? items.length));
  const [local,setLocal]=useState(defaultCollapsed);
  const closed=collapsed ?? local;
  const region=useRef<HTMLElement>(null);
  const returnTo=useRef<string|undefined>(undefined);
  const previous=useRef(closed);
  const lastIndex=useRef<number|undefined>(undefined);
  const pending=useRef<"fold"|"resume"|"more"|undefined>(undefined);
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const rows=groups.flatMap(g=>g.items).slice(0,expanded?items.length:shown);
  const duration=formatDuration(awayFor,locale);
  const heading=text("你离开了 ","You were away for ")+duration;
  const counts=groups.map(g=>text(g.zh+" "+g.items.length+" 项",g.items.length+" "+g.en)).join(" · ");
  const reduced=useReducedMotion(motion);
  const listId=useId();
  const more=expanded?text("收起","Show less"):text("再看 "+(items.length-shown)+" 项","Show "+(items.length-shown)+" more");
  const dismiss=text("知道了","Got it");
  const ease=[.32,.72,.24,1] as const;
  const before=useRef<number | undefined>(undefined);
  const changingRows=useRef(false);
  const measure=(rowsOnly=false)=>{changingRows.current=rowsOnly;before.current=region.current?.getBoundingClientRect().height;};
  useLayoutEffect(()=>{
    const root=region.current;
    const from=before.current;
    before.current=undefined;
    if(!root || !from || reduced || !root.animate)return;
    const to=root.getBoundingClientRect().height;
    if(from===to)return;
    const transition=root.animate([{height:from+"px",overflow:"clip"},{height:to+"px",overflow:"clip"}],
      {duration: changingRows.current ? 380 : 320,easing:"cubic-bezier(.32,.72,.24,1)"});
    return ()=>transition.cancel();
  },[closed,expanded,reduced]);
  const toggle=(next:boolean)=>{
    measure();
    pending.current=next?"fold":"resume";
    setLocal(next);
    onCollapsedChange?.(next);
    if(next)onDismiss?.();
  };
  useLayoutEffect(()=>{
    const root=region.current;
    if(!root)return;
    const actions=Array.from(root.querySelectorAll<HTMLButtonElement>("[data-away-action]"));
    const changed=previous.current!==closed;
    previous.current=closed;
    const missing=lastIndex.current!==undefined && !actions.some(b=>b.dataset.awayAction===returnTo.current);
    const target=pending.current ?? (changed ? closed?"fold":"resume" : missing && !closed && document.activeElement===document.body?"removed":undefined);
    pending.current=undefined;
    if(!target)return;
    const next=target==="removed" ? actions.find(b=>Number(b.dataset.index)>=(lastIndex.current ?? 0)) ?? actions.at(-1) :
      target==="more" ? actions.find(b=>Number(b.dataset.index)>=shown) ?? root.querySelector<HTMLButtonElement>("[data-away-more]") :
      target==="resume" ? actions.find(b=>b.dataset.awayAction===returnTo.current) ?? actions[0] : undefined;
    if(next?.dataset.awayAction!==undefined){
      returnTo.current=next.dataset.awayAction;
      lastIndex.current=Number(next.dataset.index);
    }else lastIndex.current=undefined;
    (next ?? root.querySelector<HTMLButtonElement>("[data-away-toggle]"))?.focus();
  },[closed,expanded,shown,items]);
  const dot={"needs-you":"bg-fg-yellow-500",failed:"bg-fg-red",done:"bg-foreground"};
  return <section ref={region} data-motion={reduced?"none":"auto"} aria-label={text("离开期间","While you were away")} className={cn("@container mx-auto w-full min-w-0 max-w-[600px] text-fg-black",size==="sm"?"text-xs":"text-[13px]",reduced && "[&_*]:animate-none! [&_*]:transition-none!",className)}
    onKeyDown={e=>{if(e.key==="Escape" && !closed){e.stopPropagation();toggle(true);}}}>
    <span className="sr-only" aria-live="polite">{counts}</span>
    {closed ? <div className="flex h-7 items-center gap-2 text-xs text-fg-grey-700 motion-safe:animate-[forge-loading-enter_220ms_ease-out]">
      <span className="h-px flex-1 bg-fg-grey-200"/>
      <button data-away-toggle type="button" aria-expanded={false} className="inline-flex h-7 min-w-0 items-center gap-1.5 rounded-md pr-2 pl-2.5 transition-colors duration-[140ms] hover:bg-fg-grey-100" onClick={()=>toggle(false)}>
        <span className="truncate">{heading} · {items.length}{text(" 项"," updates")}</span>
        <AltArrowDownLinear size={12} className="shrink-0"/>
      </button>
      <span className="h-px flex-1 bg-fg-grey-200"/>
    </div> :
    <div className="rounded-xl bg-background shadow-xs ring-1 ring-fg-grey-200 motion-safe:animate-[forge-loading-enter_220ms_ease-out]">
      <header className="flex min-h-10 flex-col justify-center gap-1 border-b border-fg-grey-200 px-3.5 py-2 @[460px]:flex-row @[460px]:items-center @[460px]:justify-between">
        <h3 aria-label={heading} className="truncate leading-5 font-medium"><span className={labelTracking(text("你离开了","You were away for"))}>{text("你离开了","You were away for")}</span><span aria-hidden className="text-fg-grey-600"> · </span><span className="font-normal text-fg-grey-600">{duration}</span></h3>
        <div className="flex flex-wrap gap-1.5 text-xs text-fg-grey-600">{groups.map((g,i)=><span key={g.kind} className="inline-flex items-center gap-1.5">
          {i>0 && <span aria-hidden className="text-fg-grey-400">·</span>}
          <i aria-hidden className={cn("size-1.5 rounded-full",dot[g.kind])}/>
          <animated.span key={g.items.length} initial={reduced ? false : {opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:reduced ? 0 : .32,ease}}>
            {g.items.length} {text(g.kind==="needs-you"?"待处理":g.kind==="failed"?"失败":"已完成",g.en)}
          </animated.span>
        </span>)}</div>
      </header>
      <ul id={listId} className="p-1">
        {rows.map((item,i)=>{
          const needs=item.kind==="needs-you";
          const failed=item.kind==="failed";
          const action=item.actionLabel ?? (needs?text("去处理","Decide"):failed?text("重试","Retry"):text("查看","Open"));
          return <li key={item.id} className={cn("flex h-12 min-w-0 items-center gap-2.5 rounded-lg pr-2 pl-2.5 transition-colors duration-[140ms] hover:bg-fg-grey-50",
            i>=shown && "motion-safe:animate-[forge-loading-enter_260ms_ease-out]")}>
            <animated.span key={item.kind} aria-hidden initial={reduced ? false : {opacity:0,scale:.4}}
              animate={reduced ? {opacity:1,scale:1} : {opacity:1,scale:[.4,1.12,1]}}
              transition={{duration:reduced ? 0 : .36,ease,scale:{duration:reduced ? 0 : .36,times:[0,.6,1],ease}}}
              className={cn("grid size-3.5 shrink-0 place-items-center",item.detail && "mt-[7px] self-start")}>
              {needs ? <span className="relative grid size-3 place-items-center rounded-full border-2 border-fg-yellow-600">
                {!reduced && <animated.span className="absolute -inset-0.5 rounded-full bg-fg-yellow-500" initial={{opacity:.35,scale:1}}
                  animate={{opacity:[.35,0,0],scale:[1,1.6,1.6]}} transition={{duration:2.4,times:[0,.7,1],ease:"easeOut",repeat:Infinity}}/>}
                <span className="size-1 rounded-full bg-fg-yellow-600"/>
              </span> :
                <svg width="14" height="14" viewBox="0 0 14 14" className={failed?"text-fg-red":"text-foreground"}>
                  <circle cx="7" cy="7" r="6" fill="currentColor"/>
                  <path d={failed?"M7 4v3.5M7 10v.05":"M4.3 7.1 6.2 9 10 5.2"} fill="none"
                    pathLength={1} strokeDasharray={failed ? undefined : 1}
                    className={cn("stroke-background",!failed && !reduced && "motion-safe:animate-[forge-evidence-line_360ms_ease-out_120ms_both]")}
                    strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>}
            </animated.span>
            <div className="min-w-0 flex-1">
              <span className={cn("block truncate leading-5 font-medium",labelTracking(item.title))} title={item.title}>{item.title}</span>
              <span className="sr-only">{needs?text("待处理","Needs you"):failed?text("失败","Failed"):text("已完成","Done")}</span>
              {item.detail && <span key={item.detail} className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-600 motion-safe:animate-[forge-loading-enter_320ms_ease-out]" title={item.detail}>{item.detail}</span>}
            </div>
            {item.onAction && <button type="button" data-away-action={item.id} data-index={i}
              title={action} aria-busy={item.busy} aria-disabled={item.busy} aria-label={action+" · "+item.title}
              onFocus={()=>{returnTo.current=item.id;lastIndex.current=i;}} onClick={()=>{returnTo.current=item.id;lastIndex.current=i;if(!item.busy)item.onAction?.();}}
              className={cn("h-[26px] min-w-[min(56px,40%)] max-w-[40%] truncate rounded-md px-2.5 text-xs font-medium transition-[background-color,color,box-shadow] duration-[140ms] hover:bg-fg-grey-100 pointer-coarse:h-9",labelTracking(action),needs?"shadow-xs ring-1 ring-fg-grey-200":"text-fg-grey-700")}>
              {item.busy && <Spinner size={12}/>}{action}
            </button>}
          </li>;
        })}
      </ul>
      <footer className="flex min-h-[38px] flex-wrap items-center justify-between gap-1 border-t border-fg-grey-200 px-1.5 text-xs text-fg-grey-700">
        {items.length>shown && <button type="button" aria-expanded={expanded} aria-controls={listId} data-away-more className={cn("inline-flex h-7 items-center gap-1 rounded-md px-2 transition-colors duration-[140ms] hover:bg-fg-grey-100 hover:text-fg-black",labelTracking(more))} onClick={()=>{
          if(!expanded)pending.current="more";
          measure(true);
          setExpanded(!expanded);
        }}>{more}<AltArrowDownLinear size={12} className={cn("motion-safe:transition-transform motion-safe:duration-[260ms]",expanded && "rotate-180")}/></button>}
        <button type="button" className={cn("ml-auto inline-flex h-7 items-center gap-1.5 rounded-md pr-2.5 pl-2 transition-colors duration-[140ms] hover:bg-fg-grey-100 hover:text-fg-black",labelTracking(dismiss))} data-away-toggle aria-controls={listId} aria-expanded onClick={()=>toggle(true)}>
          <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path d="M2 7l3 3 6-7"/></svg>{dismiss}
        </button>
      </footer>
    </div>}
  </section>;
}

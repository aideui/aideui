"use client";

import { useId, type ReactNode } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import type { MotionPreference } from "../../../lib/motion";
import { FileTextLinear, StarLinear, PauseLinear, PlayBoldDuotone, RefreshLinear } from "../../../icons";
import { Spinner } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatTokens, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RelayTask = {
  id: string;
  label: string;
  tokens: number;
  source?: string;
  icon?: ReactNode;
  kind?: "web" | "reviews" | "table" | "file";
  tag?: string;
  tagTone?: "neutral" | "violet" | "cyan";
};

function TokenIcon() {
  return <svg aria-hidden className="size-3" fill="none" stroke="currentColor" viewBox="0 0 12 12">
    <ellipse cx="6" cy="3" rx="3.5" ry="1.5" /><path d="M2.5 3v6a3.5 1.5 0 0 0 7 0V3M2.5 6a3.5 1.5 0 0 0 7 0" />
  </svg>;
}

function SourceIcon({ kind }: RelayTask) {
  if (kind === "reviews") return <StarLinear size={12} />;
  if (kind === "table") return <svg className="size-3" fill="none" stroke="currentColor" viewBox="0 0 12 12">
    <rect x="1" y="1" width="10" height="10" rx="2" /><path d="M1 4h10M1 7.5h10M4 4v7" />
  </svg>;
  if (kind === "web") return <svg className="size-3" fill="none" stroke="currentColor" viewBox="0 0 12 12">
    <circle cx="6" cy="6" r="5" /><ellipse cx="6" cy="6" rx="2" ry="5" /><path d="M1 6h10" />
  </svg>;
  return <FileTextLinear size={12} />;
}

function tokens(n: number) {
  return formatTokens(n).replace("K", "k");
}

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
  model?: string;
  initialTokens?: number;
  noteTokens?: number;
  /** Hold back the note while the outgoing agent writes it. */
  writingNote?: boolean;
  /** The receiving instance can read the note before accepting ownership. */
  readingNote?: boolean;
  /** Live context usage, including work in progress. */
  usage?: readonly [number, number];
  warnAt?: number;
  motion?: MotionPreference;
  paused?: boolean;
  onTogglePause?: () => void;
  onReplay?: () => void;
  locale?: AgentLocale;
  className?: string;
};

/** A two-instance handoff. A task belongs to exactly one queue at a time. */
export function ContextRelay({ tasks, completed, splitAt, limit, note, transferred, agent, model, initialTokens = 0, noteTokens = 0, writingNote, readingNote, usage, warnAt = .8, motion: preference = "auto", paused, onTogglePause, onReplay, locale = "zh", className }: ContextRelayProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const split = Math.min(tasks.length, Math.max(0, Math.floor(splitAt)));
  const count = Math.max(0, Math.min(transferred ? tasks.length : split, Math.floor(completed)));
  const handoff = split < tasks.length && count >= split;
  const received = handoff && transferred;
  const moving = handoff && !received;
  const group = useId();
  const prefersReduced = useReducedMotion();
  const animate = !paused && !prefersReduced && preference !== "none";
  const reading = handoff && readingNote && count === split;
  const showNote = received || (moving && !writingNote);
  const threshold = Math.max(0, Math.min(1, warnAt)) * 100;
  const finished = count === tasks.length;
  const agentName = agent ?? t("调研助手", "Researcher");
  const queueLabel = t("任务队列", "Task queue");
  const noteLabel = t("交接说明", "Handoff note");
  const handoffLabel = t("交接", "Handoff");
  const doneLabel = t("完成", "Done");
  const column = (second: boolean) => {
    const start = second ? split : 0;
    const list = second ? (received ? tasks.slice(split) : []) : (received ? tasks.slice(0, split) : tasks);
    const idle = second && moving && reading;
    const waiting = second && !received && !idle;
    const retired = !second && received;
    const base = second ? (waiting ? 0 : noteTokens) : initialTokens;
    const used = usage?.[second ? 1 : 0] ?? base + list.slice(0, Math.max(0, count - start)).reduce((sum, task) => sum + Math.max(0, task.tokens), 0);
    const percent = limit > 0 ? Math.min(100, Math.round(used / limit * 100)) : 0;
    const name = agentName + (second ? " #2" : " #1");
    const activeLane = !idle && !waiting && !retired && !finished && !paused;
    const status = idle ? t("待命", "Idle") : retired ? t("已交接", "Retired") : finished ? t("完成", "Done") : paused ? t("已暂停", "Paused") : moving ? t("交接中", "Handing off") : t("处理中", "Working");
    const remaining = Math.max(0, list.length - Math.max(0, count - start));
    const activity = retired ? t("上下文已满，任务已交接", "Context full – handed off") : moving && !second ? t("正在整理交接说明", "Writing handoff note") : reading ? t("正在阅读交接说明", "Reading the handoff note") : finished ? t("全部完成", "Complete") : tasks[count]?.label;
    const last = retired ? t("已将 " + (tasks.length - split) + " 项任务移交给 ", "Handed " + (tasks.length - split) + " tasks to ") + agentName + " #2"
      : second && reading ? t("接收自 ", "From ") + agentName + " #1"
      : moving && reading ? t("正在移交 " + (tasks.length - split) + " 项任务", "Passing " + (tasks.length - split) + " tasks on")
      : moving ? tasks[count - 1]?.label : tasks[count]?.label ?? tasks[count-1]?.label ?? t("准备开始", "Starting");
    const meter = tokens(used) + " / " + tokens(limit);
    const warning = !retired && percent >= threshold;
    const meterColor = warning ? percent >= 95 ? "text-fg-red" : "text-fg-yellow-800" : "text-fg-grey-700";
    return <section aria-label={waiting ? name : [name, model, status, meter].filter(Boolean).join(", ")} className="min-w-0">
      {waiting ? <div className="grid min-h-[124px] place-items-center rounded-lg bg-fg-grey-50 px-3 text-center text-fg-grey-700 shadow-inner">
        {t("新实例将在上下文满时接手", "Fresh instance – starts when the context runs full")}
      </div> : <div className={cn("min-h-[124px] rounded-lg bg-background px-2.5 py-[9px] shadow-sm ring-1 ring-fg-grey-200", animate && "motion-safe:transition-colors motion-safe:duration-[400ms]", retired && "bg-fg-grey-50")}>
        <div className="flex min-h-9 items-center gap-2">
          <span aria-hidden className="grid size-[22px] shrink-0 grid-cols-3 gap-0.5 rounded-md p-[5px] shadow-sm ring-1 ring-fg-grey-200">
            {Array.from({ length: 9 }, (_, i) => <i key={i} className={cn("rounded-[1px] bg-foreground", animate && activeLane && "motion-safe:animate-pulse")}
              style={{ animationDelay: -(i * 173) + "ms", opacity: [.9,.6,.4,.5,1,.75,.8,.4,.6][i] }} />)}
          </span>
          <div className="min-w-0 flex-1">
            <p title={name} className="truncate text-[13px] leading-4 font-medium"><span className={labelTracking(agentName)}>{agentName}</span>{second ? " #2" : " #1"}</p>
            {model && <p title={model} className="mt-0.5 truncate text-xs leading-[18px] text-fg-grey-700">{model.startsWith("Claude") && <span aria-hidden className="mr-1 text-fg-yellow-800">✳</span>}{model}</p>}
          </div>
          <span className={cn("inline-flex shrink-0 items-center gap-1 self-start rounded px-1.5 text-xs leading-[18px]", labelTracking(status),
            activeLane && moving ? "bg-fg-yellow-50 text-fg-yellow-800" : activeLane ? "bg-fg-grey-100 text-fg-black" : "bg-fg-grey-100 text-fg-grey-700")}>
            {activeLane ? <Spinner size={10} className={!animate ? "animate-none" : undefined} /> : retired || finished ? <span aria-hidden>✓</span> : null}{status}</span>
        </div>
        <p title={activity} className={cn("mt-1.5 truncate leading-[18px]", moving && activeLane ? "text-fg-yellow-800" : "text-fg-grey-700", animate && activeLane && "forge-text-shimmer [animation-duration:2s]!")}>{activity}</p>
        <div className={cn("mt-1.5 flex items-center gap-2 text-xs leading-4 tabular-nums", meterColor, animate && "motion-safe:transition-colors motion-safe:duration-300")}>
          <div role="progressbar" aria-label={name} aria-valuenow={percent} aria-valuetext={meter} className="relative h-[3px] flex-1 rounded-full bg-fg-grey-100">
            <i className="absolute -top-0.5 z-10 h-1.5 w-px bg-fg-grey-500" style={{ left: threshold + "%" }} />
            <div className={cn("h-full rounded-full", animate && "motion-safe:transition-[width,background-color] motion-safe:duration-500", retired ? "bg-fg-grey-400" : percent >= 95 ? "bg-fg-red-600" : percent >= threshold ? "bg-fg-yellow-600" : "bg-foreground")} style={{ width: percent + "%" }} />
          </div>
          {meter}
        </div>
        <p title={last} className="mt-1.5 truncate text-xs leading-[18px] text-fg-grey-700">↳ {last}</p>
      </div>}
      <div className="relative isolate mt-2.5 min-h-16 rounded-[14px] px-1 pb-1 before:absolute before:inset-0 before:-z-10 before:rounded-[14px] before:bg-fg-grey-100/70 @[520px]:h-[var(--relay-queue-height,441px)] @[520px]:overflow-y-auto @[520px]:overscroll-contain @[520px]:before:mask-b-from-55%">
        <div className="grid h-7 grid-cols-[1fr_auto_1fr] items-center px-1.5 text-xs leading-5 text-fg-grey-700">
          <svg aria-hidden className="size-3" stroke="currentColor" viewBox="0 0 12 12"><path d="M1 3h1m1 0h8M1 6h1m1 0h8M1 9h1m1 0h8" /></svg>
          <span className={labelTracking(queueLabel)}>{queueLabel}</span><span className="min-w-[18px] justify-self-end rounded-md bg-foreground/5 px-1 text-center leading-[18px] tabular-nums">{remaining}</span>
        </div>
        {second && showNote && <details className={cn(
          "group mb-1 rounded-[10px] bg-fg-grey-50 px-2.5 py-2 ring-1 ring-fg-grey-300",
          animate && "motion-safe:transition-[opacity,translate] motion-safe:duration-[350ms] starting:-translate-y-3 starting:opacity-0",
        )}>
          <summary title={note} className="cursor-pointer list-none rounded focus-visible:outline-2 focus-visible:outline-foreground">
            <span className={cn("flex items-center justify-between font-medium leading-[18px]", labelTracking(noteLabel))}>
              {noteLabel}
              <svg aria-hidden className={cn("size-3 shrink-0 text-fg-grey-700 group-open:rotate-180", animate && "motion-safe:transition-transform motion-safe:duration-200")} fill="none" stroke="currentColor" viewBox="0 0 12 12"><path d="m2 4 4 4 4-4" /></svg>
            </span>
            <span className="my-0.5 block truncate leading-[18px] group-open:whitespace-normal">{note}</span>
            <span className="flex items-center gap-1 leading-[18px] text-fg-grey-700">
              <FileTextLinear size={12} className="shrink-0" />
              <span className="min-w-0 truncate" title={agentName + " #1"}>{t("来自 ", "From ")}{agentName} #1</span>
              <span className="ml-auto inline-flex shrink-0 items-center gap-1 tabular-nums"><TokenIcon />{tokens(noteTokens)}</span>
            </span>
          </summary>
        </details>}
        <ol aria-label={name + " · " + queueLabel} className="space-y-1">{list.map((task, i) => {
          const done = i + start < count;
          const active = i + start === count && !moving && !reading;
          // Drop any in-flight layout transform when pausing, even if animation frames are suspended.
          return <motion.li key={animate ? task.id : "still:" + task.id} layoutId={animate ? task.id : undefined}
            transition={{ layout: { duration: animate ? .66 : 0, delay: second && animate ? Math.min(i, 5) * .12 : 0, ease: [.22, .8, .32, 1] } }}
            aria-current={active ? "step" : undefined}
            className="relative">
            <motion.div className={cn("min-h-[74px] rounded-[10px] bg-background px-2.5 py-2 shadow-sm ring-1 ring-fg-grey-200", done && "bg-fg-grey-50", animate && "motion-safe:transition-colors motion-safe:duration-300")}
              initial={second && animate && reading ? { y: 0 } : false}
              animate={{ y: second && animate && reading ? [0, -22, 0] : 0 }}
              transition={{ duration: animate ? .66 : 0, delay: animate ? Math.min(i, 5) * .12 : 0 }}>
              <p className={cn("text-xs leading-[18px] font-medium", done && "text-fg-grey-800")} title={task.label}>{task.label}</p>
              <p className="my-0.5 flex min-h-[18px] items-center gap-[5px] text-xs leading-[18px] text-fg-grey-700">
                {task.source && <><span aria-hidden className="shrink-0">{task.icon ?? <SourceIcon {...task} />}</span><span title={task.source} className="min-w-0">{task.source}</span></>}</p>
              <div className="flex items-center gap-1 text-xs leading-[18px]">
                {done ? <span className={cn("shrink-0 rounded-md bg-fg-green-50 px-1.5 text-fg-green-700", labelTracking(doneLabel))}><span aria-hidden>✓ </span>{doneLabel}</span>
                  : active ? <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-md bg-fg-grey-100 px-1.5 text-fg-black", labelTracking(status))}>{!paused && <Spinner size={10} className={!animate ? "animate-none" : undefined} />}{status}</span>
                  : <span className="sr-only">{t("等待", "Queued")}</span>}
                {task.tag && <span title={task.tag} className={cn("truncate rounded-md px-1.5", labelTracking(task.tag), task.tagTone === "violet" ? "bg-fg-violet-50 text-fg-violet-700" : task.tagTone === "cyan" ? "bg-fg-cyan-50 text-fg-cyan-800" : "bg-fg-grey-100 text-fg-grey-700")}>{task.tag}</span>}
                <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-fg-grey-700 tabular-nums"><TokenIcon />{tokens(task.tokens)}</span>
              </div>
            </motion.div>
          </motion.li>;
        })}</ol>
      </div>
    </section>;
  };
  return <div data-motion={preference} className={cn("@container relative w-full max-w-[720px] text-xs leading-[18px] text-fg-black [overflow-wrap:anywhere]", className)}>
    <span role="status" className="sr-only">{count}/{tasks.length} · {moving ? t("正在交接", "Handing off") : reading ? t("已交接，正在阅读交接说明", "Transferred, reading the handoff note") : finished ? t("全部完成", "Complete") : paused ? t("暂停", "Paused") : t("处理中", "Working")}</span>
    <LayoutGroup id={group}>
      <div className="grid grid-cols-1 @[520px]:grid-cols-[1fr_88px_1fr]">
        {column(false)}
        <div aria-hidden className="flex h-16 items-center justify-center @[520px]:h-[124px]">
          <div className="relative flex h-full w-px items-center justify-center bg-fg-grey-300 @[520px]:h-px @[520px]:w-full">
            <span className={cn("absolute inset-0 origin-top bg-foreground @[520px]:origin-left", animate && "motion-safe:transition-transform motion-safe:duration-[760ms]", !handoff && "scale-y-0 @[520px]:scale-x-0 @[520px]:scale-y-100")} />
            <i className={cn("absolute top-0 size-1.5 -translate-y-1/2 rounded-full border bg-background @[520px]:top-1/2 @[520px]:left-0 @[520px]:-translate-x-1/2", handoff ? "border-fg-black" : "border-fg-grey-300")} />
            <i className={cn("absolute bottom-0 size-1.5 translate-y-1/2 rounded-full border bg-background @[520px]:right-0 @[520px]:bottom-1/2 @[520px]:translate-x-1/2", handoff ? "border-fg-black" : "border-fg-grey-300", animate && "motion-safe:delay-500 motion-safe:transition-colors motion-safe:duration-300")} />
            {animate && moving && <i className="absolute size-1.5 -translate-1/2 rounded-full bg-foreground ring-2 ring-background motion-safe:animate-[forge-value-down_1.1s_ease-in-out_infinite] @[520px]:motion-safe:animate-[forge-value-right_1.1s_ease-in-out_infinite]" />}
            <span className={cn("relative min-w-14 shrink-0 rounded-md px-2 text-center text-xs leading-5", labelTracking(handoffLabel), handoff ? "bg-foreground text-background" : "bg-fg-grey-100 text-fg-grey-700", animate && "motion-safe:delay-200 motion-safe:transition-colors motion-safe:duration-[360ms]")}>{handoffLabel}</span>
          </div>
        </div>
        {column(true)}
      </div>
    </LayoutGroup>
    {(finished ? onReplay : onTogglePause) && <button type="button"
      title={finished ? t("重新演示", "Replay") : paused ? t("继续演示", "Resume") : t("暂停演示", "Pause")}
      className="mt-2 ml-auto grid size-7 cursor-pointer place-items-center rounded-lg bg-background text-fg-grey-700 shadow-sm ring-1 ring-fg-grey-200 hover:text-fg-black focus-visible:outline-2 @[520px]:absolute @[520px]:bottom-2 @[520px]:left-1/2 @[520px]:-translate-x-1/2"
      onClick={finished ? onReplay : onTogglePause}>
      {finished ? <RefreshLinear size={14} /> : paused ? <PlayBoldDuotone size={14} /> : <PauseLinear size={14} />}
      <span className="sr-only">{finished ? t("重新演示", "Replay") : paused ? t("继续演示", "Resume") : t("暂停演示", "Pause")}</span>
    </button>}
  </div>;
}

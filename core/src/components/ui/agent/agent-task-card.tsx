"use client";

import { Menu } from "@base-ui/react/menu";
import { LayoutGroup, motion } from "motion/react";
import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ClockCircleLinear, MenuDotsLinear, RefreshLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { AgentMark } from "./agent-mark";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentTaskStep = {
  id: string;
  label: string;
  done?: boolean;
  working?: boolean;
  /** Fraction of this working step completed, between zero and one. */
  progress?: number;
  activity?: ReactNode[];
  agent?: string;
  /** Reason for retrying. A retry branches the steps below it. */
  retry?: string;
  retries?: number;
};

export type AgentTaskMember = { id: string; name: string; color?: string; logo?: ReactNode };

export type AgentTaskCardProps = {
  title: string;
  icon?: ReactNode;
  color?: string;
  subtasks: AgentTaskStep[];
  agents?: AgentTaskMember[];
  priority?: "urgent" | "high" | "medium" | "low";
  /** Elapsed seconds. Omit to show status instead. */
  runtime?: number;
  status?: "todo" | "in-progress" | "in-review" | "done";
  menu?: { id: string; label: string; danger?: boolean; onSelect?: () => void }[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const transition = { duration: .46, ease: [0.22, 1, 0.36, 1] as const };
const nonnegative = (n = 0) => Number.isFinite(n) ? Math.max(0, n) : 0;

function subscribe(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

function Activity({ step, animate }: { step: AgentTaskStep; animate: boolean }) {
  const [index, setIndex] = useState(0);
  const count = step.activity?.length ?? 0;
  useEffect(() => {
    if (!animate || count < 2) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % count), 2200);
    return () => clearInterval(timer);
  }, [animate, count]);
  return <motion.span dir="auto" key={index} className={cn("min-w-0 flex-1 truncate", animate && "motion-safe:animate-[forge-shimmer_2200ms_linear_infinite] bg-[linear-gradient(105deg,var(--fg-black)_35%,var(--fg-grey-600)_50%,var(--fg-black)_65%)] bg-[length:220%_100%] bg-clip-text text-transparent forced-colors:text-current")}
    initial={animate ? { opacity: 0, y: 3, filter: "blur(3px)" } : false}
    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: animate ? .28 : 0, ease:[.32,.72,0,1] }}>
    {count ? step.activity?.[index % count] : step.label}
  </motion.span>;
}

function Mark({ agent }: { agent: AgentTaskMember }) {
  return <span aria-hidden className="grid size-3.5 shrink-0 place-items-center [&>svg]:size-3.5" style={{ color: agent.color }}>
    {agent.logo ?? <AgentMark />}
  </span>;
}

export function AgentTaskCard({ title, icon, color = "var(--fg-black)", subtasks, agents = [], priority = "medium", runtime,
  status = "todo", menu, open, defaultOpen = false, onOpenChange, locale = "zh", motion: preference, className }: AgentTaskCardProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [internal, setInternal] = useState(defaultOpen);
  const expanded = open ?? internal;
  const [menuOpen, setMenuOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const visible = useSyncExternalStore(subscribe, () => document.visibilityState === "visible", () => false);
  const reduced = useReducedMotion(preference);
  const animate = visible && !reduced;
  const card = useRef<HTMLDivElement>(null);
  const lastHeight = useRef(0);
  // The detail unmounts on collapse. Keep the last painted height, including
  // intermediate frames when a user reverses the transition.
  useLayoutEffect(() => {
    const node = card.current;
    if (!node || !animate || typeof ResizeObserver === "undefined" || !node.animate) {
      lastHeight.current = 0;
      return;
    }
    const from = lastHeight.current;
    const to = node.offsetHeight;
    const observer = new ResizeObserver(() => { lastHeight.current = node.offsetHeight; });
    observer.observe(node);
    const fold = from && from !== to ? node.animate(
      [{ height: from + "px" }, { height: to + "px" }],
      { duration: transition.duration * 1000, easing: "cubic-bezier(" + transition.ease.join(",") + ")" },
    ) : undefined;
    return () => {
      observer.disconnect();
      fold?.cancel();
    };
  }, [animate, expanded]);
  const shared = (key: string) => animate ? { layoutId: key, transition } : {};
  const change = (next: boolean) => {
    if (!next) setMenuOpen(false);
    setInternal(next);
    onOpenChange?.(next);
    button.current?.focus({ preventScroll: true });
  };
  const completed = subtasks.reduce((sum, step) => sum + (step.done ? 1 : step.working ? Math.min(1, nonnegative(step.progress)) : 0), 0);
  const percent = subtasks.length ? (completed === subtasks.length ? 100 : Math.min(99, Math.round(100 * completed / subtasks.length))) : 0;
  const progressName = t("任务进度 ", "Task progress ") + percent + "%" + t("，已完成 ", ", completed ") + subtasks.filter(step => step.done).length + "/" + subtasks.length;
  const priorityLabel = t("优先级", "Priority");
  const timeLabel = runtime === undefined ? t("状态", "Status") : t("运行时长", "Runtime");
  const level = { low: 1, medium: 2, high: 3, urgent: 4 }[priority];
  const urgency = [t("低", "Low"), t("中", "Medium"), t("高", "High"), t("紧急", "Urgent")][level - 1];
  const seconds = Math.floor(nonnegative(runtime));
  const elapsed = runtime === undefined ? {
    todo: t("待处理", "To do"), "in-progress": t("进行中", "In progress"), "in-review": t("审核中", "In review"), done: t("已完成", "Done"),
  }[status] : (seconds >= 60 ? Math.floor(seconds / 60) + t(" 分 ", " min ") : "") + seconds % 60 + t(" 秒", " s");
  const priorityMark = <motion.span {...shared("priority")} aria-hidden className={cn("flex size-4 shrink-0 items-end justify-center gap-px py-0.5",
    ["text-fg-grey-700", "text-fg-black", "text-fg-yellow-700", "text-fg-red-600"][level - 1])}>
    {[1, 2, 3, 4].map(i => <i key={i} className={cn("w-0.5 rounded-full bg-current", i > level && "opacity-20")} style={{ height: i * 3 }} />)}
  </motion.span>;
  const clock = <motion.span aria-hidden {...shared("clock")} className="shrink-0 text-fg-black"><ClockCircleLinear size={16} /></motion.span>;
  const heading = <>
    <motion.span {...shared("icon")} aria-hidden className="grid size-6 shrink-0 place-items-center rounded-[7px]"
      style={{ color, background: "color-mix(in srgb, currentColor 12%, transparent)" }}>
      {icon ?? <svg viewBox="0 0 16 16" className="size-4" fill="currentColor"><path fillRule="evenodd" d="M8 1 14 4.5v7L8 15l-6-3.5v-7ZM8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4" /></svg>}
    </motion.span>
    <motion.span {...shared("title")} className={cn("min-w-0 flex-1 truncate text-start font-medium",labelTracking(title))}>{title}</motion.span>
  </>;
  const progress = <motion.span {...shared("progress")} role="img" aria-label={progressName} className="flex shrink-0 items-center gap-2 text-xs tabular-nums text-fg-grey-700">
    <span className="h-1.5 w-16 overflow-hidden rounded-full bg-fg-grey-100">
      <span className={cn("block h-full overflow-hidden rounded-full", animate && "transition-[width] duration-[600ms]")} style={{ width: percent + "%", background: "linear-gradient(to right,var(--fg-red-500),var(--fg-yellow-500),var(--fg-green-600))", backgroundSize: (10000 / Math.max(1, percent)) + "% 100%" }}>
        {animate && percent < 100 && <span className="block size-full animate-[forge-shimmer_1600ms_ease-in-out_infinite] bg-[linear-gradient(110deg,transparent_45%,white_50%,transparent_55%)] bg-[length:200%_100%] opacity-35" />}
      </span>
    </span>
    <span className="min-w-[30px] text-end">{percent}%</span>
  </motion.span>;
  const people = (expanded ? agents : agents.slice(0, 3)).map(agent =>
    <motion.span key={agent.id} {...shared("agent-" + agent.id)} className={cn("flex min-w-0 items-center justify-center rounded-full",
      expanded ? "h-[26px] max-w-full gap-1.5 rounded-md bg-fg-grey-100 ps-2 pe-2.5 [&_svg]:size-[15px]" : "size-6 bg-background ring-1 ring-fg-grey-200")}>
      <Mark agent={agent} />{expanded && <span className={cn("truncate",labelTracking(agent.name))}>{agent.name}</span>}
    </motion.span>);
  const toggleName = expanded ? [title, t("收起详情", "Hide details")] : [title, percent + "%", urgency, elapsed, ...agents.map(a => a.name), t("展开详情", "Show details")];
  const branch = subtasks.findIndex(step => step.retry || nonnegative(step.retries) > 0);
  return <LayoutGroup id={id}>
    <div ref={card} role="group" aria-label={title} data-motion={animate ? "auto" : "none"}
      className={cn("w-full max-w-[380px] overflow-clip rounded-2xl bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200", animate && "transition-shadow duration-200 hover:shadow-md", className)}
      onKeyDown={event => {
        if (event.key === "Escape" && expanded && !menuOpen && !event.defaultPrevented && event.currentTarget.contains(event.target as Node)) {
          event.preventDefault();
          change(false);
        }
      }}>
      <div className={cn("relative flex items-center", expanded && "h-[50px] gap-2.5 px-3 pb-0.5")}>
        <button ref={button} type="button" aria-label={toggleName.join(" · ")} aria-expanded={expanded} aria-controls={expanded ? id + "-steps" : undefined} onClick={() => change(!expanded)}
          className={cn("min-w-0 flex-1 cursor-pointer rounded-lg text-start focus-visible:outline-2 focus-visible:outline-foreground",
            expanded ? "flex items-center gap-2.5" : "grid h-[79px] gap-2 rounded-2xl px-3 py-3")}>
          {expanded ? heading : <>
            <span className={cn("flex min-w-0 items-center gap-2.5", !!menu?.length && "pe-7")}>{heading}{progress}</span>
            <span className="flex min-w-0 items-center gap-1.5 text-fg-grey-700">
              {priorityMark}<span className={labelTracking(urgency)}>{urgency}</span><span className="ms-1.5 flex min-w-0 items-center gap-1.5">{clock}<span className="truncate">{elapsed}</span></span>
              <span className="ms-auto flex shrink-0 -space-x-1.5 rtl:space-x-reverse">{people}</span>
            </span>
          </>}
        </button>
        {expanded && progress}
        {!!menu?.length && <Menu.Root modal={false} open={menuOpen} onOpenChange={setMenuOpen}>
          <Menu.Trigger aria-label={t("更多操作", "More actions")} className={cn("grid size-7 shrink-0 cursor-pointer place-items-center rounded-lg text-fg-grey-700 hover:bg-fg-grey-100", animate && "transition-colors duration-[160ms]",expanded ? "-mx-1" : "absolute end-2 top-2.5")}><MenuDotsLinear size={16} /></Menu.Trigger>
          <Menu.Portal><Menu.Positioner align="end" sideOffset={4} collisionPadding={8} className="z-50">
            <Menu.Popup data-motion={animate ? "auto" : "none"} className="forge-popup min-w-32 rounded-xl border border-fg-grey-200 bg-background p-1 text-[13px] text-fg-black shadow-lg">
              {menu.map(item => <Menu.Item key={item.id} onClick={() => { setMenuOpen(false); item.onSelect?.(); }} className={cn("cursor-pointer rounded-lg px-2 py-1.5 outline-none data-highlighted:bg-fg-grey-100", labelTracking(item.label), item.danger && "text-fg-red-700")}>{item.label}</Menu.Item>)}
            </Menu.Popup>
          </Menu.Positioner></Menu.Portal>
        </Menu.Root>}
      </div>
      {expanded && <motion.div id={id + "-steps"} initial={animate ? { opacity: .2, filter: "blur(3px)" } : false} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: animate ? .32 : 0 }}>
        <ol className="px-3.5 pb-3">
          {subtasks.map((step, i) => {
            const agent = agents.find(a => a.id === step.agent);
            const working = step.working && !step.done;
            const retries = Math.max(step.retry ? 1 : 0, Math.floor(nonnegative(step.retries)));
            const state = step.done ? t("已完成", "Done") : working ? t("进行中", "In progress") : t("未开始", "Not started");
            const retry = retries ? t("重试 " + retries + " 次", "Retried " + retries + " times") + (step.retry ? " · " + step.retry : "") : "";
            const offset = branch !== -1 && i > branch;
            return <li key={step.id} data-state={step.done ? "done" : working ? "live" : "todo"} className="relative flex h-[30px] items-center gap-2 pe-2 ps-[42px]">
              <span className="sr-only">{[step.label, state, agent?.name, retry].filter(Boolean).join(" · ")}</span>
              <span aria-hidden className="absolute inset-y-0 start-0 w-9 text-fg-black rtl:-scale-x-100">
                {i < subtasks.length - 1 && <svg className="absolute top-1/2 left-0 h-[30px] w-9 overflow-visible" viewBox="0 0 36 30">
                  {i === branch && <>
                    <defs>
                      <linearGradient id={id + "-tail"} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="25.5">
                        <stop stopColor="currentColor" stopOpacity=".45" />
                        <stop offset="1" stopColor="currentColor" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <motion.path d="M14 0V25.5" stroke={`url(#${id}-tail)`} strokeWidth="1.5" initial={animate ? {pathLength:0} : false}
                      animate={{pathLength:1}} transition={{duration:animate ? .64 : 0}} />
                  </>}
                  <motion.path d={i === branch ? "M14 0C14 15 26 15 26 30" : offset ? "M26 0V30" : "M14 0V30"} fill="none" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.5"
                    key={i === branch ? "branch" : offset ? "after" : "before"} initial={animate ? { pathLength: 0 } : false} animate={{ pathLength: 1 }}
                    transition={animate ? { duration:.64, delay: i === branch ? .38 : Math.min(.12 + i * .09,.38), ease:[.45,0,.25,1] } : { duration: 0 }} />
                </svg>}
                <motion.span key={state + String(offset)} initial={animate ? { scale: .4,opacity:0 } : false} animate={{ scale: 1,opacity:1 }}
                  transition={animate ? { duration:offset ? .3 : .26,delay:offset ? Math.min(.2 + (i-branch-1)*.09,.38) : 0,ease:[.32,.72,0,1] } : {duration:0}}
                  className={cn("absolute top-[11px] size-2 rounded-full border-current bg-background", offset ? "left-[22px]" : "left-2.5",
                    step.done ? "border border-background bg-current" : !working && "border-[1.5px]")}>
                  {working && <>
                    <i className="absolute inset-[1.5px] rounded-full bg-current"/>
                    <i className={cn("absolute -inset-[3px] rounded-full border-[1.5px] border-current/25 border-t-current", animate && "animate-spin [animation-duration:900ms]")} />
                  </>}
                </motion.span>
              </span>
              <span aria-hidden className={cn("flex min-w-0 flex-1 items-center gap-2",animate && "transition-colors duration-200", !working && (step.done ? "text-fg-grey-700" : "text-fg-grey-600"))}>
                {working ? <span className="flex min-w-0 flex-1 items-center gap-1.5">
                  {agent && <Mark agent={agent} />}
                  <Activity step={step} animate={animate} />
                </span> : <span dir="auto" className="min-w-0 flex-1 truncate">{step.label}</span>}
                {retries > 0 && <motion.span title={retry} initial={animate ? {opacity:0,y:3,filter:"blur(3px)"} : false}
                  animate={{opacity:1,y:0,filter:"blur(0px)"}} transition={{duration:animate ? .32 : 0,ease:[.32,.72,0,1]}}
                  className="flex shrink-0 items-center gap-[3px] text-xs text-fg-grey-600">
                  <motion.span key={retries} initial={animate ? { rotate: -360 } : false} animate={{ rotate: 0 }} transition={{ duration: animate ? .6 : 0,ease:[.32,.72,0,1] }}><RefreshLinear size={13} /></motion.span>{retries > 1 && retries}
                </motion.span>}
                {agent && <span className={cn("shrink-0",animate && "transition-opacity duration-300",!working && !step.done && "opacity-40")}><Mark agent={agent} /></span>}
              </span>
            </li>;
          })}
        </ol>
        <dl className="px-3.5 pt-1 pb-1.5">
          <div className="flex min-h-[26px] items-center gap-2">
            <dt className={cn("w-20 shrink-0 text-fg-grey-700",labelTracking(priorityLabel))}>{priorityLabel}</dt>
            <dd className={cn("flex items-center gap-2",labelTracking(urgency))}>{priorityMark}{urgency}</dd>
          </div>
          <div className="flex min-h-[26px] items-center gap-2">
            <dt className={cn("w-20 shrink-0 text-fg-grey-700",labelTracking(timeLabel))}>{timeLabel}</dt>
            <dd className={cn("flex items-center gap-2 tabular-nums",labelTracking(elapsed))}>{clock}{elapsed}</dd>
          </div>
        </dl>
        {!!agents.length && <div role="group" aria-label={t("负责人","Agents")} className="flex flex-wrap gap-1.5 px-3.5 pt-2.5 pb-3.5">{people}</div>}
      </motion.div>}
    </div>
  </LayoutGroup>;
}

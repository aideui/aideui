"use client";

import { AnimatePresence, motion as animated, useIsPresent, type HTMLMotionProps } from "motion/react";
import { useId, useRef, useState, type ReactNode } from "react";
import {
  AltArrowDownLinear,
  AltArrowUpLinear,
  CheckCircleBold,
  DangerTriangleBold,
  PlusLinear,
  RefreshLinear,
  TrashBinMinimalisticLinear,
} from "../../../icons";
import { accentButton, iconAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, useElapsed, type AgentLocale } from "./agent-utils";
import { ToolCall, ToolCallGroup, type ToolCallStatus } from "./tool-call";

export type AgentStepStatus = "pending" | "running" | "waiting" | "done" | "failed" | "skipped";

// Exit animations may remain mounted while a background tab is throttled.
function PlanRow(props: HTMLMotionProps<"li">) {
  const present = useIsPresent();
  return <animated.li {...props} inert={!present} aria-hidden={!present} />;
}

function PlanForm(props: HTMLMotionProps<"form">) {
  const present = useIsPresent();
  return <animated.form {...props} inert={!present} aria-hidden={!present} />;
}

function StepMarker({ status, index }: { status: AgentStepStatus; index?: number }) {
  if (status === "done") return (
    <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" className="shrink-0 motion-safe:animate-[forge-checklist-pop_360ms_ease-out]">
      <circle cx="10" cy="10" r="10" fill="currentColor"/>
      <path d="M6.2 10.4 8.8 13l5-5.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
        pathLength="1" strokeDasharray="1" className="text-background motion-safe:animate-[forge-check-draw_420ms_ease-out]"/>
    </svg>
  );
  if (status === "failed") return <DangerTriangleBold size={20} color="var(--fg-red)" className="shrink-0" />;
  if (status === "running") return (
    <span aria-hidden className="grid size-5 shrink-0 place-items-center">
      <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="motion-safe:animate-[spin_800ms_steps(8)_infinite]">
        {Array.from({length:8},(_,ray) => <path key={ray} d="M8 2v2.5" transform={`rotate(${45*ray} 8 8)`} opacity={(ray+1)/8}/>)}
      </svg>
    </span>
  );
  return (
    <span aria-hidden="true" className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] leading-[11px] font-medium tabular-nums outline outline-1 outline-offset-[-1px]",
      status === "waiting" ? "bg-fg-yellow-50 text-fg-yellow-700 outline-fg-yellow-200" : status === "skipped" ? "text-fg-grey-500 outline-fg-grey-200" : "bg-background text-fg-grey-700 outline-fg-grey-300")}>
      {index ?? ""}
    </span>
  );
}

function LiveTime({ startedAt, duration, running, locale }: { startedAt?: number | Date; duration?: number; running: boolean; locale: AgentLocale }) {
  const elapsed = useElapsed(startedAt, running);
  const time = duration ?? (running ? elapsed : undefined);
  return time === undefined ? null : <span className="shrink-0 tabular-nums text-xs text-fg-grey-500">{formatDuration(time, locale)}</span>;
}



/* ───────────────────────── AgentPlan ───────────────────────── */

export type PlanStep = {
  id: string;
  title: string;
  detail?: string;
  tool?: string;
  status?: AgentStepStatus;
  startedAt?: number | Date;
  duration?: number;
};

export type AgentPlanProps = {
  estimate?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  steps: PlanStep[];
  /** review: the user can edit before it runs; running/done: progress only. */
  mode?: "review" | "running" | "done";
  /** Edits in review mode: rename, reorder, remove and add steps. Without it the plan is read-only. */
  onChange?: (steps: PlanStep[]) => void;
  onApprove?: () => void;
  onCancel?: () => void;
  /** Re-run from a failed step. */
  onRetryFrom?: (stepId: string) => void;
  /** Return to the editor after the run or while it is in progress. */
  onRestart?: () => void;
  approveLabel?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

let stepSequence = 0;

/**
 * An agent's plan to check before it runs: rename, reorder, remove or add steps, then start it and
 * watch each step tick through with live timers and a retry from the step that failed.
 */
export function AgentPlan({ estimate, title, description, steps, mode = "review", onChange, onApprove, onCancel, onRetryFrom, onRestart, approveLabel, locale = "zh", motion = "auto", size = "md", className }: AgentPlanProps) {
  const reduced = useReducedMotion(motion);
  const actionTracking = (zh: string, en: string) => labelTracking(pick(locale,zh,en));
  const runLabel = approveLabel ?? pick(locale,"按计划执行","Run plan");
  const editable = mode === "review" && Boolean(onChange);
  const [adding, setAdding] = useState("");
  const done = steps.filter(step => step.status === "done").length;
  const failed = steps.some(step => step.status === "failed");
  const update = (next: PlanStep[]) => onChange?.(next);
  const dragged = useRef<string | null>(null);
  const touch = useRef<{ pointer: number; startY: number; target: number } | null>(null);
  const moved = useRef(false);
  const addInput = useRef<HTMLInputElement>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);
  const reorder = (from: number, to: number) => {
    if (!editable || from < 0 || to < 0 || to >= steps.length || from === to) return;
    const next = [...steps];
    next.splice(to, 0, ...next.splice(from, 1));
    announce(pick(locale,`${steps[from].title} 移到第 ${to+1} 步`,`${steps[from].title} moved to step ${to+1}`));
    update(next);
  };
  const remove = (row: Element | null, step: PlanStep) => {
    const next = row?.nextElementSibling ?? row?.previousElementSibling;
    (next?.querySelector<HTMLButtonElement>("button[draggable]") ?? addInput.current)?.focus();
    announce(pick(locale,"已删除 ","Removed ")+step.title);
    update(steps.filter(item => item.id !== step.id));
  };
  const endDrag = () => {
    dragged.current = null;
    touch.current = null;
    setDropTarget(null);
  };
  const original = useRef("");
  const [announcement, announce] = useState("");
  const label = typeof title === "string" ? title : pick(locale,"执行计划","Plan");
  const current = steps.find(step => step.status === "running");
  const activeIndex = steps.findIndex(step => step.status === "running" || step.status === "failed");
  const elapsed = useElapsed(current?.startedAt, Boolean(current) && current?.duration === undefined);
  const duration = steps.reduce((sum,step) => sum + (step.duration ?? 0), current?.duration === undefined ? elapsed ?? 0 : 0);
  const finished = mode === "done" || done === steps.length;
  const result = failed ? pick(locale,"有失败","Failed") : finished ? pick(locale,"已完成","Done") : pick(locale,"执行中","Running");
  return (
    <section data-motion={reduced ? "none" : "auto"} data-status={failed ? "failed" : mode} className={cn("forge-surface-card @container mx-auto w-full max-w-[440px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200",size === "sm" && "text-xs",className)}>
      <header className={cn("space-y-1 px-4 pt-4 pb-2.5",size === "sm" && "p-3")}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-4 text-fg-grey-700">
          <span className="flex items-center gap-1.5"><svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor"><path d="M2 4h2m2 0h8M2 8h2m2 0h8M2 12h2m2 0h8"/></svg>
          {pick(locale,`计划 · ${steps.length} 步`,`Plan · ${steps.length} steps`)}</span>
          {estimate && mode === "review" && <span className="flex items-center gap-1.5"><svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" fill="none"><circle cx="8" cy="8" r="6"/><path d="M8 4v4l3 2"/></svg>{estimate}</span>}
        </div>
        <h3 dir="auto" className={cn("text-[15px] leading-6 font-medium wrap-anywhere",labelTracking(title))}>{title ?? label}</h3>
        {description && <div className="mt-0.5 text-xs leading-[18px] wrap-anywhere text-fg-grey-700">{description}</div>}
      </header>
      <span role="status" className="sr-only">{announcement}</span>
      <div className="px-1.5 pb-1.5">
        <ol aria-label={label} className="flex flex-col">
          <AnimatePresence initial={false}>
            {steps.map((step, index) => {
              const status = step.status ?? "pending";
              return (
                <PlanRow
                  key={step.id}
                  layout={!reduced}
                  initial={reduced ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, height: 0 }}
                  transition={{ duration: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
                  onKeyDown={event => {
                    if (event.nativeEvent.isComposing || !editable || !event.altKey || !["ArrowUp", "ArrowDown"].includes(event.key)) return;
                    event.preventDefault();
                    reorder(index, index + (event.key === "ArrowUp" ? -1 : 1));
                  }}
                  onDragOver={event => {
                    if (!editable || dragged.current === null) return;
                    event.preventDefault();
                    setDropTarget(step.id);
                  }}
                  onDrop={event => {
                    if (!editable || dragged.current === null) return;
                    event.preventDefault();
                    reorder(steps.findIndex(item => item.id === dragged.current), index);
                    endDrag();
                  }}
                  data-step={status}
                  aria-current={status === "running" ? "step" : undefined}
                  className={cn("group relative flex gap-2.5 rounded-md py-[7px] pr-2.5 hover:bg-fg-black/[0.025] motion-safe:transition-[padding-left,background-color] motion-safe:duration-[420ms,140ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]", mode !== "review" ? "pl-2.5" : "pl-[30px]", editable && dropTarget === step.id && "rounded-lg bg-fg-grey-100", status === "failed" && "bg-fg-red-500/[0.04]")}
                >
                  {!editable && index < steps.length - 1 && <span aria-hidden="true" className="absolute top-[30px] -bottom-1 w-px translate-x-[9.5px] overflow-hidden bg-fg-grey-200">
                    <span className={cn("block h-full origin-top bg-fg-black",status !== "done" && "scale-y-0",!reduced && "transition-transform duration-[560ms]")} />
                  </span>}
                  {editable ? (
                    <button
                      type="button"
                      draggable
                      aria-label={pick(locale, `调整第 ${index + 1} 步`, `Reorder step ${index + 1}`)}
                      aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown Delete Enter"
                      title={pick(locale, "拖动或 Alt + ↑/↓ 调序，Delete 删除，Enter 改名", "Drag or Alt + ↑/↓ to reorder, Delete to remove, Enter to rename")}
                      className="relative shrink-0 cursor-grab touch-none self-start rounded-full before:absolute before:-inset-1 focus-visible:outline-fg-black active:cursor-grabbing"
                      onPointerDown={event => {
                        moved.current = false;
                        if (!event.isPrimary || event.pointerType === "mouse") return;
                        event.currentTarget.setPointerCapture(event.pointerId);
                        touch.current = {pointer:event.pointerId, startY:event.clientY, target:index};
                      }}
                      onPointerMove={event => {
                        const drag = touch.current;
                        if (!drag || drag.pointer !== event.pointerId || (!moved.current && Math.abs(drag.startY - event.clientY) < 6)) return;
                        const list = event.currentTarget.closest("ol");
                        if (!list) return;
                        moved.current = true;
                        const target = [...list.children].findIndex(row => event.clientY < row.getBoundingClientRect().bottom);
                        drag.target = target < 0 ? steps.length-1 : Math.min(target,steps.length-1);
                        setDropTarget(steps[drag.target]?.id ?? null);
                      }}
                      onPointerUp={event => {
                        const drag = touch.current;
                        if (!drag || drag.pointer !== event.pointerId) return;
                        if (moved.current) reorder(index,drag.target);
                        endDrag();
                      }}
                      onPointerCancel={endDrag}
                      onLostPointerCapture={() => { if (touch.current) endDrag(); }}
                      onDragStart={event => {
                        if (touch.current) { event.preventDefault(); return; }
                        dragged.current = step.id;
                        event.dataTransfer.effectAllowed = "move";
                        event.dataTransfer.setData("application/x-aideui-step", step.id);
                      }}
                      onDragEnd={endDrag}
                      onClick={event => {
                        if (event.detail && moved.current) return;
                        event.currentTarget.closest("li")?.querySelector("input")?.select();
                      }}
                      onKeyDown={event => {
                        if (!event.altKey && ["ArrowDown","ArrowUp"].includes(event.key)) {
                          event.preventDefault();
                          const row = event.currentTarget.closest("li");
                          (event.key === "ArrowDown" ? row?.nextElementSibling : row?.previousElementSibling)?.querySelector<HTMLButtonElement>("button[draggable]")?.focus();
                          return;
                        }
                        if (event.key !== "Delete") return;
                        event.preventDefault();
                        remove(event.currentTarget.closest("li"),step);
                      }}
                    >
                      <StepMarker status={status} index={index + 1} />
                    </button>
                  ) : <>
                    <StepMarker status={status} index={index + 1} />
                    <span className="sr-only">{{
                      pending:pick(locale,"待执行","Pending"), running:pick(locale,"执行中","Running"),
                      done:pick(locale,"已完成","Done"), failed:pick(locale,"执行失败","Failed"),
                      waiting:pick(locale,"等待中","Waiting"), skipped:pick(locale,"已跳过","Skipped"),
                    }[status]}</span>
                  </>}
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <div className="flex min-h-5 min-w-0 items-center gap-2">
                      {editable ? (
                        <input
                          value={step.title}
                          title={step.title}
                          dir="auto"
                          onFocus={event => { original.current = event.currentTarget.value; }}
                          onDoubleClick={event => event.currentTarget.select()}
                          aria-invalid={!step.title.trim()}
                          onKeyDown={event => {
                            if (event.nativeEvent.isComposing) return;
                            if (event.key === "Escape") {
                              event.preventDefault();
                              update(steps.map(item => item.id === step.id ? { ...item, title: original.current } : item));
                              event.currentTarget.closest("li")?.querySelector<HTMLButtonElement>("button[draggable]")?.focus();
                            }
                            if (event.key === "Enter") {
                              event.preventDefault();
                              event.currentTarget.closest("li")?.querySelector<HTMLButtonElement>("button[draggable]")?.focus();
                            }
                          }}
                          onChange={event => update(steps.map(item => (item.id === step.id ? { ...item, title: event.target.value } : item)))}
                          aria-label={pick(locale, `第 ${index + 1} 步`, `Step ${index + 1}`)}
                          className={cn("-my-1 -ml-1.5 min-w-0 flex-1 rounded-lg bg-transparent px-1.5 py-1 text-[13px] leading-5 text-fg-black outline outline-1 outline-offset-[-1px] outline-transparent transition-all hover:bg-fg-grey-50 focus:bg-background focus:outline-accent",labelTracking(step.title))}
                        />
                      ) : (
                        <span dir="auto" className={cn("min-w-0 flex-1 text-[13px] wrap-anywhere motion-safe:transition-colors motion-safe:duration-300",labelTracking(step.title), status === "skipped" ? "text-fg-grey-500 line-through" : status === "pending" ? "text-fg-grey-700" : "text-fg-black", (status === "running" || status === "done") && "font-medium")}>{step.title}</span>
                      )}
                      {editable && (
                        <span className="-my-1 flex shrink-0 items-center pointer-fine:opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                          <button type="button" aria-label={pick(locale, "上移", "Move up")} disabled={index === 0} onClick={() => reorder(index, index - 1)} className={iconAction}><AltArrowUpLinear size={14} /></button>
                          <button type="button" aria-label={pick(locale, "下移", "Move down")} disabled={index === steps.length - 1} onClick={() => reorder(index, index + 1)} className={iconAction}><AltArrowDownLinear size={14} /></button>
                          <button type="button" aria-label={pick(locale, "删除这一步", "Remove step")} onClick={event => remove(event.currentTarget.closest("li"),step)} className={cn(iconAction, "hover:text-fg-red")}><TrashBinMinimalisticLinear size={14} /></button>
                        </span>
                      )}
                    </div>
                    {(step.detail || step.tool) && <div className="flex flex-wrap items-center gap-x-2 min-h-[18px] gap-y-1 text-xs leading-[18px] text-fg-grey-700">
                      {step.detail && <span dir="auto" className="min-w-0 wrap-anywhere">{step.detail}</span>}
                      {step.tool && <code title={step.tool} className="max-w-full rounded-[5px] bg-fg-black/[0.06] px-[5px] font-mono text-[11px] leading-4 tracking-normal break-all">{step.tool}</code>}
                    </div>}
                    {status === "failed" && onRetryFrom && (
                      <div className="mt-1 flex min-h-[52px] flex-col items-start justify-between gap-1">
                        <span className="text-xs leading-[18px] text-fg-red">{pick(locale, "此步骤执行失败，后续步骤已暂停。", "Step failed. Remaining steps are paused.")}</span>
                        <button type="button" onClick={() => onRetryFrom(step.id)} className={cn("flex min-h-7 items-center gap-1.5 rounded-md border border-fg-grey-200 px-2 text-xs text-fg-black hover:bg-fg-grey-100",actionTracking("从这一步重试","Retry from here"))}><RefreshLinear size={14} />{pick(locale, "从这一步重试", "Retry from here")}</button>
                      </div>
                    )}
                  </div>
                  {(step.duration !== undefined || (status === "running" && elapsed !== undefined)) && (
                    <span key={status} className={cn("shrink-0 text-xs leading-5 tabular-nums motion-safe:animate-[forge-fade-up_300ms_ease-out]",status === "running" ? "text-fg-black" : "text-fg-grey-700")}>
                      {formatDuration(step.duration ?? elapsed ?? 0,locale)}
                    </span>
                  )}
                </PlanRow>
              );
            })}
          </AnimatePresence>
        </ol>
        <AnimatePresence initial={false}>
          {editable && <PlanForm
            key="add"
            className="flex h-9 items-center gap-2.5 overflow-hidden pl-[30px]"
            initial={{height:0,opacity:0}}
            animate={{height:36,opacity:1}}
            exit={{height:0,opacity:0}}
            transition={{duration:reduced ? 0 : .42,opacity:{duration:reduced ? 0 : .26}}}
            onSubmit={event => {
              event.preventDefault();
              if (!adding.trim()) return;
              stepSequence += 1;
              update([...steps, { id: `step-${Date.now()}-${stepSequence}`, title: adding.trim() }]);
              announce(pick(locale,"已添加 ","Added ")+adding.trim());
              setAdding("");
            }}
          >
            <span className="flex size-5 shrink-0 items-center justify-center"><PlusLinear size={12} color="var(--fg-grey-500)" /></span>
            <input ref={addInput} value={adding} onChange={event => setAdding(event.target.value)} placeholder={pick(locale, "添加步骤", "Add step")} aria-label={pick(locale, "加一步", "Add a step")} className="min-w-0 flex-1 bg-transparent py-1 text-[13px] leading-5 text-fg-black focus-visible:outline-accent placeholder:text-fg-grey-500" />
          </PlanForm>}
        </AnimatePresence>
      </div>
      {mode === "review" ? (onApprove || onCancel) && <footer className="flex min-h-12 flex-wrap items-center justify-end gap-2 border-t border-fg-grey-200 py-2 pr-2.5 pl-4">
        {editable && <span className="mr-auto text-xs leading-[18px] text-fg-grey-700">{pick(locale,"拖动调序 · 双击改名","Drag to reorder · double-click to rename")}</span>}
        {onCancel && <button type="button" className={cn("h-7 rounded-md px-2.5 ring-1 ring-fg-grey-200 hover:bg-fg-grey-100",actionTracking("取消","Cancel"))} onClick={onCancel}>{pick(locale,"取消","Cancel")}</button>}
        {onApprove && <button type="button" className={cn(accentButton,"h-7 gap-2 rounded-md px-2.5 text-[13px] tracking-normal",labelTracking(runLabel))} disabled={!steps.length || steps.some(step => !step.title.trim())} onClick={onApprove}>{runLabel}<svg width="10" height="10" aria-hidden viewBox="0 0 10 10" fill="currentColor"><path d="M2 1v8l6-4z"/></svg></button>}
      </footer> : <footer className="flex min-h-12 flex-wrap items-center gap-2 border-t border-fg-grey-200 py-2 pr-2.5 pl-4">
        <span role="status" className={cn("mr-auto inline-flex items-center gap-2",failed && "text-fg-red")}>
          {failed ? <DangerTriangleBold aria-hidden size={16}/> : finished ? <CheckCircleBold aria-hidden size={16}/> : <StepMarker status="running"/>}
          <span key={result} className="motion-safe:animate-[forge-fade-up_320ms_ease-out]">
            <span className={cn(labelTracking(result),current && !failed && !reduced && "forge-text-shimmer")}>{result}</span> · {activeIndex < 0 ? done : activeIndex + 1}/{steps.length}
          </span>
        </span>
        <span role="timer" className="text-xs text-fg-grey-700 tabular-nums">{formatDuration(duration,locale)}</span>
        {onRestart && <button type="button" className={cn("flex h-7 items-center gap-1.5 rounded-md border border-fg-grey-200 px-2.5 hover:bg-fg-grey-100",actionTracking("重新开始","Run again"))} onClick={onRestart}><RefreshLinear size={14} />{pick(locale,"重新开始","Run again")}</button>}
      </footer>}
    </section>
  );
}

/* ───────────────────────── AgentTrail ───────────────────────── */

export type TrailSubstep = { detail?: string; id: string; title: string; status: AgentStepStatus; duration?: number };

export type TrailStep = {
  icon?: ReactNode;
  id: string;
  title: string;
  status: AgentStepStatus;
  /** What it is doing right now, shown under a running step. */
  activity?: string;
  startedAt?: number | Date;
  duration?: number;
  substeps?: TrailSubstep[];
  /** Content for a waiting step, usually an Approval or Question. */
  waiting?: ReactNode;
  error?: string;
};

export type AgentTrailProps = {
  agent?: ReactNode;
  onDecision?: (step: TrailStep, approved: boolean) => void;
  title: ReactNode;
  steps: TrailStep[];
  /** Folds finished steps into one line when there are more than this. */
  collapseAfter?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

const SUB_DOT: Record<AgentStepStatus, string> = {
  done: "bg-fg-grey-500",
  running: "bg-foreground",
  failed: "bg-fg-red",
  waiting: "bg-fg-yellow-500",
  pending: "bg-fg-grey-300",
  skipped: "bg-fg-grey-200",
};

function TrailRow({step, last, locale, onDecision, reduced}: {reduced:boolean; step:TrailStep; last:boolean; locale:AgentLocale; onDecision:AgentTrailProps["onDecision"]}) {
  const id=useId();
  const [override,show]=useState<boolean>();
  const [all,expand]=useState(false);
  const [panel,ask]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null);
  const row=useRef<HTMLButtonElement>(null);
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const running=step.status==="running", waiting=step.status==="waiting";
  const title=step.title || text("未命名步骤","Untitled step");
  const status={running:text("执行中","Running"),done:text("完成","Done"),waiting:text("等你确认","Needs you"),pending:text("待执行","Pending"),skipped:text("已跳过","Skipped"),failed:text("失败","Failed")}[step.status];
  const subs=step.substeps ?? [];
  const open=!!subs.length && (override ?? (running || waiting || step.status==="failed"));
  const current=subs.findIndex(s=>s.status==="running");
  const start=all ? 0 : Math.max(0,Math.min(subs.length-5,current-2));
  const end=all ? subs.length : Math.min(start+5,subs.length);
  const before=start>0;
  const after=subs.length>5 && (all || end<subs.length);
  const branchRows=end-start+Number(before)+Number(after);
  const target=current<0 ? branchRows-1 : current-start+Number(before);
  const wireHeight=branchRows*24+20;
  const wireEnd=22+target*24;
  const wire="M0 0 C0 9 12 5 12 14 V"+wireEnd;
  const close=()=>{ask(false);trigger.current?.focus();};
  const line=<>
    <span aria-hidden className="relative z-[1] grid w-[18px] shrink-0 place-items-center bg-background">
      {running ? <span className={cn("size-3.5 rounded-full border-[1.5px] border-fg-grey-200 border-t-foreground border-r-foreground",!reduced && "motion-safe:animate-[spin_900ms_linear_infinite]")}/> : step.status==="done" ? <animated.span className="grid size-4 place-items-center rounded-full bg-fg-black/10 text-foreground" initial={reduced ? false : {scale:.5}} animate={{scale:1}} transition={{duration:reduced ? 0 : .38,ease:[.22,1,.36,1]}}>
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="m1.5 5 2.4 2.4 4.6-4.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" strokeDasharray="1" className={cn(!reduced && "motion-safe:animate-[forge-check-draw_360ms_cubic-bezier(.22,1,.36,1)_both]")}/></svg>
        </animated.span> :
        step.status==="failed" ? <DangerTriangleBold size={16} className="text-fg-red"/> :
        <span className={cn("size-3.5 rounded-full border",waiting || step.waiting ? "border-dashed border-fg-yellow-600" : "border-fg-grey-300")}/>}
    </span>
    {step.icon && <span className="ml-2 grid size-5 shrink-0 place-items-center rounded-full bg-background text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200">{step.icon}</span>}
    <span className={cn("min-w-0 truncate leading-5",labelTracking(title),!reduced && "motion-safe:transition-colors motion-safe:duration-300",running || waiting ? "text-fg-black" : step.status==="done" ? "text-fg-grey-700" : "text-fg-grey-600")} title={title}>{title}</span>
    {!!subs.length && <AltArrowDownLinear size={12} className={cn("shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 pointer-coarse:opacity-100 motion-safe:transition-transform motion-safe:duration-200",open && "rotate-180")}/>}
    <span className="sr-only">{status}</span>
    <animated.span key={step.status} initial={reduced ? false : {y:3,opacity:0}} animate={{y:0,opacity:1}} transition={{duration:reduced ? 0 : .26,ease:[.22,1,.36,1]}}
      className="ml-auto flex min-w-0 max-w-[46%] shrink-0 items-center gap-1.5 pl-1.5 text-xs leading-4 [&>.tabular-nums]:text-fg-grey-700" dir="auto">
      {running && step.activity && <animated.span title={step.activity} className={cn("truncate",labelTracking(step.activity),!reduced && "bg-linear-to-r from-fg-grey-700 via-fg-black to-fg-grey-700 bg-size-[200%_100%] bg-clip-text text-transparent")}
        animate={reduced ? undefined : {backgroundPositionX:["100%","0%"]}} transition={{duration:1.3,ease:"linear",repeat:Infinity}}>{step.activity}</animated.span>}
      {step.waiting && step.status==="pending" && <span className={cn("truncate rounded-md bg-fg-yellow-50 px-[7px] leading-5 text-fg-yellow-700",labelTracking(text("需审批","Approval")))}>{text("需审批","Approval")}</span>}
      <LiveTime startedAt={step.startedAt} duration={step.duration} running={running} locale={locale}/>
    </animated.span>
  </>;
  return <li className="relative" data-status={step.status} aria-current={running?"step":undefined}>
    {!last && !open && <span aria-hidden className={cn("absolute top-4 -bottom-4 left-[16.25px] w-[1.5px]",step.status==="done"?"bg-foreground":"bg-fg-grey-300")}/>}
    <div className="flex items-center px-2">
      <button type="button" ref={row} aria-expanded={subs.length?open:undefined} aria-controls={open ? id+"-steps" : undefined} aria-disabled={!subs.length} tabIndex={subs.length?0:-1}
        className={cn("group relative flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-md text-left focus-visible:outline-2 pointer-coarse:h-10",!reduced && "motion-safe:transition-colors motion-safe:duration-[400ms]",subs.length ? "cursor-pointer hover:bg-fg-grey-50" : "cursor-default")}
        onClick={()=>{if(subs.length)show(!open);}}>{line}</button>
      {waiting && onDecision && <button type="button" ref={trigger} aria-expanded={panel} aria-controls={panel ? id+"-decision" : undefined} aria-haspopup="dialog" className={cn("shrink-0 cursor-pointer rounded-md bg-fg-yellow-50 px-[7px] text-xs leading-5 text-fg-yellow-700 focus-visible:outline-2",labelTracking(status))} onClick={()=>ask(!panel)}>{status}</button>}
    </div>
    {open && <div id={id+"-steps"} className={cn("relative py-0.5",!reduced && "motion-safe:animate-[forge-fade-up_260ms_ease-out]")}>
      <svg aria-hidden className="pointer-events-none absolute -top-2 left-[17px] h-[calc(100%+16px)] w-3 overflow-visible" preserveAspectRatio="none" viewBox={"0 0 12 "+wireHeight}>
        <path d={"M0 0 C0 9 12 5 12 14 V"+(wireHeight-14)+" c0 9 -12 5 -12 14"} stroke="currentColor" className={step.status==="done" ? "text-foreground" : "text-fg-grey-300"} strokeWidth="1.5" fill="none" vectorEffect="non-scaling-stroke"/>
        {running && current>=0 && !reduced && <animated.path key={current} d={wire} stroke="currentColor" strokeWidth="1.5" className="text-foreground" fill="none"
          strokeDasharray={"28 "+(wireEnd+12)} initial={{strokeDashoffset:28}} animate={{strokeDashoffset:[28,-wireEnd-6,-wireEnd-6]}}
          transition={{duration:2.4,times:[0,.62,1],ease:[.45,0,.3,1],repeat:Infinity}}/>}
      </svg>
      {before && <button type="button" className="ml-11 h-6 cursor-pointer rounded text-xs focus-visible:outline-2" onClick={()=>{expand(true);row.current?.focus();}}>+{start} {text("更早","earlier")}</button>}
      <ul>{subs.slice(start,end).map(sub=><li key={sub.id} aria-current={sub.status==="running"?"step":undefined} className={cn("relative flex h-6 items-center gap-2 pr-2 pl-[46px] text-xs text-fg-grey-700 pointer-coarse:h-7",!reduced && "motion-safe:animate-[forge-fade-up_260ms_ease-out]")}>
        <i aria-hidden className={cn("absolute left-[26.5px] size-[5px] rounded-full ring-2 ring-background",!reduced && "motion-safe:transition-colors motion-safe:duration-300",step.status==="done" && sub.status==="done" ? "bg-foreground" : SUB_DOT[sub.status])}>
          {running && sub.status==="running" && !reduced && <animated.span className="absolute -inset-1 rounded-full border border-foreground"
            initial={{opacity:0}} animate={{opacity:[0,0,.6,0,0],scale:[.5,.5,.65,1.4,1.4]}}
            transition={{duration:2.4,times:[0,.5,.56,.85,1],ease:"easeOut",repeat:Infinity}}/>}
        </i>
        <span className={cn("truncate",labelTracking(sub.title),sub.status==="running" && "text-fg-black")} title={sub.title}>{sub.title}</span>
        <span dir="auto" title={sub.detail} className="ml-auto max-w-[45%] truncate text-[11px] text-fg-grey-700 tabular-nums">{sub.detail ?? (sub.duration!=null && formatDuration(sub.duration,locale))}</span>
      </li>)}</ul>
      {after && <button type="button" className="ml-11 h-6 cursor-pointer rounded text-xs focus-visible:outline-2" onClick={()=>{expand(!all);row.current?.focus();}}>{all ? text("收起","Show fewer") : "+"+(subs.length-end)+text(" 更多"," more")}</button>}
    </div>}
    {step.error && <p className="ml-9 text-xs text-fg-red">{step.error}</p>}
    {waiting && step.waiting}
    {waiting && panel && onDecision && <div id={id+"-decision"} role="dialog" aria-label={title} onKeyDown={e=>{if(e.key==="Escape" && !e.nativeEvent.isComposing){e.stopPropagation();close();}}} className={cn("relative flex justify-end gap-3 rounded-lg bg-fg-grey-50 p-2 text-xs",!reduced && "motion-safe:animate-[forge-fade-up_260ms_ease-out]")}>
      <button type="button" autoFocus className="cursor-pointer rounded-md bg-foreground px-2 py-1 text-background focus-visible:outline-2" onClick={()=>{close();onDecision(step,true);}}>{text("批准","Approve")}</button>
      <button type="button" className="cursor-pointer rounded px-1 text-fg-red focus-visible:outline-2" onClick={()=>{close();onDecision(step,false);}}>{text("拒绝","Decline")}</button>
    </div>}
  </li>;
}

/** Compact activity trail with expandable branches and inline decisions. */
export function AgentTrail({ title, steps, agent, onDecision, collapseAfter=4, locale="zh", size="md", motion, className }:AgentTrailProps) {
  const reduced=useReducedMotion(motion);
  const [expanded,setExpanded]=useState(false);
  const done=steps.filter(s=>s.status==="done" || s.status==="skipped").length;
  const first=steps.findIndex(s=>s.status!=="done" && s.status!=="skipped");
  const hidden=!expanded && done>collapseAfter && first>1 ? first-1 : 0;
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  return <section className={cn("mx-auto w-full min-w-0 max-w-[360px] rounded-xl bg-background px-2 pt-1 pb-2.5 ring-1 ring-fg-grey-200",size==="sm"?"text-xs":"text-[13px]",className)}>
    <header className="flex h-9 items-center gap-3 px-2">
      <h3 className={cn("mr-auto truncate font-medium leading-5",labelTracking(title))}>{title}</h3>
      {agent && <span className="flex h-[22px] max-w-[45%] items-center gap-1.5 truncate rounded-[5px] bg-fg-grey-100 pr-2 pl-[7px] text-xs text-fg-grey-700">{agent}</span>}
      <span className="shrink-0 text-xs text-fg-grey-700 tabular-nums" aria-live="polite" aria-label={text("已完成 "+done+" 步，共 "+steps.length+" 步",done+" of "+steps.length+" steps done")}>{done}/{steps.length}</span>
    </header>
    <ol aria-label={typeof title==="string"?title:text("执行步骤","Steps")}>
      {hidden>0 && <li><button type="button" className="h-8 px-2 text-xs" onClick={()=>setExpanded(true)}>{text("已完成 "+hidden+" 步，展开查看",hidden+" steps done · show")}</button></li>}
      {steps.slice(hidden).map((step,i)=><TrailRow key={step.id} reduced={reduced} step={step} last={i+hidden===steps.length-1} locale={locale} onDecision={onDecision}/>)}
    </ol>
    {!steps.length && <p className="p-2 text-fg-grey-600">{text("还没有步骤","No steps yet")}</p>}
  </section>;
}

/* ───────────────── RunProgress (AideUI Agent harness) ───────────────── */

export type ProgressStep = { id: string; title: string; status: "running" | "waiting-user" | "waiting-external" | "completed" | "cancelled" | "failed"; meta?: string };

const PROGRESS_STATUS: Record<ProgressStep["status"], ToolCallStatus> = {
  running: "running", "waiting-user": "pending", "waiting-external": "pending", completed: "success", cancelled: "denied", failed: "error",
};

/** The steps of a harness run as one folding list; open while something is running or waiting. */
export function RunProgress({ steps, locale = "zh" }: { steps: ProgressStep[]; locale?: AgentLocale }) {
  if (!steps.length) return null;
  const active = steps.some(step => step.status === "running" || step.status.startsWith("waiting"));
  // A step that failed and was retried does not fail the run; only an unfinished end does.
  const failed = steps.at(-1)?.status === "failed";
  return (
    <ToolCallGroup label={pick(locale, `${steps.length} 个步骤`, `${steps.length} steps`)} status={active ? "running" : failed ? "error" : "success"} defaultOpen={active || failed} locale={locale}>
      {steps.map(step => (
        <ToolCall key={step.id} variant="row" size="sm" locale={locale} name={step.title} title={<span className="font-normal">{step.title}</span>} summary={step.meta || undefined} status={PROGRESS_STATUS[step.status]} openOnError={false} />
      ))}
    </ToolCallGroup>
  );
}

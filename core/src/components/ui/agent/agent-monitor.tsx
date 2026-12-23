"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Modal } from "../modal";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import { accentButton } from "../../../internal/agent-kit";
import { ArrowRightUpLinear, PauseLinear, PlayBoldDuotone, StopBold } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type MonitorStep = { id: string; title: string; icon?: ReactNode; duration: number; detail?: string; failed?: boolean };
export type AgentMonitorProps = {
  name: string;
  model: string;
  cost: number;
  completed: MonitorStep[];
  total: number;
  visibleSteps?: number;
  summary?: string;
  elapsedMs?: number;
  onInspect?: (open: boolean) => void;
  onRetry?: () => void;
  run: { status: "running" | "paused"; step: MonitorStep }
    | { status: "approval"; step: MonitorStep; command: string }
    | { status: "done" | "cancelled" | "failed" | "idle" };
  onAction?: (action: "pause" | "resume" | "cancel" | "approve" | "reject") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

// Stable refs avoid replaying entrance animations on every clock tick.
function enterMonitor(node: HTMLElement | null) {
  if (!node?.animate) return;
  const roll = node.dataset.enter === "roll";
  const morph = node.dataset.enter === "morph";
  const animation = node.animate([
    { opacity:0, transform:roll ? "translateY(70%)" : morph ? "scale(.88)" : "scale(.92)" },
    { opacity:1, transform:"none" },
  ], { duration:roll || morph ? 380 : 340, easing:"cubic-bezier(.23,1,.32,1)" });
  return () => animation.cancel();
}

export function AgentMonitor({ name, model, cost, completed, total, run, onAction, onRetry, visibleSteps = 1, summary, elapsedMs, onInspect, locale = "zh", motion = "auto", className }: AgentMonitorProps) {
  const enter = useReducedMotion(motion) ? undefined : enterMonitor;
  const [small, minimize] = useState(false);
  const [detail, setDetail] = useState<MonitorStep>();
  function inspect(item?: MonitorStep) {
    setDetail(item);
    onInspect?.(!!item || expanded);
  }
  const [expanded, setExpanded] = useState(false);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { running: t("运行中", "Running"), paused: t("已暂停", "Paused"), cancelled: t("已取消", "Cancelled"), done: t("已完成", "Done"), approval: t("等待批准", "Needs approval"), failed:t("失败","Failed"), idle:t("空闲","Idle") };
  const tones = { running: "text-fg-black", paused: "text-fg-grey-700", cancelled: "text-fg-red-500", done: "text-fg-green-500", approval: "text-fg-yellow-800", failed:"text-fg-red-500", idle:"text-fg-grey-700" };
  const fold = useRef<HTMLButtonElement>(null);
  const interacted = useRef(false);
  useLayoutEffect(() => { if (interacted.current) fold.current?.focus(); }, [small]);
  const rowAction = cn("inline-flex h-[26px] items-center gap-1 rounded-[7px] px-2 text-xs leading-5 text-fg-black hover:bg-fg-black/10 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-150",locale === "zh" && labelTracking("操作"));
  const step = "step" in run ? run.step : undefined;
  const times = step ? [...completed, step] : completed;
  const heading = [name, labels[run.status], step?.title].filter(Boolean).join(" · ");
  const clock = Math.floor((elapsedMs ?? step?.duration ?? 0) / 1000);
  const count = Math.max(total, completed.length);
  const history = (expanded ? completed.slice() : completed.slice(-Math.max(1,visibleSteps))).reverse();
  const marker = <span aria-hidden className="grid size-[26px] shrink-0 place-items-center rounded-[7px] bg-background shadow-xs ring-1 ring-fg-grey-200">{model.startsWith("Claude") ? <span className="text-lg leading-none text-fg-yellow-800">✳</span> : <AgentMark className="size-3.5" />}</span>;
  const bill = <span className={cn("shrink-0 text-[11px] leading-[14px] text-fg-grey-700 tabular-nums",enter && run.status === "running" && "forge-text-shimmer [animation-duration:1.5s]!")} aria-label={t("费用", "Cost") + " $" + cost.toFixed(3)}>${cost.toFixed(3)}</span>;
  const status = <span role="status" className={cn("inline-flex shrink-0 items-center gap-[5px] overflow-hidden rounded px-1.5 text-xs leading-[18px] font-medium motion-safe:transition-colors motion-safe:duration-300",
    tones[run.status], labelTracking(labels[run.status]),
    run.status === "approval" ? "bg-fg-yellow-500/10" : run.status === "done" ? "bg-fg-green-500/10" : run.status === "failed" || run.status === "cancelled" ? "bg-fg-red-500/10" : "bg-fg-black/5")}>
    <span aria-hidden className={cn("size-1.5 rounded-sm bg-current",run.status === "running" && "motion-safe:animate-[pulse_1.4s_ease-in-out_infinite]")}/>
    <span key={run.status} ref={enter} data-enter="roll">{labels[run.status]}</span>
  </span>;
  if (small) return <button data-motion={motion} ref={fold} type="button" aria-label={t("展开监控", "Expand") + " · " + heading} aria-expanded={false} onClick={() => { interacted.current = true; minimize(false); }}
    className={cn("forge-surface-card mx-auto flex h-11 w-full max-w-[211px] min-w-0 items-center gap-2 rounded-xl bg-background px-2.5 text-xs text-fg-black shadow-sm ring-1 ring-inset ring-fg-grey-200 motion-safe:animate-[forge-fade-up_340ms_ease-out]", className)}>
    {marker}<span className="mr-auto truncate font-medium" title={model}>{model}</span>
    <span className="flex -space-x-1">{times.slice(-3).map(item => <span key={item.id} className="grid size-5 place-items-center rounded bg-background ring-1 ring-fg-grey-200 last:opacity-100 not-last:opacity-60 motion-safe:transition-transform motion-safe:duration-150" title={item.title + " · " + formatDuration(item.duration,locale)}>{item.icon ?? <AgentMark />}</span>)}</span>
    <span className={cn("shrink-0 tabular-nums",tones[run.status])}>{run.status === "running" ? Math.floor(clock/60)+":"+String(clock%60).padStart(2,"0") : labels[run.status]}</span>
  </button>;
  return <section ref={enter} data-motion={motion} data-status={run.status} aria-label={heading} tabIndex={run.status === "approval" ? 0 : -1}
    onKeyDown={e => {
      if (detail || !onAction || run.status !== "approval") return;
      if (e.key === "Escape" || (e.key === "Enter" && e.target === e.currentTarget)) {
        e.preventDefault();
        onAction(e.key === "Enter" ? "approve" : "reject");
      }
    }} className={cn("forge-surface-card @container mx-auto flex w-full max-w-[340px] min-w-0 flex-col gap-2.5 rounded-[14px] bg-background px-3.5 pt-3.5 pb-2.5 text-xs text-fg-black shadow-md ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-shadow motion-safe:duration-300", className)}>
      <header className="flex items-center gap-1 @[290px]:gap-2">
        {marker}
        <span className="mr-auto min-w-0"><strong className="block truncate text-[13px] font-medium leading-4" title={model}>{model}</strong>
          <span className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700" title={name}>{name}</span>
        </span>
        {run.status !== "idle" && bill}{status}
        <button ref={fold} type="button" aria-label={t("收起监控", "Minimize")} className="-mr-1 grid size-[22px] shrink-0 place-items-center rounded-md text-fg-grey-700 hover:bg-fg-black/5 motion-safe:transition-colors motion-safe:duration-150" aria-expanded onClick={() => { interacted.current = true; setExpanded(false); onInspect?.(false); minimize(true); }}><svg aria-hidden width="12" height="14" viewBox="0 0 12 14" fill="none" stroke="currentColor" strokeLinecap="round"><path d="m3 1 3 3 3-3M3 13l3-3 3 3"/></svg></button>
      </header>
      {step && <button type="button" aria-haspopup="dialog" aria-expanded={detail?.id === step.id} onClick={() => inspect(step)} className={cn("flex h-9 w-full items-center gap-[7px] rounded-lg pr-2.5 pl-1.5 text-left motion-safe:transition-colors motion-safe:duration-300",run.status === "approval" ? "bg-fg-yellow-500/10" : "bg-fg-black/[0.055]")}>
        <span className="grid size-6 shrink-0 place-items-center rounded-md bg-background shadow-xs">{step.icon ?? <AgentMark />}</span>
        <span key={step.id + run.status} ref={enter} data-enter="roll" title={step.title} className={cn("min-w-0 flex-1 truncate leading-5 font-medium",labelTracking(step.title),enter && run.status === "running" && "forge-text-shimmer [animation-duration:1.5s]!")}>{step.title}</span>
        {run.status === "approval" && <code className="min-w-0 max-w-[40%] truncate rounded bg-background px-1 text-[11px] leading-4 @[290px]:max-w-[48%]" title={run.command}>{run.command}</code>}
        <span className="shrink-0 text-fg-grey-700 tabular-nums" aria-label={formatDuration(elapsedMs ?? step.duration, locale)}>{Math.floor(clock/60)}:{String(clock%60).padStart(2,"0")}</span>
      </button>}
      {!step && <div className="flex h-9 items-center gap-2 rounded-lg bg-fg-black/[0.05] px-2.5 motion-safe:animate-[forge-fade-up_380ms_ease-out]">
        <strong className="shrink-0 font-medium">{run.status === "done" ? t("完成用时 ","Finished in ") + formatDuration(elapsedMs ?? completed.reduce((sum,item) => sum+item.duration,0),locale) : labels[run.status]}</strong>
        <span className="truncate text-fg-grey-700" title={summary}>{summary}</span>
      </div>}
      {!!times.length && <div className="-my-1 flex h-3.5 gap-0.5 overflow-x-auto py-1 [scrollbar-width:none]" role="group" aria-label={t("各步骤耗时", "Step durations")}>
        {times.map(item => <button key={item.id} type="button" aria-haspopup="dialog" aria-expanded={detail?.id === item.id}
          aria-label={item.title + " · " + formatDuration(item.duration, locale)} title={item.title + " · " + formatDuration(item.duration, locale)} onClick={() => inspect(item)}
          style={{ flex: Math.max(1,item.duration) }}
          className={cn("relative min-w-1 rounded-[3px] focus-visible:outline-2 focus-visible:outline-offset-1 after:absolute after:-inset-y-1 after:inset-x-0 motion-safe:transition-[flex-grow,background-color] motion-safe:duration-[300ms,400ms] motion-safe:animate-[forge-recap-draw_420ms_ease-out]", item.failed ? "bg-fg-red-500" : run.status === "done" ? "bg-fg-green-500/30 hover:bg-fg-green-500" : item !== step ? "bg-fg-black/15 hover:bg-fg-black/40" : run.status === "approval" ? "bg-fg-yellow-500" : run.status === "running" ? "bg-fg-black" : "bg-fg-grey-400")} />)}
      </div>}
      {history.length > 0 && <ol className={cn("max-h-48 text-fg-grey-700 motion-safe:transition-[height] motion-safe:duration-[420ms]", expanded || history.length > 7 ? "overflow-y-auto" : "overflow-y-hidden")} style={{height:history.length*26}} aria-label={t("已完成步骤", "Finished steps")}>
        {history.map(item => <li key={item.id} className="motion-safe:animate-[forge-fade-up_460ms_ease-out]"><button type="button" className="flex h-[26px] w-full items-center gap-2 rounded-[7px] px-2 text-left leading-5 hover:bg-fg-black/5 focus-visible:outline-offset-[-2px] motion-safe:transition-colors motion-safe:duration-200" aria-haspopup="dialog" aria-expanded={detail?.id === item.id} onClick={() => inspect(item)}>
          <span className="grid size-[18px] shrink-0 place-items-center rounded bg-background ring-1 ring-fg-grey-200 [&_svg]:size-3">{item.icon ?? <AgentMark />}</span><span title={item.title} className={cn("min-w-0 flex-1 truncate",labelTracking(item.title))}>{item.title}</span>
          <span className={cn("shrink-0 text-xs tabular-nums",item.failed && "text-fg-red-500")}>{item.failed ? labels.failed : formatDuration(item.duration, locale)}</span>
        </button></li>)}
      </ol>}
      <footer className="-mx-1 flex min-h-7 flex-wrap items-center gap-1 text-fg-grey-700">
        {run.status === "approval" && onAction && <>
          <button type="button" title="Esc" aria-keyshortcuts="Escape" className={cn(rowAction,"after:hidden after:rounded after:bg-fg-black/5 after:px-1 after:text-[10px] after:leading-4 after:tracking-normal after:content-['Esc'] @[280px]:after:block")} onClick={() => onAction("reject")}>{t("拒绝", "Reject")}</button>
          <button type="button" title="Enter" aria-keyshortcuts="Enter" className={cn(accentButton,"h-[26px] px-2 py-0 text-xs after:hidden after:rounded after:bg-background/15 after:px-1 after:leading-4 after:tracking-normal after:content-['↵'] @[280px]:after:block",labelTracking(t("批准","Approve")))} onClick={() => onAction("approve")}>{t("批准", "Approve")}</button>
        </>}
        {run.status === "failed" && onRetry && <button type="button" className={rowAction} onClick={onRetry}>{t("重试","Try again")}</button>}
        {onAction && (run.status === "running" || run.status === "paused") && <span ref={enter} key={run.status} data-enter="morph" className="inline-flex gap-1">
          <button type="button" className={rowAction} onClick={() => onAction(run.status === "running" ? "pause" : "resume")}>{run.status === "running" ? <PauseLinear aria-hidden size={12}/> : <PlayBoldDuotone aria-hidden size={12}/>}{run.status === "running" ? t("暂停", "Pause") : t("继续", "Resume")}</button>
          <button type="button" className={rowAction} onClick={() => onAction("cancel")}><StopBold aria-hidden size={11}/>{t("取消", "Cancel")}</button>
        </span>}
        {run.status !== "idle" && <span className="ml-auto text-[11px] leading-5 tabular-nums">{Math.min(count, completed.length + Number(!!step && run.status !== "approval"))}/{count}</span>}
        {completed.length > 1 && <button type="button" aria-expanded={expanded} className={cn(rowAction,"gap-[5px] text-fg-grey-700")} onClick={() => { setExpanded(!expanded); onInspect?.(!expanded); }}>{expanded ? t("收起日志", "Hide log") : t("完整日志", "Full log")}<ArrowRightUpLinear aria-hidden size={12} className={cn("motion-safe:transition-transform motion-safe:duration-150", expanded && "rotate-180")}/></button>}
      </footer>
      <Modal open={!!detail} title={detail?.title ?? ""} locale={locale} onOpenChange={value => { if (!value) inspect(undefined); }}>
        {detail && <div className="space-y-2"><p>{name} · {model}</p><p>{detail.failed ? labels.failed : completed.some(step => step.id === detail.id) ? labels.done : labels[run.status]} · {formatDuration(detail.duration, locale)}</p>
          {detail.detail && <p>{detail.detail}</p>}
          {run.status === "approval" && run.step.id === detail.id && <code className="wrap-anywhere">{run.command}</code>}</div>}
      </Modal>
  </section>;
}

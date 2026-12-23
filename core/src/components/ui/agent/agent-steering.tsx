"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { ArrowUpLinear, CheckCircleBold } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type SteeringNote = { id: string; text: string; interrupted?: boolean };
export type SteeringStep = {
  id: string;
  label: string;
  durationMs?: number;
  applied?: SteeringNote[];
};
export type AgentSteeringProps = {
  steps: SteeringStep[];
  /** Zero-based active step. Use steps.length for a finished run. */
  current: number;
  paused: boolean;
  queue: SteeringNote[];
  onPauseChange: (paused: boolean) => void;
  onQueue: (text: string) => void;
  /** A queued note carries its ID so the host can remove it atomically. */
  onInterrupt: (text: string, queuedId?: string) => void;
  onRemove: (id: string) => void;
  title?: ReactNode;
  model?: string;
  elapsedMs?: number;
  motion?: "auto" | "none";
  placeholder?: string;
  onDraftChange?: (draft: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function AgentSteering({ model, motion: preference, placeholder, onDraftChange, elapsedMs, steps, current, paused, queue, onPauseChange, onQueue, onInterrupt, onRemove, title, locale = "zh", className }: AgentSteeringProps) {
  const [draft, updateDraft] = useState("");
  function setDraft(value: string) {
    updateDraft(value);
    onDraftChange?.(value);
  }
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const finished = current >= steps.length;
  const last = current === steps.length - 1;
  const submit = (now: boolean) => {
    const message = draft.trim();
    if (finished || !message) return;
    if (now || last) onInterrupt(message);
    else onQueue(message);
    setDraft("");
  };
  const hint=useId();
  const field=useRef<HTMLTextAreaElement>(null);
  const reduced=useReducedMotion(preference);
  const total=elapsedMs ?? steps.slice(0,current+1).reduce((sum,step)=>sum+(step.durationMs ?? 0),0);
  const state=finished ? text("已完成","Completed") : paused ? text("已暂停","Paused") : text("运行中","Running");
  const heading=title ?? text("运行中调整","Steer a run");
  const applied=text("已采纳","Picked up");
  const interrupted=text("立即应用","Interrupted");
  const immediate=text("立即应用","Interrupt now");
  const pauseLabel=paused ? text("继续","Resume") : text("暂停","Pause");
  const send=last ? text("立即应用","Apply now") : text("排到下一步","Queue for the next step");
  const timed=Number.isFinite(total) && total>=0;
  const transition={duration:reduced ? 0 : .48,ease:[.32,.72,.24,1] as const};
  const minutes=Math.floor(total/60000);
  const seconds=String(Math.floor(total/1000)%60).padStart(2,"0");
  const elapsed=minutes ? text(minutes+" 分 "+seconds+" 秒",minutes+"m "+seconds+"s") : text(Number(seconds)+" 秒",Number(seconds)+"s");
  const shortcut="inline-grid min-w-4 place-items-center rounded bg-background px-1 font-mono text-[10px] leading-4 tracking-normal text-fg-grey-700 shadow-xs ring-1 ring-inset ring-fg-grey-200";
  return <motion.section data-motion={reduced ? "none" : "auto"} data-status={finished ? "done" : paused ? "paused" : "running"} layout={reduced ? false : "size"} transition={transition}
    className={cn("forge-surface-card @container relative mx-auto w-full min-w-0 max-w-[460px] rounded-[10px] bg-background text-[13px] leading-[22px] text-fg-black shadow-xs ring-1 ring-fg-grey-200",className)}>
    <header className="flex min-h-[66px] flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-fg-grey-200 pr-3 pl-[15px] py-3 @max-[380px]:grid @max-[380px]:grid-cols-[auto_minmax(0,1fr)_auto] @max-[380px]:px-2.5">
      <svg aria-hidden viewBox="0 0 18 18" width="18" height="18" fill="currentColor" className={cn("shrink-0",paused && !finished ? "text-fg-yellow-700" : "text-foreground")}>
        <path d="M9 2Q9.8 7 14.4 7.7Q9.8 8.4 9 13.4Q8.2 8.4 3.6 7.7Q8.2 7 9 2Z"/>
        <circle cx="14" cy="14" r="1.2" opacity=".55"/>
      </svg>
      <div className="min-w-0 flex-1 basis-24">
        <h3 dir="auto" title={typeof heading==="string" ? heading : undefined} className={cn("truncate leading-5 font-medium",labelTracking(heading))}>{heading}</h3>
        <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700">
          {model && <><span title={model} className="truncate">{model}</span><span aria-hidden className="text-fg-grey-500">·</span></>}<span className="shrink-0">{finished ? text(steps.length+" 步",steps.length+" steps") : text(`第 ${Math.min(current+1,steps.length)} 步，共 ${steps.length} 步`,`Step ${Math.min(current+1,steps.length)} of ${steps.length}`)}</span>
        </div>
      </div>
      <span className="flex items-center gap-[7px] text-xs leading-[18px] text-fg-grey-700 tabular-nums @max-[380px]:col-start-2 @max-[380px]:row-start-2">
        <span aria-hidden className={cn("relative size-[7px] rounded-full",finished ? "bg-fg-green-500" : paused ? "bg-fg-yellow-500" : "bg-foreground")}>
          {!finished && !paused && !reduced && <motion.span className="absolute inset-0 rounded-full bg-foreground"
            initial={{opacity:.45,scale:.6}} animate={{opacity:0,scale:1.8}} transition={{duration:1.6,ease:"easeOut",repeat:Infinity}}/>}
        </span>
        <span><span className={labelTracking(state)}>{state}</span>{timed && !paused && " · "+elapsed}</span>
      </span>
      {!finished && <button type="button" aria-label={pauseLabel} title={pauseLabel} className="grid size-[31px] motion-safe:transition-colors motion-safe:duration-[160ms] place-items-center rounded-md @max-[380px]:col-start-3 @max-[380px]:row-span-2 @max-[380px]:row-start-1 ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 pointer-coarse:size-9" onClick={()=>onPauseChange(!paused)}>
        <span className="sr-only">{pauseLabel}</span>
        {paused ? <svg aria-hidden width="14" height="14" viewBox="0 0 14 14"><path d="M3 1v12l10-6z" fill="currentColor"/></svg> : <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="3.5" width="2.5" height="9" rx="1"/><rect x="9.5" y="3.5" width="2.5" height="9" rx="1"/></svg>}
      </button>}
    </header>
    <ol aria-label={text("执行计划","Plan")} className="px-[15px] py-[12.5px] @max-[380px]:px-2.5">
      {steps.map((step,i)=><motion.li layout={!reduced && "position"} transition={transition} key={step.id} data-status={i<current ? "done" : i===current ? "active" : "pending"} aria-current={i===current ? "step" : undefined} className="relative flow-root">
        {i<steps.length-1 && <span aria-hidden className="absolute top-[26px] -bottom-[7px] left-[9px] border-l border-fg-grey-200"/>}
        <div className="flex min-h-[33px] items-start gap-2.5 py-[5.5px]">
          <motion.span aria-hidden key={i<current ? "done" : i===current ? "active" : "pending"} className="grid h-[22px] w-[19px] shrink-0 place-items-center"
            initial={reduced ? false : {opacity:0,scale:.6}} animate={{opacity:1,scale:1}} transition={{...transition,duration:reduced ? 0 : .36}}>
            {i<current ? <CheckCircleBold size={16} className="text-foreground"/> :
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" className={cn(i===current ? "text-foreground" : "text-fg-grey-500",i===current && !paused && !reduced && "motion-safe:animate-[spin_900ms_linear_infinite]")}>
                <circle cx="8" cy="8" r="6" strokeWidth={i===current ? 1.6 : 1.2} strokeDasharray={i===current ? undefined : "2 2.2"} strokeOpacity={i===current ? .2 : 1}/>
                {i===current && <path d="M8 2a6 6 0 0 1 6 6" strokeWidth="1.6" strokeLinecap="round"/>}
              </svg>}
          </motion.span>
          <span dir="auto" title={step.label} className={cn("min-w-0 flex-1 wrap-anywhere motion-safe:transition-colors motion-safe:duration-[240ms]",labelTracking(step.label),i===current && !paused && !reduced && "forge-text-shimmer [animation-duration:2200ms]!",i===current ? "font-medium text-fg-black" : i<current ? "text-fg-grey-700" : "text-fg-grey-600")}>{step.label}</span>
          {step.durationMs!==undefined && i<=current && <span className="shrink-0 text-xs leading-[22px] text-fg-grey-600 tabular-nums">{formatDuration(step.durationMs,locale)}</span>}
        </div>
        {step.applied?.map(note=><motion.div key={note.id} layoutId={reduced ? undefined : hint+note.id} transition={{...transition,duration:reduced ? 0 : .62}}
          className="relative mb-1.5 ml-7 flex min-h-[26px] items-center gap-1.5 rounded-md bg-fg-black/[0.03] py-1 pr-2 pl-1.5 text-xs leading-[18px] ring-1 ring-inset ring-fg-black/5">
          {!reduced && <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-md bg-foreground/[0.03] ring-1 ring-inset ring-foreground/25" initial={{opacity:1}} animate={{opacity:[1,1,0]}} transition={{duration:1.4,times:[0,.3,1],ease:"easeOut"}}/>}
          <span aria-hidden className="text-fg-grey-600">↳</span>
          <span className="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere">{note.text}</span>
          <span className={cn("shrink-0 font-medium text-foreground",labelTracking(note.interrupted ? interrupted : applied))}><span aria-hidden>✓ </span>{note.interrupted ? interrupted : applied}</span>
        </motion.div>)}
      </motion.li>)}
    </ol>
    <div className="sr-only" role="status" aria-atomic="true">{state} · {queue.map(n=>text("已排队 ","Queued ")+n.text).join("、")}
      {steps[current]?.applied?.map(n=><span key={n.id}>{n.interrupted ? text("立即应用 ","Interrupted ") : text("已采纳 ","Picked up ")}{n.text}</span>)}</div>
    {!finished && <>
      {!!queue.length && <motion.div layout={!reduced} initial={reduced ? false : {opacity:0}} animate={{opacity:1}} transition={{...transition,duration:reduced ? 0 : .36}} className="grid gap-1.5 border-t border-fg-grey-200 px-[15px] py-2 text-xs leading-[18px] text-fg-grey-700 @max-[380px]:px-2.5">
        <p><span className={labelTracking(text("等待下一步","Queued for next step"))}>{text("等待下一步","Queued for next step")}</span> <span className="ml-1 rounded bg-fg-black/5 px-1.5 tabular-nums">{queue.length}</span></p>
        {queue.map(note=><motion.div key={note.id} layoutId={reduced ? undefined : hint+note.id} transition={transition} className="flex items-center gap-1 rounded-lg py-1 pr-1 ring-1 ring-inset ring-fg-grey-200 before:mr-1 before:h-4 before:w-0.5 before:rounded before:bg-foreground">
          <span className="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere">{note.text}</span>
          <button type="button" aria-label={text("立即应用","Now")+" · "+note.text} className={cn("shrink-0 rounded px-1.5 py-1 hover:bg-fg-grey-100",labelTracking(text("立即应用","Now")))} onClick={()=>{onInterrupt(note.text,note.id);field.current?.focus();}}>{text("立即应用","Now")}</button>
          <button type="button" className="size-6 shrink-0 rounded hover:bg-fg-grey-100" aria-label={text("移除","Remove")+" · "+note.text} onClick={()=>{onRemove(note.id);field.current?.focus();}}>×</button>
        </motion.div>)}
      </motion.div>}
      <motion.form layout={!reduced && "position"} transition={transition} className="space-y-2 border-t border-fg-grey-200 pt-2.5 pr-3 pb-[11px] pl-[15px] @max-[380px]:px-2.5" onSubmit={e=>{e.preventDefault();submit(false);field.current?.focus();}}>
        <div className="flex min-h-10 items-end gap-2 rounded-lg bg-fg-black/[0.045] py-1 pr-1 pl-2.5 ring-1 ring-inset ring-fg-grey-200 focus-within:ring-foreground motion-safe:transition-shadow motion-safe:duration-[160ms]">
          <textarea ref={field} rows={1} dir="auto" aria-keyshortcuts="Enter Meta+Enter Control+Enter Escape" className="max-h-32 min-h-8 min-w-0 flex-1 resize-none bg-transparent py-[5px] leading-[22px] outline-none [field-sizing:content]"
            aria-label={text("补充指令","Steering note")} aria-describedby={hint} value={draft} placeholder={placeholder || text("补充执行要求…","Steer the agent…")}
            onChange={event=>setDraft(event.target.value)}
            onKeyDown={event=>{
              if(event.nativeEvent.isComposing || event.nativeEvent.keyCode===229)return;
              if(event.key==="Escape"){event.preventDefault();setDraft("");return;}
              if(event.key!=="Enter" || event.shiftKey)return;
              event.preventDefault();
              if(!event.repeat)submit(event.metaKey || event.ctrlKey);
            }}/>
          <button type="submit" aria-label={send} title={send} disabled={!draft.trim()} className="grid size-[31px] shrink-0 place-items-center rounded-md bg-foreground text-background disabled:opacity-20 motion-safe:transition-opacity motion-safe:duration-[160ms] pointer-coarse:size-9"><ArrowUpLinear size={17}/></button>
        </div>
        <div id={hint} className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs leading-[18px] text-fg-grey-700">
          <span className="inline-flex items-center gap-1"><kbd className={shortcut}>↵</kbd> {last ? text("最后一步，立即应用","Apply now") : text("下一步","Next step")}</span>
          {!last && <button type="button" className={cn("inline-flex items-center gap-1",labelTracking(immediate))} disabled={!draft.trim()} onClick={()=>{submit(true);field.current?.focus();}}><kbd className={shortcut}>⌘ / Ctrl</kbd> <kbd className={shortcut}>↵</kbd> {immediate}</button>}
        </div>
      </motion.form>
    </>}
  </motion.section>;
}

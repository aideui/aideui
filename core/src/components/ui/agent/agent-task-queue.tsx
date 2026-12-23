"use client";

import { motion as animated } from "motion/react";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, AltArrowUpLinear, ClockCircleLinear, CheckCircleLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type QueueJob = { id: string; title: string; description: string; duration: number; tools?: number; icon?: ReactNode };
export type AgentTaskQueueProps = {
  agent: string;
  progress?: number;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onHoldChange?: (held: boolean) => void;
  /** Duration is elapsed time for the current job and estimated time for waiting jobs. */
  current?: QueueJob;
  waiting: QueueJob[];
  completedToday: number;
  onRemove?: (id: string) => void;
  onReorder?: (jobs: QueueJob[]) => void;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};

function QueueMark({active}: {active:boolean}) {
  return <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 place-items-center">
    {[0,1,2,3,4,5,6,7,8].map(i=><span key={i} className={cn("size-[3px] rounded-[0.5px] bg-current",active && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} style={{opacity:[.25,.5,.75,.4,1,.7,.25,.8,.3][i],animationDelay:120*(Math.floor(i/3)+i%3)+"ms"}}/>)}
  </span>;
}

function QueueCount({ value, reduced }: { value: number; reduced: boolean }) {
  const digits = String(value);
  return <span className="inline-flex overflow-hidden align-bottom tabular-nums">
    {[...digits].map((digit,index) => (
      <span key={digits.length-index} className="inline-grid">
        <animated.span key={digit} initial={reduced ? false : {y:"75%",opacity:0}} animate={{y:0,opacity:1}}
          transition={{duration:reduced ? 0 : .52,ease:[.32,.72,0,1]}}>{digit}</animated.span>
      </span>
    ))}
  </span>;
}

export function AgentTaskQueue({ agent, progress, motion, open, defaultOpen=false, onOpenChange, onHoldChange, current, waiting, completedToday, onRemove, onReorder, locale = "zh", className }: AgentTaskQueueProps) {
  const listId=useId();
  const reduced = useReducedMotion(motion);
  const list = useRef<HTMLOListElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restore = useRef<string | null>(null);
  const previous = useRef(new Map<string,number>());
  const [shown, setShown]=useState(defaultOpen);
  const expanded=open ?? shown;
  const [hover, point]=useState(false);
  const [focused, focus]=useState(false);
  const held=expanded && !!waiting.length && (hover || focused);
  useEffect(()=>{onHoldChange?.(held);},[held,onHoldChange]);
  useEffect(()=>()=>onHoldChange?.(false),[onHoldChange]);
  const done=progress!=null && progress>=1;
  const toggle=()=>{setShown(!expanded);onOpenChange?.(!expanded);};
  const [dragging, setDragging] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const visible = expanded ? waiting : current ? [] : waiting.slice(0, 1);
  const hidden = waiting.length - visible.length;

  // Keep the same job focused when moving it disables or removes its action.
  useLayoutEffect(() => {
    const elements = Array.from(list.current?.querySelectorAll<HTMLElement>("[data-job]") ?? []);
    if (restore.current) {
      const row = elements.find(el=>el.dataset.job===restore.current);
      (row?.querySelector<HTMLButtonElement>("button:enabled") ?? trigger.current ?? heading.current)?.focus({preventScroll:true});
      restore.current = null;
    }
    const origins = previous.current;
    const positions = new Map<string,number>();
    elements.forEach((el,i)=>{
      const id = el.dataset.job!;
      const top=el.offsetTop;
      positions.set(id,top);
      if (reduced || !el.animate || !origins.size) return;
      const old = origins.get(id);
      if (old === top) return;
      const start = old===undefined ? (i ? Math.min(2,i)*8 : 12) : old;
      el.animate([
        {transform:`translateY(${start-top}px) scale(${old===undefined ? .92 : 1})`,opacity:old===undefined ? 0 : 1},
        {transform:"none",opacity:1},
      ],{duration:520,easing:"cubic-bezier(.32,.72,0,1)"});
    });
    previous.current = positions;
  }, [expanded, current?.id, waiting, reduced]);

  const move = useCallback((id: string, to: number) => {
    const from = waiting.findIndex(job => job.id === id);
    if (!onReorder || from < 0 || from === to || to < 0 || to >= waiting.length) return;
    const jobs = waiting.slice();
    jobs.splice(to, 0, ...jobs.splice(from, 1));
    if (list.current?.contains(document.activeElement)) restore.current = id;
    onReorder(jobs);
  },[waiting,onReorder]);

  function card(job: QueueJob, index: number) {
    const running = index === -1;
    const sortable = !running && expanded && !!onReorder && waiting.length > 1;
    const actions=!running && !hidden && (!!onRemove || (sortable && index>0));
    const state=running ? done ? t("已完成","Done") : t("执行中","Working now") : index===0 ? t("下一项","Up next") : t("等待中","Queued")+" · #"+(index+(current ? 2 : 1));
    return <li key={job.id} data-job={job.id} draggable={sortable}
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
        if (e.nativeEvent.isComposing || !sortable || !e.altKey || !["ArrowUp", "ArrowDown"].includes(e.key)) return;
        e.preventDefault();
        move(job.id, index + (e.key === "ArrowUp" ? -1 : 1));
      }}
      className={cn("group relative h-[108px] min-w-0 rounded-[10px] bg-background py-3 pr-3.5 pl-3 shadow-xs ring-1 ring-fg-black/5 motion-safe:transition-shadow motion-safe:duration-[360ms] [[data-theme=dark]_&]:bg-fg-grey-100",actions && "pointer-coarse:h-[140px]",running && done && !reduced && !held && "motion-safe:animate-[forge-surface-out_440ms_ease-out_550ms]",sortable && "cursor-grab hover:shadow-sm focus-within:shadow-sm",dragging===job.id && "opacity-50")}>
      <div className="flex h-5 items-center gap-2">
        {running ? <QueueMark active={!done && !reduced}/> : <span className="grid size-4 shrink-0 place-items-center text-fg-grey-600">{job.icon ?? index+1}</span>}
        <strong title={job.title} className={cn("min-w-0 flex-1 truncate text-[13px] leading-5 font-medium",labelTracking(job.title))}>{job.title}</strong>
        {sortable && <span className="flex gap-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100">
          {[-1,1].map(delta=><button key={delta} type="button" className="grid size-6 cursor-pointer place-items-center rounded hover:bg-fg-grey-100 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-30 pointer-coarse:size-7"
            disabled={index+delta<0 || index+delta>=waiting.length}
            aria-label={(delta<0 ? t("上移","Move up") : t("下移","Move down"))+" "+job.title}
            onClick={()=>move(job.id,index+delta)}>
            {delta<0 ? <AltArrowUpLinear size={15}/> : <AltArrowDownLinear size={15}/>}
          </button>)}
        </span>}
      </div>
      <p title={job.description} className="mt-0.5 ml-6 line-clamp-2 h-9 text-xs leading-[18px] text-fg-grey-800">{job.description}</p>
      <div className="mt-2 ml-6 flex h-[18px] items-center gap-2 text-fg-grey-700">
        <span className="mr-auto flex min-w-0 items-center gap-1.5 truncate">
          {running && (done ? <CheckCircleLinear className="text-fg-green-600" size={14}/> :
            <svg aria-hidden viewBox="0 0 16 16" className={cn("size-[13px] shrink-0 text-fg-black motion-safe:transition-colors motion-safe:duration-[240ms]",progress==null && "motion-safe:animate-spin")}>
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".2"/>
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" pathLength="1" strokeDasharray={Math.min(1,Math.max(0,progress ?? .3))+" 1"} transform="rotate(-90 8 8)" className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-300"/>
            </svg>)}
          {!running && <span aria-hidden className={cn("size-[13px] shrink-0 rounded-full border",index===0 ? "border-fg-black bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)] text-fg-black" : "border-dashed border-fg-grey-500")}/>}
          {running && !done && !reduced ? <animated.span className={cn("truncate bg-linear-to-r from-fg-grey-700 via-fg-black to-fg-grey-700 bg-size-[200%_100%] bg-clip-text text-transparent forced-colors:text-fg-black",labelTracking(state))}
            animate={{backgroundPositionX:["100%","0%"]}} transition={{duration:2.2,repeat:Infinity,ease:"linear"}}>{state}</animated.span> :
            <span className={cn("truncate",labelTracking(state))}>{state}</span>}
        </span>
        <span className={cn("inline-flex min-w-0 items-center gap-1 truncate",actions && "pointer-fine:group-hover:opacity-0 pointer-fine:group-focus-within:opacity-0")}><ClockCircleLinear size={12}/><span className="truncate">{!running && "≈"}{formatDuration(job.duration,locale).replace(/\.0(?= |s)/,"")}</span></span>
        {job.tools!=null && <span className={cn("inline-flex shrink-0 items-center gap-1 border-l border-fg-grey-300 pl-2",actions && "pointer-fine:group-hover:opacity-0 pointer-fine:group-focus-within:opacity-0")}>
          <svg aria-hidden width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"><path d="M14 4.4a4 4 0 0 1-5 5l-5 5a1.7 1.7 0 0 1-2.4-2.4l5-5a4 4 0 0 1 5-5L9 4.6 11.4 7Z" /></svg>
          <span className="sr-only">{t("工具","Tools")}</span>{job.tools}
        </span>}
        {actions && <span className="absolute right-3 bottom-2 flex gap-2 rounded bg-background px-1 py-1 text-xs opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 pointer-coarse:opacity-100 pointer-coarse:py-0 [[data-theme=dark]_&]:bg-fg-grey-100">
        {sortable && index>0 && <button type="button" className="shrink-0 cursor-pointer rounded text-fg-black hover:underline focus-visible:outline-2 pointer-coarse:min-h-8" aria-label={t("优先执行 ","Run next ")+job.title} onClick={()=>move(job.id,0)}>{t("优先执行","Run next")}</button>}
        {!running && !hidden && onRemove && <button type="button" className="shrink-0 cursor-pointer rounded hover:text-fg-red focus-visible:outline-2 pointer-coarse:min-h-8" data-remove-job aria-label={t("移除 ","Remove ")+job.title} onClick={event=>{
          const buttons = event.currentTarget.closest("ol")!.querySelectorAll<HTMLButtonElement>("[data-remove-job]");
          const next = buttons[index + 1] ?? buttons[index - 1] ?? event.currentTarget.closest("section")?.querySelector<HTMLElement>("h3");
          next?.focus();
          onRemove(job.id);
        }}>{t("移除", "Remove")}</button>}
        </span>}
      </div>
    </li>;
  }

  const extraRows=hidden ? 0 : onRemove ? visible.length : expanded && onReorder ? Math.max(0,visible.length-1) : 0;
  const baseHeight=108 + (visible.length+(current?1:0)-1)*116 + Math.min(2,hidden)*7.7;
  return <section onKeyDown={event=>{
    if (expanded && event.key==="Escape" && !event.nativeEvent.isComposing && waiting.length) {
      event.stopPropagation();
      trigger.current?.focus();
      toggle();
    }
  }} aria-label={agent} className={cn("mx-auto flex w-full min-w-0 max-w-[360px] flex-col gap-2.5 text-xs text-fg-black tabular-nums [overflow-wrap:anywhere]",motion==="none" && "[&_*]:animate-none [&_*]:transition-none",className)}>
    <header className="flex h-7 items-center gap-2 px-1 text-[13px]">
      <QueueMark active={!!current && !done && !reduced}/>
      <h3 ref={heading} tabIndex={-1} className={cn("truncate font-medium leading-5",labelTracking(agent))}>{agent}</h3>
      <span className="mr-auto shrink-0 leading-5 text-fg-grey-700"><QueueCount value={waiting.length} reduced={reduced}/>{t(" 项等待"," waiting")}</span>
      {waiting.length>0 && <button ref={trigger} type="button" className={cn("flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md text-fg-grey-700 hover:text-fg-black focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]",locale==="zh" && "tracking-[0.04em]")} aria-expanded={expanded} aria-controls={listId} onClick={toggle}>
        {expanded ? t("收起","Collapse") : t("展开全部","Show all")}<AltArrowDownLinear size={12} className={cn("motion-safe:transition-transform",expanded && "rotate-180")}/>
      </button>}
    </header>
    <span aria-live="polite" className="sr-only absolute">{current && current.title+(done ? t(" 已完成"," done") : t(" 执行中"," working"))}</span>
    {!current && !waiting.length ? <p role="status">{t("队列已清空","Queue empty")}</p> :
      <div className={cn("relative [--queue-extra:0px] pointer-coarse:[--queue-extra:32px]",!reduced && "motion-safe:transition-[height] motion-safe:duration-[520ms] motion-safe:ease-[cubic-bezier(.32,.72,0,1)]")}
        style={{height:extraRows ? "calc("+baseHeight+"px + "+extraRows+" * var(--queue-extra))" : baseHeight}} onMouseEnter={()=>point(true)} onMouseLeave={()=>point(false)}
        onFocus={()=>focus(true)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))focus(false);}}>
        {[2,1].map(level=>hidden>=level && <div key={level} aria-hidden className="absolute h-8 rounded-[10px] bg-background shadow-xs ring-1 ring-fg-black/5 [[data-theme=dark]_&]:bg-fg-grey-100" style={{insetInline:level*7.2,top:76+level*7.7}}/>)}
        <ol ref={list} id={listId} className="relative space-y-2">
          {current && card(current,-1)}
          {visible.map(card)}
        </ol>
        {hidden>0 && <button type="button" tabIndex={-1} onClick={()=>{trigger.current?.focus({preventScroll:true});toggle();}} aria-label={t("展开队列","Expand queue")} className="absolute inset-0 cursor-pointer rounded-xl"/>}
      </div>}
    <footer className="flex flex-wrap justify-between gap-1 px-1 pt-0.5 leading-4 text-fg-grey-700">
      <span>{t("今日完成 ","")}<QueueCount value={completedToday} reduced={reduced}/>{t(" 项"," done today")}</span>
      <span>{held && onHoldChange ? t("查看时暂停","Paused while you look") : expanded && onReorder && waiting.length>1 ? t("拖动或 Alt + ↑/↓ 调序","Drag or Alt + ↑/↓ to reorder") : t("逐项执行","One at a time")}</span>
    </footer>
  </section>;
}

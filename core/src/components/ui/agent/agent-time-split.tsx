"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentTimeSplitProps = {
  title: ReactNode;
  /** Number of marks in the strip, constrained to 12–160. */
  ticks?: number;
  live?: boolean;
  icon?: ReactNode;
  formatDuration?: (ms: number) => string;
  /** Navigation destination. Takes precedence over onOpen. */
  href?: string;
  onOpen?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
} & (
  | { minutes: { working: number; tools: number; waiting: number; idle: number }; slices?: never }
  | { slices: { id: string; label: string; ms: number; color?: string }[]; minutes?: never }
);

// Assign the remaining slots by largest deficit, including tiny nonzero activities.
function allocate(values: number[], slots: number, minimum = 0) {
  const total = values.reduce((a,b) => a+b, 0);
  const counts = values.map(n => n > 0 ? minimum : 0);
  if (!total) return counts;
  for (let i=counts.reduce((a,b)=>a+b,0); i<slots; i++) {
    const deficit = values.map((n,j) => n / total * slots - counts[j]);
    counts[deficit.indexOf(Math.max(...deficit))]++;
  }
  return counts;
}

export function AgentTimeSplit({ title, minutes, slices, ticks = 60, live, icon, formatDuration, href, onOpen, locale = "zh", motion = "auto", className }: AgentTimeSplitProps) {
  const [hover, setHover] = useState<string>();
  const [selected, select] = useState<string>();
  const stripRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const defaults = [
    { key: "working", name: text("工作", "Working"), color: "bg-fg-grey-800" },
    { key: "tools", name: text("工具调用", "Tool calls"), color: "bg-fg-violet-400" },
    { key: "waiting", name: text("等你确认", "Waiting on you"), color: "forge-activity-wait" },
    { key: "idle", name: text("空闲", "Idle"), color: "bg-fg-yellow-500" },
  ] as const;
  const parts = slices ?? defaults.map(({key,name}) => ({id:key,label:name,ms:minutes[key]*60000,color:undefined}));
  const values = parts.map(p => Number.isFinite(p.ms) ? Math.max(0,p.ms) : 0);
  const total = values.reduce((a,b)=>a+b,0);
  const count = Math.min(160,Math.max(12,Number.isFinite(ticks) ? Math.round(ticks) : 60,values.filter(Boolean).length));
  const shares = allocate(values,100);
  const counts = allocate(values,count,values.filter(Boolean).length<=count ? 1 : 0);
  const strip = counts.flatMap((n,i)=>Array<number>(n).fill(i));
  const active = parts.find(part=>part.id===hover)?.id ?? parts.find(part=>part.id===selected)?.id;
  const boundary = counts[0]-1;
  useLayoutEffect(()=>{
    if (reduced || !stripRef.current) return;
    const animations = Array.from(stripRef.current.children, (tick,index) => tick.animate?.(
      [{transform:"scaleY(.2)",opacity:0},{transform:"scaleY(1)",opacity:1}],
      {duration:420,delay:index*9,easing:"cubic-bezier(.32,.72,.24,1)",fill:"backwards"}
    ));
    return ()=>animations.forEach(animation=>animation?.cancel());
  },[reduced,count]);
  useLayoutEffect(()=>{
    if (reduced || !live || boundary < 0) return;
    const tick=stripRef.current?.children[boundary];
    const animation=tick?.animate?.(
      [{backgroundPosition:"0% 100%"},{backgroundPosition:"0% -100%"}],
      {duration:1300,iterations:Infinity}
    );
    return ()=>animation?.cancel();
  },[reduced,live,boundary]);
  const duration = formatDuration ?? ((ms:number) => {
    const min=Math.round(ms/60000);
    return Math.floor(min/60)+text("时 ","h ")+String(min%60).padStart(2,"0")+text("分","m");
  });
  const heading = typeof title === "string" ? title : text("时间分配","Time split");
  const totalLabel = duration(total);
  const action = <><span className={labelTracking(text("打开","Open"))}>{text("打开","Open")}</span><ArrowRightLinear aria-hidden className="text-fg-grey-600 motion-safe:transition-colors motion-safe:duration-[160ms]" size={14}/></>;
  const control = "inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-background pr-2 pl-2.5 text-[13px] leading-5 font-medium shadow-xs ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]";
  const color = (i:number) => defaults[i]?.color ?? "bg-fg-grey-400";
  const dim = (i:number) => cn(!reduced && "transition-[background-color,opacity] duration-200", active && active!==parts[i]?.id && "opacity-30");
  return <section data-motion={reduced ? "none" : "auto"} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[500px] rounded-xl bg-fg-grey-100 p-0.5 text-xs text-fg-black tabular-nums ring-1 ring-fg-grey-200",className)}
    onMouseLeave={()=>setHover(undefined)} onKeyDown={e=>{if(e.key==="Escape"){select(undefined);setHover(undefined);}}}>
    <header className="flex h-12 items-center gap-2.5 pr-2.5 pl-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-background text-fg-violet-500 shadow-xs ring-1 ring-fg-grey-200">{icon ?? (
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="9" r="5.25"/><path d="M8 6.5V9l1.6 1.2M6.5 1.75h3M12 4.5l1-1"/>
        </svg>
      )}</span>
      <h3 title={typeof title==="string" ? title : undefined} dir="auto" className={cn("mr-auto truncate text-sm leading-5 font-medium",labelTracking(title))}>{title}</h3>
      {href ? <a className={control} href={href}>{action}</a> : onOpen && <button type="button" className={control} onClick={onOpen}>{action}</button>}
    </header>
    <div className="space-y-3 rounded-[10px] bg-background px-3 py-4 shadow-xs @[416px]:px-[18px] @[416px]:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <strong className="min-w-0 text-lg leading-6 font-medium wrap-anywhere">{totalLabel}</strong>
        <div aria-hidden className="hidden min-w-0 flex-wrap gap-3.5 leading-[18px] text-fg-grey-700 @[416px]:flex">
          {parts.map((part,i)=><span key={part.id} onMouseEnter={()=>setHover(part.id)} onMouseLeave={()=>setHover(undefined)} className={cn("inline-flex min-w-0 items-center gap-1.5 wrap-anywhere",labelTracking(part.label),dim(i))}>
            <i className={cn("size-2 shrink-0 rounded-[2px]",color(i))} style={{backgroundColor:part.color}}/>{part.label}</span>)}
        </div>
      </div>
      <div ref={stripRef} aria-hidden className="flex h-5" style={{gap:"min(2px,"+40/count+"%)"}} onMouseLeave={()=>setHover(undefined)}>
        {Array.from({length:count},(_,j)=>{
          const i=strip[j],part=parts[i];
          return <i key={j} data-activity={part?.id} onMouseEnter={()=>setHover(part?.id)}
            className={cn("origin-bottom flex-1 rounded-[1.5px]",part ? color(i) : "bg-fg-grey-200",dim(i),
              !reduced && live && j===boundary && "bg-linear-to-b from-transparent via-background/65 to-transparent bg-size-[100%_300%] bg-no-repeat")}
            style={{backgroundColor:part?.color}}/>;
        })}
      </div>
      <ul aria-label={heading + text("，",": ") + totalLabel} className="grid grid-cols-2 gap-3 @[416px]:grid-cols-4">
        {parts.map((part,i)=>{
          const time=duration(values[i]);
          return <li key={part.id} className="min-w-0">
          <button type="button" aria-pressed={selected===part.id} aria-label={part.label + text("，",": ") + time + text("，",", ") + shares[i] + "%"}
          onMouseEnter={()=>setHover(part.id)} onMouseLeave={()=>setHover(undefined)}
          onFocus={()=>setHover(part.id)} onBlur={()=>setHover(undefined)}
          onClick={()=>{select(selected===part.id ? undefined : part.id);setHover(undefined);}}
          onKeyDown={event=>{
            const next = {ArrowRight:(i+1)%parts.length,ArrowLeft:(i+parts.length-1)%parts.length,Home:0,End:parts.length-1}[event.key];
            if(next===undefined)return;
            event.preventDefault();
            event.currentTarget.closest("ul")?.querySelectorAll("button")[next]?.focus();
          }}
          className={cn("flex h-full w-full min-w-0 cursor-pointer gap-2 rounded text-left focus-visible:outline-2 aria-pressed:bg-fg-grey-100",dim(i))}>
          <i className={cn("my-0.5 w-0.5 shrink-0 rounded",color(i))} style={{backgroundColor:part.color}}/>
          <span className="min-w-0 wrap-anywhere"><span dir="auto" className={cn("mb-0.5 block text-xs leading-[18px] text-fg-grey-700 @[416px]:sr-only",labelTracking(part.label))}>{part.label}</span>
            <strong className="block text-[13px] leading-5 font-medium">{time}</strong>
            <span className="block text-[11px] leading-[14px] text-fg-grey-700">{shares[i]}%</span></span>
          </button></li>;
        })}
      </ul>
    </div>
  </section>;
}

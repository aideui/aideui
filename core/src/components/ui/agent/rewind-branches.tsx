"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { RefreshLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { formatTokens, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RewindAttempt = {
  id: string;
  name: string;
  start: number;
  from?: { attempt: string; checkpoint: string };
  checkpoints: { id: string; label: string; at: number; tokens: number }[];
};
export type RewindBranchesProps = {
  title: ReactNode;
  attempts: RewindAttempt[];
  now: number;
  duration: number;
  capacity: number;
  controls?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

function AttemptMark({ index, live }: { index: number; live: boolean }) {
  const marks = ["101111101", "110010111", "101101111"];
  return <span aria-hidden className="grid size-3.5 shrink-0 grid-cols-3 gap-px">
    {Array.from(marks[index % marks.length], (bit, i) => <i key={i}
      className={cn("rounded-[0.5px]", bit === "1" && "bg-current", live && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")}
      style={{ animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms" }} />)}
  </span>;
}

export function RewindBranches({ title, attempts, now, duration, capacity, controls, locale = "zh", className }: RewindBranchesProps) {
  const [highlight, setHighlight] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [hover, setHover] = useState<string>();
  const time = Math.max(0, Math.min(now, duration));
  const x = (ms: number) => 100 * Math.min(duration, Math.max(ms, 0)) / Math.max(duration,1);
  const started = attempts.filter(a => a.start <= time);
  const current = started.at(-1);
  const byId = new Map(started.map(a => [a.id,a]));
  const focused = byId.get(hover ?? highlight ?? "");
  // Each ancestor contributes only the prefix retained at the fork.
  function lineage(leaf?: RewindAttempt) {
    const limits = new Map<string,number>();
    let branch = leaf;
    let cutoff = time;
    while (branch && !limits.has(branch.id)) {
      limits.set(branch.id, cutoff);
      const source = branch.from;
      if (!source) break;
      const parent = byId.get(source.attempt);
      const fork = parent?.checkpoints.find(c => c.id === source.checkpoint);
      if (!fork || fork.at > branch.start) break;
      cutoff = fork.at;
      branch = parent;
    }
    return limits;
  }
  const retained = lineage(current);
  const highlighted = lineage(focused);
  const tokens = (a: RewindAttempt, limit: number) => a.checkpoints.reduce((sum,c) => sum + (c.at <= limit ? c.tokens : 0),0);
  const used = started.reduce((sum,a) => sum + tokens(a, retained.get(a.id) ?? -1),0);
  const discarded = started.reduce((sum,a) => sum + tokens(a,time),0) - used;
  const clock = (n: number) => Math.floor(n/60000) + ":" + String(Math.floor(n/1000)%60).padStart(2,"0");
  // On the 620px minimum track the marker extends about 16px on each side.
  // Keep the grid line, but hide its rightward timestamp while the marker passes.
  const tickVisible = (ms: number) => {
    const distance = (x(time) - x(ms)) * 6.2;
    return distance < -20 || distance > (duration >= 3600000 ? 78 : 52);
  };
  const tick = duration<20000 ? Math.max(1,Math.ceil(duration/4)) : Math.ceil(duration/20000)*5000;
  const palette = ["text-fg-black", "text-fg-grey-700", "text-fg-grey-800"];
  const live = time < duration ? current : undefined;
  const next = live?.checkpoints.find(c => c.at > time);
  const previous = live?.checkpoints.filter(c => c.at <= time).at(-1)?.at ?? live?.start ?? 0;
  // A running block is an estimate only; committed totals stay checkpoint-based.
  const estimate = next ? Math.round(next.tokens * (time - previous) / (next.at - previous)) : 0;
  const path = focused ? highlighted : retained;
  const [detail,setDetail] = useState<{attempt:string; checkpoint:string}>();
  const selected = byId.get(detail?.attempt ?? "")?.checkpoints.find(c => c.id === detail?.checkpoint && c.at <= time);
  const laneHeight = attempts.length * 52;
  const track = useRef<HTMLDivElement>(null);
  const manual = useRef(false);
  useEffect(()=>{
    const viewport = track.current;
    if (!viewport) return;
    if (time === 0) manual.current = false;
    if (!manual.current && viewport.scrollWidth > viewport.clientWidth) {
      viewport.scrollLeft = Math.max(0,(viewport.scrollWidth-152)*time/Math.max(duration,1) - viewport.clientWidth*0.7);
    }
  },[time,duration]);
  return <section aria-label={text("回退分支", "Rewind branches")} className={cn("forge-surface-card w-full min-w-0 max-w-[772px] rounded-xl bg-fg-grey-50 text-[13px] leading-5 text-fg-black tabular-nums ring-1 ring-inset ring-fg-grey-200",className)}
    onKeyDown={e=>{if(e.key==="Escape"){setHighlight(undefined);setHover(undefined);setDetail(undefined);}}}>
    <div className="rounded-xl bg-background shadow-sm ring-1 ring-inset ring-fg-grey-200">
      <header className="flex min-h-[51px] flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-fg-grey-200 py-2 pr-3 pl-4 [&>div]:mt-0">
        <RefreshLinear size={16} className="text-fg-grey-700" />
        <h3 className={cn("font-medium [overflow-wrap:anywhere]", labelTracking(title))}>{title}</h3>
        <span className="mr-auto flex min-w-0 items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">
          {live && <i aria-hidden className="size-2.5 shrink-0 rounded-full border border-fg-grey-300 border-t-foreground motion-safe:animate-spin" />}
          {current?.name} {time >= duration ? text("已完成","complete") : text("进行中","at work")}
        </span>
        <span className="rounded-md bg-fg-grey-100 px-[7px] text-xs leading-[18px] font-medium text-fg-grey-700">{clock(time)} / {clock(duration)}</span>{controls}
      </header>
      <div ref={track} className="overflow-x-auto" onPointerDown={()=>{manual.current=true;}} onWheel={event=>{if(event.deltaX || event.shiftKey) manual.current=true;}} onFocus={()=>{manual.current=true;}}>
        <div className="relative mr-[132px] ml-5 min-w-[38.75rem] pt-[30px] pb-4">
          {Array.from({length:4},(_,i)=>i*tick).filter(t=>t<duration).map(t=><span key={t} aria-hidden className="absolute top-[30px] bottom-4 border-l border-fg-grey-100" style={{left:x(t)+"%"}}>
            {tickVisible(t) && <span className="absolute -top-6 text-xs leading-[18px] text-fg-grey-700">{clock(t)}</span>}
          </span>)}
          <svg aria-hidden className="pointer-events-none absolute top-[30px] w-full" height={laneHeight} viewBox={`0 0 100 ${Math.max(1,laneHeight)}`} preserveAspectRatio="none">
            {started.map(a=>{
              const parent = attempts.findIndex(p=>p.id===a.from?.attempt);
              const fork = attempts[parent]?.checkpoints.find(c=>c.id===a.from?.checkpoint);
              if (!fork || fork.at>a.start) return null;
              const y=parent*52+34, dest=attempts.indexOf(a)*52+34;
              return <path key={a.id} d={`M${x(fork.at)} ${y} C${x(fork.at)} ${dest} ${x(a.start)-2} ${dest} ${x(a.start)} ${dest}`}
                vectorEffect="non-scaling-stroke" fill="none" strokeWidth="1.5" stroke="currentColor" className={cn("motion-safe:transition-colors motion-safe:duration-300",path.has(a.id)?"text-fg-black":"text-fg-grey-300")} />;
            })}
          </svg>
          {attempts.map((a,i)=>{
            const end = Math.min(time, attempts[i+1]?.start ?? duration);
            const cutoff = path.get(a.id) ?? -1;
            const arrived = a.checkpoints.filter(c=>c.at<=end);
            const last = arrived.at(-1)?.at ?? a.start;
            const tone = palette[i%palette.length];
            return <div key={a.id} className={cn("relative h-[52px] border-b border-fg-grey-100 last:border-0 motion-safe:transition-opacity motion-safe:duration-200", focused && !path.has(a.id) && "opacity-40")}>
              {a.start <= time && <>
                <button type="button" aria-pressed={highlighted.has(a.id)} className="absolute top-0.5 -ml-1 flex h-[18px] max-w-28 cursor-pointer items-center gap-1.5 rounded-[5px] pr-1 pl-0.5 text-xs font-medium motion-safe:animate-[forge-fade-up_300ms_ease-out] hover:bg-fg-grey-100 aria-pressed:bg-fg-grey-100"
                  style={{left:x(a.start)+"%"}}
                  onMouseEnter={()=>setHover(a.id)} onMouseLeave={()=>setHover(undefined)}
                  onFocus={()=>setHighlight(a.id)} onBlur={()=>setHighlight(undefined)} onClick={()=>setHighlight(a.id)}>
                  <AttemptMark index={i} live={live === a} /><span className={cn("truncate", labelTracking(a.name))}>{a.name}</span>
                </button>
                {arrived.map((c,j)=>{
                  const start = arrived[j-1]?.at ?? a.start;
                  const kept = c.at <= cutoff;
                  return <button type="button" key={c.id} title={c.label+" · "+formatTokens(c.tokens)} aria-label={c.label+" · "+clock(c.at)}
                    aria-expanded={detail?.attempt===a.id && selected===c} onClick={()=>setDetail(detail?.attempt===a.id && selected===c ? undefined : {attempt:a.id,checkpoint:c.id})}
                    className={cn("absolute top-[23px] h-[22px] cursor-pointer truncate rounded-md border px-1.5 text-left text-xs leading-[18px] hover:underline aria-expanded:ring-1 motion-safe:transition-colors motion-safe:duration-[400ms]",
                      labelTracking(c.label), kept ? cn("border-current/25 bg-current/5",tone) : "border-dashed border-fg-grey-300 bg-fg-grey-50 text-fg-grey-700 line-through")}
                    style={{left:"calc("+x(start)+"% + 1px)",width:"max(2px, calc("+x(c.at-start)+"% - 2px))"}}>{c.label}</button>;
                })}
                {live === a && next && last < end ? <span aria-hidden
                  className={cn("absolute top-[23px] h-[22px] truncate rounded-md bg-fg-grey-100 text-xs leading-[22px] ring-1 ring-inset ring-fg-grey-300 motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear", labelTracking(next.label))}
                  style={{ left:"calc("+x(last)+"% + 1px)", width:"max(0px, calc("+x(end-last)+"% - 2px))", textIndent:7 }}>
                  {next.label}
                </span> : last<end && <span aria-hidden className={cn("absolute top-[33px] border-t-2 motion-safe:transition-[width]",cutoff<end ? "border-dashed border-fg-grey-300" : tone)}
                  style={{left:x(last)+"%",width:x(end-last)+"%"}}/>}
              </>}
            </div>;
          })}
          <span className="pointer-events-none absolute top-6 bottom-4 w-px bg-foreground/40 motion-safe:transition-[left] motion-safe:duration-100 motion-safe:ease-linear" style={{left:x(time)+"%"}}>
            <span className="absolute bottom-full left-1/2 -translate-x-1/2 rounded bg-fg-grey-100 px-1 text-xs leading-[18px] whitespace-nowrap">{text("当前","now")}</span>
          </span>
        </div>
      </div>
    </div>
    <div className="px-4 pt-2.5 pb-3 text-xs leading-[18px]">
      <output className="mb-1.5 flex flex-wrap justify-between gap-x-2 text-fg-grey-700">
        <span>{text("上下文","Context")} {formatTokens(used)} / {formatTokens(capacity)}</span>
        {discarded > 0 && <span>{text("已丢弃","Discarded")} {formatTokens(discarded)}</span>}
      </output>
      {attempts.map((a,i)=>{
        const n=tokens(a,retained.get(a.id) ?? -1);
        const pending = live === a ? estimate : 0;
        return <div key={a.id} className={cn("flex h-[22px] items-center gap-2 motion-safe:transition-opacity motion-safe:duration-[400ms]", a.start > time && "opacity-50")}>
          <span className={cn("inline-flex",palette[i%palette.length])}><AttemptMark index={i} live={live === a} /></span>
          <span className="w-[104px] max-w-[30%] truncate text-fg-grey-700">{a.name}</span>
          <span className="h-[5px] flex-1 overflow-hidden rounded-[3px] bg-fg-grey-200">
            <span className={cn("block h-full bg-current motion-safe:transition-[width] motion-safe:duration-100 motion-safe:ease-linear",palette[i%palette.length])} style={{width:Math.min(100,(n + pending)/Math.max(1,capacity)*100)+"%"}}/>
          </span>
          <span className="min-w-[30px] text-right font-medium" title={pending ? text("含当前步骤的估算用量", "Includes estimated usage for the current step") : undefined}>
            {a.start<=time ? (pending ? "≈" : "") + formatTokens(n + pending) : "—"}
          </span>
        </div>;
      })}
      {selected && detail && <p role="status" className="mt-2 border-t border-fg-grey-200 pt-2 [overflow-wrap:anywhere]">{selected.label} · {clock(selected.at)} · {formatTokens(selected.tokens)} tokens · {selected.at <= (retained.get(detail.attempt) ?? -1) ? text("已保留","Retained") : text("已丢弃","Discarded")}</p>}
    </div>
  </section>;
}

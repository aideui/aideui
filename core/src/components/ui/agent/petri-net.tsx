"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { CheckCircleLinear, PauseLinear, PlayBoldDuotone, RestartCircleLinear, UserCheckLinear, WidgetLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

type Position = { id: string; label: string; column: number; row: number };
export type PetriPlace = Position & { tokens: number };
export type PetriStep = Position & { agent: string; inputs: string[]; outputs: string[]; human?: boolean; fired?: number };
export type PetriNetProps = {
  title: ReactNode;
  places: PetriPlace[];
  steps: PetriStep[];
  paused: boolean;
  intervalMs?: number;
  onPauseChange: (value: boolean) => void;
  onReset: () => void;
  onFire: (step: PetriStep, next: PetriPlace[]) => void;
  locale?: AgentLocale;
  className?: string;
};

// Repeated arcs consume multiple tokens from the same place.
function transition(places: PetriPlace[], step: PetriStep) {
  const marking = new Map(places.map(p => [p.id, p.tokens]));
  for (const id of step.inputs) {
    const n = marking.get(id);
    if (!n || n < 1) return;
    marking.set(id, n - 1);
  }
  for (const id of step.outputs) {
    const n = marking.get(id);
    if (n === undefined) return;
    marking.set(id, n + 1);
  }
  return places.map(p => ({ ...p, tokens: marking.get(p.id)! }));
}

function Pixels({ busy = false }: { busy?: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!busy || !mark.current) return;
    const animations = Array.from(mark.current.children, (cell, i) => cell.animate?.(
      [{opacity:1,easing:"ease-in-out"},{opacity:.2,easing:"ease-in-out"},{opacity:1}],
      { duration:1200, delay:(i%3+Math.floor(i/3))*120, iterations:Infinity }
    ));
    return () => animations.forEach(a=>a?.cancel());
  }, [busy]);
  return <span ref={mark} aria-hidden className="grid size-4 shrink-0 grid-cols-3 grid-rows-3 gap-[1.5px]">
    {Array.from({length:9},(_,i)=><i key={i} className={cn("rounded-[1px] bg-current",!busy && [0,1,2,7].includes(i) && "opacity-25")}/>)}
  </span>;
}

function Trace({ d }: { d:string }) {
  const path = useRef<SVGPathElement>(null);
  useEffect(()=>{
    const a = path.current?.animate?.([{strokeDashoffset:"0.22"},{strokeDashoffset:"-0.93"}],
      {duration:812.5,easing:"cubic-bezier(.45,0,.25,1)",fill:"both"});
    return ()=>a?.cancel();
  }, [d]);
  return <path ref={path} d={d} pathLength={1} strokeDasharray=".15 1" strokeWidth={2} fill="none" stroke="currentColor" className="text-fg-black"/>;
}

function Tokens({ count, final, reduced }: { count:number; final:boolean; reduced:boolean }) {
  const token = useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    if (!count || reduced || token.current?.closest("[inert]")) return;
    const a=token.current?.animate?.([{opacity:0,transform:"scale(.4)"},{opacity:1,transform:"none"}],
      {duration:final?360:320,easing:"cubic-bezier(.32,.72,.24,1)"});
    return ()=>a?.cancel();
  },[count,final,reduced]);
  return <span ref={token} className="flex gap-0.5">
    {count>3?count:Array.from({length:Math.max(0,count)},(_,i)=><i key={i} className="size-1 rounded-[1px] bg-foreground"/>)}
  </span>;
}

export function PetriNet({ title, places, steps, paused, intervalMs, onPauseChange, onReset, onFire, locale = "zh", className }: PetriNetProps) {
  const [focus, select] = useState<string>();
  const marker = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const close = () => {
    select(undefined);
    trigger.current?.focus({preventScroll:true});
  };
  const reduced = useReducedMotion();
  const running = !paused && intervalMs && intervalMs>0 ? steps.find(s=>!s.human && transition(places,s)) : undefined;
  useEffect(() => {
    if (paused || !intervalMs || intervalMs <= 0) return;
    const step = running;
    if (!step) return;
    const timer = setTimeout(() => {
      const marking = transition(places, step);
      if (marking) onFire(step, marking);
    }, intervalMs);
    return () => clearTimeout(timer);
  }, [intervalMs, paused, places, running, onFire]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const active = steps.find(s => s.id === focus);
  const next = active && transition(places, active);
  const byId = new Map(places.map(p => [p.id, p]));
  const all = [...places, ...steps];
  // Keep the diagram readable on narrow screens by scrolling inside the frame.
  const x = (item:Position)=>41+337*item.column/3;
  const y = (item:Position)=>54.5+100*item.row;
  const width = Math.max(0,...places.map(p=>x(p)+41),...steps.map(s=>x(s)+78));
  const height = Math.max(0,...all.map(y))+54.5;
  const labels = (ids:string[])=>ids.map(id=>byId.get(id)?.label ?? id).join(" + ") || "—";
  const control = "grid size-7 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-2";
  const colors = ["bg-fg-green-500/10 text-fg-green-600","bg-fg-red-500/10 text-fg-red-500","bg-fg-violet-500/10 text-fg-violet-500","bg-fg-grey-100 text-fg-black","bg-fg-yellow-500/10 text-fg-yellow-600","bg-fg-green-500/10 text-fg-green-600"];
  const consumed = new Set(steps.flatMap(s=>s.inputs));
  return <section className={cn("forge-surface-card @container relative w-full max-w-[756px] rounded-2xl bg-background pb-1 text-[13px] leading-4 text-fg-black ring-1 ring-inset ring-fg-grey-200",className)}
    onKeyDown={e=>{if (e.key==="Escape" && active) {e.stopPropagation();close();}}}>
    <header className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 pt-3.5 pr-3.5 pl-[18px]">
      <Pixels busy={!!running && !reduced}/>
      <h3 className="mr-auto font-medium leading-5">{title}</h3>
      <output className="flex items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700 tabular-nums">
        <span aria-hidden className="grid grid-cols-2 gap-0.5"><i className="col-span-2 mx-auto size-1 rounded-[1px] bg-current"/><i className="size-1 rounded-[1px] bg-current"/><i className="size-1 rounded-[1px] bg-current"/></span><strong className="font-medium text-fg-black">{places.reduce((n,p)=>n+p.tokens,0)}</strong> {text("令牌","tokens")}
        <CheckCircleLinear size={13} className="ml-2"/><strong className="font-medium text-fg-black">{steps.filter(s=>s.fired).length}/{steps.length}</strong> {text("已触发","fired")}
      </output>
      <div className="ml-auto flex gap-0.5 @[27rem]:ml-0">
        <button type="button" className={control} aria-label={paused?text("继续","Resume"):text("暂停","Pause")} onClick={()=>onPauseChange(!paused)}>
          {paused?<PlayBoldDuotone size={16}/>:<PauseLinear size={16}/>}
        </button>
        <button type="button" className={control} aria-label={text("重置","Reset")} onClick={()=>{select(undefined);onReset();}}><RestartCircleLinear size={16}/></button>
      </div>
    </header>
    <div className="overflow-x-auto">
      <div className="relative mx-auto" style={{width,height}}>
        <svg aria-hidden className="absolute size-full">
          <defs><marker id={marker} refX="5" refY="3" markerWidth="6" markerHeight="6" orient="auto" className="text-fg-grey-300"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs>
          {steps.map(s=>[...s.inputs,...s.outputs].map((id,i)=>{
            const p=byId.get(id);
            if (!p) return null;
            const input=i<s.inputs.length;
            const direction=x(p)<x(s)?-1:1;
            const a=x(p)-direction*18.7, b=x(s)+direction*80;
            const [x1,y1,x2,y2]=input?[a,y(p),b,y(s)]:[b,y(s),a,y(p)];
            const mid=(x1+x2)/2;
            const radius=Math.min(7,Math.abs(mid-x1),Math.abs(y2-y1)/2);
            const dx=Math.sign(x2-x1)*radius, dy=Math.sign(y2-y1)*radius;
            const d=y1===y2 ? `M${x1} ${y1}H${x2}` :
              `M${x1} ${y1}H${mid-dx}Q${mid} ${y1} ${mid} ${y1+dy}V${y2-dy}Q${mid} ${y2} ${mid+dx} ${y2}H${x2}`;
            return <g key={s.id+":"+i} className="text-fg-grey-300">
              <path d={d} fill="none" stroke="currentColor" markerEnd={"url(#"+marker+")"}/>
              {s===running && !reduced && <Trace key={s.fired} d={d}/>}
            </g>;
          }))}
        </svg>
        {places.map(p=><div key={p.id} role="img" aria-label={p.label+" · "+p.tokens}
          className="absolute flex size-6 items-center justify-center gap-0.5 rounded-full border border-fg-grey-200 bg-background"
          style={{top:y(p)-12,left:x(p)-12}}>
          {!consumed.has(p.id) && <i className="absolute inset-1 rounded-full border border-fg-grey-200"/>}
          <Tokens count={p.tokens} final={!consumed.has(p.id)} reduced={reduced}/>
          <span title={p.label} className={cn("absolute top-7 max-w-20 truncate text-xs leading-[18px] text-fg-grey-700", labelTracking(p.label))}>{p.label}</span>
        </div>)}
        {steps.map((s,i)=>{
          const descriptionId=marker+"-step-"+i;
          const ready=!!transition(places,s);
          const required = new Map<string,number>();
          let present=0;
          for (const id of s.inputs) {
            const n=(required.get(id) ?? 0)+1;
            required.set(id,n);
            if ((byId.get(id)?.tokens ?? 0)>=n) present++;
          }
          const state=s===running?text("执行中","Working"):ready?s.human?text("待审批","Approval"):text("就绪","Ready"):s.fired?text("已完成","Done"):text("等待","Waiting");
          return <button key={s.id} type="button" aria-label={s.label} aria-describedby={descriptionId} aria-expanded={active===s}
            onClick={event=>{trigger.current=event.currentTarget;select(active===s?undefined:s.id);}} style={{left:x(s)-73,top:y(s)-40}}
            className="absolute flex h-20 w-[146px] cursor-pointer flex-col justify-between rounded-[12px] bg-background px-[11px] py-2 text-left ring-1 ring-inset ring-fg-grey-200 hover:ring-fg-grey-400 aria-expanded:ring-foreground">
            <span id={descriptionId} className="sr-only">{s.agent} · {state}</span>
            <span className="flex w-full items-center gap-1.5 text-xs leading-[18px] text-fg-grey-700">
              <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center rounded-md [&>span]:size-3",colors[i%colors.length])}>
                {s.human?<UserCheckLinear size={14}/>:<Pixels busy={running===s && !reduced}/>}
              </span>
              <span className={cn("truncate",labelTracking(s.agent))}>{s.agent}</span>
            </span>
            <strong className={cn("max-w-full truncate font-medium leading-5",labelTracking(s.label))}>{s.label}</strong>
            <span className="flex w-full items-center gap-1 text-xs leading-[18px] text-fg-grey-700 tabular-nums">
              <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
                <circle cx="6" cy="6" r="4.5" opacity=".3"/>
                <circle cx="6" cy="6" r="4.5" pathLength="1" strokeDasharray={present/Math.max(1,s.inputs.length)+" 1"} transform="rotate(-90 6 6)"/>
              </svg>{present}/{s.inputs.length} {text("输入","in")}
              <span className={cn("ml-auto",labelTracking(state),!ready && !s.fired && "sr-only",s===running && "motion-safe:animate-pulse",ready?"text-fg-black":!!s.fired && "text-fg-green-700")}>{state}</span>
            </span>
          </button>;
        })}
      </div>
    </div>
    {active && <aside aria-label={active.label} className="mx-3 mb-2 rounded-xl bg-background p-3 leading-5 shadow-lg ring-1 ring-fg-grey-200 @[47rem]:absolute @[47rem]:z-10 @[47rem]:mx-0 @[47rem]:w-full @[47rem]:max-w-72"
      style={{left:Math.min(456,Math.max(12,x(active)-144)),...(y(active)>height/2?{bottom:height-y(active)+54}:{top:y(active)+100})}}>
      <div className="mb-2 flex items-center gap-2">
        <WidgetLinear size={16}/>
        <div className="mr-auto">
          <h4 className="text-sm font-medium">{active.label}</h4>
          <p className={cn("mt-0.5 text-xs leading-[18px] text-fg-grey-700",labelTracking(active.agent))}>{active.agent}</p>
        </div>
        <button type="button" className="cursor-pointer rounded-md px-2 py-1 text-fg-grey-700 hover:bg-fg-grey-50" onClick={close}>{text("关闭","Close")}</button>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-lg bg-fg-grey-50 p-2">
        <dt className="text-fg-grey-600">{text("需要","Needs")}</dt><dd>{labels(active.inputs)}</dd>
        <dt className="text-fg-grey-600">{text("产出","Gives")}</dt><dd>{labels(active.outputs)}</dd>
      </dl>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-fg-grey-700">{next?active.human?text("待审批","Approval"):text("就绪","Ready"):active.fired?text("已完成","Fired"):text("等待输入","Waiting")}</span>
        <button type="button" disabled={!next} className="cursor-pointer rounded-md bg-foreground px-3 py-1 text-background disabled:opacity-40"
          onClick={()=>{if(next)onFire(active,next);}}>{active.human?text("批准","Approve"):text("触发","Fire")}</button>
      </div>
    </aside>}
  </section>;
}

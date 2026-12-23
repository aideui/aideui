"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

function SequenceMark({index}: {index:number}) {
  const shape = ["111111111","000111101","111010101","101101010"][index % 4];
  return <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 grid-rows-3 gap-[1.5px] p-px">
    {[...shape].map((bit,i)=><span key={i} className={cn("rounded-[1px] bg-current",bit==="1" ? index !== 0 && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]" : "opacity-20")} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}}/>)}
  </span>;
}

function Signal({ loop }: {loop:boolean}) {
  const tip = useRef<HTMLSpanElement>(null);
  const ripple = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const travel = tip.current?.animate?.([
      {left:"0%",opacity:0},{opacity:1,offset:.25},{left:"100%",opacity:1,offset:.85},{left:"100%",opacity:0},
    ],580);
    const hit = ripple.current?.animate?.([
      {opacity:.7,transform:"scale(.4)"},{opacity:0,transform:"scale(2.6)"},
    ],{duration:620,delay:400});
    return () => {travel?.cancel();hit?.cancel();};
  },[loop]);
  return <>
    {!loop && <span ref={tip} aria-hidden className="absolute -top-0.5 h-1 w-[30px] -translate-x-full rounded-sm bg-linear-to-r from-transparent to-current opacity-0"/>}
    <span ref={ripple} aria-hidden className={cn("absolute size-1.5 rounded-full bg-current opacity-0",loop ? "-bottom-[3px] -left-[3px]" : "-top-[3px] -right-[3px]")}/>
  </>;
}

export type SequenceParticipant = { id: string; name: string; icon?: ReactNode; model?: string; detail?: string };
export type SequenceMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  at: number;
  duration?: number;
  detail?: string;
  reply?: boolean;
  failed?: boolean;
  frame?: "parallel" | "retry";
};
export type AgentSequenceProps = {
  title: ReactNode;
  participants: SequenceParticipant[];
  messages: SequenceMessage[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function AgentSequence({ title, participants, messages, locale = "zh", motion, className }: AgentSequenceProps) {
  const reduced = useReducedMotion(motion);
  const [selection, select] = useState<{ kind: "actor" | "message"; id: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const cols = new Map(participants.map((p, i) => [p.id, i]));
  const name = (id: string) => participants[cols.get(id) ?? -1]?.name;
  const actor = selection?.kind === "actor" ? participants.find(p => p.id === selection.id) : undefined;
  const message = selection?.kind === "message" ? messages.find(m => m.id === selection.id && cols.has(m.from) && cols.has(m.to)) : undefined;
  const center = (index: number) => 100 * (index + .5) / participants.length;
  const origin = useRef<HTMLButtonElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [offset, place] = useState({x:0,y:0});
  const [focused, focus] = useState<string>();
  const [scroll, update] = useState({left:false,right:false});
  useLayoutEffect(()=>{
    const el=viewport.current;
    if(!el || typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(()=>update({left:el.scrollLeft>1,right:el.scrollLeft+el.clientWidth<el.scrollWidth-1}));
    observer.observe(el);
    return ()=>observer.disconnect();
  },[participants.length]);
  const rows = messages.filter(m=>cols.has(m.from) && cols.has(m.to));
  const stop = rows.find(m=>m.id===focused) ?? rows[0];
  const clock = (at:number) => Math.floor(at/60000)+":"+String(Math.floor(at/1000)%60).padStart(2,"0");
  const colors = ["text-fg-black","text-fg-blue-700","text-fg-violet-700","text-fg-cyan-800","text-fg-grey-700","text-fg-grey-700"];
  let height = 0;
  const layout: {m:SequenceMessage; first?:boolean; top:number; size:number; a:number; b:number}[]=[];
  for(const [i,m] of rows.entries()){
    const first = m.frame && rows[i-1]?.frame!==m.frame;
    const last = m.frame && rows[i+1]?.frame!==m.frame;
    if(first) height+=22;
    const top=height;
    const size=m.from===m.to ? 44 : 36;
    height+=size+(last ? 8 : 0);
    layout.push({m,first,top,size,a:cols.get(m.from)!,b:cols.get(m.to)!});
  }
  const bars = layout.flatMap(({m,top,b},i)=>{
    if(m.from===m.to || m.reply || m.failed) return [];
    const end=layout.slice(i+1).find(({m:r})=>r.from===m.to && (r.reply || r.failed) && r.to===m.from);
    return [{id:m.id,col:b,top:top+25,height:Math.max(6,(end?.top ?? height-33)-top),working:!end,
      duration: Math.max(0,(end?.m.at ?? rows.at(-1)!.at)-m.at)}];
  });
  const working = new Set(bars.filter(b=>b.working).map(b=>b.col)).size;
  const failures = rows.filter(row=>row.failed).length;
  const actorIndex = actor ? cols.get(actor.id)! : -1;
  const tasks = bars.filter(b=>b.col===actorIndex);
  const busy = tasks.some(b=>b.working);
  function close() {
    select(undefined);
    origin.current?.focus({preventScroll:true});
  }
  function show(el:HTMLButtonElement,kind:"actor"|"message",id:string) {
    if(selection?.kind===kind && selection.id===id){close();return;}
    origin.current=el;
    const bounds = el.closest("section")!.getBoundingClientRect();
    const anchor = (el.querySelector("[data-tag]") ?? el).getBoundingClientRect();
    const left = anchor.left - bounds.left;
    const right = bounds.right - anchor.right;
    const beside = kind === "message" && Math.max(left,right) >= 260;
    place({
      x:beside ? left >= right ? left - 134 : bounds.width - right + 134 : left + anchor.width/2,
      y:beside ? Math.max(0,Math.min(bounds.height-180,anchor.top-bounds.top-10))
        : anchor.bottom + 168 > bounds.bottom && anchor.top - bounds.top > 176 ? anchor.top - bounds.top - 174 : anchor.bottom - bounds.top + 6,
    });
    select({kind,id});
  }
  const describe=(m:SequenceMessage)=>[name(m.from)+" → "+name(m.to),m.label,m.failed ? text("失败","Failed") : m.reply ? text("回复","Reply") : null,clock(m.at)].filter(Boolean).join(" · ");
  const latest=rows.at(-1);
  return <section aria-label={typeof title === "string" ? title : undefined} data-motion={reduced ? "none" : "auto"}
    className={cn("@container relative mx-auto w-full min-w-0 max-w-[760px] text-xs",reduced && "[&_*]:animate-none! [&_*]:transition-none!",className)}
    onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))select(undefined);}}
    onKeyDown={e=>{if(e.key==="Escape" && selection){e.stopPropagation();close();}}}>
    <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h3 className={cn("min-w-0 text-[13px] leading-5 font-medium wrap-anywhere",labelTracking(title))}>{title}</h3>
      <div className="flex flex-wrap gap-x-2.5 gap-y-1 text-fg-grey-600 tabular-nums">
        {working>0 && <span className="text-fg-blue-700">{working}{text(" 个执行中"," working")}</span>}
        {!working && failures>0 && <span className="text-fg-red-500">{failures}{text(" 次失败",failures===1?" failure":" failures")}</span>}
        <span>{rows.length}{text(" 条消息"," messages")}</span>{latest && <span>{clock(latest.at)}</span>}
      </div>
    </header>
    <div className="relative">
      <div ref={viewport} className="overflow-x-auto pt-0.5" onScroll={e=>{
        const el=e.currentTarget;
        update({left:el.scrollLeft>1,right:el.scrollLeft+el.clientWidth<el.scrollWidth-1});
      }}>
        <div className="relative ml-8 @min-[500px]:ml-10" style={{minWidth:`calc(${participants.length} * clamp(84px, 18cqw, 100px))`}}>
          <div className="mb-2 flex h-7">
            {participants.map((p,i)=><div key={p.id} className="flex min-w-0 flex-1 justify-center px-[3px]">
              <button type="button" aria-expanded={actor===p} aria-haspopup="dialog" title={p.name} onClick={e=>show(e.currentTarget,"actor",p.id)}
                className="flex min-w-0 items-center gap-1.5 rounded-[7px] bg-background pr-[9px] pl-1.5 font-medium shadow-xs motion-safe:transition-colors motion-safe:duration-[160ms] ring-1 ring-fg-grey-200 hover:bg-fg-grey-50 aria-expanded:ring-foreground pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2 pointer-coarse:after:inset-x-0">
                {p.icon ?? <span className={colors[i%colors.length]}><SequenceMark index={i}/></span>}
                <span className={cn("truncate",labelTracking(p.name))}>{p.name}</span>
              </button>
            </div>)}
          </div>
          {participants.map((p,i)=><span key={p.id} aria-hidden className="pointer-events-none absolute top-7 bottom-0 -translate-x-1/2 border-l border-dashed border-fg-grey-300" style={{left:center(i)+"%"}}/>)}
          {!latest && <p className="h-[68px] pt-4 text-center text-fg-grey-600">{text("暂无消息","No messages yet")}</p>}
          <ol aria-label={text("消息","Messages")} className="relative" style={{height:latest ? height+12 : 0}}>
            {layout.map(({m,top,size,a,b,first},i)=>{
              const self=a===b;
              const left=center(Math.min(a,b)), right=center(Math.max(a,b));
              const reverse=a>b || (self && a===participants.length-1);
              const group=first ? layout.slice(i) : [];
              const limit=group.findIndex(item=>item.m.frame!==m.frame);
              const block=limit<0 ? group : group.slice(0,limit);
              const last=block.at(-1);
              const span=block.flatMap(item=>[item.a,item.b]);
              const frameLabel=m.frame==="parallel" ? text("并行","PAR") : text("重试","RETRY");
              const tone=m.failed ? "text-fg-red-500" : colors[a%colors.length];
              return <li key={m.id} className="absolute inset-x-0" style={{top,height:size}}>
                {first && last && <span className="pointer-events-none absolute -top-[18px] rounded-lg border border-fg-grey-200 bg-background/70 px-1 pt-0.5 leading-4 text-fg-grey-600"
                  style={{left:`max(0px,${center(Math.min(...span))}% - 22px)`,right:`max(0px,${100-center(Math.max(...span))}% - 22px)`,height:last.top+last.size-top+20}}>
                  <span className={cn("relative z-[1] inline-block rounded bg-background px-1 font-medium ring-1 ring-fg-grey-200",locale==="zh" ? "text-[11px]" : "text-[10px]",labelTracking(frameLabel))}>{frameLabel}</span>
                </span>}
                <button type="button" aria-label={describe(m)} title={m.label} aria-haspopup="dialog" aria-expanded={message===m}
                  tabIndex={m===stop ? 0 : -1} onFocus={event=>{
                    focus(m.id);
                    if(event.currentTarget.matches(":focus-visible")) event.currentTarget.querySelector("[data-tag]")?.scrollIntoView?.({block:"nearest",inline:"nearest"});
                  }} onClick={e=>show(e.currentTarget,"message",m.id)}
                  onKeyDown={e=>{
                    const index={ArrowDown:Math.min(rows.length-1,i+1),ArrowUp:Math.max(0,i-1),Home:0,End:rows.length-1}[e.key];
                    if(index===undefined)return;
                    e.preventDefault();
                    const next=viewport.current?.querySelectorAll<HTMLButtonElement>("ol button")[index];
                    next?.focus();

                  }}
                  className={cn("group absolute inset-0 rounded-md hover:bg-fg-black/[0.03] focus-visible:-outline-offset-2 motion-safe:transition-opacity motion-safe:duration-200",tone,
                    ((message && message!==m) || (actor && m.from!==actor.id && m.to!==actor.id)) && "opacity-30 focus-visible:opacity-100 hover:opacity-100")}>
                  <span className={cn("absolute -left-8 w-[30px] text-[10px] tabular-nums text-fg-grey-600 @min-[500px]:-left-10 @min-[500px]:text-[11px]",self ? "top-2.5" : "top-[17px]")}>{clock(m.at)}</span>
                  {self ? <span className={cn("absolute top-[5px] h-[26px] w-[18px]",reverse && "-scale-x-100")}
                    style={reverse ? {right:`calc(${100-left}% + 4px)`} : {left:`calc(${left}% + 4px)`}}>
                    <span className="absolute inset-0 rounded-r-lg border-y border-r border-current/60 motion-safe:animate-[forge-recap-draw_460ms_ease-out]"/>
                    {!reduced && <Signal loop/>}
                  </span> :
                    <span className={cn("absolute top-[25px] mx-1 h-px",reverse && "rotate-180")}
                      style={{left:left+"%",right:100-right+"%"}}>
                      <span className={cn("absolute inset-0 origin-left motion-safe:animate-[forge-recap-draw_460ms_ease-out]",m.reply || m.failed ? "border-t border-dashed" : "bg-linear-to-r from-current/25 to-current",!m.failed && "opacity-60")}/>
                      {!reduced && <Signal loop={false}/>}
                      {m.failed ? <span aria-hidden className="absolute -top-2 right-0 bg-background leading-4">×</span> : <span className="absolute -top-[3px] right-0 size-1.5 rotate-45 border-t border-r motion-safe:animate-[forge-recap-arrive_580ms_ease-out]"/>}
                    </span>}
                  <span data-tag className={cn("absolute z-[1] truncate rounded-[5px] bg-background leading-[18px] motion-safe:animate-[forge-fade-up_320ms_ease-out_120ms_both]",self ? "top-[13px]" : "top-1.5 -translate-x-1/2")}
                    style={self ? participants.length===1 ? {left:"4%",maxWidth:"calc(46% - 24px)"} : reverse ? {right:`calc(${100-left}% + 30px)`,maxWidth:`calc(${left}% - 32px)`} : {left:`calc(${left}% + 30px)`,maxWidth:`calc(${100-left}% - 32px)`} : {left:(left+right)/2+"%",maxWidth:`calc(${right-left+100/participants.length}% - 12px)`}}>
                    <span className="block truncate bg-current/10 px-1.5 group-hover:bg-current/15 group-aria-expanded:bg-current/20 motion-safe:transition-colors motion-safe:duration-[160ms]">{m.label}</span>
                  </span>
                </button>
              </li>;
            })}
          </ol>
          {bars.map(b=><span key={b.id} aria-hidden style={{left:center(b.col)+"%",top:b.top+36,height:b.height}}
            className={cn("pointer-events-none absolute w-1.5 origin-top overflow-hidden -translate-x-1/2 rounded-[3px] border border-current/30 bg-current/15 motion-safe:transition-[height] motion-safe:duration-[360ms] motion-safe:animate-[forge-checkpoint-line_420ms_ease-out_380ms_both]",colors[b.col%colors.length])}>
            {b.working && <span className="absolute h-12 w-full bg-linear-to-b from-transparent via-current/60 to-transparent opacity-0 motion-safe:animate-[forge-value-down_1400ms_linear_infinite]"/>}
          </span>)}
        </div>
      </div>
      {scroll.left && <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-background"/>}
      {scroll.right && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-background"/>}
    </div>
    <span aria-live="polite" className="sr-only">{latest && describe(latest)}</span>
    {(actor || message) && <div key={selection?.kind+":"+selection?.id} role="dialog" aria-label={actor?.name ?? message?.label}
      style={{top:offset.y,
        left:`clamp(4px, ${offset.x-124}px, 100% - 252px)`}}
      className="absolute z-10 max-h-48 w-62 max-w-[calc(100%-8px)] space-y-2 overflow-auto rounded-lg bg-background p-2.5 text-xs leading-[18px] wrap-anywhere shadow-lg ring-1 ring-fg-grey-200">
      <div className="flex items-center gap-1.5">
        {actor && (actor.icon ?? <span className={colors[actorIndex%colors.length]}><SequenceMark index={actorIndex}/></span>)}
        {actor && <strong className={cn("text-[13px] font-medium leading-5",labelTracking(actor.name))}>{actor.name}</strong>}
        {message && [message.from,message.to].map((id,i)=>{
          const index = cols.get(id)!;
          return <span key={i} className="flex min-w-0 items-center gap-1">
            {i===1 && <span aria-hidden>→</span>}
            {participants[index].icon ?? <span className={colors[index%colors.length]}><SequenceMark index={index}/></span>}
            <strong className={cn("truncate font-medium",labelTracking(name(id)))}>{name(id)}</strong>
          </span>;
        })}
        <button autoFocus type="button" className="ml-auto size-5 shrink-0 rounded hover:bg-fg-black/5" aria-label={text("关闭","Close")} onClick={close}>×</button>
      </div>
      {actor && <div className="mt-0.5 flex flex-wrap gap-1 text-fg-grey-700">
        <span className="rounded bg-fg-black/5 px-1">{busy ? text("执行中","Working") : text("空闲","Idle")}</span>
        {actor.model && <span className="rounded bg-fg-black/5 px-1">{actor.model}</span>}
      </div>}
      {message && <>
        <p className={cn("text-[13px] leading-5",message.failed && "text-fg-red-500")}>{message.label}</p>
        <div className="mt-0.5 flex flex-wrap gap-1 text-fg-grey-700">
          <span className="rounded bg-fg-black/5 px-1">{message.reply || message.failed ? text("回复","Reply") : text("请求","Request")}</span>
          {message.failed && <span className="rounded bg-fg-red-500/10 px-1 text-fg-red-500">{text("失败","Failed")}</span>}
          {message.frame && <span className="rounded bg-fg-black/5 px-1">{message.frame==="retry" ? text("重试","Retry") : text("并行","Parallel")}</span>}
        </div>
        {message.detail && <p className="rounded-md bg-fg-black/5 px-2 py-1.5 font-mono leading-[18px] text-fg-grey-700">{message.detail}</p>}
        <p className="flex flex-wrap gap-3 text-fg-grey-600"><span>{text("发送于 ","Sent ")}{clock(message.at)}</span>
          {message.duration !== undefined && <span>{text("耗时 ","Took ")}{formatDuration(message.duration, locale)}</span>}</p>
      </>}
      {actor?.detail && <p className="text-fg-grey-700">{actor.detail}</p>}
      {actor && <dl className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 border-t border-fg-grey-200 pt-1.5 tabular-nums [&_dt]:mb-0.5">
        <div><dt className="text-fg-grey-600">{text("发送","Sent")}</dt><dd>{rows.filter(m=>m.from===actor.id).length}</dd></div>
        <div><dt className="text-fg-grey-600">{text("接收","Received")}</dt><dd>{rows.filter(m=>m.to===actor.id).length}</dd></div>
        <div><dt className="text-fg-grey-600">{text("任务","Tasks")}</dt><dd>{tasks.length}</dd></div>
        <div><dt className="text-fg-grey-600">{text("执行时长","Busy")}</dt><dd>{formatDuration(tasks.reduce((sum,b)=>sum+b.duration,0),locale)}</dd></div>
      </dl>}
    </div>}
  </section>;
}

"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type TimingLane = {
  id: string;
  name: string;
  person?: boolean;
  intervals: { id: string; start: number; end?: number; kind: "thinking" | "tool" | "waiting"; label: string; detail?: string }[];
};
export type TimingHandoff = { id: string; from: string; to: string; at: number; label?: string };
export type AgentTimingProps = {
  title: ReactNode;
  lanes: TimingLane[];
  handoffs: TimingHandoff[];
  now: number;
  duration: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const levels = { thinking: 30, tool: 13, waiting: 30 };
const marks = ["111111111", "000111101", "101101010", "111111111", "101010101", "111010111"];
const colors = ["text-fg-blue-400", "text-fg-violet-400", "text-fg-cyan-500", "text-fg-green-500", "forge-activity-lane"];
function clock(ms:number) {
  const secs=Math.round(ms/1000);
  const pair=(v:number)=>String(v).padStart(2,"0");
  return (secs>=3600 ? Math.floor(secs/3600)+":"+pair(Math.floor(secs/60)%60) : Math.floor(secs/60))+":"+pair(secs%60);
}

function LivePoint({x,y,animate}:{x:number;y:number;animate:boolean}) {
  const pulse = useRef<SVGCircleElement>(null);
  useLayoutEffect(()=>{
    if (!animate) return;
    const effect = pulse.current?.animate?.([
      {opacity:.45,transform:"scale(1)"},{opacity:0,transform:"scale(3.2)"},
    ],{duration:1800,easing:"cubic-bezier(.32,.72,.24,1)",iterations:Infinity});
    return ()=>effect?.cancel();
  },[animate]);
  return <g transform={`translate(${x} ${y})`} fill="currentColor">
    {animate && <circle ref={pulse} r="2.5" opacity="0" />}
    <circle r="2.5"/>
  </g>;
}

export function AgentTiming({ title, lanes, handoffs, now, duration, locale = "zh", motion, className }: AgentTimingProps) {
  const reduced=useReducedMotion(motion);
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const end=Math.max(1,duration);
  const time=Math.min(end,Math.max(0,now));
  const percent=(n:number)=>100*Math.min(time,Math.max(n,0))/end;
  const kinds={thinking:text("思考","Thinking"),tool:text("调用工具","Tool call"),waiting:text("等待确认","Waiting on you")};
  const [active,select]=useState<string>();
  const [stop,setStop]=useState<string>();
  const tip=useId();
  const plot=useRef<HTMLDivElement>(null);
  const [width,resize]=useState(566);
  const [anchor,place]=useState(0);
  const viewport=useRef<HTMLDivElement>(null);
  function reveal(node: HTMLElement) {
    const frame=viewport.current;
    if(!frame || !plot.current) return;
    const extent=frame.clientWidth-plot.current.offsetLeft;
    const left=node.offsetLeft-(node.tagName==="BUTTON" ? 0 : node.offsetWidth/2);
    const right=left+node.offsetWidth;
    if(left<frame.scrollLeft || node.offsetWidth>extent) frame.scrollLeft=Math.max(0,left-2);
    else if(right>frame.scrollLeft+extent) frame.scrollLeft=right-extent+2;
  }
  function inspect(button: HTMLElement,key:string) {
    const frame=viewport.current;
    if (frame) {
      const center=button.offsetLeft+(button.tagName==="BUTTON" ? button.offsetWidth/2 : 0)+(plot.current?.offsetLeft ?? 0);
      place(center-frame.scrollLeft);
    }
    select(key);
  }
  useLayoutEffect(()=>{
    const el=plot.current;
    if(!el || typeof ResizeObserver==="undefined")return;
    const observer=new ResizeObserver(()=>{if(el.clientWidth)resize(el.clientWidth);});
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  useLayoutEffect(()=>{
    if(time===0 && viewport.current)viewport.current.scrollLeft=0;
  },[time]);
  const spacing=[1,2,5,10,15,30,60,120,300,600,900,1800,3600,7200,14400,28800,86400].map(n=>n*1000).find(n=>width*n/end>=78) ?? end;
  const rows=lanes.map((lane,row)=>lane.intervals.filter(step=>step.start<=time && (step.end ?? end)>step.start)
    .sort((a,b)=>a.start-b.start).map(step=>({lane,row,step,key:JSON.stringify([lane.id,step.id])})));
  const steps=rows.flat();
  const selected=steps.find(s=>s.key===active);
  const first=steps.find(s=>s.key===stop) ?? steps[0];
  const finished=time===end || (steps.length>0 && lanes.every(lane=>lane.intervals.every(step=>(step.end ?? end)<=time)) && handoffs.every(h=>h.at<=time));
  const requests=steps.filter(({step})=>step.kind==="waiting" && (step.end ?? end)>time);
  const waiting=requests.length>0;
  const people=lanes.filter(lane=>lane.person);
  const reviewers=new Set(requests.map(({lane})=>people.length===1 ? people[0].id :
    handoffs.filter(h=>h.from===lane.id && h.at<=time && people.some(p=>p.id===h.to)).sort((a,b)=>b.at-a.at)[0]?.to));
  const waitingLabel=text("等待你确认","Waiting on you");
  const tools=steps.filter(s=>s.step.kind==="tool" && (s.step.end ?? end)>time).length;
  const transfers=handoffs.flatMap(h=>{
    const from=lanes.findIndex(l=>l.id===h.from), to=lanes.findIndex(l=>l.id===h.to);
    if(h.at>time || from<0 || to<0 || from===to)return [];
    return [{h,from,to,key:"handoff-"+h.id}];
  });
  const transfer=transfers.find(t=>t.key===active);
  const detailRow=selected?.row ?? transfer?.to ?? 0;
  const toneFor=(row:number)=>lanes[row].person ? "text-foreground" : colors[(row-Number(!!lanes[0]?.person))%colors.length];
  const mark=(row:number,live=false)=><svg viewBox="0 0 16 16" aria-hidden className={cn("mt-px size-4 shrink-0 fill-current",toneFor(row))}>
    {Array.from(marks[lanes[row].person ? 0 : 1+(row-Number(!!lanes[0]?.person))%5],(bit,n)=>
      <rect key={n} x={1.5+n%3*4.8} y={1.5+Math.floor(n/3)*4.8} width="3.3" height="3.3" rx=".6"
        className={cn(bit==="0" ? "opacity-15" : live && !reduced && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")}
        style={{animationDelay:(n%3+Math.floor(n/3))*120+"ms"}}/>)}
  </svg>;
  function navigate(event:React.KeyboardEvent,key:string,row:number) {
    const current=rows[row].findIndex(s=>s.key===key);
    let target:typeof selected;
    switch(event.key){
      case "Escape": select(undefined);return;
      case "Home": target=rows[row][0];break;
      case "End": target=rows[row].at(-1);break;
      case "ArrowLeft": case "ArrowRight": target=rows[row][current+(event.key==="ArrowLeft" ? -1 : 1)];break;
      case "ArrowUp": case "ArrowDown": {
        const direction=event.key==="ArrowUp" ? -1 : 1;
        let next=row+direction;
        while(rows[next] && !rows[next].length)next+=direction;
        const distance=(s:typeof steps[number])=>Math.abs(s.step.start-rows[row][current].step.start);
        target=rows[next]?.reduce((a,b)=>distance(a)<=distance(b)?a:b);
        break;
      }
      default:return;
    }
    event.preventDefault();
    if(target){
      select(target.key);
      plot.current?.querySelectorAll<HTMLButtonElement>("button")[steps.indexOf(target)]?.focus();
    }
  }
  return <section aria-labelledby={tip+"-title"} data-motion={reduced ? "none" : "auto"} className={cn("@container relative mx-auto w-full min-w-0 max-w-[720px] rounded-[10px] bg-background pt-3.5 pr-[18px] pb-2.5 pl-4 text-xs text-fg-black tabular-nums shadow-xs ring-1 ring-fg-grey-200",reduced && "[&_*]:animate-none! [&_*]:transition-none!",className)}>
    <header className="mb-2 flex flex-col gap-1 @[440px]:flex-row @[440px]:items-center @[440px]:justify-between">
      <h3 id={tip+"-title"} className={cn("truncate text-[13px] leading-5 font-medium",labelTracking(title))}>{title}</h3>
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {waiting && <span className={cn("text-fg-yellow-700 motion-safe:animate-[forge-fade-up_240ms_ease-out]",labelTracking(waitingLabel))}>{waitingLabel}</span>}
        {tools>0 && <span className="text-fg-grey-600">{tools}{text(" 次工具调用",tools===1?" tool call":" tool calls")}</span>}
        <span className="min-w-8 text-end font-medium">{clock(time)}</span>
      </span>
    </header>
    <div ref={viewport} className="relative flex overflow-x-auto overscroll-x-contain" onScroll={()=>{
      const focused=plot.current?.querySelector<HTMLElement>(":focus");
      if(focused && active)inspect(focused,active);
      else select(undefined);
    }}>
      <ul aria-label={text("参与者","Participants")} className="sticky left-0 z-10 w-[96px] shrink-0 bg-background @[440px]:w-[120px]">
        {lanes.map((lane,i)=>{
          const live=rows[i].find(s=>(s.step.end ?? end)>time)?.step;
          const busy=finished ? rows[i].reduce((sum,{step})=>step.kind==="waiting" ? sum : sum+Math.min(step.end ?? end,time)-step.start,0) : 0;
          const duration=busy ? formatDuration(busy,locale) : "";
          const pending=lane.person ? reviewers.has(lane.id) : live?.kind==="waiting";
          const status=lane.person ? pending ? text("请你确认","Your turn") : "" :
            pending ? text("等待中","Waiting") : live?.label ?? (busy ? text("忙碌 "+duration,duration+" busy") : text("空闲","Idle"));
          return <li key={lane.id} title={lane.name} className="flex h-16 gap-2 pt-[15px] pr-2 @[440px]:pr-4">
            {mark(i,!!live)}
            <div className="min-w-0">
              <div className={cn("truncate text-[12.5px] leading-[18px] font-medium",labelTracking(lane.name))}>{lane.name}</div>
              {status && <div title={status} className={cn("mt-0.5 truncate text-xs leading-[18px]",!live || pending ? labelTracking(status) : undefined,
                pending ? "text-fg-yellow-700" : live ? "text-fg-grey-700" : "text-fg-grey-600")}>{status}</div>}
            </div>
          </li>;
        })}
      </ul>
      <div ref={plot} className="relative min-w-0 grow shrink-0 basis-[28.75rem] overflow-clip" role="group" aria-label={text("执行时间轴","Run timing")}>
        {Array.from({length:Math.ceil(end/spacing)},(_,j)=>j*spacing).map(n=>
          <span key={n} aria-hidden className={cn("absolute top-0 bottom-[22px]",n>0 && "border-l border-fg-grey-100")} style={{left:100*n/end+"%"}}>
            <span className={cn("absolute top-full pt-0.5 text-xs text-fg-grey-600",n>0 && "-translate-x-1/2",(Math.abs(n-time)*width/end<43 || (n>0 && (end-n)*width/end<18)) && "invisible")}>{clock(n)}</span>
          </span>)}
        {rows.map((row,i)=>{
          const tone=toneFor(i);
          return <div key={lanes[i].id} className="relative h-16">
            <div className="absolute inset-x-0 top-[52px] border-t border-fg-grey-200"/>
            {row.map(({lane,step,key},j)=>{
              const start=percent(step.start),finish=percent(step.end ?? time);
              const live=(step.end ?? end)>time;
              const level=levels[step.kind],w=(finish-start)*width/100;
              const prev=row[j-1]?.step,next=row[j+1]?.step;
              const from=prev?.end===step.start && prev ? levels[prev.kind] : 52;
              const to=live || (next && next.start===step.end) ? level : 52;
              const r=Math.min(5,w/2);
              const label=step.label;
              const durationText=formatDuration(Math.min(step.end ?? time,time)-step.start,locale);
              return <button key={key} type="button" tabIndex={first?.key===key ? 0 : -1}
                aria-label={[lane.name,kinds[step.kind],step.label,clock(step.start),durationText].join(" · ")}
                aria-describedby={selected?.key===key ? tip : undefined}
                onKeyDown={e=>navigate(e,key,i)} onFocus={e=>{
                  setStop(key);
                  const button=e.currentTarget;
                  reveal(button);
                  inspect(button,key);
                }} onBlur={()=>select(undefined)}
                onClick={e=>inspect(e.currentTarget,key)} onMouseEnter={e=>inspect(e.currentTarget,key)}
                onMouseLeave={e=>{if(!e.currentTarget.matches(":focus"))select(undefined);}}
                className={cn("absolute min-w-px rounded motion-safe:transition-opacity focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground",step.kind==="waiting" ? "text-fg-yellow-600" : tone)}
                style={{left:start+"%",width:finish-start+"%",top:level-3,height:55-level,opacity:(selected || transfer) && active!==key ? .28 : 1}}>
                <svg aria-hidden className="pointer-events-none absolute left-0 h-14 w-full overflow-visible" style={{top:3-level}}>
                  <path d={`M${-r} ${from} C${r} ${from} ${-r} ${level} ${r} ${level} H${w-r} C${w+r} ${level} ${w-r} ${to} ${w+(to===52?r:0)} ${to}`}
                    fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray={step.kind==="waiting" ? "4 2" : undefined}/>
                  {live && <LivePoint x={w} y={level} animate={!reduced}/>}
                </svg>
                <span className="absolute inset-x-0 bottom-0 overflow-hidden rounded-t bg-linear-to-b from-current/15 to-transparent text-left text-xs leading-4" style={{top:4,paddingInline:w<30 ? 0 : 6,paddingTop:2}}>
                  <span className={cn("block truncate",step.kind==="waiting" ? "text-fg-yellow-700" : "text-fg-grey-700",w<30 && "sr-only")}>{label}</span>
                </span>
              </button>;
            })}
          </div>;
        })}
        {transfers.map(({h,from,to,key})=>
          <span key={key} role="img" tabIndex={0} aria-label={[lanes[from].name+" → "+lanes[to].name,h.label,clock(h.at)].filter(Boolean).join(" · ")}
            aria-describedby={active===key ? tip : undefined}
            onMouseEnter={e=>inspect(e.currentTarget,key)} onClick={e=>inspect(e.currentTarget,key)}
            onFocus={e=>{reveal(e.currentTarget);inspect(e.currentTarget,key);}} onBlur={()=>select(undefined)}
            onMouseLeave={e=>{if(!e.currentTarget.matches(":focus"))select(undefined);}}
            onKeyDown={e=>{if(e.key==="Escape")select(undefined);else if(e.key==="Enter" || e.key===" "){e.preventDefault();inspect(e.currentTarget,key);}}}
            className={cn("absolute w-2.5 -translate-x-1/2 cursor-help rounded focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground motion-safe:animate-[forge-activity-grow_200ms_linear]",toneFor(from),(selected || transfer) && active!==key && "opacity-30")}
            style={{left:percent(h.at)+"%",top:Math.min(from,to)*64+52,height:Math.abs(from-to)*64,transformOrigin:from<to?"top":"bottom"}}>
            <span className="absolute inset-y-0 left-1/2 border-l border-dashed border-current opacity-60"/>
            <i className={cn("absolute left-1/2 size-[5px] -translate-x-1/2 rounded-full bg-current opacity-40",from<to ? "-bottom-0.5" : "-top-0.5")}/>
          </span>)}
        <div className="h-[26px]"/>
        <span aria-hidden className="pointer-events-none absolute top-0 bottom-[20px] border-l border-foreground/40" style={{left:"min("+percent(time)+"%, 100% - 1px)"}}/>
        <span aria-hidden className="pointer-events-none absolute bottom-1 -translate-x-1/2 rounded-[5px] bg-fg-black/[0.07] px-1.5 text-xs leading-[18px] font-medium text-foreground" style={{left:"clamp(22px,"+percent(time)+"%,100% - 22px)"}}>{clock(time)}</span>
        {!steps.length && <p className="pointer-events-none absolute inset-x-0 top-0 bottom-[26px] grid place-items-center text-center leading-5 text-fg-grey-600">{text("尚未开始","Nothing happened yet")}</p>}
      </div>
    </div>
    {(selected || transfer) && <div id={tip} role="tooltip" className="pointer-events-none absolute z-20 w-fit max-w-[min(260px,100%_-_24px)] min-w-[min(172px,100%_-_24px)] -translate-x-1/2 space-y-0.5 rounded-xl bg-background px-3 py-2.5 text-xs leading-[18px] shadow-lg ring-1 ring-fg-grey-200 wrap-anywhere"
      style={{left:"clamp(min(50%,142px),"+(anchor+16)+"px,max(50%,100% - 142px))",
        ...(detailRow<lanes.length/2 ? {top:102+detailRow*64}:{bottom:48+(lanes.length-detailRow)*64})}}>
      {selected && <>
        <div className="flex items-center gap-1.5">{mark(detailRow)}<strong className={cn("mr-auto text-[13px] font-medium leading-5",labelTracking(selected.lane.name))}>{selected.lane.name}</strong>
          <span className={cn("shrink-0 rounded bg-fg-black/5 px-1.5 leading-5",labelTracking(kinds[selected.step.kind]))}>{kinds[selected.step.kind]}</span>
        </div>
        <p>{selected.step.label}</p>
        <p className="text-fg-grey-600">{clock(selected.step.start)} – {clock(Math.min(time,selected.step.end ?? time))} · {formatDuration(Math.min(time,selected.step.end ?? time)-selected.step.start,locale)}</p>
        {selected.step.detail && <p>{selected.step.detail}</p>}
      </>}
      {transfer && <><strong className="text-[13px] font-medium leading-5">{lanes[transfer.from].name} → {lanes[transfer.to].name}</strong>
        <p>{transfer.h.label}</p><p className="text-fg-grey-600">{clock(transfer.h.at)}</p></>}
    </div>}
  </section>;
}

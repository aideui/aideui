"use client";

import { useId, useRef, useLayoutEffect, useState, type ReactNode } from "react";
import { motion as animated } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentStateNode = {
  id: string;
  label: string;
  column: number;
  row: number;
  visits: number;
  duration: number;
  tool?: string;
  tools?: string[];
  waiting?: boolean;
  failed?: boolean;
  detail?: string;
};
export type AgentTransition = { id: string; from: string; to: string; count: number; detail?: string };
export type AgentStateMachineProps = {
  title: ReactNode;
  states: AgentStateNode[];
  transitions: AgentTransition[];
  current: string;
  model?: string;
  toolIcons?: Record<string, ReactNode>;
  outcome?: "done" | "halted";
  lastTransition?: string;
  motion?: "auto" | "none";
  onInspectChange?: (open: boolean) => void;
  onDecision?: (state: AgentStateNode, approved: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};

function startMotion(element: SVGAnimationElement | null) { element?.beginElement?.(); }

const ease = [.32,.72,.24,1] as const;

function StateMark({ busy }: { busy: boolean }) {
  return <span aria-hidden className="grid size-3.5 shrink-0 grid-cols-3 place-items-center">
    {Array.from({length:9},(_,i) => <span key={i} className={cn("size-[3px] rounded-[0.5px] bg-current",busy && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")}
      style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}} />)}
  </span>;
}

const tones = ["text-fg-violet-500","text-fg-blue-500","text-fg-cyan-500","text-fg-yellow-500","text-fg-red-500","text-fg-green-500"];
const yOf = (s:AgentStateNode)=>93+116*s.row;
const compact = (n:number) => n>=10000 ? Math.round(n/1000)+"K" : n.toLocaleString("en-US");

function route(a: AgentStateNode, b: AgentStateNode, pitch: number, paired: boolean) {
  const x=119+a.column*pitch, y=yOf(a), u=119+b.column*pitch, v=yOf(b);
  const sx=Math.sign(u-x), sy=Math.sign(v-y);
  if(a===b) return {d:`M${x+27} ${y-30} v-13 q0 -6 -6 -6 h-42 q-6 0 -6 6 v13`,x,y:y-49};
  if(!sx){
    const lane=x+sy*18;
    return {d:`M${lane} ${y+sy*30} V${v-sy*30}`,x:lane,y:(y+v)/2};
  }
  if(!sy && Math.abs(a.column-b.column)===1){
    const level=y+(paired ? sx*11 : 0);
    return {d:`M${x+sx*75} ${level} H${u-sx*75}`,x:(x+u)/2,y:level};
  }
  if(!sy){
    const top=y-77;
    return {d:`M${x-14} ${y-30} V${top+5} q0 -5 ${sx*5} -5 H${u+14-sx*5} q${sx*5} 0 ${sx*5} 5 V${v-30}`,x:(x+u)/2,y:top};
  }
  const bend=x+sx*pitch/2;
  return {d:`M${x+sx*75} ${y} H${bend-sx*5} q${sx*5} 0 ${sx*5} ${sy*5} V${v-sy*5} q0 ${sy*5} ${sx*5} ${sy*5} H${u-sx*75}`,x:bend,y:(y+v)/2};
}

export function AgentStateMachine({ title, model, toolIcons, states, transitions, current, lastTransition, outcome, onDecision, onInspectChange, motion, locale = "zh", className }: AgentStateMachineProps) {
  const marker = useId();
  const reduced = useReducedMotion(motion);
  const origin=useRef<HTMLButtonElement>(null);
  const track=useRef<HTMLDivElement>(null);
  const panel=useRef<HTMLDivElement>(null);
  const [width,measure]=useState(760);
  const [hover,point]=useState<string>();
  const [hoverEdge,trace]=useState<string>();
  const [selection, select] = useState<{ kind: "state" | "edge"; id: string }>();
  useLayoutEffect(()=>{
    const el=track.current;
    if(!el || typeof ResizeObserver==="undefined")return;
    const resize=()=>{if(el.clientWidth)measure(el.clientWidth);};
    resize();
    const observer=new ResizeObserver(resize);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[]);
  const byId = new Map(states.map(s => [s.id, s]));
  const node = selection?.kind === "state" ? byId.get(selection.id) : undefined;
  const edge = selection?.kind === "edge" ? transitions.find(t => t.id === selection.id) : undefined;
  const exits=edge ? transitions.reduce((total,t)=>total+(t.from===edge.from ? t.count : 0),0) : 0;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const label = (t: AgentTransition) => byId.get(t.from)?.label + " → " + byId.get(t.to)?.label + " · " + t.count.toLocaleString("en-US") + "×";
  const stats = (s: AgentStateNode) => s.visits ? [Number.isFinite(s.duration) && formatDuration(s.duration,locale),compact(s.visits)+"×"].filter(Boolean).join(" · ") : text("未到达","Not reached");
  const lastCol=Math.max(0,...states.map(s=>s.column));
  const pitch=Math.max(186,(width-198)/Math.max(1,lastCol));
  const canvas=198+pitch*lastCol;
  const height=144+116*Math.max(0,...states.map(s=>s.row));

  const active=byId.get(current);
  const traced=edge?.id ?? (!node ? hoverEdge : undefined);
  const focus=node?.id ?? (!traced ? hover : undefined);
  const related=(t:AgentTransition)=>traced ? traced===t.id : focus===t.from || focus===t.to;
  const dim=!!(traced || focus);
  const failed=!outcome && active?.failed;
  const column=active?.column;
  useLayoutEffect(()=>{
    const el=track.current;
    if(!el || el.contains(document.activeElement) || !el.clientWidth || column===undefined)return;
    const x=119+column*pitch;
    if(x-82<el.scrollLeft || x+82>el.scrollLeft+el.clientWidth)el.scrollLeft=Math.max(0,x-el.clientWidth/2);
  },[column,pitch,width]);
  useLayoutEffect(()=>{
    const box=panel.current, button=origin.current, parent=box?.offsetParent;
    if(!box || !button || !(parent instanceof HTMLElement))return;
    const place=()=>{
      const rect=parent.getBoundingClientRect(), anchor=button.getBoundingClientRect();
      const ratio=parent.offsetWidth/rect.width || 1;
      const left=(anchor.left+anchor.width/2-rect.left)*ratio-box.offsetWidth/2;
      const below=(anchor.bottom-rect.top)*ratio+8;
      const above=(anchor.top-rect.top)*ratio-box.offsetHeight-8;
      const bottom=parent.clientHeight-box.offsetHeight-8;
      box.style.left=Math.max(8,Math.min(left,parent.clientWidth-box.offsetWidth-8))+"px";
      box.style.top=Math.max(8,below<=bottom ? below : above>=8 ? above : bottom)+"px";
    };
    place();
    const el=track.current;
    el?.addEventListener("scroll",place);
    const observer=typeof ResizeObserver==="undefined" ? undefined : new ResizeObserver(place);
    observer?.observe(box);
    observer?.observe(parent);
    const outside=(event:PointerEvent)=>{
      if(event.target instanceof Node && !box.contains(event.target) && !parent.contains(event.target)){
        select(undefined);
        point(undefined);
        trace(undefined);
        onInspectChange?.(false);
      }
    };
    document.addEventListener("pointerdown",outside);
    return ()=>{
      observer?.disconnect();
      el?.removeEventListener("scroll",place);
      document.removeEventListener("pointerdown",outside);
    };
  },[selection,width,onInspectChange]);
  const deciding=node?.waiting && node.id===current && !outcome && onDecision;
  const status=failed ? text("失败","Failed") : outcome==="halted" ? text("已中止","Stopped") : outcome==="done" ? text("已完成","Done") :
    active?.waiting ? text("待审批","Waiting") : text("运行中","Running");
  function close(){
    select(undefined);
    onInspectChange?.(false);
    origin.current?.focus({preventScroll:true});
  }
  const trigger=(kind:"state"|"edge",id:string)=>{
    const open=selection?.kind===kind && selection.id===id;
    return {"aria-expanded":open,"aria-controls":open ? marker+"-details" : undefined,"aria-haspopup":"dialog" as const,onClick:(event:React.MouseEvent<HTMLButtonElement>)=>{
      if(open){close();return;}
      origin.current=event.currentTarget;
      select({kind,id});
      onInspectChange?.(true);
    }};
  };
  return <section className={cn("relative mx-auto w-full min-w-0 max-w-[804px] rounded-[14px] bg-background px-2 pt-5 pb-[18px] text-xs ring-1 ring-fg-grey-200 sm:px-[22px]",className)}
    onKeyDown={e=>{if(selection && e.key==="Escape" && !e.nativeEvent.isComposing){e.stopPropagation();close();}}}>
    <header className="mb-[18px] flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <h3 className="flex min-w-0 items-center gap-2"><StateMark busy={!reduced && !outcome && !failed}/><strong className={cn("truncate text-[13px] leading-5 font-medium",labelTracking(title))}>{title}</strong>
        {model && <span className="flex min-w-0 items-center gap-1.5 text-fg-grey-700">
          {/claude/i.test(model) && <svg aria-hidden className="size-4 shrink-0 rounded p-0.5 text-fg-red-400 ring-1 ring-fg-grey-200" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
            {Array.from({length:12}, (_,i) => <path key={i} d={i%2 ? "M6 6V1.5" : "M6 6V.6"} transform={"rotate("+(30*i+8)+" 6 6)"} />)}
          </svg>}
          <span className="truncate">{model}</span>
        </span>}</h3>
      <div className="flex min-w-0 items-center gap-2 text-fg-grey-600">
        <span className="shrink-0 tabular-nums">{transitions.reduce((n,t)=>n+t.count,0).toLocaleString("en-US")}{text(" 次转换"," transitions")}</span>
        <span role="status" className={cn("flex items-center gap-1.5 truncate rounded px-2 leading-5 font-medium",failed || outcome==="halted" ? "bg-fg-red-50 text-fg-red" : active?.waiting && !outcome ? "bg-fg-yellow-50 text-fg-yellow-700" : "bg-fg-grey-100 text-foreground")}>
          {!outcome && !failed && <span aria-hidden className={cn("size-1.5 rounded-full bg-current",!reduced && "motion-safe:animate-[pulse_1600ms_infinite]")}/>} {status}{!failed && active && !active.waiting && !outcome && active.label!==status && " · "+active.label}
        </span>
      </div>
    </header>
    <div ref={track} className="relative w-full overflow-x-auto overflow-y-hidden">
      <div className="relative" style={{width:canvas,height}}>
        <svg aria-hidden className="pointer-events-none absolute size-full text-fg-grey-500">
          <defs><marker id={marker} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path fill="context-stroke" d="M0 0 L6 3 L0 6Z" /></marker>
            <marker id={marker+"-start"} markerWidth="8" markerHeight="8" refX="4" refY="4">
              <circle cx="4" cy="4" r="2.5" className="fill-background" stroke="context-stroke"/>
            </marker></defs>
          <circle cx="8" cy="93" r="6" fill="currentColor"/>
          <path d="M14 93 H43" stroke="currentColor" markerEnd={`url(#${marker})`}/>
          {transitions.map((t,i)=>{
            const a=byId.get(t.from),b=byId.get(t.to);
            if(!a || !b)return null;
            const {d}=route(a,b,pitch,transitions.some(r=>r.from===t.to && r.to===t.from));
            const recent=lastTransition===t.id;
            return <g key={t.id} className={cn("motion-safe:transition-[color,opacity] motion-safe:duration-[280ms]",related(t) || recent ? "text-foreground" : t.count ? "text-fg-grey-500" : "text-fg-grey-300",dim && !related(t) && "opacity-25")}>
              <path d={d} fill="none" stroke="currentColor" strokeWidth="1.25" pathLength="1"
                strokeDasharray={reduced ? undefined : "1"}
                className={!reduced ? "motion-safe:animate-[forge-check-draw_560ms_cubic-bezier(.32,.72,.24,1)_both]" : undefined}
                style={{animationDelay:140+i*50+"ms"}} markerStart={`url(#${marker}-start)`} markerEnd={`url(#${marker})`}/>
              {!reduced && recent && <g key={t.count}>
                <path d={d} fill="none" stroke="currentColor" strokeWidth="2" pathLength="100" strokeDasharray="7 110" opacity="0">
                  <animate attributeName="stroke-dashoffset" ref={startMotion} begin="indefinite" values="7;-100" dur="1.3s"/>
                  <animate attributeName="opacity" ref={startMotion} begin="indefinite" values="0;1;1;0" dur="1.3s"/>
                </path>
                <circle r="3" fill="currentColor" opacity="0">
                  <animate attributeName="opacity" begin="indefinite" ref={startMotion} values="0;1;1;0" dur="1.3s"/>
                  <animateMotion begin="indefinite" ref={startMotion} path={d} dur="1.3s"/>
                </circle>
              </g>}
            </g>;
          })}
        </svg>
        {states.map((s,i)=>{
          const tools=s.tools ?? (s.tool ? [s.tool] : []);
          const here=current===s.id;
          return <animated.button key={s.id} type="button"
            initial={reduced ? false : {opacity:0,scale:.96}} animate={{opacity:dim && s.id!==focus && !transitions.some(t=>related(t) && (t.from===s.id || t.to===s.id)) ? .35 : 1,scale:1}}
            transition={{duration:reduced ? 0 : .36,delay:reduced ? 0 : (dim ? 0 : .06*(i+1)),ease}} {...trigger("state",s.id)} aria-label={[s.label,here && text("当前状态","Current"),stats(s)].filter(Boolean).join(" · ")}
            aria-current={here ? "step" : undefined} aria-pressed={node===s}
            onMouseEnter={()=>point(s.id)} onMouseLeave={()=>point(undefined)} onFocus={()=>point(s.id)} onBlur={()=>point(undefined)}
            style={{left:44+s.column*pitch,top:yOf(s)-29}}
            className={cn("absolute flex h-[58px] w-[150px] cursor-pointer flex-col justify-center gap-1 rounded-[9px] bg-background pr-2.5 pl-[11px] text-left shadow-xs ring-1 ring-fg-grey-200 motion-safe:transition-[box-shadow,background-color] motion-safe:duration-[200ms,300ms] focus-visible:outline-2 aria-expanded:ring-foreground",
              here && "shadow-md",here && (failed || outcome==="halted" ? "bg-fg-red-50 ring-fg-red-500" : s.waiting && !outcome ? "ring-fg-yellow-500" : "ring-foreground/60"))}>
            {here && !reduced && !outcome && !failed && (s.waiting ?
              <animated.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[9px] text-fg-yellow-500"
                animate={{opacity:[.6,0,.6],boxShadow:["0 0 0 1px currentColor","0 0 0 4px currentColor","0 0 0 1px currentColor"]}}
                transition={{duration:2,ease:"easeInOut",repeat:Infinity}} /> :
              <animated.span aria-hidden className="pointer-events-none absolute inset-0 rounded-[9px] bg-linear-to-r from-transparent via-foreground/5 to-transparent bg-size-[200%_100%]"
                animate={{backgroundPositionX:["150%","-50%"]}} transition={{duration:1.8,ease:"easeInOut",repeat:Infinity}} />)}
            <span className="flex w-full items-center gap-1.5 text-[13px] leading-[18px] font-medium">
              <span aria-hidden className={cn("grid size-3 shrink-0 place-items-center",here ? "text-foreground" : s.failed ? "text-fg-red" : s.waiting ? "text-fg-yellow-600" : tones[i%tones.length])}>
                {here ? <StateMark busy={!reduced && !outcome && !failed}/> : <span className="size-2 rounded-full border-[1.5px] border-current"/>}</span>
              <span dir="auto" className={cn("truncate",labelTracking(s.label),!s.visits && !here && "text-fg-grey-700")}>{s.label}</span>
            </span>
            <span className="flex h-[18px] w-full items-center gap-1 pl-[18px] text-[11px] leading-[14px] text-fg-grey-700">
              <span className={cn("mr-auto shrink-0 tabular-nums",here && (failed ? "text-fg-red" : "text-foreground"))}>{stats(s)}</span>
              <span className="flex min-w-0 -space-x-0.5 overflow-hidden p-px">{tools.slice(0,tools.length>3 ? 2 : 3).map((tool,k)=><span key={tool+k} title={tool} className={cn("grid size-4 shrink-0 place-items-center rounded bg-background text-[10px] text-foreground shadow-xs ring-1 ring-fg-grey-200")}>{toolIcons?.[tool] ?? tool.slice(0,1)}</span>)}
                {tools.length>3 && <span>+{tools.length-2}</span>}</span>
            </span>
          </animated.button>;
        })}
        {transitions.map(t=>{
          const a=byId.get(t.from),b=byId.get(t.to);
          if(!a || !b)return null;
          const {x,y}=route(a,b,pitch,transitions.some(r=>r.from===t.to && r.to===t.from));
          return <animated.button key={t.id} type="button"
            initial={reduced ? false : {scale:.85}} animate={{scale:1}} transition={{duration:reduced ? 0 : .3,delay:reduced ? 0 : .7,ease}}
            onMouseEnter={()=>trace(t.id)} onMouseLeave={()=>trace(undefined)} onFocus={()=>trace(t.id)} onBlur={()=>trace(undefined)} {...trigger("edge",t.id)} aria-label={label(t)} aria-describedby={t.detail ? marker+"-edge-"+t.id : undefined} title={t.detail}
            style={{left:x,top:y}} aria-pressed={edge===t}
            className={cn("absolute min-w-[22px] -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-[9px] bg-background px-[5px] text-[11px] leading-4 tabular-nums shadow-xs ring-1 ring-fg-grey-200 motion-safe:transition-[opacity,box-shadow,color] motion-safe:duration-200 focus-visible:outline-2 aria-expanded:ring-foreground",!t.count && "text-fg-grey-600",dim && !related(t) && "opacity-40")}>
            <animated.span key={t.count} className="block" initial={!reduced && lastTransition===t.id ? {opacity:0,y:5} : false} animate={{opacity:1,y:0}} transition={{duration:reduced ? 0 : .42,ease}}>{compact(t.count)}×</animated.span>{t.detail && <span id={marker+"-edge-"+t.id} className="sr-only">{t.detail}</span>}</animated.button>;
        })}
      </div>
    </div>
    {(edge || node) && <div ref={panel} id={marker+"-details"} key={selection?.kind+":"+selection?.id} role="dialog" aria-label={edge ? label(edge) : node?.label}
      className="absolute bottom-2 left-2 z-10 h-fit max-h-[94%] w-64 max-w-[calc(100%-1rem)] space-y-2 overflow-auto rounded-[10px] bg-background p-3 wrap-anywhere shadow-lg ring-1 ring-fg-grey-200">
      <button type="button" autoFocus={!deciding} className="float-end size-6 cursor-pointer rounded hover:bg-fg-grey-100 focus-visible:outline-2" aria-label={text("关闭","Close")} onClick={close}>×</button>
      <p className="w-fit rounded bg-fg-grey-100 px-1.5 text-[11px] leading-4 text-fg-grey-700">{edge ? text("转换","Transition") : text("状态","State")}</p>
      <strong className={cn("block text-[13px] font-medium",labelTracking(edge ? edge.detail : node?.label))}>{edge ? edge.detail ?? text("路径","Path") : node?.label}</strong>
      {edge && <>
        <p>{byId.get(edge.from)?.label} → {byId.get(edge.to)?.label}</p>
        <dl className="grid grid-cols-2 border-t border-fg-grey-200 pt-2 tabular-nums">
          <div><dt className="text-fg-grey-600">{text("经过次数","Taken")}</dt><dd>{compact(edge.count)}×</dd></div>
          <div><dt className="text-fg-grey-600">{text("出口占比","Share of exits")}</dt><dd>{exits ? Math.round(edge.count/exits*100)+"%" : "—"}</dd></div>
        </dl>
      </>}
      {node?.detail && <p className="text-xs leading-[18px] text-fg-grey-800">{node.detail}</p>}
      {node && <>
        {(node.tools ?? (node.tool ? [node.tool] : [])).map(tool=><p key={tool} className="flex items-center gap-2">{toolIcons?.[tool]}{tool}</p>)}
        <dl className="grid grid-cols-2 border-y border-fg-grey-200 py-2 tabular-nums">
          <div><dt className="text-fg-grey-600">{text("累计用时","Time here")}</dt><dd>{Number.isFinite(node.duration) ? formatDuration(node.duration,locale) : "—"}</dd></div>
          <div><dt className="text-fg-grey-600">{text("进入次数","Entered")}</dt><dd>{compact(node.visits)}×</dd></div>
        </dl>
        {transitions.filter(t=>t.from===node.id).map(t=><p key={t.id} className="flex items-center gap-1"><span className="text-fg-grey-600">{t.detail} →</span>{byId.get(t.to)?.label}<span className="ml-auto tabular-nums">{compact(t.count)}×</span></p>)}</>}
      {node && deciding && <div className="flex gap-4">
        <button type="button" autoFocus className="cursor-pointer rounded-md bg-foreground px-3 py-1.5 text-background focus-visible:outline-2" onClick={()=>{onDecision(node,true);close();}}>{text("批准","Approve")}</button>
        <button type="button" className="cursor-pointer rounded-md px-2 text-fg-red focus-visible:outline-2" onClick={()=>{onDecision(node,false);close();}}>{text("拒绝","Reject")}</button>
      </div>}
    </div>}
  </section>;
}

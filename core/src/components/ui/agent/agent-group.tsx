"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, ArrowRightLinear, CloseCircleLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

type Identity = { name: string; icon?: ReactNode };
export type AgentGroupMember = Identity & {
  id: string;
  task: string;
  status: "queued" | "working" | "done" | "error";
};
export type AgentGroupProps = {
  title: string;
  lead: Identity;
  members: AgentGroupMember[];
  message?: { from: string; to: string; text: string };
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const easing = "cubic-bezier(.32,.72,0,1)";
function Face({ person, size }: { person: Identity; size: number }) {
  return <span aria-hidden="true" data-group-face="" style={{width:size,height:size}}
    className="grid shrink-0 place-items-center rounded-full bg-background text-[11px] shadow-xs ring-1 ring-fg-grey-100 [&>svg]:size-[54%]">
    {person.icon ?? Array.from(person.name)[0]}
  </span>;
}

function StateIcon({ status, reduced }: { status: AgentGroupMember["status"]; reduced: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (reduced) return;
    const animation = ref.current?.animate?.([{opacity:0,scale:".6"},{opacity:1,scale:"1"}],{duration:320,easing});
    return () => animation?.cancel();
  }, [status,reduced]);
  return <span ref={ref} aria-hidden="true" className="size-4 shrink-0">
    {status === "error" ? <CloseCircleLinear className="text-fg-red" size={16}/> :
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
        {status === "done" ? <>
          <circle cx="8" cy="8" r="7" stroke="none" fill="currentColor" opacity=".09"/>
          <path d="m5 8 2 2 4-4" strokeLinecap="round" strokeLinejoin="round"/>
        </> : <>
          <circle cx="8" cy="8" r="6" className="text-fg-grey-400" strokeDasharray={status === "queued" ? "2 2" : undefined}/>
          {status === "working" && <path d="M2 8a6 6 0 0 0 12 0" strokeLinecap="round" className={cn("origin-center",!reduced && "motion-safe:animate-[spin_900ms_linear_infinite]")}/>}
        </>}
      </svg>}
  </span>;
}

function Task({ member, shine }: { member: AgentGroupMember; shine: boolean }) {
  const task = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (!shine) return;
    const animation = task.current?.animate?.([{backgroundPositionX:"100%"},{backgroundPositionX:"0%"}],
      {duration:2200, easing:"linear", iterations:Infinity});
    return () => animation?.cancel();
  },[shine]);
  return <span ref={task} title={member.task} className={cn("min-w-0 flex-1 text-xs leading-[18px] wrap-anywhere text-fg-grey-700",
    member.status === "working" && "text-foreground", member.status === "error" && "text-fg-red-700",
    shine && "bg-linear-to-r from-foreground via-fg-grey-600 to-foreground bg-size-[200%_100%] bg-clip-text motion-safe:text-transparent forced-colors:text-foreground")}>
    {member.task}
  </span>;
}

/** A lead agent, delegated tasks and the most recent handoff. */
export function AgentGroup({ title, lead, members, message, expanded, defaultExpanded = true, onExpandedChange, locale = "zh", motion, className }: AgentGroupProps) {
  const [internal,setInternal] = useState(defaultExpanded);
  const open = expanded ?? internal;
  const id = useId();
  const reduced = useReducedMotion(motion);
  const text = (zh:string,en:string) => pick(locale,zh,en);
  const labels = { working:text("进行中","at work"), queued:text("排队中","queued"), done:text("已完成","done"), error:text("失败","failed") };
  const working = members.filter(m=>m.status==="working").length;
  const summary = working ? text(working+" 个进行中",working+" at work")
    : members.some(m=>m.status==="error") ? text("有失败任务","Failed tasks")
    : members.some(m=>m.status==="queued") ? labels.queued : members.length ? labels.done : text("空闲","Idle");
  const group = [lead,...members];
  const description = text(lead.name+" 带领 "+members.length+" 个子助手",lead.name+" leads "+members.length+" subagents");
  const card = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const previous = useRef(open);
  const latest = useRef<HTMLDivElement>(null);
  const toggle = () => {
    if (expanded === undefined) setInternal(!open);
    onExpandedChange?.(!open);
  };
  useLayoutEffect(() => {
    const changed = previous.current !== open;
    previous.current = open;
    const panel = card.current, pill = stack.current, bg = surface.current;
    if (!changed || reduced || !panel || !pill || !bg?.animate) return;
    const expandedBox = {width:panel.offsetWidth+"px", height:panel.offsetHeight+"px", borderRadius:"16px"};
    const scale = panel.getBoundingClientRect().width / panel.offsetWidth || 1;
    const foldedBox = {width:pill.getBoundingClientRect().width / scale+"px", height:"42px", borderRadius:"21px"};
    const source = open ? pill : panel, target = open ? panel : pill;
    const animations = [
      bg.animate(open ? [foldedBox,expandedBox] : [expandedBox,foldedBox],{duration:480,easing}),
      source.animate([{opacity:1},{opacity:0}],{duration:216,easing:"ease-out"}),
    ];
    const oldFaces = source.querySelectorAll("[data-group-face]");
    target.querySelectorAll<HTMLElement>("[data-group-face]").forEach((face,index)=>{
      const from = oldFaces[index]?.getBoundingClientRect(), to = face.getBoundingClientRect();
      if (!from?.width || !to.width) return;
      const x = (from.x-to.x+(from.width-to.width)/2)/scale, y = (from.y-to.y+(from.height-to.height)/2)/scale;
      animations.push(face.animate([{transform:"translate("+x+"px,"+y+"px) scale("+from.width/to.width+")"},{transform:"none"}],{duration:480,easing}));
    });
    target.querySelectorAll("[data-group-reveal]").forEach(el=>{
      animations.push(el.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],{duration:336,delay:72,easing,fill:"backwards"}));
    });
    return () => animations.forEach(a=>a.cancel());
  },[open,reduced]);
  useLayoutEffect(()=>{
    if (reduced || !open) return;
    const animation = latest.current?.animate?.([{opacity:0,transform:"translateY(4px)",filter:"blur(3px)"},{opacity:1,transform:"none",filter:"none"}],{duration:380,easing,fill:"backwards"});
    return () => animation?.cancel();
  },[message?.from,message?.to,message?.text,reduced,open]);
  return <div data-motion={motion} className={cn("forge-surface-card relative isolate mx-auto grid w-full max-w-[340px] min-w-0 place-items-center text-[13px] leading-5 text-foreground",className)}>
    <div ref={card} id={id} role="group" aria-labelledby={id+"-title"} aria-hidden={!open} inert={!open} className={cn("w-full min-w-0 pb-3",!open && "pointer-events-none opacity-0")}>
      <header className="flex items-center gap-2.5 pt-2.5 pr-11 pb-2 pl-3">
        <Face person={lead} size={24}/>
        <div data-group-reveal="" className="min-w-0">
          <div id={id+"-title"} className={cn("font-medium wrap-anywhere",labelTracking(title))} title={title}>{title}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-[18px] text-fg-grey-700">
            <span className="min-w-0 wrap-anywhere">{description}</span>
            <span role="status" className={cn("shrink-0 rounded-[5px] bg-fg-grey-100 px-1.5 font-medium text-foreground",labelTracking(summary),!working && members.some(m=>m.status==="error") && "bg-fg-red-50 text-fg-red-700")}>{summary}</span>
          </div>
        </div>
      </header>
      <ul className="px-3 pb-1">
        {members.map((m,i)=><li key={m.id} data-state={m.status} className="relative flex min-h-[30px] items-center gap-2 py-1 pl-[26px]">
          <span aria-hidden="true" data-group-reveal="" className="absolute -top-2.5 left-[11px] h-[calc(50%+10px)] w-[11px] rounded-bl-lg border-b border-l border-fg-grey-300"/>
          {i<members.length-1 && <span aria-hidden="true" data-group-reveal="" className="absolute top-0 left-[11px] h-full border-l border-fg-grey-300"/>}
          <Face person={m} size={20}/>
          <span className={cn("flex min-w-0 flex-1 items-center gap-2 motion-safe:transition-[opacity,color] motion-safe:duration-300",m.status==="queued" && "opacity-70")} data-group-reveal="">
            <span className={cn("max-w-[40%] font-medium wrap-anywhere",labelTracking(m.name))} title={m.name}>{m.name}</span>
            <span className="sr-only">{labels[m.status]}</span>
            <Task member={m} shine={m.status==="working" && !reduced && open}/>
            <StateIcon status={m.status} reduced={reduced || !open}/>
          </span>
        </li>)}
      </ul>
      {message && <div data-group-reveal="" className="mx-3 mt-2 rounded-[10px] bg-fg-grey-100 px-2.5 pt-2 pb-[9px]">
        <div ref={latest}>
          <div className="flex items-center gap-[5px] text-xs leading-[18px] text-fg-grey-700">
            {[message.from,message.to].map((name,index)=><span className="flex min-w-0 items-center gap-[5px]" key={index}>
              {index===1 && <><ArrowRightLinear size={12} className="shrink-0"/><span className="sr-only">{text("发给","to")}</span></>}
              <Face person={group.find(p=>p.name===name) ?? {name}} size={16}/><span className={cn("truncate",labelTracking(name))} title={name}>{name}</span>
            </span>)}
          </div>
          <div className="mt-0.5 text-xs leading-[18px] wrap-anywhere" title={message.text}>{message.text}</div>
        </div>
      </div>}
    </div>
    {/* Let the count and its actual font determine the hit area, including multi-digit counts. */}
    <div className={cn("pointer-events-none absolute grid max-w-full place-items-center",open && "size-full")}>
      <div ref={surface} aria-hidden="true" className={cn("absolute -z-10 size-full bg-background shadow-sm ring-1 ring-fg-grey-200 motion-safe:transition-shadow motion-safe:duration-200",open ? "rounded-2xl" : "rounded-full")}/>
      <span ref={stack} aria-hidden="true" className={cn("flex h-[42px] max-w-full items-center gap-1.5 pr-2.5 pl-1.5",open && "opacity-0")}>
        <span className="flex min-w-0 -space-x-2">{group.slice(0,4).map((p,i)=><Face key={i} person={p} size={30}/>)}</span>
        <span data-group-reveal="" className="flex shrink-0 items-center gap-0.5">{members.length>3 && "+"+(members.length-3)}<AltArrowDownLinear size={14}/></span>
      </span>
    <button type="button" aria-expanded={open} aria-controls={id}
      aria-label={open ? text("收起助手组","Fold the group") : text("展开助手组","Expand the group")+" · "+title+" · "+description+" · "+summary}
      onClick={toggle} onKeyDown={e=>{if(open && e.key==="Escape"){e.stopPropagation();toggle();}}}
      className={cn("pointer-events-auto absolute cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors motion-safe:duration-150",open ? "top-2.5 right-2 grid size-7 place-items-center rounded-lg hover:bg-fg-grey-100" : "inset-0 size-full rounded-full hover:bg-fg-black/[0.03]")}>
      {open && <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="m4 4 6 6m0-6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>}
    </button>
    </div>
  </div>;
}

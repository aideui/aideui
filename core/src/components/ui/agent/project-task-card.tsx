"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRightLinear, CheckCircleBold, ClockCircleLinear, EyeLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { AnimatePresence, motion as animated } from "motion/react";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ProjectTask = { id: string; title: string; member: string; done: boolean };
export type ProjectTaskCardProps = {
  title: string;
  due: string;
  tasks: ProjectTask[];
  status: "planned" | "running" | "review" | "done";
  onStatusChange: (status: ProjectTaskCardProps["status"]) => void;
  onToggle: (id: string) => void;
  defaultExpanded?: boolean;
  onOpen?: () => void;
  locale?: AgentLocale;
  className?: string;
};

export function ProjectTaskCard({ title, due, tasks, status, onStatusChange, onToggle, onOpen, defaultExpanded = false, locale = "zh", className }: ProjectTaskCardProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const statusButton = useRef<HTMLButtonElement>(null);
  const [choosing,setChoosing] = useState(false);
  const reduced = useReducedMotion();
  const [pinned, setPinned] = useState(defaultExpanded);
  const [hover, setHover] = useState(false);
  const [member, setMember] = useState<string>();
  const [highlight, setHighlight] = useState<string>();
  const [person, setPerson] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const members = [...new Set(tasks.map(item => item.member))];
  const filter = members.includes(member ?? "") ? member : undefined;
  const visible = tasks.filter(task => !filter || task.member === filter);
  const remaining = visible.filter(task => !task.done).length;
  const expanded = pinned || hover;
  const count = visible.length - remaining;
  const counter = useRef<HTMLSpanElement>(null);
  const surface = useRef<HTMLElement>(null);
  useEffect(() => {
    if (reduced || surface.current?.closest("[inert]")) return;
    const entrance = surface.current?.animate?.([{opacity:0,transform:"translateY(3px)"},{opacity:1,transform:"none"}],
      {duration:280,easing:"cubic-bezier(.22,1,.36,1)"});
    return () => entrance?.cancel();
  }, [reduced]);
  useEffect(() => {
    if (reduced || counter.current?.closest("[inert]")) return;
    const pop = counter.current?.animate?.([{opacity:0,transform:"scale(.8)"},{opacity:1,transform:"none"}],
      {duration:320,easing:"cubic-bezier(.22,1,.36,1)"});
    return () => pop?.cancel();
  }, [count,reduced]);
  const segment = 100 / Math.max(1, tasks.length);
  const labels = {planned:t("未开始","To do"),running:t("进行中","In progress"),review:t("审核中","In review"),done:t("已完成","Done")};
  const colors = {planned:"text-fg-grey-600",running:"text-fg-yellow-700",review:"text-fg-violet-500",done:"text-fg-green-700"};
  const Status = status==="review"?EyeLinear:status==="done"?CheckCircleBold:ClockCircleLinear;
  const tones=["bg-fg-green-500/15","bg-fg-violet-400/15","bg-fg-yellow-500/20","bg-fg-grey-100"];
  const avatar = (name:string)=><span aria-hidden className={cn("grid size-5 place-items-center text-[10px] leading-none rounded-full ring-1 ring-background",tones[members.indexOf(name)%tones.length])}>{Array.from(name)[0]}</span>;
  function collapse() {
    setPinned(false);
    setHover(false);
    setChoosing(false);
    setHighlight(undefined);
    setPerson(undefined);
  }
  return <section ref={surface} className={cn("forge-surface-card w-full max-w-[320px] min-w-0 rounded-[10px] bg-background text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200 [overflow-wrap:anywhere]",className)}
    onPointerEnter={e=>{if(e.pointerType==="mouse")setHover(true);}}
    onPointerLeave={e=>{
      if(e.currentTarget.contains(document.activeElement) && !e.currentTarget.querySelector("header")?.contains(document.activeElement))setPinned(true);
      setHover(false);
      setHighlight(undefined);
      setPerson(undefined);
    }}
    onKeyDown={e=>{
      if(e.key!=="Escape" || !expanded)return;
      e.stopPropagation();
      if(choosing){setChoosing(false);statusButton.current?.focus();}
      else {collapse();trigger.current?.focus();}
    }}>
    <header className="flex min-h-16 flex-wrap items-center gap-2.5 px-3 py-3">
      <div className="relative grid size-8 shrink-0 place-items-center">
        <svg aria-hidden viewBox="0 0 32 32" className="absolute inset-0 size-full -rotate-90">
          {tasks.map((task,i)=><circle key={task.id} cx="16" cy="16" r="13" fill="none" pathLength={100}
            stroke="currentColor" strokeWidth={highlight===task.id || person===task.member?4:3} strokeLinecap="round"
            strokeDasharray={`${segment*.75} ${100-segment*.75}`} strokeDashoffset={-i*segment}
            onPointerEnter={()=>setHighlight(task.id)} onPointerLeave={()=>setHighlight(undefined)}
            className={cn("motion-safe:transition-colors",task.done?"text-foreground":"text-fg-grey-200",
              ((highlight && highlight!==task.id) || ((person || filter) && (person || filter)!==task.member)) && "opacity-30")}/>)}
        </svg>
        <span ref={counter} className="pointer-events-none text-xs font-medium tabular-nums">{count}</span>
      </div>
      <div className="min-w-0 flex-[1_1_8rem]">
        <button ref={trigger} type="button" className={cn("block w-full cursor-pointer text-left font-medium",labelTracking(title))} aria-expanded={expanded}
          onClick={()=>{if(pinned)collapse();else setPinned(true);}}>{title}</button>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs leading-[18px]">
          <button type="button" ref={statusButton} aria-label={t("项目状态","Project status")+" · "+labels[status]} aria-expanded={choosing}
            className={cn("flex cursor-pointer items-center gap-1 rounded bg-current/5 px-1.5 py-px hover:underline",colors[status],labelTracking(labels[status]))}
            onClick={()=>{setPinned(true);setChoosing(!choosing);}}><Status size={12}/>{labels[status]}</button>
          <span className="text-fg-grey-600">{due}</span>
        </div>
      </div>
      <div className="flex flex-wrap -space-x-[5px]">
        {members.map(name=><button key={name} type="button" aria-label={t("筛选 ","Filter ")+name} title={name}
          aria-pressed={filter===name} onPointerEnter={()=>setPerson(name)} onPointerLeave={()=>setPerson(undefined)}
          onFocus={()=>setPerson(name)} onBlur={()=>setPerson(undefined)}
          onClick={()=>{setPinned(true);setMember(filter===name?undefined:name);}}
          className={cn("relative cursor-pointer rounded-full bg-background motion-safe:transition-transform hover:z-10 hover:-translate-y-0.5 focus-visible:z-10",
            (filter===name || tasks.some(task=>task.id===highlight && task.member===name)) && "z-10 ring-2 ring-foreground")}>
          {avatar(name)}
        </button>)}
      </div>
    </header>
    <AnimatePresence initial={false}>
      {expanded && <animated.div initial={{height:0,opacity:0}} animate={{height:"auto",opacity:1}} exit={{height:0,opacity:0,transition:{duration:reduced?0:.38,ease:[.25,.1,.25,1]}}}
        transition={{height:{duration:reduced?0:.52,ease:[.22,1,.36,1]},opacity:{duration:reduced?0:.38,delay:reduced?0:.12,ease:[.25,.1,.25,1]}}} className="overflow-hidden">
        {choosing && <div role="group" aria-label={t("项目状态","Project status")} className="flex flex-wrap items-center justify-between gap-1 px-3 pt-0.5 pb-3 text-xs leading-[18px]">
          {(["planned","running","review","done"] as const).map(key=>
            <button key={key} type="button" aria-pressed={status===key} className="flex h-6 cursor-pointer items-center gap-1 rounded-md px-1.5 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
              onClick={()=>{onStatusChange(key);setChoosing(false);statusButton.current?.focus();}}>
              <i aria-hidden className={cn("size-1.5 rounded-sm bg-current",colors[key])}/>{labels[key]}
            </button>)}
        </div>}
        <ul className="mx-1.5 border-t border-fg-grey-100 py-1.5">
          {visible.map(task=><li key={task.id} className={cn("rounded-md px-1.5",(highlight===task.id || person===task.member) && "bg-fg-grey-50")}
            onPointerEnter={()=>setHighlight(task.id)} onPointerLeave={()=>setHighlight(undefined)}
            onFocus={()=>setHighlight(task.id)} onBlur={()=>setHighlight(undefined)}>
            <label className="flex min-h-8 cursor-pointer items-center gap-2">
              <input type="checkbox" className="peer sr-only" checked={task.done} onChange={()=>onToggle(task.id)}/>
              <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full text-foreground peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">
                {task.done?<CheckCircleBold size={16}/>:<span className="size-3.5 rounded-full border border-fg-grey-400"/>}
              </span>
              <span className={cn("min-w-0 flex-1",labelTracking(task.title),task.done && "text-fg-grey-600")}>{task.title}</span>
              <span className="sr-only">{task.member}</span><span className={cn("motion-safe:transition-opacity", highlight!==task.id && person!==task.member && "opacity-0")}>{avatar(task.member)}</span>
            </label>
          </li>)}
        </ul>
        <footer className="mx-3 flex min-h-11 items-center justify-between gap-2 border-t border-fg-grey-100 py-1.5">
          <span role="status" className="text-xs leading-[18px] text-fg-grey-700">{filter && filter+" · "}{t("剩余 "+remaining+" 项",remaining+" left")}</span>
          {onOpen && <button type="button" className="flex h-7 cursor-pointer items-center gap-1 rounded-md bg-foreground px-2.5 text-background" onClick={onOpen}>
            {t("打开项目","Open project")}<ArrowRightLinear size={14}/>
          </button>}
        </footer>
      </animated.div>}
    </AnimatePresence>
  </section>;
}

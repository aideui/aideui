"use client";

import { Menu } from "@base-ui/react/menu";
import { LayoutGroup, motion } from "motion/react";
import { useId, useState, type ReactNode } from "react";
import { ClockCircleLinear, MenuDotsLinear, TransferHorizontalBoldDuotone, ListCheckLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import type { AgentTaskCardProps, AgentTaskMember } from "./agent-task-card";
import { AgentMark } from "./agent-mark";
import { labelTracking, pick } from "./agent-utils";

export type SwimlaneStep = {
  id: string;
  agentId: string;
  label: string;
  /** Seconds since the run began. */
  start: number;
  end: number;
  /** IDs of preceding steps handing work to this step. */
  from?: string[];
  icon?: ReactNode;
};

export type AgentSwimlaneCardProps = Omit<AgentTaskCardProps, "subtasks" | "agents" | "status"> & {
  agents: AgentTaskMember[];
  steps: SwimlaneStep[];
  /** Visible time window in seconds. */
  span?: number;
};

const colors = ["var(--fg-blue-800)", "var(--fg-violet-800)", "var(--fg-green-800)"];
const transition = { duration: .42, ease: [.22, 1, .36, 1] as const };

export function AgentSwimlaneCard({ title, icon, color = colors[0], agents, steps, runtime = 0, span = 18,
  priority = "medium", menu, open, defaultOpen, onOpenChange, motion: preference, locale = "zh", className }: AgentSwimlaneCardProps) {
  const [internal, setOpen] = useState(!!defaultOpen);
  const expanded = open ?? internal;
  const reduced = useReducedMotion(preference);
  const id = useId();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const shared = (key: string) => reduced ? {} : { layoutId: key, transition };
  const lanes = agents.map((a,i) => ({ ...a, color: a.color ?? colors[i % colors.length], y: 38 + i * 34 }));
  const plan = steps.flatMap(step => {
    const lane = lanes.find(a => a.id === step.agentId);
    return lane && step.end > step.start ? [{ ...step, lane }] : [];
  });
  const duration = Math.max(0, ...plan.map(s => s.end));
  const now = Math.min(duration, Math.max(0, runtime));
  const percent = duration ? Math.round(now / duration * 100) : 0;
  const active = plan.filter(s => s.start <= now && s.end > now).sort((a,b) => b.start - a.start)[0];
  const current = active ?? plan.filter(s => s.start <= now).sort((a,b) => b.end - a.end)[0];
  const byId = new Map(plan.map(s => [s.id, s]));
  const links = plan.flatMap(to => (to.from ?? []).flatMap(key => {
    const from = byId.get(key);
    return from ? [{ from, to }] : [];
  }));
  const width = Math.max(1, span);
  const offset = Math.max(0, Math.min(now - width * .62, duration - width + 1));
  const x = (time: number) => (time - offset) * 100 / width;
  const tick = Math.max(1, Math.round(width / 4));
  const height = 22 + lanes.length * 34;
  const level = ["low","medium","high","urgent"].indexOf(priority);
  const urgency = [t("低","Low"),t("中","Medium"),t("高","High"),t("紧急","Urgent")][level];
  const elapsed = Math.floor(runtime) + t(" 秒"," s");
  const clock = <motion.span {...shared("clock")} className="flex items-center gap-1.5 whitespace-nowrap"><ClockCircleLinear size={16} className="text-fg-blue-800" />{elapsed}</motion.span>;
  const mark = (a: typeof lanes[number]) => <motion.span {...shared("lane-"+a.id)} style={{color:a.color}} className="grid size-6 place-items-center rounded-full bg-background">{a.logo ?? <AgentMark />}</motion.span>;
  const focus = "cursor-pointer rounded-lg focus-visible:outline-2 focus-visible:outline-foreground";
  return <LayoutGroup id={id}>
    <motion.div animate={{height:expanded ? height + 128 : 80}} initial={false} transition={reduced ? {duration:0} : transition}
      className={cn("forge-surface-card relative mx-auto w-full max-w-[360px] rounded-2xl bg-background p-3 text-[13px] leading-5 text-fg-black tabular-nums shadow-sm ring-1 ring-fg-grey-200",className)}>
      <button type="button" aria-expanded={expanded} aria-label={expanded ? title+" · "+t("收起泳道","Hide lanes") :
        [title,percent+"%",current?.lane.name,current?.label,elapsed,urgency,t("展开泳道","Show lanes")].join(" · ")}
        className={cn(focus,"block w-full text-left")} onClick={() => { setOpen(!expanded); onOpenChange?.(!expanded); }}>
        <span className={cn("flex h-6 items-center gap-2",!!menu?.length && "pr-8")}>
          <span className="grid size-6 shrink-0 place-items-center rounded-md" style={{color,backgroundColor:"color-mix(in srgb,currentColor 10%, transparent)"}}>{icon ?? "⬢"}</span>
          <span className={cn("min-w-0 flex-1 truncate font-medium",labelTracking(title))}>{title}</span>
          <span className="h-1.5 w-1/5 max-w-16 overflow-hidden rounded-full bg-fg-grey-200"><span className="block h-full rounded-full bg-linear-to-r from-fg-red-500 to-fg-yellow-400" style={{width:percent+"%"}} /></span>
          <span className="w-9 text-right text-xs text-fg-grey-700">{percent}%</span>
        </span>
        {!expanded && <span className="mt-2 flex h-6 items-center gap-2">
          {current && <span style={{color:current.lane.color}}>{current.lane.logo ?? <AgentMark />}</span>}
          <span className="min-w-0 flex-1 truncate">{current?.lane.name ?? t("等待开始","Waiting")}</span>{clock}
          <span className="flex -space-x-1">{lanes.slice(0,4).map(a => <span key={a.id} className="rounded-full ring-1 ring-fg-grey-200">{mark(a)}</span>)}</span>
        </span>}
      </button>
      {!!menu?.length && <Menu.Root modal={false}>
        <Menu.Trigger aria-label={t("更多操作","More actions")} className={cn(focus,"absolute end-2 top-2.5 grid size-7 place-items-center hover:bg-fg-grey-100")}><MenuDotsLinear size={16}/></Menu.Trigger>
        <Menu.Portal><Menu.Positioner align="end" sideOffset={4} className="z-50">
          <Menu.Popup className="forge-popup min-w-40 rounded-xl border border-fg-grey-200 bg-background p-1 text-[13px] text-fg-black shadow-lg">
            {menu.map(m => <Menu.Item key={m.id} onClick={m.onSelect} className={cn("cursor-pointer rounded-lg px-2 py-1.5 data-highlighted:bg-fg-grey-100",m.danger && "text-fg-red-700")}>{m.label}</Menu.Item>)}
          </Menu.Popup>
        </Menu.Positioner></Menu.Portal>
      </Menu.Root>}
      {expanded && <motion.div initial={reduced ? false : {opacity:0,filter:"blur(3px)"}} animate={{opacity:1,filter:"blur(0px)"}} transition={transition}>
        <div className="relative mt-3 pl-8" style={{height}}>
          {lanes.map(a => <button type="button" key={a.id} aria-label={a.name} style={{top:a.y-12}} className={cn(focus,"group absolute left-0 z-10")}>
            {mark(a)}<span className="pointer-events-none absolute top-0 left-7 hidden w-max rounded-md bg-foreground px-2 py-0.5 text-xs text-background group-hover:block group-focus:block">{a.name}</span></button>)}
          <div aria-hidden className="relative h-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_5%,black_94%,transparent)]">
            {Array.from({length:Math.ceil(width/tick)+1},(_,i) => (Math.floor(offset/tick)+i)*tick).map(s =>
              <span key={s} className="absolute h-full border-l border-fg-grey-100 pl-1 text-[10px] leading-4 text-fg-grey-600" style={{left:x(s)+"%"}}>{Math.floor(s/60)}:{String(s%60).padStart(2,"0")}</span>)}
            <svg className="absolute inset-0 size-full" viewBox={"0 0 100 "+height} preserveAspectRatio="none" fill="none">
              {links.map(({from,to}) => {
                const l=x(Math.min(from.end,to.start)), r=x(to.start), a=from.lane.y, b=to.lane.y;
                return <path key={from.id+"-"+to.id} vectorEffect="non-scaling-stroke" strokeWidth={1.5}
                  stroke={now >= to.start ? colors[0] : "var(--fg-grey-300)"}
                  d={r===l ? "M"+r+" "+a+"V"+b : "M"+l+" "+a+"C"+r+" "+a+" "+l+" "+b+" "+r+" "+b} />;
              })}
            </svg>
            {plan.filter(s=>s.end>=offset && s.start<=offset+width).map(s => {
              const fill = Math.max(0,Math.min(100,(now-s.start)/(s.end-s.start)*100))+"%";
              const content = <span className="flex h-full items-center gap-1 overflow-hidden px-1.5 whitespace-nowrap">{s.icon}{s.label}</span>;
              return <div key={s.id} className="absolute h-[22px] overflow-hidden rounded-md bg-fg-grey-100 text-xs leading-[18px] text-fg-grey-600"
                style={{top:s.lane.y-11,left:x(s.start)+"%",width:(s.end-s.start)/width*100+"%"}}>
                {content}<span className="absolute inset-0" style={{clipPath:"inset(0 calc(100% - "+fill+") 0 0)",color:s.lane.color,background:"color-mix(in srgb,currentColor 14%,var(--background))"}}>{content}</span>
              </div>;
            })}
            <span className="absolute top-4 bottom-0 w-px bg-fg-blue-700" style={{left:x(now)+"%"}}><span className="absolute -left-0.5 size-[5px] rounded-full bg-fg-blue-700" /></span>
          </div>
          <ul className="sr-only">{plan.map(s => <li key={s.id}>{s.lane.name} · {s.label} · {now>=s.end?t("完成","Done"):now>=s.start?t("进行中","Active"):t("计划中","Planned")}
            {links.filter(l=>l.to===s).map(l=><span key={l.from.id}>{t("，交接自 "," from ")}{l.from.lane.name}</span>)}</li>)}</ul>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1.5 text-fg-grey-700">
          {[[t("优先级","Priority"),<span key="p" className="flex items-center gap-2"><span className="flex h-4 items-end gap-px">{[0,1,2,3].map(i=><span key={i} style={{height:5+i*3}} className={cn("w-0.5",i>level?"bg-fg-grey-300":level===3?"bg-fg-red-600":"bg-foreground")}/>)}</span>{urgency}</span>],
            [t("交接","Handoffs"),<TransferHorizontalBoldDuotone key="h" size={16}/>,links.filter(l=>l.to.start<=now).length+"/"+links.length],
            [t("用时","Runtime"),clock],[t("步骤","Steps"),<ListCheckLinear key="s" size={16}/>,plan.filter(s=>s.end<=now).length+"/"+plan.length]
          ].map(([label,graphic,value])=><div key={String(label)} className="flex items-center gap-2"><dt className={cn("w-[40%] truncate",labelTracking(label))}>{label}</dt><dd className="flex items-center gap-2 text-fg-black">{graphic}{value}</dd></div>)}
        </dl>
      </motion.div>}
    </motion.div>
  </LayoutGroup>;
}

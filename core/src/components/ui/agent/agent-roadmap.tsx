"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RoadmapTask = {
  id: string;
  label: string;
  agent?: string;
  icon?: ReactNode;
  /** Inclusive calendar dates, YYYY-MM-DD. */
  start: string;
  due: string;
  /** Expected completion, including any delay beyond the planned end. */
  forecast?: string;
  /** Percentage completed, 0–100. */
  progress: number;
  waitingFor?: string;
  /** Optional progress description and current activity displayed in the task inspector. */
  summary?: string;
  activity?: string;
  /** IDs of earlier rows. */
  dependsOn?: string[];
  milestones?: string[];
};

export type AgentRoadmapProps = {
  tasks: RoadmapTask[];
  /** Reference date in YYYY-MM-DD format. */
  today: string;
  title?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const dayMs = 86400000;
const rowHeight = 62;

const ease = [.32,.72,.24,1] as const;
const marks = ["text-fg-blue-500","text-fg-cyan-600","text-fg-violet-500","text-fg-red-500","text-fg-grey-600","text-fg-yellow-600"];

function RoadmapMark({ index, busy }: { index: number; busy: boolean }) {
  const fills = ["111111111","111101111","111101101","101010101","110101011","010010111"];
  return <span aria-hidden className={cn("grid size-4 shrink-0 grid-cols-3 place-items-center",marks[index%marks.length])}>
    {[...fills[index%fills.length]].map((bit,i) => <span key={i} className={bit === "1" ? cn("size-[3px] rounded-[0.5px] bg-current",busy && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]") : undefined} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}} />)}
  </span>;
}

function day(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value ? date.valueOf() / dayMs : NaN;
}

export function AgentRoadmap({ tasks, today, title, locale = "zh", motion: preference, className }: AgentRoadmapProps) {
  const reduced = useReducedMotion(preference);
  const panelId = useId();
  const hatch = useId();
  const [selected, setSelected] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const now = day(today);
  const indices = new Map(tasks.map((task, index) => [task.id, index]));
  const rows = tasks.map((task, index) => {
    const start = day(task.start);
    const due = day(task.due);
    const finish = day(task.forecast ?? task.due);
    const end = Math.max(due, finish);
    const milestones = [...new Set(task.milestones ?? [])].map(day);
    const parents = (task.dependsOn ?? []).map(id => indices.get(id) ?? -1);
    const invalid = !task.id || !Number.isFinite(start + end) || due < start || finish < start ||
      !Number.isFinite(task.progress) || task.progress < 0 || task.progress > 100 ||
      milestones.some(d => !Number.isFinite(d) || d < start || d > end) ||
      parents.some(i => i < 0 || i >= index) || new Set(parents).size !== parents.length;
    return { ...task, index, start, due, finish, end, milestones, parents, invalid };
  });
  const [opened, open] = useState<string>();
  const [preview, peek] = useState<string>();
  const [hovered, hover] = useState<string>();
  const panel = useRef<HTMLDivElement>(null);
  const pinned = !!opened;
  useLayoutEffect(() => {
    if (pinned) panel.current?.focus({preventScroll:true});
  },[pinned]);
  const frame = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({left:false,right:false});
  const firstTask = Math.min(...rows.map(row => row.start));
  const lastTask = Math.max(...rows.map(row => row.end));
  const daily = lastTask-firstTask < 56;
  const step = daily ? 1 : 7*Math.max(1,Math.ceil((lastTask-firstTask)/1400));
  const unit = 36/step;
  const first = daily ? firstTask-3 : firstTask-((firstTask+3)%7+7)%7-91;
  const last = daily ? lastTask+3 : lastTask+87;
  // Daily ticks represent a whole cell. On a weekly axis use the date boundary.
  const nowX = 24+(now-first+(daily ? .5 : 0))*unit;
  const valid = Number.isFinite(now) && !rows.some(row=>row.invalid) && indices.size===rows.length;
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const measure = () => {
      el.style.setProperty("--roadmap-left",Math.round(el.scrollLeft+28)+"px");
      el.parentElement?.style.setProperty("--roadmap-offset",el.scrollLeft+"px");
      const left = el.scrollLeft>1, right = el.scrollLeft+el.clientWidth<el.scrollWidth-1;
      setFade(prev=>prev.left===left && prev.right===right ? prev : {left,right});
    };
    el.scrollLeft = Math.max(0,nowX-el.clientWidth*.55);
    measure();
    el.addEventListener("scroll",measure);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(el);
    return () => { observer?.disconnect(); el.removeEventListener("scroll",measure); };
  },[nowX,last,valid]);
  if (!rows.length) return <p>{text("暂无排期", "No tasks scheduled")}</p>;
  if (!valid) {
    return <p role="alert">{text("请检查任务编号、日期、进度及依赖顺序", "Check IDs, dates, progress and dependency order")}</p>;
  }

  const position = (d: number) => 24+(d-first)*unit;
  const width = position(last+1)+24;
  const ticks = Array.from({ length: Math.ceil((last-first+1)/step) }, (_,i) => first+i*step);
  const date = (n: number) => new Date(n*dayMs);
  const dateLabel = (d: number) => (date(d).getUTCMonth()+1)+"/"+date(d).getUTCDate();
  const months = ticks.flatMap((d,i) => {
    if (i && date(d).getUTCMonth()===date(d-step).getUTCMonth() && step<28) return [];
    const monthStart = d-date(d).getUTCDate()+1;
    const label = date(d).toLocaleDateString(locale==="zh" ? "zh-CN" : "en-US",{timeZone:"UTC",month:"short",year:date(d).getUTCMonth()===0 || step>=28 ? "numeric" : undefined});
    return [{x:position(Math.max(first,monthStart)),label}];
  });
  const active = rows.find(row => row.id === (opened ?? hovered ?? preview ?? selected)) ?? rows.find(row => row.waitingFor) ?? rows[0];
  const showing = opened===active.id;
  const inspecting = showing || preview === active.id || hovered === active.id;
  const health = (row: typeof active) => row.progress === 100 ? text("已完成","Done") : row.waitingFor ? text("待确认","Needs you")
    : row.finish > row.due ? row.due < now ? text("已延期","Off track") : text("有风险","At risk") : text("正常","On track");
  const related = (list: typeof rows) => list.map(row => row.label).join(" / ") || text("无","None");
  function reveal(row: typeof active) {
    setSelected(row.id);
    const el = frame.current;
    if (!el) return;
    const x = position(row.start);
    if (x < el.scrollLeft+16 || x > el.scrollLeft+el.clientWidth-120) el.scrollLeft = x-24;
  }
  const label = title ?? text("智能体路线图","Agent roadmap");
  const tipBelow = active.index < 2;
  const tipY = 104 + active.index*rowHeight;
  const targetX = (active.due + 1 - active.start) / (active.end + 1 - active.start) * 240;
  const elapsedX = Math.max(0,Math.min(240,(now-active.start)/(active.end+1-active.start)*240));
  const progressY = 56-active.progress*.54;
  const close = () => {
    open(undefined);
    hover(undefined);
    frame.current?.querySelectorAll<HTMLButtonElement>("button")[active.index]?.focus({preventScroll:true});
    peek(undefined);
  };
  return (<section className={cn("relative mx-auto w-full min-w-0 max-w-[772px] rounded-[14px] bg-background text-xs ring-1 ring-fg-grey-200",className)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) { open(undefined); peek(undefined); hover(undefined); } }}
    onKeyDown={event => {if(inspecting && event.key==="Escape" && !event.nativeEvent.isComposing){event.stopPropagation();close();}}}>
    <h3 className="sr-only">{label}</h3>
    <div ref={frame} role="region" aria-label={text("任务排期","Task calendar")} dir="ltr" className="overflow-x-auto overflow-y-hidden rounded-[14px]" onScroll={()=>hover(undefined)}>
      <div className="relative" style={{width,height:92+rows.length*rowHeight}}>
        <div aria-hidden className="h-16 text-[11px] text-fg-grey-600">
          {ticks.map(d => <span key={d} className="absolute top-[22px] flex -translate-x-1/2 flex-col items-center gap-2 tabular-nums" style={{left:position(d)}}>
            <i className="h-1.5 w-px bg-fg-grey-300"/>{date(d).getUTCDate()}
          </span>)}
          {months.map(({x,label},i)=><span key={x} className="absolute top-4 bottom-0 border-l border-dashed border-fg-grey-200 pl-0.5 leading-[18px] font-medium uppercase" style={{left:x}}>
            {(i===months.length-1 || months[i+1].x-x>42) && <span className="bg-background">{label}</span>}
          </span>)}
          {now>=first && now<=last && <span className="pointer-events-none absolute top-[37px] bottom-0 z-10 w-px bg-fg-black/25" style={{left:nowX}}>
            <span className="absolute -translate-x-1/2 rounded-[5px] bg-foreground px-1.5 text-[11px] leading-[18px] tabular-nums font-medium whitespace-nowrap text-background">{dateLabel(now)}</span>
          </span>}
        </div>
        <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
          {rows.flatMap(row=>row.parents.map(i=>{
            const source=rows[i];
            const x=position(source.due+1), y=116+i*rowHeight;
            const target=position(row.start), bottom=116+row.index*rowHeight;
            const overlap=target < position(source.end+1)+32;
            const bend=overlap ? Math.max(position(source.start),Math.min(position(source.end+1),target-24)) : target-20;
            const corner = Math.sign(target-bend)*Math.min(8,Math.abs(target-bend));
            const route = overlap ? `M${bend} ${y+12} V${bottom-8} Q${bend} ${bottom} ${bend+corner} ${bottom} H${target}`
              : `M${x} ${y} H${bend-8} Q${bend} ${y} ${bend} ${y+8} V${bottom-8} Q${bend} ${bottom} ${bend+8} ${bottom} H${target}`;
            const linked = active.index === i || active.index === row.index;
            return <path key={i+"-"+row.index} d={route} pathLength={1} strokeDasharray="1" fill="none" stroke="currentColor"
              className={cn(!reduced && "motion-safe:animate-[forge-check-draw_700ms_cubic-bezier(.32,.72,.24,1)_700ms_both] transition-[opacity,stroke] duration-200", source.finish>source.due ? "text-fg-red-500" : "text-fg-black", inspecting ? linked ? "opacity-70" : "opacity-15" : "opacity-30")} />;
          }))}
        </svg>
        {rows.map(row=>{
          const x=position(row.start), length=position(row.end+1)-x;
          const delay=row.end-row.due;
          const planned=length-delay*unit;
          const done=length*row.progress/100;
          const remaining=Math.max(0,length-Math.max(planned,done));
          const working=row.progress>0 && row.progress<100 && !row.waitingFor;
          const statusTone=row.progress===100 ? "bg-fg-grey-100 text-fg-black" : row.waitingFor ? "bg-fg-blue-500/10 text-fg-blue-600" : delay ? row.due<now ? "bg-fg-red-500/10 text-fg-red-600" : "bg-fg-yellow-500/15 text-fg-yellow-700" : "bg-fg-green-500/10 text-fg-green-700";
          const meta=[row.label,row.agent,health(row),row.progress+"%",dateLabel(row.due),delay>0 && "+"+delay+text(" 天","d"),row.waitingFor].filter(Boolean).join(" · ");
          return <button key={row.id} type="button" aria-pressed={row===active} aria-expanded={showing && row===active} aria-haspopup="dialog" aria-controls={showing && row===active ? panelId : undefined} aria-label={meta}
            tabIndex={showing ? -1 : 0}
            className={cn("pointer-events-none absolute left-0 w-full rounded text-left focus-visible:outline-2 focus-visible:outline-fg-black motion-safe:transition-opacity motion-safe:duration-[220ms] [&>span:not(.sr-only)]:pointer-events-auto",inspecting && row!==active && "opacity-40")}
            style={{height:54,top:78+row.index*rowHeight}}
            onPointerEnter={event=>{if(event.pointerType==="mouse" && !opened)hover(row.id);}}
            onPointerLeave={()=>hover(undefined)}
            onFocus={event=>{if(event.currentTarget.matches(":focus-visible")){hover(undefined);reveal(row);peek(row.id);}}}
            onClick={event=>{
              if (event.detail && event.target === event.currentTarget) return;
              hover(undefined);
              peek(undefined);
              setSelected(row.id);
              if (opened === row.id) close();
              else {open(row.id); if(showing) panel.current?.focus({preventScroll:true});}
            }}
            onKeyDown={event=>{
              const next = {ArrowUp:row.index-1,ArrowDown:row.index+1,Home:0,End:rows.length-1}[event.key];
              if(next===undefined) return;
              event.preventDefault();
              if(!rows[next])return;
              frame.current?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus({preventScroll:true});
              if(showing) open(rows[next].id);
              else peek(rows[next].id);
              reveal(rows[next]);
            }}>
            <motion.span initial={reduced ? false : {opacity:0,y:3}} animate={{opacity:1,y:0}}
              transition={{duration:reduced ? 0 : .5,delay:reduced ? 0 : .2+.07*row.index,ease}}
              className="absolute top-[3px] z-10 flex max-w-[280px] items-center gap-1.5 bg-background pr-1 text-xs leading-5 whitespace-nowrap" style={{left:`clamp(${Math.min(x,width-160)}px,var(--roadmap-left,0px),${Math.min(width-160,x+Math.max(0,length-155))}px)`}}>
              <span className="text-fg-grey-600">{row.icon}</span><span className={cn("truncate transition-colors duration-200",labelTracking(row.label))} dir="auto">{row.label}</span>
              {(row.progress>0 || row.waitingFor || delay>0) && <span aria-hidden title={health(row)} className={cn("grid size-4 shrink-0 place-items-center rounded-full text-[11px] leading-4",statusTone)}>
                {row.waitingFor ? "Ⅱ" : row.progress===100 ? "✓" : <svg width="11" height="10" viewBox="0 0 11 10"><polyline points="0,5 3,5 4,2 6,8 7,5 11,5" stroke="currentColor" strokeWidth="1.4" fill="none"/></svg>}
              </span>}
              {row.agent && <RoadmapMark index={row.index} busy={!reduced && working} />}
              {delay>0 && <span className="sr-only">+{delay}{text(" 天","d")}</span>}
            </motion.span>
            <motion.span className="absolute top-[26px] h-6" style={{left:x,width:length}}
              initial={reduced ? false : {clipPath:"inset(0 100% 0 0)"}} animate={{clipPath:"inset(0 0% 0 0)"}}
              transition={{duration:reduced ? 0 : .8,delay:reduced ? 0 : .1+.07*row.index,ease}}>
              <span className={cn("absolute inset-y-0 left-0 rounded-l bg-fg-black/[0.03] ring-1 ring-inset ring-fg-grey-200",!delay && "rounded-r")} style={{width:planned}}/>
              {delay>0 && remaining>0 && <span className="absolute inset-y-0 right-0 rounded-r border border-l-0 border-dashed border-fg-red-500 bg-fg-red-500/5" style={{width:remaining}}/>}
              {!!row.progress && <span className="absolute inset-y-0 left-0 overflow-hidden rounded bg-background" style={{width:done}}>
                <span className="absolute inset-0 bg-fg-black/[0.04] text-fg-black/15 ring-1 ring-inset ring-fg-black/10" style={{backgroundImage:"repeating-linear-gradient(135deg,currentColor 0 1px,transparent 1px 6px)"}} />
                {working && !reduced && <motion.span className="absolute inset-0 bg-linear-to-r from-transparent via-background/70 to-transparent bg-size-[40%_100%] bg-no-repeat"
                  animate={{backgroundPositionX:["-60%","160%","160%"]}} transition={{duration:2.6,times:[0,.6,1],ease:"easeInOut",repeat:Infinity}} />}
              </span>}
            </motion.span>
            {row.progress>0 && row.progress<100 && <span aria-hidden className={cn("absolute top-[26px] h-6 w-0.5 rounded-[1px] bg-current",delay ? "text-fg-red-500" : "text-fg-black",!reduced && "motion-safe:animate-[sd-forge-answer-in_200ms_ease-out_backwards]")} style={{left:x+done-1,animationDelay:700+70*row.index+"ms"}}>
              {working && !reduced && <motion.span className="absolute inset-0 rounded-[1px]"
                initial={{opacity:0}} animate={{opacity:[.4,0,0],boxShadow:["0 0 0 0px currentColor","0 0 0 6px currentColor","0 0 0 6px currentColor"]}}
                transition={{duration:2.4,delay:1.2,times:[0,.7,1],ease:"easeOut",repeat:Infinity}} />}
            </span>}
            {row.milestones.map(d=><span key={d} className={cn("absolute top-[34px] size-2 -translate-x-1/2 rotate-45 rounded-[1.5px] border border-fg-black ring-2 ring-background",!reduced && "motion-safe:animate-[sd-forge-answer-in_400ms_ease_both]",d<=now ? "bg-fg-black" : "bg-background")} style={{left:position(d+.5),animationDelay:700+70*row.index+"ms"}}/>)}
          </button>;
        })}
      </div>
    </div>
    {fade.left && <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-6 rounded-l-xl bg-gradient-to-r from-background"/>}
    {fade.right && <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-12 rounded-r-xl bg-gradient-to-l from-background"/>}
    <div ref={panel} id={panelId} role={showing ? "dialog" : undefined} tabIndex={showing ? -1 : undefined} aria-label={showing ? active.label : undefined} aria-live="polite"
      onKeyDown={event=>{
        if (!showing) return;
        if (event.key === "Tab") {
          event.preventDefault();
          const stops = event.currentTarget.querySelectorAll<HTMLElement>("button,summary");
          const index = Array.from(stops).indexOf(document.activeElement as HTMLElement);
          stops[index < 0 ? (event.shiftKey ? stops.length-1 : 0) : (index+(event.shiftKey ? -1 : 1)+stops.length)%stops.length]?.focus();
          return;
        }
        const next = {ArrowUp:active.index-1,ArrowDown:active.index+1,Home:0,End:rows.length-1}[event.key];
        if (next === undefined) return;
        event.preventDefault();
        if (!rows[next]) return;
        panel.current?.focus({preventScroll:true});
        open(rows[next].id);
        reveal(rows[next]);
        event.currentTarget.scrollTop = 0;
      }}
      style={inspecting ? {left:`clamp(8px,calc(${position(active.start)}px - var(--roadmap-offset,0px)),100% - 280px)`,
        ...(tipBelow ? {top:tipY+32} : {bottom:`calc(100% - ${tipY-8}px)`})} : undefined}
      className={inspecting ? cn("absolute z-20 max-h-64 w-68 max-w-[calc(100%-16px)] overflow-auto rounded-xl bg-foreground p-3 text-xs leading-5 text-background shadow-lg", !reduced && "motion-safe:animate-[forge-fade-up_200ms_ease-out]",!showing && "pointer-events-none") : "sr-only"}>
      {showing && <button type="button" className="float-end ml-1 size-5 cursor-pointer rounded hover:bg-background/10 focus-visible:outline-2" aria-label={text("关闭","Close")} onClick={close}>×</button>}
      <div className="flex items-center gap-2"><RoadmapMark index={active.index} busy={false} /><strong className={cn("mr-auto truncate text-[13px] font-medium",labelTracking(active.agent ?? active.label))}>{active.agent ?? active.label}</strong>
        <span className={cn("shrink-0 rounded-full bg-background/10 px-1.5 text-[11px] leading-[18px]",labelTracking(health(active)),active.finish>active.due && "text-fg-red-300")}>{health(active)}</span>
      </div>
      <p className="mt-1 truncate text-background/75"><strong className="font-medium text-background">{active.progress}%</strong> · {active.summary ?? active.label}</p>
      <svg aria-hidden viewBox="0 0 240 60" className="my-2 w-full border-y border-background/15">
        <defs><pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" opacity=".35" />
        </pattern></defs>
        <polygon points={`0,56 ${elapsedX},${progressY} ${elapsedX},56`} fill={`url(#${hatch})`} />
        <polygon points={`0,56 ${elapsedX},${progressY} ${elapsedX},56`} fill="currentColor" opacity=".1" />
        <polyline points={`0,56 ${elapsedX},${progressY}`} stroke="currentColor" strokeWidth="1.5" fill="none" />
        <polyline points={`${elapsedX},${progressY} 240,2`} stroke="currentColor" strokeDasharray="4 3" opacity=".6" fill="none" />
        <line x1={targetX} x2={targetX} y1="2" y2="56" stroke="currentColor" opacity=".5" strokeDasharray="2 3" />
        <circle cx={elapsedX} cy={progressY} r="2.5" fill="currentColor" />
      </svg>
      {active.activity && <p className="flex justify-between gap-2"><span className="shrink-0 text-background/65">{text("当前","Now")}</span>{active.activity}</p>}
      <p className="flex justify-between"><span className="text-background/65">{text("计划","Target")}</span>{dateLabel(active.start)} – {dateLabel(active.due)}</p>
      {active.finish !== active.due && <p className="flex justify-between"><span className="text-background/65">{text("预计完成", "Forecast")} </span><span>{dateLabel(active.finish)} {active.finish>active.due && <span className="text-fg-red-300">+{active.finish-active.due}{text(" 天","d")}</span>}</span></p>}
      {active.waitingFor && <p>{text("等你确认", "Waiting for")} · {active.waitingFor}</p>}
      <details key={active.id} className={showing ? "mt-1" : "hidden"}>
        <summary className={cn("cursor-pointer text-background/75 focus-visible:outline-2",labelTracking(text("里程碑与依赖","Milestones and dependencies")))}>{text("里程碑与依赖","Milestones and dependencies")}</summary>
        {active.milestones.length > 0 && <p>{text("里程碑", "Milestones")} · {active.milestones.map(dateLabel).join("、")}</p>}
        <p>{text("前置任务", "Depends on")} · {related(active.parents.map(i => rows[i]))}</p>
        <p>{text("后续任务", "Required by")} · {related(rows.filter(row => row.parents.includes(active.index)))}</p>
      </details>
      </div>
    </section>
  );
}

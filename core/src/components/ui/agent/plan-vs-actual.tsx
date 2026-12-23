"use client";

import { Children, Fragment, isValidElement, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CheckCircleLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type TimedPlanStep = {
  id: string;
  label: string;
  /** Planned duration in milliseconds. List dependencies before their consumers. */
  duration: number;
  dependsOn?: string[];
  /** Actual offsets in milliseconds since the run started. */
  start?: number;
  end?: number;
  /** Actual cost shown when inspecting the step. */
  cost?: ReactNode;
};

export type PlanVsActualProps = {
  title?: ReactNode;
  steps: TimedPlanStep[];
  /** Milliseconds since the start of the run. */
  now: number;
  cost?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function clock(ms: number) {
  const seconds = Math.round(Math.abs(ms) / 1000);
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

// Animate the denominator once so ticks, bars, labels and SVG links share the same scale.
const rangeName = "--aide-pva-range";
let rangeRegistered = false;
function registerTimelineRange() {
  if (rangeRegistered || typeof CSS === "undefined" || !CSS.registerProperty) return;
  try {
    CSS.registerProperty({ name: rangeName, syntax: "<number>", inherits: true, initialValue: "1" });
  } catch (error) {
    // Another copy of the component may already have registered this property.
    if (!(error instanceof DOMException && error.name === "InvalidModificationError")) throw error;
  }
  rangeRegistered = true;
}

function LiveValue({ children, live }: { children: ReactNode; live: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  // Keep custom content and the optional budget denominator outside the shimmer.
  const value = isValidElement<{ children?: ReactNode }>(children) && children.type === Fragment
    ? children.props.children : children;
  const first = Array.isArray(value) ? value[0] : value;
  const shine = live && (typeof first === "string" || typeof first === "number");
  useEffect(() => {
    if (!shine || !ref.current?.animate) return;
    const animation = ref.current.animate(
      [{ backgroundPosition: "100% 0" }, { backgroundPosition: "0% 0" }],
      { duration: 900, iterations: Infinity, easing: "linear" },
    );
    return () => animation.cancel();
  }, [shine]);
  if (typeof first !== "string" && typeof first !== "number") return children;
  return <>
    <span ref={ref} className={cn("font-medium", shine && "motion-safe:bg-[linear-gradient(105deg,var(--foreground)_40%,var(--fg-grey-600)_50%,var(--foreground)_60%)] motion-safe:bg-size-[200%_100%] motion-safe:bg-clip-text motion-safe:text-transparent forced-colors:text-current")}>{first}</span>
    {Array.isArray(value) && Children.toArray(value.slice(1))}
  </>;
}

type Effect = "tick" | "running" | "spin" | "done" | "delta" | "bar";

function Cue({ effect, reduced, className, children }: {
  effect: Effect;
  reduced: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const element = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = element.current;
    if (reduced || !node?.animate) return;
    const pop = [{opacity:0,transform:"scale(.85)"},{opacity:1,transform:"none"}];
    const ease = "cubic-bezier(.32,.72,.24,1)";
    const animation = effect==="running"
      ? node.animate([{opacity:.45},{opacity:1}],{duration:1100,iterations:Infinity,direction:"alternate",easing:"ease-in-out"})
      : effect==="spin"
        ? node.animate([{transform:"none"},{transform:"rotate(360deg)"}],{duration:900,iterations:Infinity})
        : effect==="done" || effect==="delta"
          ? node.animate(pop,{duration:effect==="done"?240:220,easing:ease})
          : node.animate([{opacity:0},{opacity:1}],{duration:effect==="tick"?420:320,easing:"ease"});
    const sweep = effect==="running" && node.animate([{backgroundPosition:"-60px 0"},{backgroundPosition:"calc(100% + 60px) 0"}],{duration:1500,iterations:Infinity});
    return () => {animation.cancel();if(sweep)sweep.cancel();};
  },[effect,reduced]);
  return <span ref={element} className={className}>{children}</span>;
}

export function PlanVsActual({ title, steps, now, cost, locale = "zh", motion = "auto", className }: PlanVsActualProps) {
  const [selected, setSelected] = useState<string>();
  const reduced = useReducedMotion(motion);
  useEffect(() => {
    if (!reduced) registerTimelineRange();
  }, [reduced]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const ends = new Map<string, { planned: number; expected: number }>();
  const rows = steps.map(step => {
    const parents = (step.dependsOn ?? []).map(id => ends.get(id));
    const plannedStart = Math.max(0, ...parents.map(p => p?.planned ?? 0));
    const planned = plannedStart + step.duration;
    const actual = step.start === undefined ? 0 : Math.max(0, (step.end ?? now) - step.start);
    const expected = step.start === undefined
      ? Math.max(now, ...parents.map(p => p?.expected ?? 0)) + step.duration
      : step.end ?? Math.max(now, step.start + step.duration);
    ends.set(step.id, { planned, expected });
    return { ...step, plannedStart, expectedStart:step.start ?? expected-step.duration, actual, invalid: parents.includes(undefined) };
  });
  const planned = Math.max(0, ...Array.from(ends.values(), item => item.planned));
  const expected = Math.max(0, ...Array.from(ends.values(), item => item.expected));
  const horizon = Math.max(1000,planned,expected,now);
  const tick = [1000,2000,5000,10000,15000,30000,60000,120000,300000,600000,1800000,3600000]
    .find(n=>n>=horizon/8) ?? Math.ceil(horizon/28800000)*3600000;
  const span = Math.max(horizon*1.16,tick*8);
  const ticks = Array.from({length:Math.floor(span/tick)},(_,i)=>(i+1)*tick).filter(ms=>ms<span*.97);
  const finished = rows.length>0 && rows.every(row=>row.end!==undefined);
  const live = !reduced && !finished && rows.some(row => row.start !== undefined && row.end === undefined);
  const pct = (duration: number) => "calc(" + duration + " * 100% / var(" + rangeName + "))";
  const rangeStyle: CSSProperties & { [rangeName]: number } = {
    [rangeName]: span,
    transition: reduced ? "none" : rangeName + " 700ms cubic-bezier(.32,.72,.24,1)",
  };
  const delta = expected - planned;
  const active = rows.find(step => step.id === selected);
  const dependencies = rows.filter(step => active?.dependsOn?.includes(step.id));
  const consumers = rows.filter(step => active && step.dependsOn?.includes(active.id));
  const labels = (list: TimedPlanStep[]) => list.map(step => step.label).join(" / ") || text("无", "None");
  const grid = "grid grid-cols-[116px_minmax(0,1fr)] items-center gap-3.5 px-4 @[42rem]:grid-cols-[188px_minmax(0,1fr)]";
  const timing = delta ? (delta>0?text("延后 ","Late "):text("提前 ","Ahead "))+clock(delta) : text("按计划","On time");
  if(rows.some(row=>row.invalid) || ends.size!==steps.length) return <p role="alert">{text("请检查步骤编号及依赖顺序","Check step IDs and dependency order")}</p>;
  if(!Number.isFinite(now) || now<0 || rows.some(row=>!Number.isFinite(row.duration) || row.duration<0 ||
    (row.start!==undefined && (!Number.isFinite(row.start) || row.start<0 || row.start>now)) ||
    (row.end!==undefined && (!Number.isFinite(row.end) || row.start===undefined || row.end<row.start || row.end>now)))) {
    return <p role="alert">{text("请检查步骤时间","Check step timing")}</p>;
  }
  const clear = ()=>setSelected(undefined);
  return <section className={cn("forge-surface-card @container w-full max-w-[756px] min-w-0 rounded-[14px] bg-background text-[13px] leading-5 text-fg-black tabular-nums ring-1 ring-inset ring-fg-grey-200",className)}
    onKeyDown={e=>{if(e.key==="Escape")clear();}}>
    <header className="flex min-h-[46.5px] flex-wrap items-center gap-x-2 gap-y-1 border-b border-fg-grey-100 px-4 py-2 text-xs leading-[18px]">
      <h3 className="flex items-center gap-2 text-[13px] font-medium"><svg aria-hidden width="16" height="16" fill="currentColor"><rect x="2" y="3" width="7" height="3" rx="1.5"/><rect x="6" y="7" width="8" height="3" rx="1.5" opacity=".55"/><rect x="10" y="11" width="4" height="3" rx="1.5" opacity=".3"/></svg>{text("计划与实际","Plan vs actual")}</h3>
      <span className={cn("mr-auto text-[13px] text-fg-grey-700",labelTracking(title))}>{title}</span>
      <span><span className="text-fg-grey-600">{text("用时 ","Time ")}</span><LiveValue live={live}>{clock(now)}</LiveValue><span className="text-fg-grey-600"> / {clock(planned)}</span></span>
      {cost!=null && <span><span className="text-fg-grey-600">{text("费用 ","Cost ")}</span><LiveValue live={live}>{cost}</LiveValue></span>}
      <span className={cn("ml-1 min-w-[92px] rounded-md bg-fg-grey-100 px-2 text-center font-medium leading-[22px]",delta>0?"text-fg-yellow-700":delta<0 && "text-fg-green-700")}>{timing}</span>
    </header>
    <div className="overflow-x-auto">
      <div className="relative min-w-[42rem]" style={rangeStyle} onMouseLeave={clear}
        onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))clear();}}>
        <div aria-hidden className="pointer-events-none absolute top-0 right-4 bottom-10 left-[146px] @[42rem]:left-[218px]">
          {ticks.map(ms=><span key={ms} className="absolute inset-y-0" style={{left:pct(ms)}}><Cue effect="tick" reduced={reduced} className="block h-full border-l border-fg-grey-100"/></span>)}
          {!finished && <span className="absolute top-[30px] bottom-0 border-l border-foreground/50" style={{left:pct(now)}}>
            <i className="absolute -top-0.5 -left-[3px] size-[5px] rounded-full bg-foreground"/>
          </span>}
          <span className="absolute top-[30px] bottom-0 border-l border-dashed border-fg-grey-400" style={{left:pct(planned)}}/>
          {delta!==0 && <span className={cn("absolute top-[30px] bottom-0 border-l",delta>0?"border-fg-yellow-500":"border-foreground")} style={{left:pct(expected)}}/>}
        </div>
        <div className={cn(grid,"h-[30px] border-b border-fg-grey-100 text-xs leading-[18px] text-fg-grey-600")}>
          <span className="sticky left-0 z-10 -ml-4 bg-background pl-4 @[42rem]:static">{text("步骤","Step")}</span>
          <div className="relative h-[18px]">{ticks.map(ms=><span key={ms} className="absolute -translate-x-1/2" style={{left:pct(ms)}}>{clock(ms)}</span>)}</div>
        </div>
        {rows.map(step=>{
          const late=step.actual>step.duration;
          const related=dependencies.includes(step) || consumers.includes(step);
          const ended=step.end!==undefined;
          const difference=Math.round((step.actual-step.duration)/1000);
          const start=step.start ?? step.plannedStart;
          const edge=start+(step.start===undefined?step.duration:step.actual);
          const flip=edge/span>.81 && (late || (ended && Math.abs(difference)>1)) && start/span>.2;
          return <button key={step.id} type="button" aria-pressed={active===step}
            className={cn(grid,"relative h-8 w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:-outline-offset-2",
              !reduced && "transition-colors duration-150",active===step?"bg-fg-grey-100/70":related && "bg-fg-grey-50/70")}
            onClick={()=>setSelected(step.id)} onFocus={()=>setSelected(step.id)} onMouseEnter={()=>setSelected(step.id)}>
            <span className="sticky left-0 z-10 -ml-4 flex min-w-0 items-center gap-2 bg-background pl-4 text-[13px] @[42rem]:static @[42rem]:bg-transparent">
              <span className="grid size-4 shrink-0 place-items-center text-fg-grey-600">
                {ended?<Cue effect="done" reduced={reduced} className="text-fg-green-600"><CheckCircleLinear size={14}/></Cue>
                  :step.start!==undefined?<Cue effect="spin" reduced={reduced} className="size-3 rounded-full border-2 border-fg-grey-200 border-t-foreground"/>
                  :<span className="size-2.5 rounded-full border border-dashed border-fg-grey-400"/>}
              </span>
              <span className={cn("truncate",labelTracking(step.label),step.start===undefined && "text-fg-grey-700")} title={step.label}>{step.label}</span>
            </span>
            <span className="relative block h-8">
              {step.start===undefined && step.expectedStart!==step.plannedStart && <span aria-hidden className="absolute top-[9px] h-3.5 rounded bg-fg-grey-100/60"
                style={{left:pct(step.expectedStart),width:pct(step.duration)}}/>}
              <span aria-hidden className="absolute top-[9px] h-3.5 rounded border border-dashed border-fg-grey-400"
                style={{left:pct(step.plannedStart),width:pct(step.duration)}}/>
              {step.start!==undefined && <span aria-hidden className="absolute top-[9px] flex h-3.5 min-w-0.5 overflow-hidden rounded"
                style={{left:pct(start),width:pct(step.actual)}}>
                <Cue effect={ended?"bar":"running"} reduced={reduced} className={cn("absolute inset-0 rounded ring-1 ring-inset",ended?"bg-fg-violet-400/20 ring-fg-violet-400/30":"bg-fg-grey-200 bg-no-repeat ring-fg-grey-300 bg-[linear-gradient(to_right,transparent,var(--background),transparent)] bg-size-[60px_100%]")}/>
                {late && <span className="relative ml-auto h-full bg-fg-yellow-500/50" style={{width:100*(step.actual-step.duration)/step.actual+"%"}}/>}
              </span>}
              <span className="absolute top-[7px] flex items-center gap-1.5 whitespace-nowrap bg-background/95 text-xs leading-[18px] text-fg-grey-700" style={flip?{right:"calc(100% - " + pct(start) + ")",paddingRight:6}:{left:pct(edge),paddingLeft:6}}>
                {clock(step.start===undefined?step.duration:step.actual)}
                {(ended || late) && Math.abs(difference)>1 && <Cue effect="delta" reduced={reduced} className={late?"text-fg-yellow-700":"text-fg-green-700"}>
                  {difference>0?"+":""}{difference}{text("秒","s")}
                </Cue>}
              </span>
            </span>
            <span className="sr-only">{text("计划","Planned")} {clock(step.duration)} {late && text("已超时","Overrun")}</span>
          </button>;
        })}
        {active && <div aria-hidden className="pointer-events-none absolute top-[30px] right-4 left-[146px] @[42rem]:left-[218px]" style={{height:rows.length*32, transformOrigin:"left", transform:"scaleX(calc(" + span + " / var(" + rangeName + ")))"}}>
          <svg className="size-full overflow-visible text-fg-grey-600" viewBox={`0 0 522 ${rows.length*32}`} preserveAspectRatio="none">
            {[...dependencies,...consumers].map(row=>{
              const [from,to]=dependencies.includes(row)?[row,active]:[active,row];
              const x1=(from.expectedStart+(from.start===undefined?from.duration:from.actual))*522/span;
              const x2=to.expectedStart*522/span;
              const y1=rows.indexOf(from)*32+23, y2=rows.indexOf(to)*32+9;
              const mid=(y1+y2)/2;
              return <g key={row.id}>
                <path d={`M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`} fill="none" stroke="currentColor" strokeDasharray="3 2"/>
                <circle cx={x2} cy={y2} r="2" fill="currentColor"/>
              </g>;
            })}
          </svg>
        </div>}
        <div className="h-1"/>
        <footer className="relative flex h-10 items-center gap-3 border-t border-fg-grey-100 px-4 text-xs leading-[18px] text-fg-grey-700">
          <span className="flex items-center gap-1"><i className="h-2 w-3 rounded-sm border border-dashed border-fg-grey-400"/>{text("计划","Plan")}</span>
          <span className="flex items-center gap-1"><i className="h-2 w-3 rounded-sm bg-fg-violet-400/30"/>{text("实际","Actual")}</span>
          <span className="flex items-center gap-1"><i className="h-2 w-3 rounded-sm bg-fg-yellow-500/50"/>{text("超时","Over plan")}</span>
          <span className="ml-auto rounded bg-fg-grey-100 px-1.5">{text("计划","Plan")} {clock(planned)}</span>
          <span className={cn(!delta && !finished && "sr-only",delta>0?"text-fg-yellow-700":"text-fg-black")}>{finished?text("已完成","Done"):text("预计完成","ETA")} {clock(expected)}</span>
        </footer>
      </div>
    </div>
    {active && <p role="status" className="border-t border-fg-grey-100 px-4 py-2 text-fg-grey-700 [overflow-wrap:anywhere]">
      {active.label} · {text("依赖","Depends on")} {labels(dependencies)} · {text("后续","Unblocks")} {labels(consumers)}
      {active.cost!=null && <> · {active.cost}</>}
    </p>}
  </section>;
}

"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { RefreshLinear } from "../../../icons";
import { AgentMark } from "./agent-mark";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CriticalSpan = { id: string; agent: string; label: string; duration: number; after?: string[]; wait?: number; kind?: "tool" | "model" | "agent"; failed?: boolean; detail?: string; icon?: ReactNode };
export type CriticalPathProps = {
  title: ReactNode;
  spans: CriticalSpan[];
  step?: number;
  /** Group by agent, run each lane serially and use timeline keyboard navigation. */
  lanes?: boolean;
  hint?: ReactNode;
  agentIcons?: Record<string, ReactNode>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

type Scheduled = { span: CriticalSpan; start: number; end: number; critical: boolean };

// Resolve dependencies independently of input order. Walk every tied longest branch.
function schedule(spans: CriticalSpan[], durations: Map<string, number>) {
  const byId = new Map(spans.map(s => [s.id, s]));
  if (byId.size !== spans.length) return null;
  const times = new Map<string, Scheduled>();
  const visiting = new Set<string>();
  function visit(id: string): number {
    const prior = times.get(id);
    if (prior) return prior.end;
    const span = byId.get(id);
    if (!span || visiting.has(id)) return NaN;
    visiting.add(id);
    const start = Math.max(0, ...(span.after ?? []).map(visit)) + Math.max(0,span.wait ?? 0);
    visiting.delete(id);
    const end = start + (durations.get(id) ?? span.duration);
    times.set(id, { span, start, end, critical: false });
    return end;
  }
  const total = Math.max(0, ...spans.map(s => visit(s.id)));
  if (!Number.isFinite(total) || spans.some(s => s.duration <= 0)) return null;
  function mark(row: Scheduled) {
    if (row.critical) return;
    row.critical = true;
    for (const id of row.span.after ?? []) {
      const prev = times.get(id)!;
      if (prev.end === row.start - Math.max(0,row.span.wait ?? 0)) mark(prev);
    }
  }
  const rows = spans.map(s => times.get(s.id)!);
  rows.filter(r => r.end === total).forEach(mark);
  // visit inserts dependencies first. Work back from the finish to bound each span's slack.
  const latestEnd = new Map<string, number>();
  for (const row of Array.from(times.values()).reverse()) {
    const latestStart = (latestEnd.get(row.span.id) ?? total) - (row.end - row.start);
    for (const id of row.span.after ?? []) {
      latestEnd.set(id, Math.min(latestEnd.get(id) ?? total, latestStart - Math.max(0, row.span.wait ?? 0)));
    }
  }
  return { total, rows, times, latestEnd };
}

export function CriticalPath({ title, spans, lanes = false, agentIcons, hint, step = 1000, motion = "auto", locale = "zh", className }: CriticalPathProps) {
  const [changes, setChanges] = useState(new Map<string, number>());
  const moved = useRef(false);
  const drag = useRef<{ id: string; pointer: number; x: number; scale: number; duration: number; before: Map<string, number> } | null>(null);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [moves, move] = useState(new Map<string, string>());
  const [cursor, focus] = useState<string>();
  const [opened, open] = useState<string>();
  const chart = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  useLayoutEffect(() => {
    const root = chart.current;
    if (reduced || !root?.animate) return;
    const bars = Array.from(root.querySelectorAll<HTMLElement>("[data-span]"));
    bars.sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left)
      || Number(b.hasAttribute("data-critical")) - Number(a.hasAttribute("data-critical")));
    const intro = bars.map((bar, index) => bar.animate(
      [{ clipPath: "inset(0 100% 0 0 round 4px)" }, { clipPath: "inset(0 round 4px)" }],
      { duration: 560, delay: 80 + Math.min(index, 17) * 32, easing: "cubic-bezier(.32,.72,.24,1)", fill: "backwards" },
    ));
    const lines = root.querySelector("[data-dependencies]");
    if (lines) intro.push(lines.animate([{ opacity: 0 }, { opacity: 1 }],
      { delay: 520, duration: 400, easing: "ease", fill: "backwards" }));
    const stop = () => intro.forEach(animation => animation.cancel());
    root.addEventListener("focusin", stop);
    root.addEventListener("pointerdown", stop);
    return () => {
      root.removeEventListener("focusin", stop);
      root.removeEventListener("pointerdown", stop);
      stop();
    };
  }, [reduced]);
  const agents = lanes ? [...new Set(spans.map(s => s.agent))] : spans.map(s => s.agent);
  function sequence(assignments: Map<string,string>) {
    const last = new Map<string,string>();
    return spans.map(s => {
      const agent = assignments.get(s.id) ?? s.agent;
      const previous = lanes && last.get(agent);
      last.set(agent, s.id);
      return { ...s, agent, after: [...new Set([...(s.after ?? []), ...(previous ? [previous] : [])])] };
    });
  }
  const baseline = schedule(sequence(new Map()), new Map());
  const plan = schedule(sequence(moves), changes);
  if (!baseline || !plan) return <AgentCard title={title} className={className}><p role="alert">{text("检查时长、重复标识、缺失依赖或循环依赖。", "Check durations, duplicate IDs, missing dependencies or cycles.")}</p></AgentCard>;
  const tick = Number.isFinite(step) && step > 0 ? step : 1000;
  const scale = Math.max(tick, baseline.total * 1.18, plan.total * 1.05);
  const delta = plan.total - baseline.total;
  const fmt = (n: number) => {
    if (n >= 10000 && n % 1000) {
      const minutes = Math.floor(n/60000);
      return (minutes ? minutes + text(" 分 ","m ") : "") + Number((n%60000/1000).toFixed(2)) + text(" 秒","s");
    }
    return formatDuration(n,locale);
  };
  const summary = (n: number) => lanes && n >= 60000 && !changes.size && !moves.size ? fmt(Math.round(n/1000)*1000) : fmt(n);
  const adjust = (span: CriticalSpan, duration: number) => {
    const next = Math.max(Math.min(span.duration, tick), Math.min(span.duration * 2, duration));
    setChanges(prev => {
      const copy = new Map(prev);
      if (next === span.duration) copy.delete(span.id);
      else copy.set(span.id, next);
      return copy;
    });
  };
  const cancel = () => {
    if (drag.current) setChanges(drag.current.before);
    drag.current = null;
  };
  const activeId = plan.times.has(cursor ?? "") ? cursor : spans[0]?.id;
  const lane = (row: Scheduled) => lanes ? agents.indexOf(row.span.agent) : plan.rows.indexOf(row);
  const critical = plan.rows.filter(r => r.critical);
  const length = critical.reduce((n,r) => n+r.end-r.start,0);
  const reset = () => {
    drag.current = null; moved.current = false;
    setChanges(new Map()); move(new Map()); open(undefined);
    chart.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  };
  const at = (ms: number) => ms / scale * 100;
  const unit = [100,250,500,1000,2000,5000,10000,15000,30000,60000,120000,300000,600000].find(n => n >= scale/6) ?? scale/5;
  const grid = Array.from({length: Math.ceil(scale/unit)},(_,i) => i*unit).filter(n => n <= scale*.94);
  const jump = (row?: Scheduled) => {
    if (!row) return;
    focus(row.span.id);
    chart.current?.querySelectorAll<HTMLElement>('[role=slider]')[plan.rows.indexOf(row)]?.focus();
  };
  const changed = !!(changes.size || moves.size);
  const durationText = (value: string) => <span className="whitespace-nowrap tabular-nums">{value}</span>;
  const detail = plan.times.get(opened ?? "");
  return <section className={cn("@container w-full max-w-[756px] rounded-[14px] bg-background text-xs text-fg-black shadow-sm ring-1 ring-fg-grey-200",className)}>
    <div className="flex min-h-[60.5px] items-center justify-between gap-2 border-b-[0.5px] border-fg-grey-200 pr-3 pl-4 py-2">
      <div className="min-w-0">
        <h3 className={cn("truncate text-[13px] leading-5 font-medium", labelTracking(title))}>{title}</h3>
        <output aria-atomic="true" className="mt-0.5 block text-xs leading-[18px] text-fg-grey-700 tabular-nums">
          <span className="whitespace-nowrap"><span className={cn("text-fg-grey-800", locale === "zh" && "tracking-[0.04em]")}>{text("关键路径","Critical path")}</span> · {critical.length}{lanes && text(" 项"," spans")}</span>{" "}
          <span className="@[340px]:whitespace-nowrap">{lanes && <><span className="whitespace-nowrap">· {summary(length)} /</span>{" "}</>}<span className="whitespace-nowrap">{!lanes && "· "}{summary(plan.total)}</span></span>
          {delta !== 0 && <>{" "}<span className="whitespace-nowrap">· {delta < 0 ? text("提前 ", "Faster by ") : text("延后 ", "Slower by ")}{fmt(Math.abs(delta))}</span></>}
        </output>
      </div>
      <button type="button" className={cn("flex h-7 shrink-0 cursor-pointer items-center gap-2 rounded-md px-2.5 text-[13px] leading-5 ring-1 ring-fg-grey-200 enabled:hover:bg-fg-grey-100 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50 pointer-coarse:h-9",
        locale === "zh" && "tracking-[0.04em]", !reduced && "motion-safe:transition-colors motion-safe:duration-[140ms]")}
        disabled={!changed} onClick={reset}><RefreshLinear size={13} aria-hidden />{text("重置","Reset")}</button>
    </div>
    <div className="overflow-x-auto overscroll-contain">
      <div className="relative min-w-[32rem] @[560px]:min-w-0">
        <div className={cn("flex h-7 items-center border-b border-fg-grey-100 pl-4 text-fg-grey-700", locale === "zh" ? "text-xs leading-[18px] tracking-[0.04em]" : "text-[10px]")}>{text("助手","Agent")}</div>
        {agents.map((name,i) => <div key={i} className="flex h-9 items-center gap-1 border-b border-fg-grey-100 px-2 @[560px]:gap-2 @[560px]:px-4">
          <span className="grid size-4 place-items-center"><AgentMark className={["text-fg-black","text-fg-violet-600","text-fg-green-700","text-fg-grey-700","text-fg-yellow-700"][i%5]} /></span>
          <span className={cn("w-14 truncate text-xs leading-5 @[560px]:w-24 @[560px]:text-[13px]", labelTracking(name))} title={name}>{name}</span>
          <span className="hidden text-fg-grey-700 @[560px]:inline-flex">{agentIcons?.[name]}</span>
        </div>)}
        <div ref={chart} className="[&:has([role=slider]:active)_[data-span]]:duration-0 absolute top-0 right-[18px] bottom-0 left-24 @[560px]:left-[180px]">
          {grid.map(n => <span key={n} className="absolute top-7 bottom-0 border-l border-fg-grey-100 text-xs whitespace-nowrap text-fg-grey-700" style={{ left: at(n)+"%" }}>
            <span className="absolute -top-[22px] left-1">{n>=60000 ? Math.floor(n/60000)+"m " : ""}{n===0 || n%60000 ? (n%60000)/1000+"s" : ""}</span>
          </span>)}
          <svg data-dependencies="" aria-hidden className="pointer-events-none absolute top-7 w-full" height={agents.length*36} viewBox={`0 0 100 ${Math.max(1, agents.length*36)}`} preserveAspectRatio="none">
            {plan.rows.map(r => r.span.after?.map(id => {
              const prev = plan.times.get(id)!;
              const x = at(prev.end), y = lane(prev)*36+18, dest = lane(r)*36+18;
              const main = r.critical && prev.critical && prev.end === r.start - (r.span.wait ?? 0);
              if (lane(prev) === lane(r)) return null;
              const direction = Math.sign(dest-y);
              const to = at(r.start);
              const vertical = to-x <= 3;
              const bend = vertical ? to+Math.min(2.2,at(r.end-r.start)/2) : x+1.6;
              const tip = vertical ? dest-direction*12 : dest;
              const color = main ? "text-fg-grey-700" : "text-fg-grey-500";
              return <g key={r.span.id+"-"+id} className={color}>
                <path d={`M${x} ${y} H${bend} V${tip} H${vertical ? bend : to}`} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeDasharray={main ? undefined : "3 3"} />
                <path fill="currentColor" d={vertical ? `M${bend} ${tip} l-.7 ${-direction*6} h1.4 Z` : `M${to} ${tip} l-1.2 -4 v8 Z`} />
              </g>;
            }))}
          </svg>
          {delta !== 0 && <span aria-hidden className="absolute top-6 bottom-0 border-l border-dashed border-fg-grey-400" style={{left:at(baseline.total)+"%"}} />}
          <span aria-hidden className="absolute top-6 bottom-0 border-l border-fg-grey-600" style={{left: at(plan.total)+"%"}}><i className="absolute -top-0.5 -left-0.5 size-1 rounded-full bg-fg-grey-700" /></span>
          {plan.rows.map(r => {
            const {span,start,end} = r;
            const duration = end-start;
            const slack = Math.max(0, (plan.latestEnd.get(span.id) ?? plan.total) - end);
            const description = [span.label,span.agent,fmt(duration),duration !== span.duration && text("原为 ","Was ")+fmt(span.duration),r.critical ? text("关键","Critical") : text("可延后 ","Slack ") + fmt(slack)].filter(Boolean).join(" · ");
            const adjacent = plan.rows.filter(other => lane(other) === lane(r));
            return <div key={span.id} title={description} data-span={span.id} data-critical={r.critical || undefined}
              className={cn("absolute flex h-[22px] items-center rounded-[4px] ring-1 ring-inset",
                !reduced && "motion-safe:transition-[left,top,width] motion-safe:duration-[560ms]",
                span.failed ? "bg-fg-red-100 text-fg-red-700 ring-fg-red-400" : span.kind === "tool" ? "bg-fg-grey-100 text-fg-grey-800 ring-fg-grey-300" : span.kind === "agent" ? "bg-fg-grey-100 text-fg-grey-800 ring-fg-grey-300" : "bg-fg-black/[.07] text-fg-black ring-fg-black/[.18]",
                !r.critical && !span.failed && "opacity-70 hover:opacity-100 focus-within:opacity-100",opened === span.id && "z-10 ring-2")}
              style={{left:at(start)+"%",width:at(duration)+"%",top:35+lane(r)*36}}>
              <span aria-hidden className={cn("flex w-full items-center gap-1 overflow-hidden", at(duration) >= 8 ? "px-1.5" : "justify-center")}>
                {span.icon && at(duration) >= 3 && <span className="shrink-0">{span.icon}</span>}
                {at(duration) >= 8 && <span className={cn("truncate", labelTracking(span.label))}>{span.label}</span>}
              </span>
              <span role="slider" tabIndex={!lanes || activeId === span.id ? 0 : -1} aria-label={span.label} aria-valuetext={description} aria-valuenow={duration}
                aria-valuemin={Math.min(span.duration,tick)} aria-valuemax={span.duration*2}
                className="absolute inset-0 flex cursor-pointer touch-none items-center justify-end rounded select-none focus-visible:outline-2 focus-visible:outline-accent"
                onFocus={() => focus(span.id)}
                onClick={() => { if (!moved.current) open(opened === span.id ? undefined : span.id); moved.current = false; }}
                onKeyDown={e => {
                  if (e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
                  if (e.key === "Escape") { cancel(); open(undefined); return; }
                  if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(opened === span.id ? undefined : span.id); return; }
                  if (e.key.toLowerCase() === "r") { reset(); return; }
                  if (lanes && !e.shiftKey) {
                    const next = {ArrowLeft: adjacent.indexOf(r)-1, ArrowRight: adjacent.indexOf(r)+1, Home:0, End:adjacent.length-1}[e.key];
                    if (next !== undefined) { e.preventDefault(); jump(adjacent[next]); return; }
                    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                      e.preventDefault();
                      const direction = e.key === "ArrowDown" ? 1 : -1;
                      let to = lane(r)+direction;
                      while (!e.altKey && to >= 0 && to < agents.length && !plan.rows.some(other => lane(other) === to)) to += direction;
                      if (e.altKey && agents[to]) {
                        const assignment = new Map(moves);
                        if (agents[to] === spans.find(s => s.id === span.id)?.agent) assignment.delete(span.id);
                        else assignment.set(span.id,agents[to]);
                        if (schedule(sequence(assignment),changes)) move(assignment);
                      } else jump(plan.rows.filter(other => lane(other) === to).sort((a,b) => Math.abs(a.start-start)-Math.abs(b.start-start))[0]);
                      return;
                    }
                  }
                  const next = {ArrowLeft:duration-tick,ArrowDown:duration-tick,ArrowRight:duration+tick,ArrowUp:duration+tick,Home:0,End:span.duration*2}[e.key];
                  if (typeof next === "number") { e.preventDefault(); adjust(span,next); }
                }}
                onPointerDown={e => {
                  moved.current=false;
                  if (!e.isPrimary || e.button !== 0) return;
                  const width = e.currentTarget.parentElement!.parentElement!.getBoundingClientRect().width;
                  if (!width) return;
                  if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
                  e.currentTarget.focus({preventScroll:true});
                  drag.current={ id:span.id,pointer:e.pointerId,x:e.clientX,scale:scale/width,duration,before:changes };
                }}
                onPointerMove={e => {
                  const d=drag.current;
                  if (d?.id === span.id && d.pointer === e.pointerId && (moved.current || Math.abs(e.clientX-d.x)>2)) {
                    moved.current=true;
                    adjust(span,d.duration+Math.round((e.clientX-d.x)*d.scale/tick)*tick);
                  }
                }}
                onPointerUp={e => { if (drag.current?.pointer === e.pointerId) drag.current=null; }} onPointerCancel={cancel} onLostPointerCapture={cancel}>
                <i className="absolute -right-1.5 grid h-[30px] w-3 cursor-ew-resize place-items-center"><i className="size-1.5 rounded-full border border-fg-grey-600 bg-background" /></i>
              </span>
            </div>;
          })}
        </div>
      </div>
    </div>
    <div className="flex min-h-9 items-center px-4 py-1.5 leading-[18px] text-fg-grey-700 @[560px]:pl-[180px]">
      {detail ? <span className="[overflow-wrap:anywhere]">{detail.span.label} · {detail.span.agent} · {durationText(fmt(detail.start))} – {durationText(fmt(detail.end))} {detail.span.detail}</span>
        : changed ? (delta === 0 ? text("结束时间不变","Same end time") : <span>{text("原耗时 ","Original duration ")}{durationText(fmt(baseline.total))}</span>) : hint ?? text("拖动条形末端预览耗时变化", "Drag a span end to preview the duration")}
    </div>
  </section>;
}

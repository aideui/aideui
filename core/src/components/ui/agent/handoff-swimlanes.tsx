"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ClockCircleLinear } from "../../../icons";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type HandoffStep = {
  id: string;
  lane: string;
  /** Zero-based column. Dependencies must occupy earlier columns. */
  column: number;
  label: string;
  description?: string;
  durationSeconds?: number;
  after?: string[];
  approval?: boolean;
  state: "pending" | "running" | "done" | "rejected";
};
export type HandoffSwimlanesProps = {
  title: string;
  lanes: { id: string; name: string; role: string; kind?: "person" | "agent" | "tool"; icon?: ReactNode }[];
  steps: HandoffStep[];
  onDecision?: (id: string, approve: boolean) => void;
  endLabel?: string;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

type Point = { x:number; y:number };
type Selection = { kind:"lane" | "step" | "start" | "end"; id:string; anchor:HTMLButtonElement };
const patterns = ["111111111","111111111","101101010","111000111","101010101"];
const ink = ["text-foreground","text-foreground","text-fg-violet-500","text-fg-cyan-600","text-fg-green-600"];
const tint = ["from-foreground/5", "from-foreground/5", "from-fg-violet-500/10", "from-fg-cyan-500/10", "from-fg-green-500/10"];
const scale = 768 / 778;

function TransferLight({ path }: { path: string }) {
  const ref = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const lines = ref.current?.querySelectorAll("path");
    const length = lines?.[0]?.getTotalLength?.();
    if (!lines || !length || !lines[0].animate) return;
    const animations = Array.from(lines, (line, index) => {
      const dash = (index + 1) * 7;
      line.setAttribute("stroke-dasharray", dash + " " + (length + 112));
      line.setAttribute("visibility", "visible");
      // Keep the entire trail off the path for 700ms before the next pass.
      return line.animate([
        { strokeDashoffset: String(dash), easing: "cubic-bezier(.45,0,.3,1)" },
        { strokeDashoffset: String(dash - length - 56), offset: 1600/2300 },
        { strokeDashoffset: String(dash - length - 56) },
      ], { duration:2300, delay:300, iterations:Infinity, fill:"both" });
    });
    return () => animations.forEach(animation => animation.cancel());
  },[path]);
  return <g ref={ref} fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5">
    {Array.from({length:8},(_,i) => <path key={i} visibility="hidden" d={path} strokeOpacity={.24-i*.026}/>)}
  </g>;
}

function enter(element: HTMLButtonElement | null) {
  if (!element?.animate || element.closest('[data-motion="none"]') || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  element.animate([{ opacity:0, transform:"scale(.94)" },{ opacity:1, transform:"none" }], {
    duration:360, delay:Number(element.dataset.delay), fill:"backwards", easing:"cubic-bezier(.32,.72,.24,1)",
  });
}

export function HandoffSwimlanes({ title, lanes, steps, onDecision, endLabel, motion, locale = "zh", className }: HandoffSwimlanesProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const uid = useId();
  const reduced = useReducedMotion(motion);
  const [detail, inspect] = useState<Selection>();
  const root = useRef<HTMLElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const rowOf = (id:string) => lanes.findIndex(lane => lane.id === id);
  const visible = steps.filter(step => rowOf(step.lane) >= 0);
  // A decision occupies half a task column. Reserve the extra space for mixed columns.
  const columns = [...new Set(visible.map(step => step.column))].sort((a,b) => a-b);
  const compact = columns.filter(column => visible.every(n => n.column !== column || n.approval));
  const nodes = visible.map(step => ({
    ...step, row: rowOf(step.lane), y: rowOf(step.lane)*60 + 30,
    x: 100 + step.column*124 - compact.filter(c => c < step.column).length*60 - (compact.includes(step.column) ? 30 : 0),
  }));
  const width = Math.max(1, ...nodes.map(n => n.column + 1))*124 + 106 - compact.length*60;
  const height = lanes.length*60;
  const start = { x:17, y:30 }, end = { x:width-15, y:30 };
  const edges = nodes.flatMap(target => (target.after ?? []).flatMap(key => {
    const source = nodes.find(node => node.id === key);
    return source ? [{ source, target }] : [];
  }));
  const roots = nodes.filter(n => !n.after?.length);
  const tails = nodes.filter(n => !edges.some(e => e.source === n));
  const gates = nodes.filter(n => n.approval && n.state === "running" && (n.after?.every(id => nodes.some(p => p.id === id && p.state === "done")) ?? true));
  const done = nodes.filter(n => n.state === "done").length;
  const finished = nodes.length > 0 && done === nodes.length;
  const rejected = nodes.some(n => n.state === "rejected");
  const labels = { done:t("完成","Done"), pending:t("等待","Queued"), running:t("执行中","Running"), rejected:t("已拒绝","Rejected") };
  const status = rejected ? labels.rejected : gates.length ? t("待审批","Waiting for you") : finished ? labels.done :
    nodes.some(n => n.state === "running") ? labels.running : labels.pending;
  const selected = detail?.kind === "step" ? nodes.find(n => n.id === detail.id) : undefined;
  const lane = detail?.kind === "lane" ? lanes.find(l => l.id === detail.id) : undefined;
  const owner = lanes[0];
  const tasks = nodes.filter(node => node.lane === lane?.id);
  const metrics = [
    [t("任务","Tasks"), tasks.length],
    [t("完成","Done"), tasks.filter(n => n.state === "done").length],
    [t("接手","Received"), edges.filter(e => e.target.lane === lane?.id && e.source.lane !== lane?.id).length + tails.filter(n => lane === owner && n.lane !== owner.id).length + roots.filter(n => lane !== owner && n.lane === lane?.id).length],
    [t("转交","Handed on"), edges.filter(e => e.source.lane === lane?.id && e.target.lane !== lane?.id).length + roots.filter(n => lane === owner && n.lane !== owner.id).length + tails.filter(n => lane !== owner && n.lane === lane?.id).length],
  ] as const;
  const endpointName = endLabel ?? t("已交付","Delivered");
  const elapsed = selected?.state === "done" ? selected.durationSeconds : undefined;
  const label = lane?.name ?? selected?.label ?? (detail?.kind === "start" ? title : endpointName);
  function close() {
    inspect(undefined);
    detail?.anchor.focus({ preventScroll:true });
  }
  useLayoutEffect(() => {
    const panel = card.current, frame = root.current;
    if (!panel || !frame || !detail) return;
    const place = () => {
      const base = frame.getBoundingClientRect(), box = detail.anchor.getBoundingClientRect();
      const zoom = base.width / frame.offsetWidth || 1;
      const center = (box.left + box.width/2 - base.left)/zoom;
      const below = (box.bottom - base.top)/zoom + 6;
      panel.style.left = Math.max(4,Math.min(center-panel.offsetWidth/2,frame.offsetWidth-panel.offsetWidth-4))+"px";
      panel.style.top = Math.max(4, below + panel.offsetHeight <= frame.offsetHeight ? below : (box.top-base.top)/zoom-panel.offsetHeight-6)+"px";
    };
    place();
    panel.focus({preventScroll:true});
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(place);
    observer?.observe(panel);
    observer?.observe(frame);
    const area = scroll.current;
    area?.addEventListener("scroll",place);
    return () => { observer?.disconnect(); area?.removeEventListener("scroll",place); };
  },[detail]);
  useEffect(() => {
    if (!detail) return;
    const dismiss = (e: PointerEvent) => {
      if (e.target instanceof Node && !card.current?.contains(e.target) && !detail.anchor.contains(e.target)) inspect(undefined);
    };
    document.addEventListener("pointerdown",dismiss);
    return () => document.removeEventListener("pointerdown",dismiss);
  }, [detail]);
  function trigger(kind:Selection["kind"], id:string) {
    const expanded = detail?.kind === kind && detail.id === id;
    return {
      "aria-expanded":expanded, "aria-controls":expanded ? uid : undefined, "aria-haspopup":"dialog" as const,
      onClick:(e:React.MouseEvent<HTMLButtonElement>) => inspect(expanded ? undefined : {kind,id,anchor:e.currentTarget}),
    };
  }
  function mark(row:number, active=false) {
    if (lanes[row]?.icon) return <span aria-hidden="true" className={active ? "mr-1 inline-flex size-3 items-center align-[-1px] [&>svg]:size-3" : "grid size-4 shrink-0 place-items-center"}>{lanes[row].icon}</span>;
    return <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className={cn(active ? "mr-1 inline-block size-3 align-[-1px]" : "size-4 shrink-0",ink[row%ink.length])}>
      {[...patterns[row%patterns.length]].map((cell,i) => cell === "1" && <rect key={i} x={2+i%3*4.5} y={2+Math.floor(i/3)*4.5} width={3} height={3} rx=".55"
        className={active ? "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]" : undefined} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}}/>)}
    </svg>;
  }
  function link(key:string, from:Point, to:Point, state:HandoffStep["state"], column:number, gate=false) {
    const running = state === "running";
    const pending = state === "pending";
    const gap = to.x - from.x;
    // Fan-out shares a short stem. Long fan-in edges turn before the adjacent approval stem.
    const mid = gap > 100 ? to.x - 39.125 : from.x + (gap > 40 ? gap/2 : Math.max(5,gap-24));
    const r = Math.sign(to.y-from.y)*Math.min(4, Math.abs(to.y-from.y)/2);
    const d = r ? `M${from.x} ${from.y} H${mid-4} q4 0 4 ${r} V${to.y-r} q0 ${r} 4 ${r} H${to.x-6}` : `M${from.x} ${from.y} H${to.x-6}`;
    return <g key={key} className={cn("text-fg-grey-600 motion-safe:transition-colors motion-safe:duration-300",pending && "text-fg-grey-300",running && (gate ? "text-fg-yellow-600" : "text-foreground"), state==="rejected" && "text-fg-red")}>
      <path d={d} fill="none" stroke="currentColor" strokeOpacity={running ? .42 : 1} strokeWidth="1.4" strokeLinecap="round" strokeDasharray={pending ? (gate || key === "end" ? "4 6" : "1 3") : undefined}/>
      {running && !reduced && <TransferLight path={d}/>}
      {running && <path d={d} pathLength={1} fill="none" stroke="currentColor" strokeWidth={1.5} strokeOpacity=".4" strokeDasharray={1}
        className="motion-safe:animate-[forge-check-draw_520ms_cubic-bezier(.32,.72,.24,1)_120ms_backwards]"/>}
      <path d={`M${to.x-7} ${to.y-4} l7 4 -7 4 Z`} fill="currentColor" className="motion-safe:animate-[forge-tabs-content-in_240ms_ease_backwards]" style={{animationDelay:520+column*70+"ms"}}/>
    </g>;
  }
  function decisions(gate:HandoffStep) {
    return <div key={gate.id} className="flex justify-end gap-1.5">
      {[false,true].map(ok => <button key={String(ok)} type="button"
        className={cn("h-7 cursor-pointer rounded-md px-2.5 text-xs font-medium shadow-sm hover:opacity-85 focus-visible:outline-accent motion-safe:transition-opacity",labelTracking(ok ? t("批准","Approve") : t("拒绝","Reject")),ok ? "bg-foreground text-background" : "text-fg-red ring-1 ring-fg-grey-200")}
        onClick={() => { if (detail) close(); onDecision?.(gate.id,ok); }}>{ok ? t("批准","Approve") : t("拒绝","Reject")}</button>)}
    </div>;
  }
  function eventNode(last:boolean) {
    const point = last ? end : start;
    const kind = last ? "end" : "start";
    return nodes.length > 0 && <button type="button" ref={motion === "none" ? undefined : enter} data-endpoint={kind} data-delay={80+(last ? columns.length+1 : 0)*70}
      {...trigger(kind,"")} aria-label={[last ? t("结束","End") : t("开始","Start"),last ? endpointName : title,owner.name,!last || finished ? labels.done : labels.pending].join(" · ")}
      style={{left:point.x,top:point.y}} className={cn("absolute size-[18px] -translate-1/2 cursor-pointer motion-safe:transition-colors motion-safe:duration-300 rounded-full border-[1.5px] border-fg-grey-500 bg-background after:absolute after:-inset-1 focus-visible:outline-accent",last && "border-[3px] border-fg-grey-300",last && finished && "border-foreground")}/>;
  }
  return <div className="w-full min-w-0 max-w-[804px]">
  <section ref={root} aria-label={title} data-motion={motion ?? "auto"} data-swimlanes={done} className={cn("forge-surface-card relative w-full min-w-0 max-w-[804px] rounded-[14px] bg-background pt-4 pb-3.5 text-[13px] leading-5 text-foreground shadow-sm ring-1 ring-fg-grey-200",className)}
    onKeyDown={e => { if (e.key === "Escape" && detail) { e.stopPropagation(); close(); } }}>
    <header className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 px-[18px] motion-safe:animate-[forge-tabs-content-in_240ms_ease_both]">
      <strong className={cn("mr-auto font-medium wrap-anywhere",labelTracking(title))}>{title}</strong>
      <span role="status" className="flex items-center gap-2.5 text-xs tabular-nums text-fg-grey-600">{done} / {nodes.length}
        <span className={cn("flex h-5 items-center gap-[5px] rounded-[5px] bg-fg-grey-100 px-[7px] font-medium text-foreground",labelTracking(status),gates.length > 0 && "bg-fg-yellow-100 text-fg-yellow-700",finished && "bg-fg-green-100 text-fg-green-700",rejected && "bg-fg-red-100 text-fg-red")}>
          {status === labels.running && <span className="size-1.5 rounded-full bg-current motion-safe:animate-[forge-pulse-dot_1600ms_ease-in-out_infinite]"/>}{status}
        </span>
      </span>
    </header>
    <div ref={scroll} className="scroll-pl-[116px] scroll-pr-3 overflow-x-auto overscroll-x-contain px-[18px] [scrollbar-width:thin]">
      <div className="mx-auto flex" style={{ width:width+112, zoom:scale }}>
        <div className="sticky left-0 z-10 w-28 shrink-0 bg-background">
          {lanes.map((item,index) => <button type="button" key={item.id} data-lane={item.id} {...trigger("lane",item.id)}
            aria-label={[item.name,item.role,nodes.filter(n => n.lane===item.id).length+t(" 项任务"," tasks")].join(" · ")}
            className="flex h-[60px] w-full cursor-pointer items-center gap-2 rounded-md border-t border-fg-grey-100 pr-2 pl-0.5 text-left hover:bg-fg-grey-50 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-200">
            {mark(index)}
            <span className="min-w-0"><span className={cn("block truncate font-medium",labelTracking(item.name))}>{item.name}</span><span title={item.role} className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-600">{item.role}</span></span>
          </button>)}
        </div>
        <div className="relative" style={{width,height}}>
          {lanes.map(item => <div key={item.id} className="h-[60px] border-t border-fg-grey-100"/>)}
          {!!nodes.length && <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 ${width} ${height}`}>
            {nodes.map(n => {
              const left = { x:n.x-(n.approval ? 14 : 48.5),y:n.y };
              const right = { x:n.x+(n.approval ? 13 : 47.5),y:n.y };
              return <g key={n.id}>
                {roots.includes(n) && link("start",{...start,x:start.x+9},left,n.state,n.column,n.approval)}
                {edges.filter(e=>e.target===n).map(({source})=>link(source.id,{x:source.x+(source.approval?13:47.5),y:source.y},left,n.state,n.column,n.approval))}
                {tails.includes(n) && link("end",right,{...end,x:end.x-10},n.state==="done" ? "done" : "pending",n.column+1)}
              </g>;
            })}
          </svg>}
          {eventNode(false)}
          {nodes.map(n => <button type="button" key={n.id} ref={motion === "none" ? undefined : enter} data-delay={150+n.column*70} data-step={n.id} data-state={n.state} {...trigger("step",n.id)}
            aria-label={[n.label,lanes[n.row].name,gates.includes(n) ? t("待审批","Waiting") : labels[n.state]].join(" · ")}
            style={{left:n.x,top:n.y}} className={cn("absolute grid -translate-1/2 cursor-pointer items-center rounded-lg text-left text-xs leading-[15px] focus-visible:outline-accent motion-safe:transition-[color,background-color,box-shadow] motion-safe:duration-[300ms,300ms,200ms]",
              n.approval ? "size-[26px] place-items-center" : "h-10 w-[95px] bg-background px-2.5 shadow-sm ring-1 ring-fg-grey-200 hover:ring-fg-grey-500 dark:bg-fg-grey-100",
              n.state==="pending" && "text-fg-grey-700",n.state==="done" && !n.approval && cn("bg-linear-to-br to-background text-fg-grey-700",tint[n.row%tint.length]),
              n.state==="running" && !n.approval && "bg-[linear-gradient(120deg,transparent_25%,var(--fg-grey-100)_50%,transparent_75%)] bg-[length:200%_100%] font-medium ring-foreground motion-safe:animate-[forge-shimmer_1800ms_ease-in-out_infinite]",
              n.state==="rejected" && "text-fg-red")}>
            {n.approval && <span className={cn("relative grid size-[18px] rotate-45 place-items-center rounded-[3px] bg-background shadow-sm ring-1 ring-fg-grey-200 motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[300ms,200ms]",gates.includes(n) && "bg-fg-yellow-100 text-fg-yellow-700 ring-fg-yellow-600",n.state==="rejected" && "ring-fg-red")}>
              {n.state==="done" && <span aria-hidden="true" className="-rotate-45 text-[11px]">✓</span>}
              {gates.includes(n) && <>
                {!reduced && <i aria-hidden className="absolute inset-0 rounded-[3px] ring-1 ring-fg-yellow-500/50 motion-safe:animate-[ping_2000ms_ease-in-out_infinite]" />}
                <ClockCircleLinear size={11} className="-rotate-45"/>
              </>}</span>}
            <span className={cn(n.approval ? "absolute top-[29px] max-w-[93px] truncate rounded-[5px] bg-background px-1.5 text-[11px] font-medium leading-[18px] shadow-sm ring-1 ring-fg-grey-200" : "line-clamp-2 text-balance wrap-anywhere",labelTracking(n.label),gates.includes(n) && "text-fg-yellow-700")}>
              {!n.approval && n.state==="done" && <svg aria-hidden viewBox="0 0 12 12" className={cn("mr-1 inline-block size-3 fill-none stroke-current align-[-1px]",ink[n.row%ink.length])}><path d="M2 6l3 3 5-6" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/></svg>}{!n.approval && n.state==="running" && mark(n.row,true)}{n.label}
            </span>
            {!n.approval && <span aria-hidden="true" className="absolute -right-[3.5px] size-[7px] rounded-full border-[1.5px] border-fg-grey-400 bg-background motion-safe:transition-colors motion-safe:duration-300 motion-safe:animate-[forge-tabs-content-in_240ms_ease_backwards]" style={{animationDelay:150+n.column*70+"ms"}}/>}
          </button>)}
          {eventNode(true)}
        </div>
      </div>
    </div>
    {detail && (lane || selected || detail.kind==="start" || detail.kind==="end") && <div role="dialog" aria-label={label} id={uid} ref={card} tabIndex={-1}
      className="absolute z-20 grid max-h-[95%] w-64 max-w-[calc(100%-8px)] gap-2 overflow-auto rounded-[10px] bg-background p-2.5 text-xs leading-4 shadow-lg ring-1 ring-fg-grey-200 outline-none motion-safe:animate-[forge-comment-in_180ms_ease-out]">
      <div className="flex items-center gap-1.5">
        <span className="rounded bg-fg-grey-100 px-1.5 text-[11px] leading-[18px]">{lane ? lane.kind === "person" ? t("成员","Person") : lane.kind === "tool" ? t("工具","Tool") : t("助手","Agent") :
          selected ? selected.approval ? t("审批","Approval") : t("任务","Task") : detail.kind==="start" ? t("开始","Start") : t("结束","End")}</span>
        {!lane && <span className={cn("rounded bg-fg-grey-100 px-1.5 text-[11px] leading-[18px]",selected?.state==="done" && "bg-fg-green-100 text-fg-green-700",selected?.state==="rejected" && "text-fg-red",selected && gates.includes(selected) && "bg-fg-yellow-100 text-fg-yellow-700")}>
          {selected ? gates.includes(selected) ? t("待审批","Waiting") : labels[selected.state] : detail.kind==="start" || finished ? labels.done : labels.pending}
        </span>}
        {elapsed != null && <span className="text-[11px] text-fg-grey-700">{elapsed}s</span>}
        <button type="button" aria-label={t("关闭详情","Close details")} onClick={close} className="ml-auto grid size-[22px] cursor-pointer place-items-center rounded text-base text-fg-grey-700 hover:bg-fg-grey-100">×</button>
      </div>
      <strong className={cn("text-[13px] font-medium wrap-anywhere",labelTracking(label))}>{label}</strong>
      {lane ? <>
        <div className="flex items-center gap-1.5">{mark(rowOf(lane.id))}{lane.role}</div>
        <dl className="grid grid-cols-2 gap-2 border-t border-fg-grey-200 pt-2">{metrics.map(([name,count]) => <div key={name}><dt className="text-fg-grey-700">{name}</dt><dd>{count}</dd></div>)}</dl>
        {tasks.map(task=><p key={task.id}>{task.label} · {labels[task.state]}</p>)}
      </> : <>
        <div className="flex items-center gap-1.5">{mark(selected?.row ?? 0)}{lanes[selected?.row ?? 0].name}<span className="text-fg-grey-700">{lanes[selected?.row ?? 0].role}</span></div>
        {selected?.description && <p className="text-xs leading-[18px] text-fg-grey-800 wrap-anywhere">{selected.description}</p>}
        <div className="grid gap-1.5 border-t border-fg-grey-200 pt-2">
          {[true,false].map(before => {
            if (before && detail.kind==="start" || !before && detail.kind==="end") return null;
            const related = selected ? before ? edges.filter(e=>e.target===selected).map(e=>e.source) : edges.filter(e=>e.source===selected).map(e=>e.target) : before ? tails : roots;
            return <div key={String(before)} className="flex flex-wrap gap-2">
              <span className="w-10 text-fg-grey-700">{before ? t("来自","From") : t("转交","To")}</span>
              {related.length ? related.map(node => <span key={node.id} className="flex items-center gap-1" title={node.label}>{mark(node.row)}{lanes[node.row].name}<span className="sr-only"> · {node.label}</span></span>) : owner.name}
            </div>;
          })}
        </div>
        {selected && gates.includes(selected) && onDecision && <div className="border-t border-fg-grey-200 pt-2">{decisions(selected)}</div>}
      </>}
    </div>}
  </section>
  {onDecision && nodes.some(n => n.approval) && <div className="min-h-9 space-y-1 pt-2">
    {gates.filter(n => n !== selected).map(n => <div key={n.id} role="group" aria-label={n.label} className="flex flex-wrap items-center justify-between gap-1.5 px-1">
      <span className={cn("text-[13px]",labelTracking(n.label))}>{n.label}</span>{decisions(n)}
    </div>)}
  </div>}
  </div>;
}

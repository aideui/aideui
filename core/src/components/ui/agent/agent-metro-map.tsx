"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SunLinear } from "../../../icons";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";

export type MetroStop = {
  id: string;
  label: string;
  x: number;
  y: number;
  below?: boolean;
  detail?: string;
  side?: "left" | "right" | "above-left" | "above-right";
  status?: "waiting" | "approved" | "rejected";
};
export type MetroLine = {
  id: string;
  label: string;
  model?: string;
  stops: string[];
  running?: boolean;
  /** Current stop ID. Without it a running line advances automatically. */
  at?: string;
  idle?: boolean;
};
export type AgentMetroMapProps = {
  title: ReactNode;
  stops: MetroStop[];
  lines: MetroLine[];
  onDecision?: (stop: MetroStop, approved: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = [
  "var(--fg-blue-500)", "var(--fg-violet-500)",
  "color-mix(in srgb,var(--fg-green-500),var(--fg-cyan-600))",
  "color-mix(in srgb,var(--fg-yellow-500) 60%,var(--fg-red-500))",
  "color-mix(in srgb,var(--fg-red-500),var(--fg-violet-500) 45%)",
  "color-mix(in srgb,var(--fg-violet-500),var(--fg-cyan-500) 40%)",
];
const coords = (stop: MetroStop) => [Math.round(stop.x*7.6), Math.round(stop.y*4.56)];
const pair = (a:string,b:string) => JSON.stringify([a,b].sort());

function segment(from: MetroStop, to: MetroStop, offset: number) {
  const [x,y] = coords(from), [u,v] = coords(to);
  const dx = u-x, dy = v-y, length = Math.hypot(dx,dy);
  if (offset && length) {
    const ox = -dy/length*offset, oy = dx/length*offset;
    return `M${x} ${y} L${x+dx*.12+ox} ${y+dy*.12+oy} L${u-dx*.12+ox} ${v-dy*.12+oy} L${u} ${v}`;
  }
  if (Math.abs(dx) > Math.abs(dy)+16 && dy) {
    const bend = x+Math.sign(dx)*Math.abs(dy);
    const r = Math.min(10,Math.abs(dy)/2);
    return `M${x} ${y} L${bend-Math.sign(dx)*r*Math.SQRT1_2} ${v-Math.sign(dy)*r*Math.SQRT1_2} Q${bend} ${v} ${bend+Math.sign(dx)*r} ${v} H${u}`;
  }
  return `M${x} ${y} L${u} ${v}`;
}

function ModelTile({ model = "" }: { model?:string }) {
  return <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-[5px] bg-background shadow-xs ring-1 ring-fg-grey-200">
    {/gpt/i.test(model) ? <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25">
      {Array.from({length:6}, (_,i) => <path key={i} transform={"rotate("+i*60+" 8 8)"} d="M6 8V4a3 3 0 0 1 5.6-1.4" />)}
    </svg> : /gemini/i.test(model) ? <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" className="text-fg-blue-500">
      <path d="M8 0Q9 7 16 8Q9 9 8 16Q7 9 0 8Q7 7 8 0Z" />
    </svg> : /claude/i.test(model) ? <svg width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" className="text-fg-red-400" strokeWidth="1.2" strokeLinecap="round">
      {Array.from({length:12}, (_,i) => <path key={i} d={i%2 ? "M6 6V1.5" : "M6 6V.6"} transform={"rotate("+(30*i+8)+" 6 6)"} />)}
    </svg> : <SunLinear size={12} />}
  </span>;
}

function start(animation: SVGAnimationElement | null) {
  animation?.beginElement?.();
}

export function AgentMetroMap({ title, stops: rawStops, lines: rawLines, onDecision, locale = "zh", motion, className }: AgentMetroMapProps) {
  const reduced = useReducedMotion(motion);
  const [selected, select] = useState<{ kind: "line" | "stop"; id: string }>();
  const [hover, highlight] = useState<string[]>();
  const [tick, advance] = useState(0);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const dialogId = useId();
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const stops = rawStops.filter((s,i) => Number.isFinite(s.x) && Number.isFinite(s.y) && rawStops.findIndex(item => item.id === s.id) === i);
  const byId = new Map(stops.map(s => [s.id, s]));
  const lines = rawLines.filter((line,i) => rawLines.findIndex(item => item.id === line.id) === i)
    .map(line => ({ ...line, stops: [...new Set(line.stops.filter(id => byId.has(id)))] })).filter(line => line.stops.length);
  const automatic = lines.some(line => line.running && !line.at && !line.idle);
  useEffect(() => {
    if (!automatic || reduced) return;
    const timer = setInterval(() => advance(i => i+1),2000);
    return () => clearInterval(timer);
  },[automatic,reduced]);

  const station = selected?.kind === "stop" ? byId.get(selected.id) : undefined;
  const active = selected?.kind === "line" ? lines.find(l => l.id === selected.id) : undefined;
  const related = (s: MetroStop) => lines.filter(l => l.stops.includes(s.id));
  const emphasis = active ? [active.id] : station ? related(station).map(l => l.id) : hover;
  const tone = (line: MetroLine) => colors[lines.indexOf(line) % colors.length];
  const shared = new Map<string,string[]>();
  for (const line of lines) {
    line.stops.slice(1).forEach((id,i) => {
      const key = pair(id,line.stops[i]);
      shared.set(key,[...(shared.get(key) ?? []),line.id]);
    });
  }
  const routes = lines.map(l => {
    const points = l.stops.map(id => byId.get(id)!);
    const legs = points.slice(1).map((point,i) => {
      const from = points[i];
      const peers = shared.get(pair(from.id,point.id))!;
      const offset = (peers.indexOf(l.id)-(peers.length-1)/2)*4*(from.id<point.id ? 1 : -1);
      return segment(from,point,offset);
    });
    const gate = points.findIndex(s => s.status === "waiting" || s.status === "rejected");
    const requested = l.at ? Math.max(0,l.stops.indexOf(l.at)) : l.running ? tick % (points.length+2) : points.length-1;
    const index = Math.min(requested,gate < 0 ? points.length-1 : gate);
    const done = !l.idle && index === points.length-1 && !l.running && gate < 0;
    const train = !l.idle && !done && points[index].status !== "rejected";
    const position = l.idle ? text("待出发","Idle") : done ? text("已到达","Arrived") : points[index].label;
    return { l, points, legs, index, train, position, done };
  });
  const reached = new Set(routes.flatMap(route => route.l.idle ? [] : route.l.stops.slice(0,route.index+1)));
  function decide(stop: MetroStop, approved: boolean) {
    // The host can remove both decision buttons synchronously.
    dismiss.current?.focus({ preventScroll: true });
    onDecision?.(stop, approved);
  }
  const close = () => { select(undefined); highlight(undefined); origin.current?.focus({preventScroll:true}); };
  useLayoutEffect(() => {
    const anchor = origin.current, panel = dialog.current, container = root.current;
    if (!selected || !anchor || !panel || !container) return;
    const position = () => {
      const bounds = container.getBoundingClientRect(), rect = anchor.getBoundingClientRect();
      const scale = bounds.width / container.offsetWidth || 1;
      const x = (rect.left+rect.width/2-bounds.left)/scale;
      const top = (rect.bottom-bounds.top)/scale+8;
      const above = (rect.top-bounds.top)/scale-8-panel.offsetHeight;
      panel.style.left = Math.max(6,Math.min(container.offsetWidth-panel.offsetWidth-6,x-panel.offsetWidth/2))+"px";
      panel.style.top = (top+panel.offsetHeight > container.offsetHeight && above>=6 ? above : top)+"px";
    };
    const outside = (e:PointerEvent) => {
      if (e.target instanceof Node && !panel.contains(e.target) && !anchor.contains(e.target)) select(undefined);
    };
    position();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(position);
    observer?.observe(container);
    observer?.observe(panel);
    document.addEventListener("pointerdown",outside);
    return () => { observer?.disconnect(); document.removeEventListener("pointerdown",outside); };
  },[selected]);
  function trigger(kind: "line" | "stop", id: string, connected: MetroLine[]) {
    const open = selected?.kind === kind && selected.id === id;
    return {
      "aria-pressed": open, "aria-expanded": open, "aria-controls":open ? dialogId : undefined, "aria-haspopup": "dialog" as const,
      onMouseEnter: () => highlight(connected.map(l=>l.id)), onMouseLeave: () => highlight(undefined),
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        origin.current = event.currentTarget;
        select(open ? undefined : { kind, id });
      },
    };
  }
  return <section ref={root} aria-label={typeof title === "string" ? title : text("协作线路图", "Metro map")}
    className={cn("@container relative mx-auto w-full max-w-[804px] min-w-0 rounded-[14px] bg-background text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}
    onKeyDown={e => { if (e.key === "Escape" && !e.nativeEvent.isComposing && selected) { e.stopPropagation(); close(); } }}>
    <div className="px-3 pt-5 pb-[18px] @min-[560px]:px-[22px]">
      <h3 className={cn("mb-2 text-[13px] leading-5 font-medium wrap-anywhere",labelTracking(title))}>{title}</h3>
      <ul aria-label={text("线路","Lines")} className="mb-4 flex flex-wrap gap-1.5">
        {routes.map(({l,position,index,done}) => <li key={l.id}><button type="button" {...trigger("line",l.id,[l])}
          aria-label={[l.label,l.model,position,(done ? l.stops.length : index)+"/"+l.stops.length+text(" 站"," stops")].filter(Boolean).join(" · ")}
          className={cn("flex h-7 cursor-pointer items-center gap-[7px] rounded-[7px] bg-background pr-2 pl-[9px] text-xs leading-5 font-medium shadow-xs ring-1 ring-fg-grey-200 hover:shadow-sm focus-visible:outline-2 aria-pressed:shadow-md",emphasis && !emphasis.includes(l.id) && "opacity-45",!reduced && "transition-[opacity,box-shadow] duration-200")}>
          <span className="h-[3px] w-3 rounded-sm" style={{backgroundColor:tone(l)}} /><span className={labelTracking(l.label)}>{l.label}</span><ModelTile model={l.model} />
        </button></li>)}
      </ul>
      <div className="relative aspect-[5/3] min-h-[292px] w-full @max-[460px]:aspect-[4/3]">
        <svg aria-hidden preserveAspectRatio="none" viewBox="0 0 760 456" className="pointer-events-none absolute size-full">
          {routes.map(({l,points,legs,index,train},i) => {
            const moving = !reduced && index>0 && !l.idle && points[index].status !== "rejected";
            const path = legs[index-1];
            const [x,y] = coords(points[index]);
            return <g key={l.id} style={{color:tone(l),animationDelay:80+i*90+"ms"}} className={cn(!reduced && "animate-[sd-forge-answer-in_500ms_ease-out_backwards]")}>
              <g className={cn(emphasis && !emphasis.includes(l.id) && "opacity-20",!reduced && "transition-opacity duration-[260ms]")} stroke="currentColor" fill="none" strokeWidth="2.25" strokeLinecap="round">
                <path d={legs.join(" ")} opacity=".22" />
                {!l.idle && <path d={legs.slice(0,moving ? index-1 : index).join(" ")} />}
                {moving && <g key={index}>
                  <path d={path} pathLength={1}>
                    <animate ref={start} begin="indefinite" attributeName="stroke-dasharray" values="0 1;1 0" dur="1.1s" />
                  </path>
                  <path d={path} pathLength={1} stroke="var(--background)" strokeDasharray=".12 1" opacity="0">
                    <animate ref={start} begin="indefinite" attributeName="stroke-dashoffset" values=".12;-1" dur="1.1s" />
                    <animate ref={start} begin="indefinite" attributeName="opacity" values="0;.8;.8;0" dur="1.1s" />
                  </path>
                </g>}
                {train && <g key={"train-"+index} stroke="none" transform={!moving ? "translate("+x+" "+y+")" : undefined}>
                  {moving && <animateMotion ref={start} begin="indefinite" path={path} dur="1.3s" fill="freeze" />}
                  <g className="@max-[500px]:scale-x-[1.4]">
                    <rect x="-10" y="-10" width="20" height="20" rx="6" fill="var(--background)" />
                    <rect x="-10" y="-10" width="20" height="20" rx="6" stroke="currentColor" strokeOpacity=".3" fill="currentColor" fillOpacity=".1" />
                    {Array.from({length:9}, (_,cell) => {
                      const col = cell%3, row = Math.floor(cell/3);
                      return <rect key={cell} x={col*4-5.5} y={row*4-5.5} width="3" height="3" rx=".6" fill="currentColor">
                        {!reduced && <animate attributeName="opacity" begin={(col+row)*120+"ms"} dur="1.2s" values="1;.2;1" repeatCount="indefinite" />}
                      </rect>;
                    })}
                  </g>
                </g>}
              </g>
            </g>;
          })}
        </svg>
        {stops.map(s => {
          const connected = related(s);
          // Leave room for adjacent captions without moving the station or its hit area.
          const closeBelow = (other: MetroStop) => other.below && other.y === s.y && Math.abs(other.x - s.x) < 12;
          const leftNeighbour = s.below && stops.some(other => other.x < s.x && closeBelow(other));
          const rightNeighbour = s.below && stops.some(other => other.x > s.x && closeBelow(other));
          const here = routes.filter(r => r.train && r.points[r.index]===s);
          const ahead = (!s.status || s.status === "waiting") && connected.length > 0 && !reached.has(s.id);
          const state = s.status === "waiting" ? text("待审批","Waiting") : s.status === "approved" ? text("已批准","Approved") : s.status === "rejected" ? text("已拒绝","Rejected") : here.length ? text("已到站","At station") : ahead ? text("未到达","Not reached yet") : connected.length ? text("已通过","Passed") : "";
          return <button key={s.id} type="button" {...trigger("stop", s.id, connected)}
            data-state={s.status ?? (here.length ? "now" : ahead ? "ahead" : "done")}
            aria-label={[s.label, connected.length > 1 && text("换乘","Interchange"), ...connected.map(l => l.label), state].filter(Boolean).join(" · ")}
            style={{ left: s.x+"%", top: s.y+"%" }}
            className={cn("absolute grid size-[clamp(16px,3.5cqw,28px)] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-[clamp(10px,1.65cqw,12px)] leading-4 @min-[340px]:text-[11px] @min-[680px]:text-xs focus-visible:outline-2 aria-pressed:ring-1 aria-pressed:ring-foreground", emphasis && !connected.some(l => emphasis.includes(l.id)) && "opacity-30", !reduced && "transition-opacity duration-[260ms] animate-[sd-forge-answer-in_400ms_ease-out_300ms_backwards]")}>
            <span aria-hidden style={{borderColor:s.status ? undefined : connected.length === 1 ? tone(connected[0]) : undefined}}
              className={cn("size-[clamp(7px,1.4cqw,11px)] rounded-full border-2 border-fg-grey-800 bg-background",ahead && "opacity-40",here.length>0 && !s.status && "opacity-0",
                s.status === "waiting" && !ahead && "border-fg-yellow-700 bg-fg-yellow-200", s.status === "waiting" && !ahead && !reduced && "animate-pulse", s.status === "rejected" && "border-fg-red bg-fg-red", s.status === "approved" && "border-fg-green-700 bg-fg-green-400")} />
            <span className={cn("absolute whitespace-nowrap rounded bg-background @min-[340px]:px-px @min-[560px]:px-[3px]", labelTracking(s.label),
              leftNeighbour && !rightNeighbour && "@max-[320px]:translate-x-1",
              rightNeighbour && !leftNeighbour && "@max-[320px]:-translate-x-1",
              ahead && "text-fg-grey-700", s.status === "waiting" && !ahead && "text-fg-yellow-700", s.status === "rejected" && "text-fg-red", !reduced && "transition-colors duration-200",
              s.side === "left" ? "right-full" : s.side === "right" ? "left-full" : s.side === "above-left" ? "right-1/2 bottom-full" : s.side === "above-right" ? "bottom-full left-1/2" : s.below ? "top-full" : "bottom-full")}>{s.label}</span>
          </button>;
        })}
      </div>
    </div>
    {(active || station) && <div ref={dialog} id={dialogId} key={selected?.kind+":"+selected?.id} role="dialog" aria-label={active?.label ?? station?.label}
      className={cn("absolute z-10 w-64 max-w-[95%] space-y-2 rounded-[10px] wrap-anywhere bg-background p-3 text-xs leading-5 shadow-lg ring-1 ring-fg-grey-200", !reduced && "animate-[sd-forge-answer-in_160ms_ease-out]")}>
      <button ref={dismiss} type="button" autoFocus={station?.status !== "waiting" || !onDecision} className="float-end size-6 cursor-pointer rounded hover:bg-fg-grey-100 focus-visible:outline-2" aria-label={text("关闭", "Close")} onClick={close}>×</button>
      <strong className={cn("flex items-center gap-2 text-[13px] font-medium",labelTracking(active?.label ?? station?.label))}>{active && <span style={{color:tone(active)}}><AgentMark /></span>}{active?.label ?? station?.label}</strong>
      {active && <><p className="flex items-center gap-2 text-fg-grey-700"><ModelTile model={active.model} />{active.model}</p>
        <ol className="border-t border-fg-grey-200 pt-2">{active.stops.map((id,i) => <li key={id} className="relative flex items-center gap-2 px-1 py-px">
          {i>0 && <span aria-hidden className="absolute bottom-1/2 left-2 h-full w-0.5" style={{backgroundColor:tone(active)}} />}
          <span aria-hidden className="relative size-2.5 shrink-0 rounded-full border-2 bg-background" style={{borderColor:tone(active)}} /><span className={labelTracking(byId.get(id)?.label)}>{byId.get(id)?.label}</span>
        </li>)}</ol></>}
      {station && <><span className="sr-only">{related(station).map(l => l.label).join(" · ")}</span>
        {station.detail && <p className="text-fg-grey-800">{station.detail}</p>}
        <ul className="border-t border-fg-grey-200 pt-2">{related(station).map(l => <li key={l.id} className="flex items-center gap-2"><span className="h-0.5 w-3" style={{backgroundColor:tone(l)}} /><span className={labelTracking(l.label)}>{l.label}</span>
          <span className="ml-auto shrink-0 text-fg-grey-700 tabular-nums">{l.stops.indexOf(station.id)+1} / {l.stops.length}</span></li>)}</ul>
        {station.status === "waiting" && <div className="flex flex-wrap items-center gap-2">
          {text("待审批", "Waiting")}
          {onDecision && <><button type="button" autoFocus className="ml-auto cursor-pointer rounded-md bg-foreground px-3 py-1 text-background focus-visible:outline-2" onClick={() => decide(station, true)}>{text("批准", "Approve")}</button>
            <button type="button" className="cursor-pointer rounded-md px-3 py-1 text-fg-red hover:bg-fg-red/10 focus-visible:outline-2" onClick={() => decide(station, false)}>{text("拒绝", "Reject")}</button></>}
        </div>}
        {station.status === "approved" && text("已批准", "Approved")}
        {station.status === "rejected" && text("已拒绝", "Rejected")}</>}
    </div>}
  </section>;
}

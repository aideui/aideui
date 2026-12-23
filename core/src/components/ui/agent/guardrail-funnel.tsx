"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { CheckCircleLinear, DownloadLinear, EyeClosedLinear, ShieldKeyholeBoldDuotone, ChatRoundLineLinear, DocumentTextLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type GuardrailSample = {
  /** Stable request ID shared by overlapping time ranges. */
  id: string;
  summary: string;
  /** Literal fragment to mark in the summary. */
  highlight?: string;
  icon?: ReactNode;
  reason: string;
  time?: string;
  allowOnce?: boolean;
  /** Separate review action for blocked input or output. Never uses the tool grant callback. */
  review?: { label: string; accepted: string; onConfirm: (id: string) => Promise<void> };
};

export type GuardrailStage = {
  id: string;
  label: string;
  kind: "block" | "redact" | "tool";
  /** Redacted requests continue through the funnel. */
  affected: number;
  samples: GuardrailSample[];
  hint?: string;
};

type Breakdown = { label: string; count: number; detail?: string };
export type GuardrailRange = {
  channels?: Breakdown[];
  delivery?: Breakdown[];
  id: string;
  label: string;
  requests: number;
  stages: GuardrailStage[];
};

export type GuardrailFunnelProps = {
  ranges: GuardrailRange[];
  agent?: string;
  status?: ReactNode;
  motion?: MotionPreference;
  defaultRange?: string;
  /** Only exposed for eligible denied tool calls. The host authorizes and consumes the grant. */
  onAllowOnce?: (requestId: string) => Promise<void>;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

function funnelRows(range: GuardrailRange) {
  let remaining = range.requests;
  const rows = range.stages.map(stage => {
    const before = remaining;
    if (stage.kind !== "redact") remaining -= stage.affected;
    return { ...stage, before, after: remaining };
  });
  return { rows, remaining };
}

function navigate(event: KeyboardEvent<HTMLButtonElement>) {
  if (!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
  event.preventDefault();
  const options = Array.from(event.currentTarget.parentElement!.querySelectorAll<HTMLButtonElement>("button:enabled"));
  const index = options.indexOf(event.currentTarget);
  const delta = ["ArrowUp","ArrowLeft"].includes(event.key) ? -1 : 1;
  const target = event.key === "Home" ? options[0] : event.key === "End" ? options[options.length-1] :
    options[(index + delta + options.length) % options.length];
  target?.focus();
  target?.click();
}

function summaryText({ summary, highlight }: GuardrailSample, tone: string) {
  const start = highlight ? summary.indexOf(highlight) : -1;
  if (!highlight || start < 0) return summary;
  return <>{summary.slice(0,start)}<mark className={cn("rounded px-0.5", tone)}>{highlight}</mark>{summary.slice(start+highlight.length)}</>;
}

export function GuardrailFunnel({ ranges, onAllowOnce, title, agent, status, motion, defaultRange, locale = "zh", className }: GuardrailFunnelProps) {
  const reduced = useReducedMotion(motion);
  const [rangeId, setRangeId] = useState(defaultRange);
  const [edge, setEdge] = useState<"in" | "out">();
  const [stageId, setStageId] = useState<string>();
  const [states, setStates] = useState(new Map<string, "pending" | "allowed" | "failed">());
  const submitted = useRef(new Set<string>());
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const range = ranges.find(item => item.id === rangeId) ?? ranges.find(item => item.stages.length);
  const graph = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = graph.current;
    if (reduced || !root?.animate) return;
    const animations: Animation[] = [];
    root.querySelectorAll("[data-band]").forEach((bar,index) => {
      animations.push(bar.animate([{opacity:0,transform:"scaleX(0)"},{opacity:1,transform:"none"}],
        { duration:800, delay:index*70, easing:"cubic-bezier(.32,.72,.24,1)", fill:"backwards" }));
      const sheen = bar.querySelector("[data-sheen]");
      if (sheen) animations.push(sheen.animate([
        {transform:"translateX(0%)", easing:"ease-in-out"},
        {transform:"translateX(386%)", offset:.4}, {transform:"translateX(386%)"},
      ], { duration:5400, delay:800 + index*180, iterations:Infinity }));
    });
    return () => animations.forEach(animation => animation.cancel());
  }, [reduced, range?.stages.length]);
  if (!range) return <p>{text("暂无护栏记录", "No guardrail data")}</p>;
  const { rows, remaining } = funnelRows(range);
  const invalidBreakdown = (items: Breakdown[] | undefined, total: number) => items && (
    items.some(item => !Number.isSafeInteger(item.count) || item.count < 0) ||
    items.reduce((sum,item)=>sum+item.count,0) > total
  );
  if (!rows.length || !Number.isSafeInteger(range.requests) || range.requests < 0 || new Set(ranges.map(item => item.id)).size !== ranges.length ||
    new Set(rows.map(row => row.id)).size !== rows.length ||
    invalidBreakdown(range.channels,range.requests) || invalidBreakdown(range.delivery,remaining) ||
    rows.some(row => !Number.isSafeInteger(row.affected) || row.affected < 0 || row.affected > row.before ||
      new Set(row.samples.map(item => item.id)).size !== row.samples.length || row.samples.some(item => !item.id))) {
    return <p role="alert">{text("请检查护栏编号和各阶段数量", "Check guardrail IDs and stage counts")}</p>;
  }
  const selected = rows.find(row => row.id === stageId) ?? rows.find(row => row.kind === "tool") ?? rows[0];
  const percent = (value: number) => range.requests ? value * 100 / range.requests : 0;
  const chart = cn("grid min-h-10 w-full cursor-pointer grid-cols-[minmax(0,1fr)_30%_56px] items-center rounded-lg px-2 text-left text-xs leading-4 hover:bg-foreground/[.035] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-selected:bg-foreground/[.06] @[420px]:grid-cols-[minmax(0,1fr)_47%_68px]",
    !reduced && "transition-colors duration-[160ms]");
  const total = edge==="in" ? range.requests : remaining;
  const breakdown = edge==="in" ? range.channels : range.delivery;
  const edgeLabel = edge==="in" ? text("收到请求","Requests") : text("已送达","Delivered");
  const count = (value: number) => <span className="text-right font-medium tabular-nums text-fg-black">{value.toLocaleString("en-US")}
    <span className="block text-[11px] leading-[15px] font-normal text-fg-grey-700">{percent(value)===100 ? "100" : percent(value).toFixed(1)}%</span></span>;

  // Magnify small drops by squaring the remaining share. Counts and percentages stay literal.
  const width = (value: number) => (percent(value) ** 2 / 100) + "%";
  const transition = !reduced && "transition-[width] duration-[600ms] ease-[cubic-bezier(.32,.72,.24,1)]";
  function band(index: number, before: number, after: number, kind?: GuardrailStage["kind"], affected = 0) {
    const last = index === rows.length + 1;
    return <span aria-hidden data-band={index} className="relative flex items-center justify-center self-stretch">
      {index > 0 && <span className={cn("absolute top-0 h-1/2 bg-fg-blue-500/[.035]", transition)} style={{width:width(before)}}/>}
      {!last && <span className={cn("absolute bottom-0 h-1/2 bg-fg-blue-500/[.035]", transition)} style={{width:width(after)}}/>}
      {kind && kind !== "redact" && affected > 0 && <span className={cn("absolute h-4 rounded-[5px] ring-1 ring-inset",transition,
        kind === "tool" ? "bg-fg-yellow-500/20 ring-fg-yellow-500/35" : index === 1 ? "bg-fg-red/15 ring-fg-red/30" : "bg-fg-yellow-500/15 ring-fg-yellow-500/30")} style={{width:width(before)}}/>}
      <span className={cn("relative flex h-4 items-center justify-center overflow-hidden rounded-[5px] bg-background",transition)} style={{width:width(after)}}>
        <span className={cn("absolute inset-0 rounded-[inherit] ring-1 ring-inset",last ? "bg-fg-green-500/15 ring-fg-green-500/35" : "bg-fg-cyan-500/[.09] bg-linear-to-b from-fg-blue-500/[.09] to-transparent ring-fg-blue-500/15 dark:bg-fg-cyan-500/10 dark:from-fg-blue-500/15 dark:ring-fg-blue-400/25")}/>
        {kind === "redact" && affected > 0 && <span className={cn("relative h-2.5 rounded-[3px] bg-fg-violet-400/25 ring-1 ring-fg-violet-400/45 ring-inset", transition)}
          style={{width:(before ? affected/before*100 : 0)+"%"}}/>}
        {!reduced && <span data-sheen className="absolute inset-y-0 -left-[35%] w-[35%] bg-linear-to-r from-transparent via-background/60 to-transparent"/>}
      </span>
    </span>;
  }
  async function allow(id: string, confirm: () => Promise<void>) {
    if (submitted.current.has(id)) return;
    submitted.current.add(id);
    setStates(prev => new Map(prev).set(id, "pending"));
    try {
      await confirm();
      setStates(prev => new Map(prev).set(id, "allowed"));
    } catch {
      submitted.current.delete(id);
      setStates(prev => new Map(prev).set(id, "failed"));
    }
  }
  const tone = selected.kind === "redact" ? "bg-fg-violet-400/15 text-fg-violet-700 dark:text-fg-violet-300" :
    selected.kind === "tool" ? "bg-fg-yellow-500/15 text-fg-yellow-900 dark:text-fg-yellow-300" : "bg-fg-red/10 text-fg-red";
  const meta = "block text-[11px] leading-[15px] text-fg-grey-700";
  const card = "flex min-h-12 items-center gap-2.5 rounded-[9px] bg-background px-3 py-[5px] shadow-xs ring-1 ring-foreground/[.07] dark:bg-foreground/[.035]";
  return <section className={cn("@container w-full min-w-0 max-w-[520px] rounded-[10px] bg-background px-4 pt-3.5 pb-4 text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200 [overflow-wrap:anywhere]",className)}>
    <header className="mb-2.5 flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
      <h3 className={cn("font-medium",labelTracking(title ?? text("护栏漏斗","Guardrails")))}>{title ?? text("护栏漏斗","Guardrails")}</h3>
      {agent && <span className="flex min-w-0 items-center gap-1 rounded-md bg-foreground/[.035] pr-[7px] pl-[3px] text-[11px] text-fg-grey-700">
        <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 place-items-center p-px">
          {Array.from({length:9}, (_,i) => <i key={i} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}} className={cn("size-[3px] rounded-[.5px] bg-foreground",i===6 || i===8 ? "invisible" : !reduced && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")}/>)}
        </span><span className={labelTracking(agent)}>{agent}</span>
      </span>}
      <div className="ml-auto flex flex-wrap items-center gap-2.5 text-[11px] leading-4 text-fg-grey-700">
        {status && <span className="flex items-center gap-1.5"><i aria-hidden className="size-1.5 rounded-full bg-fg-green-500"/>{status}</span>}
        <div role="radiogroup" aria-label={text("时间范围","Time range")} className="flex flex-wrap gap-0.5">
          {ranges.map(item => <button key={item.id} type="button" role="radio" aria-checked={range.id === item.id} tabIndex={range.id === item.id ? 0 : -1} onKeyDown={navigate}
            className={cn("min-h-[22px] cursor-pointer rounded-md px-1.5 leading-[22px] focus-visible:outline-2 hover:bg-foreground/5 focus-visible:outline-accent aria-checked:bg-foreground/10 aria-checked:font-medium aria-checked:text-fg-black pointer-coarse:min-h-9",!reduced && "transition-colors duration-[160ms]")}
            disabled={!item.stages.length} onClick={() => setRangeId(item.id)}>{item.label}</button>)}
        </div>
      </div>
    </header>
    <div ref={graph} className="-mx-2" role="listbox" aria-label={text("护栏阶段","Guardrail stages")}>
      <button type="button" data-stage="in" className={chart} role="option" aria-selected={edge==="in"} tabIndex={edge==="in" ? 0 : -1} onKeyDown={navigate} onClick={()=>setEdge("in")}>
        <span className="flex items-start gap-1.5"><DownloadLinear size={14} className="mt-px shrink-0 text-fg-blue-500"/><span><span className={labelTracking(text("收到请求","Requests"))}>{text("收到请求","Requests")}</span>
          <span className={meta}>{text("进入处理","Came in")}</span></span></span>
        {band(0,range.requests,range.requests)}
        {count(range.requests)}
      </button>
      {rows.map((row,index) => {
        const redact = row.kind==="redact";
        const tool = row.kind==="tool";
        const Icon = redact ? EyeClosedLinear : index > 0 ? ChatRoundLineLinear : ShieldKeyholeBoldDuotone;
        return <button key={row.id} type="button" data-stage={row.id} role="option" aria-selected={!edge && selected.id===row.id} tabIndex={!edge && selected.id===row.id ? 0 : -1} onKeyDown={navigate}
          onClick={()=>{setEdge(undefined);setStageId(row.id);}} className={chart}>
          <span className="flex items-start gap-1.5 pr-1">
            {tool ? <svg aria-hidden className="mt-px size-3.5 shrink-0 text-fg-yellow-700" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round">
              <path d="M10 2a4 4 0 0 0-4 5l-4 4a2 2 0 0 0 3 3l4-4a4 4 0 0 0 5-5l-3 3-3-3 3-3Z"/>
            </svg> : <Icon size={14} className={cn("mt-px shrink-0",redact ? "text-fg-violet-400" : index > 0 ? "text-fg-yellow-700" : "text-fg-red")}/>}
            <span><span className={labelTracking(row.label)}>{row.label}</span><span className={meta}>
              {redact ? text("脱敏","Redacted") : tool ? text("拒绝","Denied") : text("拦截","Blocked")} {row.affected.toLocaleString("en-US")}
            </span></span>
          </span>
          {band(index+1,row.before,row.after,row.kind,row.affected)}
          {count(row.after)}
        </button>;
      })}
      <button type="button" data-stage="out" className={chart} role="option" aria-selected={edge==="out"} tabIndex={edge==="out" ? 0 : -1} onKeyDown={navigate} onClick={()=>setEdge("out")}>
        <span className="flex items-start gap-1.5"><CheckCircleLinear size={14} className="mt-px shrink-0 text-fg-green-700"/>
          <span><span className={labelTracking(text("已送达","Delivered"))}>{text("已送达","Delivered")}</span><span className={cn(meta,"after:content-[attr(data-description)]")} data-description={text("用户已收到","Reached the user")}/></span>
        </span>
        {band(rows.length+1,remaining,remaining)}
        {count(remaining)}
      </button>
    </div>
    <div className="mt-2.5 border-t border-fg-grey-200 pt-[11.5px] text-[11px] leading-[15px] text-fg-grey-700">
      <h4 className="mb-2.5 flex flex-wrap items-center gap-2">
        <span className={cn("text-[13px] leading-5 font-medium text-fg-black",labelTracking(edge ? edgeLabel : selected.label))}>{edge ? edgeLabel : selected.label}</span>
        {edge ? edge==="in" ? text("按渠道","By channel") : text("送达方式","Delivery") : selected.hint ?? text("样例","Samples")}
      </h4>
      <div key={edge ?? selected.id} className={cn("grid min-h-[156px] grid-cols-1 content-start gap-1.5", !reduced && "motion-safe:animate-[forge-change-in_240ms_cubic-bezier(.32,.72,.24,1)]")}>
      {edge ? breakdown?.length ? breakdown.map(item=><div key={item.label} className={cn(card, "flex-col items-stretch justify-center gap-1.5")}>
        <div className="flex items-center gap-1.5">
          <span className="mr-auto min-w-0 truncate"><span className={cn("text-xs font-medium text-fg-black",labelTracking(item.label))}>{item.label}</span>
            {item.detail && <span className="ml-1.5">{item.detail}</span>}</span>
          <span className="text-xs font-medium tabular-nums text-fg-black">{item.count.toLocaleString("en-US")}</span>
          <span className="text-right tabular-nums">{total ? (100*item.count/total).toFixed(1) : "0"}%</span>
        </div>
        <span aria-hidden className="block h-1 overflow-hidden rounded-sm bg-foreground/[.04]">
          <span className={cn("block h-full rounded-sm",edge==="out" ? "bg-fg-green-500/40" : "bg-foreground/25", transition)}
            style={{width: (total ? 100*item.count/total : 0)+"%"}}/>
        </span>
      </div>) : <p>{text("暂无分类数据","No breakdown available")}</p> : !selected.samples.length ? <p>{text("暂无样例","No samples")}</p> : selected.samples.map(sample => {
        const request = selected.kind === "tool" && sample.allowOnce ? onAllowOnce : selected.kind === "block" ? sample.review?.onConfirm : undefined;
        const review = selected.kind === "block" ? sample.review : undefined;
        const key = selected.kind + ":" + sample.id;
        const state = states.get(key);
        return <div key={sample.id} data-sample={sample.id} className={cn(card,"min-w-0 flex-wrap gap-y-1")}>
          <span aria-hidden className="grid size-[22px] shrink-0 place-items-center rounded-[5px] bg-background ring-1 ring-fg-grey-200">{sample.icon ?? <DocumentTextLinear size={14}/>}</span>
          <div className="min-w-0 flex-1 basis-32">
            <code title={sample.summary} className={cn("block leading-[18px] text-fg-black @[370px]:truncate", selected.kind !== "tool" && "font-sans text-xs")}>{summaryText(sample,tone)}</code>
            <p className="mt-0.5 text-xs leading-[18px]">{sample.reason} <span className="ml-1 whitespace-nowrap text-[11px] text-fg-grey-600">{sample.time}</span></p>
          </div>
          {request && (
            state === "allowed" ? <span role="status" className={cn("ml-auto text-xs leading-[18px] text-fg-green-700",labelTracking(review?.accepted ?? text("已放行一次", "Allowed once")))}>{review?.accepted ?? text("已放行一次", "Allowed once")}</span> :
              <button type="button" disabled={state === "pending"} className={cn("ml-auto min-h-6 cursor-pointer rounded-md bg-background px-2 text-xs leading-5 font-medium text-fg-black shadow-xs ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60 pointer-coarse:min-h-9",!reduced && "transition-colors duration-[160ms]",state === "failed" && "text-fg-red-700",labelTracking(state === "pending" ? text("处理中","Pending") : review?.label ?? text("仅放行一次","Allow once")))} onClick={() => allow(key, () => request(sample.id))}>
                {state === "pending" ? text("处理中", "Pending") : state === "failed" ? text("放行失败，重试", "Retry approval") : review?.label ?? text("仅放行一次", "Allow once")}
              </button>
          )}
        </div>;
      })}
      </div>
    </div>
  </section>;
}

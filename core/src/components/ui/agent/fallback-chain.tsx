"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { ClockCircleLinear, ChatRoundLineLinear, ShareLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { formatCost, formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type FallbackAttempt = {
  id: string;
  model: string;
  icon?: ReactNode;
  provider?: string;
  status: "pending" | "running" | "failed" | "success";
  duration?: number;
  cost?: number;
  reason?: string;
  /** Fraction completed by the current attempt, between 0 and 1. */
  progress?: number;
};
export type FallbackChainProps = {
  title: ReactNode;
  attempts: FallbackAttempt[];
  response?: ReactNode;
  responseTokens?: number;
  collapseResponse?: boolean;
  /** Optional common time scale for comparing elapsed durations instead of progress. */
  durationScaleMs?: number;
  route?: string;
  request?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

export function FallbackChain({ title, attempts, response, responseTokens, collapseResponse, durationScaleMs, request, route, motion, locale = "zh", className }: FallbackChainProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const first = attempts.findIndex(a => a.status !== "failed");
  const current = attempts[first];
  const success = current?.status === "success";
  const exhausted = first < 0 && attempts.length > 0;
  const count = first < 0 ? attempts.length : current.status === "pending" ? first : first + 1;
  const tried = attempts.slice(0, count);
  const elapsed = tried.reduce((sum, a) => sum + (a.duration ?? 0), 0);
  const cost = tried.reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const result = success ? text("已响应", "Answered") : exhausted ? text("全部失败", "Exhausted") : text("等待中", "Waiting");
  const tokens = success && responseTokens != null ? responseTokens + " tokens" : undefined;
  const trying = current?.status === "running";
  const [responseOpen, showResponse] = useState(false);
  const uid = useId();
  const [active, select] = useState<string | null>();
  const selected = attempts.findIndex(a => a.id === active);
  const reduced = useReducedMotion(motion);
  const duration = (ms: number) => ms < 1000 ? Math.round(ms) + "ms" : formatDuration(ms,locale);
  const money = (value: number) => value === 0 ? "$0" : value > 0 && value < .0001 ? "<$0.0001" : formatCost(value);
  const [peek, setPeek] = useState<number>();
  const tipId = uid + "-preview";
  useEffect(() => {
    if (peek == null) return;
    const hide = (e: KeyboardEvent) => { if (e.key === "Escape") setPeek(undefined); };
    document.addEventListener("keydown", hide);
    return () => document.removeEventListener("keydown", hide);
  }, [peek]);
  function hover(index: number) {
    return {
      onMouseEnter: () => setPeek(index),
      onMouseLeave: () => setPeek(undefined),
      onFocus: () => setPeek(index),
      onBlur: () => setPeek(undefined),
    };
  }
  function tooltip(index: number) {
    if (peek !== index || active !== undefined) return null;
    const input = index === -1;
    const output = index === attempts.length;
    const a = attempts[index];
    const quote = input ? request : output && success ? response : undefined;
    const rows = a ? [
      [text("尝试顺序","Attempt"), (index+1) + " / " + attempts.length],
      [text("状态","Status"),status(index)],
      [text("耗时","Time"),index < count ? duration(a.duration ?? 0) : "–"],
      [text("费用","Cost"),index < count ? money(a.cost ?? 0) : "–"],
    ] : [
      [text("路由","Route"), route ?? text("自动路由","Auto")],
      [text("尝试","Attempts"), count + " / " + attempts.length],
      [text("总耗时","Total time"), duration(elapsed)],
      [text("总费用","Total cost"), money(cost)],
    ];
    return <div role="tooltip" id={tipId} className={cn("absolute z-10 w-[280px] max-w-[calc(100cqw-32px)] pt-1 text-left text-xs leading-4 wrap-anywhere motion-safe:animate-[forge-comment-in_200ms_ease-out]",
      input ? "left-0" : output ? "right-0" : "left-1/2 -translate-x-1/2",
      !input && index >= attempts.length/2 ? "bottom-full pb-1" : "top-full")}>
      <div className="grid gap-2.5 rounded-xl bg-background p-3 shadow-lg ring-1 ring-fg-grey-200">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-lg ring-1 ring-fg-grey-200">{input ? <ShareLinear size={15}/> : output ? <ChatRoundLineLinear size={15}/> : a.icon ?? a.model.slice(0,1)}</span>
          <div><div className="text-[12.5px] font-medium leading-[17px]">{input ? text("请求","Request") : output ? text("响应","Response") : a.model}</div>
            <div className="text-[11.5px] leading-4 text-fg-grey-700">{input ? title : output ? result : a.provider}</div></div>
        </div>
        {quote != null && <div className="rounded-lg bg-fg-grey-100 px-2.5 py-2 leading-[18px]">{quote}</div>}
        <dl className="grid gap-[5px] border-t border-fg-grey-200 pt-2.5 tabular-nums">
          {rows.map(([label,value]) => <div key={label} className="flex justify-between gap-3">
            <dt className={cn("shrink-0 text-fg-grey-700",labelTracking(label))}>{label}</dt><dd className="text-right">{value}</dd>
          </div>)}
        </dl>
      </div>
    </div>;
  }
  function status(i: number) {
    if (i >= count) return success ? text("已跳过", "Skipped") : trying && i === count ? text("下一项", "Up next") : text("等待中", "Waiting");
    const attempt = attempts[i];
    if (attempt.status === "failed") return attempt.reason || text("失败", "Failed");
    return attempt.status === "success" ? tokens ? result + " · " + tokens : result : text("尝试中…", "Trying…");
  }
  const endpoint = (input: boolean) => <div className={cn("flex min-h-[52px] min-w-0 items-center gap-2 rounded-[10px] bg-background px-2 shadow-sm ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-[opacity,box-shadow] motion-safe:duration-[400ms]",
    !input && !success && !exhausted && "opacity-70", input && active === null && "ring-foreground")}>
    <span aria-hidden="true" className={cn("grid size-6 shrink-0 place-items-center rounded-md", input ? "bg-fg-grey-100" : "shadow-sm ring-1 ring-fg-grey-200")}>
      {input ? <ShareLinear size={15} /> : <ChatRoundLineLinear size={15} />}
    </span>
    <div className="min-w-0">
      <div className={cn("text-[12.5px] font-medium leading-[17px]",locale === "zh" && "tracking-[.04em]")}>{input ? text("请求","Request") : text("响应","Response")}</div>
      <div role={input ? undefined : "status"} className={cn("truncate text-xs text-fg-grey-700",input && "font-mono text-[10px] leading-[15px] tracking-tight",!input && exhausted && "text-fg-red",!input && success && "text-fg-green-700")} title={input ? route : result}>
        {input ? route ?? text("自动路由","Auto") : tokens ?? result}
      </div>
    </div>
  </div>;
  const totalMotion = trying && !reduced && "bg-[linear-gradient(110deg,currentColor_40%,var(--fg-grey-600)_50%,currentColor_60%)] bg-[length:200%_100%] bg-clip-text [-webkit-text-fill-color:transparent] motion-safe:animate-[forge-shimmer_2600ms_ease-in-out_infinite] forced-colors:[-webkit-text-fill-color:currentColor]";
  return <section className={cn("forge-surface-card @container w-full max-w-[740px] text-[13px] leading-5 text-foreground", className)}
    data-motion={motion} data-fallback-chain={success ? "success" : exhausted ? "exhausted" : current?.status ?? "pending"}
    onKeyDown={e => { if (e.key === "Escape" && (active !== undefined || peek !== undefined || responseOpen)) { e.stopPropagation(); select(undefined); setPeek(undefined); showResponse(false); } }}>
    <header className="mb-2.5 flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1 px-0.5 text-xs tabular-nums">
      <h3 className={cn("mr-auto text-[13px] font-medium",labelTracking(title))}>{title}</h3>
      <span key={result + count} className={cn("flex items-center gap-1.5 text-fg-grey-700 motion-safe:animate-[forge-delegate-in_300ms_cubic-bezier(.22,1,.36,1)]",success && "text-fg-green-700", exhausted && "text-fg-red", !trying && labelTracking(result))}>
        <span className={cn("size-1.5 rounded-full bg-foreground",success && "bg-fg-green-600", exhausted && "bg-fg-red",trying && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />
        {trying ? text("尝试", "Attempt") + " " + count + " / " + attempts.length : result}
      </span>
      <span className={cn("flex items-center gap-1 border-x border-fg-grey-200 px-3",totalMotion)}><ClockCircleLinear size={12} className="text-fg-grey-700"/>{duration(elapsed)}</span>
      <span className={cn(totalMotion)}>{money(cost)}</span>
    </header>
    <div className="grid min-w-0 grid-cols-1 items-center gap-y-2 rounded-xl border border-fg-grey-200 bg-fg-grey-50/60 p-3 shadow-sm @[620px]:grid-cols-[19.77%_60.46%_19.77%] @[620px]:px-[15px] @[620px]:py-[21px]"
      style={{ backgroundImage:"radial-gradient(var(--fg-grey-200) .8px,transparent 1.1px)", backgroundPosition:"-6px -6px", backgroundSize:"12px 12px" }}>
      <div className="relative min-w-0" {...hover(-1)}>
        {request != null ? <button aria-describedby={peek === -1 && active === undefined ? tipId : undefined} data-fallback-request type="button" aria-expanded={active === null} aria-controls={uid} className="w-full min-w-0 cursor-pointer rounded-[10px] text-left focus-visible:outline-2 focus-visible:outline-accent" onClick={() => { setPeek(undefined); select(active === null ? undefined : null); }}>{endpoint(true)}</button> : endpoint(true)}
        {tooltip(-1)}
      </div>
      <div className="relative min-w-0 @[620px]:px-[11.215%]">
        <svg aria-hidden viewBox={`0 0 428 ${Math.max(60,attempts.length*70-10)}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 hidden size-full @[620px]:block">
          {attempts.map((a, i) => {
            const y = i * 70 + 30;
            const center = (attempts.length * 70 - 10) / 2;
            const failed = i < count && a.status === "failed";
            const answered = i === first && success;
            const running = i === first && trying;
            const link = `M0 ${center} C24 ${center} 24 ${y} 48 ${y}`;
            return <g key={a.id} fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.25">
              <path d={link} className="text-fg-grey-200" />
              {(running || answered || failed) && <path d={link} pathLength="1"
                strokeDasharray={failed ? ".025 .04" : "1"}
                className={cn(failed ? "text-fg-red/70" : answered ? "text-fg-green-600" : "text-foreground",
                  running && !reduced && "motion-safe:animate-[forge-check-draw_600ms_cubic-bezier(.22,1,.36,1)]")} />}
              {running && !reduced && <path d={link} className="text-fg-grey-400 motion-safe:animate-[forge-tabs-content-in_400ms_ease_300ms_backwards]" pathLength="1" strokeWidth=".8" strokeDasharray=".18 1">
                <animate attributeName="stroke-dashoffset" from=".18" to="-1" dur="900ms" repeatCount="indefinite" />
              </path>}
              <path d={`M380 ${y} C404 ${y} 404 ${center} 428 ${center}`} pathLength="1"
                strokeDasharray={answered ? "1" : undefined} className={cn(answered ? "text-fg-green-600" : "text-fg-grey-200",
                  answered && !reduced && "motion-safe:animate-[forge-check-draw_600ms_cubic-bezier(.22,1,.36,1)]")} />
            </g>;
          })}
        </svg>
        <ol className="space-y-2.5">
          {attempts.map((a, i) => {
            const state = i < count ? a.status : "pending";
            const fraction = durationScaleMs && durationScaleMs > 0 && a.duration != null
              ? a.duration / durationScaleMs : state === "running" ? a.progress ?? 0.3 : 1;
            const progress = state === "pending" ? 0 : Math.max(0, Math.min(fraction, 1));
            return <li key={a.id} className="relative" {...hover(i)}>
              <button type="button" data-fallback-attempt={i} aria-describedby={peek === i && active === undefined ? tipId : undefined} data-state={state} aria-expanded={selected === i} aria-controls={uid} onClick={() => { setPeek(undefined); select(selected === i ? undefined : a.id); }}
                className={cn("grid h-[60px] w-full cursor-pointer grid-cols-[26px_minmax(0,1fr)_auto] grid-rows-[17px_16px_5px] items-center gap-x-2.5 gap-y-0.5 rounded-[10px] bg-background py-[9px] pr-3 pl-2.5 text-left shadow-sm ring-1 ring-inset ring-fg-grey-200 hover:ring-fg-grey-400 focus-visible:outline-2 focus-visible:outline-accent motion-safe:transition-[opacity,box-shadow] motion-safe:duration-[400ms]",
                  state === "pending" && selected !== i && "opacity-65 hover:opacity-100 focus-visible:opacity-100", state === "running" && "ring-foreground/40 shadow-md", state === "success" && "ring-fg-green-300", selected === i && "ring-foreground")}>
                <span aria-hidden="true" className="relative row-span-3 grid size-[26px] place-items-center rounded-lg bg-background font-medium shadow-sm ring-1 ring-fg-grey-200">
                  {a.icon ?? a.model.slice(0,1)}
                  <span className={cn("absolute -right-[5px] -bottom-1 grid size-[13px] place-items-center rounded-full bg-background text-[9px] leading-[13px] text-fg-grey-700 ring-1 ring-fg-grey-200 motion-safe:transition-colors motion-safe:duration-300",
                    state === "running" && "bg-foreground text-background", state === "failed" && "bg-fg-red text-white", state === "success" && "bg-fg-green-600 text-white")}>{i+1}</span>
                </span>
                <span className="flex min-w-0 items-baseline gap-1.5" title={[a.model,a.provider].join(" ")}>
                  <span className="truncate text-[12.5px] leading-[17px] font-medium">{a.model}</span>
                  {a.provider && <span className="hidden truncate text-[11px] leading-4 text-fg-grey-700 @[340px]:block">{a.provider}</span>}
                </span>
                <span className="text-right text-[11.5px] leading-4 tabular-nums">{i < count ? duration(a.duration ?? 0) : "–"}</span>
                <span key={state} title={status(i)} className={cn("truncate text-[11.5px] leading-4 text-fg-grey-700 motion-safe:animate-[forge-delegate-in_300ms_cubic-bezier(.22,1,.36,1)]", state === "failed" && "text-fg-red", state === "success" && "text-fg-green-700",state === "running" && "text-foreground",labelTracking(status(i)))}>{status(i)}</span>
                <span className="text-right text-[11.5px] leading-4 text-fg-grey-700 tabular-nums">{i < count && money(a.cost ?? 0)}</span>
                <span aria-hidden="true" className="col-span-2 mt-[3px] h-[5px] bg-fg-grey-100" style={{maskImage:"repeating-linear-gradient(90deg,black 0 5px,transparent 5px 7px)"}}>
                  <span className={cn("block h-full bg-foreground motion-safe:transition-[width,background-color] motion-safe:duration-[220ms]",state === "failed" && "bg-fg-red/60", state === "success" && "bg-fg-green-500",state === "running" && "motion-safe:animate-[forge-pulse-dot_700ms_ease-in-out_infinite]")} style={{ width: progress * 100 + "%" }} />
                </span>
              </button>
              {tooltip(i)}
            </li>;
          })}
        </ol>
      </div>
      <div className="relative min-w-0" {...hover(attempts.length)} tabIndex={collapseResponse && success && response != null ? undefined : 0} aria-describedby={peek === attempts.length && active === undefined ? tipId : undefined}>
        {collapseResponse && success && response != null ?
          <button type="button" className="w-full cursor-pointer rounded-[10px] text-left focus-visible:outline-2 focus-visible:outline-accent" aria-controls={uid + "-answer"} aria-expanded={responseOpen}
            onClick={() => { setPeek(undefined); showResponse(!responseOpen); }}>{endpoint(false)}</button>
          : endpoint(false)}
        {tooltip(attempts.length)}
      </div>
    </div>
    <div id={uid} hidden={active === null ? request == null : selected < 0} className="mt-2 rounded-lg border border-fg-grey-200 p-3 text-[13px] leading-5 wrap-anywhere motion-safe:animate-[forge-comment-in_180ms_ease-out]">
      {active === null ? request : selected >= 0 && <>
        <p className="font-medium">{attempts[selected].model}{attempts[selected].provider && " · " + attempts[selected].provider}</p>
        <p className={cn("mt-0.5 text-xs leading-[18px]",selected < count && attempts[selected].status === "failed" && "text-fg-red")}>{status(selected)}</p>
      </>}
    </div>
    {success && response != null && <div id={uid + "-answer"} hidden={collapseResponse && !responseOpen} className="mt-3 rounded-lg bg-fg-grey-50 p-3 text-[13px] leading-5 wrap-anywhere motion-safe:animate-[forge-comment-in_240ms_ease-out]">{response}</div>}
  </section>;
}

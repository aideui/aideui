"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { BoxLinear, CheckCircleLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

const easing = "cubic-bezier(.32,.72,.24,1)";

function Sweep() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const sweep = ref.current?.animate?.([{transform:"translateX(-60px)"},{transform:"translateX(900px)"}], {duration:1500,iterations:Infinity});
    const glow = ref.current?.parentElement?.animate?.([{opacity:.45},{opacity:1}], {duration:1100,iterations:Infinity,direction:"alternate",easing:"ease-in-out"});
    return () => { sweep?.cancel(); glow?.cancel(); };
  }, []);
  return <span ref={ref} className="block h-full w-[60px] bg-linear-to-r from-transparent via-background/80 to-transparent"/>;
}

export type ParallelAttempt = {
  id: string;
  model: string;
  icon?: ReactNode;
  elapsedSeconds?: number;
  strategy: string;
  status: string;
  progress: number;
  cost: number;
  score?: number;
  failed?: boolean;
};

export type ParallelAttemptsProps = {
  task: ReactNode;
  attempts: ParallelAttempt[];
  selected?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ParallelAttempts({ task, attempts, selected, onSelect, currency = "USD", locale = "zh", motion = "auto", className }: ParallelAttemptsProps) {
  const reduced = useReducedMotion(motion);
  const fade = !reduced && "motion-safe:animate-[forge-ledger-fade_320ms_ease]";
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const format = new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "narrowSymbol" });
  const cost = (n: number) => Number.isFinite(n) ? Math.max(0, n) : 0;
  const complete = attempts.filter(a => !a.failed && Number.isFinite(a.progress) && a.progress >= 100 && Number.isFinite(a.score));
  const settled = complete.length + attempts.filter(a => a.failed).length;
  const done = settled === attempts.length;
  const best = done ? complete.sort((a, b) => b.score! - a.score!)[0] : undefined;
  const panel = useRef<HTMLOListElement>(null);
  const badge = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (reduced || !panel.current) return;
    const animations = Array.from(panel.current.children, (row,i) => row.animate?.(
      [{opacity:0, transform:"translateY(4px)"},{opacity:1,transform:"none"}],
      {duration:420,delay:i*70,easing,fill:"backwards"}));
    return () => animations.forEach(a => a?.cancel());
  }, [reduced]);
  useEffect(() => {
    if (reduced) return;
    const animation = badge.current?.animate?.([
      {opacity:0, transform:"scale(.8)",easing},
      {opacity:1, transform:"scale(1.06)",offset:.6,easing},
      {opacity:1, transform:"scale(1)"},
    ], {duration:420});
    return () => animation?.cancel();
  }, [best?.id, reduced]);
  return <section className={cn("forge-surface-card @container w-full max-w-[720px] text-[13px] leading-5 text-fg-black", className)}>
    <header className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1">
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        <rect x="2" y="2" width="9" height="2.5" rx="1"/><rect x="2" y="6.75" width="12" height="2.5" rx="1" opacity=".55"/><rect x="2" y="11.5" width="6" height="2.5" rx="1" opacity=".25"/>
      </svg>
      <h3 className="font-medium">{text("并行尝试","Best of")} {attempts.length}</h3>
      <span className={cn("min-w-0 flex-auto text-fg-grey-700",labelTracking(task))}>{task}</span>
      <span role="status" className="ml-auto flex gap-3 text-xs font-medium tabular-nums">
        <span className="text-fg-grey-700">{settled}/{attempts.length} {text("已结束","done")}</span>
        {format.format(attempts.reduce((n,a)=>n+cost(a.cost),0))}
      </span>
    </header>
    <ol ref={panel} className="grid gap-2 py-1">
      {attempts.map(attempt=>{
        const progress = Number.isFinite(attempt.progress) ? Math.min(100, Math.max(0,attempt.progress)) : 0;
        const scored = complete.includes(attempt);
        const chosen = scored && selected === attempt.id;
        const elapsed = Math.floor(cost(attempt.elapsedSeconds ?? 0));
        const time = attempt.elapsedSeconds === undefined ? "" : Math.floor(elapsed/60)+":"+String(elapsed%60).padStart(2,"0")+" · ";
        const running = !attempt.failed && progress < 100;
        const phase = attempt.failed ? "failed" : scored ? "scored" : "pending";
        return <li key={attempt.id} className={cn(
          "group grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2 rounded-[10px] bg-background py-3 pr-4 pl-3 shadow-sm ring-1 ring-fg-black/5 @[36rem]:grid-cols-[28px_minmax(0,1fr)_35%_96px]",
          chosen && "ring-fg-green-500",done && selected && !chosen && !attempt.failed && "opacity-60 hover:opacity-100 focus-within:opacity-100",
          !reduced && "transition-[opacity,box-shadow] duration-[320ms]")}>
          <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-background shadow-sm ring-1 ring-fg-black/10">{attempt.icon ?? <BoxLinear size={16}/>}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-x-1.5 @[36rem]:flex-nowrap">
              <strong className="min-w-0 truncate font-medium" title={attempt.model}>{attempt.model}</strong>
              <span title={attempt.strategy} className={cn("min-w-0 text-fg-grey-600 @[36rem]:truncate",labelTracking(attempt.strategy))}>· {attempt.strategy}</span>
            </div>
            <p key={phase} title={attempt.status} className={cn("mt-0.5 text-xs leading-[18px] @[36rem]:truncate",fade,labelTracking(attempt.status),attempt.failed?"text-fg-red":scored?"text-fg-grey-700":"text-fg-black")}>{attempt.status}</p>
          </div>
          <div role="progressbar" aria-label={attempt.model} aria-valuenow={progress} className="order-last col-span-full h-2 overflow-hidden rounded bg-fg-grey-100 @[36rem]:order-none @[36rem]:col-span-1">
            <div className={cn("h-full overflow-hidden rounded",attempt.failed?"bg-fg-red/20":scored?"bg-fg-green-500/20":"bg-foreground/25",!reduced && "transition-[width,background-color] duration-[600ms,400ms] ease-[cubic-bezier(.32,.72,.24,1),ease]")} style={{width:progress+"%"}}>
              {running && !reduced && <Sweep/>}
            </div>
          </div>
          <div className="grid justify-items-end gap-0.5 tabular-nums">
            <span key={phase} className={cn("flex items-center gap-1.5 font-medium",fade,attempt.failed?"text-fg-red":running && "text-fg-grey-700")}>
              {best===attempt && <span ref={badge} className="text-xs text-fg-green-700">{text("最高分","Best")}</span>}
              {attempt.failed?text("失败","Failed"):scored?attempt.score:Math.round(progress)+"%"}
            </span>
            <div className="relative min-w-fit text-xs text-fg-grey-700">
              <span className={cn("block leading-[18px]",chosen && onSelect && "@[36rem]:invisible",done && scored && onSelect && "@[36rem]:group-focus-within:invisible @[36rem]:group-hover:invisible")}>{time}{format.format(cost(attempt.cost))}</span>
              {done && scored && onSelect && <button type="button" aria-pressed={chosen} aria-label={(chosen?text("已采用","Selected"):text("采用此方案","Use this one"))+" · "+attempt.model+" · "+attempt.score} title={time+format.format(cost(attempt.cost))} onClick={()=>onSelect(attempt.id)}
                className="flex min-h-6 cursor-pointer items-center justify-end gap-1 rounded-md text-fg-black hover:underline focus-visible:outline-2 @[36rem]:absolute @[36rem]:-bottom-1 @[36rem]:right-0 @[36rem]:w-max @[36rem]:bg-background @[36rem]:px-1 [@media(hover:hover)]:@[36rem]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 aria-pressed:opacity-100 aria-pressed:text-fg-green-700">
                {chosen && <CheckCircleLinear size={14}/>}{chosen?text("已采用","Selected"):text("采用此方案","Use this one")}
              </button>}
            </div>
          </div>
        </li>;
      })}
    </ol>
  </section>;
}

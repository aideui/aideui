"use client";

import type { ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";

export type InferenceStage = {
  id: string;
  kind: "load" | "tokenize" | "prefill" | "cache" | "decode" | "stream";
  start: number;
  end?: number;
  detail?: string;
};
export type InferenceTraceProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  stages: InferenceStage[];
  elapsed: number;
  firstToken?: number;
  tokens: number;
  /** Measured throughput. If omitted, calculate the average after the first token. */
  tokensPerSecond?: number;
  duration?: number;
  finished?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const marks = {
  load: "M4 4h8v8H4z M6 2v2m4-2v2m-4 8v2m4-2v2M2 6h2m-2 4h2m8-4h2m-2 4h2",
  tokenize: "M3 4h10M8 4v9m-2 0h4",
  prefill: "M2 8h7M6 5l3 3-3 3m6-8v10",
  cache: "M3 4c0-2.7 10-2.7 10 0S3 6.7 3 4ZM3 4v8c0 2.7 10 2.7 10 0V4M3 8c0 2.7 10 2.7 10 0",
  decode: "M2 4h6M2 7h10M2 10h10M2 13h5",
  stream: "M1.5 9Q3 5 5 8t4 0q2-3 4 0l1 1",
  speed: "M3 12a6 6 0 1 1 10 0M8 10l3-4",
};

function TraceMark({ kind }: { kind: keyof typeof marks }) {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
    <path d={marks[kind]}/>
  </svg>;
}

const colors = {
  load:"bg-fg-yellow-600 dark:bg-fg-yellow-400", tokenize:"bg-foreground/35", prefill:"bg-fg-blue-500 dark:bg-fg-blue-400",
  cache:"bg-fg-blue-400/30 dark:bg-fg-blue-400/40", decode:"bg-[repeating-linear-gradient(to_right,var(--fg-green-400)_0_3px,transparent_3px_4px)]", stream:"bg-fg-green-400/50",
};
const columns = "grid grid-cols-[minmax(0,1fr)_40%_56px] items-center gap-1 @[460px]:grid-cols-[168px_minmax(0,1fr)_58px] @[460px]:gap-3";
const ticks = [0,1,2,3];
function durationLabel(ms:number, tick = false) {
  const seconds = (ms/1000).toFixed(2);
  return ms < 1000 ? Math.round(ms)+" ms" : (tick ? Number(seconds) : seconds)+" s";
}

export function InferenceTrace({ title, subtitle, icon, stages, elapsed, firstToken, tokens, tokensPerSecond, duration, finished, motion, locale = "zh", className }: InferenceTraceProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const labels = {
    load: text("加载权重", "Load weights"), tokenize: text("分词", "Tokenize"), prefill: text("预填充", "Prefill"),
    cache: text("KV 缓存", "KV cache"), decode: text("解码", "Decode"), stream: text("流式输出", "Stream"),
  };
  const now = Math.max(0, elapsed);
  const scale = Math.max(1, now, duration ?? 0);
  const first = firstToken !== undefined && firstToken >= 0 && firstToken <= now ? firstToken : undefined;
  const generated = first === undefined ? 0 : Math.max(0, Math.floor(tokens));
  const decodeEnd = Math.min(now, stages.find(s => s.kind === "decode")?.end ?? now);
  const rate = first !== undefined && decodeEnd > first && generated > 1
    ? tokensPerSecond != null && Number.isFinite(tokensPerSecond) && tokensPerSecond >= 0
      ? tokensPerSecond.toFixed(1)
      : Number(((generated - 1) * 1000 / (decodeEnd - first)).toFixed(1))
    : undefined;
  const state = finished ? text("已完成", "Done") : text("生成中","Generating");
  return <section aria-label={text("推理追踪", "Inference trace")} className={cn("@container flex w-full min-w-0 max-w-[580px] flex-col gap-4 rounded-[14px] bg-background p-4 text-[13px] leading-5 text-fg-black tabular-nums shadow-xs ring-1 ring-fg-grey-200",className)}>
    <header className={cn("flex min-h-8 flex-wrap items-center gap-x-2.5 gap-y-1.5", !reduced && "motion-safe:animate-[forge-change-in_420ms_cubic-bezier(.32,.72,.24,1)_both]")}>
      <span aria-hidden className="grid size-[30px] shrink-0 place-items-center rounded-lg shadow-xs ring-1 ring-fg-grey-200">{icon ?? <TraceMark kind="load"/>}</span>
      <div className="mr-auto min-w-0 leading-4">
        <h3 className={cn("font-medium wrap-anywhere", labelTracking(title))}>{title}</h3>
        {subtitle && <div className="text-xs leading-4 text-fg-grey-700 wrap-anywhere">{subtitle}</div>}
      </div>
      <div className="flex min-h-6 items-center gap-1 rounded-[7px] bg-foreground/[.04] px-2 text-xs leading-5 whitespace-nowrap">
        <span aria-hidden className={cn("mr-1 size-3 rounded-full",finished ? "bg-fg-green-500" : "border-[1.5px] border-foreground/15 border-t-foreground", !finished && !reduced && "motion-safe:animate-[forge-spin_900ms_linear_infinite]")}/>
        <span role="status" className={labelTracking(state)}>{state}</span>{durationLabel(now)}
      </div>
    </header>
    <div className="my-1 min-w-0">
      <div className={columns} aria-hidden="true">
        <span/><div className="relative mb-0.5 h-[18px] text-[11px] leading-[18px] text-fg-grey-700">{ticks.map(i=>
          <span key={i} className={cn("absolute whitespace-nowrap",i===3 ? "-translate-x-full" : i!==0 && "-translate-x-1/2")} style={{left:100*i/3+"%"}}>
            {i ? durationLabel(i*scale/3,true) : 0}
          </span>)}</div>
      </div>
      {stages.map((s,index)=>{
        const started = s.start<=now;
        const time = Math.max(0,Math.min(now,s.end ?? now)-s.start);
        const running = started && !finished && (s.end==null || s.end>now);
        const description = started ? text("开始于 ","Started at ")+durationLabel(s.start)+" · "+(running ? text("运行中","Running") : text("完成","Done")) : text("等待中","Waiting");
        return <div key={s.id} data-stage={s.kind} style={{animationDelay:80+index*60+"ms"}} data-state={!started ? "waiting" : running ? "running" : "done"} className={cn(columns,"min-h-11 @[460px]:min-h-[34px]",!reduced && "motion-safe:animate-[forge-change-in_420ms_cubic-bezier(.32,.72,.24,1)_both]")} title={description}>
          <div className={cn("min-w-0 items-center gap-2 @[460px]:flex", !started && "text-fg-grey-600",!reduced && "transition-colors duration-[160ms]")}>
            <span className="hidden shrink-0 text-fg-grey-700 @[460px]:block"><TraceMark kind={s.kind}/></span>
            <span className={cn("shrink-0", labelTracking(labels[s.kind]))}>{labels[s.kind]}</span>
            {s.detail && <span className={cn("mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700 @[460px]:mt-0 @[460px]:leading-5", !started && "opacity-80", labelTracking(s.detail))} title={s.detail}>{s.detail}</span>}
          </div>
          <div aria-hidden="true" className="relative h-full">
            {ticks.slice(1).map(i=><span key={i} className="absolute inset-y-0 border-l border-foreground/[.06]" style={{left:i*100/3+"%"}}/>)}
            <span data-bar={started && time > 0 ? s.kind : undefined}
              className={cn("absolute top-1/2 h-2.5 origin-left -translate-y-1/2 overflow-hidden rounded-[3px]", colors[s.kind],
                !reduced && "transition-[width] duration-[160ms] ease-linear motion-safe:animate-[forge-meter-fill_600ms_cubic-bezier(.32,.72,.24,1)_both]")}
              style={{left:Math.min(100,100*s.start/scale)+"%",width:100*time/scale+"%",minWidth:time>0 ? "2px" : 0,animationDelay:160+index*60+"ms"}}>
              {running && !reduced && <>
                <span className="absolute inset-0 bg-linear-to-r from-transparent via-background/20 to-transparent bg-size-[220%_100%] motion-safe:animate-[forge-loading-sheen_1500ms_linear_infinite]" />
                <span className="absolute inset-y-0 right-0 w-0.5 bg-background/70 motion-safe:animate-[forge-ledger-fade_900ms_ease-in-out_infinite_alternate]"/>
              </>}
            </span>
            {first != null && <span data-first-token aria-hidden className={cn("absolute inset-y-0 border-l border-dashed border-fg-blue-500/70 dark:border-fg-blue-400/70", !reduced && "motion-safe:animate-[forge-ledger-fade_320ms_ease]")} style={{left:100*first/scale+"%"}}/>}
          </div>
          <span className={cn("text-right text-xs leading-5 whitespace-nowrap", !running && "text-fg-grey-700")}>{started ? durationLabel(time) : "—"}<span className="sr-only"> · {description}</span></span>
        </div>;
      })}
    </div>
    <dl style={{animationDelay:"300ms"}} className={cn("flex min-h-[42px] flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-foreground/[.04] px-3.5 py-2 @[460px]:gap-x-4",!reduced && "motion-safe:animate-[forge-change-in_420ms_cubic-bezier(.32,.72,.24,1)_both]")}>
      <div className="mr-auto flex flex-wrap items-center gap-1.5">
        <dt className="flex items-center gap-2 text-fg-grey-700"><i aria-hidden className="ml-1 h-3 border-l-2 border-dashed border-fg-blue-500/80 dark:border-fg-blue-400/80"/>{text("首个 Token","First token")}<span className="sr-only"> (ms)</span></dt>
        <dd key={String(first)} className={cn("whitespace-nowrap", first!=null && !reduced && "motion-safe:animate-[forge-recap-arrive_360ms_cubic-bezier(.32,.72,.24,1)]")}>{first==null ? "—" : <><span className="sr-only">{first.toLocaleString(locale)}</span><span aria-hidden>{durationLabel(first)}</span></>}</dd>
      </div>
      <div className="flex items-center gap-1.5 whitespace-nowrap">
        <dt className="text-fg-grey-700"><TraceMark kind="speed"/><span className="sr-only">tok/s</span></dt>
        <dd>{rate==null ? "—" : <><span className="sr-only">{rate}</span><span aria-hidden>{rate} <span className="text-fg-grey-700">tok/s</span></span></>}</dd>
      </div>
      <div className="flex items-center gap-1.5 whitespace-nowrap"><dt className="text-fg-grey-700">Tokens</dt><dd>{generated.toLocaleString(locale)}</dd></div>
    </dl>
  </section>;
}

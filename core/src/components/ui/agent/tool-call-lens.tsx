"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowRightUpLinear, CheckCircleLinear, ClockCircleLinear, InfoCircleLinear, RoundTransferHorizontalLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { lensDuration, lensStats, lensWindow, type LensCall, type LensPeriod } from "../../../internal/tool-call-lens";
import { lensRangeLabel, ToolCallLensPlot } from "../../../internal/tool-call-lens-plot";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type { LensCall, LensPeriod } from "../../../internal/tool-call-lens";

export type ToolCallLensProps = {
  /** Calls include the prior period when a comparison is desired. */
  calls: readonly LensCall[];
  /** Exclusive end of the displayed interval in UTC epoch milliseconds. */
  end: number;
  title?: ReactNode;
  agent?: string;
  defaultPeriod?: LensPeriod;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const periods: LensPeriod[] = ["24h", "7d", "30d"];
const outcomes = ["ok", "slow", "error"] as const;
const icons = [CheckCircleLinear, ClockCircleLinear, InfoCircleLinear];
const statIcons = [RoundTransferHorizontalLinear, ClockCircleLinear, InfoCircleLinear];

function Mark({ active = false }: { active?: boolean }) {
  const grid = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!active || !grid.current?.animate || grid.current.closest("[inert]")) return;
    const pixels = Array.from(grid.current.querySelectorAll("i[data-on]"), pixel =>
      pixel.animate([{opacity:1,easing:"ease-in-out"},{opacity:0.2,easing:"ease-in-out"},{opacity:1}], {
        duration:1200, iterations:Infinity, delay:Number(pixel.getAttribute("data-on")) * 120,
      }));
    return () => pixels.forEach(pixel => pixel.cancel());
  }, [active]);
  return <span ref={grid} aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px] p-[1.5px]">
    {[1,1,1,1,0,1,0,0,0].map((on,i) => <i key={i} data-on={on ? i%3+Math.floor(i/3) : undefined} className={on ? "rounded-[0.5px] bg-foreground" : ""}/>)}
  </span>;
}

function Metric({ name, value, reduced }: { name: string; value: number; reduced: boolean }) {
  const digits = String(value);
  return <span data-metric={name} data-value={value} className="inline-flex tabular-nums">
    {reduced || !Number.isInteger(value) ? digits : <>
      <span className="sr-only">{digits}</span>
      {Array.from(digits, (digit,i) => <span key={digits.length-i} aria-hidden className="inline-block h-[1lh] overflow-hidden">
        <span className="flex flex-col transition-transform duration-[420ms] ease-[cubic-bezier(.32,.72,.24,1)]" style={{transform:"translateY(-"+Number(digit)*10+"%)"}}>
          {Array.from("0123456789", n => <span key={n}>{n}</span>)}
        </span>
      </span>)}
    </>}
  </span>;
}

export function ToolCallLens({calls,end,title,agent,defaultPeriod="7d",motion,locale="zh",className}: ToolCallLensProps) {
  const [period, setPeriod] = useState(defaultPeriod);
  const [status, setStatus] = useState<LensCall["status"] | null>(null);
  const [range, select] = useState<[number,number] | null>(null);
  const reduced = useReducedMotion(motion);
  const text = (zh:string,en:string) => pick(locale,zh,en);
  const duration = lensDuration(period);
  const start = end-duration;
  const selection = range && range[0]>=start && range[1]<=end ? range : null;
  const series = useMemo(()=>lensWindow(calls,start,end),[calls,start,end]);
  const previous = useMemo(()=>{
    const prior = lensWindow(calls,start-duration,start);
    return lensStats(status ? prior.filter(c=>c.status===status) : prior);
  },[calls,start,duration,status]);
  const plotted = useMemo(()=>status ? series.filter(c=>c.status===status) : series,[series,status]);
  const counts = useMemo(()=>lensStats(selection ? lensWindow(series,...selection) : series),[series,selection]);
  const stats = useMemo(()=>status ? lensStats(selection ? lensWindow(plotted,...selection) : plotted) : counts,[plotted,selection,status,counts]);
  const delta = previous.p95 && stats.count ? Math.round((stats.p95/previous.p95-1)*100) : null;
  const choose = (next:LensPeriod) => { setPeriod(next); setStatus(null); select(null); };
  const caption = text("工具调用","Tool calls");
  const label = selection && lensRangeLabel(selection,locale==="zh");
  const peak = useMemo(()=> {
    if (!selection && !status) return null;
    const totals = new Map<string,number>();
    let top = null;
    for (const c of plotted) {
      if (c.status==="ok" || (selection && (c.at<selection[0] || c.at>=selection[1]))) continue;
      const count = (totals.get(c.tool) ?? 0)+1;
      totals.set(c.tool,count);
      if (!top || count>top.count) top = {tool:c.tool,count};
    }
    return top;
  },[plotted,selection,status]);
  const message = !stats.count ? text("这个范围内没有匹配的调用。","No matching calls in this window.") :
    peak ? text(`${peak.tool}有 ${peak.count} 次异常。共 ${stats.slow} 次慢调用，${stats.error} 次错误。`,`${peak.tool}: ${peak.count} issues. Total: ${stats.slow} slow calls, ${stats.error} errors.`) :
    selection || status ? text(`${stats.count} 次调用均正常。`,`All ${stats.count} calls were OK.`) :
    text("在图上拖选时间段，查看延迟和错误分布。","Drag across the chart to inspect latency and errors.");
  const labels = [text("正常","OK"),text("慢调用","Slow"),text("错误","Error")];
  const interval = text(period==="24h" ? "24 小时" : period==="7d" ? "7 天" : "30 天",period);
  const currentTitle = title ?? caption;
  const totals = [text("调用","Calls"),"p50",text("错误","Errors")];
  return <section data-motion={reduced ? "none" : "auto"} aria-label={typeof title==="string"?title:caption} className={cn("@container min-w-0 w-full max-w-[728px] rounded-xl bg-background px-4 pt-3.5 pb-4 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-100 [--lens-ink:color-mix(in_oklch,var(--fg-violet-500),var(--fg-red-400)_60%)]",className)}>
    <header className="flex min-h-7 items-center gap-2">
      <Mark/><span title={typeof currentTitle==="string"?currentTitle:undefined} className={cn("min-w-0 truncate font-medium",labelTracking(currentTitle))}>{currentTitle}</span>
      {agent && <span title={agent} className={cn("hidden truncate border-l border-fg-grey-200 pl-2 text-xs leading-5 text-fg-grey-600 @[340px]:block",labelTracking(agent))}>{agent}</span>}
      <div role="radiogroup" aria-label={text("时间范围","Period")} className="ml-auto flex shrink-0 gap-0.5">
        {periods.map((p,i)=><button key={p} type="button" role="radio" aria-checked={period===p} tabIndex={period===p?0:-1}
          onClick={()=>choose(p)} onKeyDown={e=>{
            const next={ArrowLeft:(i+2)%3,ArrowUp:(i+2)%3,ArrowRight:(i+1)%3,ArrowDown:(i+1)%3,Home:0,End:2}[e.key];
            if(next===undefined)return;
            e.preventDefault();choose(periods[next]);e.currentTarget.parentElement?.querySelectorAll("button")[next].focus();
          }} className={cn("h-6 cursor-pointer rounded-md px-2 text-xs leading-6 font-medium text-fg-grey-700 hover:bg-fg-grey-50 focus-visible:outline-accent aria-checked:bg-fg-grey-100 aria-checked:text-fg-black",!reduced && "transition-colors duration-[160ms] ease-[ease]")}>{p}</button>)}
      </div>
    </header>
    <div className="mt-3 flex min-h-[34px] flex-wrap items-center gap-2">
      <span className="inline-flex items-baseline gap-0.5 text-[22px] leading-[30px] font-medium">
        {stats.count ? <Metric name="p95" value={stats.p95} reduced={reduced}/> : "—"}<span className="text-xs leading-[30px] text-fg-grey-600">ms</span>
      </span>
      {selection && stats.count>0 ? <span className={cn("rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-5 font-medium text-fg-grey-700",stats.error>0 && "bg-fg-red/10 text-fg-red")}>
        {stats.error + stats.slow ? text((stats.error+stats.slow)+" 次异常",(stats.error+stats.slow)+" issues") : text("全部正常","All OK")}
      </span> : delta!==null && <span className="inline-flex items-center gap-0.5 rounded-[5px] bg-fg-grey-100 pr-1.5 pl-1 text-xs leading-5 font-medium text-fg-grey-700">
        {delta!==0 && <><ArrowRightUpLinear size={12} aria-hidden className={delta<0 ? "rotate-90":undefined}/><span className="sr-only">{delta<0?text("下降","Down "):text("上升","Up ")}</span></>}
        {Math.abs(delta)}% {text("较前 ","vs prior ")}{interval}
      </span>}
    </div>
    <p className="text-xs leading-4 text-fg-grey-600">p95 · {label ?? text("最近 ","Last ")+interval}</p>
    <div className="mt-4"><ToolCallLensPlot key={period} summary={text(stats.count+" 次调用，错误 "+stats.error+" 次",stats.count+" calls, "+stats.error+" errors")+(stats.count ? ", p95 "+stats.p95+" ms":"")} calls={plotted} start={start} end={end} period={period} selection={selection} onSelect={select} locale={locale} reduced={reduced}/></div>
    <div role="status" className="mt-3 flex min-h-[34px] items-center gap-2.5 rounded-lg px-3 py-2 leading-[18px] wrap-anywhere ring-1 ring-fg-grey-100 ring-inset">
      <Mark active={!reduced && !!(selection || status)}/><span className={!selection && !status && stats.count ? "text-fg-grey-600":undefined}><span className="sr-only">{label} </span>{message}{stats.count>0 && <span className="sr-only"> p95 {stats.p95} ms</span>}</span>
    </div>
    <div role="group" aria-label={text("按结果筛选","Filter by result")} className="mt-3 flex flex-wrap gap-1.5">
      {outcomes.map((key,i)=>{
        const Icon=icons[i];
        return <button key={key} type="button" aria-pressed={status===key} onClick={()=>setStatus(status===key?null:key)}
          className={cn("flex min-h-[26px] cursor-pointer items-center gap-1 rounded-md bg-current/10 px-1 text-xs leading-5 tabular-nums hover:bg-current/15 focus-visible:outline-accent aria-pressed:ring-1 aria-pressed:ring-current @[360px]:gap-[5px] @[360px]:pr-[9px] @[360px]:pl-[7px]",
          !reduced && "transition-colors duration-[160ms]",
          key==="error"?"text-fg-red-700":key==="slow"?"text-[color:color-mix(in_oklch,var(--lens-ink),var(--foreground)_22%)]":"text-[color:color-mix(in_oklch,var(--lens-ink),var(--foreground)_40%)]")}>
          <Icon size={14} className="hidden @[245px]:block" aria-hidden/><span className={cn("font-medium",labelTracking(labels[i]))}>{labels[i]}</span> <Metric name={key+"-total"} value={counts[key]} reduced={reduced}/>
        </button>;
      })}
    </div>
    <dl className="mt-3 grid grid-cols-3 gap-1.5">
      {(["count","p50","error"] as const).map((key,i)=>{
        const Icon=statIcons[i];
        return <div key={key} className="min-h-[57.5px] rounded-lg px-2 py-2 ring-1 ring-fg-grey-100 ring-inset @[360px]:px-3">
          <dt className={cn("flex items-center gap-1 text-[11px] leading-4 text-fg-grey-600",labelTracking(totals[i]))}><Icon size={13} aria-hidden/>{totals[i]}</dt>
          <dd className="mt-0.5 flex flex-wrap items-baseline gap-1 text-[15px] leading-[22px] font-medium">
            {key==="p50"&&!stats.count?"—":<Metric name={key} value={stats[key]} reduced={reduced}/>}
            {i>0 && <span className="text-xs leading-[22px] font-normal text-fg-grey-600">{i===1?"ms":stats.count?(100*stats.error/stats.count).toFixed(1)+"%":"—"}</span>}
          </dd>
        </div>;
      })}
    </dl>
  </section>;
}

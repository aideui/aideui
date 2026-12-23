"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChartSquareLinear, CodeLinear, ListCheckLinear, MagniferLinear } from "../../../icons";
import { AnimatedNumber } from "../../../internal/animated-number";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, sharePercentages, type AgentLocale } from "./agent-utils";

export type ModelUsageRecord = {
  provider: string;
  model: string;
  task: string;
  tokens: number;
  cost: number;
  requests: number;
};
type Metric = "tokens" | "cost" | "requests";
export type ModelUsageProps = {
  title: ReactNode;
  records: ModelUsageRecord[];
  providerIcon?: (provider: string) => ReactNode;
  currency?: string;
  /** Previous totals for the same reporting interval. */
  previous?: Partial<Record<Metric, number>>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const fills = ["bg-fg-red-500", "bg-fg-yellow-500", "bg-fg-green-500", "bg-fg-violet-400", "bg-fg-grey-600"];

const tones = ["bg-fg-red-500/10 text-fg-red", "bg-fg-yellow-500/10 text-fg-yellow-700", "bg-fg-green-500/10 text-fg-green-700", "bg-fg-violet-500/10 text-fg-violet-600", "bg-fg-grey-100 text-fg-grey-700"];
const opacity = (i: number) => [1, .5, .26][i] ?? .18;

export function ModelUsage({ title, records, providerIcon, previous, currency = "USD", locale = "zh", motion = "auto", className }: ModelUsageProps) {
  const [metric, setMetric] = useState<Metric>("tokens");
  const [selected, setSelected] = useState<string>();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const reduced = useReducedMotion(motion);
  useEffect(() => {
    if (reduced) return;
    const animations = buttons.current.map((button,i) => button?.querySelector("[data-usage-stack]")?.animate?.(
      [{ clipPath: "inset(100% 0 0)" },{ clipPath: "inset(0)" }],
      { duration: 760, delay: i * 60, easing: "cubic-bezier(.32,.72,.24,1)", fill: "backwards" }));
    return () => animations.forEach(animation => animation?.cancel());
  }, [reduced]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const metrics = { tokens: "Tokens", cost: text("费用", "Cost"), requests: text("请求", "Requests") };
  const [hover, setHover] = useState<string>();
  const options: Intl.NumberFormatOptions = { maximumFractionDigits: 2, notation: metric==="tokens"?"compact":"standard",
    ...(metric === "cost" ? { style:"currency", currency, currencyDisplay:"narrowSymbol" } : {}) };
  const fmt = new Intl.NumberFormat("en",options);
  const axis = new Intl.NumberFormat("en",{...options, notation:"compact",minimumFractionDigits:0,maximumFractionDigits:1});
  function group(rows: ModelUsageRecord[], key: "task" | "model" | "provider") {
    const map = new Map<string, number>();
    for (const row of rows) {
      const value = row[metric];
      map.set(row[key], (map.get(row[key]) ?? 0) + (Number.isFinite(value) && value > 0 ? value : 0));
    }
    return Array.from(map, ([name, value]) => ({ name, value }));
  }
  const providers = group(records, "provider");
  const total = providers.reduce((sum, p) => sum + p.value, 0);
  const max = providers.reduce((largest, p) => Math.max(largest, p.value), 0) || 1;
  const baseline = previous?.[metric];
  const change = baseline && Number.isFinite(baseline) && baseline > 0 ? (total / baseline - 1) * 100 : undefined;
  const active = providers.find(p => p.name === (hover ?? selected));
  const index = active ? providers.indexOf(active) : -1;
  const center = (index + .5) / providers.length;
  const side = center < .5 ? "left" : "right";
  const rows = active ? records.filter(row => row.provider === active.name) : records;
  const tasks = group(rows, "task");
  const percentages = sharePercentages(tasks.map(task => task.value));
  const subtotal = active?.value ?? total;
  const unit = 10**Math.floor(Math.log10(max));
  const step = max/unit<2 ? unit/10 : unit;
  const top = Math.ceil(max/step)*step;
  const detail = active ? group(rows,"model") : [];
  const shares = sharePercentages(detail.map(m=>m.value));
  const icons:Record<string,typeof MagniferLinear> = {搜索:MagniferLinear,分析:ChartSquareLinear,代码:CodeLinear,测试:ListCheckLinear,
    search:MagniferLinear,analyze:ChartSquareLinear,code:CodeLinear,test:ListCheckLinear};
  return <section className={cn("forge-surface-card @container w-full max-w-[560px] rounded-xl bg-background px-5 pt-[18px] pb-3.5 text-[13px] leading-5 text-fg-black tabular-nums ring-1 ring-inset ring-fg-grey-200",className)}>
    <header className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-fg-grey-700">{title}</span>
        <strong className="inline-flex font-medium"><AnimatedNumber value={total} motion={motion} locale="en" formatOptions={options}/></strong>
        {change!==undefined && <span className={cn("rounded-md px-1.5 leading-[22px]",change<0?"bg-fg-red-500/10 text-fg-red":"bg-fg-green-500/10 text-fg-green-700")}>{text("较上期 ","vs prior ")}{change>0?"+":""}{Math.round(change)}%</span>}
      </div>
      <div role="group" aria-label={text("指标","Metrics")} className="flex gap-0.5">
        {(Object.keys(metrics) as Metric[]).map(key=><button key={key} type="button" aria-pressed={metric===key} onClick={()=>setMetric(key)}
          className="h-[26px] cursor-pointer rounded-md px-2.5 text-fg-grey-700 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100 aria-pressed:font-medium aria-pressed:text-fg-black">{metrics[key]}</button>)}
      </div>
    </header>
    <div className="mt-2 -mx-2 overflow-x-auto pt-[22px] @[24rem]:mx-0">
      <div className="relative pl-9 @[24rem]:pl-11" style={{minWidth:providers.length*60+36}}>
        {[top,top/2,0].map((v,i)=><div key={i} aria-hidden className="pointer-events-none absolute right-0 left-9 @[24rem]:left-11 border-t border-fg-grey-100" style={{top:i*100}}>
          <span className="absolute right-full mr-1 @[24rem]:mr-2 text-xs leading-[18px] text-fg-grey-600 -top-[9px]">{axis.format(v).replace("K","k")}</span>
        </div>)}
        <div role="group" aria-label={text("按厂商","By provider")} className="flex @[24rem]:gap-3 @[24rem]:px-2" onMouseLeave={()=>setHover(undefined)}>
          {providers.map((p,i)=><button type="button" ref={node=>{buttons.current[i]=node;}} key={p.name}
            className={cn("relative flex min-w-0 flex-1 cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:-outline-offset-2",active && active!==p && "opacity-40",!reduced && "transition-opacity")}
            tabIndex={i===Math.max(0,providers.findIndex(item=>item.name===selected))?0:-1}
            aria-label={p.name+": "+fmt.format(p.value)}
            aria-pressed={selected===p.name} onMouseEnter={()=>setHover(p.name)}
            onClick={()=>{setHover(undefined);setSelected(selected===p.name?undefined:p.name);}}
            onKeyDown={e => {
              if (e.key === "Escape") { setHover(undefined); setSelected(undefined); return; }
              if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const index = e.key === "Home" ? 0 : e.key === "End" ? providers.length - 1 :
                Math.max(0, Math.min(providers.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
              setHover(undefined);
              setSelected(providers[index].name);
              buttons.current[index]?.focus();
            }}>
            <span className="relative flex h-[200px] w-full flex-col items-center justify-end">
              <span className={cn("absolute mb-1.5 text-xs leading-4",active===p?"font-medium":"text-fg-grey-600",!reduced && "transition-[bottom] duration-500")}
                style={{bottom:200*p.value/top}}>{(metric==="tokens"?fmt:axis).format(p.value).replace("K","k")}</span>
              <span data-usage-stack className={cn("flex w-3/5 @[24rem]:w-16 max-w-16 flex-col-reverse overflow-hidden rounded-t-md",!reduced && "transition-[height] duration-500")}
                style={{height:200*p.value/top}}>
                {group(records.filter(r=>r.provider===p.name),"model").map((m,j)=><i aria-hidden key={m.name}
                  className={cn(fills[i%fills.length],j>0 && m.value>0 && "border-b-2 border-background")}
                  style={{height:p.value?m.value/p.value*100+"%":0,opacity:opacity(j)}}/>)}
              </span>
            </span>
            <span title={p.name} className={cn("mt-2.5 flex max-w-full items-center gap-[5px] text-xs leading-[18px]",active===p?"font-medium":"text-fg-grey-700")}>
              {providerIcon?.(p.name)}<span className="truncate">{p.name}</span>
            </span>
          </button>)}
        </div>
        {active && <div role="tooltip" className="pointer-events-none absolute top-[100px] max-h-[215px] w-[200px] max-w-[65%] -translate-y-1/2 overflow-y-auto rounded-[10px] bg-background px-3 py-2.5 text-xs leading-5 shadow-lg ring-1 ring-fg-grey-200"
          style={{[side]:`min(35%, calc(${(side==="left"?center:1-center)*100}% + ${side==="left"?64:20}px))`}}>
          <strong className="mb-1 flex items-center gap-1.5 font-medium">{providerIcon?.(active.name)}<span className="truncate">{active.name}</span></strong>
          {detail.map((m,i)=><div key={m.name} className="flex items-center gap-2">
            <i aria-hidden className={cn("size-2 shrink-0 rounded-sm",fills[index%fills.length])} style={{opacity:opacity(i)}}/>
            <span className="mr-auto truncate text-fg-grey-700">{m.name}</span>
            <span className="text-fg-grey-600">{shares[i]}%</span>
            <span className="min-w-11 text-right font-medium">{fmt.format(m.value)}</span></div>)}
          <div className="mt-1 flex justify-between gap-2 border-t border-fg-grey-100 pt-1">{text("合计","Total")}<span>{fmt.format(subtotal)}</span></div>
        </div>}
      </div>
    </div>
    <div role="status" className="-mx-2 mt-[18px] border-t border-fg-grey-100 pt-[11.5px]">
      <p className="flex items-center gap-2 px-2 text-xs leading-5 text-fg-grey-600">
        {active ? <>{text("任务分布","Tasks")}{providerIcon?.(active.name)}<span className="truncate font-medium text-fg-black">{active.name}</span></> : text("全部模型的任务分布","All models")}
        <span className="sr-only"> · {fmt.format(subtotal)}</span>
      </p>
      {active && <span className="sr-only">{detail.map(m=>m.name+" · "+fmt.format(m.value)).join(", ")}</span>}
      <div className="mt-2 grid gap-x-4 gap-y-1 @[24rem]:grid-cols-2">{tasks.map((task,i)=>{
        const Icon=icons[task.name.toLowerCase()] ?? ChartSquareLinear;
        return <div key={task.name} title={fmt.format(task.value)} className={cn("flex h-[30px] min-w-0 items-center gap-2 px-2",!task.value && "opacity-50")}>
          <span className={cn("grid size-5 shrink-0 place-items-center rounded-[5px]",tones[i%tones.length])}><Icon size={13}/></span><span className={cn("mr-auto truncate text-fg-grey-700", labelTracking(task.name))}>{task.name}</span>
          <span className="h-1 w-14 overflow-hidden rounded-sm bg-fg-grey-100"><i className={cn("block h-full",fills[i%fills.length],!reduced && "transition-[width] duration-500")} style={{width:percentages[i]+"%"}}/></span>
          <span className="w-[34px] text-right">{percentages[i]}%</span>
        </div>;
      })}</div>
    </div>
  </section>;
}

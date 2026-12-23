"use client";

import { useRef, useState, type ReactNode } from "react";
import { Toggle } from "../forms/selection-control";
import { AnimatedNumber } from "../../../internal/animated-number";
import { cn } from "../../../lib/utils";
import { sharePercentages, labelTracking, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";

export type ModelRoute = { id: string; name: string; icon?: ReactNode; price: number; p95: number };
export type RoutingPolicy = { id: string; label: string; weights: Record<string, number> };
export type ModelRouterProps = {
  title: ReactNode;
  routes: ModelRoute[];
  policies: RoutingPolicy[];
  initialPolicy?: string;
  initialFallback?: string;
  /** Opt into per-route failover and a live policy baseline. */
  initialSource?: string;
  environment?: string;
  /** Host-provided revision of the active policy. */
  version?: number;
  onDeploy?: (config: { policy: string; fallback: string; source?: string; fallbackEnabled?: boolean; shares: Record<string, number> }) => Promise<void>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = ["text-fg-red-500", "text-fg-yellow-500", "text-fg-green-500", "text-fg-violet-400"];

export function ModelRouter({ title, routes, policies, initialPolicy, initialFallback, initialSource, environment, version, onDeploy, locale = "zh", motion, className }: ModelRouterProps) {
  const [selected, select] = useState(initialPolicy);
  const [backup, setBackup] = useState(initialFallback);
  const [origin, setOrigin] = useState(initialSource);
  const [enabled, setEnabled] = useState(true);
  const advanced = initialSource !== undefined;
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<{ key: string; ok: boolean }>();
  const deploying = useRef(false);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const policy = policies.find(p => p.id === selected) ?? policies[0];
  const fallback = routes.find(r => r.id === backup) ?? routes[0];
  const weights = routes.map(r => {
    const n = policy?.weights[r.id];
    return Number.isFinite(n) && n > 0 ? n : 0;
  });
  const total = weights.reduce((a,b) => a+b, 0);
  const shares = sharePercentages(weights);
  const price = total ? routes.reduce((sum,r,i) => sum + weights[i] / total * r.price, 0) : 0;
  const source = routes.find(r => r.id === origin) ?? routes.find(r => r.id !== fallback?.id);
  const current = { policy:policy?.id, source:source?.id, target:fallback?.id, enabled, price };
  const [live, setLive] = useState(current);
  const key = JSON.stringify([current, routes.map((r,i)=>[r.id,weights[i]])]);
  const dirty = policy?.id!==live.policy || enabled!==live.enabled || fallback?.id!==live.target || (advanced && source?.id!==live.source);
  const invalidPair = advanced && enabled && (!source || source.id===fallback?.id);
  const valid = !!policy && !!fallback && total>0 && !invalidPair;
  const delta = live.price ? Math.round(100*(price/live.price-1)) : 0;
  function revert() {
    select(live.policy);
    setBackup(live.target);
    setOrigin(live.source);
    setEnabled(live.enabled);
    setResult(undefined);
  }
  async function deploy() {
    if (!valid || !onDeploy || deploying.current) return;
    deploying.current = true;
    setPending(true);
    setResult(undefined);
    try {
      await onDeploy({ policy: policy.id, fallback: fallback.id, ...(advanced && {source:source?.id, fallbackEnabled:enabled}),
        shares:Object.fromEntries(routes.map((r,i)=>[r.id,weights[i]/total])) });
      setLive(current);
      setResult({ key, ok:true });
    } catch {
      setResult({ key, ok:false });
    } finally {
      deploying.current=false;
      setPending(false);
    }
  }
  const height = Math.max(1,routes.length)*30+34;
  function model(r:ModelRoute,i:number) {
    return <span className="flex min-w-0 items-center gap-2" title={r.name}>
      <span aria-hidden className={cn("shrink-0",colors[i%colors.length])}>{r.icon ?? "●"}</span>
      <span className="truncate">{r.name}</span>
    </span>;
  }
  function picker(from:boolean) {
    const route = from ? source : fallback;
    return <span className={cn("relative min-w-0 rounded-md bg-background shadow-sm ring-1 ring-fg-black/5 focus-within:outline-2", (pending || !enabled) && "opacity-50")}>
      <span aria-hidden className="flex h-[26px] items-center gap-1.5 px-[7px] text-[12px]">
        {route && model(route,routes.indexOf(route))}
        <svg className="shrink-0 text-fg-grey-600" width="10" height="10" viewBox="0 0 10 10"><path d="m2 4 3 3 3-3" stroke="currentColor" strokeWidth="1.2" fill="none"/></svg>
      </span>
      <select disabled={pending || (advanced && !enabled)}
        aria-label={from?text("故障模型","Failed model"):text("回退模型","Fallback")}
        value={route?.id ?? ""} onChange={e=>(from?setOrigin:setBackup)(e.target.value)}
        className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default">
        {routes.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </span>;
  }
  const failure = result?.key===key && !result.ok;
  return <section className={cn("forge-surface-card @container w-full max-w-[480px] rounded-[14px] bg-background px-[18px] pt-4 pb-3.5 text-[13px] leading-5 text-fg-black tabular-nums shadow-sm ring-1 ring-fg-black/5",className)}>
    <header className="flex min-h-6 items-center justify-between gap-2">
      <h3 className={cn("text-[13px] font-medium", labelTracking(title))}>{title}</h3>
      {environment && <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-fg-grey-50 px-2 py-0.5 text-[12px]"><i className="size-1.5 shrink-0 rounded-full bg-fg-green-500 ring-4 ring-fg-green-500/10"/><span className="truncate">{environment}</span></span>}
    </header>
    <div className="mt-3.5 flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-[12px] text-fg-grey-600">{text("混合单价","Blended cost")}{advanced && (delta ? " · "+(delta>0?"+":"")+delta+"%" : !dirty && text(" · 当前策略"," · Live policy"))}</p>
        <div className="mt-1 flex items-baseline gap-1.5">
          <output className="text-[22px] font-medium leading-[30px]">{reduced?"$"+price.toFixed(4):<AnimatedNumber motion={motion} value={price} locale="en" formatOptions={{style:"currency",currency:"USD",minimumFractionDigits:4,maximumFractionDigits:4}}/>}</output>
          <span className="text-[12px] text-fg-grey-600">/ 1K tokens</span>
        </div>
      </div>
      <div role="group" aria-label={text("流量策略","Policy")} className="flex flex-wrap gap-0.5">
        {policies.map(p=><button key={p.id} type="button" disabled={pending} aria-pressed={policy===p}
          className="h-[26px] cursor-pointer rounded-md px-2.5 text-[13px] tracking-wide text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-[160ms] hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100 aria-pressed:font-medium aria-pressed:text-fg-black"
          onClick={()=>select(p.id)}>{p.label}</button>)}
      </div>
    </div>
    <div className="my-3.5 grid grid-cols-[minmax(0,1fr)_56%] items-center gap-2 @[24rem]:grid-cols-[minmax(0,1fr)_39.64%]">
      <svg aria-hidden className="w-full" height={height} viewBox={`0 0 260 ${height}`} preserveAspectRatio="none">
        {routes.map((r,i)=>{
          const y=26+i*30;
          const d=`M4 ${height/2-6} H70 C105.2 ${height/2-6} 98.8 ${y} 134 ${y} H258`;
          const fraction=total?weights[i]/total:0;
          return <g key={r.id} className={colors[i%colors.length]}>
            <path d={d} stroke="currentColor" strokeWidth={fraction?2+fraction*16:0} opacity=".11" fill="none" className={cn(!reduced && "transition-[stroke-width] duration-500")}/>
            <path d={d} stroke="currentColor" opacity={fraction ? .38 : .15} fill="none"/>
            <circle cx="258" cy={y} r="3.5" stroke="var(--background)" strokeWidth="1.5" fill="currentColor"/>
          </g>;
        })}
        <circle cx="4" cy={height/2-6} r="3.5" stroke="currentColor" strokeOpacity=".5" strokeWidth="1.5" fill="var(--background)"/>
      </svg>
      <ul className="relative -top-1.5 text-[12px]">{routes.map((r,i)=><li key={r.id} className="grid h-[30px] items-center">{model(r,i)}</li>)}</ul>
    </div>
    <div className="overflow-x-auto text-[12px]">
      <table className="w-full whitespace-nowrap text-right">
        <thead className="h-7 text-[11px] text-fg-grey-600"><tr className="[&>th]:font-normal">
          <th className="text-left text-[13px] font-medium! text-fg-black">{text("模型","Routes")}</th><th>{text("份额","Share")}</th><th>P95</th><th>$ / 1K</th>
        </tr></thead>
        <tbody>{routes.map((r,i)=><tr key={r.id} className="h-[34px]">
          <th scope="row" className="max-w-28 text-left text-[13px] font-normal">{model(r,i)}</th>
          <td className="w-10 pl-1 @[380px]:w-[78px] @[380px]:pl-3"><span className="flex items-center justify-end @[380px]:justify-between"><span className="hidden h-1 w-7 @[380px]:block overflow-hidden rounded-sm bg-fg-grey-100">
            <i className={cn("block h-full bg-current",colors[i%colors.length],!reduced && "transition-[width] duration-500")} style={{width:shares[i]+"%"}}/></span><span>{reduced ? shares[i] : <AnimatedNumber value={shares[i]} motion={motion}/>}%</span></span></td>
          <td className="w-12 min-w-12 pl-2">{(r.p95/1000).toFixed(2)} s</td><td className="w-[62px] min-w-[62px] pl-2">${r.price.toFixed(4)}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-fg-grey-50 px-2.5 py-2">
      <span className="flex items-center gap-2">{advanced && <Toggle size="sm" ariaLabel={text("启用回退","Enable fallback")} checked={enabled} disabled={pending} onChange={setEnabled}/>}{text("回退","Fallback")}</span>
      <div className="flex min-w-0 max-w-full items-center gap-1.5">{advanced && <>{picker(true)}<span aria-hidden>→</span></>}{picker(false)}</div>
    </div>
    <footer className="mt-3.5 flex min-h-[30px] flex-wrap items-center gap-2">
      <span role="status" className={cn("mr-auto inline-flex items-center gap-2 text-[12px] text-fg-grey-600",(!valid || failure) && "text-fg-red")}>
        {advanced && valid && !failure && !pending && <><i aria-hidden className={cn("size-1.5 rounded-full",dirty?"bg-fg-yellow-500":"bg-fg-green-500")}/>{version !== undefined && <>{text("策略","Policy")} v{version} · </>}</>}
        {invalidPair?text("请选择不同的回退模型","Choose a different fallback"):!valid?text("请配置有效流量","Set valid weights"):failure?text("部署失败，请重试","Deployment failed. Retry."):pending?text("正在应用策略","Applying policy"):dirty?text("有未保存的更改","Unsaved changes"):result?.key===key?text("已部署","Deployed"):advanced?environment ? text("已在 ","Live on ")+environment+text(" 生效","") : text("策略已生效","Live policy"):null}
      </span>
      {dirty && <button type="button" className="cursor-pointer" disabled={pending} onClick={revert}>{text("还原","Revert")}</button>}
      {onDeploy && <button type="button" disabled={pending || !valid || (advanced && !dirty)} onClick={deploy} className="h-[30px] cursor-pointer rounded-md bg-foreground px-3 text-background disabled:opacity-50">
        {pending?text("部署中…","Deploying…"):text("部署","Deploy")}</button>}
    </footer>
  </section>;
}

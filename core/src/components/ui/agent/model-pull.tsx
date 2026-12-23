"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { BoxLinear, CheckCircleLinear, DownloadLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ModelLayer = { id: string; name: string; part?: string; icon?: ReactNode; size: number; received: number };
export type ModelPullProps = {
  title: ReactNode;
  icon?: ReactNode;
  verifiedLayers?: number;
  loadPercent?: number;
  motion?: "none" | "auto";
  layers: ModelLayer[];
  stage: "idle" | "pull" | "verify" | "load" | "ready" | "failed";
  bytesPerSecond?: number;
  error?: string;
  onRun?: () => void;
  onRetry?: () => void;
  locale?: AgentLocale;
  className?: string;
};

const amount = (n:number) => Number.isFinite(n) ? Math.max(0,n) : 0;

function bytes(n: number) {
  const i = n >= 1e9 ? 3 : n >= 1e6 ? 2 : n >= 1e3 ? 1 : 0;
  return Number((n / 1000 ** i).toFixed(i===3?1:i===2?0:1)) + " " + ["B", "KB", "MB", "GB"][i];
}

export function ModelPull({ icon, verifiedLayers, loadPercent, motion, title, layers, stage, bytesPerSecond = 0, error, onRun, onRetry, locale = "zh", className }: ModelPullProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const steps = { pull: text("下载", "Pull"), verify: text("校验", "Verify"), load: text("加载", "Load"), ready: text("就绪", "Ready") };
  const received = (l: ModelLayer) => Math.min(amount(l.size),amount(l.received));
  const total = layers.reduce((sum, l) => sum + amount(l.size), 0);
  const done = layers.reduce((sum, l) => sum + received(l), 0);
  const percent = total ? Math.floor(done / total * 100) : 0;
  const active = stage === "pull";
  const action = stage === "failed" ? onRetry : stage === "ready" ? onRun : undefined;
  const speed = amount(bytesPerSecond);
  const index = Object.keys(steps).indexOf(stage);
  const busy = active || stage==="verify" || stage==="load";
  const card = useRef<HTMLElement>(null);
  const reduced = useReducedMotion(motion);
  const checked = Math.min(layers.length, Math.floor(amount(verifiedLayers ?? 0)));
  const loading = Math.min(100, Math.floor(amount(loadPercent ?? 0)));
  const verifying = stage === "verify" && verifiedLayers !== undefined;
  const spinner = <span aria-hidden className={cn("size-3 shrink-0 rounded-full border border-fg-grey-300 border-t-fg-black", !reduced && "animate-spin [animation-duration:900ms]")}/>;
  useEffect(() => {
    const root = card.current;
    if (!root?.animate || reduced) return;
    const animations = [...root.querySelectorAll("ul > li")].map((row, i) =>
      row.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],
        {duration:420,delay:i*50,easing:"cubic-bezier(.32,.72,.24,1)",fill:"backwards"}));
    return () => animations.forEach(a=>a.cancel());
  }, [reduced]);
  return <section ref={card} aria-label={text("模型下载","Model pull")} className={cn("forge-surface-card @container w-full min-w-0 max-w-[520px] space-y-5 rounded-[14px] bg-background p-4 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <header className="flex flex-wrap items-center gap-2.5">
      <span aria-hidden className="grid size-[30px] place-items-center rounded-lg ring-1 ring-inset ring-fg-grey-200">{icon ?? <DownloadLinear size={17}/>}</span>
      <div className="min-w-0 flex-auto leading-4"><h3 className="truncate font-medium leading-4">{title}</h3><span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-600">{bytes(total)}</span></div>
      <div role="status" className={cn("flex min-h-6 max-w-full items-center gap-1.5 rounded-md bg-fg-grey-100 px-2 text-xs font-medium wrap-anywhere",stage==="failed" && "text-fg-red")}>
        {busy && spinner}{stage==="failed" ? error || text("下载失败","Failed") : stage==="idle" ? text("等待开始","Idle") : steps[stage]} {active && percent+"%"}{stage==="load" && loadPercent!==undefined && loading+"%"}
      </div>
    </header>
    <ul>{layers.map((layer,i)=>{
      const n=received(layer), size=amount(layer.size), complete=n===size;
      const pending=verifying && i>=checked, checking=pending && i===checked;
      const name=layer.part ? layer.name+" "+layer.part : layer.name;
      return <li key={layer.id} className="grid min-h-[34px] grid-cols-[16px_minmax(0,1fr)_auto_14px] items-center gap-x-2.5 gap-y-1.5 py-1.5 @[420px]:grid-cols-[16px_minmax(0,1.15fr)_minmax(0,1fr)_minmax(92px,auto)_14px]">
        <span aria-hidden className="text-fg-grey-600">{layer.icon ?? <BoxLinear size={16}/>}</span>
        <span className="flex min-w-0 items-center gap-1.5" title={name}><span className={cn("truncate", labelTracking(layer.name))}>{layer.name}</span>
          {layer.part && <span className="max-w-[52%] truncate rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px] text-fg-grey-700">{layer.part}</span>}</span>
        <div role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={size || 1} aria-valuenow={size ? n : 1}
          className="order-last col-span-full h-1.5 overflow-hidden rounded-sm bg-fg-grey-100 @[420px]:order-none @[420px]:col-span-1">
          <div className={cn("relative h-full overflow-hidden rounded-sm",!reduced && "transition-[width] duration-[260ms] ease-linear",pending?"bg-fg-grey-300":complete?"bg-fg-green-400":stage==="failed"?"bg-fg-red":"bg-foreground")}
            style={{width:(size?n/size*100:100)+"%"}}>
            {!reduced && ((active && !complete) || checking) && <Sweep/>}
          </div>
        </div>
        <span className="text-right text-xs leading-5">{!complete && bytes(n)+" / "}<span className={cn(complete && "text-fg-grey-600")}>{bytes(size)}</span></span>
        <span className="grid size-3.5 place-items-center text-fg-green-600">{pending ? <>{checking && spinner}<span className="sr-only">{checking?text("正在校验","Checking digest"):text("等待校验","Waiting")}</span></> : complete && <Done reduced={reduced}/>}</span>
      </li>;
    })}</ul>
    <footer className="flex min-h-[42px] flex-wrap items-center justify-between gap-2 rounded-lg bg-fg-grey-100 px-3 py-1.5">
      <ol className="flex flex-wrap gap-3.5 text-[12.5px]">{Object.entries(steps).map(([key,label],i)=>
        <li key={key} aria-current={stage===key?"step":undefined} className={cn("flex items-center gap-1",labelTracking(label),i>index?"text-fg-grey-600":"text-fg-black",stage===key && "font-medium")}>
          {stage===key && busy ? spinner : i<index || stage==="ready" ? <CheckCircleLinear size={14}/> : null}{label}
        </li>)}</ol>
      {active && <span className="tabular-nums">{bytes(speed)}/s <span className="ml-1 text-fg-grey-600">{speed ? Math.ceil((total-done)/speed)+text(" 秒剩余","s left") : "—"}</span></span>}
      {verifying && <span>{text("已校验","Checked")} {checked}/{layers.length}{checked<layers.length && "…"}</span>}
      {action && <button type="button" className="min-h-[30px] cursor-pointer rounded-md bg-foreground px-3 text-background" onClick={action}>{stage==="failed"?text("重试","Retry"):text("运行","Run")}</button>}
    </footer>
  </section>;
}

function Sweep() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const animation=ref.current?.animate?.([{transform:"translateX(-100%)"},{transform:"translateX(100%)"}],{duration:1500,iterations:Infinity});
    return ()=>animation?.cancel();
  },[]);
  return <span ref={ref} aria-hidden className="absolute inset-0 bg-linear-to-r from-transparent via-background/40 to-transparent"/>;
}

function Done({reduced}:{reduced:boolean}) {
  const ref=useRef<SVGSVGElement>(null);
  useEffect(()=>{
    if(reduced) return;
    const animation=ref.current?.animate?.([{opacity:0,transform:"scale(.88)"},{opacity:1,transform:"none"}],
      {duration:320,easing:"cubic-bezier(.32,.72,.24,1)"});
    return ()=>animation?.cancel();
  },[reduced]);
  return <svg ref={ref} aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="m3.5 7 2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

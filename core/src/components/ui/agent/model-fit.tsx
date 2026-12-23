"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BoxLinear, WidgetLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ModelProfile = {
  id: string;
  name: string;
  icon?: ReactNode;
  parameters?: string;
  contextWindow?: string;
  /** Estimated total runtime memory in GB by quantization. */
  requirements: Partial<Record<string, number>>;
};
export type ModelFitProps = {
  title: ReactNode;
  deviceIcon?: ReactNode;
  preview?: boolean;
  total: number;
  available: number;
  models: ModelProfile[];
  quantizations: string[];
  initialQuantization?: string;
  onQuantizationChange?: (value: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function ModelFit({ title, deviceIcon, preview = false, total, available, models, quantizations, initialQuantization, onQuantizationChange, locale = "zh", className }: ModelFitProps) {
  const [selection, select] = useState(initialQuantization);
  const quant = selection && quantizations.includes(selection) ? selection : quantizations[0];
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const memory = Math.max(0, total);
  const free = Math.max(0, Math.min(memory, available));
  const required = (model: ModelProfile) => {
    const n = model.requirements[quant];
    return n !== undefined && Number.isFinite(n) && n > 0 ? n : undefined;
  };
  const fits = models.filter(m => (required(m) ?? Infinity) <= free).length;
  // Reserve the final 38% of the track for requirements above available memory.
  const base = free > 0 ? free / .62 : memory || 1;
  const percent = (n: number) => Math.min(n / base * 100, 100) + "%";
  const card = useRef<HTMLElement>(null);
  const reduced = useReducedMotion(preview ? "none" : "auto");
  useEffect(() => {
    const root = card.current;
    if (!root?.animate || reduced) return;
    const easing = "cubic-bezier(.32,.72,.24,1)";
    const animations = [...root.querySelectorAll("header,li,output")].map((el,i) =>
      el.animate([{opacity:0,transform:"translateY(4px)"},{opacity:1,transform:"none"}],
        {duration:480,delay:Math.max(i-1,0)*60,easing,fill:"backwards"}));
    root.querySelectorAll("[data-fit-bar]").forEach((bar,i) => animations.push(
      bar.animate([{clipPath:"inset(0px 100% 0px 0px)"},{clipPath:"inset(0px)"}],
        {duration:900,delay:120+i*60,easing,fill:"backwards"})));
    return () => animations.forEach(a=>a.cancel());
  }, [reduced]);
  return <section ref={card} aria-label={text("模型适配","Model fit")} className={cn("forge-surface-card @container w-full min-w-0 max-w-[520px] space-y-7 rounded-[14px] bg-background p-4 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200",className)}>
    <header className="flex min-h-8 flex-wrap items-center gap-2.5">
      <span aria-hidden="true" className="grid size-[30px] shrink-0 place-items-center rounded-lg border border-fg-grey-200">{deviceIcon ?? <WidgetLinear size={16}/>}</span>
      <div className="mr-auto min-w-0 leading-4"><h3 className="text-[13px] font-medium leading-4">{title}</h3>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{memory} GB <span className={labelTracking(text("内存","memory"))}>{text("内存","memory")}</span></p>
      </div>
      <div role="radiogroup" aria-label={text("量化精度","Quantization")} className="flex min-h-7 flex-wrap gap-0.5 rounded-lg bg-fg-grey-100 p-0.5">
        {quantizations.map((q,i)=><button key={q} type="button" role="radio" disabled={preview} tabIndex={quant===q?0:-1} className="min-h-6 min-w-[34px] cursor-pointer rounded-md px-[7px] text-xs font-medium motion-safe:transition motion-safe:duration-[180ms] disabled:cursor-default text-fg-grey-700 hover:text-fg-black aria-checked:bg-background aria-checked:text-fg-black aria-checked:shadow-sm"
          aria-checked={quant===q} onClick={()=>{select(q);onQuantizationChange?.(q);}}
          onKeyDown={event=>{
            const next = event.key==="ArrowRight"||event.key==="ArrowDown"?i+1:event.key==="ArrowLeft"||event.key==="ArrowUp"?i-1:event.key==="Home"?0:event.key==="End"?quantizations.length-1:undefined;
            if(next==null)return;
            event.preventDefault();
            const index=(next+quantizations.length)%quantizations.length;
            event.currentTarget.parentElement?.querySelectorAll("button")[index]?.focus();
            if(index!==i){select(quantizations[index]);onQuantizationChange?.(quantizations[index]);}
          }}>{q}</button>)}
      </div>
    </header>
    <ul className="grid gap-x-7 gap-y-[18px] @[460px]:grid-cols-2">
      {models.map(m=>{
        const size = required(m);
        const enough = size!==undefined && size<=free;
        const cut = size ? free / Math.min(size,base) * 100 + "%" : "0%";
        const near = enough && size>free*.8;
        const light = enough && size<=free*.4;
        const fit = size===undefined?"unknown":!enough?"no":near?"tight":light?"fast":"well";
        const status = size===undefined?text("暂无估算","Unknown"):!enough?text("内存不足","Insufficient"):near?text("余量较少","Tight fit"):light?text("运行流畅","Runs fast"):text("可运行","Runs well");
        const tone = size===undefined?"text-fg-grey-500":!enough?"text-fg-red":near?"text-fg-yellow-600":light?"text-fg-green-500":"text-foreground";
        const label = [m.name,m.parameters,quant,status].filter(Boolean).join(" · ");
        return <li key={m.id} data-fit={fit} title={label} className="min-w-0">
          <div className="mb-2 flex min-h-[22px] items-center gap-[7px]">
            <span aria-hidden="true" className="grid size-[22px] shrink-0 place-items-center rounded-md bg-background shadow-sm ring-1 ring-fg-grey-100">{m.icon??m.name[0]}</span>
            <strong title={[m.name,m.parameters,m.contextWindow].filter(Boolean).join(" · ")} className="truncate font-medium">{m.name}</strong>
            <span aria-hidden="true" className={cn("flex shrink-0 items-end gap-[1.5px] px-px",tone)}>
              {[1,2,3,4].map(n=><i key={n} className={cn("w-0.5 rounded-sm bg-current motion-safe:transition-colors motion-safe:duration-300", (size===undefined || n>(light?1:!enough?4:near?3:2)) && "opacity-25")} style={{height:n*2+1}}/>)}
            </span>
            <span aria-hidden="true" dir="ltr" className="ml-auto shrink-0 tabular-nums">
              {size===undefined?"—":<FitValue value={size} reduced={reduced}/>}
              <span className="text-fg-grey-700"> / {free} GB</span>
            </span>
          </div>
          <div aria-hidden="true" className="relative h-1.5 rounded-[3px] bg-fg-grey-100">
            {size!==undefined && <div data-fit-bar="" className={cn("relative h-full origin-left overflow-hidden rounded-[3px] bg-current",tone)}
              style={{width:percent(size), transition: reduced ? undefined : "width 560ms cubic-bezier(.32,.72,.24,1), background-color 300ms ease",
                maskImage: enough ? undefined : `linear-gradient(to right,black ${cut},color-mix(in srgb, currentColor 40%, transparent) ${cut},color-mix(in srgb, currentColor 40%, transparent) 90%,${size>base?"transparent":"color-mix(in srgb, currentColor 40%, transparent)"})`}}/>}
            {memory>0 && <span className="absolute -top-[3px] h-3 border-l border-dashed border-fg-grey-500" style={{left:percent(free)}}/>}
          </div>
          <span className="sr-only">{m.parameters} {quant} {size!=null && `${size} / ${free} GB`} {status}</span>
        </li>;
      })}
    </ul>
    <output className="flex min-h-[38px] flex-wrap items-center justify-between gap-3 rounded-lg bg-fg-grey-100 px-3 py-[9px] leading-5">
      <span className="flex items-center gap-2"><BoxLinear size={14} className="text-fg-grey-700"/>{fits}/{models.length} {text("可运行","fit at")} {quant}</span>
      <span className="flex items-center gap-1.5 text-fg-grey-700">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><rect x="1" y="3" width="14" height="8" rx="1.5"/><path d="M4 5v4m3-4v4m3-4v4m3-4v4M3 11v2m3-2v2m3-2v2m3-2v2"/></svg>
        {text("可用 ","Available ")}{free} GB
      </span>
    </output>
  </section>;
}

function FitValue({value,reduced}: {value:number;reduced:boolean}) {
  const element = useRef<HTMLElement>(null);
  const previous = useRef(0);
  const format = (n:number) => n.toFixed(2).replace(/(\.\d)0$/, "$1");
  useEffect(() => {
    const node = element.current;
    if (!node) return;
    if (reduced || !window.requestAnimationFrame) {
      node.textContent = format(value);
      previous.current = value;
      return;
    }
    const from = previous.current;
    const start = performance.now();
    let frame: number;
    function tick(time: number) {
      const t = Math.min(1, Math.max(0, (time-start)/560));
      previous.current = value + (from-value) * (1-t)**3;
      if (node) node.textContent = t===1 ? format(value) : previous.current.toFixed(1);
      if (t<1) frame = window.requestAnimationFrame(tick);
    }
    tick(start);
    return () => window.cancelAnimationFrame(frame);
  },[value,reduced]);
  return <b ref={element} className="font-medium">{format(value)}</b>;
}

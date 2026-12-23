"use client";

import { useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { CloseCircleLinear } from "../icons";
import type { LensCall, LensPeriod } from "./tool-call-lens";

type WindowRange = [number, number];
type PlotProps = {
  calls: readonly LensCall[];
  summary: string;
  start: number;
  end: number;
  period: LensPeriod;
  selection: WindowRange | null;
  onSelect: (range: WindowRange | null) => void;
  locale: "zh" | "en";
  reduced: boolean;
};

const levels = [25, 50, 100, 250, 500, 1000];
const clip = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const yAt = (ms: number) => clip(169.326 - 27.539 * Math.log2(Math.max(ms, 1) / 25), 6, 190);
const pct = (fraction: number) => (100 * fraction) + "%";
const pad = (n: number) => String(n).padStart(2, "0");

function time(ms: number, zh: boolean, mode: "weekday" | "date" | "hour" | "full") {
  const date = new Date(ms);
  const day = zh ? "周" + "日一二三四五六"[date.getUTCDay()] : ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][date.getUTCDay()];
  const short = (date.getUTCMonth() + 1) + "/" + date.getUTCDate();
  const clock = pad(date.getUTCHours()) + ":" + pad(date.getUTCMinutes());
  if (mode === "weekday") return day;
  if (mode === "date") return short;
  if (mode === "hour") return clock;
  return short + " " + clock;
}

export function lensRangeLabel(range: WindowRange, zh: boolean) {
  return time(range[0],zh,"full")+" – "+time(range[1],zh,"full");
}

function revealWindow(button: HTMLButtonElement | null) {
  if (!button?.animate || button.closest("[inert]")) return;
  button.animate([{opacity:0,transform:"translateY(2px)"},{opacity:1,transform:"none"}],{duration:160,easing:"ease-out"});
}

export function ToolCallLensPlot({ calls, summary, start, end, period, selection, onSelect, locale, reduced }: PlotProps) {
  const zh = locale === "zh";
  const span = end - start;
  const slots = period === "7d" ? 7 : period === "24h" ? 24 : 30;
  const unit = span / slots;
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; anchor: number } | null>(null);
  const [draft, setDraft] = useState<WindowRange | null>(null);
  const [hover, setHover] = useState<LensCall | null>(null);
  if (hover && !calls.includes(hover)) setHover(null);
  const range = draft ?? selection;
  const ticks = period === "7d" ? [0.5,1.5,2.5,3.5,4.5,5.5,6.5] : period === "24h" ? [3,6,9,12,15,18,21] : [2,9,16,23];
  const stamp = (at: number) => time(at, zh, "full");
  const label = range && lensRangeLabel(range,zh);
  const tooltipId = useId();

  // Group the strokes into layers so dense columns darken without one DOM node per call.
  const { paths, points } = useMemo(() => {
    const layers = Array.from({length: 3}, () => Array<string>(12).fill(""));
    const dots = calls.map((call, i) => {
      const x = 2 + 4 * clip(Math.floor((call.at - start) / span * 163), 0, 162);
      const y = Math.round(yAt(call.latencyMs));
      const layer = call.status === "error" ? 2 : call.status === "slow" ? 1 : 0;
      layers[layer][i % 12] += "M" + x + " " + (y-3) + "v6";
      return { x, y, call };
    });
    return { paths: layers, points: dots };
  }, [calls, span, start]);

  const slot = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return clip(Math.floor((event.clientX-box.left) / Math.max(1,box.width) * slots), 0, slots-1);
  };
  const stretch = (a: number, b: number): WindowRange => [start + Math.min(a,b)*unit, start + (Math.max(a,b)+1)*unit];
  const cancel = () => { drag.current = null; setDraft(null); setHover(null); };
  const clear = () => { cancel(); onSelect(null); area.current?.focus({preventScroll:true}); };
  const startSlot = Math.floor(slots / 2);
  return <div className="relative h-[230px] pl-11 text-[11px] leading-5 tabular-nums text-fg-grey-600 select-none">
    {levels.map(ms => <span key={ms} aria-hidden className="pointer-events-none absolute inset-x-0 flex -translate-y-1/2 items-center" style={{top:yAt(ms)}}>
      <span className="w-11 shrink-0 pr-2 text-right leading-[14px]">{ms === 1000 ? "1s" : ms+"ms"}</span>
      <span className="h-px flex-1 bg-fg-grey-100"/>
    </span>)}
    <div ref={area} role="group" aria-describedby={hover ? tooltipId : undefined} onBlur={()=>setHover(null)} tabIndex={0} aria-label={summary+" · "+(zh ? "调用延迟图，上下键查看调用，按 Enter 选择时间段，方向键移动，Shift 加方向键调整范围，Esc 清除" : "Call latency. Up and down inspect calls, Enter selects a window, arrows move, Shift and arrows resize, Escape clears") + (label ? " · " + label : "")}
      className="relative h-[196px] touch-pan-y cursor-crosshair rounded outline-offset-2 focus-visible:outline-2 focus-visible:outline-foreground"
      onKeyDown={event=>{
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        const k = event.key;
        if (k === "ArrowUp" || k === "ArrowDown") {
          event.preventDefault();
          const visible = selection ? calls.filter(c=>c.at>=selection[0] && c.at<selection[1]) : calls;
          const index = hover ? visible.indexOf(hover) : -1;
          const next = k==="ArrowDown" ? index+1 : index<0 ? visible.length-1 : index-1;
          setHover(visible[clip(next,0,visible.length-1)] ?? null);
          return;
        }
        if (!["Enter"," ","Escape","ArrowLeft","ArrowRight","Home","End"].includes(k)) return;
        event.preventDefault();
        if (k === "Escape") { clear(); return; }
        cancel();
        if (k === "Enter" || k === " ") { onSelect(stretch(startSlot,startSlot)); return; }
        const a = selection ? Math.round((selection[0]-start)/unit) : startSlot;
        const b = selection ? Math.round((selection[1]-start)/unit)-1 : a;
        const delta = k === "ArrowLeft" ? -1 : 1;
        if (event.shiftKey && k.startsWith("Arrow")) {
          onSelect(stretch(a,clip(b+delta,a,slots-1)));
        } else {
          const next = clip(k === "Home" ? 0 : k === "End" ? slots : a + delta,0,slots-1-(b-a));
          onSelect(stretch(next,next+b-a));
        }
      }}
      onPointerDown={event=>{
        if (event.button !== 0 || drag.current || event.isPrimary === false && event.isTrusted) return;
        event.currentTarget.focus({preventScroll:true});
        if (event.isTrusted) event.currentTarget.setPointerCapture(event.pointerId);
        const anchor=slot(event);
        drag.current={ id:event.pointerId,anchor };
        setHover(null);setDraft(stretch(anchor,anchor));
      }}
      onPointerMove={event=>{
        if (drag.current) {
          if (drag.current.id===event.pointerId) setDraft(stretch(drag.current.anchor,slot(event)));
          return;
        }
        const box=event.currentTarget.getBoundingClientRect();
        let nearest: LensCall | null=null;
        let best=144;
        for (const p of points) {
          const distance=(p.x*box.width/652 + box.left-event.clientX)**2 + (p.y+box.top-event.clientY)**2;
          if (distance<best) { nearest=p.call;best=distance; }
        }
        setHover(nearest);
      }}
      onPointerLeave={()=>setHover(null)}
      onPointerUp={event=>{
        if (drag.current?.id!==event.pointerId) return;
        const next=stretch(drag.current.anchor,slot(event));
        cancel();onSelect(next);
      }}
      onPointerCancel={cancel} onLostPointerCapture={cancel}>
      <svg key={period} aria-hidden viewBox="0 0 652 196" preserveAspectRatio="none" className={"pointer-events-none size-full " + (!reduced ? "motion-safe:animate-[forge-recap-draw_850ms_ease-out]" : "")}>
        {paths.map((layers,i)=><g key={i} stroke={i===2 ? "var(--fg-red-600)" : "var(--lens-ink,var(--fg-violet-500))"} strokeWidth="2.5" strokeLinecap="square" strokeOpacity={[0.4,0.78,1][i]}>
          {layers.map((d,j)=>d && <path key={j} d={d}/>)}
        </g>)}
      </svg>
      {range && <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-y-0 border-x border-foreground bg-foreground/5 shadow-[0_0_0_1000px_var(--background)] opacity-70"
          style={{left:pct((range[0]-start)/span),right:pct((end-range[1])/span)}}/>
      </div>}
      {hover && <div id={tooltipId} role="tooltip" aria-live="polite" className="pointer-events-none absolute z-10 w-40 max-w-full rounded-md bg-foreground px-2 py-1 text-xs text-background wrap-anywhere"
        style={{left:"clamp(0px, calc("+pct((hover.at-start)/span)+" - 80px), 100% - 160px)",top:yAt(hover.latencyMs)>100 ? 12 : 118}}>
        <div>{stamp(hover.at)}</div>{hover.tool} · {hover.latencyMs}ms · {zh ? {ok:"正常",slow:"慢调用",error:"错误"}[hover.status] : hover.status}
      </div>}
    </div>
    <div className="relative mt-1.5 h-6">
      {ticks.map((tick,i)=><span key={tick} aria-hidden
        className={"absolute top-0.5 -translate-x-1/2 whitespace-nowrap " + (period==="24h" && i%2 ? "hidden @[400px]:block " : "") + (!reduced ? "transition-opacity duration-[160ms]" : "")}
        style={{opacity:range && start+tick*unit>=range[0] && start+tick*unit<range[1] ? 0:1,left:pct(tick/slots)}}
        >{time(start + Math.floor(tick)*unit,zh,period==="7d"?"weekday":period==="24h"?"hour":"date")}</span>)}
      {range && <button type="button" aria-label={zh?"清除选区":"Clear the window"} onClick={clear}
        ref={reduced ? undefined : revealWindow}
        className="absolute inset-y-0 flex w-52 max-w-full cursor-pointer items-center justify-center gap-1 rounded-md bg-foreground px-2 text-xs leading-5 font-medium text-background focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{left:"clamp(0px, calc("+pct(((range[0]+range[1])/2-start)/span)+" - 104px), 100% - 208px)"}}>
        <span className="truncate">{label}</span><CloseCircleLinear size={14} aria-hidden className="shrink-0"/>
      </button>}
    </div>
  </div>;
}

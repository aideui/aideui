"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { labelTracking, sharePercentages, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { AnimatedNumber } from "../../../internal/animated-number";

export type MeteringDay = {
  id: string;
  date: string;
  volume: number;
  categories: { label: string; events: number; icon?: ReactNode }[];
};
export type MeteringChartProps = {
  title: ReactNode;
  days: MeteringDay[];
  currency?: string;
  live?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const count = (day: MeteringDay) => day.categories.reduce((sum, c) => sum + c.events, 0);

export function MeteringChart({ title, days, currency = "USD", live, motion, locale = "zh", className }: MeteringChartProps) {
  const tooltip = useId();
  const [focused, setFocused] = useState<string>();
  const [hover, setHover] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [dismissed, setDismissed] = useState(false);
  const active = days.find(d => d.id === hover);
  const visible = !!active && !dismissed;
  const show = (id:string) => {setHover(id);setDismissed(false);};
  const shares = sharePercentages(active?.categories.map(c => c.events) ?? []);
  const total = days.reduce((sum, d) => sum + d.volume, 0);
  const events = days.map(count);
  const peak = Math.max(1, ...events);
  const unit = 10 ** Math.floor(Math.log10(peak / 3));
  const step = Math.max(1, Math.ceil(peak / 3 / unit * 2) * unit / 2);
  const ceiling = step * 3;
  const axis = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
  const eventTotal = events.reduce((a,b)=>a+b,0);
  const ease = "cubic-bezier(.22,1,.36,1)";
  const focus = active ? days.indexOf(active) : -1;
  const tabStop = Math.max(0,days.findIndex(day=>day.id===focused));
  const plot = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const bars = plot.current;
    if (!bars?.animate || reduced || bars.closest("[inert]")) return;
    const animations = [...bars.querySelectorAll("[data-bar]")].map((bar,i)=>bar.animate(
      [{transform:"scaleY(0)"},{transform:"none"}], {duration:900,delay:i*28,easing:ease,fill:"both"}));
    return ()=>animations.forEach(a=>a.cancel());
  },[reduced,days.length,ease]);
  useEffect(() => {
    if (!visible) return;
    const outside = (event:PointerEvent) => {
      if (!plot.current?.contains(event.target as Node)) setDismissed(true);
    };
    document.addEventListener("pointerdown",outside);
    return () => document.removeEventListener("pointerdown",outside);
  }, [visible]);
  const middle = Math.floor(days.length/2);
  const gap = Math.max(1,Math.round(days.length * 2/7));
  const tick = (i:number) => days.length<3 || i===middle || Math.abs(i-middle)===gap;
  // The preview can override the OS theme through its own color-scheme.
  const shade = (hue: string, light = 100) =>
    `light-dark(var(--fg-${hue}-${light}), var(--fg-${hue}-800))`;
  const blue = shade("blue");
  const violet = shade("violet");
  const grey = shade("grey", 200);
  const palette = [
    `color-mix(in srgb,${blue} 60%,${shade("cyan")})`,
    `color-mix(in srgb,${blue} 75%,${grey})`,
    `color-mix(in srgb,${violet} 70%,${grey})`,
    `color-mix(in srgb,${violet} 55%,${grey})`,
    `color-mix(in srgb,${violet} 20%,${grey})`,
    `color-mix(in srgb,${blue} 30%,${grey})`,
    `color-mix(in srgb,${blue} 50%,${grey})`,
  ];
  const color = (i:number) => {
    const position = i / Math.max(1, days.length - 1) * (palette.length - 1);
    const left = Math.floor(position);
    return "color-mix(in srgb, "+palette[left]+" "+(100 - (position-left)*100)+"%, "+palette[Math.ceil(position)]+")";
  };
  const liveLabel = text("实时","Live");
  const amountLabel = text("总金额","Volume");
  const eventLabel = text("调用次数","Events");
  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[520px] rounded-[10px] bg-background px-4 pt-3.5 pb-3 text-[13px] leading-5 text-foreground shadow-xs ring-1 ring-fg-grey-200",className)}>
    <header className="flex min-h-6 flex-wrap items-center gap-x-2.5 gap-y-1">
      <h3 dir="auto" className={cn("min-w-0 text-[15px] font-medium leading-6 wrap-anywhere",labelTracking(title))}>{title}</h3>
      {live && <span className={cn("flex items-center gap-1.5 rounded-[5px] bg-foreground/[.06] px-1.5 py-0.5 text-xs leading-4 font-medium",labelTracking(liveLabel))}>
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" className={cn("size-3",!reduced && "motion-safe:animate-[spin_900ms_linear_infinite]")}>
          <circle cx="8" cy="8" r="6" strokeOpacity=".22"/>
          <path d="M8 2a6 6 0 0 1 6 6" strokeLinecap="round"/>
        </svg>{liveLabel}
      </span>}
      {!!days.length && <span className="ml-auto text-xs leading-5 text-fg-grey-700 wrap-anywhere">{days[0].date}{days.length>1 && " – "+days[days.length-1].date}</span>}
    </header>
    <dl className="mt-1.5 flex min-h-[25px] flex-wrap items-center gap-x-5 gap-y-1">
      <div className="flex items-center gap-1.5"><dt className={cn("leading-6 text-fg-grey-700",labelTracking(amountLabel))}>{amountLabel}</dt>
        <dd className="inline-flex items-center text-[15px] font-medium leading-6"><AnimatedNumber value={total} motion={motion} locale={locale} formatOptions={{style:"currency", currency, minimumFractionDigits:0}}/></dd>
      </div>
      <div className="flex items-center gap-1.5"><dt className={cn("leading-6 text-fg-grey-700",labelTracking(eventLabel))}>{eventLabel}</dt>
        <dd className="inline-flex items-center text-[15px] font-medium leading-6"><AnimatedNumber value={eventTotal >= 1000 ? eventTotal/1000 : eventTotal} motion={motion} locale={locale} formatOptions={{maximumFractionDigits:1}}/>{eventTotal>=1000 && "k"}</dd>
      </div>
    </dl>
    {!days.length ? <p className="mt-4 text-sm">{text("暂无用量","No usage")}</p> : <div className="relative mt-6 text-[11px] leading-4">
      <div role="group" aria-label={text("每日调用量，使用方向键查看","Daily usage, use the arrow keys to read values")} className="relative ml-9 flex h-[168px] touch-pan-y" ref={plot}>
        {[0,1,2,3].map(n=><div key={n} aria-hidden="true" style={{bottom:100*n/3+"%"}} className="pointer-events-none absolute inset-x-0 h-[.5px] bg-foreground/[.08]">
          <span className="absolute -left-9 w-6 -translate-y-1/2 text-right text-fg-grey-700">{axis.format(step*n).replace("K","k")}</span>
        </div>)}
        {days.map((d,i)=><button type="button" key={d.id} aria-describedby={visible && active===d?tooltip:undefined} tabIndex={i===tabStop?0:-1} aria-label={d.date+" · "+events[i]} aria-current={live && i===days.length-1 ? "date" : undefined}
          onMouseEnter={()=>show(d.id)} onMouseLeave={e=>{
            if (e.currentTarget.ownerDocument.activeElement===e.currentTarget) return;
            if (focused && !dismissed) show(focused); else setDismissed(true);
          }}
          onPointerDown={e=>{
            if (e.pointerType!=="touch") return;
            e.currentTarget.setPointerCapture?.(e.pointerId);
            show(d.id);
          }}
          onPointerMove={e=>{
            if (e.pointerType!=="touch" || !plot.current) return;
            const rect=plot.current.getBoundingClientRect();
            if (!rect.width) return;
            const index=Math.floor((e.clientX-rect.left)/rect.width*days.length);
            show(days[Math.min(days.length-1,Math.max(0,index))].id);
          }}
          onPointerCancel={()=>setDismissed(true)}
          onFocus={()=>{setFocused(d.id);show(d.id);}}
          onClick={e=>{if (e.detail===0 || !visible || !("pointerType" in e.nativeEvent) || e.nativeEvent.pointerType!=="touch") show(d.id);}}
          onBlur={()=>{setFocused(undefined);setDismissed(true);}}
          onKeyDown={e=>{
            if(e.key==="Escape" && visible) {e.stopPropagation();setDismissed(true);return;}
            const index=e.key==="ArrowLeft"?i-1:e.key==="ArrowRight"?i+1:e.key==="Home"?0:e.key==="End"?days.length-1:-1;
            if(!days[index]) return;
            e.preventDefault();
            plot.current?.querySelectorAll("button")[index]?.focus();
            // A background document may defer focus events until it becomes active.
            setFocused(days[index].id);
            show(days[index].id);
          }}
          className="relative flex min-w-0 flex-1 cursor-pointer items-end justify-center rounded focus-visible:-outline-offset-1 focus-visible:outline-foreground">
          <span data-bar="" className={cn("w-[52%] max-w-[11px] origin-bottom rounded-[3.5px] bg-linear-to-t from-current/40 to-current",
            visible && active!==d && "opacity-60", !reduced && "transition-[height,opacity] duration-[600ms,180ms]")}
            style={{color:live && i===days.length-1 ? "var(--foreground)" : color(i),height:Math.max(0,events[i])/ceiling*100+"%",transitionTimingFunction:ease}}/>
        </button>)}
        {active && <div role={visible ? "tooltip" : undefined} aria-hidden={!visible} id={tooltip}
          className={cn("pointer-events-none absolute top-1/2 z-10 w-[212px] max-w-full -translate-y-1/2 rounded-lg bg-foreground/95 px-2.5 pt-[7px] pb-2 text-background shadow-sm",
            !visible && "scale-[.98] opacity-0", !reduced && "transition-[left,top,opacity,scale] duration-[140ms,140ms,140ms,180ms] ease-[cubic-bezier(.22,1,.36,1)] starting:scale-[.98] starting:opacity-0")}
          style={{left:"clamp(0px, " + ((focus+0.5)/days.length*100) + (focus<middle ? "% + 14px" : "% - 226px") + ", max(0px, 100% - 212px))"}}>
          <div className="flex items-center gap-1.5 leading-4"><strong className="font-medium tabular-nums">{count(active).toLocaleString(locale)}</strong><span className="truncate opacity-80">{active.date}{live && active===days.at(-1) && text(" · 实时"," · live")}</span></div>
          <div className="mt-1.5 space-y-[3px] pt-[6.5px] shadow-[inset_0_.5px_color-mix(in_srgb,var(--background)_20%,transparent)]">{active.categories.map((c,i)=><div key={c.label} className="flex items-center gap-2 leading-4">
            {c.icon && <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center">{c.icon}</span>}
            <span className={cn("mr-auto truncate",labelTracking(c.label))} dir="auto" title={c.label}>{c.label}</span>
            <span aria-hidden="true" className="h-1 w-9 shrink-0 rounded bg-background/20"><span className={cn("block h-full rounded bg-background",!reduced && "transition-[width] duration-300")} style={{width:(events[focus] ? c.events / events[focus] * 100 : 0)+"%"}}/></span>
            <span className="w-[30px] shrink-0 text-right tabular-nums">{shares[i]}%</span>
          </div>)}</div>
        </div>}
      </div>
      <div aria-hidden="true" className="mt-2.5 ml-9 flex h-4 text-fg-grey-700">{days.map((d,i)=><span key={d.id} className="relative min-w-0 flex-1">
        {tick(i) && <span className={cn("absolute max-w-20 truncate whitespace-nowrap leading-4",i===0?"left-0":i===days.length-1?"right-0":"left-1/2 -translate-x-1/2")}>{d.date}</span>}
      </span>)}</div>
    </div>}
  </section>;
}

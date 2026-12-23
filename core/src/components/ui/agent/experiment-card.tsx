"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

import { AnimatedNumber } from "../../../internal/animated-number";
import type { MotionPreference } from "../../../lib/motion";

export type ExperimentMetric = { id: string; label: string; lowerIsBetter?: boolean; format?: Intl.NumberFormatOptions };
export type ExperimentVariant = { id: string; label: string; values: Record<string, number> };
export type ExperimentCardProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  metrics: ExperimentMetric[];
  variants: ExperimentVariant[];
  status?: string;
  trigger?: "hover" | "click";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  metric?: string;
  defaultMetric?: string;
  onMetricChange?: (id: string) => void;
  winner?: string;
  defaultWinner?: string;
  onClearWinner?: () => void;
  action?: { label: string; onClick: (variant: ExperimentVariant) => void };
  onWinnerChange?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ExperimentCard(props: ExperimentCardProps) {
  const { title, subtitle, status, metrics, variants, onWinnerChange, locale = "zh", motion, className, trigger = "hover", action } = props;
  const reduced = useReducedMotion(motion);
  const [expanded, expand] = useState(props.defaultOpen ?? false);
  const [hover, preview] = useState(false);
  const [hovered, highlight] = useState<string>();
  const [focused, focus] = useState<string>();
  const [metricId, select] = useState(props.defaultMetric);
  const [choice, pickWinner] = useState(props.defaultWinner);
  const metric = metrics.find(m => m.id === (props.metric ?? metricId)) ?? metrics[0];
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const open = props.open ?? (expanded || hover);
  const emphasis = open ? hovered ?? focused : undefined;
  const picked = variants.find(v => v.id === ("winner" in props ? props.winner : choice));
  const setOpen = (next: boolean) => {
    preview(false);
    expand(next);
    if (open !== next) props.onOpenChange?.(next);
  };
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef(false);
  const lead = useRef<HTMLSpanElement>(null);
  const panelId = useId();
  useLayoutEffect(() => {
    if (reduced) return;
    const animation = lead.current?.animate?.([
      { opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" },
    ], { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
    return () => animation?.cancel();
  }, [metric?.id, reduced]);
  const switcher = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const group = switcher.current;
    const thumb = group?.querySelector<HTMLElement>("[data-thumb]");
    const selected = group?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!group || !thumb || !selected) return;
    const position = () => {
      thumb.style.width = selected.offsetWidth + "px";
      thumb.style.height = selected.offsetHeight + "px";
      thumb.style.transform = "translate(" + selected.offsetLeft + "px," + selected.offsetTop + "px)";
    };
    position();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(position);
    observer.observe(group);
    group.querySelectorAll("button").forEach(button => observer.observe(button));
    return () => observer.disconnect();
  }, [metric, metrics, open]);
  const onOpenChange = props.onOpenChange;
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (event.pointerType === "touch" && !root.current?.contains(event.target as Node)) {
        preview(false); expand(false); onOpenChange?.(false);
      }
    };
    document.addEventListener("pointerdown",outside);
    return () => document.removeEventListener("pointerdown",outside);
  },[open,onOpenChange]);
  if (!metric || !variants.length) return <div className={className}>{title} · {text("暂无实验数据","No experiment data")}</div>;
  const value = (v: ExperimentVariant) => v.values[metric.id];
  const valid = variants.filter(v => Number.isFinite(value(v)));
  const best = [...valid].sort((a,b) => metric.lowerIsBetter ? value(a) - value(b) : value(b) - value(a))[0];
  const base = value(variants[0]);
  const max = Math.max(1e-9, ...valid.map(v => Math.abs(value(v))));
  const lift = (v: ExperimentVariant) => {
    if (!base || !Number.isFinite(base) || !Number.isFinite(value(v))) return "—";
    const change = (value(v) - base) / Math.abs(base);
    return change.toLocaleString(locale, { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });
  };
  const colors = ["bg-fg-grey-500", "bg-foreground", "bg-fg-violet-400"];
  const minValue = Math.min(...valid.map(value));
  const maxValue = Math.max(...valid.map(value));
  // The miniature compares the range between variants. The rows use a zero baseline.
  const column = (v: ExperimentVariant) => {
    if (!Number.isFinite(value(v))) return 0;
    if (maxValue === minValue) return maxValue === 0 ? 0 : 16;
    return 9 + Math.round(14 * (value(v) - minValue) / (maxValue - minValue));
  };
  const tags = ["bg-fg-grey-100 text-fg-grey-700", "bg-foreground/10 text-foreground", "bg-fg-violet-100 text-fg-violet-700"];
  const scale = (v: ExperimentVariant) => Number.isFinite(value(v)) ? Math.abs(value(v))/max : 0;
  const change = (id: string) => {
    if (id !== metric.id) { select(id); props.onMetricChange?.(id); }
    setOpen(true);
  };
  const choose = (v: ExperimentVariant) => {
    setOpen(true);
    if (v === picked) { pickWinner(undefined); props.onClearWinner?.(); }
    else { pickWinner(v.id); onWinnerChange?.(v.id); }
  };
  const switchKey = (e: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (!["ArrowRight","ArrowLeft","ArrowDown","ArrowUp","Home","End"].includes(e.key)) return;
    e.preventDefault();
    const options = Array.from(e.currentTarget.parentElement!.querySelectorAll("button"));
    const delta = ["ArrowRight","ArrowDown","Home"].includes(e.key) ? 1 : -1;
    const start = e.key === "Home" ? -1 : e.key === "End" ? options.length : i;
    for (let n=1;n<=options.length;n++) {
      const target = options[(start+delta*n+options.length)%options.length];
      if (!target.disabled) { target.focus(); if (target.getAttribute("aria-checked") !== "true") target.click(); break; }
    }
  };
  const enter = !reduced && "motion-safe:animate-[forge-comment-in_280ms_cubic-bezier(.22,1,.36,1)_both]";
  const tabStop = picked && valid.includes(picked) ? picked : valid[0];
  return <div ref={root} data-motion={motion ?? "auto"} className={cn("@container w-full max-w-[340px] rounded-[10px] bg-background text-xs leading-4 text-fg-grey-700 shadow-xs ring-1 ring-fg-grey-200", className)}
    onPointerEnter={event => { touch.current = event.pointerType === "touch"; }}
    onMouseEnter={() => { if (!touch.current && trigger === "hover" && !open) { preview(true); props.onOpenChange?.(true); } }}
    onMouseLeave={() => { highlight(undefined); if (hover && !expanded) { preview(false); props.onOpenChange?.(false); } }}
    onKeyDown={e => { if (e.key === "Escape" && open) { e.stopPropagation(); setOpen(false); e.currentTarget.querySelector("button")?.focus(); } }}>
    <button type="button" aria-expanded={open} aria-controls={panelId} className="flex min-h-16 w-full cursor-pointer items-center gap-2.5 rounded-[10px] px-3 py-3 text-left focus-visible:outline-accent"
      onClick={() => setOpen(hover && props.open === undefined ? true : !open)}>
      <span aria-hidden="true" className="flex size-9 shrink-0 items-end justify-center gap-[3px] rounded-lg bg-fg-grey-100 p-1.5 ring-1 ring-fg-grey-200/60">
        {variants.map((v,i) => <span key={v.id} data-variant={v.id} onMouseEnter={() => highlight(v.id)} onMouseLeave={() => highlight(undefined)}
          className={cn("min-w-0 flex-1 rounded-[1.5px]",colors[i%3],emphasis === v.id && "grow-[1.5]", emphasis && emphasis !== v.id && "opacity-50",!reduced && "transition-[height,opacity,flex-grow] duration-[620ms,220ms,260ms] ease-[cubic-bezier(.22,1,.36,1)]")}
          style={{height:column(v)}}/>)}
      </span>
      <span className="min-w-0 flex-1">
        <strong className={cn("block truncate text-[13px] leading-5 font-medium text-fg-black",labelTracking(title))}>{title}</strong>
        <span className="flex items-center gap-1.5">{status && <span className={cn("inline-flex h-5 min-w-0 items-center gap-[5px] rounded-[5px] bg-fg-green-500/10 px-1.5 font-medium text-fg-green-700",labelTracking(status))}>
            <i aria-hidden className="size-1.5 shrink-0 rounded-full bg-fg-green-500 ring-2 ring-fg-green-500/15"/><span className="truncate">{status}</span></span>}
          <span className="hidden min-w-0 truncate text-fg-grey-600 @[300px]:inline">{subtitle}</span></span>
      </span>
      <span ref={lead} className="flex max-w-[max(92px,36%)] items-center rounded-md bg-fg-green-500/10 px-[7px] py-1 font-medium text-fg-green-700 tabular-nums wrap-anywhere">
        {!open && picked ? text("已选 ", "Winner ") + picked.id : best ? <>
          <span className="sr-only">{text("领先方案 ", "Leading variant ")}</span>
          {best.id}<span className="sr-only"> · </span>
          <svg aria-hidden="true" className={cn("mx-1 size-3 shrink-0",metric.lowerIsBetter && "-scale-y-100")} viewBox="0 0 12 12" stroke="currentColor" fill="none" strokeWidth="1.35" strokeLinejoin="round" strokeLinecap="round">
            <path d="m1 9 3-3 2 2 5-5M8 3h3v3" />
          </svg>{lift(best)}
        </> : "—"}
      </span>
    </button>
    <div id={panelId} inert={!open} aria-hidden={!open} className={cn("grid",open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      style={{ transition: reduced ? "none" : "grid-template-rows 520ms cubic-bezier(.22,1,.36,1), opacity " + (open ? "380ms ease 120ms" : "260ms ease") }}>
      <div className="min-h-0 overflow-hidden" onFocus={() => setOpen(true)}>
        {metrics.length > 1 && <div ref={switcher} role="radiogroup" aria-label={text("指标","Metric")} className="relative flex flex-wrap gap-1 px-3 pb-1.5">
          <span data-thumb aria-hidden className={cn("pointer-events-none absolute top-0 left-0 rounded-md bg-fg-grey-100", !reduced && "transition-[width,height,transform] duration-[90ms] ease-out")} />
          {metrics.map((m,i) => <button key={m.id} role="radio" type="button" tabIndex={metric === m ? 0 : -1} aria-checked={metric === m}
            onKeyDown={e => switchKey(e,i)} onClick={() => change(m.id)}
            className={cn("relative min-h-7 max-w-full cursor-pointer rounded-md px-2 text-[13px] leading-5 wrap-anywhere ring-1 ring-fg-grey-200/70 ring-inset pointer-coarse:min-h-9 @[300px]:px-2.5 hover:bg-foreground/5 focus-visible:outline-accent aria-checked:text-fg-black", labelTracking(m.label), !reduced && "transition-colors duration-[140ms]")}>{m.label}</button>)}
        </div>}
        <div role="radiogroup" aria-label={text("实验方案","Variants")} className="grid grid-cols-1 gap-0.5 px-1.5 pt-0.5 pb-2.5">
          {variants.map((v,i) => {
            const finite = Number.isFinite(value(v));
            const delta = i ? lift(v) : text("基准","Base");
            const better = metric.lowerIsBetter ? value(v) < base : value(v) > base;
            const formatted = finite ? value(v).toLocaleString(locale,metric.format) : "—";
            return <button key={v.id} type="button" role="radio" tabIndex={v === tabStop ? 0 : -1} aria-checked={v === picked}
              aria-label={v.id+" "+v.label+" · "+formatted+" · "+delta}
              disabled={!finite || (!onWinnerChange && !action && !props.onClearWinner)}
              onKeyDown={e => switchKey(e,i)} onClick={() => choose(v)}
              onFocus={() => { highlight(undefined); focus(v.id); }} onBlur={() => focus(undefined)}
              onMouseEnter={() => highlight(v.id)} onMouseLeave={() => highlight(undefined)}
              className={cn("flex min-h-11 w-full min-w-0 enabled:cursor-pointer disabled:cursor-default pointer-coarse:min-h-[52px] items-start gap-2 rounded-lg px-1.5 py-[7px] text-left enabled:hover:bg-fg-grey-50 focus-visible:outline-accent", emphasis === v.id && "bg-fg-grey-50",v===picked && "bg-foreground/5", !reduced && "transition-[background-color,opacity,box-shadow] duration-[120ms,220ms,160ms]")}>
              <span className={cn("grid min-h-5 min-w-5 max-w-[24%] place-items-center rounded-[5px] px-1 text-[11px] font-medium wrap-anywhere",v === picked ? "bg-foreground text-background" : tags[i%3],!reduced && "transition-colors duration-[220ms]")}>{v===picked ? <svg aria-hidden viewBox="0 0 12 12" className={cn("size-3 fill-none stroke-current",enter)}><path d="M2 6l3 3 5-6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg> : v.id}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 leading-5">
                  <span title={v.label} className={cn("min-w-0 flex-1 truncate text-[13px] text-fg-black",labelTracking(v.label))}>{v.label}</span>
                  <span className="inline-flex min-w-0 items-center overflow-hidden text-[13px] font-medium text-fg-black tabular-nums">{finite ? <AnimatedNumber value={value(v)} formatOptions={metric.format} locale={locale} motion={motion}/> : "—"}</span>
                  <span className={cn("min-w-[50px] rounded-[5px] px-1.5 text-center text-[11px] font-medium tabular-nums",labelTracking(delta), !reduced && "transition-colors duration-[240ms]", !i || !base || !finite || base === value(v) ? "bg-fg-grey-100" : better ? "bg-fg-green-500/10 text-fg-green-700" : "bg-fg-red/10 text-fg-red")}>{delta}</span>
                </span>
                <span className="mt-1.5 block h-[3px] rounded-full bg-fg-grey-100">
                  <span className={cn("block h-full origin-left rounded-full",!reduced && "transition-transform duration-[620ms] ease-[cubic-bezier(.22,1,.36,1)]",colors[i%3])} style={{transform:"scaleX("+scale(v)+")"}}/>
                </span>
              </span>
            </button>;
          })}
        </div>
        <div className="flex min-h-11 items-center justify-between gap-2 border-t border-fg-grey-100 px-3 py-1.5">
          <span role="status" className="min-w-0 truncate text-fg-grey-600">
            <span key={picked?.id ?? "idle"} className={cn("block truncate",enter, picked && "text-fg-black", !picked && labelTracking(text("选择获胜方案","Pick a winner")))}>
              {picked ? text("获胜方案 · ","Winner · ")+picked.label : onWinnerChange || action ? text("选择获胜方案","Pick a winner") : text("只读","Read only")}
            </span>
          </span>
          {picked && action && <button type="button" className={cn("max-w-[60%] shrink-0 cursor-pointer rounded-md bg-foreground px-2.5 py-1.5 font-medium text-background wrap-anywhere hover:bg-foreground/85 focus-visible:outline-accent",enter,labelTracking(action.label))} onClick={() => action.onClick(picked)}>{action.label}</button>}
        </div>
      </div>
    </div>
  </div>;
}

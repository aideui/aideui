"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { LockKeyholeLinear, ArrowLeftLinear, CheckCircleLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { fieldInput } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ComputerField = { id: string; label: string; value: string; action: string };
export type ComputerUseProps = {
  title: string;
  location: string;
  model?: ReactNode;
  children?: ReactNode;
  cursor?: { x: number; y: number; click?: number };
  failed?: boolean;
  fields: ComputerField[];
  /** Index of the current target. Pass fields.length when finished. */
  current: number;
  manual: boolean;
  onManualChange: (manual: boolean) => void;
  onChange: (field: string, value: string) => void;
  locale?: AgentLocale;
  className?: string;
};

function ControlHand() {
  return <svg aria-hidden="true" className="size-3 shrink-0" viewBox="0 0 16 16" stroke="currentColor" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.3">
    <path d="M6 8V3a1 1 0 0 1 2 0v4-5a1 1 0 0 1 2 0v5-4a1 1 0 0 1 2 0v5-2a1 1 0 0 1 2 0v4a5 5 0 0 1-9 3L2 9a1 1 0 0 1 1.5-1.3L6 10Z" />
  </svg>;
}

/** Local preview of an agent filling a browser form. The host pauses work while the user has control. */
export function ComputerUse({ title, location, model, children, cursor, failed, fields, current, manual, onManualChange, onChange, locale = "zh", className }: ComputerUseProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const index = Math.max(0, Math.min(fields.length, Math.floor(current || 0)));
  const done = index === fields.length;
  const working = !manual && !done && !failed;
  const reduced = useReducedMotion();
  const pointer = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (reduced || !cursor?.click) return;
    const press = pointer.current?.animate?.([{ transform: "none" }, { transform: "scale(.8)", offset: .4 }, { transform: "none" }], { duration: 300, easing: "ease" });
    return () => press?.cancel();
  }, [cursor?.click, reduced]);
  const [label, ...detail] = (fields[index]?.action ?? "").split(" · ");
  const action = failed ? t("操作已停止", "Stopped") : done ? t("表单已填好", "Form ready") : label;
  const clamp = (n: number) => Math.max(0, Math.min(100, n || 0));
  return <section aria-label={title} className={cn("@container w-full max-w-[600px] rounded-[14px] bg-background p-3.5 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200 [overflow-wrap:anywhere]", className)}>
    <div className="mb-3 flex h-5 items-center gap-2">
      <svg aria-hidden="true" className="w-[18px] shrink-0 fill-current" viewBox="0 0 18 16">
        {[[7.5,1.5],[3,6],[7.5,6],[12,6],[7.5,10.5]].map(([x,y],i) =>
          <rect key={i} x={x} y={y} width="3" height="3" rx=".6" className={working ? "motion-safe:animate-[forge-skeleton-pulse_1.2s_ease-in-out_infinite]" : undefined} style={{ animationDelay: i * 100 + "ms" }} />)}
      </svg>
      <strong className={cn("min-w-0 truncate max-w-[45%] font-medium leading-4", labelTracking(title))}>{title}</strong>
      {model && <span className="min-w-0 truncate text-xs text-fg-grey-700">{model}</span>}
      <span role="status" className={cn("ml-auto inline-flex shrink-0 items-center gap-[5px] rounded-md pr-[7px] pl-1.5 text-[11.5px] leading-5 font-medium", locale === "zh" && "tracking-[.04em]",
        manual ? "bg-fg-grey-100" : failed ? "bg-fg-red-50 text-fg-red-700" : done ? "bg-fg-green-50 text-fg-green-700" : "bg-fg-black/[0.06]")}>
        {manual && <ControlHand />}
        {working && <i aria-hidden className="size-[11px] rounded-full border border-current/20 border-r-current motion-safe:animate-spin motion-safe:[animation-duration:900ms]" />}
        {manual ? t("已接管", "Manual") : failed ? t("已停止", "Stopped") : done ? t("已完成", "Done") : t("操作中", "Working")}
      </span>
    </div>
    <div className="overflow-hidden rounded-md shadow-sm ring-1 ring-fg-grey-200">
      <div className="grid h-[22px] grid-cols-[1fr_minmax(0,79%)_1fr] items-center border-b border-fg-grey-200 bg-fg-grey-100 text-[10px] leading-[15px] text-fg-grey-700">
        <span aria-hidden className="flex justify-center gap-0.5 @[400px]:justify-start @[400px]:gap-1 @[400px]:ps-2">{[0,1,2].map(i => <i key={i} className="size-1 rounded-full bg-fg-grey-200 @[400px]:size-1.5" />)}</span>
        <span className="flex h-[15px] items-center justify-center gap-[5px] rounded bg-background px-2 ring-1 ring-fg-grey-200"><LockKeyholeLinear size={9} /><span className="truncate">{location}</span></span>
      </div>
      <div className={cn("relative", children == null ? "p-4" : "w-full min-h-[208px] aspect-[16/10] @[440px]:aspect-[2/1]")}>
        {children ?? fields.map((field, i) => <label key={field.id} className="flex h-20 flex-col gap-1 text-xs text-fg-grey-700">
          <span className={cn("truncate", labelTracking(field.label))}>{i < index && <span className="mr-1 text-fg-green-600" aria-hidden>✓</span>}{field.label}</span>
          <input readOnly={!manual} value={field.value} aria-current={working && index === i ? "step" : undefined}
            onChange={event => { if (manual) onChange(field.id, event.target.value); }}
            className={cn(fieldInput, working && index === i && "bg-accent-soft outline-accent")} />
        </label>)}
        {working && <span aria-hidden className="pointer-events-none absolute flex items-start text-fg-black transition-[top,left] duration-[720ms] ease-[cubic-bezier(.32,.72,.24,1)] motion-reduce:transition-none"
          style={{ left: cursor ? `min(${clamp(cursor.x)}%, 100% - 6rem)` : "calc(100% - 6rem)", top: cursor ? `min(${clamp(cursor.y)}%, 100% - 3rem)` : `${index * 5 + 3.65}rem` }}>
          <svg ref={pointer} className="origin-top-left drop-shadow-sm" width="15" height="18" viewBox="0 0 18 22" fill="currentColor"><path d="M1 1Q1 0 3 1L16 12Q17 14 15 14L10 14L6 19Q4 21 3 18Z" stroke="var(--background)" strokeLinejoin="round" /></svg>
          <span className={cn("mt-[18px] max-w-[80px] truncate rounded-[9px] bg-foreground px-[9px] py-1 text-xs leading-[17px] font-semibold text-background shadow-md", labelTracking(title))}>{title}</span>
        </span>}
      </div>
    </div>
    <ol className="sr-only">{fields.map((field,i) => <li key={field.id} aria-current={working && i === index ? "step" : undefined}>{field.action}</li>)}</ol>
    <div className="mt-3 flex min-h-9 items-center gap-2 rounded-lg bg-fg-grey-100 py-1 pr-1 pl-2.5 text-xs @[400px]:gap-3">
      <span className="flex shrink-0 items-center gap-[7px] font-medium tabular-nums">
        {done && !failed ? <CheckCircleLinear size={14} className="text-fg-green-700" /> :
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 -rotate-90 fill-none stroke-current" strokeWidth="2">
            <circle cx="8" cy="8" r="6" opacity=".15" /><circle cx="8" cy="8" r="6" pathLength="100" strokeDasharray={`${100*index/(fields.length || 1)} 100`} className="motion-safe:transition-[stroke-dasharray] motion-safe:duration-300" />
          </svg>}
        {index}/{fields.length}
      </span>
      <span key={index} className="flex min-w-0 flex-1 items-center gap-[7px] motion-safe:animate-[forge-comment-in_320ms_cubic-bezier(.32,.72,.24,1)_both]">
        {!done && <svg aria-hidden className="hidden size-3.5 shrink-0 fill-none stroke-current text-fg-grey-700 @[400px]:block" viewBox="0 0 16 16" strokeWidth="1.2">
          {index === 0 ? <><circle cx="8" cy="8" r="6" /><ellipse cx="8" cy="8" rx="2.5" ry="6" /><path d="M2 8h12" /></> :
            <><rect x="1.5" y="4" width="13" height="8" rx="2" /><path d="M4 6.5h1m1 0h1m1 0h1m1 0h1M5 9.5h6" /></>}
        </svg>}
        <span className={cn("truncate", labelTracking(action), working && "forge-text-shimmer")} style={working ? { animationDuration: "2200ms" } : undefined}>
          {action}
        </span>
        {!!detail.length && <span className={cn("hidden truncate text-[11.5px] text-fg-grey-700 @[400px]:block", labelTracking(detail.join(" · ")), working && "forge-text-shimmer")} style={working ? { animationDuration: "2200ms" } : undefined}>{detail.join(" · ")}</span>}
        {manual && <span className={cn("shrink-0 text-fg-grey-700", labelTracking(t("已暂停", "Paused")))}>{t("已暂停", "Paused")}</span>}
      </span>
      {!done && <button type="button" className={cn("flex h-7 shrink-0 cursor-pointer items-center gap-[5px] rounded-md pr-2.5 pl-2 font-medium shadow-sm ring-1 ring-fg-grey-200 hover:shadow-md focus-visible:outline-2 motion-safe:transition-[box-shadow,background-color] motion-safe:duration-[160ms]", locale === "zh" && "tracking-[.04em]", manual ? "bg-foreground text-background" : "bg-background hover:bg-fg-grey-50")} onClick={() => onManualChange(!manual)}>
        {manual ? <ArrowLeftLinear size={12} /> : <ControlHand />}
        {manual ? t("交还助手", "Hand back") : t("接管", "Take over")}
      </button>}
    </div>
  </section>;
}

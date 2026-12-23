"use client";

import { useRef, useLayoutEffect, useState, type ReactNode } from "react";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import type { MotionPreference } from "../../../lib/motion";
import { useReducedMotion } from "../../../internal/motion";
import { pick, labelTracking, formatDuration, type AgentLocale } from "./agent-utils";
import type { AgentLanesProps, LaneBlock } from "./agent-observe";

export type BlockedOnYouProps = {
  title?: ReactNode;
  lanes: AgentLanesProps["lanes"];
  /** Non-overlapping intervals per lane. A waiting interval without an end needs a decision. */
  blocks: LaneBlock[];
  /** Elapsed milliseconds, updated by the host. */
  now: number;
  /** Visible range in milliseconds, including future space. */
  windowMs?: number;
  /** Minute of day at the left edge, e.g. 540 for 09:00. */
  startMinute?: number;
  /** Record the end time on the matching waiting block after approval succeeds. */
  onApprove?: (id: string) => void;
  busy?: boolean;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const marks = ["111010101", "101111010", "111101010", "111111000"];
const colors = ["text-fg-grey-700", "text-fg-violet-700", "text-fg-cyan-600", "text-fg-yellow-600", "text-fg-grey-600", "text-fg-green-600"];
const stripe = "repeating-linear-gradient(135deg,transparent 0 5.66px,color-mix(in srgb,var(--fg-red-300) 65%,transparent) 5.66px 7.071px)";

export function BlockedOnYou({ title, lanes, blocks, now, windowMs, startMinute = 0, onApprove, busy, locale = "zh", motion, className }: BlockedOnYouProps) {
  const reduced=useReducedMotion(motion);
  const [open, setOpen] = useState<string>();
  const timeline = useRef<HTMLDivElement>(null);
  const approved = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (open !== undefined || approved.current === undefined) return;
    const trigger = Array.from(timeline.current?.querySelectorAll<HTMLButtonElement>("[data-wait-id]") ?? [])
      .find(button => button.dataset.waitId === approved.current);
    approved.current = undefined;
    trigger?.focus({ preventScroll: true });
  }, [open]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const range = Math.max(1, now, windowMs ?? 0);
  const pct = (ms: number) => `${100 * ms / range}%`;
  const clock = (ms: number) => {
    const minutes = (startMinute + Math.floor(ms / 60000)) % 1440;
    return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, "0")).join(":");
  };
  const duration = (b: LaneBlock) => Math.max(0, Math.min(now, b.end ?? now) - Math.max(0, b.start));
  const rows = lanes.map(lane => {
    const items = blocks.filter(b => b.laneId === lane.id && b.start <= now && (b.end ?? now) >= 0);
    const waits = items.filter(b => b.status === "waiting");
    return { lane, items, running: items.some(b=>b.status==="running" && b.end===undefined), total: waits.reduce((sum, b) => sum + duration(b), 0), pending: waits.filter(b => b.end === undefined) };
  });
  const pending = rows.flatMap(row => row.pending);

  const total = formatDuration(rows.reduce((sum, row) => sum + row.total, 0), locale);
  const compact = (ms: number) => {
    const mins = Math.floor(ms / 60000);
    return mins < 1 ? formatDuration(ms, locale) : (mins >= 60 ? Math.floor(mins / 60) + text("时", "h ") : "") + mins % 60 + text("分", "m");
  };
  const heading = title ?? text("等待你确认", "Blocked on you");
  const currentLabel=text("现在","Now");
  const waitLabel=text("等待","Waited");
  const grid = "grid grid-cols-[150px_minmax(444px,1fr)_58px] items-center";
  return (
    <section data-motion={reduced ? "none" : "auto"} aria-label={text("智能体工作与等待时间", "Work and wait timeline")} className={cn("@container w-full max-w-[760px] rounded-xl bg-background px-4 shadow-xs pt-3 pb-3.5 text-[13px] text-fg-black ring-1 ring-inset ring-fg-grey-200",reduced && "[&_*]:animate-none! [&_*]:transition-none! [&_*]:before:animate-none! [&_*]:after:animate-none!",className)}>
      <header className="mb-3 flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <strong className={cn("min-w-0 truncate font-medium leading-6",labelTracking(heading))}>{heading}</strong>
        <span role="status" className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-5 text-fg-grey-600 tabular-nums">
          <span className={cn("inline-flex items-center gap-1.5 rounded-md px-[7px] font-medium leading-5", pending.length > 0 && "bg-fg-red-50 text-fg-red-700")}>
            {pending.length > 0 && <span aria-hidden className="size-1.5 rounded-full bg-current motion-safe:animate-[forge-pulse-dot_1600ms_ease-in-out_infinite]" />}
            {text(`${pending.length} 项待确认`, `${pending.length} waiting`)}
          </span><span className="sr-only"> · </span>{text(`累计等待 ${total}`, `${total} lost`)}
        </span>
      </header>
      <div className="overflow-x-auto overscroll-x-contain" role="group" aria-label={text("工作时间轴", "Timeline")}>
      {/* Six half-hour intervals need at least 74px each to separate the ticks. */}
      <div ref={timeline} className="relative min-w-min">
        <div className={cn(grid, "h-6 text-[11px] text-fg-grey-600 tabular-nums")}>
          <span />
          <div className="relative h-full">
            {Array.from({ length: 7 }, (_, i) => Math.abs(i / 6 - now / range) > .09 &&
              <span key={i} className="absolute top-0.5 -translate-x-1/2 leading-4" style={{ left: pct(range * i / 6) }}>{clock(range * i / 6).replace(/^0/,"")}</span>)}
          </div>
          <span className={cn("self-start pt-0.5 text-right text-xs leading-4",labelTracking(waitLabel))}>{waitLabel}</span>
        </div>
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-[58px] left-[150px]">
          <div className="absolute inset-x-0 top-6 bottom-0 grid grid-cols-6 border-r border-dashed border-fg-grey-100">{Array.from({ length: 6 }, (_, i) => <i key={i} className="border-l border-dashed border-fg-grey-100" />)}</div>
          <span className="absolute inset-y-0 z-10 w-px bg-fg-grey-400 motion-safe:transition-[left] motion-safe:duration-[400ms] motion-safe:ease-linear" style={{ left: pct(now) }}><span className={cn("absolute top-0.5 -translate-x-1/2 rounded bg-foreground px-1 text-xs font-medium leading-4 whitespace-nowrap text-background",labelTracking(currentLabel))} title={clock(now)}>{currentLabel}</span></span>
        </div>
        <ul aria-label={text("智能体","Agents")}>
          {rows.map(({ lane, items, running, total: waited, pending: activeWaits }, i) => (
            <li key={lane.id} className={cn(grid, "relative h-11 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-fg-grey-100 last:after:absolute last:after:inset-x-0 last:after:bottom-0 last:after:h-px last:after:bg-fg-grey-100")}>
              <span className="flex min-w-0 items-center gap-2 pr-3 leading-5">
                <span aria-hidden className={cn("grid size-4 shrink-0 grid-cols-3 grid-rows-3 gap-[1.5px] p-px", colors[i % colors.length])}>
                  {lane.icon ? <span className="col-span-3 row-span-3 grid place-items-center [&_svg]:size-4">{lane.icon}</span> :
                    Array.from(marks[i % marks.length],(pixel,index)=><i key={index} className={cn("rounded-[1px] bg-current",pixel==="0" ? "opacity-20" :
                      running && !reduced && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")}
                      style={{animationDelay:(index%3+Math.floor(index/3))*120+"ms"}}/>)}
                </span>
                <span title={lane.name} className={cn("truncate font-medium",labelTracking(lane.name))}>{lane.name}</span>
              </span>
              <div className="relative h-[26px]">
                {items.map(b => {
                  const active = b.end === undefined;
                  const elapsed = duration(b);
                  const label = `${lane.name} · ${b.title} · ${formatDuration(elapsed, locale)}`;
                  const style = { left: `min(calc(${pct(Math.max(0, b.start))} + 1px), 100% - 3px)`, width: `max(3px, calc(${pct(elapsed)} - 2px))` };
                  const bar = "absolute inset-y-0 overflow-hidden rounded-md text-xs leading-[26px] motion-safe:transition-[width,left] motion-safe:duration-[400ms] motion-safe:ease-linear";
                  if (b.status !== "waiting") return <span key={b.id} title={label} aria-label={label} style={style} className={cn(bar, "ring-1 ring-current/20 ring-inset", colors[i % colors.length])}>
                    <span className={cn("block truncate bg-current/10 px-2", active && "bg-linear-to-r from-transparent to-current/20 before:absolute before:inset-0 before:bg-linear-to-r before:from-transparent before:via-current/10 before:to-transparent before:bg-size-[200%_100%] motion-safe:before:animate-[forge-shimmer_1500ms_linear_infinite] after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-current motion-safe:after:animate-[forge-pulse-dot_1100ms_ease-in-out_infinite]")}><span className="text-fg-black">{b.title}</span></span>
                  </span>;
                  const status = active ? text("等待中", "Waiting") : text("已处理", "Resolved");
                  return <AnchoredPanel key={b.id} label={label} open={open === b.id} onOpenChange={next => setOpen(current => next ? b.id : current === b.id ? undefined : current)} align="center"
                    trigger={<button type="button" data-wait-id={b.id} data-waiting={active || undefined} aria-busy={active && busy || undefined}
                      onKeyDown={event=>{
                        if(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)return;
                        const buttons=Array.from(timeline.current?.querySelectorAll<HTMLButtonElement>("[data-wait-id]") ?? []);
                        const index=buttons.indexOf(event.currentTarget);
                        const next={Home:0,End:buttons.length-1,ArrowLeft:index-1,ArrowRight:index+1}[event.key];
                        if(next===undefined || !buttons[next])return;
                        event.preventDefault();
                        buttons[next].focus();
                      }} aria-label={status + " · " + label} title={label}
                      className={cn(bar, "@container/wait flex min-w-2 cursor-pointer items-center justify-center gap-1.5 bg-fg-red-50 whitespace-nowrap text-fg-red-700 ring-1 ring-inset ring-fg-red-300/60 hover:ring-fg-red-600 focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-1", elapsed / range > .28 && "justify-between px-2", active && "min-w-4 motion-safe:animate-[aide-wait-stripe_900ms_linear_infinite] after:absolute after:inset-y-0 after:right-0 after:w-0.5 after:bg-current motion-safe:after:animate-[forge-pulse-dot_1100ms_ease-in-out_infinite]")}
                      style={{ ...style, backgroundImage: stripe, left: `min(${style.left}, 100% - ${active ? 16 : 8}px)` }}>
                      {elapsed / range > .28 && <span className="min-w-0 truncate">{b.title}</span>}
                      {elapsed / range >= .07 && <span className={cn("hidden shrink-0 font-medium tabular-nums", elapsed < 3600000 ? "@[32px]/wait:inline" : "@[56px]/wait:inline")}>{compact(elapsed)}</span>}
                    </button>}>
                    <div className="motion-safe:animate-[forge-fade-up_220ms_ease-out] w-[280px] max-w-[calc(100vw-2rem)] space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3 text-[13px] text-fg-black shadow-lg [overflow-wrap:anywhere]">
                      <div className="flex items-center justify-between gap-2">
                        <strong className={cn("font-medium leading-5",labelTracking(lane.name))}>{lane.name}</strong>
                        <span className={cn("shrink-0 rounded px-1.5 text-xs leading-5",labelTracking(status),active ? "bg-fg-red-50 text-fg-red-700" : "bg-fg-green-50 text-fg-green-700")}>{status}</span>
                      </div>
                      <p className="leading-5">{b.title}</p>
                      {b.description && <div className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{b.description}</div>}
                      <dl className={cn("grid gap-2 border-t border-fg-grey-100 pt-2 text-xs leading-[18px] tabular-nums [&_dt]:mb-0.5",locale==="zh" && "[&_dt]:tracking-[0.04em]",active?"grid-cols-2":"grid-cols-3")}>
                        <div><dt className="text-fg-grey-700">{text("发起", "Asked")}</dt>{" "}<dd>{clock(b.start)}</dd></div>
                        <div><dt className="text-fg-grey-700">{text("等待", "Waited")}</dt>{" "}<dd>{compact(elapsed)}</dd></div>
                        {b.end !== undefined && <div><dt className="text-fg-grey-700">{text("答复", "Answered")}</dt>{" "}<dd>{clock(b.end)}</dd></div>}
                      </dl>
                      {active && onApprove && <Button className={cn("rounded-md",labelTracking(text("批准","Approve")))} size="sm" disabled={busy} onClick={() => { approved.current = b.id; onApprove(b.id); setOpen(undefined); }}>{text("批准", "Approve")}</Button>}
                    </div>
                  </AnchoredPanel>;
                })}
              </div>
              <span className={cn("text-right text-xs leading-5 tabular-nums text-fg-grey-600 motion-safe:transition-colors motion-safe:duration-300", activeWaits.length > 0 && "font-medium text-fg-red-700")}>{compact(waited)}</span>
            </li>
          ))}
        </ul>
      </div>
      </div>
    </section>
  );
}

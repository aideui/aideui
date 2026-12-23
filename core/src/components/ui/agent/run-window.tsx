"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightLinear, CalendarLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RunInterval = { start: number; end: number };
export type RunWindowProps = {
  title: ReactNode;
  label: string;
  /** Minute offsets, within one day. */
  range: RunInterval;
  value: RunInterval;
  step?: number;
  now?: number;
  onChange: (interval: RunInterval) => void;
  href?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

type Handle = "start" | "move" | "end";
const clock = (minute: number) => String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0");
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? n : min));

export function RunWindow({ title, label, range, value, step = 15, now, onChange, href, locale = "zh", motion = "auto", className }: RunWindowProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointer: number; origin: number; handle: Handle; width: number; initial: RunInterval } | null>(null);
  const [preview, setPreview] = useState<RunInterval>();
  const min = clamp(Math.round(range.start), 0, 1439);
  const max = clamp(Math.round(range.end), min + 1, 1440);
  const tick = clamp(Math.round(step), 1, max - min);
  const snap = (n: number) => min + Math.round((n - min) / tick) * tick;
  const last = min + Math.floor((max - min) / tick) * tick;
  const start = clamp(snap(value.start), min, last - tick);
  const initial = { start, end: clamp(snap(value.end), start + tick, last) };
  const current = preview ?? initial;
  const duration = current.end - current.start;
  const position = (minute: number) => (minute - min) / (max - min) * 100 + "%";
  const elapsed = now === undefined ? 0 : clamp((now - current.start) / duration, 0, 1);
  const running = now !== undefined && now >= current.start && now < current.end;
  const sweep = useRef<HTMLSpanElement>(null);
  const pixels = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (reduced || !running || !sweep.current?.animate) return;
    const highlight = sweep.current.animate([{ backgroundPositionX: "120%" }, { backgroundPositionX: "-120%" }],
      { duration: 2000, iterations: Infinity });
    const pulse = Array.from(pixels.current?.children ?? [], (pixel, i) => pixel.animate(
      [1, .25, 1].map(opacity => ({ opacity, easing: "ease-in-out" })),
      { duration: 1200, delay: (i % 3 + Math.floor(i / 3)) * 120, iterations: Infinity, fill: "both" }
    ));
    return () => { highlight.cancel(); pulse.forEach(effect => effect.cancel()); };
  }, [reduced, running]);
  const handles = {
    start: { label: text("开始", "Start"), min, max: current.end - tick, value: current.start },
    move: { label, min, max: last - duration, value: current.start },
    end: { label: text("结束", "End"), min: current.start + tick, max: last, value: current.end },
  };

  function shifted(interval: RunInterval, handle: Handle, delta: number) {
    if (handle === "start") return { ...interval, start: clamp(interval.start + delta, min, interval.end - tick) };
    if (handle === "end") return { ...interval, end: clamp(interval.end + delta, interval.start + tick, last) };
    const offset = clamp(delta, min - interval.start, last - interval.end);
    return { start: interval.start + offset, end: interval.end + offset };
  }
  function update(x: number) {
    const gesture = drag.current!;
    const delta = Math.round((x - gesture.origin) / gesture.width * (max - min) / tick) * tick;
    return shifted(gesture.initial, gesture.handle, delta);
  }
  function reset() { drag.current = null; setPreview(undefined); }

  const span = max - min;
  const interval = clock(current.start) + " – " + clock(current.end);
  // Thin dense scales by whole steps, without changing how the handles snap.
  const markStep = tick * Math.max(1, Math.ceil(span / tick / 72));
  const marks = Array.from({ length: Math.ceil(span / markStep) }, (_, i) => min + i * markStep);
  marks.push(max);
  const movement = !preview && !reduced && "transition-[left,width] duration-200";
  // At the minimum expanded width, leave room for two adjacent clock labels.
  const compact = duration / span < 0.14 || (current.start - min) / span < 0.16 || (max - current.end) / span < 0.16;
  const minutes = text(" 分钟", " min");
  const length = duration < 60 ? duration + minutes :
    Math.floor(duration / 60) + text(" 小时", "h") + (duration % 60 ? " " + (duration % 60) + minutes : "");

  return <div className={cn("forge-surface-card @container w-full min-w-0 max-w-[500px] rounded-xl bg-fg-grey-50 p-0.5 text-sm leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <div className="flex min-h-12 items-center gap-2.5 pr-2.5 pl-3 py-2">
      <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-background ring-1 ring-fg-grey-200"><CalendarLinear size={16} /></span>
      <div className={cn("min-w-0 flex-1 font-medium [overflow-wrap:anywhere]",labelTracking(title))}>{title}</div>
      {href && <a href={href} className={cn("flex h-7 shrink-0 items-center gap-1.5 rounded-md bg-background pr-2 pl-2.5 text-[13px] font-medium ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 focus-visible:outline-2", labelTracking(text("打开","Open")), !reduced && "transition-colors duration-[160ms]")}>
        {text("打开", "Open")} <ArrowRightLinear size={14} className="text-fg-grey-600" />
      </a>}
    </div>
    <div className="flex min-h-[150px] flex-col justify-center rounded-[10px] bg-background px-3 py-5 text-xs leading-[18px] tabular-nums @min-[360px]:px-[18px]">
      <div className="relative mb-1.5 flex h-[26px] justify-between text-fg-grey-700 @max-[230px]:h-12 @max-[230px]:pt-6">
        {[min, max].map(time => <span key={time} className="flex flex-col gap-0.5">
          {clock(time)}<span className={cn("h-1.5 w-px bg-fg-grey-300", time === max && "self-end")} />
        </span>)}
        <span className={cn("absolute inset-x-0 top-0 text-center font-medium text-fg-black", !compact && "@min-[400px]:hidden")}>{interval}</span>
        {!compact && [current.start, current.end].map((time, i) => <span key={i} className={cn("absolute hidden -translate-x-1/2 flex-col items-center gap-0.5 font-medium text-fg-black @min-[400px]:flex", movement && "transition-[left] duration-[260ms]")}
          style={{ left: position(time) }}>{clock(time)}<span className="h-1.5 w-px bg-current" /></span>)}
      </div>
      <div ref={track} className="relative h-[38px] rounded-lg bg-fg-grey-50">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {marks.map(time => <span key={time} className={cn("absolute top-1/2 w-px -translate-y-1/2 bg-fg-grey-300",time % 60 === 0 ? "h-[18px]" : "h-3")}
            style={{ left: position(time) }} />)}
        </div>
        <div aria-hidden className={cn("absolute inset-y-0.5 overflow-hidden rounded-[7px] bg-foreground shadow-sm", movement)}
          style={{ left: position(current.start), width: duration / span * 100 + "%" }}>
          <span className={cn("absolute inset-y-0 right-0 bg-background/20", movement)}
            style={{ width: (1 - elapsed) * 100 + "%" }} />
          {running && !reduced && <span ref={sweep} className="absolute inset-0 bg-[linear-gradient(105deg,transparent_42%,var(--background)_50%,transparent_58%)] bg-size-[200%_100%] opacity-15" />}
        </div>
        {/* Preserve the true duration above while keeping all three drag targets usable. */}
        <div className={cn("@container absolute inset-y-0.5 flex items-stretch text-background", movement)}
          style={{ left: `clamp(0px, min(${position(current.start)}, ${position((current.start + current.end) / 2)} - 36px), 100% - 72px)`,
            width: `max(72px, ${duration / span * 100}%)` }}>
          {(["start", "move", "end"] as const).map(handle => {
            const spec = handles[handle];
            return <div key={handle} role="slider" tabIndex={0} aria-label={spec.label} aria-valuemin={spec.min}
              aria-valuemax={spec.max} aria-valuenow={spec.value} aria-valuetext={handle === "move" ? interval : clock(spec.value)}
              className={cn("relative flex min-w-0 touch-none select-none items-center justify-center rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-black",
                handle === "move" ? "flex-1 cursor-grab active:cursor-grabbing @min-[110px]:justify-start" : "w-6 cursor-ew-resize @max-[73px]:text-foreground @max-[73px]:[&>span]:outline-2 @max-[73px]:[&>span]:outline-background")}
              onPointerDown={e => {
                const width = track.current?.getBoundingClientRect().width;
                if (!width || drag.current || e.button !== 0) return;
                try { e.currentTarget.setPointerCapture?.(e.pointerId); }
                catch (error) { if (!(error instanceof Error && error.name === "NotFoundError")) throw error; }
                drag.current = { pointer: e.pointerId, origin: e.clientX, handle, width, initial };
                setPreview(initial);
              }}
              onPointerMove={e => { if (drag.current?.pointer === e.pointerId) setPreview(update(e.clientX)); }}
              onPointerUp={e => {
                if (drag.current?.pointer !== e.pointerId) return;
                const next = update(e.clientX);
                reset();
                onChange(next);
              }}
              onPointerCancel={e => { if (drag.current?.pointer === e.pointerId) reset(); }}
              onLostPointerCapture={e => { if (drag.current?.pointer === e.pointerId) reset(); }}
              onKeyDown={e => {
                if (e.key === "Escape") { reset(); return; }
                if (drag.current || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
                e.preventDefault();
                const delta = e.key === "Home" ? -1440 : e.key === "End" ? 1440 : e.key === "ArrowRight" || e.key === "ArrowUp" ? tick : -tick;
                onChange(shifted(initial, handle, delta));
              }}>
              {handle === "move" ? <span className="hidden min-w-0 items-center gap-[7px] @min-[110px]:flex">
                <span ref={pixels} aria-hidden className="grid size-3 shrink-0 grid-cols-3 gap-px">
                  {Array.from({ length:9 }, (_, i) => <span key={i} className="rounded-[0.5px] bg-current" />)}
                </span>
                <span className={cn("truncate font-medium", labelTracking(label))}>{label}</span>
              </span> : <span aria-hidden className="h-4 w-0.5 rounded-sm bg-current" />}
            </div>;
          })}
        </div>
        {now !== undefined && now >= min && now <= max && <span aria-hidden className="pointer-events-none absolute -inset-y-1 w-[1.5px] -translate-x-1/2 rounded-sm bg-white mix-blend-difference" style={{ left: position(now) }} />}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-0.5 text-fg-grey-700">
        <span className="min-w-0 [overflow-wrap:anywhere]"><span className={cn("text-fg-black",labelTracking(label))}>{label}</span> · {length}</span>
        {now !== undefined && <span className={cn(running && "font-medium text-fg-black", !reduced && "transition-colors duration-[220ms]")}>
          {now < current.start ? text("距开始 ", "Starts in ") + Math.ceil(current.start - now) + minutes :
            now >= current.end ? text("已结束", "Ended") :
            <><span className="sr-only">{text("运行窗口内，", "In window, ")}</span><span aria-hidden>{text("运行中 · ", "Running · ")}</span>{text("剩余 ", "")}{Math.ceil(current.end - now)}{text(" 分钟", "m left")}</>}
        </span>}
      </div>
    </div>
  </div>;
}

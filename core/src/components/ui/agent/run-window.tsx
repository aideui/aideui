"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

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

  return <AgentCard title={title} className={cn("w-full", className)}
    action={href && <a href={href} className="text-sm text-fg-blue">{text("打开", "Open")} ↗</a>}>
    <div className="flex flex-wrap justify-between gap-1 text-xs tabular-nums text-fg-grey-700">
      <span>{clock(min)}</span><strong className="text-fg-black">{clock(current.start)} – {clock(current.end)}</strong><span>{clock(max)}</span>
    </div>
    <div ref={track} className="relative my-4 h-11 rounded-lg bg-fg-grey-50">
      <div aria-hidden className="absolute inset-x-0 inset-y-3 text-fg-grey-200"
        style={{ backgroundImage: "linear-gradient(to right,currentColor 1px,transparent 1px)", backgroundSize: tick / (max - min) * 100 + "% 100%" }} />
      <div className={cn("absolute inset-y-1 flex items-stretch rounded-lg bg-fg-violet-400 text-white", !preview && !reduced && "transition-[left,width] duration-200")}
        style={{ left: position(current.start), width: duration / (max - min) * 100 + "%" }}>
        <span aria-hidden className="absolute inset-y-0 left-0 rounded-lg bg-fg-violet-800/50" style={{ width: elapsed * 100 + "%" }} />
        {(["start", "move", "end"] as const).map(handle => {
          const spec = handles[handle];
          return <div key={handle} role="slider" tabIndex={0} aria-label={spec.label} aria-valuemin={spec.min}
            aria-valuemax={spec.max} aria-valuenow={spec.value} aria-valuetext={clock(spec.value)}
            className={cn("relative flex min-w-0 touch-none select-none items-center justify-center rounded text-xs focus-visible:outline-2 focus-visible:outline-fg-black",
              handle === "move" ? "flex-1 cursor-grab active:cursor-grabbing" : "w-1/4 max-w-5 cursor-ew-resize")}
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
            onPointerCancel={reset} onLostPointerCapture={reset}
            onKeyDown={e => {
              if (e.key === "Escape") { reset(); return; }
              if (drag.current || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const delta = e.key === "Home" ? -1440 : e.key === "End" ? 1440 : e.key === "ArrowRight" ? tick : -tick;
              onChange(shifted(initial, handle, delta));
            }}>
            {handle === "move" ? <span className="truncate">{label}</span> : <span className="h-4 w-0.5 rounded bg-white" />}
          </div>;
        })}
      </div>
      {now !== undefined && now >= min && now <= max && <span aria-hidden className="pointer-events-none absolute -inset-y-1 w-px bg-fg-black" style={{ left: position(now) }} />}
    </div>
    <div className="flex flex-wrap justify-between gap-1 text-xs text-fg-grey-700">
      <span>{label} · {duration}{text(" 分钟", " min")}</span>
      {now !== undefined && <span>{now < current.start ? text("距开始 ", "Starts in ") + (current.start - now) + text(" 分钟", " min") :
        now >= current.end ? text("已结束", "Ended") : text("运行窗口内", "In window")}</span>}
    </div>
  </AgentCard>;
}

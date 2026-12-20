"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AgentCard, rowAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ProgressTrackerProps = {
  items: { id: string; label: string }[];
  defaultCompleted?: string[];
  /** Demonstrate completion in order. Manual edits pause playback. */
  autoPlay?: boolean;
  /** Called only for manual changes, never for animated previews. */
  onChange?: (completed: string[]) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ProgressTracker({ items, defaultCompleted = [], autoPlay = false, onChange, title, locale = "zh", motion, className }: ProgressTrackerProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [checked, setChecked] = useState(() => new Set(defaultCompleted));
  const [playing, setPlaying] = useState(autoPlay);
  const next = items.find(item => !checked.has(item.id));
  const done = items.filter(item => checked.has(item.id)).length;
  const running = autoPlay && playing && !reduced && !!next;
  const nextId = next?.id;
  useEffect(() => {
    if (!running || nextId === undefined) return;
    const timer = setTimeout(() => setChecked(prev => new Set(prev).add(nextId)), 1200);
    return () => clearTimeout(timer);
  }, [running, nextId]);
  if (!items.length) return <p>{text("暂无任务", "No tasks")}</p>;
  if (new Set(items.map(item => item.id)).size !== items.length) return <p role="alert">{text("任务编号重复", "Duplicate task IDs")}</p>;
  function toggle(id: string) {
    setPlaying(false);
    const updated = new Set(checked);
    if (updated.has(id)) updated.delete(id);
    else updated.add(id);
    setChecked(updated);
    onChange?.(items.filter(entry => updated.has(entry.id)).map(entry => entry.id));
  }
  return <AgentCard title={title ?? text("快速上手", "Getting started")} className={cn("w-full", className)}
    action={<span className="text-xs tabular-nums text-fg-grey-700">{done} / {items.length}</span>}>
    <div role="progressbar" aria-label={text("完成进度", "Completion")} aria-valuemin={0} aria-valuenow={done} aria-valuemax={items.length}
      className="mb-3 h-1.5 overflow-hidden rounded-full bg-fg-grey-100">
      <div className={cn("h-full rounded-full bg-accent", !reduced && "transition-[width] duration-300")} style={{ width: done / items.length * 100 + "%" }} />
    </div>
    {items.map(item => {
      const complete = checked.has(item.id);
      return <label key={item.id} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-1 text-sm hover:bg-fg-grey-50">
        <input type="checkbox" className="peer sr-only" checked={complete} onChange={() => toggle(item.id)}
          onKeyDown={event => {
            if (event.key !== " " || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (!event.repeat) toggle(item.id);
          }} />
        <svg aria-hidden="true" className="size-5 shrink-0 rounded-full peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="10" strokeWidth="1.5" stroke="currentColor" fill="none" className="text-fg-grey-300" />
          {complete && <>
            <circle cx="12" cy="12" r="11" className={cn("origin-center fill-accent", !reduced && "animate-[forge-check-fill_300ms_ease-out_both]")} />
            <path d="M7 12l3.5 3.5L17 9" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
              pathLength="1" strokeDasharray="1" className={cn(!reduced && "animate-[forge-check-draw_200ms_160ms_ease-out_both]")} />
          </>}
        </svg>
        <span className={cn("min-w-0 wrap-anywhere", complete ? "text-fg-grey-500 line-through" : "text-fg-black")}>{item.label}</span>
      </label>;
    })}
    {autoPlay && !reduced && <button type="button" className={cn(rowAction, "mt-3")} onClick={() => {
      if (!next) setChecked(new Set());
      setPlaying(!running);
    }}>{!next ? text("重播", "Replay") : running ? text("暂停", "Pause") : text("继续", "Resume")}</button>}
  </AgentCard>;
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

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

const easing = "cubic-bezier(0.22, 1, 0.36, 1)";

function TrackerCheck({ complete, reduced }: { complete: boolean; reduced: boolean }) {
  const icon = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (reduced || !complete) return;
    const pop = icon.current?.animate?.([
      { transform: "scale(.9)", easing }, { transform: "scale(1.08)", offset: .6, easing }, { transform: "scale(1)" },
    ], 560);
    return () => pop?.cancel();
  }, [complete, reduced]);
  return <svg ref={icon} data-flow="pop" aria-hidden viewBox="0 0 24 24"
    className={cn("size-[18px] shrink-0 rounded-full ring-1 ring-inset peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-foreground",
      complete ? "bg-foreground ring-foreground" : "ring-fg-grey-400",
      !reduced && "transition-[background-color,box-shadow] duration-[220ms] ease-[cubic-bezier(.22,1,.36,1)]")}>
    <path d="M6.5 12.5l3.5 3.5 7.5-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
      pathLength="1" strokeDasharray="1" strokeDashoffset={complete ? 0 : 1} className={cn("text-background",
        !reduced && "transition-[stroke-dashoffset] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]", complete && "delay-[160ms]")}/>
  </svg>;
}

export function ProgressTracker({ items, defaultCompleted = [], autoPlay = false, onChange, title, locale = "zh", motion, className }: ProgressTrackerProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [checked, setChecked] = useState(() => new Set(defaultCompleted));
  const [playing, setPlaying] = useState(autoPlay);
  const next = items.find(item => !checked.has(item.id));
  const done = items.filter(item => checked.has(item.id)).length;
  const running = autoPlay && playing && !reduced && !!next;
  const nextId = next?.id;
  // Let the initial checks settle before advancing a prefilled demo.
  const opening = useRef(autoPlay && done > 0 && !!next);
  useEffect(() => {
    if (!running || nextId === undefined) return;
    const timer = setTimeout(() => {
      opening.current = false;
      setChecked(prev => new Set(prev).add(nextId));
    }, opening.current ? 2400 : 1200);
    return () => clearTimeout(timer);
  }, [running, nextId]);
  const card = useRef<HTMLElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const shine = useRef<HTMLSpanElement>(null);
  const hasItems = items.length > 0 && new Set(items.map(item => item.id)).size === items.length;
  useEffect(() => {
    if (reduced || !card.current?.animate) return;
    const entrance = [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }];
    const panel = card.current.animate(entrance, { duration: 520, easing });
    const rows = Array.from(card.current.querySelectorAll("li"), (row, i) =>
      row.animate([{ ...entrance[0], filter: "blur(3px)" }, { ...entrance[1], filter: "none" }],
        { duration: 640, delay: 180 + i * 90, easing, fill: "backwards" }));
    return () => { panel.cancel(); rows.forEach(row => row.cancel()); };
  }, [reduced, hasItems]);
  useEffect(() => {
    if (reduced || !hasItems) return;
    const roll = count.current?.animate?.([{ opacity: 0, transform: "translateY(60%)" }, { opacity: 1, transform: "none" }], { duration: 560, easing });
    const sweep = shine.current?.animate?.([{ opacity: 1, backgroundPosition: "120% 0" }, { opacity: 0, backgroundPosition: "-20% 0" }], { duration: 1400, easing: "ease-out" });
    return () => { roll?.cancel(); sweep?.cancel(); };
  }, [done, reduced, hasItems]);
  if (!items.length) return <p>{text("暂无任务", "No tasks")}</p>;
  if (!hasItems) return <p role="alert">{text("任务编号重复", "Duplicate task IDs")}</p>;
  function toggle(id: string) {
    opening.current = false;
    setPlaying(false);
    const updated = new Set(checked);
    if (updated.has(id)) updated.delete(id);
    else updated.add(id);
    setChecked(updated);
    onChange?.(items.filter(entry => updated.has(entry.id)).map(entry => entry.id));
  }
  return <div className={cn("w-full max-w-[380px] text-[13px] leading-5 text-fg-black",className)}>
    <section ref={card} className="forge-surface-card rounded-[11px] bg-background px-[7px] pt-4 pb-[7px] ring-1 ring-inset ring-fg-grey-200">
      <header className="flex items-center justify-between gap-3 px-[11px]">
        <h3 className="text-[17px] font-medium leading-[27px]">{title ?? text("快速上手","Getting started")}</h3>
        <span className="inline-flex items-center overflow-hidden text-fg-grey-600 tabular-nums">
          <span ref={count} data-flow="roll" className="text-fg-black">{done}</span><span>/{items.length}</span>
        </span>
      </header>
      <div role="progressbar" aria-label={text("完成进度","Completion")} aria-valuemin={0} aria-valuenow={done} aria-valuemax={items.length}
        aria-valuetext={text(`已完成 ${done} 项，共 ${items.length} 项`,`${done} of ${items.length} done`)}
        className="mx-[11px] mt-[11px] mb-2 h-[5px] overflow-hidden rounded-sm bg-fg-grey-100">
        <div className={cn("h-full origin-left overflow-hidden rounded-sm bg-foreground", !reduced && "transition-transform duration-[1100ms] ease-[cubic-bezier(.22,1,.36,1)]")}
          style={{transform:`scaleX(${done/items.length})`}}>
          <span ref={shine} className="block h-full bg-[linear-gradient(110deg,transparent_40%,var(--background)_50%,transparent_60%)] bg-size-[220%_100%] opacity-0"/>
        </div>
      </div>
      <ul>{items.map(item=>{
        const complete=checked.has(item.id);
        return <li key={item.id}><label className="flex min-h-9 cursor-pointer items-center gap-[11px] rounded-md px-[11px] py-1.5 text-[14px] leading-[22px] hover:bg-fg-grey-50">
          <input type="checkbox" className="peer sr-only" checked={complete} onChange={()=>toggle(item.id)}
            onKeyDown={event=>{
              if(event.key!==" " || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if(!event.repeat) toggle(item.id);
            }}/>
          <TrackerCheck complete={complete} reduced={reduced}/>
          <span dir="auto" className={cn("min-w-0 wrap-anywhere bg-[linear-gradient(currentColor,currentColor)] bg-left bg-no-repeat",
            labelTracking(item.label), complete && "text-fg-grey-600", !reduced && "transition-[color,background-size] duration-[300ms,620ms] ease-[ease,cubic-bezier(.22,1,.36,1)]", !reduced && complete && "delay-[0ms,220ms]")}
            style={{backgroundSize:complete?"100% 1px":"0% 1px"}}>{item.label}</span>
        </label></li>;
      })}</ul>
    </section>
    {autoPlay && !reduced && <button type="button" className="mt-2 ml-auto block cursor-pointer text-fg-grey-700 hover:underline" onClick={()=>{
      opening.current = false;
      if(!next) setChecked(new Set());
      setPlaying(!running);
    }}>{!next?text("重播","Replay"):running?text("暂停","Pause"):text("继续","Resume")}</button>}
  </div>;
}

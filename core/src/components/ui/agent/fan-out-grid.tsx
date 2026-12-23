"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Modal } from "../modal";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

const colors = {
  done: "bg-fg-green-500/20 ring-fg-green-500/[.38]",
  running: "bg-foreground/15 ring-foreground/25",
  retrying: "bg-fg-yellow-500/25 ring-fg-yellow-500/50",
  failed: "bg-fg-red/25 ring-fg-red/60",
  pending: "bg-foreground/[.035] ring-foreground/[.07]",
};
type State = keyof typeof colors;
const legend = ["done", "running", "retrying", "failed"] as const;
export type FanOutGridProps = {
  title: string;
  tasks: { id: string; label: string; state: State; meta?: string; result?: string }[];
  cost: number;
  secondsLeft?: number;
  elapsedSeconds?: number;
  onRetry?: (id: string) => void;
  /** Pause the activity sheen while retaining interaction feedback. */
  paused?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

export function FanOutGrid({ title, tasks, cost, secondsLeft, elapsedSeconds, onRetry, paused, motion, locale = "zh", className }: FanOutGridProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { done: t("完成", "Done"), running: t("执行中", "Running"), retrying: t("重试中", "Retrying"),
    failed: t("失败", "Failed"), pending: t("排队", "Pending") };
  const reduced = useReducedMotion(motion);
  const [focus, setFocus] = useState<string>();
  const [opened, open] = useState<string>();
  const [dialogVisible, showDialog] = useState(false);
  const [highlight, setHighlight] = useState<State>();
  const [preview, emphasize] = useState<State>();
  const [hover, setHover] = useState<string>();
  const current = tasks.find(task => task.id === focus) ?? tasks[0];
  const run = tasks.find(task => task.id === opened);
  const visible = !!run && dialogVisible;
  const counts = { done: 0, running: 0, retrying: 0, failed: 0, pending: 0 };
  for (const task of tasks) counts[task.state]++;
  const active = highlight && counts[highlight] ? highlight : undefined;
  const filter = preview && counts[preview] ? preview : active;
  const inspected = !visible && tasks.find(task => task.id === hover);
  const failed = tasks.filter(task => task.state === "failed");
  const eta = secondsLeft != null && secondsLeft > 0
    ? secondsLeft < 1 ? Math.round(secondsLeft * 1000) + "ms" : Number(secondsLeft.toFixed(secondsLeft >= 10 ? 0 : 1)) + "s"
    : null;
  const finished = counts.done + counts.failed === tasks.length && elapsedSeconds != null;
  const help = useId();
  const tooltipId = useId();
  const cells = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, State>());
  useLayoutEffect(() => {
    const grid = cells.current;
    if (reduced || !grid?.animate) {
      previous.current.clear();
      return;
    }
    const ease = "cubic-bezier(.32,.72,.24,1)";
    tasks.forEach(({ id, state }, i) => {
      const element = grid.children[i];
      const before = previous.current.get(id);
      if (state === before) return;
      if (state === "done" || state === "failed") {
        element.animate([
          { transform: "scale(.7)", easing: ease },
          { transform: "scale(1.18)", offset: .55, easing: ease },
          { transform: "scale(1)" },
        ], { duration: 420 });
      } else if (!before) {
        element.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }],
          { duration: 420, delay: Math.min(i, 240) * 2, easing: ease, fill: "backwards" });
      }
    });
    previous.current = new Map(tasks.map(task => [task.id, task.state]));
  }, [reduced, tasks]);
  const cell = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const anchor = cell.current;
    const bubble = tip.current;
    const panel = bubble?.parentElement;
    if (!anchor || !bubble || !panel) return;
    const position = () => {
      const x = anchor.offsetLeft + (anchor.offsetWidth - bubble.offsetWidth) / 2;
      const left = Math.max(8, Math.min(x, panel.clientWidth - bubble.offsetWidth - 8));
      const above = anchor.offsetTop - bubble.offsetHeight - 10;
      const below = above < 4 && anchor.getBoundingClientRect().bottom + bubble.offsetHeight + 12 <= window.innerHeight;
      bubble.style.left = left + "px";
      bubble.style.top = (below ? anchor.offsetTop + anchor.offsetHeight + 10 : above) + "px";
      bubble.dataset.side = below ? "below" : "above";
    };
    position();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(position);
    observer?.observe(panel);
    observer?.observe(bubble);
    window.addEventListener("scroll", position, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", position, true);
    };
  }, [inspected, tasks.length]);

  return <section className={cn("w-full min-w-0 max-w-[756px] space-y-4 text-[13px] leading-5 text-fg-black tabular-nums", className)}
    onKeyDown={event => {
      if (event.key !== "Escape" || visible || (!hover && !filter)) return;
      event.stopPropagation();
      setHover(undefined);
      setHighlight(undefined);
      emphasize(undefined);
    }}>
    <header className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
      <h3 className="mr-auto flex min-w-0 flex-wrap items-center gap-2">
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
          <circle cx="3" cy="8" r="1.9"/>
          {[1.6, 6.2, 10.8].map((y, i) => <rect key={y} x="10.2" y={y} width="3.6" height="3.6" rx="1" opacity={.9 - i * .3}/>)}
          <path d="M4.9 8H7q.9 0 1-.9l.4-2.4q.1-.9 1-.9h.6M4.9 8h5.1M4.9 8H7q.9 0 1 .9l.4 2.4q.1.9 1 .9h.6" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round"/>
        </svg>
        <span className={cn("font-medium", labelTracking(t("并行任务","Fan-out")))}>{t("并行任务","Fan-out")}</span>
        <span title={title} dir="auto" className="text-fg-grey-700 wrap-anywhere">{title}</span>
      </h3>
      <div className="flex flex-wrap items-center gap-x-3.5 text-xs leading-4">
        <span className="font-medium">{counts.done}<span className="font-normal text-fg-grey-700"> / {tasks.length}</span></span><span className="font-medium">${cost.toFixed(2)}</span>
        <span className="text-fg-grey-700">{finished
          ? t("用时 ", "Finished in ") + elapsedSeconds + "s"
          : eta ? t("剩余约 " + eta, "~" + eta + " left") : null}</span>
      </div>
    </header>
    <div className="relative flex flex-col gap-3 rounded-[10px] bg-background px-4 py-3.5 shadow-xs ring-1 ring-fg-grey-200">
      <span hidden id={help}>{tasks.length + t(" 项任务，使用方向键移动，回车查看详情", " tasks, use arrow keys to move and Enter for details")}</span>
      <div ref={cells} role="group" aria-label={title} aria-describedby={help}
        className="-mx-0.5 grid auto-rows-[12px] gap-1 rounded-md p-0.5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(12px,1fr))" }}>
        {tasks.map((task, i) => <button type="button" key={task.id} tabIndex={task === current ? 0 : -1}
          ref={inspected === task ? cell : undefined}
          aria-describedby={inspected === task ? tooltipId : undefined} aria-label={task.label + " · " + labels[task.state]} aria-haspopup="dialog" data-state={task.state}
          onMouseEnter={() => setHover(task.id)} onMouseLeave={() => setHover(undefined)}
          onFocus={() => { setFocus(task.id); setHover(task.id); }} onBlur={() => setHover(undefined)}
          onClick={() => { setFocus(task.id); setHover(undefined); open(task.id); showDialog(true); }}
          onKeyDown={event => {
            const grid = event.currentTarget.parentElement!;
            const columns = Math.max(1, getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length);
            const jumps: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowUp: i - columns, ArrowDown: i + columns, Home: 0, End: tasks.length - 1 };
            if (!Object.hasOwn(jumps, event.key)) return;
            event.preventDefault();
            (grid.children[jumps[event.key]] as HTMLElement | undefined)?.focus();
          }}
          className={cn("relative cursor-pointer rounded-[3px] ring-[0.5px] ring-inset before:absolute before:-inset-0.5 hover:z-10 hover:scale-125 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-fg-black",
            colors[task.state], filter && filter !== task.state && "opacity-20 hover:opacity-100 focus-visible:opacity-100",
            !reduced && "transition-[background-color,box-shadow,opacity,scale] duration-[360ms,200ms,220ms,160ms] ease-[ease]")}>
          {!reduced && task.state === "running" && <span aria-hidden
            style={{animationPlayState:paused ? "paused" : "running", animationDelay: -i * 97 + "ms"}}
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-linear-to-r from-transparent via-foreground/20 to-transparent bg-size-[220%_100%] motion-safe:animate-[forge-loading-sheen_1300ms_linear_infinite]"/>}
          {!reduced && task.state === "retrying" && <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] bg-background/90 motion-safe:animate-[pulse_2200ms_ease-in-out_infinite]"
            style={{ animationPlayState: paused ? "paused" : "running", opacity: 0 }}/>}
        </button>)}
      </div>
      <div className="-mx-1.5 -my-[3px] flex min-h-6 flex-wrap items-center gap-x-0.5 gap-y-1 text-xs leading-4">
        {legend.map(state => (state === "done" || counts[state] > 0) &&
          <button type="button" key={state} disabled={!counts[state]} aria-pressed={active === state}
            onMouseEnter={() => emphasize(state)} onMouseLeave={() => emphasize(undefined)}
            className={cn("flex min-h-6 cursor-pointer items-center disabled:cursor-default gap-1.5 rounded-md px-1.5 text-fg-grey-700 hover:bg-foreground/5 hover:text-fg-black focus-visible:outline-accent aria-pressed:bg-foreground/10 aria-pressed:text-fg-black",
              !reduced && "transition-[color,background-color,opacity] duration-[160ms,160ms,200ms]")}
            onClick={() => { emphasize(undefined); setHighlight(active === state ? undefined : state); }}>
            <span className={cn("size-2 rounded-[2.5px] ring-[0.5px] ring-inset", colors[state])} /><span className="text-fg-black">{counts[state]}</span> <span className={labelTracking(labels[state])}>{labels[state]}</span>
          </button>)}
        {failed.length > 0 && onRetry && <button type="button"
          className={cn("ml-auto inline-flex min-h-6 cursor-pointer items-center gap-[5px] rounded-md px-1.5 font-medium text-fg-red-700 hover:bg-fg-red-50 focus-visible:outline-accent",
            labelTracking(t("重试失败项", "Retry failed")), !reduced && "motion-safe:animate-[forge-delegate-in_260ms_cubic-bezier(.32,.72,.24,1)] transition-colors duration-[160ms]")}
          onClick={event => {
            if (event.currentTarget === document.activeElement) cells.current?.querySelector<HTMLButtonElement>('[data-state="failed"]')?.focus({ preventScroll: true });
            failed.forEach(task => onRetry(task.id));
          }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M20 2v4a10 10 0 1 0 2 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"/></svg>
          {t("重试失败项", "Retry failed")}</button>}
      </div>
      {inspected && <div id={tooltipId} ref={tip} role="tooltip"
        className={cn("pointer-events-none absolute z-20 grid max-w-[calc(100%-16px)] gap-0.5 rounded-lg bg-background px-3 py-2 text-xs leading-[18px] text-fg-grey-700 shadow-md ring-1 ring-fg-grey-200 wrap-anywhere",
          !reduced && "motion-safe:animate-[forge-delegate-in_160ms_ease-out]")}>
        <span className="flex items-center justify-between gap-3">
          <span dir="auto" className="font-medium text-fg-black">{inspected.label}</span><span className="sr-only"> · </span>
          <span className={cn("shrink-0 rounded-[5px] px-1.5 text-[11px] leading-[18px]", labelTracking(labels[inspected.state]), colors[inspected.state],
            inspected.state === "failed" ? "text-fg-red-700" : inspected.state === "done" ? "text-fg-green-700" : "text-fg-black")}>{labels[inspected.state]}</span>
        </span>
        {inspected.meta && <span>{inspected.meta}</span>}
        {inspected.result && <span dir="auto" className="text-fg-black">{inspected.result}</span>}
      </div>}
      <p role="status" aria-atomic="true" className="sr-only">{t("完成", "Done")} {counts.done}/{tasks.length} · {labels.failed} {failed.length}</p>
      <Modal open={visible} onOpenChange={showDialog} title={run?.label ?? ""} locale={locale} motion={motion}>
        {run && <div className="space-y-3 text-xs leading-[18px]"><p role="status">{title} · {t("运行", "Run")} {run.id} · {labels[run.state]}</p>
          {(run.meta || run.result) && <div className="space-y-0.5 text-fg-grey-700">
            {run.meta && <p>{run.meta}</p>}{run.result && <p dir="auto" className="text-fg-black wrap-anywhere">{run.result}</p>}
          </div>}
          {run.state === "failed" && onRetry && <button className={cn("cursor-pointer rounded-lg border border-fg-grey-200 px-3 py-2 text-[13px] leading-5 text-fg-black hover:bg-fg-grey-50", labelTracking(t("重试","Retry")))} type="button" onClick={() => onRetry(run.id)}>{t("重试", "Retry")}</button>}
        </div>}
      </Modal>
    </div>
  </section>;
}

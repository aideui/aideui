"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type SetupGroup = {
  id: string;
  title: string;
  tasks: { id: string; label: string; done: boolean }[];
};

export type SetupGuideProps = {
  groups: SetupGroup[];
  /** Only the first unfinished task in each group is available. Completed tasks can still be unchecked. */
  sequential?: boolean;
  onToggle: (groupId: string, taskId: string, done: boolean) => void;
  title?: string;
  onEdit?: () => void;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};

function animateCheck(mark: SVGSVGElement | null) {
  if (!mark?.animate || mark.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  mark.animate([{ opacity: 0, transform: "scale(.5)" }, { opacity: 1, transform: "none" }],
    { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
}

/** A grouped checklist that keeps disclosure state when minimized. */
export function SetupGuide({ groups, sequential = false, onToggle, title, onEdit, onClose, locale = "zh", className }: SetupGuideProps) {
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const id = useId();
  const tasks = groups.flatMap(group => group.tasks);
  const done = tasks.filter(task => task.done).length;
  const heading = title ?? pick(locale, "新手引导", "Setup guide");
  const count = <span className="text-xs leading-[18px] tabular-nums text-fg-grey-700" role="status">{done}/{tasks.length}</span>;
  const action = "inline-flex min-h-7 min-w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black motion-safe:transition-colors motion-safe:duration-100 focus-visible:outline-2 focus-visible:-outline-offset-2";
  return (
    <section aria-label={heading} className={cn("forge-surface-card w-full max-w-[320px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200", className)}>
      <div className="px-4 pt-3 pb-[11px]">
        <div className="-mr-1.5 flex items-center gap-0.5">
          <h3 dir="auto" title={heading} className={cn("mr-2.5 min-w-0 flex-1 text-[15px] font-medium leading-6 [overflow-wrap:anywhere]", labelTracking(heading))}>{heading}</h3>
          {onEdit && <button type="button" className={cn(action, "px-2 font-medium", labelTracking(pick(locale, "编辑", "Edit")))} onClick={onEdit}>{pick(locale, "编辑", "Edit")}</button>}
          <button type="button" aria-expanded={!minimized} aria-label={minimized ? pick(locale, "展开" + heading, "Expand " + heading) : pick(locale, "最小化", "Minimize setup guide")}
            className={action} aria-controls={id + "-groups"} onClick={() => setMinimized(!minimized)}>
            {minimized && <span className="sr-only">{heading}{done}/{tasks.length}</span>}
            <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.2">
              <path d={minimized ? "M9 7l5-5h-4m4 0v4M7 9l-5 5h4m-4 0v-4" : "M2 14l5-5H2m5 0v5M14 2L9 7h5M9 7V2"} />
            </svg>
          </button>
          {onClose && <button type="button" aria-label={pick(locale, "关闭引导", "Close setup guide")} className={action} onClick={onClose}>
            <svg aria-hidden viewBox="0 0 16 16" className="size-4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.3"><path d="M4 4l8 8M4 12l8-8"/></svg>
          </button>}
        </div>
        <div className="mt-[7px] flex items-center gap-2.5">
          <div role="progressbar" aria-label={heading} aria-valuemin={0} aria-valuemax={Math.max(1, tasks.length)} aria-valuenow={done} aria-valuetext={done + "/" + tasks.length}
            className="h-1 flex-1 overflow-hidden rounded-sm bg-fg-grey-100">
            <div className="h-full origin-left rounded-sm bg-foreground motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.22,1,.36,1)] rtl:origin-right" style={{ transform: "scaleX(" + done / Math.max(1, tasks.length) + ")" }} />
          </div>
          {count}
        </div>
      </div>
      <div id={id + "-groups"} inert={minimized || undefined} aria-hidden={minimized || undefined}
        className={cn("grid motion-safe:[transition:grid-template-rows_420ms_cubic-bezier(.22,1,.36,1),opacity_260ms_ease]", minimized ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]")}>
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-0.5 border-t-[0.5px] border-fg-grey-200 p-1">
            {groups.map((group, index) => {
              const open = expanded[group.id] ?? index === 0;
              const next = group.tasks.findIndex(task => !task.done);
              const complete = group.tasks.length > 0 && next === -1;
              return (
                <div key={group.id} className={cn("rounded-lg motion-safe:transition-colors motion-safe:duration-200", open ? "bg-foreground/[.025]" : "hover:bg-foreground/[.025]")}>
                  <button type="button" aria-expanded={open} aria-controls={id + index} onClick={() => setExpanded({ ...expanded, [group.id]: !open })}
                    className="flex min-h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-lg py-2 pr-2 pl-3 text-left font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-100">
                    <span className={cn("motion-safe:transition-colors motion-safe:duration-300 [overflow-wrap:anywhere]", labelTracking(group.title), complete && "text-fg-grey-700 line-through")}>{group.title}</span>
                    <AltArrowDownLinear aria-hidden size={16} className={cn("shrink-0 text-fg-grey-700 motion-safe:transition-transform motion-safe:duration-[320ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]", open && "rotate-180")} />
                  </button>
                  <div id={id + index} inert={!open || undefined} aria-hidden={!open || undefined}
                    className={cn("grid motion-safe:transition-[grid-template-rows] motion-safe:duration-[380ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]", open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                    <div className="min-h-0 overflow-hidden">
                      <ul className="px-1 pb-1.5">
                        {group.tasks.map((task, taskIndex) => {
                          const later = taskIndex > next && !task.done;
                          const locked = sequential && later;
                          return (
                            <li key={task.id}>
                              <label data-state={task.done ? "done" : locked ? "locked" : later ? "pending" : "current"}
                                className={cn("flex min-h-8 items-center gap-2.5 rounded-md px-2 py-1.5 motion-safe:[transition:color_260ms_ease,transform_320ms_cubic-bezier(.22,1,.36,1),opacity_260ms_ease,background-color_100ms_ease]",
                                  locked ? "cursor-default text-fg-grey-600" : "cursor-pointer hover:bg-fg-grey-100",
                                  (task.done || (later && !locked)) && "text-fg-grey-700", !open && "[transform:translateY(-4px)] opacity-0")}>
                                <input type="checkbox" disabled={locked} checked={task.done} onChange={event => onToggle(group.id, task.id, event.target.checked)} className="peer sr-only" />
                                <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded-full border border-fg-grey-400 motion-safe:transition-colors motion-safe:duration-[160ms] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2",
                                  later && "border-dashed", task.done && "border-foreground bg-foreground text-background")}>
                                  {task.done && <svg ref={animateCheck} viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M2 6l3 3 5-6"/></svg>}
                                </span>
                                <span dir="auto" className={cn("[overflow-wrap:anywhere]", labelTracking(task.label), task.done && "line-through")}>{task.label}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export type PanelTip = {
  id: string;
  title: string;
  description: ReactNode;
  action: string;
  done?: boolean;
  primary?: boolean;
};

export type TipsPanelProps = {
  tips: PanelTip[];
  footerNote?: ReactNode;
  /** Mark the tip complete in the parent after its action succeeds. */
  onAction: (id: string) => void;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};

function revealTip(card: HTMLLIElement | null) {
  if (!card?.animate || card.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const position = Number(card.dataset.index);
  const effect = card.animate([
    { opacity: 0, transform: "translateY(4px)" },
    { opacity: 1, transform: "none" },
  ], { duration: 480, delay: 80 + Math.min(position, 8) * 50, easing: "cubic-bezier(.22,1,.36,1)", fill: "both" });
  return () => effect.cancel();
}

function revealCompletion(label: HTMLSpanElement | null) {
  if (!label?.animate || label.closest("[inert]") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const effect = label.animate([{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }],
    { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
  return () => effect.cancel();
}

/** A scrollable grid of actionable tips with a shared completion counter. */
export function TipsPanel({ tips, onAction, onClose, footerNote, locale = "zh", className }: TipsPanelProps) {
  const done = tips.filter(tip => tip.done).length;
  const titleId = useId();
  const focused = useRef<string | null>(null);
  const title = pick(locale, "使用技巧", "Tips");
  const close = pick(locale, "关闭", "Close");
  const completed = pick(locale, "已完成", "Done");
  const action = "inline-flex min-h-7 cursor-pointer items-center justify-center rounded-md px-2.5 py-1 font-medium shadow-xs active:scale-[.97] motion-safe:[transition:background-color_140ms_ease,box-shadow_140ms_ease,transform_160ms_ease] focus-visible:outline-2 focus-visible:outline-offset-2";
  const secondary = "bg-background text-fg-black ring-1 ring-fg-grey-200 hover:bg-fg-grey-50";
  return (
    <section aria-labelledby={titleId} className={cn("forge-surface-card @container w-full min-w-0 max-w-[720px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200", className)}>
      <header className="flex min-h-[49px] flex-wrap items-center justify-between gap-3 border-b border-fg-grey-200 px-4 py-3">
        <h3 id={titleId} className={cn("text-[15px] leading-6 font-medium",labelTracking(title))}>{title}</h3>
        <span role="status" className="text-xs leading-4 text-fg-grey-700 tabular-nums">{done}/{tips.length} {pick(locale, "已完成", "done")}</span>
      </header>
      <ul className="grid max-h-[330px] grid-cols-1 gap-2 overflow-y-auto overscroll-contain p-3 @min-[420px]:grid-cols-2 @min-[620px]:grid-cols-3">
        {tips.map((tip, i) => (
          <li key={tip.id} ref={revealTip} data-index={i} data-done={tip.done || undefined}
            className={cn("flex min-h-[126px] min-w-0 flex-col items-start gap-0.5 rounded-lg p-3 ring-1 ring-inset ring-fg-grey-200 motion-safe:[transition:background-color_260ms_ease] [overflow-wrap:anywhere]",
              i < tips.length - 3 && "@min-[620px]:min-h-[146px]", tip.done && "bg-foreground/[.016]")}>
            <h4 dir="auto" className={cn("font-medium",labelTracking(tip.title))}>{tip.title}</h4>
            <div dir="auto" className="mb-2.5 flex-1 text-xs leading-[18px] text-fg-grey-700">{tip.description}</div>
            {tip.done ? <span tabIndex={-1} role="status" aria-label={tip.title + " · " + completed}
              ref={el => {
                // Keep keyboard focus in the same card when the host confirms the action.
                if (el && focused.current === tip.id && document.activeElement === document.body) {
                  focused.current = null;
                  el.focus({ preventScroll: true });
                }
              }}
              className={cn("rounded font-medium text-fg-green-700 focus-visible:outline-2",labelTracking(completed))}>
              <span ref={revealCompletion} className="flex min-h-7 items-center gap-1.5">
                <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
                  <circle cx="8" cy="8" r="6.5" fill="currentColor"/>
                  <path d="M5.5 8.1 7.3 10l3.3-3.7" stroke="var(--background)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                </svg>
                {completed}
              </span>
            </span> : <button type="button" aria-label={tip.action + " · " + tip.title}
              className={cn(action, "max-w-full", labelTracking(tip.action), tip.primary ? "bg-foreground text-background hover:opacity-90" : secondary)}
              onFocus={() => { focused.current = tip.id; }} onBlur={() => { focused.current = null; }}
              onClick={() => onAction(tip.id)}>{tip.action}</button>}
          </li>
        ))}
      </ul>
      {(footerNote || onClose) && <footer className="flex min-h-11 items-center gap-3 border-t border-fg-grey-200 px-2 py-[7.5px]">
        {footerNote && <div className="min-w-0 pl-1 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">{footerNote}</div>}
        {onClose && <button type="button" className={cn(action, secondary, "ml-auto shrink-0", labelTracking(close))} onClick={onClose}>{close}</button>}
      </footer>}
    </section>
  );
}

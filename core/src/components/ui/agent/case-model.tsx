"use client";

import { cn } from "../../../lib/utils";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircleLinear, FlagLinear, UserLinear } from "../../../icons";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AgentMark } from "./agent-mark";
import { AgentLinks } from "./agent-links";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CaseTask = {
  id: string;
  title: string;
  owner: string;
  /** Task or milestone IDs. A missing prerequisite keeps the task blocked. */
  requires?: string[];
  optional?: boolean;
  manual?: boolean;
  icon?: ReactNode;
  /** Time spent on this step, in seconds. */
  seconds?: number;
};
export type CaseStage = {
  title: string;
  tasks: CaseTask[];
  milestone: { id: string; title: string };
};
export type CaseModelProps = {
  stages: CaseStage[];
  completed: string[];
  planned: string[];
  /** Named external prerequisites, such as documents received by the case. */
  documents?: { id: string; label: string; received: boolean }[];
  /** Hold a host-driven run during inspection. Actions move inside the detail card. */
  onInspect?: (id?: string) => void;
  onAction?: (id: string, action: "plan" | "complete") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function passTask(node: HTMLSpanElement | null) {
  if (!node?.animate) return;
  const animation=node.animate([
    {opacity:0,transform:"translateX(-110%)"},
    {opacity:1,offset:.18}, {opacity:1,offset:.78},
    {opacity:0,transform:"translateX(110%)"},
  ],{duration:1150,easing:"cubic-bezier(.35,.05,.45,.95)"});
  return ()=>animation.cancel();
}

export function CaseModel({ stages, motion="auto", completed, planned, documents = [], onInspect, onAction, locale = "zh", className }: CaseModelProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const reduced=useReducedMotion(motion);
  const viewport=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const node=viewport.current;
    if (!node) return;
    const fade=()=>{
      const left=node.scrollLeft>1;
      const right=node.scrollLeft+node.clientWidth<node.scrollWidth-1;
      node.style.maskImage=left || right ? `linear-gradient(to right, ${left?"transparent":"black"}, black 14px, black calc(100% - 14px), ${right?"transparent":"black"})` : "";
    };
    fade();
    const observer=typeof ResizeObserver==="undefined" ? null : new ResizeObserver(fade);
    observer?.observe(node);
    node.addEventListener("scroll",fade,{passive:true});
    return ()=>{observer?.disconnect();node.removeEventListener("scroll",fade);};
  },[stages.length]);
  const [open, setOpen] = useState<string>();
  const root = useRef<HTMLElement>(null);
  const returnTo = useRef<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (open !== undefined || returnTo.current === undefined) return;
    const node = Array.from(root.current?.querySelectorAll<HTMLElement>("[data-link-node]") ?? [])
      .find(el => el.dataset.linkNode === returnTo.current);
    returnTo.current = undefined;
    node?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
  }, [open]);
  function inspect(next?: string) {
    setOpen(next);
    onInspect?.(next);
  }
  const done = new Set([...completed, ...documents.filter(d => d.received).map(d => d.id)]);
  const names = new Map(documents.map(d => [d.id, d.label]));
  for (const stage of stages) for (const node of [...stage.tasks, stage.milestone]) names.set(node.id, node.title);
  const included = (task: CaseTask) => !task.optional || planned.includes(task.id) || done.has(task.id);
  const stagesByNode = new Map<string, number>();
  stages.forEach(({ tasks, milestone }, i) => {
    for (const node of [...tasks, milestone]) stagesByNode.set(node.id, i);
    if (tasks.filter(included).every(task => done.has(task.id))) done.add(milestone.id);
  });
  // Long stages expose their milestone in the header, with the outgoing
  // connector anchored to the final included task instead of crossing the list.
  const anchors = new Map(stages.filter(stage => stage.tasks.length >= 3).map(stage =>
    [stage.milestone.id, stage.tasks.filter(included).at(-1)?.id ?? stage.milestone.id]));
  const edges = stages.flatMap(({ tasks, milestone }, i) => {
    const nodes = tasks.length >= 3 ? tasks : [...tasks, { ...milestone, requires: tasks.filter(included).map(task => task.id) }];
    return nodes.flatMap((task, index) => (task.requires ?? []).filter(from =>
      stagesByNode.has(from) && (stagesByNode.get(from) !== i || nodes[index - 1]?.id === from)
    ).map(from => ({
      from: anchors.get(from) ?? from, to: task.id, horizontal: stagesByNode.get(from) !== i,
      color: done.has(from) ? "text-fg-black" : "text-fg-grey-400 [stroke-dasharray:0.025_0.035]",
      revision: !reduced && done.has(from) ? "complete" : undefined,
    })));
  });
  function details(id: string, title: string, stage: string, state: string, prerequisites: string[], trigger: React.ReactElement, action?: ReactNode) {
    return <AnchoredPanel label={title} open={open === id} onOpenChange={next => {
      if (next || open === id) inspect(next ? id : undefined);
    }} trigger={trigger} align="center">
      <div className="w-64 max-w-[calc(100vw-2rem)] space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3 text-[13px] leading-5 text-fg-black shadow-lg [overflow-wrap:anywhere]">
        <div className="flex items-start justify-between gap-2">
          <strong className={cn("font-medium",labelTracking(title))}>{title}</strong>
          <button type="button" aria-label={t("关闭详情", "Close details")} className="size-5 shrink-0 cursor-pointer rounded hover:bg-fg-grey-100" onClick={() => inspect()}>×</button>
        </div>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{stage} · {state}</p>
        {prerequisites.length > 0 && <ul aria-label={t("前置条件", "Prerequisites")}>
          {prerequisites.map(key => <li key={key} className="flex gap-2">
            <span className={done.has(key) ? "text-fg-green-700" : "text-fg-grey-600"}>{done.has(key) ? "✓" : "○"}</span>
            {names.get(key) ?? key}<span className="sr-only">{done.has(key) ? t("已满足", "Met") : t("等待中", "Waiting")}</span>
          </li>)}
        </ul>}
        {action}
      </div>
    </AnchoredPanel>;
  }
  return <section ref={root} data-motion={reduced ? "none" : "auto"} dir="ltr" aria-label={t("案例计划", "Case plan")} className={cn("forge-surface-card w-full min-w-0 rounded-[16px] bg-background text-xs text-fg-black ring-1 ring-fg-grey-200 ring-inset", className)}>
    <div ref={viewport} className="overflow-x-auto overscroll-x-contain rounded-[inherit]" onScroll={() => { if (open) inspect(); }}>
      <div className="relative flex gap-[7.14%] px-[14.8px] pt-[17.3px] pb-[10.4px]" style={{ minWidth: stages.length * 196 + Math.max(0, stages.length - 1) * 51 + 30 }}>
        <AgentLinks edges={edges} fleet durationMs={1000} />
        {stages.map(({ tasks, milestone, title }, i) => {
          const reached = done.has(milestone.id);
          const status = reached ? t("已达成", "Reached") : t("待达成", "Pending");
          const compact = anchors.has(milestone.id);
          const milestoneButton = <div data-link-node={milestone.id} className={cn("relative min-w-0", !compact && "mt-[24.25px]")}>
            {details(milestone.id, milestone.title, title, status, tasks.filter(included).map(task => task.id),
              <button type="button" aria-label={milestone.title + " · " + status} className={cn("flex w-full cursor-pointer items-center gap-1.5 rounded-full bg-background text-xs leading-[18px] shadow-xs hover:ring-1 hover:ring-fg-grey-300 motion-safe:transition-shadow motion-safe:duration-200", compact ? "h-5 px-1" : "h-[29.4px] px-2")}>
                {!compact && tasks.length > 0 && <span aria-hidden className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border border-fg-grey-500 bg-background" />}
                {reached ? <CheckCircleLinear size={14} className="shrink-0 text-fg-green-700 motion-safe:animate-[forge-checklist-pop_420ms_ease-out]" /> : <FlagLinear size={14} className="shrink-0 text-fg-grey-600" />}
                <span title={milestone.title} className={cn("truncate",labelTracking(milestone.title))}>{milestone.title}</span>
              </button>)}
          </div>;
          return <section key={milestone.id} className="min-h-[330.3px] min-w-0 flex-1 rounded-[14px] bg-fg-grey-50 px-[13.85px] pt-2 pb-3 ring-1 ring-inset ring-fg-grey-100">
            <div className="mb-[11.8px] flex h-5 items-center justify-between gap-1">
              <h3 title={title} className={cn("min-w-0 truncate rounded bg-background px-1.5 text-xs leading-[18px] text-fg-grey-700",labelTracking(title))}>{title}</h3>
              {compact && milestoneButton}
            </div>
            <ol className="space-y-[24.25px]">
              {tasks.map((task, j) => {
                const prerequisites = task.requires ?? [];
                const met = prerequisites.filter(id => done.has(id)).length;
                const finished = done.has(task.id);
                const optional = !included(task);
                const ready = !finished && !optional && met === prerequisites.length;
                const action = optional && !reached ? "plan" : ready ? "complete" : undefined;
                const button = action === "plan" ? t("加入计划", "Plan") : task.manual ? t("确认", "Confirm") : t("完成", "Complete");
                const state = finished ? t("已完成", "Done") : optional ? t("可选", "Optional") : !ready ? t("等待条件", "Waiting") : task.manual ? t("待确认", "Review") : t("进行中", "Working");
                const duration = task.seconds !== undefined ? Math.floor(task.seconds) + t(" 秒", "s") : "";
                const apply = () => {
                  if (action && onAction) onAction(task.id, action);
                  if (open) {
                    returnTo.current = task.id;
                    inspect();
                  }
                };
                return <li key={task.id} data-link-node={task.id} data-state={finished ? "done" : optional ? "optional" : ready ? "ready" : "waiting"} className={cn("relative h-[72.6px] rounded-[10px] border bg-background shadow-xs motion-safe:transition-[box-shadow,border-color] motion-safe:duration-[200ms,300ms]", optional ? "border-dashed border-fg-grey-300" : "border-fg-grey-200")}>
                  {finished && !reduced && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                    <span ref={passTask} className="absolute inset-0 bg-linear-to-r from-transparent via-fg-black/10 to-transparent opacity-0"/>
                  </span>}
                  {details(task.id, task.title, title, [task.owner, state, duration].filter(Boolean).join(" · "), prerequisites,
                    <button type="button" aria-label={[task.title, task.owner, state, task.optional && !optional && t("可选", "Optional")].filter(Boolean).join(" · ")}
                      className="flex size-full cursor-pointer flex-col justify-between rounded-[10px] px-1 py-[3.5px] text-left hover:ring-1 hover:ring-fg-grey-300">
                      <span className={cn("absolute size-2 rotate-45 rounded-[2px] border motion-safe:transition-colors motion-safe:duration-[260ms]", j ? "-top-1 left-1/2 -translate-x-1/2" : "top-1/2 -left-1 -translate-y-1/2", finished || ready ? "border-fg-black bg-foreground" : "border-fg-grey-500 bg-background")} />
                      <span className="flex h-9 w-full items-center gap-2 px-1.5">
                        <span className={cn("grid size-6 shrink-0 place-items-center rounded-md bg-background shadow-xs ring-1 ring-fg-grey-100", ["text-fg-black", "text-fg-violet-700", "text-fg-cyan-700", "text-fg-red-700"][(2 * i + j) % 4])}>
                          {task.icon ?? (task.manual ? <UserLinear size={16} /> : <AgentMark className={cn("size-3.5", ready && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} />)}
                        </span>
                        <span className="min-w-0">
                          <span dir="auto" title={task.title} className={cn("block truncate text-[13px] leading-4 font-medium",labelTracking(task.title))}>{task.title}</span>
                          <span dir="auto" title={task.owner} className={cn("mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700",labelTracking(task.owner))}>{task.owner}</span>
                        </span>
                      </span>
                      <span className="flex h-[26px] w-full items-center justify-between rounded-[7px] bg-fg-grey-50 px-1 text-xs leading-[18px] text-fg-grey-700 tabular-nums">
                        <span className={cn("rounded px-1 text-xs leading-[18px] motion-safe:transition-colors motion-safe:duration-300",labelTracking(state), finished ? "bg-fg-green-50 text-fg-green-700" : ready ? "bg-fg-grey-100 text-fg-black font-medium" : "bg-fg-grey-100")}>{finished && <span aria-hidden>✓ </span>}<span className={cn(ready && !task.manual && !reduced && "forge-text-shimmer [animation-duration:1800ms]!")}>{state}</span></span>
                        {(!action || !onAction || onInspect) && (ready || finished ? duration : optional ? t("未计划", "Unplanned") :
                          <span className="flex items-center gap-1 tabular-nums"><svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" strokeWidth="1.5">
                            <circle cx="6" cy="6" r="4.5" stroke="currentColor" className="text-fg-grey-200"/>
                            <circle cx="6" cy="6" r="4.5" stroke="currentColor" pathLength="1" transform="rotate(-90 6 6)" strokeDasharray={met / (prerequisites.length || 1)+" 1"} className="text-fg-black motion-safe:transition-[stroke-dasharray] motion-safe:duration-[400ms]"/>
                          </svg>{met}/{prerequisites.length}</span>)}
                      </span>
                    </button>,
                    action && onAction && <button type="button" className={cn("cursor-pointer rounded-lg bg-foreground px-3 py-1.5 text-background",labelTracking(button))} onClick={apply}>{button}</button>)}
                  {action && onAction && !onInspect && <button type="button" className={cn("absolute right-2 bottom-2 cursor-pointer rounded px-1 text-xs font-medium underline",labelTracking(button))} onClick={apply}>{button}</button>}
                </li>;
              })}
            </ol>
            {!compact && milestoneButton}
          </section>;
        })}
      </div>
    </div>
  </section>;
}

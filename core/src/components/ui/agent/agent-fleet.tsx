"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Popover } from "../popover";
import { CheckCircleLinear, ChatRoundLinear, DangerTriangleLinear, StarsLinear } from "../../../icons";
import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { AgentMark } from "./agent-mark";
import { AgentLinks } from "./agent-links";
import type { MotionPreference } from "../../../lib/motion";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type FleetAgent = {
  /** Unique across the fleet. Metrics exclude descendants. */
  id: string;
  name: string;
  model: string;
  task: string;
  status: "running" | "needs-you" | "done" | "failed" | "queued";
  avatar?: ReactNode;
  tools?: ReactNode[];
  steps?: string[];
  cost: number;
  duration: number;
  taskCount?: number;
  children?: FleetAgent[];
};

export type AgentFleetProps = {
  agents: FleetAgent[];
  defaultAgentId?: string;
  /** Milliseconds between lead changes. Selecting a lead stops rotation. */
  cycleMs?: number;
  onTaskAction?: (id: string, action: "approve" | "reject" | "retry" | "dismiss") => void;
  onAnswer?: (id: string) => void;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function descendants(agent: FleetAgent): FleetAgent[] {
  return [agent, ...(agent.children ?? []).flatMap(descendants)];
}

export function AgentFleet({ agents, defaultAgentId, cycleMs, onAnswer, onTaskAction, motion: preference = "auto", locale = "zh", className }: AgentFleetProps) {
  const treeId = useId();
  const reduced = useReducedMotion() || preference === "none";
  const [selected, setSelected] = useState(defaultAgentId);
  const [manual, setManual] = useState(false);
  const [hovered, hover] = useState(false);
  const [focused, focus] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const [collapsed, collapse] = useState(false);
  const [opened, open] = useState<string>();
  const current = agents.find(a => a.id === selected) ?? agents[0];
  const all = agents.flatMap(descendants);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { running: t("运行中", "Running"), "needs-you": t("待回复", "Needs you"), done: t("已完成", "Done"), failed: t("失败", "Failed"), queued: t("排队中","Queued") };
  const tones = { running: "bg-fg-grey-100 text-fg-black", "needs-you": "bg-fg-yellow-500/15 text-fg-yellow-800", done: "bg-fg-green-500/10 text-fg-green-800", failed: "bg-fg-red/10 text-fg-red", queued:"bg-fg-grey-100 text-fg-grey-700" } as const;
  const branch = current && !collapsed ? descendants(current) : [];
  const edges = branch.flatMap(a => (a.children ?? []).map(child => ({ from: a.id, to: child.id, color: child.status === "queued" ? "text-fg-grey-400" : "text-fg-grey-700", revision: reduced ? undefined : current.id })));
  const index = agents.indexOf(current);
  const nextId = agents[(index+1) % agents.length]?.id;
  // Lead rows have an 8px gap, tree rows a 10px gap. Align centres within the column.
  const treeHeight = Math.max(0, (branch.length - 1)*106-10);
  const offset = Math.min(Math.max(0, agents.length*104-8-treeHeight), Math.max(0, index*104+48-treeHeight/2));
  useEffect(() => {
    if (!cycleMs || !nextId || nextId === current?.id || manual || hovered || focused || opened || reduced) return;
    const leaving: Animation[] = [];
    const exit = setTimeout(() => {
      const cards = panel.current?.querySelectorAll<HTMLElement>("[data-fleet-card]");
      const ease = "cubic-bezier(.32,.72,.24,1)";
      const timing = (delay: number): KeyframeAnimationOptions => ({ duration: 220, delay, easing: ease, fill: "forwards" });
      cards?.forEach((node,i) => {
        if (node.animate) leaving.push(node.animate([{opacity:1},{opacity:0,transform:"translateX(-8px) scale(.97)"}], timing(Math.min(4,cards.length-i-1)*50)));
      });
      panel.current?.querySelectorAll<SVGPathElement>("svg path[pathLength]").forEach((line,i,lines) => {
        if (line.animate) leaving.push(line.animate([{strokeDasharray:"1 0"},{strokeDasharray:"0 1"}],timing(Math.min(4,lines.length-i-1)*50)));
      });
    }, Math.max(0, cycleMs - 220 - Math.min(4, Math.max(0, branch.length - 2))*50));
    const timer = setTimeout(() => setSelected(nextId), cycleMs);
    return () => { clearTimeout(exit); clearTimeout(timer); leaving.forEach(animation => animation.cancel()); };
  },[cycleMs,current?.id,nextId,manual,hovered,focused,opened,reduced,branch.length]);

  function card(a: FleetAgent, lead: boolean, order = 0) {
    const group = lead ? descendants(a) : [a];
    const total = group.length-1;
    const completed = group.slice(1).filter(item => item.status === "done").length;
    const summary = (["needs-you", "failed", "running", "queued", "done"] as const).flatMap(state => {
      const n = group.slice(1).filter(item => item.status === state).length;
      return n ? [(state === "running" ? n + "/" + total : n) + " " + labels[state]] : [];
    });
    const expanded = a === current && !collapsed;
    const answer = onAnswer && a.status === "needs-you";
    const resolve = !lead && onTaskAction && a.status === "failed";
    const count = a.steps?.length ?? a.taskCount;
    const elapsed = a.duration >= 60000 && a.duration < 3600000
      ? Math.floor(a.duration / 60000) + t(" 分 ", "m ") + String(Math.floor(a.duration / 1000) % 60).padStart(2, "0") + t(" 秒", "s")
      : formatDuration(a.duration, locale);
    const trigger = <button type="button" data-lead={lead || undefined} aria-pressed={lead ? expanded : undefined}
        aria-expanded={lead ? expanded : opened === a.id} aria-controls={expanded ? treeId : undefined}
        aria-haspopup={lead ? undefined : "dialog"} onClick={!lead ? undefined : () => {
          setManual(true);
          open(undefined);
          collapse(expanded);
          setSelected(a.id);
        }} onKeyDown={e => {
          if (!lead) return;
          const i = agents.indexOf(a);
          const next = { Home: 0, End: agents.length - 1, ArrowUp: Math.max(i-1, 0), ArrowDown: Math.min(i+1, agents.length-1) };
          if (!Object.hasOwn(next, e.key)) return;
          e.preventDefault();
          e.currentTarget.closest("section")?.querySelectorAll<HTMLButtonElement>("[data-lead]")[next[e.key as keyof typeof next]]?.focus();
        }} className="flex h-24 w-full cursor-pointer flex-col justify-between rounded-[inherit] px-2.5 pt-2.5 pb-2 text-left text-xs leading-4 text-fg-grey-700 hover:bg-fg-black/[0.025] focus-visible:outline-2">
        <span className="flex w-full items-start gap-2">
          <span aria-hidden className="grid size-[22px] shrink-0 place-items-center self-center rounded-md text-fg-black ring-1 ring-fg-grey-200">{a.avatar ?? <AgentMark />}</span>
          <span className="mr-auto min-w-0"><strong title={a.name} className={cn("block truncate text-[13px] font-medium text-fg-black", labelTracking(a.name))}>{a.name}</strong><span title={a.model} className="block truncate text-[11px] leading-[14px]">{a.model}</span></span>
          <span className={cn("flex h-[18px] shrink-0 items-center gap-1 rounded pr-1.5 pl-1 text-[11px] font-medium", tones[a.status], labelTracking(labels[a.status]))}>
            {a.status === "failed" ? <DangerTriangleLinear size={12} /> : a.status === "done" ? <CheckCircleLinear size={12} /> : a.status === "needs-you" ? <ChatRoundLinear size={12} /> :
              <span aria-hidden className={cn("size-3 rounded-full border border-current", a.status === "running" && "border-t-transparent", a.status === "running" && !reduced && "motion-safe:animate-[spin_900ms_linear_infinite]")} />}{labels[a.status]}
          </span>
        </span>
        <span title={a.task} className="flex w-full items-center gap-1.5">
          {!!a.tools?.length && <span aria-hidden className="flex max-w-1/2 shrink-0 -space-x-1 overflow-hidden rounded">{a.tools.map((tool,i) =>
            <span key={i} className="grid size-4 place-items-center rounded bg-background text-fg-grey-900 ring-1 ring-fg-grey-200">{tool}</span>)}</span>}
          <span className="truncate">{a.task}</span>
        </span>
        <span className={cn("flex h-5 w-full items-center justify-between gap-1 text-[11px] tabular-nums", lead && !answer && "flex-row-reverse")}>
          <span className="shrink-0"><strong className="relative font-medium text-fg-black">${group.reduce((n, item) => n + item.cost, 0).toFixed(2)}
            {a.status === "running" && !reduced && <span aria-hidden className="forge-shimmer pointer-events-none absolute inset-0 opacity-40" style={{animationDuration:"1100ms"}} />}</strong>{a.duration > 0 && <> · {elapsed}</>}</span>
          {!answer && !resolve && <span className="flex min-w-0 items-center gap-[5px]">
            {total > 0 && <svg aria-hidden width="10" height="10" viewBox="0 0 10 10" className="shrink-0 -rotate-90" fill="none" stroke="currentColor">
              <circle cx="5" cy="5" r="4.3" /><circle cx="5" cy="5" r="2.3" strokeWidth="3" pathLength="1" className={!reduced ? "motion-safe:transition-[stroke-dasharray] motion-safe:duration-[600ms]" : undefined} strokeDasharray={completed/total + " 1"} />
            </svg>}
            <span className="truncate">{summary[0] || (count != null ? t(count + " 项任务", count + " tasks") : "")}</span>
          </span>}
        </span>
      </button>;
    const actionClass = cn("cursor-pointer rounded-md border border-fg-grey-200 bg-background px-2 py-0.5 text-xs hover:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]", locale === "zh" && "tracking-[0.04em]");
    // Measure the resting rectangle so the line ends stay attached during entry.
    return <div data-link-node={a.id} className={cn("relative min-w-0", lead && !reduced && "motion-safe:transition-opacity motion-safe:duration-[320ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]", lead && !collapsed && !expanded && "opacity-50 hover:opacity-100 focus-within:opacity-100")}>
      {((lead && expanded) || !lead) && !!a.children?.length && <span aria-hidden className={cn("pointer-events-none absolute bottom-0 left-2 z-10 size-[6.5px] -translate-x-1/2 translate-y-1/2 rounded-full border border-fg-grey-700 bg-background", lead ? "@min-[616px]:bottom-1/2 @min-[616px]:left-full" : "@min-[616px]:left-5", !reduced && "motion-safe:animate-[sd-forge-answer-in_200ms_ease-out]")} />}
      <motion.div data-fleet-card={lead ? undefined : a.id}
        initial={lead || reduced ? false : { opacity: 0, x: -8, scale: .98 }} animate={lead ? undefined : { opacity: 1, x: 0, scale: 1 }}
        transition={{ duration: reduced ? 0 : .36, delay: reduced ? 0 : .09 + Math.min(order, 5) * .05, ease: [.32,.72,.24,1] }}
        className={cn("relative bg-background shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:shadow-sm motion-safe:transition-shadow motion-safe:duration-200", lead ? "rounded-[10px]" : "rounded-lg")}>
        {lead ? trigger : <Popover trigger={trigger} title={t(a.name + "的任务","Tasks of " + a.name)} align="start" width="312px" sideOffset={6} className="gap-2 p-3 [--forge-motion-enter-duration:220ms]"
          open={opened === a.id} onOpenChange={value => open(prev => value ? a.id : prev === a.id ? undefined : prev)}>
          <div><p className="text-[13px] leading-5 text-fg-grey-800 wrap-anywhere">{a.task}</p>
          <p className={cn("mt-0.5 text-xs leading-[18px] text-fg-grey-700",a.status === "failed" && "text-fg-red")}>{a.model} · {labels[a.status]} · {elapsed}</p></div>
          {(answer || resolve || (a.status === "needs-you" && onTaskAction)) && <div className="flex flex-wrap justify-end gap-2">
            {answer && <button type="button" className={actionClass} onClick={() => { open(undefined); onAnswer(a.id); }}>{t("回复","Answer")}</button>}
            {onTaskAction && (a.status === "failed" ? (["dismiss", "retry"] as const) : (["reject", "approve"] as const)).map(action =>
              <button type="button" key={action} className={cn(actionClass,(action === "approve" || action === "retry") && "border-foreground bg-foreground text-background hover:bg-foreground/85")} onClick={() => { onTaskAction(a.id, action); open(undefined); }}>
                {{ retry: t("重试", "Retry"), dismiss: t("忽略", "Dismiss"), approve: t("批准", "Approve"), reject: t("拒绝", "Reject") }[action]}
              </button>)}
          </div>}
          {!!a.steps?.length && <>
            <p className="flex justify-between border-t border-fg-grey-200 pt-2 text-xs"><strong className="font-medium">{t("任务","Tasks")}</strong>
              <span className="text-fg-grey-700">{a.status === "done" ? a.steps.length : a.status === "queued" ? 0 : a.steps.length-1}/{a.steps.length} {t("已完成","done")}</span>
            </p>
            <ol className="rounded-lg bg-fg-grey-50 p-1 text-[13px]">{a.steps.map((step,i) => {
              const pending = a.status === "queued" || (i === a.steps!.length-1 && a.status !== "done");
              return <li key={i} className="flex items-center gap-2 px-1.5 py-1.5 motion-safe:animate-[sd-forge-answer-in_260ms_ease-out_both]" style={{animationDelay:i*50+"ms"}}>
                {pending ? <AgentMark /> : <CheckCircleLinear size={13} className="shrink-0 text-fg-grey-700" />}
                <span className="min-w-0 flex-1 wrap-anywhere">{step}</span>
                {pending && <span className={cn("text-xs",a.status === "failed" && "text-fg-red")}>{labels[a.status]}</span>}
              </li>;
            })}</ol>
          </>}
        </Popover>}
        {(answer || resolve) && <button type="button" aria-label={(answer ? t("回复", "Answer") : t("处理","Resolve")) + " · " + a.name}
          className={cn(actionClass,"absolute right-2 bottom-1.5 min-h-6 text-[11px]")} onClick={() => answer ? onAnswer(a.id) : open(a.id)}>{answer ? t("回复", "Answer") : t("处理","Resolve")}</button>}
      </motion.div>
    </div>;
  }

  function tree(nodes: FleetAgent[], depth = 0): React.ReactNode {
    return <ul role={depth ? "group" : "tree"} aria-label={depth ? undefined : current.name + t("的子助手", " subagents")} className="space-y-2.5">
      {nodes.map(a => <li role="treeitem" aria-selected={opened === a.id} aria-label={a.name + " · " + labels[a.status]} key={a.id}>
        <div className={depth ? undefined : "@min-[616px]:w-60"}>{card(a, false, branch.indexOf(a) - 1)}</div>
        {!!a.children?.length && <div className={cn("mt-2.5", depth < 2 && "ml-5 @min-[616px]:ml-8")}>{tree(a.children, depth + 1)}</div>}
      </li>)}
    </ul>;
  }

  return <section data-motion={preference} onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}
    onFocus={() => focus(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) focus(false); }}
    className={cn("@container mx-auto w-full max-w-[616px] min-w-0 text-fg-black", className)}>
    <header className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-grey-700 tabular-nums @max-[410px]:text-[11px]">
      <h3 className={cn("mr-auto flex items-center gap-2 text-[13px] leading-5 font-medium text-fg-black @max-[410px]:w-full", labelTracking(t("助手集群", "Fleet")))}><StarsLinear size={16} />{t("助手集群", "Fleet")}</h3>
      <div aria-live="polite" aria-atomic="true" className="flex flex-wrap gap-x-2.5 gap-y-1">
        <span>{agents.length} {t("负责人", "leads")} / {all.length - agents.length} {t("子助手", "subagents")}</span>
        <span>{labels.running} {all.filter(a => a.status === "running").length}</span>
      <span>{labels["needs-you"]} {all.filter(a => a.status === "needs-you").length}</span>
      </div>
      <strong className="relative min-w-11 text-right font-medium text-fg-black">${all.reduce((n, a) => n + a.cost, 0).toFixed(2)}
        {!reduced && all.some(a => a.status === "running") && <span aria-hidden className="forge-shimmer pointer-events-none absolute inset-0 opacity-40" style={{animationDuration:"1100ms"}} />}</strong>
    </header>
    {current ? <div ref={panel} style={{ "--fleet-height": Math.max(agents.length*104-8, treeHeight) + "px" } as React.CSSProperties} className="relative grid grid-cols-1 content-start items-start gap-y-2 @min-[616px]:auto-rows-[96px] @min-[616px]:min-h-(--fleet-height) @min-[616px]:grid-cols-[288px_minmax(0,1fr)] @min-[616px]:gap-x-14">
      <AgentLinks fleet horizontal durationMs={420} edges={edges} />
      {agents.map(a => <div key={a.id} className="contents">
        <div className="col-start-1">{card(a, true)}</div>
        {a === current && !collapsed && <div id={treeId} className="relative ml-5 @min-[616px]:col-start-2 @min-[616px]:row-start-1 @min-[616px]:ml-0 @min-[616px]:mt-(--fleet-offset) @min-[616px]:[grid-row-end:var(--fleet-end)]" style={{ "--fleet-end": agents.length + 1, "--fleet-offset": offset + "px" } as React.CSSProperties}>
          {a.children?.length ? tree(a.children) : <p className="p-3 text-xs text-fg-grey-700">{t("未分配子助手", "No subagents")}</p>}
        </div>}
      </div>)}
    </div> : <p className="text-xs">{t("暂无助手", "No agents")}</p>}
  </section>;
}

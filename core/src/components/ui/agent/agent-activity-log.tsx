"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentLogEntry = {
  id: string;
  /** Earlier event IDs. Use multiple parents to merge branches. Defaults to the preceding entry. */
  parents?: string[];
  lane: number;
  phase?: string;
  agent: string;
  text: string;
  time: string;
  chip?: { label: string; href?: string; icon?: ReactNode };
  quote?: string;
  result?: string;
  status?: "running" | "done" | "failed";
  /** Short description announced before the event. */
  kind?: string;
  decision?: "pending" | "approved" | "deferred";
};

export type AgentActivityLogProps = {
  title: string;
  entries: AgentLogEntry[];
  streaming?: boolean;
  action?: ReactNode;
  onDecision?: (id: string, choice: "approved" | "deferred") => void;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const tones = ["text-fg-black", "text-fg-violet-700", "text-fg-green-700", "text-fg-yellow-700"];
const actionClass = "min-h-[26px] cursor-pointer rounded-[7px] px-[11px] text-[12.5px] font-medium text-fg-black motion-safe:transition-[background-color,opacity,transform] motion-safe:duration-150 motion-safe:active:scale-[.97] pointer-coarse:min-h-9 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40";
const chipClass = "inline-flex max-w-full items-center gap-[5px] rounded-[6px] bg-fg-grey-100 pr-[7px] pl-1.5 align-top mt-px text-[12.5px] leading-[22px] [&>span]:min-w-0 text-fg-black [&_svg]:shrink-0";

function fadeEdges(node: HTMLDivElement) {
  const top = node.scrollTop > 1;
  const bottom = node.scrollHeight - node.scrollTop - node.clientHeight > 1;
  node.style.maskImage = top || bottom
    ? `linear-gradient(to bottom, ${top ? "transparent" : "black"}, black 18px, black ${node.clientHeight - 18}px, ${bottom ? "transparent" : "black"})`
    : "none";
}

/** Ordered run events with explicit forks, merges and inline decisions. */
export function AgentActivityLog({ title, entries, streaming, action, onDecision, motion = "auto", locale = "zh", className }: AgentActivityLogProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  useLayoutEffect(() => {
    const node = viewport.current;
    if (!node) return;
    const update = () => {
      // A replay can reset the list while it is already scrolled to the top.
      // In that case the browser emits no scroll event to restore following.
      if (node.scrollHeight <= node.clientHeight) follow.current = true;
      if (follow.current) node.scrollTop = node.scrollHeight;
      fadeEdges(node);
    };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    if (list.current) observer.observe(list.current);
    return () => observer.disconnect();
  }, [entries.length]);
  const lanes = Math.max(0, ...entries.map(entry => entry.lane));
  const spacing = Math.min(14, 56 / Math.max(1, lanes));
  // Keep earlier rows in place as additional lanes appear.
  const indents: number[] = [];
  for (const entry of entries) {
    indents.push(Math.max(indents.at(-1) ?? 38, 24 + entry.lane * spacing));
  }
  const animate = motion !== "none";
  const decide = (id: string, choice: "approved" | "deferred") => {
    viewport.current?.focus({ preventScroll: true });
    onDecision?.(id, choice);
  };
  const positions = new Set(entries.map(entry => entry.id));
  const edges = entries.flatMap((entry, index) => {
    const parents = entry.parents ?? (index ? [entries[index - 1].id] : []);
    return parents.filter(from => positions.has(from)).map(from => ({
      from, to: entry.id, color: entry.status === "failed" ? "text-fg-red" : "text-fg-grey-600", revision: animate ? entry.id : undefined,
    }));
  });
  const t = (zh: string, en: string) => pick(locale, zh, en);
  return (
    <section data-motion={motion} aria-label={title} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[560px] rounded-xl bg-background text-[13px] leading-6 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
      <header className="flex min-h-[40.5px] items-center gap-2 px-4 pt-3 pb-1">
        <strong className={cn("shrink-0 font-medium", labelTracking(t("活动", "Activity")))}>{t("活动","Activity")}</strong>
        <span className="truncate text-fg-grey-700 @max-[380px]:sr-only" title={title}>{title}</span>
        <span className={cn("ml-auto shrink-0 text-[12px] text-fg-grey-700 tabular-nums", streaming && labelTracking(t("进行中", "Working")))}>{streaming ? t("进行中","Working") : entries.length + t(" 条动态"," events")}</span>
        {action}
      </header>
      <div ref={viewport} tabIndex={0} role="region" aria-label={t("活动记录","Activity log")} className="max-h-[440px] overflow-y-auto overscroll-contain px-4 pt-1.5 pb-3.5 focus-visible:outline-offset-[-2px] @max-[380px]:px-3"
        onKeyDown={event => {
          if (event.target !== event.currentTarget || !["Home", "End"].includes(event.key)) return;
          event.preventDefault();
          follow.current = event.key === "End" || event.currentTarget.scrollHeight <= event.currentTarget.clientHeight;
          event.currentTarget.scrollTop = follow.current ? event.currentTarget.scrollHeight : 0;
          fadeEdges(event.currentTarget);
        }}
        onScroll={e => {
          const el = e.currentTarget;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 4;
          fadeEdges(el);
        }}>
      {!entries.length && <p className="py-3 text-fg-grey-700">{t("暂无动态","No activity yet")}</p>}
      <div ref={list} className="relative pt-1.5">
        <AgentLinks edges={edges} rail />
        <ol aria-live="polite" aria-relevant="additions text">
          {entries.map((entry, index) => {
            const indent = indents[index];
            const tone = tones[entry.lane % tones.length];
            const running = entry.status === "running";
            const failed = entry.status === "failed";
            return (
              <li key={entry.id} className={cn("relative pb-3 text-fg-grey-800 [overflow-wrap:anywhere] last:pb-2", animate && "motion-safe:animate-[sd-forge-answer-blur_240ms_ease-out] motion-safe:transition-[padding] motion-safe:duration-[260ms]")} style={{ paddingLeft: indent }}>
                {entry.phase && <p className={cn("mb-1.5 text-[12px] leading-[18px] text-fg-grey-700", labelTracking(entry.phase), index ? "pt-2.5" : "pt-1")}>{entry.phase}</p>}
                <div className="relative grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 @max-[380px]:grid-cols-1">
                  <span data-link-node={entry.id} aria-hidden className={cn("absolute top-1 size-2 motion-safe:transition-colors motion-safe:duration-200 rounded-full bg-current ring-2 ring-background", failed ? "text-fg-red" : running ? "text-fg-black" : "text-fg-grey-600", running && animate && "motion-safe:animate-[sd-forge-answer-in_160ms_ease-out_560ms_both]")}
                    style={{ left: 1 + entry.lane * spacing - indent }}>
                    {running && animate && <span className="absolute -inset-1 rounded-full bg-foreground/15 motion-safe:animate-ping" />}
                  </span>
                  <div className="min-w-0">
                    <p className="relative min-w-0">
                      {running && animate && <span aria-hidden className="pointer-events-none absolute inset-0 rounded bg-linear-to-r from-transparent via-foreground/5 to-transparent bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_1.2s_ease-out_reverse]" />}
                      {entry.kind && <span className="sr-only">{entry.kind} </span>}<span className="inline-flex max-w-full items-center gap-1.5 align-top"><AgentMark className={cn("size-4", tone, running && animate && "motion-safe:animate-pulse")} /><strong className={cn("min-w-0 font-medium text-fg-black", labelTracking(entry.agent))}>{entry.agent}</strong></span> {entry.text}{" "}
                      {entry.chip && (entry.chip.href
                        ? <a href={entry.chip.href} className={cn(chipClass, "motion-safe:transition-colors motion-safe:duration-150 hover:bg-fg-grey-200 hover:underline focus-visible:outline-2")}>{entry.chip.icon}<span dir="auto" className={labelTracking(entry.chip.label)}>{entry.chip.label}</span></a>
                        : <span className={chipClass}>{entry.chip.icon}<span dir="auto" className={labelTracking(entry.chip.label)}>{entry.chip.label}</span></span>)}
                      {failed
                        ? <span className="inline-block max-w-full rounded-[6px] bg-fg-red/10 px-[7px] text-[12px] leading-5 text-fg-red tabular-nums">{t("失败","Failed")}{entry.result && ` ${entry.result}`}</span>
                        : entry.result && <span className={cn("inline-block max-w-full tabular-nums", entry.status === "done" && "rounded-[6px] bg-fg-green-500/10 px-[7px] text-[12px] leading-5 text-fg-green-800")}>{entry.result}</span>}
                    </p>
                    {entry.quote && <blockquote dir="auto" className={cn("mt-2.5 rounded-lg bg-fg-grey-100 px-3 py-2 text-balance leading-5 text-fg-black", animate && "motion-safe:animate-[sd-forge-answer-blur_240ms_ease-out]")}>{entry.quote}</blockquote>}
                    {entry.decision === "pending" && <div className="mt-2 flex flex-wrap gap-1.5">
                      <button type="button" className={cn(actionClass, labelTracking(t("批准", "Approve")), "bg-foreground text-background hover:opacity-90")} disabled={!onDecision} onClick={() => decide(entry.id, "approved")}>{t("批准", "Approve")}</button>
                      <button type="button" className={cn(actionClass, labelTracking(t("暂不处理", "Not now")), "bg-fg-grey-100 hover:bg-fg-grey-200")} disabled={!onDecision} onClick={() => decide(entry.id, "deferred")}>{t("暂不处理", "Not now")}</button>
                    </div>}
                    {entry.decision && entry.decision !== "pending" && <p className={cn("mt-2 text-[12px] leading-[18px]", locale === "zh" && "tracking-[0.04em]", entry.decision === "approved" ? "text-fg-green-800" : "text-fg-grey-700")}>{entry.decision === "approved" ? t("已批准", "Approved") : t("已暂缓", "Deferred")}</p>}
                  </div>
                  <span className="text-[12px] leading-6 tabular-nums text-fg-grey-700 @max-[380px]:mt-0.5 @max-[380px]:leading-[18px]">{entry.time}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
      </div>
    </section>
  );
}

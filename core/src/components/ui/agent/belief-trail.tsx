"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type BeliefSource = {
  id: string;
  title: string;
  domain: string;
  reason: string;
  /** Probability of a yes answer, from zero to one. */
  probability: number;
  href?: string;
};

export type BeliefTrailProps = {
  question: ReactNode;
  sources: BeliefSource[];
  /** Number of sources already read. Omit to show the final conclusion. */
  read?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function BeliefTrail({ question, sources, read = sources.length, locale = "zh", motion = "auto", className }: BeliefTrailProps) {
  const [active, setActive] = useState<string>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const count = Number.isFinite(read) ? Math.max(0, Math.min(sources.length, Math.floor(read))) : 0;
  const scores = sources.slice(0, count).map(source => Number.isFinite(source.probability) ? Math.round(Math.max(0, Math.min(1, source.probability)) * 100) : 50);
  const score = scores.at(-1) ?? 50;
  const done = count === sources.length;
  const verdict = score === 50 ? text("待定", "Undecided") : score > 50 ? text("是", "Yes") : text("否", "No");
  const detail = sources.slice(0, count).find(source => source.id === active);
  return <AgentCard className={cn("w-full", className)} title={question}
    action={<span role="status"><SoftBadge tone={done ? "blue" : "grey"}>{done ? verdict + " · " + Math.max(score, 100 - score) + "%" : text("阅读中 ", "Reading ") + count + "/" + sources.length}</SoftBadge></span>}>
    <div className="flex w-20 justify-between text-xs text-fg-grey-700"><span>{text("否", "No")}</span><span>{text("是", "Yes")}</span></div>
    <ol className="relative" onMouseLeave={() => setActive(undefined)}>
      {sources.map((source, i) => {
        const value = scores[i];
        const previous = scores[i - 1] ?? 50;
        const delta = value - previous;
        const label = <><span className="truncate">{source.title}</span><span className="ml-auto shrink-0 text-xs tabular-nums text-fg-blue">{delta > 0 ? "+" : ""}{delta}</span></>;
        const attrs = {
          className: "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-2 text-left text-sm hover:bg-fg-grey-100",
          onFocus: () => setActive(source.id), onBlur: () => setActive(undefined),
          onMouseEnter: () => setActive(source.id), "aria-label": source.title + " · " + value + "% · " + source.domain + " · " + source.reason,
        };
        return <li key={source.id} className="flex h-12 items-center gap-3">
          <div aria-hidden className="relative h-full w-20 shrink-0">
            <i className="absolute inset-y-0 left-1/2 w-px bg-fg-grey-200" />
            {i < count && <svg className="absolute inset-x-0 bottom-1/2 overflow-visible text-fg-blue" width="80" height="48">
              <line x1={4 + previous * .72} x2={4 + value * .72} y1={i ? 0 : 24} y2={48} stroke="currentColor" strokeWidth={1.5} pathLength={1}
                style={reduced ? undefined : { strokeDasharray: 1, animation: "forge-evidence-line 360ms ease-out" }} />
              <circle cx={4 + value * .72} cy={48} r={active === source.id ? 5 : 3} fill="currentColor" />
            </svg>}
          </div>
          {i >= count ? <span className="h-2 w-1/2 rounded-full bg-fg-grey-100" /> :
            source.href ? <a {...attrs} href={source.href}>{label}</a> :
              <button type="button" {...attrs} onClick={() => setActive(source.id)}>{label}</button>}
        </li>;
      })}
    </ol>
    <div className="min-h-10 break-words text-xs leading-5 text-fg-grey-700">{detail ? <><strong>{detail.domain}</strong> · {detail.reason}</> :
      count ? text("当前支持「是」的概率 ", "Current probability of yes ") + score + "%" : text("等待来源", "Waiting for sources")}</div>
  </AgentCard>;
}

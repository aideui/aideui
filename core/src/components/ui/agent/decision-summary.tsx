"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDownLinear, ArrowUpLinear, CheckCircleLinear, DangerTriangleLinear } from "../../../icons";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { pick, type AgentLocale } from "./agent-utils";

export type MetricChange = {
  id: string;
  label: string;
  /** Readable without the decorative arrow, e.g. "Down from 3% to 2%". */
  description: string;
  direction: "up" | "down" | "flat";
  /** A falling error rate is positive. Direction does not imply impact. */
  impact?: "positive" | "negative" | "neutral";
};

export type ChangeSummaryProps = {
  items: MetricChange[];
  title?: ReactNode;
  period?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ChangeSummary({ items, title, period, locale = "zh", motion = "auto", className }: ChangeSummaryProps) {
  const reduced = useReducedMotion(motion);
  return (
    <AgentCard className={cn("w-full", className)} title={title ?? pick(locale, "近期变化", "What changed")}
      action={period && <span className="text-xs text-fg-grey-700">{period}</span>} bodyClassName="py-0">
      <dl className="divide-y divide-fg-grey-100 text-sm [overflow-wrap:anywhere]">
        {items.map((item, index) => (
          <div key={item.id} className={cn("grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 py-3", !reduced && "forge-fade-up")}
            style={reduced ? undefined : { animationDelay: `${Math.min(index, 8) * 65}ms` }}>
            <dt className="font-medium text-fg-black">{item.label}</dt>
            <dd className="flex items-start gap-2 text-fg-grey-700">
              <span aria-hidden="true" className={cn("flex size-5 shrink-0 items-center justify-center rounded-full",
                item.impact === "positive" ? "bg-fg-green-50 text-fg-green-700" : item.impact === "negative" ? "bg-fg-red-50 text-fg-red-700" : "bg-fg-grey-100 text-fg-grey-700")}>
                {item.direction === "up" ? <ArrowUpLinear size={14} /> : item.direction === "down" ? <ArrowDownLinear size={14} /> : "–"}
              </span>
              <span className="min-w-0">{item.description}</span>
            </dd>
          </div>
        ))}
      </dl>
      {!items.length && <p className="py-3 text-sm text-fg-grey-700">{pick(locale, "暂无变化", "No changes")}</p>}
    </AgentCard>
  );
}

export type InboxDecision = {
  id: string;
  question: string;
  context?: string;
  options: [string, string];
  /** Set only after the host accepts the choice. */
  answer?: 0 | 1;
  busy?: boolean;
  error?: string;
};

export type DecisionInboxProps = {
  items: InboxDecision[];
  onAnswer: (id: string, choice: 0 | 1) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function DecisionRow({ item, onAnswer, locale, reduced }: {
  item: InboxDecision;
  onAnswer: DecisionInboxProps["onAnswer"];
  locale: AgentLocale;
  reduced: boolean;
}) {
  const answered = item.answer !== undefined;
  const [collapsed, setCollapsed] = useState(answered);
  const [expanded, setExpanded] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  const returnFocus = useRef(false);
  if (!answered && (collapsed || expanded)) {
    setCollapsed(false);
    setExpanded(false);
  }
  useEffect(() => {
    if (!answered) return;
    if (returnFocus.current && row.current && (document.activeElement === document.body || row.current.contains(document.activeElement))) {
      const list = row.current.parentElement;
      const next = list?.querySelector<HTMLButtonElement>("li[data-pending] button:not(:disabled)");
      (next ?? row.current.querySelector("button"))?.focus();
    }
    returnFocus.current = false;
    const timer = setTimeout(() => setCollapsed(true), 850);
    return () => clearTimeout(timer);
  }, [answered]);
  return (
    <li ref={row} data-pending={!answered || undefined} className="py-3 text-sm [overflow-wrap:anywhere]">
      {item.answer !== undefined ? (
        <>
          <button type="button" aria-expanded={!collapsed || expanded}
            onClick={() => { setExpanded(collapsed && !expanded); setCollapsed(true); }}
            className="flex w-full items-center gap-2 rounded-lg text-left text-fg-green-700 focus-visible:outline-accent">
            <CheckCircleLinear size={16} className="shrink-0" aria-hidden="true" />
            <span role="status">{pick(locale, "已选择", "Selected")} · {item.options[item.answer]}</span>
          </button>
          <div className={cn("grid", !reduced && "transition-[grid-template-rows] duration-200", collapsed && !expanded ? "grid-rows-[0fr]" : "grid-rows-[1fr]")}
            aria-hidden={collapsed && !expanded}>
            <p className="overflow-hidden text-fg-grey-700">{item.question}</p>
          </div>
        </>
      ) : (
        <div role="group" aria-label={item.question} aria-busy={item.busy}>
          <p className="font-medium text-fg-black">{item.question}</p>
          {item.context && <p className="mt-1 text-xs text-fg-grey-700">{item.context}</p>}
          {item.error && <p role="alert" className="mt-1 text-xs text-fg-red-700">{item.error}</p>}
          <div className="mt-2 flex flex-wrap gap-2">
            {([0, 1] as const).map(choice => (
              <Button key={choice} size="sm" color="grey" variant={choice ? "tertiary" : "primary"} disabled={item.busy}
                onClick={() => { returnFocus.current = true; onAnswer(item.id, choice); }}>{item.options[choice]}</Button>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

export function DecisionInbox({ items, onAnswer, locale = "zh", motion = "auto", className }: DecisionInboxProps) {
  const reduced = useReducedMotion(motion);
  const count = items.filter(item => item.answer === undefined).length;
  return (
    <AgentCard className={cn("w-full", className)} bodyClassName="py-0" title={
      <span className="flex items-center gap-2" role="status">
        {count > 0 && <DangerTriangleLinear size={16} color="var(--fg-yellow-700)" aria-hidden="true" />}
        {count ? pick(locale, `${count} 项待决定`, `${count} need your input`) : pick(locale, "暂无待决事项", "No decisions pending")}
      </span>
    }>
      <ul className="divide-y divide-fg-grey-100">
        {items.map(item => <DecisionRow key={item.id} item={item} onAnswer={onAnswer} locale={locale} reduced={reduced} />)}
      </ul>
    </AgentCard>
  );
}

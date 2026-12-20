"use client";

import { useState } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";
import type { ReasoningSource } from "./thinking";

export type ReasoningActivity = {
  id: string;
  label: string;
  category: string;
  model: string;
  durationMs: number;
  sources?: ReasoningSource[];
};

export type ReasoningSummaryProps = {
  /** Chronological public activity records, one per segment. */
  steps: ReasoningActivity[];
  locale?: AgentLocale;
  className?: string;
};

const palette = ["bg-accent", "bg-fg-yellow", "bg-fg-green-500", "bg-fg-violet-500", "bg-fg-grey-500"];

export function ReasoningSummary({ steps, locale = "zh", className }: ReasoningSummaryProps) {
  const [focus, setFocus] = useState<string>();
  const [hover, setHover] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const categories = [...new Set(steps.map(step => step.category))];
  const models = [...new Set(steps.map(step => step.model))];
  const sources = new Map<string, { source: ReasoningSource; categories: string[] }>();
  for (const step of steps) for (const source of step.sources ?? []) {
    const id = source.href || source.title;
    const entry = sources.get(id) ?? { source, categories: [] };
    entry.categories.push(step.category);
    sources.set(id, entry);
  }
  const active = hover ?? focus;
  const duration = (items: ReasoningActivity[]) => items.reduce((sum, step) => sum + (Number.isFinite(step.durationMs) ? Math.max(0, step.durationMs) : 0), 0);
  const total = duration(steps);
  const color = (category: string) => palette[categories.indexOf(category) % palette.length];
  const highlight = (names: string[]) => active && names.includes(active) ? "bg-accent-soft" : "";
  const interactions = (category: string) => ({
    onMouseEnter: () => setHover(category), onMouseLeave: () => setHover(undefined),
    onFocus: () => setFocus(category), onBlur: () => setFocus(undefined),
  });
  const rows = (items: ReasoningActivity[]) => <ol className="space-y-1">{items.map(step =>
    <li key={step.id} className={cn("flex flex-wrap justify-between gap-1 rounded-lg p-1.5", highlight([step.category]))}>
      <span>{step.label} · {step.category}</span><span>{formatDuration(duration([step]), locale)}</span>
    </li>)}</ol>;
  return <AgentCard className={cn("w-full", className)} title={t("处理耗时", "Reasoning summary")}
    action={<span className="text-sm font-medium tabular-nums">{formatDuration(total, locale)}</span>}>
    <div className="text-xs leading-5 text-fg-black [overflow-wrap:anywhere]">
      {!steps.length && <p>{t("暂无步骤", "No steps yet")}</p>}
      {steps.length > 0 && <>
        <div className="flex gap-0.5">
          {steps.map(step => <span key={step.id} tabIndex={0} {...interactions(step.category)}
            title={`${step.label} · ${formatDuration(duration([step]), locale)}`}
            className={cn("h-2 min-w-0 rounded-sm transition-opacity", color(step.category), active && active !== step.category && "opacity-30")}
            style={{ flex: `${total ? duration([step]) / total : 1} 1 0` }} />)}
        </div>
        <div className="my-3 grid grid-cols-2 gap-1">{categories.map(category =>
          <span key={category} tabIndex={0} {...interactions(category)} className={cn("flex flex-wrap items-center gap-1 rounded-lg px-1.5 py-1", highlight([category]))}>
            <span className={cn("size-2 shrink-0 rounded-full", color(category))} />{category}
            <span className="ml-auto tabular-nums">{formatDuration(duration(steps.filter(step => step.category === category)), locale)}</span>
          </span>)}</div>
        {models.map(model => {
          const items = steps.filter(step => step.model === model);
          return <details key={model} className="border-t border-fg-grey-200 py-1">
            <summary className={cn("cursor-pointer rounded-lg p-1.5 font-medium", highlight(items.map(step => step.category)))}>
              <span className="float-right ml-1 text-fg-grey-700">{formatDuration(duration(items), locale)}</span>{model}
            </summary>
            {rows(items)}
          </details>;
        })}
        <details className="border-t border-fg-grey-200 py-1">
          <summary className="cursor-pointer p-1.5">{t("检索来源", "Sources")} · {sources.size}</summary>
          {[...sources].map(([id, { source, categories: names }]) => <div key={id} className={cn("rounded-lg p-1.5", highlight(names))}>
            {source.href ? <a href={source.href} target="_blank" rel="noreferrer" className="underline">{source.title}</a> : source.title}
            {source.domain && <span className="ml-2 text-fg-grey-700">{source.domain}</span>}
          </div>)}
        </details>
        <details className="border-t border-fg-grey-200 pt-1">
          <summary className="cursor-pointer p-1.5">{t("步骤", "Steps")} · {steps.length}</summary>
          {rows(steps)}
        </details>
      </>}
    </div>
  </AgentCard>;
}

"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type SourceMapField = {
  id: string;
  type: string;
  value?: string | number;
  quote?: string;
  /** Required when the quote occurs more than once. */
  offset?: number;
  pending?: boolean;
};

export type SourceMapProps = {
  title: ReactNode;
  text: string;
  fields: SourceMapField[];
  locale?: AgentLocale;
  className?: string;
};

const tones = [
  ["text-fg-blue", "bg-fg-blue/10"],
  ["text-fg-violet", "bg-fg-violet/10"],
  ["text-fg-green-500", "bg-fg-green-500/10"],
  ["text-fg-yellow-700", "bg-fg-yellow/10"],
  ["text-fg-cyan-500", "bg-fg-cyan-500/10"],
];

export function SourceMap({ title, text, fields, locale = "zh", className }: SourceMapProps) {
  const [selected, select] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const matches = fields.flatMap(({ id, quote, offset, value, pending }, index) => {
    if (pending || !quote || value == null || value === "") return [];
    const start = offset ?? text.indexOf(quote);
    if (!Number.isInteger(start) || start < 0 || !text.startsWith(quote, start)) return [];
    if (offset === undefined && text.lastIndexOf(quote) !== start) return [];
    return [{ id, start, end: start + quote.length, tone: tones[index % tones.length] }];
  });
  const active = matches.find(m => m.id === selected)?.id;
  // Split at every boundary so overlapping citations never duplicate source text.
  const cuts = [...new Set([0, ...matches.flatMap(m => [m.start, m.end]), text.length])].sort((a, b) => a - b);
  const toggle = (id: string) => select(active === id ? undefined : id);
  return <div className={cn("@container w-full min-w-0 text-sm text-fg-black", className)}>
    <div className="relative grid grid-cols-1 items-center gap-4 pl-4 @min-[36rem]:grid-cols-2 @min-[36rem]:gap-16 @min-[36rem]:pl-0">
      <article data-link-margin className="rounded-xl border border-fg-grey-200 bg-background">
        <h4 className="border-b border-fg-grey-200 p-3 font-medium">{title}</h4>
        <div className="whitespace-pre-wrap wrap-anywhere p-4 leading-7">
          {cuts.slice(0, -1).map((start, i) => {
            const hits = matches.filter(m => m.start <= start && start < m.end);
            const hit = hits.find(m => m.id === active) ?? hits[0];
            const part = text.slice(start, cuts[i + 1]);
            if (!hit) return part;
            return <span key={start}>
              {hits.filter(m => m.start === start).map(m => <span key={m.id} data-link-node={`source-${m.id}`} />)}
              <button type="button" aria-pressed={active === hit.id} onClick={() => toggle(hit.id)}
                className={cn("rounded px-1 font-medium aria-pressed:underline", hit.tone[1])}>{part}</button>
            </span>;
          })}
        </div>
      </article>
      <section className="rounded-xl border border-fg-grey-200 bg-background">
        <h4 className="flex items-center justify-between gap-2 border-b border-fg-grey-200 p-3 font-medium">
          {t("字段提取", "Field extractor")}
          <span role="status" className="text-xs text-fg-grey-700">{fields.some(f => f.pending) ? t("读取中…", "Reading…") : t(`已定位 ${matches.length}/${fields.length}`, `${matches.length}/${fields.length} matched`)}</span>
        </h4>
        {fields.map(field => {
          const match = matches.find(m => m.id === field.id);
          return <button key={field.id} type="button" data-link-node={`field-${field.id}`} disabled={!match}
            aria-pressed={active === field.id} onClick={() => toggle(field.id)}
            className="flex w-full flex-wrap items-center gap-2 border-b border-fg-grey-100 p-3 text-left text-xs wrap-anywhere last:border-0 enabled:hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100">
            <code className={cn("rounded px-1 py-0.5", match?.tone[1])}>{field.id}</code>
            <span className="text-fg-grey-700">{field.type}</span>
            <span className={cn("ml-auto font-medium", !match && "text-fg-grey-700")}>
              {field.pending ? t("读取中…", "Reading…") : match ? field.value : t("原文未提供", "Not in input")}
            </span>
          </button>;
        })}
      </section>
      <AgentLinks horizontal edges={matches.map(m => ({
        from: `source-${m.id}`, to: `field-${m.id}`, color: m.tone[0],
        active: active ? active === m.id : undefined, revision: m.start,
      }))} />
    </div>
  </div>;
}

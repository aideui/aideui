"use client";

import { useState, type ReactNode } from "react";
import { DocumentTextLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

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
  /** Optional document heading and metadata, separate from the quoted body. */
  heading?: ReactNode;
  metadata?: ReactNode;
  /** Host-owned playback or document controls. */
  actions?: ReactNode;
  /** Optional pagination below the input document. */
  navigation?: ReactNode;
  text: string;
  fields: SourceMapField[];
  locale?: AgentLocale;
  className?: string;
};

const tones = [
  ["text-fg-blue-800", "bg-fg-blue-500/10"],
  ["text-fg-violet-700", "bg-fg-violet-500/10"],
  ["text-fg-green-700", "bg-fg-green-500/10"],
  ["text-fg-yellow-700", "bg-fg-yellow-500/15"],
  ["text-fg-cyan-700", "bg-fg-cyan-500/10"],
];

export function SourceMap({ title, heading, metadata, actions, navigation, text, fields, locale = "zh", className }: SourceMapProps) {
  const [selected, select] = useState<{ source: string; id: string }>();
  const [hover, setHover] = useState<{ source: string; id: string }>();
  const reading = fields.some(f => f.pending);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const matches = fields.flatMap(({ id, quote, offset, value, pending }, index) => {
    if (pending || !quote || value == null || value === "") return [];
    const start = offset ?? text.indexOf(quote);
    if (!Number.isInteger(start) || start < 0 || !text.startsWith(quote, start)) return [];
    if (offset === undefined && text.lastIndexOf(quote) !== start) return [];
    return [{ id, start, end: start + quote.length, tone: tones[index % tones.length] }];
  });
  const active = matches.find(m => selected?.source === text && m.id === selected.id)?.id;
  const highlighted = matches.find(m => hover?.source === text && m.id === hover.id)?.id ?? active;
  // Split at every boundary so overlapping citations never duplicate source text.
  const cuts = [...new Set([0, ...matches.flatMap(m => [m.start, m.end]), text.length])].sort((a, b) => a - b);
  const toggle = (id: string) => select(active === id ? undefined : { source: text, id });
  const panel = "min-w-0 rounded-xl bg-background p-1.5 ring-1 ring-inset ring-fg-grey-200";
  const header = "mb-2 flex min-h-10 flex-wrap items-center gap-x-2.5 gap-y-1 px-1.5";
  const icon = "grid size-7 shrink-0 place-items-center rounded-lg ring-1 ring-inset ring-fg-grey-200";
  return <section className={cn("@container w-full min-w-0 max-w-[772px] text-[13px] leading-5 text-fg-black [overflow-wrap:anywhere]", className)}>
    <div className="relative grid grid-cols-1 items-center gap-4 @min-[720px]:grid-cols-[1.15fr_1fr] @min-[720px]:gap-[72px]">
      <article data-link-margin data-link-node="input-panel" className={panel}>
        <header className={header}>
          <span aria-hidden className={icon}><DocumentTextLinear size={16} /></span>
          <div className="min-w-0 flex-1">
            <h4 className={cn("font-medium leading-[18px]", labelTracking(title))}>{title}</h4>
            <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{t("原文", "Input")}</p>
          </div>
          {actions}
        </header>
        <div key={text} className="min-h-[230px] rounded-lg bg-foreground/[.025] px-3.5 pt-3 pb-2.5 text-xs leading-[18px] ring-1 ring-inset ring-fg-grey-200">
          {heading && <div className={cn("font-medium",labelTracking(heading))}>{heading}</div>}
          {metadata && <div className="mt-0.5 text-fg-grey-700">{metadata}</div>}
          <div className={cn("leading-5 whitespace-pre-wrap text-fg-grey-800", Boolean(heading || metadata) && "mt-2.5")}>
            {cuts.slice(0, -1).map((start, i) => {
              const hits = matches.filter(m => m.start <= start && start < m.end);
              const hit = hits.find(m => m.id === active) ?? hits[0];
              const part = text.slice(start, cuts[i + 1]);
              if (!hit) return part;
              return <button key={start} type="button" aria-pressed={active === hit.id} onClick={() => toggle(hit.id)}
                onMouseEnter={() => setHover({source:text,id:hit.id})} onMouseLeave={() => setHover(undefined)}
                className={cn("relative max-w-full cursor-pointer rounded-[3px] text-left font-medium text-fg-black hover:underline focus-visible:outline-2 aria-pressed:underline aria-pressed:ring-1 aria-pressed:ring-current motion-safe:transition-colors motion-safe:duration-[360ms]", hit.tone[1], highlighted === hit.id && "underline")}>
                {hits.filter(m => m.start === start).map(m => <span key={m.id} className="absolute inset-y-0 left-0" data-link-node={`source-${m.id}`} />)}
                {part}
              </button>;
            })}
          </div>
        </div>
        {navigation}
      </article>
      <section className={panel}>
        <header className={header}>
          <span aria-hidden className={icon}>
            <span className="grid size-4 grid-cols-3 gap-0.5">
              {Array.from({ length: 9 }, (_, i) => <span key={i} style={{ animationDelay: (Math.floor(i/3)+i%3)*120 + "ms" }}
                className={cn("rounded-[1px] bg-current", reading && "motion-safe:animate-pulse motion-safe:[animation-duration:1200ms]")} />)}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <h4 className={cn("font-medium leading-[18px]", labelTracking(t("字段提取","Field extractor")))}>{t("字段提取", "Field extractor")}</h4>
            <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{t("结构化输出", "Typed output")}</p>
          </div>
          <span role="status" className="rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-[18px] font-medium text-fg-grey-700 tabular-nums motion-safe:transition-colors motion-safe:duration-[240ms]">{reading ? t("读取中…", "Reading…") : t(`已定位 ${matches.length}/${fields.length}`, `${matches.length}/${fields.length} matched`)}</span>
        </header>
        <div key={text} className="grid grid-cols-1 gap-0.5 rounded-lg bg-foreground/[.025] p-0.5 text-xs leading-5 ring-1 ring-inset ring-fg-grey-200">
          {fields.map(field => {
            const match = matches.find(m => m.id === field.id);
            const status = field.pending ? t("读取中", "Reading") : t("原文未提供", "Not in input");
            return <button key={field.id} type="button" data-link-node={`field-${field.id}`} disabled={!match}
              aria-pressed={active === field.id} onClick={() => toggle(field.id)}
              onMouseEnter={() => { if (match) setHover({source:text,id:field.id}); }} onMouseLeave={() => setHover(undefined)}
              aria-label={`${field.id} (${field.type}): ${match ? field.value + t("，来自原文", ", from the input") : status}`}
              className={cn("flex min-h-[34px] w-full flex-wrap items-center gap-x-1.5 gap-y-1 rounded-md px-2.5 py-1 text-left enabled:cursor-pointer enabled:hover:bg-fg-grey-100 focus-visible:outline-2 aria-pressed:bg-background aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-foreground motion-safe:transition-[background-color,box-shadow] motion-safe:duration-200",highlighted === field.id && "bg-background shadow-sm")}>
              <code className={cn("min-w-0 rounded-[5px] px-1.5 text-[11.5px] motion-safe:transition-colors motion-safe:duration-300", match ? match.tone.join(" ") : "bg-fg-grey-100 text-fg-grey-700")}>{field.id}</code>
              <span className="min-w-0 font-mono text-[11px] text-fg-grey-700">{field.type}</span>
              {field.pending ? <span aria-hidden className="ml-auto h-2 w-16 rounded bg-fg-grey-200 motion-safe:animate-pulse motion-safe:[animation-duration:1400ms]" /> : <>
                <span className={cn("ml-auto min-w-0 font-medium tabular-nums", !match && "rounded-[5px] px-1.5 font-normal text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200")}>{match ? field.value : status}</span>
                {match && <span className="inline-flex shrink-0 items-center gap-1 rounded-[5px] bg-background px-1.5 text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200"><DocumentTextLinear size={12} />{t("原文", "Input")}</span>}
              </>}
            </button>;
          })}
        </div>
      </section>
      <AgentLinks horizontal ports desk key={text} edges={matches.map(m => ({
        from: `source-${m.id}`, to: `field-${m.id}`, color: m.tone[0],
        active: highlighted ? highlighted === m.id : undefined, revision: reading ? m.start : undefined,
      }))} />
    </div>
  </section>;
}

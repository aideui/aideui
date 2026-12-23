"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens + solar-icon-set. No third-party chart vendor.
 */

import { useId, useState } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear, ArrowRightLinear } from "../../../icons";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking } from "./agent-utils";
import { cn } from "../../../lib/utils";
import { chartPoints, maxOf, minOf } from "../../../internal/chart-geometry";

export type InsightTone = "violet" | "green" | "yellow" | "blue";

export type InsightSeries = {
  name: string;
  values: number[];
  tone?: InsightTone;
};

export type InsightChart =
  | { kind: "spark"; series: InsightSeries[] }
  | { kind: "bars"; values: number[] }
  | { kind: "segments"; items: { label: string; pct: number; tone?: InsightTone }[] };

export type InsightCard = {
  id: string;
  title: string;
  body: string;
  prompt?: string;
  chart?: InsightChart;
};

const TONE: Record<InsightTone, string> = {
  violet: "var(--fg-violet-500)",
  green: "var(--fg-green-500)",
  yellow: "var(--fg-yellow-700)",
  blue: "var(--fg-blue)",
};

function Spark({ series }: { series: InsightSeries[] }) {
  const detailId = useId();
  const [selected, setSelected] = useState<string>();
  const [active, setActive] = useState<string>();
  const detail = series.find(item => item.name === selected && item.values.length);
  const highlight = active ?? detail?.name;
  const width = 340;
  const height = 84;
  const values = series.flatMap(item => item.values);
  const low = minOf(values, 0);
  const high = maxOf(values, 1);
  return (
    <div className="flex w-full min-w-0 flex-col gap-2" onKeyDown={event => {
      if (detail && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setSelected(undefined);
      }
    }}>
      <svg viewBox={`-5 -5 ${width + 10} ${height + 10}`} className="h-24 w-full" preserveAspectRatio="none" aria-hidden>
        {[0, 0.5, 1].map(y => <path key={y} d={`M0 ${height * y}H${width}`} stroke="var(--fg-grey-200)" strokeDasharray="3 4" />)}
        {series.map(item => {
          const points = chartPoints(item.values, [low, high], width, height);
          const color = item.tone ? TONE[item.tone] : "var(--foreground)";
          return <g key={item.name} stroke={color} className={cn("motion-safe:transition-opacity motion-safe:duration-200", highlight !== undefined && item.name !== highlight && "opacity-30")}>
            <polyline fill="none" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" points={points.map(([x, y]) => `${x},${y}`).join(" ")} />
            {points.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={index === points.length - 1 ? 3 : 2} fill={color} />)}
          </g>;
        })}
      </svg>
      <div className="flex flex-wrap gap-1">
        {series.filter(item => item.values.length).map(item => {
          const open = detail?.name === item.name;
          return <button type="button" key={item.name} aria-expanded={open} aria-controls={detailId}
            onFocus={() => setActive(item.name)} onBlur={() => setActive(undefined)}
            onMouseEnter={() => setActive(item.name)} onMouseLeave={() => setActive(undefined)}
            onClick={() => setSelected(open ? undefined : item.name)}
            className="flex min-h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md pr-2 pl-1.5 text-left text-xs leading-4 text-fg-grey-700 tabular-nums ring-1 ring-inset ring-foreground/[0.06] hover:bg-foreground/5 focus-visible:outline-2 aria-expanded:bg-foreground/[0.06] aria-expanded:text-foreground motion-safe:transition-colors motion-safe:duration-[140ms]">
            <span aria-hidden className="size-2 shrink-0 rounded-sm" style={{ background: item.tone ? TONE[item.tone] : "var(--foreground)" }} />
            <span className={labelTracking(item.name)}>{item.name}</span>
            <span aria-hidden className="shrink-0">{item.values[0]} → {item.values.at(-1)}</span>
            <span className="sr-only">{item.values.join(", ")}</span>
          </button>;
        })}
      </div>
      <div id={detailId} className={cn("-mt-2 grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[420ms,320ms]", detail ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
        <div className="min-h-0 overflow-hidden">
          {detail && <div key={detail.name} className="mt-3 rounded-lg px-3 pt-2.5 pb-3 ring-1 ring-inset ring-foreground/[0.08] motion-safe:animate-[sd-forge-answer-blur_320ms_ease]">
            <p className="font-medium">{detail.name}</p>
            <p className="mt-1.5 border-l-2 border-foreground/10 pl-2.5 text-xs leading-5 text-fg-grey-700 tabular-nums">{detail.values.join(" → ")}</p>
          </div>}
        </div>
      </div>
    </div>
  );
}

function Bars({ values }: { values: number[] }) {
  const max = maxOf(values, 1);
  return (
    <div className="flex h-28 items-end justify-between gap-2 border-b border-foreground/10">
      {values.map((value, index) => (
        <div key={index} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1 text-center text-xs leading-4 tabular-nums">
          <span className="truncate" title={String(value)}>{value}</span>
          <span aria-hidden className={cn("rounded-t-sm", index === values.length - 1 ? "bg-foreground" : "bg-fg-grey-300")}
            style={{ height: Math.max(value / max * 75, 0) + "%" }} />
        </div>
      ))}
    </div>
  );
}

function Segments({ items }: { items: { label: string; pct: number; tone?: InsightTone }[] }) {
  return (
    <div className="grid gap-2 py-1 text-[13px]">
      {items.map(item => (
        <div key={item.label} className="flex items-center gap-3">
          <span className="w-16 truncate" title={item.label}>{item.label}</span>
          <span className="h-2 flex-1 overflow-hidden rounded-sm bg-fg-grey-100">
            <span className="block h-full" style={{ width: item.pct + "%", background: item.tone ? TONE[item.tone] : "var(--foreground)" }} />
          </span>
          <span className="w-10 text-right tabular-nums">{item.pct}%</span>
        </div>
      ))}
    </div>
  );
}

export function InsightCards({
  cards,
  locale = "zh",
  index: controlledIndex,
  onIndexChange,
  onAsk,
  previousInsightLabel = locale === "zh" ? "上一条洞察" : "Previous insight",
  nextInsightLabel = locale === "zh" ? "下一条洞察" : "Next insight",
  motion = "auto",
  className = "",
}: {
  cards: InsightCard[];
  locale?: "zh" | "en";
  index?: number;
  onIndexChange?: (index: number) => void;
  onAsk?: (prompt: string, card: InsightCard) => void;
  previousInsightLabel?: string;
  nextInsightLabel?: string;
  motion?: MotionPreference;
  className?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState(0);
  const requested = controlledIndex ?? uncontrolled;
  const index = Number.isInteger(requested) && requested >= 0 && requested < cards.length ? requested : 0;
  const card = cards[index];
  if (!card) return null;

  function go(next: number) {
    const clamped = (next + cards.length) % cards.length;
    if (controlledIndex === undefined) setUncontrolled(clamped);
    onIndexChange?.(clamped);
  }

  const disabled = controlledIndex !== undefined && !onIndexChange;
  const nav = "grid size-7 cursor-pointer place-items-center rounded-md enabled:hover:bg-foreground/5 enabled:hover:text-foreground focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-[140ms]";
  return (
    <section aria-label={card.title} data-motion={motion} className={cn("forge-surface-card @container min-w-0 rounded-[10px] bg-background text-[13px] leading-5 wrap-anywhere text-foreground/[0.88] shadow-[0_1px_3px_rgb(0_0_0/0.032)] ring-1 ring-foreground/[0.06]",
        motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}
      onKeyDown={event => {
        if (disabled || cards.length < 2 || event.altKey || event.metaKey || event.ctrlKey) return;
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        if (event.target instanceof Element && event.target.closest("[aria-expanded]")) {
          event.currentTarget.querySelectorAll<HTMLButtonElement>("header button")[event.key === "ArrowLeft" ? 0 : 1]?.focus({ preventScroll: true });
        }
        go(index + (event.key === "ArrowLeft" ? -1 : 1));
      }}>
      <header className="flex items-center justify-between gap-2 px-5 pt-2.5 @max-[400px]:px-3">
        <h3 aria-live="polite" className="min-w-0 font-medium text-foreground">{card.title}</h3>
        {cards.length > 1 && <div className="flex shrink-0 items-center gap-1 text-xs leading-4 tabular-nums text-fg-grey-700">
          <span>{index + 1} / {cards.length}</span>
          <button type="button" disabled={disabled} onClick={() => go(index - 1)} className={nav} aria-label={previousInsightLabel}>
            <AltArrowLeftLinear size={15} />
          </button>
          <button type="button" disabled={disabled} onClick={() => go(index + 1)} className={nav} aria-label={nextInsightLabel}>
            <AltArrowRightLinear size={15} />
          </button>
        </div>}
      </header>
      <div key={card.id} className="flex min-w-0 flex-col gap-4 px-5 pt-1.5 pb-4 motion-safe:animate-[sd-forge-answer-blur_320ms_ease] @max-[400px]:px-3">
        <p className="leading-[22px]">{card.body}</p>
        {card.chart?.kind === "spark" && <Spark series={card.chart.series} />}
        {card.chart?.kind === "bars" && <Bars values={card.chart.values} />}
        {card.chart?.kind === "segments" && <Segments items={card.chart.items} />}
      </div>
      {card.prompt && <footer>
        <button type="button" aria-label={card.prompt} disabled={!onAsk} onClick={() => onAsk?.(card.prompt!, card)}
          className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-b-[10px] border-t border-foreground/[0.06] py-1.5 pr-2 pl-5 text-left enabled:cursor-pointer focus-visible:outline-2 @max-[400px]:pl-3">
          <span key={card.id} className="min-w-0 text-xs leading-4 text-fg-grey-700 motion-safe:animate-[sd-forge-answer-blur_320ms_ease]">{card.prompt}</span>
          {onAsk && <span className={cn("inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md pr-2 pl-2.5 font-medium text-foreground ring-1 ring-inset ring-foreground/10 group-hover:bg-foreground/5 motion-safe:transition-colors motion-safe:duration-[140ms]", locale === "zh" && "tracking-[0.04em]")}>
            {locale === "zh" ? "追问" : "Follow up"}
            <ArrowRightLinear size={16} className="shrink-0 text-foreground/50 motion-safe:transition-transform motion-safe:duration-[220ms] motion-safe:group-hover:translate-x-0.5" />
          </span>}
        </button>
      </footer>}
    </section>
  );
}

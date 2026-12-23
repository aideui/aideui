"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { CodeLinear, ChartSquareLinear, CheckCircleLinear, DocumentTextLinear, ListCheckLinear, MagniferLinear, PenLinear, WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";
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
  /** Total planned duration in ms when showing a replay in progress. */
  plannedMs?: number;
  /** Optional model marks keyed by the displayed model name. */
  modelIcons?: Record<string, ReactNode>;
  locale?: AgentLocale;
  className?: string;
};

const palette = ["bg-foreground", "bg-fg-grey-700", "bg-fg-grey-500", "bg-fg-grey-800", "bg-fg-grey-600"];
const ease = [0.32, 0.72, 0.24, 1] as const;
const elapsed = (step: ReasoningActivity) => Number.isFinite(step.durationMs) ? Math.max(0, step.durationMs) : 0;
const duration = (items: ReasoningActivity[]) => items.reduce((sum, step) => sum + elapsed(step), 0);

function categoryIcon(name: string) {
  switch (name.toLowerCase()) {
    case "检索": case "search": return MagniferLinear;
    case "分析": case "analyze": return ChartSquareLinear;
    case "写作": case "write": return PenLinear;
    case "核验": case "测试": case "test": return CheckCircleLinear;
    case "编码": case "code": return CodeLinear;
    default: return WidgetLinear;
  }
}

function moveFocus(event: KeyboardEvent, selector: string) {
  const keys = ["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft", "Home", "End"];
  if (!keys.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(selector));
  const index = items.indexOf(event.target as HTMLElement);
  if (index < 0) return;
  event.preventDefault();
  const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
    : (index + (keys.indexOf(event.key) < 2 ? 1 : -1) + items.length) % items.length;
  items[next].focus();
}

function LiveLabel({ live, text }: { live: boolean; text: string }) {
  if (!live) return <>{text}</>;
  return <motion.span className="bg-clip-text text-transparent forced-colors:text-current"
    style={{ backgroundImage: "linear-gradient(100deg,var(--fg-grey-700) 35%,var(--fg-black) 50%,var(--fg-grey-700) 65%)", backgroundSize: "220% 100%" }}
    animate={{ backgroundPosition: ["100% 0px", "0% 0px"] }} transition={{ duration: 2, repeat: Infinity, ease: "linear" }}>{text}</motion.span>;
}

export function ReasoningSummary({ steps, plannedMs, modelIcons, locale = "zh", className }: ReasoningSummaryProps) {
  const [focus, setFocus] = useState<string>();
  const [hover, setHover] = useState<string>();
  const [pinned, pin] = useState<string>();
  const [panel, show] = useState<"steps" | "sources">();
  const id = useId();
  const reduced = useReducedMotion();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const total = duration(steps);
  const remaining = plannedMs && Number.isFinite(plannedMs) ? Math.max(0, plannedMs - total) : 0;
  // Replay supplies future steps with zero elapsed time so the model list stays stable.
  let visibleCount = steps.length;
  while (remaining && visibleCount > 1 && elapsed(steps[visibleCount - 1]) <= 0) visibleCount--;
  const current = remaining ? steps.slice(0, visibleCount) : steps;
  const running = remaining ? current.at(-1) : undefined;
  const categories = [...new Set(current.map(step => step.category))];
  const models = [...new Set(steps.map(step => step.model))];
  const sources = new Map<string, { source: ReasoningSource; categories: string[] }>();
  for (const step of current) for (const source of step.sources ?? []) {
    const key = source.href || source.title;
    const entry = sources.get(key) ?? { source, categories: [] };
    entry.categories.push(step.category);
    sources.set(key, entry);
  }
  const active = [hover, focus, pinned].find(name => name && categories.includes(name));
  const color = (category: string) => palette[categories.indexOf(category) % palette.length];
  const highlight = (names: string[]) => active && names.includes(active) ? "bg-fg-grey-100" : "";
  const interactions = (category: string) => ({
    onMouseEnter: () => setHover(category), onMouseLeave: () => setHover(undefined),
    onFocus: () => setFocus(category), onBlur: () => setFocus(undefined),
    "aria-pressed": pinned === category,
    onClick: () => pin(pinned === category ? undefined : category),
  });
  const rows = (items: ReasoningActivity[]) => <ol className="py-1">{items.map(step => {
    const Icon = categoryIcon(step.category);
    const Model = categoryIcon(steps.find(item => item.model === step.model)!.category);
    return <li key={step.id} className={cn("flex min-h-[30px] items-center gap-2 rounded-md px-1 py-1 text-xs leading-[18px]", highlight([step.category]))}>
      <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-[5px] bg-fg-grey-100"><Icon size={14} /></span>
      <span className="min-w-0 flex-1"><LiveLabel live={!reduced && step === running} text={step.label} /></span>
      <span title={step.model} className="[&>svg]:size-3.5">{modelIcons?.[step.model] ?? <Model size={14} />}<span className="sr-only">{step.model}</span></span>
      <span className="min-w-9 text-right text-fg-grey-700">{formatDuration(elapsed(step), locale)}</span>
    </li>;
  })}</ol>;
  const heading = remaining ? t("正在处理", "Reasoning") : t("处理耗时", "Reasoned for");
  const stepLabel = t("步骤", "Steps") + " · " + current.length;
  const panelStyle = "grid motion-safe:transition-[grid-template-rows] motion-safe:duration-[320ms]";
  return <section aria-label={t("处理耗时摘要", "Reasoning summary")}
    className={cn("forge-surface-card @container w-full min-w-0 max-w-[420px] rounded-xl bg-background text-[13px] leading-5 text-fg-black tabular-nums ring-1 ring-inset ring-fg-grey-200 [overflow-wrap:anywhere]", className)}
    onKeyDown={event => {
      if (event.key !== "Escape") return;
      if (panel && document.getElementById(id + panel)?.contains(event.target as Node)) document.getElementById(id + panel + "-toggle")?.focus();
      pin(undefined); show(undefined); setFocus(undefined); setHover(undefined);
    }}>
    <div className="px-4 py-3.5">
      <h3 className="flex items-center gap-1.5 text-fg-grey-700">
        <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px] p-px text-fg-black">
          {Array.from("010101101", (bit, i) => <motion.i key={i} className={cn("rounded-[0.5px]", bit === "1" && "bg-current")}
            animate={running && !reduced ? { opacity: [1, 0.2, 1] } : { opacity: 1 }}
            transition={running && !reduced ? { duration: 1.2, delay: (i % 3 + Math.floor(i / 3)) * 0.12, ease: "easeInOut", repeat: Infinity } : { duration: 0 }} />)}
        </span>
        <span className={labelTracking(heading)}><LiveLabel text={heading} live={!!running && !reduced} /></span>
        <span className="ml-auto font-medium text-fg-black">{formatDuration(total, locale)}</span>
      </h3>
      {!steps.length ? <p className="mt-3">{t("暂无步骤", "No steps yet")}</p> : <>
        <div className="mt-3 flex h-[7px] gap-0.5" onKeyDown={event => moveFocus(event, "button")}>
          {current.map(step => <button type="button" key={step.id} {...interactions(step.category)}
            title={step.label + " · " + formatDuration(elapsed(step), locale)}
            className={cn("relative min-w-0 cursor-pointer rounded-[2px] before:absolute before:-inset-y-2 before:inset-x-0 motion-safe:transition-opacity motion-safe:duration-200", active && active !== step.category && "opacity-30")}
            style={{ flex: (total || remaining ? elapsed(step) : 1) + " 1 0" }}>
            <motion.span className={cn("absolute inset-0 rounded-[2px]", color(step.category))}
              initial={reduced || plannedMs !== undefined ? false : { clipPath: "inset(0 100% 0 0 round 2px)" }}
              animate={{ clipPath: "inset(0 0% 0 0 round 2px)" }} transition={{ duration: reduced ? 0 : 0.7, ease }} />
            {step === running && !reduced && <motion.span aria-hidden className="absolute inset-0 rounded-[2px] bg-no-repeat text-background"
              style={{ backgroundImage: "linear-gradient(90deg,transparent,color-mix(in srgb, currentColor 60%, transparent),transparent)", backgroundSize: "48px 100%" }}
              animate={{ backgroundPosition: ["-48px 0px", "calc(100% + 48px) 0px"], opacity: [0.45, 1] }}
              transition={{ backgroundPosition: { duration: 2.4, ease: "linear", repeat: Infinity }, opacity: { duration: 1.6, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" } }} />}
          </button>)}
          {remaining > 0 && <span className="rounded-[2px] bg-fg-grey-100" style={{ flex: remaining + " 1 0" }} />}
        </div>
        <div className="-mx-2 grid grid-cols-2 pt-3 @max-[250px]:grid-cols-1" onKeyDown={event => moveFocus(event, "button")}>
          {categories.map(category => {
            const Icon = categoryIcon(category);
            return <motion.button type="button" key={category} {...interactions(category)}
              initial={reduced || (plannedMs !== undefined && !remaining) ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduced ? 0 : 0.36, ease }}
              className={cn("flex min-w-0 cursor-pointer flex-wrap items-center gap-x-2 rounded-md px-2 py-1 text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-200", highlight([category]))}>
              <span aria-hidden className="grid size-5 place-items-center rounded-[5px] bg-fg-grey-100 text-fg-black"><Icon size={14} /></span>
              <span className={labelTracking(category)}>{category}</span>
              <span className="ml-auto text-fg-black">{formatDuration(duration(current.filter(step => step.category === category)), locale)}</span>
            </motion.button>;
          })}
        </div>
      </>}
    </div>
    {models.length > 0 && <div className="border-t border-fg-grey-200 px-2 py-2" onKeyDown={event => moveFocus(event, "summary")}>
      {models.map(model => {
        const items = steps.filter(step => step.model === model);
        const ModelIcon = categoryIcon(items[0].category);
        const names = [...new Set(items.map(step => step.category))];
        const share = total ? duration(items) / total : 0;
        return <details key={model} className="motion-safe:[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&[open]::details-content]:h-auto motion-safe:[&::details-content]:[transition:height_320ms_ease,content-visibility_320ms_allow-discrete]">
          <summary className={cn("flex min-h-8 cursor-pointer items-center gap-x-2 rounded-md px-2 py-[5px] hover:bg-fg-grey-50 motion-safe:transition-colors motion-safe:duration-[240ms]", highlight(names))}>
            <span className="grid size-[22px] shrink-0 place-items-center rounded-md ring-1 ring-inset ring-fg-grey-200 [&>svg]:size-3.5">{modelIcons?.[model] ?? <ModelIcon size={14} />}</span>
            <span title={model} className={cn("truncate font-medium", labelTracking(model))}>{model}</span>
            <span className="mr-auto flex shrink-0 items-end gap-0.5 px-0.5" aria-hidden>{[4.5, 6, 7.5, 9].map((height, i) =>
              <span key={height} className={cn("w-0.5 rounded-sm motion-safe:transition-colors", i < Math.ceil(4 * share) ? "bg-foreground" : "bg-fg-grey-300")} style={{ height }} />)}</span>
            <span title={names.join(" / ")} className="max-w-[38%] truncate text-fg-grey-700">
              <LiveLabel text={names.join(" / ")} live={!reduced && running?.model === model} /></span>
            <span className="shrink-0 font-medium">{formatDuration(duration(items), locale)}</span>
          </summary>
          {rows(items)}
        </details>;
      })}
    </div>}
    {steps.length > 0 && <footer className="border-t border-fg-grey-200">
      <div className="flex items-center justify-between gap-2 px-2.5 pt-2.5 pb-[9px] text-fg-grey-700">
        <button type="button" aria-expanded={panel === "sources"} disabled={!sources.size} id={id + "sources-toggle"} aria-controls={id + "sources"}
          className="flex min-h-[30px] items-center gap-2 rounded-md pr-2 pl-1.5 enabled:cursor-pointer enabled:hover:bg-fg-grey-50 enabled:hover:text-fg-black" onClick={() => show(panel === "sources" ? undefined : "sources")}>
          {!!sources.size && <span aria-hidden className="flex -space-x-1">{[...sources].slice(0,4).map(([key,{ source }]) =>
            <span key={key} title={source.title} className="grid size-[22px] place-items-center rounded-md bg-background ring-1 ring-fg-grey-200 @max-[245px]:[&:nth-child(n+3)]:hidden">
              <DocumentTextLinear size={14} /></span>)}</span>}
          {t("检索来源", "Sources")} · {sources.size}
        </button>
        <button type="button" className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-50 hover:text-fg-black aria-expanded:bg-fg-grey-100"
          id={id + "steps-toggle"} aria-controls={id + "steps"} title={stepLabel} aria-expanded={panel === "steps"} onClick={() => show(panel === "steps" ? undefined : "steps")}>
          <ListCheckLinear size={16} /><span className="sr-only">{stepLabel}</span>
        </button>
      </div>
      <div id={id + "sources"} inert={panel !== "sources"} className={cn(panelStyle, panel === "sources" ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden"><div className="border-t border-fg-grey-200 px-3 pt-1 pb-3 text-xs leading-[18px]">
          {[...sources].map(([key, { source, categories: names }]) => <div key={key} className={cn("flex min-h-[30px] flex-wrap items-center gap-2 rounded-md px-1 py-1", highlight(names))}>
            <DocumentTextLinear size={14} />
            {source.href ? <a href={source.href} target="_blank" rel="noreferrer" className="underline">{source.title}</a> : source.title}
            {source.domain && <span className="ml-auto text-fg-grey-700">{source.domain}</span>}
          </div>)}
        </div></div>
      </div>
      <div id={id + "steps"} inert={panel !== "steps"} className={cn(panelStyle, panel === "steps" ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
        <div className="overflow-hidden"><div className="border-t border-fg-grey-200 px-3 pb-2">{rows(current)}</div></div>
      </div>
    </footer>}
  </section>;
}

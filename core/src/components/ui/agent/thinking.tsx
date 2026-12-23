"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, DangerTriangleLinear, LinkLinear } from "../../../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, useElapsed, type AgentLocale } from "./agent-utils";

/* ───────────────────────── ThinkingIndicator ───────────────────────── */

export type ThinkingIndicatorProps = {
  /** Fixed label; ignored when `phases` is given. */
  label?: string;
  /** Labels shown in turn while waiting, e.g. ["读取页面", "查询订单", "整理回答"]; stays on the last one. */
  phases?: string[];
  /** Zero-based stage controlled by the host. Disables automatic changes. */
  phase?: number;
  /** Restart the automatic sequence after its last label. */
  loop?: boolean;
  /** Stop the sequence and announce completion. */
  done?: boolean;
  /** Text announced on completion. */
  doneLabel?: string;
  variant?: "pill" | "plain";
  motion?: MotionPreference;
  /** Milliseconds per phase. */
  phaseDuration?: number;
  /** Shows a live timer from this moment. */
  startedAt?: number | Date;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

/** The "working on it" line before the first token arrives. Fully driven by the host. */
export function ThinkingIndicator({
  label, phases, phase: controlledPhase, phaseDuration = 2200, loop = false,
  done = false, doneLabel, motion = "auto", variant = "pill", startedAt, locale = "zh", size = "md", className,
}: ThinkingIndicatorProps) {
  const elapsed = useElapsed(startedAt, !done);
  const count = phases?.length ?? 0;
  const sequence = JSON.stringify([phases, done, controlledPhase !== undefined]);
  const [progress, setProgress] = useState({ sequence, index: 0 });
  if (progress.sequence !== sequence) setProgress({ sequence, index: 0 });
  const index = progress.sequence === sequence ? progress.index : 0;
  useEffect(() => {
    if (done || controlledPhase !== undefined || count < 2 || (!loop && index === count - 1)) return;
    const timer = setTimeout(() => setProgress({ sequence, index: (index + 1) % count }),
      Number.isFinite(phaseDuration) && phaseDuration > 0 ? phaseDuration : 2200);
    return () => clearTimeout(timer);
  }, [controlledPhase, count, done, index, loop, phaseDuration, sequence]);
  const phase = controlledPhase === undefined ? index : Math.max(0, Math.min(count - 1, Math.trunc(controlledPhase) || 0));
  const text = done ? doneLabel ?? pick(locale, "已完成", "Done") : phases?.[phase] ?? label ?? pick(locale, "思考中…", "Thinking…");
  const reduced = useReducedMotion(motion);
  const rays = useRef<SVGSVGElement>(null);
  const check = useRef<SVGPolylineElement>(null);
  const outgoing = useRef<HTMLSpanElement>(null);
  const incoming = useRef<HTMLSpanElement>(null);
  const previous = useRef(text);
  const ease = "cubic-bezier(.22,1,.36,1)";

  useLayoutEffect(() => {
    if (reduced || !rays.current?.animate) return;
    if (done) {
      const stroke = check.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
        { duration: 360, delay: 120, easing: ease, fill: "both" });
      return () => stroke?.cancel();
    }
    const effects = Array.from(rays.current.children, (ray,i) => ray.animate([{opacity:1},{opacity:.2}],
      { duration: 800, delay: (i - 8) * 100, iterations: Infinity }));
    return () => effects.forEach(effect => effect.cancel());
  }, [done, reduced]);

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = text;
    const old = outgoing.current, next = incoming.current;
    const clip = next?.parentElement;
    if (reduced || !next?.animate || !old || !clip) return;
    const effects: Animation[] = [];
    if (!done) effects.push(next.animate([{ backgroundPositionX: "100%" }, { backgroundPositionX: "0%" }],
      { duration: 1600, iterations: Infinity }));
    if (from !== text) {
      // Keep only the live label in the polite region during the visual overlap.
      old.textContent = from;
      const clear = { opacity: 1, transform: "none", filter: "none" };
      const exit = old.animate([clear, { opacity: 0, transform: "translateY(-70%)", filter: "blur(3px)" }],
        { duration: 320, easing: ease, fill: "both" });
      exit.onfinish = () => { old.textContent = ""; };
      effects.push(exit, next.animate([{ opacity: 0, transform: "translateY(70%)", filter: "blur(3px)" }, clear],
        { duration: 460, easing: ease, fill: "both" }));
      if (next.offsetHeight <= 20 && old.offsetHeight <= 20) {
        // Avoid wrapping a fractional-width CJK label as its parent animates.
        const width = (next.offsetWidth + 1) + "px";
        effects.push(next.animate([{ width }, { width }], { duration: 460 }),
          clip.animate([{ width: old.offsetWidth + "px" }, { width }], { duration: 460, easing: ease }));
      }
    }
    return () => {
      old.textContent = "";
      effects.forEach(effect => effect.cancel());
    };
  }, [text, done, reduced]);

  const iconTransition = reduced ? undefined : "opacity 240ms ease, transform 420ms " + ease;
  return (
    <div className={cn("inline-flex min-h-8 w-fit max-w-full items-center gap-1.5 rounded-lg text-[13px] leading-5 text-fg-black", variant === "pill" && "bg-background pr-2.5 pl-2 shadow-sm ring-1 ring-fg-grey-200", size === "sm" && "min-h-[26px] text-xs", className)}>
      <span aria-hidden className="relative size-4 shrink-0">
        <svg ref={rays} viewBox="0 0 16 16" className="absolute inset-0 size-full text-fg-grey-700"
          style={{ opacity: done ? 0 : 1, transform: done ? "scale(.6) rotate(-45deg)" : "none", transition: iconTransition }}>
          {Array.from({ length: 8 }, (_, ray) => (
            <path key={ray} d="M8 1.75V4.75" transform={`rotate(${ray * 45} 8 8)`} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity={.2 + ray / 9} />
          ))}
        </svg>
        <svg viewBox="0 0 16 16" className="absolute inset-0 size-full"
          style={{ opacity: done ? 1 : 0, transform: done ? "none" : "scale(.6)", transition: iconTransition }}>
          <polyline ref={check} points="3.5,8.4 6.6,11.3 12.5,4.9" fill="none" pathLength="1" stroke="currentColor"
            strokeDasharray="1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" />
        </svg>
      </span>
      <span className={cn("relative min-w-0 overflow-hidden font-medium [overflow-wrap:anywhere]",labelTracking(text))}>
        <span ref={outgoing} aria-hidden className="pointer-events-none absolute top-0 left-0 w-max opacity-0" />
        <span ref={incoming} role="status" aria-live="polite" dir="auto"
          className={cn("block w-fit", !done && "text-fg-grey-700", !done && !reduced && "bg-[linear-gradient(90deg,var(--fg-grey-700)_40%,var(--foreground)_50%,var(--fg-grey-700)_60%)] bg-size-[200%_100%] bg-clip-text text-transparent forced-colors:text-current")}>
          {text}
        </span>
      </span>
      {elapsed !== undefined && <span className="shrink-0 text-xs tabular-nums text-fg-grey-700">{formatDuration(elapsed, locale)}</span>}
    </div>
  );
}

/* ───────────────────────── Reasoning ───────────────────────── */

export type ReasoningStatus = "thinking" | "done" | "stopped" | "error";

export type ReasoningSource = { title: string; href?: string; domain?: string; icon?: ReactNode };

export type ReasoningStep = {
  id: string;
  label: ReactNode;
  detail?: ReactNode;
  status?: "running" | "done" | "error";
  /** Pages or records this step read, shown as small chips. */
  sources?: ReasoningSource[];
};

export type ReasoningProps = {
  status: ReasoningStatus;
  /** Free reasoning text from the model (AI SDK reasoning parts). */
  text?: string;
  /** Structured steps; shown above `text` when both are given. */
  steps?: ReasoningStep[];
  /** Start of the thinking, for the live timer. */
  startedAt?: number | Date;
  /** Final duration in milliseconds, shown once done. */
  duration?: number;
  /** Header while thinking. */
  label?: ReactNode;
  /** Header once done; defaults to "思考了 4.2 秒". */
  doneLabel?: ReactNode;
  /** Whether an uncontrolled panel folds when work finishes. */
  collapseOnDone?: boolean;
  /** Controlled open state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

const reasoningEase = "cubic-bezier(.22,1,.36,1)";

function enterReasoning(node: Element, duration: number) {
  return node.animate([
    { opacity: 0, transform: "translateY(6px)", filter: "blur(3px)" },
    { opacity: 1, transform: "none", filter: "none" },
  ], { duration, easing: reasoningEase });
}

function ReasoningMark({ working, reduced }: { working: boolean; reduced: boolean }) {
  const grid = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (reduced || !grid.current?.animate) return;
    const effects = Array.from(grid.current.children, (pixel, i) => {
      const delay = (Math.floor(i / 3) + i % 3) * 120;
      return working ? pixel.animate([{ opacity: 1, easing: "ease-in-out" }, { opacity: .2, easing: "ease-in-out" }, { opacity: 1 }],
        { duration: 1200, delay, iterations: Infinity })
        : pixel.animate([{ opacity: .2, transform: "scale(.6)" }, { opacity: 1, transform: "none" }],
          { duration: 420, delay, easing: reasoningEase, fill: "backwards" });
    });
    return () => effects.forEach(effect => effect.cancel());
  }, [working, reduced]);
  return <span aria-hidden ref={grid} className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px] text-foreground">
    {Array.from({ length: 9 }, (_, i) => <i className="rounded-[1px] bg-current" key={i} />)}
  </span>;
}

function ReasoningRow({ step, final, last, reduced, locale }: {
  step: ReasoningStep; final: boolean; last: boolean; reduced: boolean; locale: AgentLocale;
}) {
  const row = useRef<HTMLLIElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const check = useRef<SVGSVGElement>(null);
  const running = step.status === "running";
  const failed = step.status === "error";
  const search = !!step.sources?.length;
  useLayoutEffect(() => {
    if (reduced || !row.current?.animate) return;
    const entry = enterReasoning(row.current, 520);
    return () => entry.cancel();
  }, [reduced]);
  useLayoutEffect(() => {
    if (reduced || !dot.current?.animate || !running) return;
    const pulse = dot.current.animate([
      { opacity: 1, transform: "none", easing: "ease-in-out" },
      { opacity: .45, transform: "scale(.7)", easing: "ease-in-out" },
      { opacity: 1, transform: "none" },
    ], { duration: 1000, iterations: Infinity });
    return () => pulse.cancel();
  }, [reduced, running, search]);
  useLayoutEffect(() => {
    const svg = check.current;
    if (reduced || !svg?.animate) return;
    const easing = "cubic-bezier(.34,1.56,.64,1)";
    const pop = svg.animate([{ transform: "scale(.5)", easing }, { transform: "scale(1.12)", offset: .6, easing }, { transform: "none" }], { duration: 460 });
    const draw = svg.querySelector("path")?.animate([{ strokeDashoffset: 9 }, { strokeDashoffset: 0 }], { duration: 360, delay: 180, easing: reasoningEase, fill: "backwards" });
    return () => { pop.cancel(); draw?.cancel(); };
  }, [reduced, final, search, failed]);
  return <li ref={row} className="relative flex min-w-0 gap-2.5 pb-3">
    <span aria-hidden className="relative grid h-5 w-4 shrink-0 place-items-center text-fg-grey-600">
      {failed ? <DangerTriangleLinear size={16} color="var(--fg-red)" /> : search ?
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.15">
          <circle cx="8" cy="8" r="6.2" /><ellipse cx="8" cy="8" rx="2.8" ry="6.2" /><path d="M2 8h12" />
        </svg> : final ?
        <svg viewBox="0 0 16 16" ref={check} className="size-4 text-foreground">
          <circle cx="8" cy="8" r="6.5" fill="currentColor" />
          <path d="m5.4 8.3 1.75 1.75 3.55-3.65" pathLength={9} strokeDasharray="9" fill="none" stroke="currentColor" className="text-background" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.4" />
        </svg> : <span ref={dot} className={cn("size-[5px]", running ? "rounded-[1.5px] bg-foreground" : "rounded-full bg-fg-grey-400", !reduced && "transition-[background-color,border-radius] duration-300")} />}
    </span>
    {!last && <span aria-hidden className={cn("absolute top-[22px] bottom-0 left-[7.5px] w-px origin-top bg-fg-grey-200", !reduced && "animate-[forge-checkpoint-line_520ms_cubic-bezier(.22,1,.36,1)]")} />}
    <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
      <span className={cn("block", final || running ? "font-medium text-fg-black" : failed ? "text-fg-red" : "text-fg-grey-700", !reduced && "transition-colors duration-300")}>
        {step.label}
      </span>
      {step.detail && <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-700">{step.detail}</span>}
      {step.sources && search && <ReasoningSources sources={step.sources} locale={locale} reduced={reduced} />}
    </div>
  </li>;
}

/**
 * The model's thinking as one folding block, in ThinkingTrace's style: a live "思考中 3.1 秒" header
 * while it works, then "思考了 4.2 秒 · 3 步". Open/closed follows the status unless the reader toggles it.
 */
export function Reasoning({ status, text, steps = [], startedAt, duration, label, doneLabel, collapseOnDone = true, open: controlledOpen, onOpenChange, locale = "zh", motion = "auto", size = "md", className }: ReasoningProps) {
  const working = status === "thinking";
  const reduced = useReducedMotion(motion);
  const title = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = title.current;
    if (reduced || !node?.animate) return;
    const entry = enterReasoning(node, 420);
    const sweep = working ? node.animate([{ backgroundPositionX: "100%" }, { backgroundPositionX: "0%" }], { duration: 1600, iterations: Infinity }) : null;
    return () => { entry.cancel(); sweep?.cancel(); };
  }, [status, working, reduced]);
  const elapsed = useElapsed(startedAt, working);
  // A toggle holds until thinking starts or ends; then the block follows the status again.
  const [toggled, setToggled] = useState<{ working: boolean; open: boolean }>();
  const open = controlledOpen ?? (toggled?.working === working ? toggled.open : working || !collapseOnDone);
  const small = size === "sm";
  const shown = duration ?? (working ? elapsed : undefined);
  const header = working
    ? label ?? pick(locale, "思考中", "Thinking")
    : status === "stopped" ? pick(locale, "已停止思考", "Stopped thinking")
      : status === "error" ? pick(locale, "思考中断", "Thinking failed")
        : doneLabel ?? (shown !== undefined ? pick(locale, `思考了 ${formatDuration(shown, locale)}`, `Thought for ${formatDuration(shown, locale)}`) : pick(locale, "思考过程", "Thought process"));
  const hasBody = Boolean(text?.trim()) || steps.length > 0;
  const toggle = () => { const next = !open; setToggled({ working, open: next }); onOpenChange?.(next); };

  return (
    <Disclosure data-status={status} open={open && hasBody} onOpenChange={toggle} disabled={!hasBody} className={cn("flex min-w-0 flex-col text-[13px] leading-5", className)}>
      <DisclosureTrigger
        className={cn("group flex min-h-9 w-fit max-w-full items-center gap-2.5 rounded-lg px-2 text-left text-fg-black enabled:cursor-pointer enabled:hover:bg-fg-grey-50 focus-visible:outline-2", small && "-ml-1.5")}
      >
        {status === "error" ? <DangerTriangleLinear size={16} color="var(--fg-red)" /> : <ReasoningMark working={working} reduced={reduced} />}
        <span ref={title} className={cn("min-w-0 font-medium [overflow-wrap:anywhere]", labelTracking(header),
          working && !reduced && "bg-[linear-gradient(90deg,var(--fg-grey-700)_40%,var(--foreground)_50%,var(--fg-grey-700)_60%)] bg-size-[200%_100%] bg-clip-text text-transparent forced-colors:text-current")}>{header}</span>
        {working && shown !== undefined && <span className="tabular-nums text-xs text-fg-grey-500">{formatDuration(shown, locale)}</span>}
        {!working && steps.length > 0 && <span className={open ? "sr-only" : "text-xs leading-[18px] text-fg-grey-700"}>{pick(locale, `${steps.length} 步`, `${steps.length} steps`)}</span>}
        {hasBody && <AltArrowDownLinear size={16} color="var(--fg-grey-500)" className={cn(!reduced && "transition-[opacity,transform] duration-[160ms]", "shrink-0 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100", open && "rotate-180")} />}
      </DisclosureTrigger>
      <DisclosurePanel motion={motion} className="data-[motion=auto]:[transition:height_360ms_cubic-bezier(.22,1,.36,1),opacity_260ms_ease]!">
        {steps.length > 0 && <ol aria-live="polite" aria-relevant="additions text" className={cn("pt-2", small ? "px-1" : "px-2")}>
          {steps.map((step, index) => <ReasoningRow key={step.id} step={step} locale={locale} reduced={reduced}
            last={index === steps.length - 1} final={index === steps.length - 1 && status === "done" && (!step.status || step.status === "done")} />)}
        </ol>}
        {text?.trim() && <p className="whitespace-pre-wrap px-2 py-1 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">{text}</p>}
      </DisclosurePanel>
    </Disclosure>
  );
}

function ReasoningSources({ sources, locale, reduced }: { sources: ReasoningSource[]; locale: AgentLocale; reduced: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (reduced || !strip.current?.animate) return;
    const chips = Array.from(strip.current.children);
    const effects = chips.map((chip, i) => chip.animate([
      { transform: "translateY(4px) scale(.92)", opacity: 0 }, { transform: "none", opacity: 1 },
    ], { duration: 420, delay: 120 + i * 160, easing: reasoningEase, fill: "backwards" }));
    return () => effects.forEach(effect => effect.cancel());
  }, [reduced]);
  const style = "inline-flex h-[26px] max-w-full min-w-0 items-center gap-1.5 rounded-md bg-background pr-2 pl-1.5 text-xs leading-[18px] text-fg-black shadow-xs ring-1 ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:outline-offset-1";
  return <div ref={strip} className="mt-2 flex flex-wrap gap-1.5 pt-px pb-0.5">
    {sources.slice(0, expanded ? sources.length : 4).map((source,i) => {
      const content = <>
        <span aria-hidden className="grid size-3.5 shrink-0 place-items-center text-fg-grey-700">{source.icon ?? <LinkLinear size={14} />}</span>
        <span className="truncate">{source.domain ?? source.title}</span>
        <span aria-hidden className="pointer-events-none absolute bottom-full left-0 z-10 mb-1 max-w-full translate-y-1 truncate rounded-md bg-foreground px-2 py-1 text-xs leading-[18px] text-background opacity-0 group-hover/source:translate-y-0 group-hover/source:opacity-100 group-focus-visible/source:translate-y-0 group-focus-visible/source:opacity-100 motion-safe:transition-all motion-safe:duration-200">{source.title}</span>
      </>;
      const chip = cn(style, "group/source relative", !reduced && "transition-colors duration-[160ms]");
      return source.href
        ? <a key={i} href={source.href} target="_blank" rel="noreferrer" title={source.title} className={chip}>{content}</a>
        : <span key={i} title={source.title} className={chip}>{content}</span>;
    })}
    {sources.length > 4 && <button type="button" className={cn(style, "cursor-pointer text-fg-grey-700")} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? pick(locale, "收起来源", "Show fewer") : pick(locale, "另有 " + (sources.length - 4) + " 项", "+" + (sources.length - 4) + " more")}
    </button>}
  </div>;
}

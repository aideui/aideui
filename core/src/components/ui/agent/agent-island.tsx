"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion as animated } from "motion/react";
import type { MotionPreference } from "../../../lib/motion";
import { CloseCircleLinear, StarsLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";


export type AgentIslandProps = {
  name: string;
  label?: string;
  motion?: MotionPreference;
  steps: { id: string; label: string; detail?: string; icon?: ReactNode }[];
  status?: "working" | "paused" | "done" | "stopped" | "error";
  elapsed?: number;
  progress?: number;
  summary?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onPauseChange?: (paused: boolean) => void;
  onStop?: () => void;
  locale?: AgentLocale;
  className?: string;
};

const easing = [.32, .72, 0, 1] as const;

function Check() {
  return <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>;
}

function Indicator({ status, progress, animate }: Pick<AgentIslandProps, "status" | "progress"> & { animate: boolean }) {
  if (status === "done") return <span className="shrink-0 text-fg-green-700"><Check /></span>;
  if (status === "error") return <CloseCircleLinear size={16} aria-hidden className="shrink-0 text-fg-red" />;
  if (status === "paused" || status === "stopped") return <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0 fill-current text-fg-grey-700">
    {status === "paused" ? <><rect x="4.5" y="4" width="2.4" height="8" rx=".8" /><rect x="9.1" y="4" width="2.4" height="8" rx=".8" /></> :
      <rect x="4" y="4" width="8" height="8" rx="1.5" />}
  </svg>;
  const fraction = Math.max(0, Math.min(progress ?? .3, 1));
  return <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"
    className={cn("size-4 shrink-0 text-foreground", progress === undefined && animate && "motion-safe:animate-spin")}>
    <circle cx="8" cy="8" r="6" opacity=".2" />
    <circle cx="8" cy="8" r="6" transform="rotate(-90 8 8)" pathLength="1" strokeLinecap="round" strokeDasharray={fraction + " 1"}
      className={animate ? "motion-safe:transition-[stroke-dasharray] motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0,1)]" : undefined} />
  </svg>;
}

export function AgentIsland({ name, label, motion = "auto", steps, status = "working", elapsed, progress, summary, open, defaultOpen = false, onOpenChange, onPauseChange, onStop, locale = "zh", className }: AgentIslandProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const panelId = useId();
  const agent = (label ?? t("智能体", "Agent")) + " " + name;
  const [internal, setInternal] = useState(defaultOpen);
  const expanded = open ?? internal;
  const shell = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const size = useRef<number[]>([]);
  const active = status === "working" || status === "paused";
  const word = { working: t("运行中", "Working"), paused: t("已暂停", "Paused"), done: t("已完成", "Done"), stopped: t("已停止", "Stopped"), error: t("失败", "Failed") }[status];
  const current = steps.at(-1);
  const message = active ? current?.label ?? word : summary ?? word;
  const heading = expanded ? name : message;
  const busy = status === "working" && !reduced;
  const seconds = Math.max(0, Math.floor(elapsed ?? 0));
  const minuteDigits = String(Math.floor(seconds / 60)).length;
  const toggle = (next: boolean) => { setInternal(next); onOpenChange?.(next); };
  useEffect(() => {
    if (!expanded) return;
    const outside = (event: PointerEvent) => {
      if (shell.current?.contains(event.target as Node)) return;
      setInternal(false);
      onOpenChange?.(false);
      if (shell.current?.contains(document.activeElement)) button.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [expanded, onOpenChange]);
  useLayoutEffect(() => {
    const node = shell.current;
    if (!node) return;
    const [width, height] = size.current;
    size.current = [node.offsetWidth, node.offsetHeight];
    if (reduced || !width || (width === node.offsetWidth && height === node.offsetHeight)) return;
    const animation = node.animate?.([{ width: width + "px", height: height + "px" }, { width: node.offsetWidth + "px", height: node.offsetHeight + "px" }], { duration: 560, easing: "cubic-bezier(.34,1.26,.64,1)" });
    return () => animation?.cancel();
  }, [heading, expanded, reduced, status, minuteDigits]);
  return <div className={cn("relative mx-auto h-9 w-full max-w-[360px] text-[13px] leading-5", className)}
    onKeyDown={event => {
      if (event.key === "Escape" && expanded) {
        event.stopPropagation();
        toggle(false);
        button.current?.focus({ preventScroll: true });
      }
    }}>
    <span role="status" aria-atomic="true" className="sr-only">{agent} · {word}{word !== message && " · " + message}</span>
    <div ref={shell} id={panelId} role={expanded ? "group" : undefined} aria-label={expanded ? agent : undefined}
      className={cn("absolute top-0 left-1/2 z-10 max-w-full -translate-x-1/2 overflow-hidden bg-background text-fg-black ring-1 ring-foreground/[0.055] dark:bg-black [[data-theme=dark]_&]:bg-black",
        !reduced && "motion-safe:transition-[border-radius,box-shadow] motion-safe:duration-[560ms,400ms] motion-safe:ease-[cubic-bezier(0.34,1.26,0.64,1)]",
        expanded ? "w-[340px] rounded-[24px] px-4 pt-3.5 pb-4 shadow-md" : "w-max rounded-[18px] shadow-xs")}>
      <button type="button" ref={button} aria-controls={expanded ? panelId : undefined} aria-expanded={expanded}
        aria-label={[agent, expanded || status === "paused" ? word : message, expanded ? t("收起详情", "Hide details") : t("展开详情", "Show details")].join(" · ")}
        onClick={() => toggle(!expanded)}
        className={cn("flex w-full min-w-0 cursor-pointer items-center gap-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2",
          motion !== "none" && "motion-safe:starting:scale-[.96] motion-safe:starting:opacity-0 motion-safe:starting:blur-[6px] motion-safe:transition-[opacity,filter,scale] motion-safe:duration-[360ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0,1)]",
          expanded ? "h-6 rounded-lg" : "h-9 rounded-full px-2.5")}>
        <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px] text-foreground">
          {Array.from("101101010", (bit, i) => <i key={i} style={{ animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms" }}
            className={cn("rounded-[1px]", bit === "1" && "bg-current", busy && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />)}
        </span>
        <span className="relative min-w-0 truncate font-medium">
          {expanded || reduced ? <span dir="auto">{heading}</span> :
            <AnimatePresence initial={false} mode="popLayout">
              <animated.span key={heading} dir="auto" className="block truncate"
                initial={{ y: 7, opacity: 0, filter: "blur(4px)" }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: -7, opacity: 0, filter: "blur(4px)", transition: { duration: .3, ease: easing } }}
                transition={{ duration: .36, ease: easing }}>{heading}</animated.span>
            </AnimatePresence>}
        </span>
        {(expanded || status === "paused") && <span className={cn("shrink-0 text-fg-grey-600", labelTracking(word), status === "error" && "text-fg-red")}>{word}</span>}
        {elapsed !== undefined && <span dir="ltr" className="ml-auto shrink-0 text-fg-grey-600 tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2,"0")}</span>}
        <Indicator status={status} progress={progress} animate={!reduced} />
      </button>
      {expanded && <div className={cn("mt-3", !reduced && "motion-safe:animate-[forge-glass-reveal_360ms_cubic-bezier(0.32,0.72,0,1)]")}>
        <ol className="mb-3 h-[84px]">
          {steps.slice(-3).map(step => {
            const latest = step === current && status !== "done";
            return <li key={step.id} className={cn("flex h-7 items-center gap-2", !latest && "text-fg-grey-700")}>
              <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center", !latest && "text-fg-grey-600")}>
                {!latest ? <Check /> : active ? step.icon ?? <StarsLinear size={16} /> : <Indicator status={status} animate={false} />}
              </span>
              <span dir="auto" className={cn("min-w-0 flex-1 truncate", latest && "font-medium", latest && busy &&
                "motion-safe:animate-[forge-shimmer_1800ms_linear_infinite] motion-safe:bg-linear-to-r motion-safe:from-fg-black motion-safe:via-fg-grey-600 motion-safe:to-fg-black motion-safe:bg-size-[200%_100%] motion-safe:bg-clip-text motion-safe:text-transparent")}
                title={step.label}>{step.label}</span>
              {step.detail && <span dir="auto" className="max-w-[38%] truncate text-xs text-fg-grey-600">{step.detail}</span>}
            </li>;
          })}
        </ol>
        {active ? <div className="flex gap-1.5 font-medium">
          {onPauseChange && <button type="button" className={cn("h-8 flex-1 cursor-pointer rounded-full bg-foreground/[0.045] hover:bg-foreground/10", labelTracking(word))}
            onClick={() => onPauseChange(status !== "paused")}>{status === "paused" ? t("继续", "Resume") : t("暂停", "Pause")}</button>}
          {onStop && <button type="button" className={cn("h-8 flex-1 cursor-pointer rounded-full bg-fg-red/10 text-fg-red hover:bg-fg-red/15", labelTracking(word))}
            onClick={() => { button.current?.focus({ preventScroll: true }); onStop(); }}>{t("停止", "Stop")}</button>}
        </div> : <div className="flex h-8 items-center"><span className="truncate">{message}</span></div>}
      </div>}
    </div>
  </div>;
}

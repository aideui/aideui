"use client";

import { motion as animated } from "motion/react";
import { type ReactNode } from "react";
import { ArrowRightLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RunTransitProps = {
  title: ReactNode;
  from: { name: string; region?: string };
  to: { name: string; region?: string };
  progress: number;
  /** Host updates the estimate in seconds. */
  remaining?: number;
  state?: "running" | "completed" | "failed";
  href?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function RunTransit({ title, from, to, progress, remaining, state = "running", href, locale = "zh", motion = "auto", className }: RunTransitProps) {
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const percent = state === "completed" ? 100 : Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
  const seconds = remaining !== undefined && Number.isFinite(remaining) ? Math.max(0, Math.ceil(remaining)) : undefined;
  const eta = seconds === undefined ? undefined : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  const status = state === "failed" ? text("运行失败", "Failed") : state === "completed" ? text("已完成", "Completed") :
    eta ? text("剩余", "ETA") + " · " + eta : text("运行中", "In transit");

  const live = state === "running" && !reduced;
  const action = text("打开", "Open");

  function endpoint(location: RunTransitProps["from"], alignRight = false) {
    return <div className={cn("min-w-0 [overflow-wrap:anywhere] @[360px]:max-w-[33%]", alignRight && "text-right")}>
      <div dir="auto" title={location.name} className={cn("text-lg leading-[22px] font-medium", labelTracking(location.name) ?? "tracking-[-0.2px]")}>{location.name}</div>
      {location.region && <div dir="auto" title={location.region} className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{location.region}</div>}
    </div>;
  }

  return <div data-status={state} className={cn("forge-surface-card @container w-full min-w-0 max-w-[500px] rounded-xl bg-fg-grey-50 p-0.5 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <header className="flex min-h-12 items-center gap-2.5 py-2 pr-2.5 pl-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-background shadow-xs ring-1 ring-inset ring-fg-grey-200">
        <svg aria-hidden viewBox="0 0 16 16" fill="currentColor" className="size-4">
          <circle cx="3.5" cy="12.5" r="2" /><circle cx="12.5" cy="3.5" r="2" />
          <path d="M5.5 12.5H10a2.25 2.25 0 0 0 0-4.5H6a2.25 2.25 0 0 1 0-4.5h4.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity=".55" />
        </svg>
      </span>
      <div className={cn("min-w-0 flex-1 text-sm font-medium [overflow-wrap:anywhere]", labelTracking(title))}>{title}</div>
      {href && <a className={cn("inline-flex min-h-7 shrink-0 items-center gap-1.5 rounded-md bg-background pr-2 pl-2.5 font-medium shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-offset-2", labelTracking(action), !reduced && "transition-colors duration-[160ms]")} href={href}>
        {action}<ArrowRightLinear size={14} aria-hidden className="text-fg-grey-700" />
      </a>}
    </header>
    <div className="flex min-h-[150px] flex-col justify-center gap-[18px] rounded-[10px] bg-background p-[18px] ring-1 ring-inset ring-fg-grey-200">
      <div className="grid grid-cols-2 items-center gap-3 @[360px]:flex @[360px]:gap-3.5">
        {endpoint(from)}
        <div className="order-last col-span-2 flex min-w-0 flex-1 items-center justify-center before:h-px before:flex-1 before:bg-fg-grey-200 after:h-px after:flex-1 after:bg-fg-grey-200 @[360px]:order-none">
          <animated.span key={state} initial={reduced ? false : { opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.26, ease: [0.32, 0.72, 0.24, 1] }}
            className={cn("inline-flex min-h-[22px] min-w-0 flex-wrap items-center justify-center gap-x-1 rounded-md bg-background px-2 text-center text-xs leading-[18px] font-medium tabular-nums shadow-xs ring-1 ring-inset ring-fg-grey-200 [overflow-wrap:anywhere]", state === "failed" && "text-fg-red")}>
            {state === "running" && eta ? <>
              <span className={labelTracking(text("剩余", "ETA"))}>{text("剩余", "ETA")}</span>
              <span className="text-fg-grey-500">·</span><bdi>{eta}</bdi>
            </> : <span className={labelTracking(status)}>{status}</span>}
          </animated.span>
        </div>
        {endpoint(to, true)}
      </div>
      <div role="progressbar" aria-label={from.name + " → " + to.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-valuetext={status + " · " + Math.round(percent) + "%"}
        className="h-[22px] rounded-md bg-fg-grey-100 ring-1 ring-inset ring-fg-grey-200/40">
        <div style={{ width: percent ? "max(22px, " + percent + "%)" : "0%" }}
          className={cn("relative h-full overflow-hidden rounded-md text-background", state === "failed" ? "bg-fg-red" : "bg-foreground", live && "shadow-[0_0_10px_var(--fg-grey-300)]", !reduced && "transition-[width] duration-[900ms] ease-[cubic-bezier(0.32,0.72,0.24,1)]")}>
          {live && <animated.div aria-hidden className="forge-shimmer absolute inset-0 opacity-35" style={{ animation: "none" }}
            animate={{ backgroundPosition: ["120% 0px", "-120% 0px"] }} transition={{ duration: 2.2, ease: "linear", repeat: Infinity }} />}
          <animated.span aria-hidden className="absolute inset-y-0 right-0 grid size-[22px] place-items-center"
            animate={live ? { opacity: [0.4, 1, 0.4], scale: [0.85, 1.1, 0.85] } : { opacity: 1, scale: 1 }}
            transition={live ? { duration: 1.6, ease: "easeInOut", repeat: Infinity } : { duration: 0 }}>
            <span className="grid size-3 grid-cols-3 gap-[1.5px]">
              {Array.from("101111101", (bit, i) => <animated.i key={i} className={cn("rounded-[0.5px]", bit === "1" && "bg-current")}
                animate={live ? { opacity: [1, 0.25, 1] } : { opacity: 1 }}
                transition={live ? { duration: 1.2, delay: (i % 3 + Math.floor(i / 3)) * 0.12, ease: "easeInOut", repeat: Infinity } : { duration: 0 }} />)}
            </span>
          </animated.span>
        </div>
      </div>
    </div>
  </div>;
}

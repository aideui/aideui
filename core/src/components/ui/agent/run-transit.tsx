"use client";

import { type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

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
  const status = state === "failed" ? text("运行失败", "Failed") : state === "completed" ? text("已完成", "Completed") :
    seconds === undefined ? text("运行中", "In transit") : text("剩余 ", "ETA ") + Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  function endpoint(location: RunTransitProps["from"]) {
    return <div className="min-w-0 break-words"><strong>{location.name}</strong>
      <div className="text-xs text-fg-grey-700">{location.region}</div></div>;
  }
  return <AgentCard title={title} className={cn("w-full", className)}
    action={href && <a className="text-sm text-fg-blue" href={href}>{text("打开", "Open")} ↗</a>}>
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm">
      {endpoint(from)}
      <span className={cn("text-xs tabular-nums", state === "failed" ? "text-fg-red" : "text-fg-grey-700")}>{status}</span>
      <div className="text-right">{endpoint(to)}</div>
    </div>
    <div role="progressbar" aria-label={from.name + " → " + to.name} aria-valuenow={percent} aria-valuetext={status + " · " + Math.round(percent) + "%"}
      className="relative mt-4 h-6 overflow-hidden rounded-full bg-fg-grey-100">
      <div style={{ width: percent + "%" }}
        className={cn("h-full overflow-hidden rounded-full", state === "failed" ? "bg-fg-red" : "bg-fg-cyan-500", !reduced && "transition-[width] duration-500")}>
        {state === "running" && !reduced && <div className="forge-shimmer h-full opacity-50" />}
      </div>
      <svg aria-hidden viewBox="0 0 12 12" className={cn("absolute top-1 size-4 text-fg-black", !reduced && "transition-[left] duration-500")}
        style={{ left: "clamp(4px, calc(" + percent + "% - 20px), calc(100% - 20px))" }}>
        <path fill="currentColor" d="M0 5h6V1h2v2h2v2h2v2h-2v2H8v2H6V7H0z" />
      </svg>
    </div>
  </AgentCard>;
}

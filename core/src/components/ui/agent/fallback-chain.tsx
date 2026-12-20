"use client";

import { type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatCost, formatDuration, pick, type AgentLocale } from "./agent-utils";

export type FallbackAttempt = {
  id: string;
  model: string;
  provider?: string;
  status: "pending" | "running" | "failed" | "success";
  duration?: number;
  cost?: number;
  reason?: string;
};
export type FallbackChainProps = {
  title: ReactNode;
  attempts: FallbackAttempt[];
  response?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

export function FallbackChain({ title, attempts, response, locale = "zh", className }: FallbackChainProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const first = attempts.findIndex(a => a.status !== "failed");
  const current = attempts[first];
  const success = current?.status === "success";
  const exhausted = first < 0 && attempts.length > 0;
  const count = first < 0 ? attempts.length : current.status === "pending" ? first : first + 1;
  const tried = attempts.slice(0, count);
  const elapsed = tried.reduce((sum, a) => sum + (a.duration ?? 0), 0);
  const cost = tried.reduce((sum, a) => sum + (a.cost ?? 0), 0);
  const result = success ? text("已响应", "Answered") : exhausted ? text("全部失败", "Exhausted") : text("等待中", "Waiting");
  return <AgentCard title={title} className={cn("@container w-full", className)}>
    <div className="mb-3 flex flex-wrap justify-end gap-2 text-xs tabular-nums text-fg-grey-700">
      <span>{text("尝试", "Attempts")} {count}/{attempts.length}</span><span>{formatDuration(elapsed, locale)}</span><span>{formatCost(cost)}</span>
    </div>
    <div className="grid items-center gap-y-2 text-xs @[28rem]:grid-cols-[18%_64%_18%]">
      <div className="rounded-lg border border-fg-grey-200 px-2 py-3 text-center">{text("请求", "Request")}</div>
      <div className="relative @[28rem]:px-[12%]">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 hidden size-full @[28rem]:block">
          {attempts.map((a, i) => {
            const y = (i + .5) * 100 / attempts.length;
            const failed = i < count && a.status === "failed";
            const answered = i === first && success;
            return <g key={a.id} fill="none" stroke="currentColor">
              <path d={`M0 50 C6 50 6 ${y} 12 ${y}`} vectorEffect="non-scaling-stroke" strokeWidth="1.5"
                strokeDasharray={failed ? "4 3" : undefined}
                className={failed ? "text-fg-red" : i < count ? "text-fg-blue" : "text-fg-grey-200"} />
              {!failed && <path d={`M88 ${y} C94 ${y} 94 50 100 50`} vectorEffect="non-scaling-stroke" strokeWidth="1.5"
                strokeDasharray={answered ? undefined : "3 3"} className={answered ? "text-fg-green-600" : "text-fg-grey-200"} />}
            </g>;
          })}
        </svg>
        <ol className="space-y-2">
        {attempts.map((a, i) => {
          const state = i < count ? a.status : "pending";
          const status = state === "failed" ? a.reason || text("失败", "Failed") : state === "success" ? result :
            state === "running" ? text("尝试中", "Trying") : success ? text("已跳过", "Skipped") :
              i === count ? text("下一项", "Up next") : text("等待中", "Waiting");
          return <li key={a.id} className={cn("relative grid h-16 grid-cols-[1fr_auto] items-center gap-2 rounded-xl border border-fg-grey-200 bg-background px-3",
            state === "running" && "border-fg-blue", state === "success" && "border-fg-green-400", state === "failed" && "border-fg-red-200")}>
            <div className="min-w-0">
              <div className="truncate" title={a.model}><strong>{a.model}</strong> <span className="text-fg-grey-600">{a.provider}</span></div>
              <p title={status} className={cn("mt-1 truncate text-fg-grey-600", state === "failed" && "text-fg-red", state === "running" && "text-fg-blue", state === "success" && "text-fg-green-700")}>{status}</p>
            </div>
            {i < count && <div className="text-right tabular-nums">{formatDuration(a.duration ?? 0, locale)}<div className="mt-1 text-fg-grey-600">{formatCost(a.cost ?? 0)}</div></div>}
            {state === "running" && <span className="absolute inset-x-2 bottom-0 h-0.5 bg-fg-blue motion-safe:animate-pulse" />}
          </li>;
        })}
        </ol>
      </div>
      <div role="status" className={cn("rounded-lg border border-fg-grey-200 px-2 py-3 text-center", exhausted && "text-fg-red", success && "text-fg-green-700")}>
        {text("响应", "Response")}<div>{result}</div>
      </div>
    </div>
    {success && response && <div className="mt-3 rounded-lg bg-fg-grey-50 p-3 text-sm">{response}</div>}
  </AgentCard>;
}

"use client";

import { type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ModelLayer = { id: string; name: string; size: number; received: number };
export type ModelPullProps = {
  title: ReactNode;
  layers: ModelLayer[];
  stage: "idle" | "pull" | "verify" | "load" | "ready" | "failed";
  bytesPerSecond?: number;
  error?: string;
  onRun?: () => void;
  onRetry?: () => void;
  locale?: AgentLocale;
  className?: string;
};

function bytes(n: number) {
  const i = n >= 1e9 ? 3 : n >= 1e6 ? 2 : n >= 1e3 ? 1 : 0;
  return Number((n / 1000 ** i).toFixed(2)) + " " + ["B", "KB", "MB", "GB"][i];
}

export function ModelPull({ title, layers, stage, bytesPerSecond = 0, error, onRun, onRetry, locale = "zh", className }: ModelPullProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const steps = { pull: text("下载", "Pull"), verify: text("校验", "Verify"), load: text("加载", "Load"), ready: text("就绪", "Ready") };
  const received = (l: ModelLayer) => Math.max(0, Math.min(l.size, l.received));
  const total = layers.reduce((sum, l) => sum + Math.max(0, l.size), 0);
  const done = layers.reduce((sum, l) => sum + received(l), 0);
  const percent = total ? Math.floor(done / total * 100) : 0;
  const active = stage === "pull";
  const action = stage === "failed" ? onRetry : stage === "ready" ? onRun : undefined;
  return <AgentCard title={title} subtitle={bytes(total)} className={cn("w-full @container", className)}>
    <div role="status" className={cn("mb-4 text-right text-xs", stage === "failed" && "text-fg-red")}>
      {stage === "failed" ? error || text("下载失败", "Failed") : stage === "idle" ? text("等待开始", "Idle") : steps[stage]} {active && percent + "%"}
    </div>
    <ul className="space-y-3 text-xs">{layers.map(layer => {
      const n = received(layer);
      const complete = n === layer.size;
      return <li key={layer.id} className="grid grid-cols-[1fr_auto] items-center gap-2 @[26rem]:grid-cols-[1fr_1fr_1.3fr]">
        <span className="truncate">{layer.name}</span>
        <div className="order-last col-span-2 h-1.5 rounded-full bg-fg-grey-100 @[26rem]:order-none @[26rem]:col-span-1"
          role="progressbar" aria-label={layer.name} aria-valuemin={0} aria-valuemax={layer.size} aria-valuenow={n}>
          <div className={cn("h-full rounded-full motion-safe:transition-[width]", complete ? "bg-fg-green-400" : "bg-fg-blue-400")}
            style={{ width: (layer.size ? n / layer.size * 100 : 100) + "%" }} />
        </div>
        <span className="text-right tabular-nums">{!complete && bytes(n) + " / "}{bytes(layer.size)}{complete && " ✓"}</span>
      </li>;
    })}</ul>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <ol className="flex flex-wrap gap-2">{Object.entries(steps).map(([key, label]) =>
        <li key={key} aria-current={stage === key ? "step" : undefined} className="text-fg-grey-600 aria-[current=step]:font-semibold aria-[current=step]:text-fg-blue">{label}</li>)}</ol>
      {active && <span>{bytes(Math.max(0, bytesPerSecond))}/s · {bytesPerSecond > 0 ? Math.ceil((total-done)/bytesPerSecond) + text(" 秒剩余", "s left") : "—"}</span>}
      {action && <button type="button" className="cursor-pointer rounded-lg bg-fg-blue px-3 py-1.5 text-white" onClick={action}>{stage === "failed" ? text("重试", "Retry") : text("运行", "Run")}</button>}
    </div>
  </AgentCard>;
}

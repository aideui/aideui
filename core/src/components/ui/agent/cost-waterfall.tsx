"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatCost, formatTokens, formatDuration, pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { motion as animated } from "motion/react";


export type CostStep = {
  id: string;
  name: string;
  kind: "model" | "tool" | "agent";
  cost: number;
  input: number;
  output: number;
  duration: number;
  running?: boolean;
  children?: CostStep[];
};
export type CostWaterfallProps = {
  title: ReactNode;
  steps: CostStep[];
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};

export function CostWaterfall({ title, steps, locale = "zh", className, motion }: CostWaterfallProps) {
  const [tokens, setTokens] = useState(false);
  const [folded, setFolded] = useState<string[]>([]);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const metric = (s: CostStep) => tokens ? s.input + s.output : s.cost;
  const rank = (items: CostStep[]) => [...items].sort((a,b) => metric(b) - metric(a));
  const sorted = rank(steps);
  const total = steps.reduce((a, s) => ({ cost: a.cost + s.cost, input: a.input + s.input, output: a.output + s.output }), { cost: 0, input: 0, output: 0 });
  const sum = tokens ? total.input + total.output : total.cost;
  const kinds = { model: text("模型", "LLM"), tool: text("工具", "Tool"), agent: text("子智能体", "Agent") };
  const format = (n: number) => tokens ? formatTokens(n) : formatCost(n);
  const rows: { step: CostStep; depth: number; start: number; width: number }[] = [];
  // Parent totals include children. Subdivide the parent band without charging twice.
  function visit(items: CostStep[], depth: number, left: number, available: number, basis: number) {
    const divisor = Math.max(basis, items.reduce((acc, s) => acc + metric(s), 0));
    let start = left;
    for (const step of items) {
      const width = divisor ? available * metric(step) / divisor : 0;
      rows.push({ step, depth, start, width });
      if (step.children?.length && (step.running || !folded.includes(step.id))) visit(rank(step.children), depth + 1, start, width, metric(step));
      start += width;
    }
  }
  visit(sorted, 0, 0, 100, sum);
  const columns = "grid grid-cols-[1.3fr_1.6fr_0.6fr_0.6fr_0.7fr_0.8fr] items-center gap-2 text-right";
  return <AgentCard title={title} className={cn("w-full", className)}>
    <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
      {steps.some(s => s.running) && <span className="mr-auto text-fg-blue">{text("运行中", "Live")}</span>}
      {[text("费用", "Cost"), "Tokens"].map((label, i) => <button type="button" key={label} aria-pressed={Number(tokens) === i}
        className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-100" onClick={() => setTokens(i === 1)}>{label}</button>)}
    </div>
    <dl className="my-4 flex flex-wrap justify-between gap-3 text-sm tabular-nums">
      <div><dt className="text-xs text-fg-grey-600">{text("总费用", "Total cost")}</dt><dd>{formatCost(total.cost)}</dd></div>
      <div><dt className="text-xs text-fg-grey-600">{text("总用量", "Total tokens")}</dt><dd>{formatTokens(total.input + total.output)}</dd></div>
      <div className="min-w-0"><dt className="text-xs text-fg-grey-600">{tokens ? text("用量最高", "Most tokens") : text("费用最高", "Most expensive")}</dt>
        <dd className="truncate">{sorted.length ? sorted[0].name + " · " + format(metric(sorted[0])) : "—"}</dd></div>
    </dl>
    <div className="max-h-72 overflow-auto text-xs tabular-nums">
      <div className="min-w-[34rem]">
        <div className={cn(columns, "sticky top-0 z-10 bg-background py-2 text-fg-grey-600")}>
          <span className="text-left">{text("调用", "Step")}</span><span className="flex justify-between"><span>0</span>{format(sum)}</span>
          <span>{text("输入", "In")}</span><span>{text("输出", "Out")}</span><span>{text("费用", "Cost")}</span><span>{text("耗时", "Time")}</span>
        </div>
        {rows.map(({ step, depth, start, width }) => {
          const collapsed = folded.includes(step.id);
          const label = <span className="truncate" title={step.name}>{step.name}</span>;
          return <div key={step.id} className={cn(columns, "border-t border-fg-grey-100 py-2")}>
            <div className="min-w-0 text-left" style={{ paddingLeft: Math.min(24, depth * 12) }}>
              {step.children?.length && !step.running ? <button type="button" aria-expanded={!collapsed}
                className="flex w-full cursor-pointer gap-1" onClick={() => setFolded(prev => collapsed ? prev.filter(id => id !== step.id) : [...prev, step.id])}>
                <span aria-hidden>{collapsed ? "▸" : "▾"}</span>{label}</button> : <div className="truncate">{label}</div>}
              <span className="text-fg-grey-600">{kinds[step.kind]}</span>
            </div>
            <div className="relative h-3 rounded bg-fg-grey-50" title={format(metric(step))}>
              <animated.span className={cn("absolute inset-y-0 rounded", step.kind === "model" ? "bg-fg-blue-400" : step.kind === "agent" ? "bg-fg-cyan-400" : "bg-fg-green-400")}
                initial={reduced ? false : { width: "0%" }} animate={{ left: start + "%", width: width + "%" }} transition={{ duration: reduced ? 0 : .35 }} />
            </div>
            <span>{formatTokens(step.input)}</span><span>{formatTokens(step.output)}</span><span>{formatCost(step.cost)}</span><span>{formatDuration(step.duration, locale)}</span>
          </div>;
        })}
      </div>
    </div>
  </AgentCard>;
}

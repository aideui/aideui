"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { motion as animated } from "motion/react";

export type LatencySample = { id: string; hour: string; p50: number; p95: number };
export type LatencyRangeProps = {
  title: ReactNode;
  samples: LatencySample[];
  target: number;
  windowSize?: number;
  onOpen?: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function LatencyRange({ title, samples, target, windowSize = 16, onOpen, locale = "zh", motion, className }: LatencyRangeProps) {
  const [selected, setSelected] = useState<string>();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const visible = samples.slice(-Math.max(1, Math.floor(windowSize)));
  const latest = visible.at(-1);
  const active = visible.find(s => s.id === selected);
  const sample = active ?? latest;
  const max = Math.max(1, target, ...visible.map(s => s.p95)) * 1.12;
  const percent = (n: number) => n / max * 100 + "%";
  const seconds = (n: number) => (n / 1000).toLocaleString(locale, { maximumFractionDigits: 3 }) + "s";
  const label = (s: LatencySample) => s.hour + " · P50 " + seconds(s.p50) + " · P95 " + seconds(s.p95);
  return <AgentCard title={title} className={cn("@container w-full", className)}
    action={onOpen && <button type="button" className="cursor-pointer text-xs text-fg-blue" onClick={onOpen}>{text("打开", "Open")} ↗</button>}>
    {!sample ? <p>{text("暂无样本", "No samples")}</p> : <div className="grid items-center gap-3 text-xs @[27rem]:grid-cols-[1fr_2fr]">
      <div className="space-y-1 tabular-nums">
        <p className="text-fg-grey-600">{active ? active.hour : text("最新", "Now")} · {text("目标", "Target")} {seconds(target)}</p>
        <strong className="text-base">{seconds(sample.p50)} – {seconds(sample.p95)}</strong>
        <p className={sample.p95 > target ? "text-fg-red" : "text-fg-grey-600"}>{sample.p95 > target ? text("超过目标", "Above target") : text("目标内", "Within target")}</p>
      </div>
      <div className="relative min-w-0 pt-6">
        <div className="relative flex h-28">
          <span className="pointer-events-none absolute inset-x-0 border-t border-dashed border-fg-red-300" style={{ bottom: percent(target) }} />
          {visible.map((s,i) => {
            const current = s === latest;
            const high = s.p95 > target;
            const range = s.p95 - s.p50;
            return <animated.button type="button" key={s.id} aria-label={label(s)} aria-current={current ? "time" : undefined}
              layout={reduced ? false : "position"} transition={{ duration: reduced ? 0 : .4 }}
              className="relative flex min-w-0 flex-1 cursor-pointer justify-center rounded-md hover:bg-fg-grey-50"
              onMouseEnter={() => setSelected(s.id)} onMouseLeave={() => setSelected(undefined)} onFocus={() => setSelected(s.id)}
              onBlur={() => setSelected(undefined)} onClick={() => setSelected(s.id)} onKeyDown={e => {
                if (e.key === "Escape") setSelected(undefined);
                const index = e.key === "ArrowLeft" ? i - 1 : e.key === "ArrowRight" ? i + 1 : e.key === "End" ? visible.length - 1 : e.key === "Home" ? 0 : -1;
                const node = e.currentTarget.parentElement?.querySelectorAll("button")[index];
                if (node) { e.preventDefault(); node.focus(); }
              }}>
              <span className={cn("absolute min-h-1 w-1 max-w-full overflow-hidden rounded-full bg-fg-cyan-300", current && "w-2 bg-fg-blue-500", active === s && "ring-1 ring-fg-blue")}
                style={{ bottom: percent(s.p50), height: percent(range) }}>
                {high && <span className="absolute inset-x-0 top-0 bg-fg-red-400" style={{ height: (range > 0 ? Math.min(1, (s.p95 - target) / range) * 100 : 100) + "%" }} />}
              </span>
              {current && high && <span className="absolute size-1.5 rounded-full bg-fg-blue" style={{ bottom: percent(s.p95) }} />}
            </animated.button>;
          })}
        </div>
        <div className="mt-1 flex justify-between text-fg-grey-600">
          {visible.filter((_,i) => i === 0 || i === visible.length - 1 || i === Math.floor(visible.length/2)).map(s => <span key={s.id}>{s.hour}</span>)}
        </div>
        {active && <span role="tooltip" className="pointer-events-none absolute inset-x-0 top-0 text-center tabular-nums">{label(active)}</span>}
      </div>
    </div>}
  </AgentCard>;
}

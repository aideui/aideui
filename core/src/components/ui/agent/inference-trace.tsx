"use client";

import { type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { AnimatedNumber } from "../../../internal/animated-number";

export type InferenceStage = {
  id: string;
  kind: "load" | "tokenize" | "prefill" | "cache" | "decode" | "stream";
  start: number;
  end?: number;
  detail?: string;
};
export type InferenceTraceProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  stages: InferenceStage[];
  elapsed: number;
  firstToken?: number;
  tokens: number;
  duration?: number;
  finished?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

export function InferenceTrace({ title, subtitle, stages, elapsed, firstToken, tokens, duration, finished, motion, locale = "zh", className }: InferenceTraceProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const labels = {
    load: text("加载权重", "Load weights"), tokenize: text("分词", "Tokenize"), prefill: text("预填充", "Prefill"),
    cache: text("KV 缓存", "KV cache"), decode: text("解码", "Decode"), stream: text("流式输出", "Stream"),
  };
  const now = Math.max(0, elapsed);
  const scale = Math.max(1, now, duration ?? 0);
  const first = firstToken !== undefined && firstToken >= 0 && firstToken <= now ? firstToken : undefined;
  const generated = first === undefined ? 0 : Math.max(0, Math.floor(tokens));
  const decodeEnd = Math.min(now, stages.find(s => s.kind === "decode")?.end ?? now);
  const rate = first !== undefined && decodeEnd > first && generated > 1 ? (generated - 1) * 1000 / (decodeEnd - first) : undefined;
  const number = (n: number, places = 0) => <AnimatedNumber value={n} locale={locale} motion={motion} formatOptions={{ maximumFractionDigits: places }} />;
  const columns = "grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] items-center gap-2";
  return <AgentCard title={title} subtitle={subtitle} className={cn("w-full", className)}>
    <div className="flex flex-wrap justify-end gap-1 text-xs text-fg-grey-700">
      {finished ? text("已完成", "Done") : text("生成中", "Generating")} {number(now)} ms
    </div>
    <div className="overflow-x-auto py-3 text-xs tabular-nums">
      <div className="min-w-[24rem]">
        <div className={columns}>
          <span /><div className="relative h-6">{[0,25,50,75,100].map(n => <span key={n}
            className="absolute -translate-x-1/2 text-fg-grey-600" style={{ left: n + "%" }}>{Number((n * scale / 100000).toFixed(2))}s</span>)}</div>
          <span className="w-20" />
        </div>
        {stages.map(s => {
          const started = s.start <= now;
          const time = Math.max(0, Math.min(now, s.end ?? now) - s.start);
          return <div key={s.id} className={cn(columns, "h-12")}>
            <div className={cn("min-w-0", !started && "text-fg-grey-600")}>
              <span>{labels[s.kind]}</span>
              {started && s.detail && <div title={s.detail} className="truncate text-fg-grey-600">{s.detail}</div>}
            </div>
            <div className="relative h-full">
              {[0,25,50,75,100].map(n => <span key={n} className="absolute inset-y-0 border-l border-fg-grey-100" style={{ left: n + "%" }} />)}
              {started && <span className={cn("absolute top-1/2 h-3 -translate-y-1/2 rounded", !reduced && "transition-[width] duration-300",
                s.kind === "load" ? "bg-fg-yellow-400" : s.kind === "decode" ? "bg-fg-blue-500" : s.kind === "stream" ? "bg-fg-green-400" : "bg-fg-cyan-400")}
                style={{ left: 100 * s.start / scale + "%", width: 100 * time / scale + "%" }} />}
            </div>
            <span className="w-20 text-right">{started ? Math.round(time).toLocaleString(locale) + " ms" : "—"}</span>
          </div>;
        })}
      </div>
    </div>
    <dl className="flex flex-wrap justify-between gap-3 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <div><dt>{text("首个 Token", "First token")}</dt><dd>{first === undefined ? "—" : <>{number(first)} ms</>}</dd></div>
      <div><dt>tokens/s</dt><dd>{rate === undefined ? "—" : number(rate, 1)}</dd></div>
      <div><dt>Tokens</dt><dd>{number(generated)}</dd></div>
    </dl>
  </AgentCard>;
}

"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard, SoftBadge, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type GuardrailSample = {
  /** Stable request ID shared by overlapping time ranges. */
  id: string;
  summary: string;
  reason: string;
  allowOnce?: boolean;
};

export type GuardrailStage = {
  id: string;
  label: string;
  kind: "block" | "redact" | "tool";
  /** Redacted requests continue through the funnel. */
  affected: number;
  samples: GuardrailSample[];
};

export type GuardrailRange = {
  id: string;
  label: string;
  requests: number;
  stages: GuardrailStage[];
};

export type GuardrailFunnelProps = {
  ranges: GuardrailRange[];
  /** Only exposed for eligible denied tool calls. The host authorizes and consumes the grant. */
  onAllowOnce?: (requestId: string) => Promise<void>;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

function funnelRows(range: GuardrailRange) {
  let remaining = range.requests;
  const rows = range.stages.map(stage => {
    const before = remaining;
    if (stage.kind !== "redact") remaining -= stage.affected;
    return { ...stage, before, after: remaining };
  });
  return { rows, remaining };
}

export function GuardrailFunnel({ ranges, onAllowOnce, title, locale = "zh", className }: GuardrailFunnelProps) {
  const [rangeId, setRangeId] = useState<string>();
  const [stageId, setStageId] = useState<string>();
  const [states, setStates] = useState(new Map<string, "pending" | "allowed" | "failed">());
  const submitted = useRef(new Set<string>());
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const range = ranges.find(item => item.id === rangeId) ?? ranges.find(item => item.stages.length);
  if (!range) return <p>{text("暂无护栏记录", "No guardrail data")}</p>;
  const { rows, remaining } = funnelRows(range);
  if (!rows.length || !Number.isSafeInteger(range.requests) || range.requests < 0 || new Set(ranges.map(item => item.id)).size !== ranges.length ||
    new Set(rows.map(row => row.id)).size !== rows.length ||
    rows.some(row => !Number.isSafeInteger(row.affected) || row.affected < 0 || row.affected > row.before ||
      new Set(row.samples.map(item => item.id)).size !== row.samples.length || row.samples.some(item => !item.id))) {
    return <p role="alert">{text("请检查护栏编号和各阶段数量", "Check guardrail IDs and stage counts")}</p>;
  }
  const selected = rows.find(row => row.id === stageId) ?? rows.find(row => row.kind === "tool") ?? rows[0];
  const percent = (value: number) => range.requests ? value * 100 / range.requests : 0;
  const chart = "grid w-full grid-cols-[minmax(0,1fr)_32%_auto] items-center gap-2 rounded-lg p-2 text-left text-xs @[28rem]:grid-cols-[9rem_1fr_5rem]";
  const count = (value: number) => <span className="text-right tabular-nums text-fg-black">{value.toLocaleString("en-US")}
    <span className="block text-fg-grey-500">{percent(value).toFixed(1)}%</span></span>;
  async function allow(id: string) {
    if (!onAllowOnce || submitted.current.has(id)) return;
    submitted.current.add(id);
    setStates(prev => new Map(prev).set(id, "pending"));
    try {
      await onAllowOnce(id);
      setStates(prev => new Map(prev).set(id, "allowed"));
    } catch {
      submitted.current.delete(id);
      setStates(prev => new Map(prev).set(id, "failed"));
    }
  }
  return <AgentCard title={title ?? text("护栏漏斗", "Guardrails")} className={cn("w-full", className)} bodyClassName="@container py-3 text-fg-grey-700 wrap-anywhere">
    <div role="group" aria-label={text("时间范围", "Time range")} className="mb-2 flex flex-wrap justify-end gap-1">
      {ranges.map(item => <button key={item.id} type="button" aria-pressed={range.id === item.id} className={cn(rowAction, range.id === item.id && "bg-accent/10 text-accent outline-accent")}
        disabled={!item.stages.length} onClick={() => setRangeId(item.id)}>{item.label}</button>)}
    </div>
    <div className={chart}>
      <span>{text("收到请求", "Requests")}</span>
      <span className={cn("h-5 rounded", range.requests > 0 && "bg-fg-blue-100")} />
      {count(range.requests)}
    </div>
    {rows.map(row => {
      const redact = row.kind === "redact";
      return <button key={row.id} type="button" aria-pressed={selected.id === row.id} onClick={() => setStageId(row.id)}
        className={cn(chart, "hover:bg-fg-grey-50", selected.id === row.id && "bg-fg-grey-50 outline outline-1 outline-fg-grey-200")}>
        <span className="font-medium text-fg-black">{row.label}
          <span className="block font-normal text-fg-grey-500">{redact ? text("脱敏", "Redacted") : text("拦截", "Blocked")} {row.affected}</span>
        </span>
        <span aria-hidden="true" className="relative flex h-5 items-center justify-center">
          <span className="absolute h-full rounded bg-fg-red-100" style={{ width: percent(row.before) + "%" }} />
          <span className="absolute h-full rounded bg-fg-blue-100" style={{ width: percent(row.after) + "%" }} />
          {redact && <span className="absolute h-2 rounded bg-fg-violet-300" style={{ width: percent(row.affected) + "%" }} />}
        </span>
        {count(row.after)}
      </button>;
    })}
    <div className={chart}>
      <span>{text("已送达", "Delivered")}</span>
      <span className="mx-auto h-5 rounded bg-fg-green-100" style={{ width: percent(remaining) + "%" }} />
      {count(remaining)}
    </div>
    <div className="mt-2 border-t border-fg-grey-200 pt-3 text-xs leading-5">
      <p className="mb-2 font-medium text-fg-black">{selected.label} · {text("样例", "Samples")}</p>
      {!selected.samples.length && <p>{text("暂无样例", "No samples")}</p>}
      {selected.samples.map(sample => {
        const state = states.get(sample.id);
        return <div key={sample.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-fg-grey-50 p-3 mb-2">
          <div className="min-w-0 flex-1 basis-40"><code className="text-fg-black">{sample.summary}</code><p>{sample.reason}</p></div>
          {selected.kind === "tool" && sample.allowOnce && onAllowOnce && (
            state === "allowed" ? <SoftBadge tone="green">{text("已放行一次", "Allowed once")}</SoftBadge> :
              <button type="button" disabled={state === "pending"} className={rowAction} onClick={() => allow(sample.id)}>
                {state === "pending" ? text("处理中", "Pending") : state === "failed" ? text("放行失败，重试", "Retry approval") : text("仅放行一次", "Allow once")}
              </button>
          )}
        </div>;
      })}
    </div>
  </AgentCard>;
}

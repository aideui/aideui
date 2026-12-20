"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type FlameSpan = {
  id: string;
  label: string;
  ms: number;
  tokens: number;
  cost: number;
  failed?: boolean;
  children?: FlameSpan[];
};
export type AgentFlameGraphProps = {
  title: ReactNode;
  root: FlameSpan;
  onRetry?: (span: FlameSpan) => void;
  locale?: AgentLocale;
  className?: string;
};

function trail(node: FlameSpan, id: string): FlameSpan[] {
  if (node.id === id) return [node];
  for (const child of node.children ?? []) {
    const path = trail(child, id);
    if (path.length) return [node, ...path];
  }
  return [];
}

export function AgentFlameGraph({ title, root, onRetry, locale = "zh", className }: AgentFlameGraphProps) {
  const [metric, setMetric] = useState<"ms" | "tokens" | "cost">("ms");
  const [zoom, setZoom] = useState(root.id);
  const [query, setQuery] = useState("");
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const path = trail(root, zoom);
  const current = path.at(-1) ?? root;
  const value = (s: FlameSpan) => Math.max(0, s[metric]) || 0;
  const format = (n: number) => metric === "cost" ? "$" + n.toFixed(3) : n.toLocaleString(locale) + (metric === "ms" ? " ms" : "");
  const term = query.trim().toLowerCase();
  const rows: { span: FlameSpan; x: number; width: number; match: boolean }[][] = [];
  // Inclusive measures overlap vertically. Count a matched subtree just once.
  function layout(span: FlameSpan, depth: number, x: number, width: number): number {
    const match = !!term && span.label.toLowerCase().includes(term);
    (rows[depth] ??= []).push({ span, x, width, match });
    const children = span.children ?? [];
    const sum = children.reduce((a, b) => a + value(b), 0);
    const total = Math.max(sum, value(span));
    let covered = 0;
    let offset = x;
    for (const child of children) {
      const size = total ? width * value(child) / total : width / children.length;
      covered += layout(child, depth + 1, offset, size);
      offset += size;
    }
    return match ? width : covered;
  }
  const matched = layout(current, 0, 0, 100);
  return <AgentCard title={title} className={cn("w-full", className)}
    subtitle={current.ms + " ms · " + current.tokens.toLocaleString(locale) + " tokens · $" + current.cost.toFixed(3)}>
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <div className="flex rounded-lg bg-fg-grey-50 p-1">{(["ms", "tokens", "cost"] as const).map(key =>
        <button type="button" key={key} aria-pressed={metric === key} onClick={() => setMetric(key)}
          className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-200">{key === "ms" ? text("耗时", "Time") : key === "tokens" ? "Tokens" : text("费用", "Cost")}</button>)}</div>
      <input type="search" value={query} aria-label={text("搜索调用", "Search calls")} placeholder={text("搜索调用", "Search calls")}
        className="min-w-0 flex-1 basis-28 rounded-lg border border-fg-grey-200 bg-transparent px-2 py-1.5" onChange={e => setQuery(e.target.value)} />
      {term && <output>{text("匹配", "Matched")} {Number(matched.toFixed(1))}%</output>}
    </div>
    <div className="my-3 flex flex-wrap items-center gap-2 text-xs">{(path.length ? path : [root]).map((s, i) =>
      <button key={s.id} type="button" onClick={() => setZoom(s.id)} className="max-w-full cursor-pointer truncate text-fg-blue">{i > 0 && "› "}{s.label}</button>)}
      {current.failed && <span className="text-fg-red">{text("失败", "Failed")}</span>}
      {current.failed && onRetry && <button type="button" className="cursor-pointer rounded-md bg-fg-red-50 px-2 py-1 text-fg-red" onClick={() => onRetry(current)}>{text("重试", "Retry")}</button>}
    </div>
    <div className="flex justify-between text-xs tabular-nums text-fg-grey-600"><span>0</span><span>{format(value(current) / 2)}</span><span>{format(value(current))}</span></div>
    {rows.map((row, i) => <div key={i} className="relative mt-1 h-7">{row.map(({ span, x, width, match }) => {
      const label = span.label + " · " + format(value(span)) + (span.failed ? text(" 失败", " Failed") : "");
      return <button type="button" key={span.id} title={label} aria-label={label} style={{ left: x + "%", width: width + "%" }}
        className={cn("absolute h-full cursor-pointer truncate rounded-md text-left text-xs transition-colors hover:brightness-95 focus-visible:z-10",
          ["bg-fg-blue-100", "bg-fg-cyan-100", "bg-fg-grey-100"][i % 3], span.failed && "bg-fg-red-100 text-fg-red-700",
          term && !match && "opacity-50", match && "ring-2 ring-inset ring-fg-blue")}
        onClick={() => setZoom(span.id)}><span className="px-2">{span.label}</span></button>;
    })}</div>)}
  </AgentCard>;
}

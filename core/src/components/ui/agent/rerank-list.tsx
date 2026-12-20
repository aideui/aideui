"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

import { motion as animated } from "motion/react";

export type RerankChunk = {
  id: string;
  title: string;
  excerpt: string;
  similarity: number;
  relevance: number;
};
export type RerankListProps = {
  query: ReactNode;
  chunks: RerankChunk[];
  /** Top results included in the prompt. */
  keep: number;
  /** Number of chunks evaluated in retrieval order. Defaults to all. */
  evaluated?: number;
  paused?: boolean;
  onPauseChange?: (paused: boolean) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function RerankList({ query, chunks, keep, evaluated = chunks.length, paused, onPauseChange, locale = "zh", motion = "auto", className }: RerankListProps) {
  const [active, setActive] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const unit = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
  const count = (n: number) => Number.isFinite(n) ? Math.min(chunks.length, Math.max(0, Math.floor(n))) : 0;
  const read = count(evaluated);
  const limit = count(keep);
  const done = read === chunks.length;
  const rows = chunks.map((chunk, i) => ({ ...chunk, scored: i < read, similarity: unit(chunk.similarity), relevance: unit(chunk.relevance) }))
    .sort((a, b) => (b.scored ? b.relevance : b.similarity) - (a.scored ? a.relevance : a.similarity));
  const current = rows.find(row => row.id === active);
  const inspect = done || paused;
  return <AgentCard title={query} subtitle={text("检索重排", "Rerank")} className={cn("w-full", className)}
    action={<><SoftBadge>{read}/{rows.length}</SoftBadge>
      {!done && onPauseChange && <button type="button" className="cursor-pointer text-xs text-fg-blue" onClick={() => { setActive(undefined); onPauseChange(!paused); }}>
        {paused ? text("继续", "Resume") : text("暂停", "Pause")}
      </button>}</>}>
    <div className="mb-2 flex justify-between gap-2 text-xs text-fg-grey-700">
      <span>{text("片段", "Chunk")}</span><span>{text("相似度 / 相关度", "Similarity / relevance")}</span>
    </div>
    <ol className="grid grid-cols-1">
      {rows.map((row, i) => <animated.li layout={!reduced && "position"} key={row.id}>
        {i === limit && <div className="border-t border-dashed border-fg-blue py-1 text-xs text-fg-blue">
          {done ? text("纳入提示词 ", "Included ") : text("暂取前 ", "Preview top ")}{limit}
        </div>}
        <button type="button" disabled={!inspect} aria-expanded={inspect && current === row}
          onClick={() => setActive(current === row ? undefined : row.id)}
          onKeyDown={e => {
            if (e.key === "Escape") { setActive(undefined); return; }
            if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
            e.preventDefault();
            const next = e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 :
              Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)));
            setActive(rows[next].id);
            e.currentTarget.closest("ol")?.querySelectorAll("button")[next]?.focus();
          }}
          className={cn("grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg py-2 text-left text-xs enabled:cursor-pointer enabled:hover:bg-fg-grey-100",
            current === row && inspect && "bg-accent-soft", i >= limit && "text-fg-grey-700")}>
          <span className="w-4 text-center tabular-nums">{i + 1}</span>
          <span className="grid min-w-0 grid-cols-1 gap-1"><strong className="truncate">{row.title}</strong>
            <span className={cn("text-fg-grey-700", current === row && inspect ? "break-words" : "truncate")}>{row.excerpt}</span>
          </span>
          <span className="grid gap-1 tabular-nums">{row.similarity.toFixed(2)} / {row.scored ? row.relevance.toFixed(2) : "—"}
            <span className="h-1 rounded-full bg-fg-grey-100"><i className={cn("block h-full rounded-full", row.scored ? "bg-fg-blue-400" : "bg-fg-grey-300")}
              style={{ width: (row.scored ? row.relevance : row.similarity) * 100 + "%" }} /></span>
          </span>
        </button>
      </animated.li>)}
    </ol>
    {limit === rows.length && <span className="text-xs text-fg-grey-700">{text("全部纳入 ", "Include all ")}{limit}</span>}
  </AgentCard>;
}

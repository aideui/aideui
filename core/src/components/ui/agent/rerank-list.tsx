"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ArrowDownLinear, ArrowRightLinear, ArrowUpLinear, DocumentTextLinear, MagniferLinear, PauseLinear, ChatRoundLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

import { motion as animated } from "motion/react";

export type RerankChunk = {
  id: string;
  title: string;
  excerpt: string;
  source?: "document" | "thread";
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

const ease = [.32, .72, .24, 1] as const;

export function RerankList({ query, chunks, keep, evaluated = chunks.length, paused, onPauseChange, locale = "zh", motion = "auto", className }: RerankListProps) {
  const [active, setActive] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const unit = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
  const count = (n: number) => Number.isFinite(n) ? Math.min(chunks.length, Math.max(0, Math.floor(n))) : 0;
  const read = count(evaluated);
  const limit = count(keep);
  const complete = read === chunks.length;
  // Let the last meter finish before moving the rows. Static results render immediately.
  const [settled, setSettled] = useState(complete);
  if (!complete && settled) setSettled(false);
  useEffect(() => {
    if (!complete || settled || paused || reduced) return;
    const timer = setTimeout(() => setSettled(true), 720);
    return () => clearTimeout(timer);
  }, [complete, paused, reduced, settled]);
  const done = complete && (settled || reduced);
  const inspect = done || paused;
  const initial = new Map([...chunks].sort((a,b) => unit(b.similarity) - unit(a.similarity)).map((item,i) => [item.id,i]));
  const rows = chunks.map((chunk, i) => ({ ...chunk, original: initial.get(chunk.id)!, scored: i < read, similarity: unit(chunk.similarity), relevance: unit(chunk.relevance) }))
    .sort((a, b) => !inspect ? a.original - b.original : (b.scored ? b.relevance : b.similarity) - (a.scored ? a.relevance : a.similarity));
  const current = rows.find(row => row.id === active);
  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[528px] rounded-xl bg-background p-1.5 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <header className="flex min-h-10 flex-wrap items-center gap-2.5 px-1.5">
      <span aria-hidden className="grid size-7 place-items-center rounded-lg ring-1 ring-fg-grey-200">
        <span className="grid size-4 grid-cols-3 gap-0.5">
          {Array.from({ length: 9 }, (_, i) => <animated.span key={i} className="rounded-[1px] bg-current"
            animate={inspect || reduced ? { opacity: 1 } : { opacity: [1, .2, 1] }}
            transition={inspect || reduced ? { duration: 0 } : { duration: 1.2, repeat: Infinity, ease: "easeInOut", delay: (i % 3 + Math.floor(i / 3)) * .12 }} />)}
        </span>
      </span>
      <div className="mr-auto leading-[18px]">
        <h3 className={cn("font-medium", labelTracking(text("检索重排", "Reranker")))}>{text("检索重排", "Reranker")}</h3>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{text("交叉编码器", "Cross-encoder")}</p>
      </div>
      <span role="status" className="rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px] font-medium tabular-nums">{done ? text("已完成", "Complete") : paused ? text("已暂停", "Paused") : text("重排中", "Reranking")} {read}/{rows.length}</span>
      {!done && onPauseChange && <button type="button" className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100"
        aria-label={paused ? text("继续", "Resume") : text("暂停", "Pause")} onClick={() => { setActive(undefined); onPauseChange(!paused); }}>
        {paused ? <ArrowRightLinear size={16} /> : <PauseLinear size={16} />}
      </button>}
    </header>
    <div className="my-2 flex min-h-9 items-center gap-2 rounded-lg px-3 py-1.5 ring-1 ring-inset ring-fg-grey-200">
      <MagniferLinear size={14} className="shrink-0 text-fg-grey-700" />
      <animated.span className="min-w-0 [overflow-wrap:anywhere]" initial={reduced ? false : { opacity: 0, filter: "blur(6px)", y: 6 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} transition={{ duration: .46, delay: .12, ease }}>{query}</animated.span>
    </div>
    <div className="rounded-lg bg-fg-grey-50 p-0.5 ring-1 ring-inset ring-fg-grey-200">
      <div className="flex h-[26px] items-center justify-between px-2.5 text-xs leading-4 text-fg-grey-700">
        <span>{rows.length} {text("个片段", "chunks")}</span><span>{text("相关度", "Relevance")}</span>
      </div>
      <animated.ol className="grid max-h-[306px] grid-cols-1 gap-0.5 overflow-y-auto pt-0.5"
        initial={reduced ? false : { opacity: 0, filter: "blur(6px)", y: 6 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} transition={{ duration: .46, delay: .12, ease }}>
        {rows.map((row,i) => {
          const Icon = row.source === "thread" ? ChatRoundLinear : DocumentTextLinear;
          const up = row.original > i;
          const expanded = inspect && current === row;
          const score = row.scored ? row.relevance : row.similarity;
          return <animated.li layout={!reduced && "position"} transition={{ layout: { duration: .72, ease } }} key={row.id} className={cn("relative min-w-0", done && i === limit && "mt-[30px]", !done && i === rows.length-1 && limit < rows.length && "mb-[30px]")}>
            {i === limit && done && <div className="absolute inset-x-0 -top-[32px] flex h-[32px] text-xs items-center gap-2 px-3 text-fg-grey-700 before:flex-1 before:border-t before:border-dashed before:border-fg-grey-300 after:flex-1 after:border-t after:border-dashed after:border-fg-grey-300">
              {text("纳入提示词 ", "Included ")}{limit}
            </div>}
            <button type="button" disabled={!inspect} aria-expanded={expanded}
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
              className={cn("flex min-h-11 w-full items-center gap-1.5 rounded-md px-2 py-[3px] text-left text-xs leading-5 tabular-nums outline-offset-[-2px] enabled:cursor-pointer enabled:hover:bg-fg-grey-100 @sm:gap-2.5 @sm:px-2.5",
                expanded && "bg-fg-grey-100", !inspect && row.original === read && "bg-background", done && i >= limit && "text-fg-grey-700")}>
              <span className="w-[18px] shrink-0 text-center text-fg-grey-700">{i+1}</span>
              <span className="hidden size-6 shrink-0 place-items-center rounded-md bg-background ring-1 ring-fg-grey-200 @sm:grid"><Icon size={16} /></span>
              <span className="grid min-w-0 flex-1 grid-cols-1 gap-0.5 leading-[18px]">
                <span className={cn("text-[13px] font-medium", labelTracking(row.title), expanded ? "[overflow-wrap:anywhere]" : "truncate")}>{row.title}</span>
                <span className={cn("text-fg-grey-700", expanded ? "[overflow-wrap:anywhere]" : "truncate")}>{row.excerpt}</span>
                {expanded && <span className="mt-1 text-fg-grey-700">{text("相似度 ", "Similarity ")}{row.similarity.toFixed(2)} · {text("相关度 ", "Relevance ")}{row.scored ? row.relevance.toFixed(2) : "—"}</span>}
              </span>
              <span className="inline-flex w-[26px] shrink-0 justify-center">
              {row.original !== i && <span className="inline-flex items-center text-fg-grey-700" aria-label={up ? text("上升", "Up") : text("下降", "Down")}>
                {up ? <ArrowUpLinear size={12} /> : <ArrowDownLinear size={12} />}{Math.abs(row.original-i)}
              </span>}
              </span>
              <span className="hidden h-1.5 w-14 shrink-0 overflow-hidden rounded-sm bg-fg-grey-200 @sm:block">
                <span className={cn("block h-full rounded-sm", !reduced && "motion-safe:transition-[width] motion-safe:duration-[560ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]", row.scored ? "bg-foreground" : "bg-fg-grey-400")} style={{ width: score*100+"%" }} />
              </span>
              <span className={cn("w-8 shrink-0 text-right font-medium", !row.scored && "text-fg-grey-700")}>
                <span className="sr-only">{row.scored ? text("相关度", "Relevance") : text("相似度", "Similarity")}</span><animated.span key={score} className="inline-block"
                  initial={reduced ? false : { opacity: 0, filter: "blur(6px)", y: 6 }}
                  animate={{ opacity: 1, filter: "blur(0px)", y: 0 }} transition={{ duration: .36, delay: .26, ease }}>{score.toFixed(2)}</animated.span>
              </span>
            </button>
          </animated.li>;
        })}
      </animated.ol>
      {limit === rows.length && <p className="px-3 py-1 text-fg-grey-700">{text("全部纳入 ", "Include all ")}{limit}</p>}
    </div>
  </section>;
}

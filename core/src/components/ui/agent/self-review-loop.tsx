"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { pick, type AgentLocale } from "./agent-utils";

export type ReviewRound = { draft: string; critique: string; score: number };
export type SelfReviewLoopProps = {
  rounds: ReviewRound[];
  /** First score at or above this value ends the review. */
  threshold: number;
  /** Defaults to the number of supplied rounds. */
  limit?: number;
  title?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function spiral(turn: number, total: number) {
  return Array.from({ length: 97 }, (_, i) => {
    const t = turn + i / 96;
    const radius = 94 - 48 * t / total;
    const angle = t * Math.PI * 2;
    return (i ? "L" : "M") + (100 + radius * Math.sin(angle)).toFixed(2) + " " + (100 + radius * Math.cos(angle)).toFixed(2);
  }).join(" ");
}

export function SelfReviewLoop({ rounds, threshold, limit = rounds.length, title, motion, locale = "zh", className }: SelfReviewLoopProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const valid = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;
  if (!rounds.length) return <p>{text("等待初稿", "Waiting for draft")}</p>;
  if (!valid(threshold) || !Number.isSafeInteger(limit) || limit < 1 || rounds.some(round => !valid(round.score))) {
    return <p role="alert">{text("请检查评分和轮次上限", "Check scores and round limit")}</p>;
  }
  const passed = rounds.findIndex(round => round.score >= threshold);
  const visible = rounds.slice(0, Math.min(limit, passed < 0 ? rounds.length : passed + 1));
  return <ReviewAnimation key={JSON.stringify([visible, threshold, limit])} rounds={visible} threshold={threshold}
    limit={limit} title={title} motion={motion} locale={locale} className={className} />;
}

function ReviewAnimation({ rounds, threshold, limit, title, motion, locale = "zh", className }: SelfReviewLoopProps) {
  const reduced = useReducedMotion(motion);
  const [frame, setFrame] = useState(0);
  const final = rounds.length * 2 - 1;
  useEffect(() => {
    if (reduced || frame >= final) return;
    const timer = setTimeout(() => setFrame(frame + 1), 1350);
    return () => clearTimeout(timer);
  }, [frame, final, reduced]);
  const step = reduced ? final : frame;
  const index = Math.floor(step / 2);
  const scored = step % 2 === 1;
  const round = rounds[index];
  const score = scored ? round.score : rounds[index - 1]?.score;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const pass = scored && round.score >= threshold;
  const exhausted = scored && !pass && index + 1 === limit;
  const state = pass ? text("已通过", "Passed") : exhausted ? text("达到上限，需人工复核", "Limit reached · review needed") :
    scored ? text("等待改写", "Awaiting rewrite") : text("自审中", "Reviewing");
  return <AgentCard title={title ?? text("自审循环", "Self-review loop")} className={cn("w-full", className)}
    subtitle={text(`第 ${index + 1} 轮 · ${state}`, `Round ${index + 1} · ${state}`)}>
    <div className="@container">
      <div className="grid items-center gap-4 @[28rem]:grid-cols-[40%_1fr]">
        <div className="relative mx-auto aspect-square w-full max-w-56">
          <svg viewBox="0 0 200 200" className="size-full" fill="none" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
            {rounds.map((_, i) => <path key={i} d={spiral(i, rounds.length)} className="stroke-fg-grey-100" />)}
            {rounds.slice(0, index + 1).map((_, i) => <path key={i} d={spiral(i, rounds.length)} pathLength="1" strokeDasharray="1"
              className={cn("stroke-accent", i !== index && "opacity-50", !reduced && "animate-[forge-review-turn_1300ms_ease-in-out_both]")} />)}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-xs text-fg-grey-500">
            <strong className="text-2xl tabular-nums text-fg-black">{score ?? "—"}</strong>
            {text("通过", "Pass")} {threshold}
          </div>
        </div>
        <div className="grid gap-3 text-sm leading-6 wrap-anywhere text-fg-grey-700">
          <div><strong className="text-fg-black">{index ? text("改写", "Rewrite") : text("初稿", "Draft")}</strong><p>{round.draft}</p></div>
          <div className="rounded-lg bg-fg-grey-50 p-3"><strong className="text-fg-black">{text("评审意见", "Critique")}</strong>
            <p>{scored ? round.critique : text("正在核对内容…", "Reviewing…")}</p>
          </div>
          <div role="status"><SoftBadge tone={pass ? "green" : exhausted ? "yellow" : "blue"}>{state}</SoftBadge></div>
        </div>
      </div>
    </div>
  </AgentCard>;
}

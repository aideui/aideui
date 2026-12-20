"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyLinear, DislikeLinear, LikeLinear, RefreshLinear } from "../../../icons";
import { AgentCard, iconAction, rowAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import { segmentGraphemes } from "../../../internal/streaming-text";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import { Citation, type CitationSource } from "./cited-answer";

export type AIAnswerProps = {
  question: string;
  /** Plain answer with numbered references such as [1]. */
  text: string;
  sources: CitationSource[];
  /** Words per second during replay. Set to zero to show the full text. */
  wordsPerSecond?: number;
  followUps?: string[];
  onFollowUp?: (question: string) => void;
  onFeedback?: (rating: "up" | "down" | null) => void;
  onRegenerate?: () => void;
  /** Override clipboard handling with the full answer and numbered bibliography. */
  onCopy?: (content: string) => void | Promise<void>;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function words(text: string, locale: AgentLocale) {
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(locale, { granularity: "word" }) : null;
  const ends: number[] = [];
  let offset = 0;
  for (const part of text.split(/(\[\d+\])/g)) {
    if (/^\[\d+\]$/.test(part)) {
      offset += part.length;
      if (ends.length) ends[ends.length - 1] = offset;
      else ends.push(offset);
      continue;
    }
    const tokens = segmenter ? segmenter.segment(part) : segmentGraphemes(part);
    for (const token of tokens) {
      offset += token.segment.length;
      if (ends.length && "isWordLike" in token && !token.isWordLike) ends[ends.length - 1] = offset;
      else ends.push(offset);
    }
  }
  return ends;
}

export function AIAnswer(props: AIAnswerProps) {
  return <AnswerBody key={JSON.stringify([props.question, props.text, props.sources])} {...props} />;
}

function AnswerBody({ question, text, sources, wordsPerSecond = 38, followUps, onFollowUp, onFeedback, onRegenerate, onCopy, motion, locale = "zh", className }: AIAnswerProps) {
  const tr = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [count, setCount] = useState(0);
  const [all, setAll] = useState(false);
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState<"success" | "error">();
  const [active, setActive] = useState<number>();
  const ends = useMemo(() => words(text, locale), [text, locale]);
  const complete = reduced || !Number.isFinite(wordsPerSecond) || wordsPerSecond <= 0 || count >= ends.length;
  useEffect(() => {
    if (complete) return;
    const start = performance.now();
    const timer = setInterval(() => setCount(Math.floor((performance.now() - start) * wordsPerSecond / 1000)), 25);
    return () => clearInterval(timer);
  }, [complete, wordsPerSecond]);
  const byId = new Map(sources.map(source => [source.id, source]));
  const shown = complete ? text : text.slice(0, ends[count - 1] ?? 0);
  async function copy() {
    const bibliography = sources.map(source => [`[${source.id}]`, source.title, source.domain, source.href].filter(Boolean).join(" · ")).join("\n");
    const content = bibliography ? text + "\n\n" + tr("来源", "Sources") + "\n" + bibliography : text;
    try {
      if (onCopy) await onCopy(content);
      else await navigator.clipboard.writeText(content);
      setCopied("success");
    } catch { setCopied("error"); }
  }
  return <AgentCard title={question} className={cn("w-full wrap-anywhere", className)} bodyClassName="@container flex flex-col gap-4 py-4">
    {sources.length > 0 && <div className="grid grid-cols-1 gap-2 @[27rem]:grid-cols-3">
      {(all ? sources : sources.slice(0, 3)).map(source => {
        const content = <><span className="flex justify-between gap-2 text-xs text-fg-grey-500">
          {source.domain ?? tr("资料", "Document")}<span>[{source.id}]</span>
        </span><span className="text-sm font-medium text-fg-black">{source.title}</span></>;
        const style = cn("flex min-w-0 flex-col gap-1 rounded-lg border p-2.5", active === source.id ? "border-accent bg-accent/5" : "border-fg-grey-200");
        return source.href ? <a key={source.id} className={style} href={source.href} target="_blank" rel="noopener noreferrer">{content}</a> :
          <div key={source.id} className={style}>{content}</div>;
      })}
      {sources.length > 3 && <button type="button" aria-expanded={all} className={cn(rowAction, "justify-self-start")} onClick={() => setAll(!all)}>
        {all ? tr("收起来源", "Show less") : tr(`更多来源 +${sources.length - 3}`, `More sources +${sources.length - 3}`)}
      </button>}
    </div>}
    <div aria-busy={!complete} className="min-h-7 whitespace-pre-wrap text-sm leading-7 text-fg-black">
      {shown.split(/(\[\d+\])/g).map((part, i) => {
        const source = i % 2 ? byId.get(Number(part.slice(1, -1))) : undefined;
        return source ? <Citation key={i} source={source} locale={locale} active={active === source.id}
          onActiveChange={open => setActive(open ? source.id : undefined)} /> : part;
      })}
    </div>
    {complete && <>
      <div className="flex flex-wrap items-center gap-1">
        <button type="button" className={iconAction} aria-label={tr("复制回答和来源", "Copy answer and sources")} onClick={copy}><CopyLinear size={16} /></button>
        {onRegenerate && <button type="button" className={iconAction} aria-label={tr("重新生成", "Regenerate")} onClick={() => {
          setCount(0); setRating(null); setCopied(undefined); onRegenerate();
        }}><RefreshLinear size={16} /></button>}
        {onFeedback && (["up", "down"] as const).map(value => <button key={value} type="button" aria-pressed={rating === value}
          className={cn(iconAction, rating === value && "bg-accent/10 text-accent")}
          aria-label={value === "up" ? tr("有帮助", "Helpful") : tr("没有帮助", "Not helpful")} onClick={() => {
            const next = rating === value ? null : value;
            setRating(next); onFeedback(next);
          }}>{value === "up" ? <LikeLinear size={16} /> : <DislikeLinear size={16} />}</button>)}
        <span role="status" className="text-xs text-fg-grey-700">{copied === "success" ? tr("已复制回答和来源", "Copied with sources") : copied === "error" ? tr("复制失败", "Copy failed") : ""}</span>
      </div>
      {onFollowUp && !!followUps?.length && <div className="grid gap-1 border-t border-fg-grey-200 pt-2">
        {followUps.map((question, i) => <button type="button" key={i} aria-label={question} className="rounded-lg px-2 py-2 text-left text-sm text-fg-grey-700 hover:bg-fg-grey-50" onClick={() => onFollowUp(question)}><span aria-hidden="true">↳ </span>{question}</button>)}
      </div>}
    </>}
  </AgentCard>;
}

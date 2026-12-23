"use client";

import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AltArrowRightLinear, CopyBoldDuotone, DislikeLinear, LikeLinear, RefreshLinear } from "../../../icons";
import { Tooltip } from "@base-ui/react/tooltip";
import { useReducedMotion } from "../../../internal/motion";
import { segmentGraphemes } from "../../../internal/streaming-text";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { Citation, type CitationSource } from "./cited-answer";

export type AIAnswerProps = {
  question: string;
  /** Plain answer with numbered references such as [1]. */
  text: string;
  sources: CitationSource[];
  /** Words per second during replay. Set to zero to show the full text. */
  wordsPerSecond?: number;
  /** Display the source domain in place of a numbered inline marker. */
  citationStyle?: "number" | "domain";
  followUps?: string[];
  onFollowUp?: (question: string) => void;
  onFeedback?: (rating: "up" | "down" | null) => void;
  onRegenerate?: () => void;
  /** Cancel the caller's stream and retain the visible prefix. */
  onStop?: () => void;
  feedbackReasons?: string[];
  onFeedbackReason?: (reason: string) => void;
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

function AnswerBody({ question, text, sources, wordsPerSecond = 38, citationStyle = "domain", followUps, onFollowUp, onFeedback, onRegenerate, onStop, feedbackReasons, onFeedbackReason, onCopy, motion, locale = "zh", className }: AIAnswerProps) {
  const tr = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const heading = useId();
  const detailId = useId();
  const trigger = useRef<HTMLElement | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const [elapsed, setElapsed] = useState(0);
  const [count, setCount] = useState(0);
  const [stopped, setStopped] = useState<string>();
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<number>();
  const [limit, setLimit] = useState(3);
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!root.current || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setLimit(entry.contentRect.width < 480 ? 2 : 3));
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const container = body.current;
    const inner = container?.firstElementChild;
    if (!container || !inner || reduced || typeof ResizeObserver === "undefined" || !container.animate) return;
    let previous = inner.getBoundingClientRect().height;
    let animation: Animation | undefined;
    const observer = new ResizeObserver(() => {
      const height = inner.getBoundingClientRect().height;
      if (previous === height) return;
      const from = animation?.playState === "running" ? container.getBoundingClientRect().height : previous;
      animation?.cancel();
      animation = container.animate([{ height: from + "px" }, { height: height + "px" }],
        { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
      previous = height;
    });
    observer.observe(inner);
    return () => { observer.disconnect(); animation?.cancel(); };
  }, [reduced]);
  const [all, setAll] = useState(false);
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [copied, setCopied] = useState<"success" | "error">();
  const [active, setActive] = useState<number>();
  const ends = useMemo(() => words(text, locale), [text, locale]);
  const complete = stopped !== undefined || reduced || !Number.isFinite(wordsPerSecond) || wordsPerSecond <= 0 || count >= ends.length;
  useEffect(() => {
    if (complete) return;
    const start = performance.now();
    const delay = sources.length ? 550 : 0;
    const timer = setInterval(() => {
      const time = performance.now() - start;
      const next = Math.max(0, Math.floor((time - delay) * wordsPerSecond / 1000));
      setCount(next);
      if (next >= ends.length) setElapsed(time);
    }, 25);
    return () => clearInterval(timer);
  }, [complete, wordsPerSecond, sources.length, ends.length]);
  const byId = new Map(sources.map(source => [source.id, source]));
  const shown = stopped ?? (complete ? text : text.slice(0, ends[count - 1] ?? 0));
  const detail = preview === undefined ? undefined : byId.get(preview);
  const extra = sources.length - limit;
  const extraActive = sources.slice(limit).some(s => s.id === active);
  const [overMore, setOverMore] = useState(false);
  const visible = all ? sources : sources.slice(0, limit);
  async function copy() {
    const bibliography = sources.filter(s => stopped === undefined || shown.includes("[" + s.id + "]")).map(source => [`[${source.id}]`, source.title, source.domain, source.href].filter(Boolean).join(" · ")).join("\n");
    const content = bibliography ? shown + "\n\n" + tr("来源", "Sources") + "\n" + bibliography : shown;
    try {
      if (onCopy) await onCopy(content);
      else await navigator.clipboard.writeText(content);
      setCopied("success");
    } catch { setCopied("error"); }
  }
  const enter = !reduced && "transition-[opacity,translate,filter] duration-[320ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-[3px] starting:opacity-0";
  const iconAction = cn("flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-fg-grey-700 hover:bg-fg-black/[.05] hover:text-fg-black focus-visible:outline-2 disabled:pointer-events-none disabled:opacity-40", enter);
  const sourceCard = cn("flex min-w-0 flex-col gap-1 rounded-lg bg-background px-2.5 pt-2 pb-[9px] text-left shadow-xs ring-1 ring-fg-black/[.07] hover:bg-fg-black/[.03] focus-visible:outline-2",
    !reduced && "transition-[opacity,translate,scale,background-color,box-shadow] duration-[460ms,460ms,460ms,160ms,200ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-1 starting:scale-[.97] starting:opacity-0");
  const delay = (index: number) => {
    const wait = (120 + Math.min(3, index) * 90) + "ms";
    return reduced ? undefined : [wait, wait, wait, "0ms", "0ms"].join(",");
  };
  const status = complete ? tr("回答", "Answer") : !count && sources.length ? tr("正在阅读 " + sources.length + " 个来源", "Reading " + sources.length + " sources") : tr("正在撰写", "Writing");
  const close = () => { setPreview(undefined); trigger.current?.focus(); };
  const expand = (id: number) => {
    trigger.current = document.activeElement as HTMLElement;
    setPreview(preview === id ? undefined : id);
  };
  function inline(line: string) {
    const parts = line.split(/(\[\d+\])/g);
    return parts.map((part, i) => {
      const source = i % 2 ? byId.get(Number(part.slice(1,-1))) : undefined;
      if (!source) {
        if (reduced || !part || i % 2) return part;
        const boundaries = words(part, locale);
        return boundaries.map((end, j) => <span key={j} className="transition-[opacity,filter] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)] starting:opacity-0 starting:blur-[3px]">{part.slice(boundaries[j - 1] ?? 0, end)}</span>);
      }
      const lit = active === source.id || preview === source.id || (!all && overMore && sources.indexOf(source) >= limit);
      const highlight = (open: boolean) => setActive(prev => open ? source.id : prev === source.id ? undefined : prev);
      if (!source.domain || citationStyle === "number") return <Citation key={i} source={source} locale={locale}
        active={lit} controls={detailId} expanded={source.quote ? preview === source.id : undefined}
        onExpand={source.quote ? () => expand(source.id) : undefined} onActiveChange={highlight} />;
      const adjacent = i > 1 && !parts[i - 1] && byId.has(Number(parts[i - 2].slice(1,-1)));
      return <Tooltip.Root key={i} onOpenChange={highlight}>
        <Tooltip.Trigger delay={0} closeDelay={80}
          aria-label={tr("来源 ", "Source ") + source.id + " · " + source.title}
          aria-expanded={source.quote ? preview === source.id : undefined}
          aria-controls={preview === source.id ? detailId : undefined}
          onClick={() => { if (source.quote) expand(source.id); else if (source.href) window.open(source.href, "_blank", "noopener,noreferrer"); }}
          className={cn("inline-flex h-[18px] max-w-[45%] cursor-pointer items-center rounded-[5px] px-1.5 align-[1px] text-[11px] leading-[11px] font-medium focus-visible:outline-2",
            adjacent ? "-ml-px rounded-l-none pl-1" : "ml-1", !parts[i + 1] && parts[i + 2] && "rounded-r-none",
            lit ? "bg-foreground text-background" : "bg-fg-black/[.07] text-fg-grey-700", !reduced && "transition-[opacity,scale,background-color,color] duration-[380ms,380ms,160ms,160ms] ease-[cubic-bezier(.22,1,.36,1)] starting:scale-[.8] starting:opacity-0")}>
          <span className="truncate">{adjacent ? "+1" : source.domain}</span>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-50">
            <Tooltip.Popup data-motion={motion ?? "auto"} className="forge-popup flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-0.5 rounded-xl bg-background p-3 text-[13px] leading-5 text-fg-black shadow-md ring-1 ring-fg-grey-200 wrap-anywhere">
              <span className="text-xs leading-[18px] text-fg-grey-700">{source.domain} · {source.id}</span>
              <span className="font-medium">{source.title}</span>
              {source.quote && <span className="text-xs leading-[18px] text-fg-grey-700">{source.quote}</span>}
            </Tooltip.Popup>
          </Tooltip.Positioner>
        </Tooltip.Portal>
      </Tooltip.Root>;
    });
  }
  const paragraphs = shown.split(/\n{2,}/);
  const caret = !complete && <span aria-hidden className="ml-1 inline-block size-1.5 animate-[pulse_1s_ease-in-out_infinite] rounded-[1.5px] bg-foreground align-middle motion-reduce:animate-none" />;
  return <section ref={root} aria-labelledby={heading} data-ask-ai-response="compact" className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[640px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200 wrap-anywhere", className)}
    onKeyDown={event => { if (event.key === "Escape" && detail) { event.stopPropagation(); close(); } }}>
    <div ref={body} className="overflow-clip">
      <div className="px-5 pt-5 pb-4 @max-[380px]:px-3">
        <h3 id={heading} className={cn("text-[15px] leading-6 font-medium", labelTracking(question))}>{question}</h3>
        {sources.length > 0 && <div role="group" aria-label={tr("来源","Sources")} className="mt-3.5 grid gap-2" style={{ gridTemplateColumns: "repeat(" + Math.min(limit,sources.length) + ",minmax(0,1fr))" + (extra > 0 && !all ? " 52px" : "") }}>
          {visible.map((source,i) => {
            const domain = source.domain ?? tr("资料","Document");
            const content = <><span className="flex w-full items-center gap-1.5 text-xs text-fg-grey-700">
              <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center rounded bg-fg-black/[0.08] text-[10px]">{source.icon ? <source.icon size={13} /> : Array.from(domain)[0]}</span>
              <span className="min-w-0 flex-1 truncate">{domain}</span><span className="text-[10px] text-fg-grey-600">{source.id}</span>
            </span><span className={cn("line-clamp-2 text-left font-medium", labelTracking(source.title))}>{source.title}</span></>;
            const style = cn(sourceCard, "h-[77px]", (source.href || source.quote) && "cursor-pointer",
              (active === source.id || preview === source.id) && "bg-fg-black/[.05] ring-foreground/30");
            const props = {
              className: style, title: source.title, style: { transitionDelay: delay(i) },
              onMouseEnter: () => setActive(source.id), onMouseLeave: () => setActive(undefined),
              onFocus: () => setActive(source.id), onBlur: () => setActive(undefined),
            };
            return source.href ? <a key={source.id} {...props} href={source.href} target="_blank" rel="noopener noreferrer">{content}</a> :
              source.quote ? <button type="button" key={source.id} {...props} aria-expanded={preview === source.id} aria-controls={preview === source.id ? detailId : undefined} onClick={() => expand(source.id)}>{content}</button> :
              <div key={source.id} {...props}>{content}</div>;
          })}
          {extra > 0 && <button type="button" aria-expanded={all}
            aria-label={all ? tr("收起来源", "Show less") : tr("更多来源 +" + extra, "More sources +" + extra)}
            className={cn(sourceCard, "cursor-pointer items-start justify-between text-xs", extraActive && "bg-fg-black/[.06]", all ? "col-span-full w-fit" : "h-[77px]")}
            style={{ transitionDelay: all ? undefined : delay(3) }}
            onMouseEnter={() => setOverMore(true)} onMouseLeave={() => setOverMore(false)}
            onFocus={() => setOverMore(true)} onBlur={() => setOverMore(false)}
            onClick={() => { setAll(!all); setOverMore(false); }}>
            {all ? tr("收起来源", "Show less") : <><span className="text-[13px] font-medium">+{extra}</span><span className="text-fg-grey-700">{tr("更多","more")}</span></>}
          </button>}
        </div>}
        <div role="status" className="mt-4 flex items-center gap-1.5 text-xs leading-4 text-fg-grey-700">
          <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 fill-foreground">
            <path className={!complete ? "motion-safe:animate-[pulse_1.4s_ease-in-out_infinite]" : undefined} d="M6.5 1Q7 6 12 6.5Q7 7 6.5 12Q6 7 1 6.5Q6 6 6.5 1"/>
            <path className={!complete ? "motion-safe:animate-[pulse_1.4s_ease-in-out_infinite_reverse]" : undefined} d="M12 9Q12.5 11.5 15 12Q12.5 12.5 12 15Q11.5 12.5 9 12Q11.5 11.5 12 9"/>
          </svg>
          <span key={status} className={cn(enter, labelTracking(status), !complete && "forge-text-shimmer")}>{status}</span>
        </div>
        <div aria-busy={!complete} aria-live="polite" className="relative mt-1.5 space-y-2 whitespace-pre-wrap">
          {paragraphs.map((paragraph, index) => {
            const last = index === paragraphs.length - 1;
            const lines = paragraph.split("\n");
            if (lines.every(line => line.startsWith("- "))) return <ul key={index} className="list-disc space-y-1 pl-5 marker:text-fg-grey-500">
              {lines.map((line, i) => {
                const match = /^- ([^：:]{1,12}[：:])/.exec(line);
                return <li key={i}>{match && <strong className="font-medium">{match[1]}</strong>}{inline(line.slice(match?.[0].length ?? 2))}{last && i === lines.length - 1 && caret}</li>;
              })}
            </ul>;
            return <p key={index}>{inline(paragraph)}{last && (shown ? caret : <span className="absolute -top-1.5">{caret}</span>)}</p>;
          })}
        </div>
        {detail?.quote && <aside id={detailId} className="mt-3 rounded-lg bg-fg-black/[0.04] p-3">
          <div className="flex justify-between gap-2 font-medium">{detail.title}<button type="button" aria-label={tr("收起原文","Close preview")} className="shrink-0 px-1" onClick={close}>×</button></div>
          <blockquote className="mt-1 text-fg-grey-700">{detail.quote}</blockquote>
          {detail.href && <a className="underline" href={detail.href} target="_blank" rel="noreferrer">{tr("打开来源","Open source")}</a>}
        </aside>}
        {complete && onFollowUp && !!followUps?.length && <div className="mt-4 grid">
          <span className={cn("pb-1 text-[11px] leading-4 text-fg-grey-700 uppercase", labelTracking(tr("相关问题","Related")), enter)}>{tr("相关问题","Related")}</span>
          {followUps.map((question, i) => <button type="button" key={i} aria-label={question}
            className={cn("group flex min-h-8 cursor-pointer items-center justify-between gap-2 border-t border-fg-black/[.06] py-1.5 text-left hover:text-foreground focus-visible:outline-2",
              !reduced && "transition-[opacity,translate] duration-[380ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-[3px] starting:opacity-0")}
            style={{ transitionDelay: reduced ? undefined : (80 + i * 60) + "ms" }}
            onClick={() => onFollowUp(question)}>{question}<AltArrowRightLinear aria-hidden size={16} className="shrink-0 text-fg-grey-600 motion-safe:transition-transform motion-safe:duration-[220ms] motion-safe:group-hover:translate-x-0.5" /></button>)}
        </div>}
      </div>
    </div>
    <footer className="flex min-h-11 flex-wrap items-center gap-0.5 border-t border-fg-black/[.06] px-2">
      {!complete ? <button type="button" className="motion-safe:animate-[forge-fade-up_260ms_ease-out] inline-flex h-7 cursor-pointer items-center gap-2 rounded-md px-2.5 font-medium shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-black/[0.04]" onClick={() => { setStopped(shown); onStop?.(); }}>
        <span aria-hidden className="size-2 rounded-[2px] bg-foreground" />{tr("停止","Stop")}
      </button> : <>
        <button type="button" disabled={!shown} className={iconAction} aria-label={tr("复制回答和来源", "Copy answer and sources")} onClick={copy}><CopyBoldDuotone size={16} /></button>
        {onRegenerate && <button type="button" className={cn(iconAction, !reduced && "delay-[40ms]")} aria-label={tr("重新生成", "Regenerate")} onClick={() => {
          setStopped(undefined); setElapsed(0); setCount(0); setPreview(undefined); setRating(null); setReason(""); setCopied(undefined); onRegenerate();
        }}><RefreshLinear size={16} /></button>}
        {onFeedback && (["up", "down"] as const).map(value => <button key={value} type="button" aria-pressed={rating === value}
          className={cn(iconAction, !reduced && (value === "up" ? "delay-[80ms]" : "delay-[120ms]"), rating === value && "bg-accent/10 text-accent")}
          aria-label={value === "up" ? tr("有帮助", "Helpful") : tr("没有帮助", "Not helpful")} onClick={() => {
            const next = rating === value ? null : value;
            setReason(""); setRating(next); onFeedback(next);
          }}>{value === "up" ? <LikeLinear size={16} /> : <DislikeLinear size={16} />}</button>)}
        <span role="status" className={cn("ml-auto px-1 text-xs leading-4 text-fg-grey-700 tabular-nums", enter)}>{copied === "success" ? tr("已复制回答和来源", "Copied with sources") : copied === "error" ? tr("复制失败", "Copy failed") :
          stopped !== undefined ? tr("已停止","Stopped") : elapsed ? tr("用时 ", "Answered in ") + (elapsed / 1000).toFixed(1) + tr(" 秒", "s") : tr("已回答", "Answered")}</span>
      </>}
    </footer>
    {complete && rating === "down" && feedbackReasons?.length && onFeedbackReason ? <div className={cn("flex flex-wrap gap-2 border-t border-fg-grey-200 p-3 text-xs", enter)}>
      {reason ? <span role="status">{tr("已记录","Recorded")} · {reason}</span> : feedbackReasons.map(option => <button key={option} type="button" className="rounded-md bg-fg-black/[0.05] px-2 py-1" onClick={() => { setReason(option); onFeedbackReason(option); }}>{option}</button>)}
    </div> : null}
  </section>;
}

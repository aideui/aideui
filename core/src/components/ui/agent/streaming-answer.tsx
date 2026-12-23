"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens + solar-icon-set.
 */

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Block, Streamdown, type BlockProps } from "streamdown";
import { AltArrowDownLinear, AltArrowRightLinear, ArrowRightLinear, LinkLinear } from "../../../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import { segmentGraphemes, useStreamingText } from "../../../internal/streaming-text";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking } from "./agent-utils";

export type StreamingSource = {
  name: string;
  icon?: ReactNode;
  /** Supporting detail shown when the source list is expanded. */
  note?: string;
  domain?: string;
  href?: string;
};

export type StreamingAnswerStatus = "streaming" | "complete" | "stopped";

export type StreamingAnswerProps = {
  text: string;
  /** Display a question and source cards above the answer instead of a compact transcript. */
  question?: string;
  locale?: "zh" | "en";
  /** Replay a complete string. For a live response, use status instead. */
  streaming?: boolean;
  /** Transport state. Complete drains the display buffer; stopped freezes it. */
  status?: StreamingAnswerStatus;
  /** Plain preserves literal text and whitespace; Markdown is opt-in. */
  format?: "plain" | "markdown";
  animation?: "fade" | "blur";
  /** sm suits side panels and other narrow columns: 14px text and tighter block spacing. */
  size?: "md" | "sm";
  /** Fade duration in milliseconds; zero shows incoming content immediately. */
  duration?: number;
  motion?: MotionPreference;
  sources?: StreamingSource[];
  sourcesLabel?: string;
  followUps?: string[];
  followUpsLabel?: string;
  onFollowUp?: (text: string, index: number) => void;
  /** Called once per completed answer after its final fade, never on stop. */
  onDone?: () => void;
  className?: string;
};

function plainSegments(text: string) {
  const segments: { value: string; offset: number }[] = [];
  const word = /^[\p{Script=Latin}\p{Number}\p{Mark}'’_-]+$/u;
  for (const item of segmentGraphemes(text)) {
    const previous = segments.at(-1);
    if (previous && word.test(previous.value) && word.test(item.segment)) previous.value += item.segment;
    else segments.push({ value: item.segment, offset: item.index });
  }
  return segments;
}

/** Live, already paced text. Never defer a transport prefix behind a playback clock. */
export function LiveAnswerText({ text, status, motion }: Pick<StreamingAnswerProps, "text" | "status" | "motion">) {
  const reduced = useReducedMotion(motion);
  const running = status === "streaming";
  // Keep the same spans and animation names across stop/resume. Removing the
  // class at a pause would restart the entire prefix when the transport resumes.
  const [initialLength] = useState(text.length);
  const segments = useMemo(() => plainSegments(text), [text]);
  return <div className="forge-streaming-answer pl-6" data-streaming-state={status} data-motion={motion} aria-busy={running}>
    <p className={cn("forge-streaming-body text-sm leading-5 whitespace-pre-wrap text-fg-black", running && "after:ml-1 after:inline-block after:h-[15px] after:w-0.5 after:bg-foreground after:align-middle", running && !reduced && "motion-safe:after:animate-pulse")}>
      {reduced ? text : segments.map(segment => <span key={segment.offset} className={segment.offset >= initialLength ? "forge-answer-segment" : undefined}
        style={{ "--forge-answer-duration": "180ms", "--forge-answer-animation": "sd-forge-answer-blur", animationFillMode: "backwards" } as CSSProperties}>{segment.value}</span>)}
    </p>
  </div>;
}

type TextTree = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: TextTree[] };

// Streamdown's char separator uses code points. Merge adjacent animated spans
// at grapheme boundaries so emoji joins and combining marks share one glyph.
function keepAnimatedGraphemes() {
  return function transform(tree: TextTree) {
    if (!tree.children) return;
    const output: TextTree[] = [];
    for (let index = 0; index < tree.children.length;) {
      const run: TextTree[] = [];
      while (index < tree.children.length) {
        const child = tree.children[index];
        if (child.tagName !== "span" || !child.properties?.["data-sd-animate"] || child.children?.length !== 1 || child.children[0].type !== "text") break;
        run.push(child);
        index++;
      }
      if (!run.length) {
        const child = tree.children[index++];
        transform(child);
        output.push(child);
        continue;
      }
      const value = run.map((node) => node.children![0].value ?? "").join("");
      const ends = new Set(segmentGraphemes(value).map((item) => item.index + item.segment.length));
      let position = 0;
      let pending: TextTree | undefined;
      for (const node of run) {
        const fragment = node.children![0].value ?? "";
        position += fragment.length;
        if (pending) pending.children![0].value += fragment;
        else pending = { ...node, children: [{ type: "text", value: fragment }] };
        if (ends.has(position)) { output.push(pending); pending = undefined; }
      }
      if (pending) output.push(pending);
    }
    tree.children = output;
  };
}

function AnswerBlock(props: BlockProps) {
  const plugins = useMemo(() => [...(props.rehypePlugins ?? []), keepAnimatedGraphemes], [props.rehypePlugins]);
  return <Block {...props} rehypePlugins={plugins} />;
}

export function StreamingAnswer({
  text,
  question,
  locale = "zh",
  streaming = false,
  status,
  format = "plain",
  animation = "fade",
  size = "md",
  duration = 500,
  motion = "auto",
  sources = [],
  sourcesLabel,
  followUps = [],
  followUpsLabel,
  onFollowUp,
  onDone,
  className = "",
}: StreamingAnswerProps) {
  const reduced = useReducedMotion(motion);
  const fadeDuration = Number.isFinite(duration) ? Math.max(0, duration) : 500;
  const playout = useStreamingText({ text, streaming, status, reducedMotion: reduced, duration: fadeDuration });
  const segments = useMemo(() => plainSegments(playout.text), [playout.text]);
  const animate = playout.busy && !playout.motionDisabled && !reduced && fadeDuration > 0;
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const entry = !reduced && "transition-[opacity,translate] duration-[320ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-[3px] starting:opacity-0";
  const statusLabel = status === "stopped" ? (locale === "zh" ? "已停止" : "Stopped")
    : playout.busy ? (locale === "zh" ? "正在撰写" : "Writing") : (locale === "zh" ? "回答" : "Answer");
  const followLabel = followUpsLabel ?? (locale === "zh" ? "继续提问" : "Follow-ups");
  const caret = question && playout.busy;
  const inlineCaret = caret && (!playout.text || format === "plain");
  const bodySize = question ? cn("text-[13px] leading-5 tracking-normal [&>*+*]:mt-2",
    playout.busy && format === "markdown" && "[&>:last-child:is(p,h1,h2,h3,h4,h5,h6)]:after:ml-1 [&>:last-child:is(p,h1,h2,h3,h4,h5,h6)]:after:inline-block [&>:last-child:is(p,h1,h2,h3,h4,h5,h6)]:after:size-1.5 [&>:last-child:is(p,h1,h2,h3,h4,h5,h6)]:after:rounded-[1.5px] [&>:last-child:is(p,h1,h2,h3,h4,h5,h6)]:after:bg-foreground",
    caret && !reduced && "motion-safe:[&>:last-child]:after:animate-[pulse_1s_ease-in-out_infinite]",
    inlineCaret && "after:ml-1 after:inline-block after:size-1.5 after:rounded-[1.5px] after:bg-foreground after:align-middle",
    inlineCaret && !reduced && "motion-safe:after:animate-[pulse_1s_ease-in-out_infinite]") : size === "sm" ? "text-sm leading-[22px]" : "text-[15px] leading-7";
  const notified = useRef<{ generation: number; text: string } | null>(null);

  useEffect(() => {
    if (playout.done && (notified.current?.generation !== playout.generation || notified.current?.text !== text)) {
      notified.current = { generation: playout.generation, text };
      onDone?.();
    }
  }, [playout.done, playout.generation, text, onDone]);

  const sourcePanel = sources.length > 0 && (
    <Disclosure open={sourcesOpen} onOpenChange={setSourcesOpen} className="flex min-w-0 flex-col">
      {question ? <div className="mt-3.5 flex min-w-0 gap-2">
        {sources.slice(0, 3).map((source, index) => {
          const card = cn("flex h-[77px] min-w-0 flex-1 flex-col gap-1 rounded-lg bg-background px-2.5 pt-2 pb-[9px] text-left shadow-xs ring-1 ring-fg-black/[.07]",
            index === 2 && "hidden @min-[440px]:flex", source.href && "hover:bg-fg-black/[.04] focus-visible:outline-2",
            !reduced && "transition-[opacity,translate,scale,background-color] duration-[460ms,460ms,460ms,160ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-1 starting:scale-[.97] starting:opacity-0");
          const delay = (120 + index * 90) + "ms";
          const props = { className: card, title: source.domain ?? source.name,
            style: reduced ? undefined : { transitionDelay: [delay, delay, delay, "0ms"].join(",") } };
          const content = <>
            <span className="flex items-center gap-1.5 text-xs leading-4 text-fg-grey-700">
              <span aria-hidden className="grid size-3.5 shrink-0 place-items-center rounded bg-fg-black/[.05] text-[10px]">{source.icon ?? Array.from(source.name)[0]}</span>
              <span className={cn("min-w-0 flex-1 truncate", labelTracking(source.name))}>{source.name}</span>
              <span className="text-[10px] text-fg-grey-600 tabular-nums">{index + 1}</span>
            </span>
            <span className="line-clamp-2 text-[13px] leading-5 font-medium text-fg-black">{source.domain ?? source.name}</span>
          </>;
          return source.href ? <a key={index} href={source.href} target="_blank" rel="noreferrer" {...props}>{content}</a>
            : <div key={index} {...props}>{content}</div>;
        })}
        <DisclosureTrigger className={cn(locale === "zh" ? "w-[52px]" : "w-[64px]", "flex h-[77px] shrink-0 cursor-pointer flex-col items-start justify-between rounded-lg px-2 py-2 text-left text-xs leading-4 text-fg-grey-700 shadow-xs ring-1 ring-fg-black/[.07] hover:bg-fg-black/[.04] focus-visible:outline-2",
          !reduced && "transition-[opacity,translate,scale,background-color] duration-[460ms,460ms,460ms,160ms] delay-[390ms,390ms,390ms,0ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-1 starting:scale-[.97] starting:opacity-0")}>
          {sourcesLabel ? <span className="line-clamp-3">{sourcesLabel}</span> : <>
            <span className="text-[13px] leading-5 font-medium text-fg-black tabular-nums">{sources.length} </span>
            <span className="whitespace-nowrap">{locale === "zh" ? "个来源" : "sources"}</span>
          </>}
          <AltArrowDownLinear size={14} aria-hidden className={cn(sourcesOpen && "rotate-180", !reduced && "transition-transform duration-200")} />
        </DisclosureTrigger>
      </div> : <DisclosureTrigger className="flex w-fit max-w-full cursor-pointer items-center gap-2 rounded-md py-1 text-[13px] font-medium text-fg-grey-700 hover:text-fg-black focus-visible:outline-2">
        <span aria-hidden className="flex shrink-0 -space-x-1">
          {sources.slice(0, 3).map((source, index) => (
            <span key={index} className="grid size-5 place-items-center rounded bg-fg-grey-100 text-xs font-medium text-fg-black ring-1 ring-background">
              {Array.from(source.name)[0]}
            </span>
          ))}
        </span>
        {sourcesLabel ?? (locale === "zh" ? `${sources.length} 个来源` : `${sources.length} sources`)}
        <AltArrowDownLinear size={13} className={cn("shrink-0", sourcesOpen && "rotate-180", motion !== "none" && "motion-safe:transition-transform")} />
      </DisclosureTrigger>}
      <DisclosurePanel motion={motion}>
        <ul className="grid gap-1 pt-1">
          {sources.map((source, index) => {
            const content = <>
              <span className="shrink-0 text-[13px] tabular-nums text-fg-grey-700">{index + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="font-medium text-fg-black">{source.name}</span>
                {source.domain && <span className="ml-2 text-[13px] text-fg-grey-700">{source.domain}</span>}
                {source.note && <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-700">{source.note}</span>}
              </span>
            </>;
            const row = cn("flex items-center gap-2 rounded-md bg-fg-grey-50 px-2.5 py-1.5 leading-5", question ? "text-[13px]" : "text-sm");
            return <li key={index}>
              {source.href ? <a href={source.href} target="_blank" rel="noreferrer" className={cn(row, "hover:bg-fg-grey-100")}>
                {content}<LinkLinear size={14} className="shrink-0 text-fg-grey-700" />
              </a> : <div className={row}>{content}</div>}
            </li>;
          })}
        </ul>
      </DisclosurePanel>
    </Disclosure>
  );

  return (
    <div className={cn("forge-streaming-answer flex min-w-0 flex-col wrap-anywhere", question ? "@container text-[13px] leading-5 text-fg-black" : size === "sm" ? "gap-2 text-sm" : "gap-3 text-sm", className)} data-size={size} data-motion={motion} data-streaming-state={status === "stopped" ? "stopped" : playout.busy ? "streaming" : "complete"} aria-busy={playout.busy}>
      {question && <>
        <h3 className={cn("text-[15px] leading-6 font-medium", labelTracking(question))}>{question}</h3>
        {sourcePanel}
        <div className="mt-4 mb-1.5 flex items-center gap-1.5 text-xs leading-4 text-fg-grey-700">
          <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 fill-foreground">
            <path className={playout.busy && !reduced ? "motion-safe:animate-[pulse_1.4s_ease-in-out_infinite]" : undefined} d="M6.5 1Q7 6 12 6.5Q7 7 6.5 12Q6 7 1 6.5Q6 6 6.5 1" />
            <path className={playout.busy && !reduced ? "motion-safe:animate-[pulse_1.4s_ease-in-out_infinite_reverse]" : undefined} d="M12 9Q12.5 11.5 15 12Q12.5 12.5 12 15Q11.5 12.5 9 12Q11.5 11.5 12 9" />
          </svg>
          <span key={statusLabel} className={cn(entry, labelTracking(statusLabel), playout.busy && !reduced && "forge-text-shimmer")}>{statusLabel}</span>
        </div>
      </>}
      {format === "markdown" ? (
        <Streamdown
          key={playout.generation}
          className={cn("forge-streaming-body forge-streaming-markdown tracking-fg text-fg-black", bodySize)}
          mode="streaming"
          BlockComponent={AnswerBlock}
          isAnimating={animate}
          animated={animate ? { animation: animation === "blur" ? "forge-answer-blur" : "forge-answer-in", duration: fadeDuration, easing: question ? "cubic-bezier(.22,1,.36,1)" : "linear", sep: "char", stagger: 0 } : false}
          controls={false}
          linkSafety={{ enabled: false }}
          skipHtml
        >{playout.text}</Streamdown>
      ) : (
        <p key={playout.generation} className={cn("forge-streaming-body whitespace-pre-wrap tracking-fg text-fg-black", bodySize)}>
          {animate ? segments.map((segment) => <span key={segment.offset} className="forge-answer-segment" style={{ "--forge-answer-duration": `${fadeDuration}ms`, "--forge-answer-animation": animation === "blur" ? "sd-forge-answer-blur" : "sd-forge-answer-in" } as CSSProperties}>{segment.value}</span>) : playout.text}
        </p>
      )}

      {!question && sourcePanel}

      {playout.done && followUps.length > 0 && (
        <div className={cn("flex flex-col", question ? "mt-4" : "gap-1")}>
          <p className={cn("text-fg-grey-700", question ? "pb-1 text-[11px] leading-4 uppercase" : "text-[13px] font-medium", question && labelTracking(followLabel), question && entry)}>{followLabel}</p>
          {followUps.map((item, index) => (
            <button
              key={index}
              disabled={!onFollowUp}
              type="button"
              onClick={() => onFollowUp?.(item, index)}
              className={cn("group flex items-center justify-between gap-2 py-1.5 text-left text-fg-black enabled:cursor-pointer enabled:hover:bg-fg-black/[.04] focus-visible:outline-2 disabled:text-fg-grey-700",
                question ? "min-h-8 border-t border-fg-black/[.06] text-[13px] leading-5" : "rounded-md px-1 text-sm",
                question ? !reduced && "transition-[opacity,translate] duration-[380ms] ease-[cubic-bezier(.22,1,.36,1)] starting:translate-y-[3px] starting:opacity-0" : motion !== "none" && "forge-fade-up")}
              style={question ? { transitionDelay: reduced ? undefined : (80 + index * 60) + "ms" } : { animationDelay: `${index * 80}ms` }}
            >
              {item}
              {onFollowUp && (question ? <AltArrowRightLinear size={16} aria-hidden className={cn("shrink-0 text-fg-grey-600", !reduced && "transition-transform duration-[220ms] group-hover:translate-x-0.5")} />
                : <ArrowRightLinear size={15} className="shrink-0 text-fg-grey-700" />)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

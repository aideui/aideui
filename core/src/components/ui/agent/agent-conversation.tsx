"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  AltArrowLeftLinear,
  AltArrowRightLinear,
  ArrowDownLinear,
  CheckCircleLinear,
  CodeLinear,
  CopyBoldDuotone,
  PlainLinear,
  DangerTriangleLinear,
  DislikeLinear,
  DocumentTextLinear,
  DownloadMinimalisticLinear,
  GalleryLinear,
  LikeLinear,
  PenLinear,
  RefreshLinear,
  StarsLinear,
  UserLinear,
  WidgetLinear,
} from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking } from "./agent-utils";

type Locale = "zh" | "en";
const pick = (locale: Locale, zh: string, en: string) => (locale === "en" ? en : zh);

/* ───────────────────────── Conversation ───────────────────────── */

export type ConversationProps = {
  children: ReactNode;
  /** Change this when new content arrives (message count, streamed length…) to keep following the latest reply. */
  followKey?: unknown;
  locale?: Locale;
  latestLabel?: string;
  motion?: MotionPreference;
  className?: string;
};

/**
 * Scroll container for a message list. Follows new content while the reader is at the bottom,
 * stops following when they scroll up, and offers a button back to the latest message.
 */
export function Conversation({ children, followKey, locale = "zh", latestLabel, motion = "auto", className }: ConversationProps) {
  const reduced = useReducedMotion(motion);
  const scroller = useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = useState(true);
  const following = useRef(true);

  const toBottom = useCallback((smooth: boolean) => {
    const node = scroller.current;
    if (!node) return;
    if (smooth && !reduced && node.scrollTo) node.scrollTo({ top: node.scrollHeight, behavior: "smooth" });
    else node.scrollTop = node.scrollHeight;
  }, [reduced]);

  useLayoutEffect(() => {
    if (following.current) toBottom(false);
  }, [followKey, children, toBottom]);

  useEffect(() => {
    const node = scroller.current;
    if (!node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => { if (following.current) toBottom(false); });
    observer.observe(node);
    for (const child of Array.from(node.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [toBottom]);

  const onScroll = () => {
    const node = scroller.current;
    if (!node) return;
    const bottom = node.scrollHeight - node.scrollTop - node.clientHeight < 24;
    following.current = bottom;
    setAtBottom(bottom);
  };

  return (
    <div className={cn("relative flex min-h-0 min-w-0 flex-1 flex-col", className)}>
      <div ref={scroller} onScroll={onScroll} role="log" aria-label={pick(locale, "对话记录", "Conversation")} aria-live="polite" tabIndex={0} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2">
        <div className="flex min-w-0 shrink-0 flex-col gap-4 p-4 wrap-anywhere">{children}</div>
      </div>
      {!atBottom && (
        <button
          type="button"
          onClick={() => { following.current = true; scroller.current?.focus({ preventScroll: true }); toBottom(true); }}
          className={cn("absolute bottom-3 left-1/2 inline-flex min-h-7 max-w-[90%] cursor-pointer -translate-x-1/2 items-center gap-1.5 rounded-md bg-background px-2.5 py-1 text-xs leading-5 font-medium text-fg-black shadow-sm ring-1 ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-2",
            labelTracking(latestLabel ?? pick(locale, "回到最新", "Jump to latest")),
            !reduced && "transition-[opacity,translate,background-color] duration-[160ms] starting:translate-y-1 starting:opacity-0")}
        >
          <ArrowDownLinear size={14} color="currentColor" />
          {latestLabel ?? pick(locale, "回到最新", "Jump to latest")}
        </button>
      )}
    </div>
  );
}

/* ───────────────────────── AgentMessage ───────────────────────── */

export type AgentMessageRole = "user" | "assistant";

export type AgentMessageProps = {
  role: AgentMessageRole;
  /** Thread keeps the author and time above each turn, including user messages. */
  layout?: "chat" | "thread";
  motion?: MotionPreference;
  children: ReactNode;
  name?: string;
  avatar?: ReactNode;
  time?: string;
  /** Rendered under assistant content, usually MessageActions. */
  actions?: ReactNode;
  className?: string;
};

/** One turn in a conversation: user text as a right-aligned bubble, assistant output full width. */
export function AgentMessage({ role, children, name, avatar, time, actions, layout = "chat", motion = "auto", className }: AgentMessageProps) {
  if (layout === "thread") {
    const enter = motion !== "none" && "motion-safe:transition-[opacity,translate] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)] motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0";
    const user = role === "user";
    return <article data-role={role} className={cn("min-w-0 text-[13px] leading-5 text-fg-black wrap-anywhere", className)}>
      <div className={cn("flex min-w-0 items-center gap-2", enter, !user && motion !== "none" && "motion-safe:delay-[700ms]")}>
        <span aria-hidden className={cn("grid size-5 shrink-0 place-items-center overflow-hidden rounded-full",
          user ? "bg-fg-black/[.05] text-fg-grey-700 ring-1 ring-inset ring-fg-black/[.06]" : "bg-foreground text-background")}>
          {avatar ?? (user ? <UserLinear size={14} /> : <StarsLinear size={14} />)}
        </span>
        {name && <span title={name} className={cn("min-w-0 truncate font-medium", labelTracking(name))}>{name}</span>}
        {time && <span className="ml-auto shrink-0 text-xs leading-4 text-fg-grey-700 tabular-nums">{time}</span>}
      </div>
      <div className="mt-1 flex min-w-0 flex-col gap-1 pl-7">
        <div className={cn("min-w-0 [&_.forge-streaming-body]:text-[13px] [&_.forge-streaming-body]:leading-5 [&_.forge-streaming-body]:tracking-normal",
          user && "whitespace-pre-wrap", enter, motion !== "none" && (user ? "motion-safe:delay-[80ms]" : "motion-safe:delay-[780ms]"))}>
          {children}
        </div>
        {actions && <div className={cn("min-w-0", enter, motion !== "none" && "motion-safe:delay-[860ms]")}>{actions}</div>}
      </div>
    </article>;
  }
  if (role === "user") {
    return (
      <div className={cn("flex justify-end", className)} data-role="user">
        <div className="min-w-0 max-w-[84%] rounded-xl rounded-br bg-fg-grey-100 px-3.5 py-2 whitespace-pre-wrap wrap-anywhere text-sm leading-6 tracking-fg text-fg-black">{children}</div>
      </div>
    );
  }
  return (
    <div className={cn("flex min-w-0 gap-2.5", className)} data-role="assistant">
      <div className="flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-md bg-foreground text-background">
        {avatar ?? <StarsLinear size={16} color="currentColor" />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {(name || time) && (
          <div className="flex flex-wrap items-baseline gap-x-2 text-sm leading-6 tracking-fg">
            {name && <span className="font-medium text-fg-black">{name}</span>}
            {time && <span className="ml-auto text-[13px] text-fg-grey-700">{time}</span>}
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-3 text-sm leading-6 tracking-fg wrap-anywhere text-fg-black">{children}</div>
        {actions}
      </div>
    </div>
  );
}

/* ───────────────────────── MessageActions ───────────────────────── */

export type MessageFeedback = "up" | "down" | null;

export type MessageActionsProps = {
  /** Text copied by the copy action; omit to hide copy. */
  copyText?: string;
  onRetry?: () => void;
  retrying?: boolean;
  /** A controlled read-aloud action. The host owns playback. */
  onReadChange?: (reading: boolean) => void;
  reading?: boolean;
  readDisabled?: boolean;
  /** Wait for explicit submission instead of sending on first selection. */
  confirmReason?: boolean;
  onFeedback?: (value: MessageFeedback) => void;
  feedback?: MessageFeedback;
  /** Regenerated replies: shows "2/3" with previous and next. `current` is 0-based. */
  versions?: { current: number; total: number; onChange: (index: number) => void };
  /** Edit and resend; usually on the user's message. */
  onEdit?: () => void;
  /** Offered after a thumbs down, e.g. ["没回答问题", "数据不对", "太长"]. */
  feedbackReasons?: string[];
  /** With confirmReason, this option accepts an optional comment appended to the submitted reason. */
  feedbackDetailReason?: string;
  onFeedbackReason?: (reason: string) => void;
  locale?: Locale;
  labels?: Partial<Record<"copy" | "copied" | "retry" | "up" | "down" | "edit" | "previous" | "next", string>>;
  className?: string;
};

/**
 * Copy, edit, regenerate with a version switcher, and thumbs feedback with reasons for a reply.
 * Each action renders only when wired.
 */
export function MessageActions({ copyText, onRetry, retrying, reading, readDisabled, onReadChange, confirmReason, onFeedback, feedback: controlled, versions, onEdit, feedbackReasons = [], feedbackDetailReason, onFeedbackReason, locale = "zh", labels = {}, className }: MessageActionsProps) {
  const [copied, setCopied] = useState(false);
  const clearCopy = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(clearCopy.current), []);
  const [local, setLocal] = useState<MessageFeedback>(null);
  const [reason, setReason] = useState("");
  const [detail, setDetail] = useState("");
  const like = useRef<HTMLButtonElement>(null);
  const dislike = useRef<HTMLButtonElement>(null);
  const readLabel = reading ? pick(locale, "停止朗读", "Stop reading") : pick(locale, "朗读", "Read aloud");
  const [reasonSent, setReasonSent] = useState<string>();
  const feedback = controlled === undefined ? local : controlled;
  const text = { copy: pick(locale, "复制", "Copy"), copied: pick(locale, "已复制", "Copied"), retry: pick(locale, "重新生成", "Regenerate"), up: pick(locale, "有帮助", "Helpful"), down: pick(locale, "没帮助", "Not helpful"), edit: pick(locale, "编辑", "Edit"), previous: pick(locale, "上一版", "Previous version"), next: pick(locale, "下一版", "Next version"), ...labels };
  const button = "relative inline-flex size-7 shrink-0 cursor-pointer disabled:cursor-default items-center justify-center rounded-md text-fg-grey-700 transition-[color,background-color,box-shadow] duration-[160ms] motion-reduce:transition-none hover:bg-fg-grey-100 hover:text-fg-black aria-pressed:bg-fg-grey-100 aria-pressed:text-foreground after:pointer-events-none after:absolute after:bottom-full after:mb-[3px] after:z-10 after:translate-y-1.5 after:opacity-0 after:transition-[opacity,translate] after:duration-[140ms,200ms] motion-reduce:after:transition-none after:rounded-md after:bg-foreground after:px-2 after:py-0.5 after:text-xs after:leading-5 after:whitespace-nowrap after:text-background after:content-[attr(aria-label)] hover:after:opacity-100 hover:after:translate-y-0 focus-visible:after:opacity-100 focus-visible:after:translate-y-0";

  const vote = (value: Exclude<MessageFeedback, null>) => {
    setReason("");
    setDetail("");
    setReasonSent(undefined);
    const next = feedback === value ? null : value;
    if (next && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const icon = (next === "up" ? like : dislike).current?.querySelector("svg");
      icon?.animate?.([{ transform: "scale(1)" }, { offset: 0.4, transform: "scale(1.22) rotate(-8deg)" }, { transform: "scale(1)" }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
    }
    if (controlled === undefined) setLocal(next);
    onFeedback?.(next);
  };

  const showDetail = Boolean(reason && reason === feedbackDetailReason);
  const submit = () => {
    if (!reason || !onFeedbackReason || reasonSent) return;
    const result = showDetail && detail.trim() ? reason + pick(locale, "：", ": ") + detail.trim() : reason;
    setReasonSent(result);
    onFeedbackReason(result);
    dislike.current?.focus();
  };

  return (
    <div className={cn("-ml-1.5 flex min-w-0 flex-col", className)}>
      <div role="group" aria-label={pick(locale, "消息操作", "Message actions")} className="flex flex-wrap items-center gap-0.5 transition-opacity duration-[240ms] motion-reduce:transition-none">
        {copyText !== undefined && (
          <button type="button" aria-label={copied ? text.copied : text.copy} className={cn(button, copied && "text-fg-green-700 after:opacity-100 after:translate-y-0")}
            onClick={async () => { try { await navigator.clipboard.writeText(copyText); setCopied(true); window.clearTimeout(clearCopy.current); clearCopy.current = window.setTimeout(() => setCopied(false), 1500); } catch { setCopied(false); } }}>
            <CopyBoldDuotone className={cn("transition-[scale,filter,opacity] duration-[300ms,200ms,200ms] motion-reduce:transition-none", copied && "scale-60 opacity-0 blur-[2px]")} size={16} color="currentColor" />
            <CheckCircleLinear className={cn("absolute transition-[scale,filter,opacity] duration-[300ms,200ms,200ms] motion-reduce:transition-none", !copied && "scale-60 opacity-0 blur-[2px]")} size={16} color="currentColor" />
          </button>
        )}
        {onEdit && (
          <button type="button" aria-label={text.edit} className={button} onClick={onEdit}>
            <PenLinear size={16} color="currentColor" />
          </button>
        )}
        {onRetry && (
          <button type="button" aria-label={text.retry} className={cn(button, "mr-0.5")} disabled={retrying} aria-busy={retrying} onClick={onRetry}>
            <RefreshLinear className={retrying ? "motion-safe:animate-[spin_900ms_linear_infinite]" : undefined} size={16} color="currentColor" />
          </button>
        )}
        {versions && versions.total > 1 && (
          <span className="-ml-1 mr-0.5 inline-flex motion-safe:animate-[forge-fade-up_300ms_ease-out] items-center text-xs tabular-nums text-fg-grey-700">
            <button type="button" aria-label={text.previous} disabled={versions.current <= 0} onClick={() => versions.onChange(versions.current - 1)} className={cn(button, "h-7 w-5 disabled:opacity-45")}><AltArrowLeftLinear size={14} color="currentColor" /></button>
            <span className="px-0.5" aria-live="polite">{versions.current + 1}<span className="px-0.5">/</span>{versions.total}</span>
            <button type="button" aria-label={text.next} disabled={versions.current >= versions.total - 1} onClick={() => versions.onChange(versions.current + 1)} className={cn(button, "h-7 w-5 disabled:opacity-45")}><AltArrowRightLinear size={14} color="currentColor" /></button>
          </span>
        )}
        {onFeedback && (
          <>
            <TogglePrimitive ref={like} aria-label={text.up} pressed={feedback === "up"} className={button} onPressedChange={() => vote("up")}>
              <LikeLinear size={16} color="currentColor" />
            </TogglePrimitive>
            <TogglePrimitive ref={dislike} aria-expanded={feedbackReasons.length && onFeedbackReason ? feedback === "down" && !reasonSent : undefined} aria-label={text.down} pressed={feedback === "down"} className={button} onPressedChange={() => vote("down")}>
              <DislikeLinear size={16} color="currentColor" />
            </TogglePrimitive>
          </>
        )}
        {onReadChange && (
          <button type="button" className={cn(button, "disabled:opacity-45")} disabled={readDisabled} aria-label={readLabel} aria-pressed={!!reading} onClick={() => onReadChange(!reading)}>
            {reading ? <span className="flex h-4 items-center gap-0.5" aria-hidden="true">
              {[8, 14, 10, 6].map((height,i) => <span key={i} className="w-0.5 rounded-full bg-current motion-safe:animate-pulse" style={{ height, animationDelay: i * 125 + "ms" }} />)}
            </span> : (
              <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9h4l5-4v14l-5-4H3z" />
                <path d="M16 9q2 3 0 6M19 6q4 6 0 12" />
              </svg>
            )}
          </button>
        )}
      </div>
      <span role="status" className="sr-only">{copied ? text.copied : reading ? pick(locale, "正在朗读", "Reading aloud") : ""}</span>
      {feedback === "down" && feedbackReasons.length > 0 && onFeedbackReason && (
        reasonSent
          ? <p role="status" className="pl-1.5 pt-2 text-xs text-fg-grey-700">{pick(locale, "收到，谢谢反馈", "Thanks for the feedback")}</p>
          : <div className="flex flex-wrap items-center gap-2 px-2 pt-2.5 pb-2 motion-safe:animate-[forge-fade-up_420ms_ease-out]" onKeyDown={event => {
              if (event.key === "Escape" && !event.nativeEvent.isComposing) { event.stopPropagation(); vote("down"); dislike.current?.focus(); }
            }}>
              {confirmReason && <div className={cn("flex w-full items-center justify-between gap-2 text-[13px] font-medium leading-5 text-fg-black", locale === "zh" && "tracking-[0.04em]")}>{pick(locale, "哪里需要改进？", "What went wrong?")}
                <button type="button" className="-mr-1 size-6 shrink-0 cursor-pointer rounded-md text-base text-fg-grey-700 transition-colors duration-[160ms] hover:bg-fg-grey-100 motion-reduce:transition-none" aria-label={pick(locale,"关闭反馈","Close feedback")} onClick={() => { vote("down"); dislike.current?.focus(); }}>×</button>
              </div>}
              {feedbackReasons.map(option => (
                <button key={option} type="button" aria-pressed={confirmReason ? option === reason : undefined}
                  onClick={() => {
                    if (confirmReason) setReason(option === reason ? "" : option);
                    else { setReasonSent(option); onFeedbackReason(option); }
                  }} className={cn("min-h-7 max-w-full cursor-pointer rounded-md px-2.5 py-1 text-[13px] leading-5 wrap-anywhere text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200 transition-colors duration-[140ms] hover:bg-fg-grey-100 hover:text-foreground motion-reduce:transition-none aria-pressed:ring-foreground aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground", labelTracking(option))}>{option}</button>
              ))}
              {confirmReason && <button type="button" disabled={!reason} className={cn("ml-auto inline-flex h-7 cursor-pointer items-center gap-1 rounded-md bg-foreground px-2.5 text-[13px] leading-5 text-background transition-[background-color,color,opacity] duration-[220ms,220ms,200ms] disabled:cursor-default disabled:opacity-40 motion-reduce:transition-none", labelTracking(pick(locale, "发送", "Send")))}
                onClick={submit}><PlainLinear size={14} aria-hidden="true" />{pick(locale, "发送", "Send")}</button>}
              {confirmReason && showDetail && <input type="text" value={detail} dir="auto"
                aria-label={pick(locale, "补充反馈", "What went wrong, in your words")}
                placeholder={pick(locale, "补充说明（可选）", "Tell us more (optional)")}
                className="h-8 w-full min-w-0 rounded-md border border-fg-grey-200 bg-background px-2.5 text-[13px] leading-5 text-foreground motion-safe:animate-[forge-fade-up_420ms_ease-out]"
                onChange={event => setDetail(event.target.value)}
                onKeyDown={event => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault();
                    event.stopPropagation();
                    submit();
                  }
                }} />}
            </div>
      )}
    </div>
  );
}

/* ───────────────────────── PromptSuggestions ───────────────────────── */

export type PromptSuggestionsProps = {
  suggestions: string[];
  onSelect: (text: string, index: number) => void;
  label?: string;
  size?: "md" | "sm";
  className?: string;
};

/** Starter prompts or follow-ups as wrapping chips. */
export function PromptSuggestions({ suggestions, onSelect, label, size = "md", className }: PromptSuggestionsProps) {
  if (!suggestions.length) return null;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label && <span className="text-xs font-medium tracking-fg text-fg-grey-700">{label}</span>}
      <div className={cn("flex flex-wrap", size === "sm" ? "gap-1.5" : "gap-2")}>
        {suggestions.map((suggestion, index) => (
          <button key={suggestion} type="button" onClick={() => onSelect(suggestion, index)}
            className={cn("min-w-0 cursor-pointer rounded-md border border-fg-grey-200 bg-background text-left wrap-anywhere tracking-fg text-fg-black transition-colors hover:border-fg-black hover:bg-fg-grey-50", size === "sm" ? "px-2.5 py-1 text-[13px]" : "px-3 py-1.5 text-sm")}>
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ───────────────────────── ArtifactCard ───────────────────────── */

export type ArtifactKind = "document" | "code" | "table" | "image" | "file";
export type ArtifactStatus = "generating" | "ready" | "error";

export type ArtifactCardProps = {
  title: string;
  kind?: ArtifactKind;
  /** Short line under the title, e.g. "Markdown · 2.4 KB". */
  meta?: string;
  status?: ArtifactStatus;
  /** Compact row for a group of outputs in a shared card. */
  variant?: "card" | "row";
  /** For a host-rendered inline preview. Omit for external file actions. */
  expanded?: boolean;
  controls?: string;
  motion?: MotionPreference;
  onOpen?: () => void;
  onDownload?: () => void;
  locale?: Locale;
  labels?: Partial<Record<"open" | "download" | "generating" | "error", string>>;
  className?: string;
};

const ARTIFACT_ICON: Record<ArtifactKind, typeof DocumentTextLinear> = { document: DocumentTextLinear, code: CodeLinear, table: WidgetLinear, image: GalleryLinear, file: DocumentTextLinear };

/** A file, document or other output the agent produced, with open and download actions. */
export function ArtifactCard({ title, kind = "document", meta, status = "ready", variant = "card", expanded, controls, motion = "auto", onOpen, onDownload, locale = "zh", labels = {}, className }: ArtifactCardProps) {
  const Icon = ARTIFACT_ICON[kind];
  const text = { open: pick(locale, "打开", "Open"), download: pick(locale, "下载", "Download"), generating: pick(locale, "生成中…", "Generating…"), error: pick(locale, "生成失败", "Failed"), ...labels };
  const ready = status === "ready";
  const row = variant === "row";
  const animate = motion !== "none";
  const subtitle = status === "generating" ? text.generating : status === "error" ? text.error : meta;
  return (
    <div role="group" aria-label={title} data-artifact-status={status} className={cn(
      "flex min-w-0 items-center gap-2 text-[13px] leading-5",
      row ? "min-h-10 rounded-lg px-2 hover:bg-foreground/[0.035] @max-[280px]:flex-wrap @max-[280px]:gap-y-1 @max-[280px]:py-1" : "rounded-2xl bg-background p-3 shadow-sm ring-1 ring-foreground/[0.06]",
      animate && "motion-safe:transition-colors motion-safe:duration-200", className)}>
      <span aria-hidden className={cn("grid shrink-0 place-items-center rounded-[7px]",
        row ? "size-3.5" : "size-6 bg-foreground/[0.06]",
        status === "error" ? "text-fg-red" : "text-foreground/65", status === "error" && !row && "bg-fg-red/10",
        animate && "motion-safe:transition-opacity motion-safe:duration-300")}>
        {status === "error" ? <DangerTriangleLinear size={row ? 14 : 16} /> : <Icon size={row ? 14 : 16} />}
      </span>
      <div className={cn("flex min-w-0 flex-1 flex-col",row && "@max-[280px]:basis-[calc(100%-24px)]")}>
        <span title={title} className={cn("truncate text-foreground/90", !row && "font-medium",
          animate && status === "generating" && "motion-safe:animate-[forge-shimmer_2200ms_linear_infinite] motion-safe:bg-[linear-gradient(105deg,var(--fg-black)_35%,var(--fg-grey-600)_50%,var(--fg-black)_65%)] motion-safe:bg-[length:220%_100%] motion-safe:bg-clip-text motion-safe:text-transparent forced-colors:text-current")}>{title}</span>
        <span aria-live="polite" aria-atomic="true" className={cn("flex items-center gap-1.5 text-xs leading-[18px]", status === "error" ? "text-fg-red" : "text-foreground/60")}>
          {status === "generating" && !row && <RefreshLinear aria-hidden size={12} className={cn("shrink-0",animate && "motion-safe:animate-spin motion-safe:[animation-duration:900ms]")} />}
          <span className="truncate" title={subtitle}>{subtitle}</span>
        </span>
      </div>
      {ready && onOpen && (
        <button type="button" onClick={onOpen} aria-expanded={expanded} aria-controls={expanded ? controls : undefined}
          className={cn("min-h-7 max-w-[40%] cursor-pointer rounded-md px-2 text-xs leading-[18px] font-medium text-foreground ring-1 ring-inset ring-foreground/10 hover:bg-foreground/[0.05] focus-visible:outline-2 aria-expanded:bg-foreground/[0.06] [overflow-wrap:anywhere]", labelTracking(text.open), animate && "motion-safe:transition-colors motion-safe:duration-[160ms]")}>{text.open}</button>
      )}
      {ready && onDownload && (
        <button type="button" aria-label={text.download} title={text.download} onClick={onDownload} className={cn("inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-foreground/60 hover:bg-foreground/[0.05] hover:text-foreground focus-visible:outline-2", animate && "motion-safe:transition-colors motion-safe:duration-[160ms]")}>
          <DownloadMinimalisticLinear size={16} />
        </button>
      )}
    </div>
  );
}

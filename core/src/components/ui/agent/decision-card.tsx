"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";
import { SoftBadge, fieldInput, iconAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { pick, type AgentLocale } from "./agent-utils";
import type { QuestionAnswer, QuestionOption } from "./question";

export type DecisionPrompt = {
  id: string;
  title: string;
  context?: string;
  preview?: ReactNode;
  /** Shortcuts 1–5 select the first five options while focus is inside the card. */
  options: (QuestionOption & { preview?: ReactNode })[];
  allowText?: boolean;
  busy?: boolean;
  error?: string;
};

export type DecisionCardProps = {
  /** Keep a prompt here until the host has accepted its answer. Use unique IDs. */
  pending: DecisionPrompt[];
  onAnswer: (id: string, answer: QuestionAnswer) => void;
  onLater?: (id: string) => void;
  /** Increment to restore and focus the current question from the composer. */
  reveal?: number;
  locale?: AgentLocale;
  className?: string;
};

export function DecisionCard({ pending, onAnswer, onLater, reveal = 0, locale = "zh", className }: DecisionCardProps) {
  const [selected, setSelected] = useState<string>();
  const [hiddenAt, setHiddenAt] = useState<number>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const restore = useRef(false);
  const previousReveal = useRef(reveal);
  const index = Math.max(0, pending.findIndex(item => item.id === selected));
  const current = pending[index];
  const hidden = hiddenAt === reveal;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  useEffect(() => {
    if (restore.current || previousReveal.current !== reveal) {
      previousReveal.current = reveal;
      restore.current = false;
      if (hidden) root.current?.querySelector("button")?.focus();
      else root.current?.focus();
    }
  }, [current?.id, hidden, reveal]);
  if (!current) return null;
  const { id, title, options, busy } = current;
  const allowText = current.allowText ?? !options.length;
  const draft = drafts[id] ?? "";
  const later = () => {
    restore.current = true;
    setHiddenAt(reveal);
    onLater?.(id);
  };
  const answer = (value: QuestionAnswer) => {
    if (busy) return;
    restore.current = true;
    onAnswer(id, value);
  };
  const page = (delta: number) => {
    restore.current = true;
    setSelected(pending[(index + delta + pending.length) % pending.length].id);
  };
  if (hidden) return (
    <div ref={root} className={className}>
      <Button size="sm" variant="tertiary" color="grey" onClick={() => { restore.current = true; setHiddenAt(undefined); }}>
        {text(`查看 ${pending.length} 项待决定事项`, `Review pending decisions (${pending.length})`)}
      </Button>
    </div>
  );
  return (
    <div ref={root} tabIndex={0} role="group" aria-label={title} aria-busy={busy}
      className={cn("flex w-full min-w-0 flex-col gap-3 rounded-card bg-background p-4 text-sm text-fg-black outline outline-1 outline-fg-grey-200 focus-visible:outline-accent [overflow-wrap:anywhere]", className)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); later(); return; }
        if (busy || (event.target as Element).closest("input,textarea,[contenteditable]") || !/^[1-5]$/.test(event.key)) return;
        const at = Number(event.key) - 1;
        if (options[at]) {
          event.preventDefault();
          answer({ optionIds: [options[at].id] });
        } else if (allowText && at === options.length) {
          event.preventDefault();
          input.current?.focus();
        }
      }}>
      <div className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-700">
        <SoftBadge tone="yellow">{text("待决定", "Needs you")}</SoftBadge>
        <span className="min-w-0 flex-1">{current.context}</span>
        {pending.length > 1 && <div className="flex items-center gap-1">
          <button type="button" className={iconAction} aria-label={text("上一题", "Previous")} onClick={() => page(-1)}><AltArrowLeftLinear size={14} /></button>
          <span>{index + 1} / {pending.length}</span>
          <button type="button" className={iconAction} aria-label={text("下一题", "Next")} onClick={() => page(1)}><AltArrowRightLinear size={14} /></button>
        </div>}
        <button type="button" className="rounded-md px-2 py-1 hover:bg-fg-grey-100" onClick={later}>{text("稍后", "Later")}</button>
      </div>
      <p className="font-medium" aria-live="polite">{title}</p>
      {current.preview}
      {!!options.length && <div className="grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr))]">
        {options.map((option, i) => (
          <button key={option.id} type="button" disabled={busy} aria-keyshortcuts={i < 5 ? String(i + 1) : undefined}
            className="relative flex min-w-0 flex-col gap-2 rounded-xl border border-fg-grey-200 p-2 text-left hover:bg-fg-grey-50 focus-visible:outline-accent disabled:opacity-50"
            onClick={() => answer({ optionIds: [option.id] })}>
            {option.preview}
            <span className="flex items-center gap-2">
              {i < 5 && <kbd className="rounded bg-fg-grey-100 px-1.5 text-xs">{i + 1}</kbd>}
              {option.label}
            </span>
            {option.recommended && <SoftBadge tone="green" className="self-start">{text("推荐", "Recommended")}</SoftBadge>}
            {option.description && <span className="text-xs text-fg-grey-700">{option.description}</span>}
          </button>
        ))}
      </div>}
      {allowText && <div className="flex items-center gap-2">
        {options.length < 5 && <kbd className="rounded bg-fg-grey-100 px-1.5 text-xs">{options.length + 1}</kbd>}
        <input ref={input} className={cn(fieldInput, "min-w-0 flex-1")} aria-label={text("其他回答", "Other answer")}
          placeholder={text("写下其他想法", "Something else")} value={draft} disabled={busy}
          onChange={event => setDrafts({ ...drafts, [id]: event.target.value })}
          onKeyDown={event => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (draft.trim() && !event.repeat) answer({ optionIds: [], text: draft.trim() });
            }
          }} />
        <Button size="sm" disabled={busy || !draft.trim()} onClick={() => answer({ optionIds: [], text: draft.trim() })}>{text("提交", "Submit")}</Button>
      </div>}
      {current.error && <p role="alert" className="text-fg-red-700">{current.error}</p>}
    </div>
  );
}

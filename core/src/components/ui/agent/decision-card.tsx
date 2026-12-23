"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";
import { iconAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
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
  const [cursor, setCursor] = useState<{ id: string; index: number }>();
  const restore = useRef(false);
  const wasHidden = useRef(false);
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
      else if (wasHidden.current) (root.current?.querySelector<HTMLElement>('[role="option"][tabindex="0"],input') ?? root.current)?.focus();
      else root.current?.focus();
      wasHidden.current = hidden;
    }
  }, [current?.id, hidden, reveal]);
  if (!current) return null;
  const { id, title, options, busy } = current;
  const allowText = current.allowText ?? !options.length;
  const draft = drafts[id] ?? "";
  const tiles = options.some(option => option.preview != null);
  const active = cursor?.id === id ? Math.min(cursor.index, options.length - 1) : 0;
  const move = (index: number) => {
    if (index >= options.length && allowText) return input.current?.focus();
    const at = Math.max(0, Math.min(index, options.length - 1));
    setCursor({ id, index: at });
    root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]')[at]?.focus();
  };
  const keycap = (key: number) => key <= 5 && <kbd className="grid size-[22px] shrink-0 place-items-center rounded-md bg-fg-grey-100 font-sans text-xs font-medium text-fg-grey-700 group-hover/decision:bg-fg-grey-200 group-focus-visible/decision:bg-fg-black group-focus-visible/decision:text-background motion-safe:transition-colors motion-safe:duration-[120ms]">{key}</kbd>;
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
  const page = (delta: number, button: HTMLButtonElement) => {
    restore.current = button !== document.activeElement;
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
      className={cn("flex w-full min-w-0 flex-col gap-1 rounded-[14px] bg-background p-1.5 motion-safe:transition-[background-color] motion-safe:duration-[400ms] text-sm leading-5 shadow-lg text-fg-black outline outline-1 outline-fg-grey-200 focus-visible:outline-fg-black [overflow-wrap:anywhere]", className)}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); later(); return; }
        const target = event.target as Element;
        if (busy || target.closest("input,textarea,[contenteditable]")) return;
        if (options.length && (target === root.current || target.closest('[role="option"]'))) {
          const row = target === root.current ? -1 : active;
          const next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1
            : event.key === "ArrowDown" || (tiles && event.key === "ArrowRight") ? row + 1
            : event.key === "ArrowUp" || (tiles && event.key === "ArrowLeft") ? row - 1 : undefined;
          if (next !== undefined) { event.preventDefault(); move(next); return; }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            answer({ optionIds: [options[active].id] });
            return;
          }
        }
        if (!/^[1-5]$/.test(event.key)) return;
        const at = Number(event.key) - 1;
        if (options[at]) {
          event.preventDefault();
          answer({ optionIds: [options[at].id] });
        } else if (allowText && at === options.length) {
          event.preventDefault();
          input.current?.focus();
        }
      }}>
      <div className="-mb-0.5 flex min-h-7 flex-wrap items-center gap-2 max-[350px]:gap-1 pl-1.5 pr-0.5 text-xs leading-5 text-fg-grey-700">
        <span className={cn("rounded-[5px] bg-fg-yellow-50 px-1.5 text-[11px] font-medium leading-[18px] text-fg-yellow-800 dark:bg-fg-yellow-500/15 dark:text-fg-yellow-300", labelTracking(text("待决定", "Needs you")))}>{text("待决定", "Needs you")}</span>
        <span className={cn("min-w-0 flex-1 [text-wrap:balance]", labelTracking(current.context))}>{current.context}</span>
        {pending.length > 1 && <div className="flex items-center gap-1 tabular-nums">
          <button type="button" className={cn(iconAction, "size-6")} aria-label={text("上一题", "Previous")} onClick={event => page(-1, event.currentTarget)}><AltArrowLeftLinear size={14} /></button>
          <span>{index + 1} / {pending.length}</span>
          <button type="button" className={cn(iconAction, "size-6")} aria-label={text("下一题", "Next")} onClick={event => page(1, event.currentTarget)}><AltArrowRightLinear size={14} /></button>
        </div>}
        <button type="button" className={cn("h-6 cursor-pointer rounded-md px-2 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms]", labelTracking(text("稍后", "Later")))} aria-keyshortcuts="Escape" onClick={later}>{text("稍后", "Later")}</button>
      </div>
      <p className="px-1.5 pt-1 pb-0.5 font-medium [text-wrap:balance]" aria-live="polite">{title}</p>
      {current.preview}
      {!!options.length && <div key={id} role="listbox" aria-label={title} aria-orientation={tiles ? "horizontal" : "vertical"}
        className={cn("grid motion-safe:animate-[forge-ledger-fade_260ms_ease]", tiles && "gap-1 [grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr))]")}>
        {options.map((option, i) => (
          <button key={option.id} type="button" role="option" aria-selected={active === i} tabIndex={active === i ? 0 : -1}
            onFocus={() => setCursor({ id, index: i })} disabled={busy} aria-keyshortcuts={i < 5 ? String(i + 1) : undefined}
            className={cn("group/decision relative flex min-h-9 min-w-0 cursor-pointer gap-2.5 rounded-lg pl-1.5 pr-2 py-1 motion-safe:transition-colors motion-safe:duration-[120ms] text-left hover:bg-fg-grey-50 focus-visible:bg-fg-grey-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg-black disabled:cursor-not-allowed disabled:opacity-50",
              tiles ? "min-h-40 flex-col justify-between border border-fg-grey-200 p-2" : "items-center", !tiles && option.description && "py-[3px]")}
            onClick={() => answer({ optionIds: [option.id] })}>
            {option.preview}
            <span className="flex w-full min-w-0 items-center gap-2.5">
              {keycap(i + 1)}
              <span className={cn("min-w-0 flex-1 text-[13px] font-medium leading-5", option.description && "leading-[18px]")}><span className={labelTracking(option.label)}>{option.label}</span>
                {option.description && <span className="mt-0.5 block text-xs font-normal leading-[18px] text-fg-grey-700 [text-wrap:pretty]">{option.description}</span>}
              </span>
              {option.recommended && <span className={cn("shrink-0 rounded-[5px] bg-fg-grey-100 px-1.5 text-[11px] leading-[18px] font-medium text-fg-grey-700", labelTracking(text("推荐", "Recommended")), tiles && "absolute right-2 top-2")}>{text("推荐", "Recommended")}</span>}
            </span>
          </button>
        ))}
      </div>}
      {allowText && <div className="flex min-h-9 items-center gap-2.5 rounded-lg px-1.5 focus-within:ring-1 focus-within:ring-fg-grey-400 hover:bg-fg-grey-50 motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[120ms]">
        {keycap(options.length + 1)}
        <input ref={input} className="h-7 min-w-0 flex-1 bg-transparent text-[13px] outline-none" aria-keyshortcuts={options.length < 5 ? String(options.length + 1) : undefined} aria-label={text("其他回答", "Other answer")}
          placeholder={text("写下其他想法…", "Something else…")} value={draft} disabled={busy}
          onChange={event => setDrafts({ ...drafts, [id]: event.target.value })}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || event.keyCode === 229) return;
            if (!draft && event.key === "ArrowUp" && options.length) { event.preventDefault(); move(options.length - 1); }
            if (event.key === "Enter") {
              event.preventDefault();
              if (draft.trim() && !event.repeat) answer({ optionIds: [], text: draft.trim() });
            }
          }} />
        {draft.trim() && <Button size="sm" disabled={busy} onClick={() => answer({ optionIds: [], text: draft.trim() })}>{text("提交", "Submit")}</Button>}
      </div>}
      {current.error && <p role="alert" className="text-fg-red-700">{current.error}</p>}
    </div>
  );
}

"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircleBold, DangerTriangleBold } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type MetricChange = {
  id: string;
  label: string;
  /** Readable without the decorative arrow, e.g. "Down from 3% to 2%". */
  description: string;
  direction: "up" | "down" | "flat";
  /** A falling error rate is positive. Direction does not imply impact. */
  impact?: "positive" | "negative" | "neutral";
};

export type ChangeSummaryProps = {
  items: MetricChange[];
  title?: ReactNode;
  period?: ReactNode;
  icon?: ReactNode;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ChangeSummary({ items, title, period, icon, locale = "zh", motion = "auto", className }: ChangeSummaryProps) {
  const reduced = useReducedMotion(motion);
  const titleId = useId();
  const heading = title ?? pick(locale, "近期变化", "What's changed");
  return (
    <section aria-labelledby={titleId} data-motion={motion} className={cn("@container min-w-0 w-full max-w-[480px] overflow-hidden rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-[0_0_0_0.5px_rgba(0,0,0,0.06),0_1px_1px_-1px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.05)] dark:ring-1 dark:ring-fg-grey-200", className)}>
      <header className="flex min-h-11 items-center gap-3 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span aria-hidden className="shrink-0 text-fg-grey-700">{icon ?? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.1">
              <path d="M2.5 4h4M9.5 4h1M2.5 8h8M6.5 12h7" />
            </svg>
          )}</span>
          <strong id={titleId} dir="auto" className={cn("min-w-0 font-medium wrap-anywhere", labelTracking(heading))}>{heading}</strong>
        </div>
        {period != null && <span dir="auto" className={cn("max-w-[45%] text-right text-xs leading-[18px] wrap-anywhere text-fg-grey-700", labelTracking(period))}>{period}</span>}
      </header>
      <dl className="[overflow-wrap:anywhere]">
        {items.map((item, index) => (
          <div key={item.id} className={cn("grid min-h-12 grid-cols-1 items-center gap-0.5 px-4 py-3 shadow-[inset_0_1px_var(--fg-grey-100)] hover:bg-fg-grey-100/50 @[264px]:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @[264px]:gap-2 @[380px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @[380px]:gap-4",
              !reduced && "motion-safe:animate-[forge-change-in_520ms_cubic-bezier(0.22,1,0.36,1)_both] transition-[background-color] duration-[140ms]")}
            style={reduced ? undefined : { animationDelay: `${120 + Math.min(index, 8) * 70}ms` }}>
            <dt dir="auto" className={cn("font-medium", labelTracking(item.label))}>{item.label}</dt>
            <dd className="flex items-start gap-2 text-fg-grey-700">
              <span aria-hidden="true" data-direction={item.direction} data-impact={item.impact ?? "neutral"} className={cn("flex size-5 shrink-0 items-center justify-center rounded-[5px]",
                item.impact === "positive" ? "bg-fg-green-50/50 text-fg-green-700" : item.impact === "negative" ? "bg-fg-red-50/70 text-fg-red-700" : "bg-fg-grey-100 text-fg-grey-700")}>
                {item.direction === "flat" ? "–" : (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" className={item.direction === "down" ? "rotate-180" : undefined}>
                    <path d="M6 9.5v-7m-3 3 3-3 3 3" />
                  </svg>
                )}
              </span>
              <span dir="auto" className="min-w-0 text-balance">{item.description}</span>
            </dd>
          </div>
        ))}
      </dl>
      {!items.length && <p className="px-4 py-3 text-sm text-fg-grey-700">{pick(locale, "暂无变化", "No changes")}</p>}
    </section>
  );
}

export type InboxDecision = {
  id: string;
  question: string;
  context?: string;
  options: [string, string];
  /** Set only after the host accepts the choice. */
  answer?: 0 | 1;
  busy?: boolean;
  error?: string;
};

export type DecisionInboxProps = {
  items: InboxDecision[];
  onAnswer: (id: string, choice: 0 | 1) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function InboxGlyph({ complete, reduced }: { complete: boolean; reduced: boolean }) {
  const glyph = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (reduced || !glyph.current?.animate) return;
    const animation = glyph.current.animate([
      { opacity: 0, transform: "scale(.6)" },
      { opacity: 1, transform: "scale(1)" },
    ], { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
    return () => animation.cancel();
  }, [complete, reduced]);
  const Icon = complete ? CheckCircleBold : DangerTriangleBold;
  return <span ref={glyph} aria-hidden className={cn("inline-flex size-4 shrink-0", complete ? "text-fg-green-700" : "text-fg-yellow-700")}>
    <Icon size={16} />
  </span>;
}

function DecisionRow({ item, onAnswer, locale, reduced, history }: {
  history: boolean;
  item: InboxDecision;
  onAnswer: DecisionInboxProps["onAnswer"];
  locale: AgentLocale;
  reduced: boolean;
}) {
  const answered = item.answer !== undefined;
  const detailsId = useId();
  // Closing history must hide archived rows, even if their details were expanded.
  const [archived, archive] = useState(answered);
  const [expanded, expand] = useState(false);
  const collapsed = archived && !expanded;

  const row = useRef<HTMLLIElement>(null);
  const returnFocus = useRef(false);
  if (!answered && (archived || expanded)) {
    archive(false);
    expand(false);
  }
  useEffect(() => {
    if (!answered) return;
    if (returnFocus.current && row.current && (document.activeElement === document.body || row.current.contains(document.activeElement))) {
      const list = row.current.parentElement;
      const next = list?.querySelector<HTMLButtonElement>("li[data-pending] button:not(:disabled)");
      (next ?? list?.parentElement?.querySelector<HTMLButtonElement>("button[data-history]"))?.focus();
    }
    returnFocus.current = false;
    if (archived) return;
    const timer = setTimeout(() => archive(true), 850);
    return () => clearTimeout(timer);
  }, [answered, archived]);
  const hidden = archived && !history;
  useEffect(() => {
    if (hidden && row.current?.contains(document.activeElement)) {
      row.current.closest("section")?.querySelector<HTMLButtonElement>("button[data-history]")?.focus();
    }
  }, [hidden]);
  return (
    <li ref={row} data-decision={item.id} data-archived={archived || undefined} data-pending={!answered || undefined} inert={hidden}
      className={cn("grid [overflow-wrap:anywhere]", hidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr]",
        !reduced && "motion-safe:[transition:grid-template-rows_460ms_cubic-bezier(.22,1,.36,1),opacity_300ms_ease]")}>
      <div className="min-h-0 overflow-hidden">
        <div role="group" aria-label={item.question} aria-busy={item.busy} className="px-4 pt-3.5 pb-4">
          <div id={detailsId} className={cn("grid", history && collapsed ? "grid-rows-[0fr]" : "grid-rows-[1fr]",
            !reduced && "motion-safe:[transition:grid-template-rows_420ms_cubic-bezier(.22,1,.36,1)]")} aria-hidden={history && collapsed}>
            <div className="min-h-0 overflow-hidden">
              <p className="font-medium text-fg-black">{item.question}</p>
              {item.context && <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{item.context}</p>}
            </div>
          </div>
          {item.error && <p role="alert" className="mt-1 text-[13px] text-fg-red-700">{item.error}</p>}
          <div className={cn("flex flex-wrap gap-2", !(history && collapsed) && (item.context ? "mt-3.5" : "mt-3"),
            !reduced && "motion-safe:transition-[margin-top] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]")}>
            {item.answer !== undefined ? (
              <button type="button" aria-expanded={!collapsed} aria-controls={detailsId}
                aria-label={item.question + " · " + pick(locale, "已选择", "Selected") + " · " + item.options[item.answer]}
                onClick={() => { archive(true); expand(collapsed); }}
                className="flex min-h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md bg-fg-green-50/50 px-2 py-1 text-left font-medium text-fg-green-700 focus-visible:outline-accent pointer-coarse:min-h-9">
                <InboxGlyph complete reduced={reduced} />
                <span role="status" className="min-w-0">{pick(locale, "已选择", "Selected")} · {item.options[item.answer]}</span>
                {history && <svg aria-hidden="true" viewBox="0 0 12 12" className={cn("size-3 shrink-0", !collapsed && "rotate-180", !reduced && "motion-safe:transition-transform motion-safe:duration-200")}>
                  <path d="m2.5 4.5 3.5 3.5 3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>}
              </button>
            ) : ([0, 1] as const).map(choice => (
              <button type="button" key={choice} className={cn("min-h-7 min-w-0 max-w-full cursor-pointer rounded-md px-2.5 py-1 font-medium focus-visible:outline-accent disabled:cursor-wait disabled:opacity-50 pointer-coarse:min-h-9", labelTracking(item.options[choice]),
                !reduced && "motion-safe:[transition:background-color_140ms,opacity_140ms,scale_160ms] motion-safe:enabled:active:scale-[.97]",
                choice ? "bg-background text-fg-black shadow-sm ring-[0.5px] ring-fg-grey-200 dark:ring-fg-grey-300 enabled:hover:bg-fg-grey-100" : "bg-foreground text-background enabled:hover:opacity-85")} disabled={item.busy}
                onClick={() => { returnFocus.current = true; onAnswer(item.id, choice); }}>{item.options[choice]}</button>
            ))}
          </div>
        </div>
      </div>
    </li>
  );
}

export function DecisionInbox({ items, onAnswer, locale = "zh", motion = "auto", className }: DecisionInboxProps) {
  const reduced = useReducedMotion(motion);
  const count = items.filter(item => item.answer === undefined).length;
  const done = items.length - count;
  const [history, setHistory] = useState(false);
  if (!done && history) setHistory(false);
  const historyButton = useRef<HTMLButtonElement>(null);
  const listId = useId();
  return (
    <section onKeyDown={event => {
      if (!history || event.key !== "Escape" || event.nativeEvent.isComposing) return;
      event.preventDefault();
      event.stopPropagation();
      setHistory(false);
      historyButton.current?.focus();
    }} className={cn("w-full min-w-0 max-w-[440px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-[0_0_0_0.5px_rgba(0,0,0,0.06),0_1px_1px_-1px_rgba(0,0,0,0.1),0_1px_2px_rgba(0,0,0,0.05)] dark:ring-1 dark:ring-fg-grey-300", className)}>
      <div className="flex min-h-11 flex-wrap items-center gap-2 border-b-[0.5px] border-fg-grey-100 px-4 py-1 font-medium dark:border-fg-grey-200">
        <InboxGlyph complete={!count} reduced={reduced} />
        <span role="status">{count ? pick(locale, `${count} 项待决定`, count === 1 ? "1 needs your input" : `${count} need your input`) : pick(locale, "暂无待决事项", "All caught up")}</span>
        {done > 0 && <button ref={historyButton} type="button" data-history aria-controls={listId} aria-pressed={history} onClick={() => setHistory(!history)}
          className="ml-auto min-h-7 cursor-pointer rounded-md px-2 text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-accent aria-pressed:bg-fg-grey-100">
          {pick(locale, `已答 ${done}`, `${done} answered`)}
        </button>}
      </div>
      <ul id={listId} className="[&>li+li>div>div]:border-t-[0.5px] [&>li+li>div>div]:border-fg-grey-100 dark:[&>li+li>div>div]:border-fg-grey-200">
        {items.map(item => <DecisionRow key={item.id} item={item} onAnswer={onAnswer} locale={locale} reduced={reduced} history={history} />)}
      </ul>
      {!count && !history && <p className="px-4 py-3.5 text-fg-grey-700">{pick(locale, "已全部处理，新的待决事项会显示在这里。", "Nothing waiting on you – new decisions show up here.")}</p>}
    </section>
  );
}

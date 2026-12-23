"use client";

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle";
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear, CheckCircleLinear } from "../../../icons";
import { AgentCard, fieldInput } from "../../../internal/agent-kit";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type QuestionOption = {
  id: string;
  label: string;
  description?: string;
  /** Marks the option the agent would pick. */
  recommended?: boolean;
};

export type QuestionItem = {
  id: string;
  title: string;
  description?: string;
  options: QuestionOption[];
  multiple?: boolean;
  /** Adds a free-text field. Defaults to on when there are no options. */
  allowText?: boolean;
  textPlaceholder?: string;
};

export type QuestionAnswer = { optionIds: string[]; text?: string };

export type QuestionLabels = Partial<Record<"skip" | "skipSubmit" | "continue" | "submit" | "cancel" | "previous" | "next" | "sent" | "skipped", string>>;

export type QuestionProps = {
  questions: QuestionItem[];
  /** Called once with every answer; skipped questions are left out. */
  onSubmit: (answers: Record<string, QuestionAnswer>) => void;
  /** Adds a cancel button that drops the whole question. */
  onCancel?: () => void;
  /** Adds a skip button per question; the last skip submits what was answered. */
  skippable?: boolean;
  /**
   * Once answered, pass the answers back: the card shows what was chosen. Without it the card shows
   * a short "答案已提交" status after submitting.
   */
  answers?: Record<string, QuestionAnswer>;
  /**
   * A single single-choice question submits on click, and a single choice moves to the next question,
   * unless this is set; then every step waits for Continue.
   */
  confirm?: boolean;
  disabled?: boolean;
  submitLabel?: string;
  labels?: QuestionLabels;
  locale?: AgentLocale;
  size?: "md" | "sm";
  motion?: MotionPreference;
  className?: string;
};

// "统计范围：本月", but "怎么处理？本月" — a question mark already ends the label.
const withColon = (title: string) => (/[？?：:]$/.test(title.trim()) ? `${title.trim()} ` : `${title}：`);

const describe = (item: QuestionItem, answer: QuestionAnswer | undefined) => [
  ...item.options.filter(option => answer?.optionIds.includes(option.id)).map(option => option.label),
  ...(answer?.text ? [answer.text] : []),
].join("、");

const card = "w-full rounded-[14px] text-[13px] leading-5 tracking-normal text-fg-black [overflow-wrap:anywhere]";
const action = "inline-flex min-h-6 cursor-pointer items-center justify-center rounded-md px-2 text-xs leading-5 motion-safe:transition-colors motion-safe:duration-[140ms] text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-45";

/**
 * The agent asks before it guesses, in ApprovalCard's card: one or several questions with radio or
 * check options, free text, a pager and keyboard answers (1–9 picks, Enter continues). Answered, it
 * shows what was chosen.
 */
export function Question(props: QuestionProps) {
  return <QuestionBody {...props} />;
}

function QuestionBody({ choice, motion = "auto", questions, onSubmit, onCancel, skippable = false, answers: answered, confirm = false, disabled = false, submitLabel, labels = {}, locale = "zh", size = "md", className }: QuestionProps & { choice?: Pick<ChoiceCardProps, "task" | "facts"> }) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Record<string, QuestionAnswer>>({});
  const [sent, setSent] = useState(false);
  const submitted = useRef(false);
  const status = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const previous = useRef(step);
  useEffect(() => {
    if (previous.current === step) return;
    previous.current = step;
    const group = body.current?.closest<HTMLElement>('[role="group"]');
    (questions[step]?.options.length ? group : body.current?.querySelector("input") ?? group)?.focus({ preventScroll: true });
  }, [step, questions]);
  useEffect(() => { if (sent) status.current?.focus({ preventScroll: true }); }, [sent]);
  const text = {
    skip: pick(locale, "跳过", "Skip"), skipSubmit: pick(locale, "跳过并提交", "Skip and submit"), continue: pick(locale, "继续", "Continue"),
    submit: submitLabel ?? pick(locale, "提交", "Submit"), cancel: pick(locale, "取消", "Cancel"), previous: pick(locale, "上一题", "Previous question"),
    next: pick(locale, "下一题", "Next question"), sent: pick(locale, "答案已提交", "Answers sent"), skipped: pick(locale, "未回答", "Skipped"), ...labels,
  };
  // A double click on submit must not send twice.
  const submit = (next: Record<string, QuestionAnswer>) => {
    if (submitted.current) return;
    submitted.current = true;
    onSubmit(next);
    if (!answered) setSent(true);
  };

  if (sent && !answered) {
    return (
      <AgentCard size={size} className={cn(card, className)} data-state="sent">
        <div ref={status} role="status" tabIndex={-1} className="flex items-center gap-2 font-medium outline-none">
          <CheckCircleLinear size={18} color="var(--fg-green-500)" />{text.sent}
        </div>
      </AgentCard>
    );
  }

  if (answered) {
    return (
      <AgentCard size={size} className={cn(card, className)} data-state="answered">
        <div ref={status} role="status" tabIndex={-1} className="flex flex-col gap-2 outline-none">
          {questions.map(item => (
            <p key={item.id} className="flex items-start gap-2 text-[13px]">
              {answered[item.id] ? <CheckCircleLinear size={16} className="mt-0.5 shrink-0 text-fg-green-700" /> : <span aria-hidden className="w-4 shrink-0 text-center text-fg-grey-700">–</span>}
              <span className="min-w-0 text-fg-grey-700">{withColon(item.title)}<span className="font-medium text-fg-black">{describe(item, answered[item.id]) || text.skipped}</span></span>
            </p>
          ))}
        </div>
      </AgentCard>
    );
  }

  const item = questions[step];
  if (!item) return null;
  const answer = draft[item.id] ?? { optionIds: [] };
  const last = step === questions.length - 1;
  const instant = questions.length === 1 && !item.multiple && !confirm;
  // Picking none of several options is a valid answer.
  const ready = Boolean(item.multiple) || answer.optionIds.length > 0 || Boolean(answer.text?.trim());
  const withText = item.allowText ?? item.options.length === 0;
  const showSubmit = !instant || withText;

  const mode = item.multiple ? pick(locale, "可多选", "Select any") : item.options.length ? pick(locale, "单选", "Choose one") : pick(locale, "补充说明", "Notes");
  const pending = pick(locale, choice ? "待选择" : "待回答", "Needs you");
  const recommended = pick(locale, "推荐", "Recommended");
  const keycap = cn("grid shrink-0 place-items-center rounded-md bg-fg-grey-100 tabular-nums text-fg-grey-700 before:content-[attr(data-number)]",
    choice ? "size-[22px] text-xs leading-4 group-hover:bg-fg-black/[.09] group-focus-visible:text-fg-black" : "size-5 text-[11px] leading-5",
    motion !== "none" && "motion-safe:transition-colors motion-safe:duration-[120ms]");

  const update = (next: QuestionAnswer) => setDraft(current => ({ ...current, [item.id]: next }));
  const advance = (next = draft) => {
    if (last) submit(next);
    else setStep(step + 1);
  };
  const skip = () => {
    const next = { ...draft };
    delete next[item.id];
    setDraft(next);
    if (last) submit(next); else setStep(step + 1);
  };
  const choose = (option: QuestionOption) => {
    if (disabled) return;
    if (item.multiple) {
      update({ ...answer, optionIds: answer.optionIds.includes(option.id) ? answer.optionIds.filter(id => id !== option.id) : [...answer.optionIds, option.id] });
      return;
    }
    const next = { ...draft, [item.id]: { ...answer, optionIds: [option.id] } };
    setDraft(next);
    if (instant) submit(next);
    else if (!confirm && questions.length > 1 && !last) setStep(step + 1);
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (disabled || event.target instanceof HTMLInputElement || event.nativeEvent.isComposing || event.keyCode === 229 ||
      event.defaultPrevented || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (choice && ["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      const rows = Array.from(body.current?.querySelectorAll<HTMLButtonElement>("button[data-choice]") ?? []);
      if (!rows.length || (event.target !== event.currentTarget && !(event.target as Element).closest("[data-choice]"))) return;
      const current = rows.indexOf(event.target as HTMLButtonElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 :
        event.key === "ArrowUp" ? Math.max(current - 1, 0) : Math.min(current + 1, rows.length - 1);
      event.preventDefault();
      rows[next]?.focus();
      return;
    }
    const index = Number(event.key) - 1;
    if (index >= 0 && index < item.options.length) { event.preventDefault(); choose(item.options[index]); }
    else if (withText && index === item.options.length) {
      event.preventDefault();
      body.current?.querySelector("input")?.focus();
    }
    else if (event.key === "Enter" && event.target === event.currentTarget && ready && showSubmit) { event.preventDefault(); advance(); }
  };

  const pager = (questions.length > 1 || skippable) && (
    <span className="flex items-center gap-1 text-xs leading-5 tabular-nums text-fg-grey-700">
      <button type="button" aria-label={text.previous} disabled={disabled || step === 0} onClick={() => setStep(step - 1)} className={cn(action, "min-h-[22px] w-[22px] px-0")}>
        <AltArrowLeftLinear size={14} />
      </button>
      {step + 1} / {questions.length}
      <button type="button" aria-label={text.next} disabled={disabled || last || !ready} onClick={() => setStep(step + 1)} className={cn(action, "min-h-[22px] w-[22px] px-0")}>
        <AltArrowRightLinear size={14} />
      </button>
    </span>
  );

  return (
    <AgentCard
      size={size}
      className={cn(card, "focus-visible:outline-foreground", (choice || size === "md") && "shadow-lg", choice && "max-w-[600px] rounded-[14px]!", className)}
      bodyClassName="px-1.5! py-1.5"
      role="group"
      aria-label={item.title}
      tabIndex={disabled ? -1 : 0}
      onKeyDown={onKeyDown}
    >
      <div className={cn("grid grid-rows-[1fr]", motion !== "none" && "motion-safe:transition-[grid-template-rows] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(0.23,1,0.32,1)] motion-safe:starting:grid-rows-[0fr]")}>
        <div className="-m-1 min-h-0 overflow-hidden">
          <div ref={body} key={item.id} className={cn("flex min-w-0 flex-col gap-1 p-1", motion !== "none" && "motion-safe:animate-[forge-ledger-fade_260ms_ease_both]")}>
            {(choice || pager || skippable) && <div className="-mb-0.5 flex min-h-7 flex-wrap items-center gap-x-1.5 pr-0.5 pl-1.5 text-xs leading-5">
              <span className={cn("rounded-[5px] bg-fg-yellow-50 px-1.5 text-[11px] font-medium leading-[18px] text-fg-yellow-800", labelTracking(pending))}>{pending}</span>
              <span className={cn("mr-auto min-w-0 truncate text-fg-grey-700", labelTracking(choice?.task ?? mode))}>{choice?.task ?? mode}</span>
              {choice && onCancel && <button type="button" className={cn(action, labelTracking(text.cancel))} disabled={disabled} onClick={onCancel}>{text.cancel}</button>}
              {pager}
              {skippable && <button type="button" className={cn(action, labelTracking(last ? text.skipSubmit : text.skip))} disabled={disabled} onClick={skip}>{last ? text.skipSubmit : text.skip}</button>}
            </div>}
            <div className="flex flex-col gap-0.5 px-1.5 pt-1 pb-0.5">
              <p className={cn("text-sm font-medium leading-5", choice && "text-balance", labelTracking(item.title))}>{item.title}</p>
              {item.description && <p className="text-xs leading-[18px] text-fg-grey-700">{item.description}</p>}
            </div>
            {!!choice?.facts?.length && <dl className="grid grid-cols-[minmax(0,4.25rem)_minmax(0,1fr)] gap-y-0.5 px-1.5 py-[3px] text-[13px] leading-5">
              {choice.facts.map(({label, value}, i) => <div className="contents" key={i}>
                <dt className={cn("pr-2 text-fg-grey-700", labelTracking(label))}>{label}</dt>
                <dd className="min-w-0 wrap-anywhere">{value}</dd>
              </div>)}
            </dl>}
            {item.options.length > 0 && (
              <div className={cn("flex flex-col", !choice && "gap-1")}>
                {item.options.map((option, index) => {
                  const on = answer.optionIds.includes(option.id);
                  return (
                    <TogglePrimitive
                      key={option.id}
                      data-choice={choice ? option.id : undefined}
                      disabled={disabled}
                      pressed={on}
                      aria-keyshortcuts={index < 9 ? String(index + 1) : undefined}
                      onPressedChange={() => choose(option)}
                      className={cn("group flex min-w-0 cursor-pointer items-center gap-2.5 px-1.5 text-left text-[13px] leading-5 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[120ms] disabled:cursor-not-allowed disabled:opacity-50", choice ? "min-h-9 rounded-lg py-1" : option.description ? "rounded-[10px] py-1.5" : "rounded-[10px] py-2", on ? "bg-fg-grey-100" : "hover:bg-fg-grey-50")}
                    >
                      <span aria-hidden data-number={index + 1} className={cn(keycap, on && "bg-foreground text-background")} />
                      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="flex flex-wrap items-center gap-x-2 font-medium">
                          <span className={labelTracking(option.label)}>{option.label}</span>
                          {option.recommended && <span className={cn("rounded-[5px] bg-fg-grey-100 px-1.5 text-[11px] font-normal leading-[18px] text-fg-grey-700", labelTracking(recommended))}>{recommended}</span>}
                        </span>
                        {option.description && <span className="text-xs leading-[18px] text-fg-grey-700">{option.description}</span>}
                      </span>
                      {on && <CheckCircleLinear aria-hidden size={16} className="shrink-0" />}
                    </TogglePrimitive>
                  );
                })}
              </div>
            )}
            {withText && (
              <div className="flex min-h-9 items-center gap-2.5 px-1.5">
                {item.options.length > 0 && <span aria-hidden data-number={item.options.length + 1} className={keycap} />}
                <input
                  aria-keyshortcuts={item.options.length < 9 ? String(item.options.length + 1) : undefined}
                  value={answer.text ?? ""}
                  disabled={disabled}
                  onChange={event => update({ ...answer, text: event.target.value })}
                  onKeyDown={event => {
                    if (event.key === "Enter" && !disabled && ready && !event.repeat && !event.nativeEvent.isComposing && event.keyCode !== 229) {
                      event.preventDefault();
                      advance();
                    }
                  }}
                  placeholder={item.textPlaceholder ?? (item.options.length ? pick(locale, "或者直接写", "Or type your own") : pick(locale, "填写回答", "Type your answer"))}
                  aria-label={item.textPlaceholder ?? item.title}
                  className={cn(fieldInput, "h-7 min-w-0 flex-1 rounded-md px-2 py-1 text-[13px] leading-5 focus:outline-foreground")}
                />
              </div>
            )}
            {(showSubmit || (onCancel && !choice)) && <div className="flex min-h-9 flex-wrap items-center justify-end gap-1.5 px-1.5 py-1">
              {item.options.length > 1 && size === "md" && <span className="mr-auto text-xs leading-[18px] text-fg-grey-700">{pick(locale, "可按数字键选择", "Press a number to pick")}</span>}
              {onCancel && !choice && <button type="button" className={cn(action, labelTracking(text.cancel))} disabled={disabled} onClick={onCancel}>{text.cancel}</button>}
              {showSubmit && <button type="button" className={cn(action, labelTracking(last ? text.submit : text.continue), "min-h-7 bg-foreground px-3 text-background hover:bg-foreground hover:text-background hover:opacity-90")} disabled={disabled || !ready} onClick={() => advance()}>{last ? text.submit : text.continue}</button>}
            </div>}
          </div>
        </div>
      </div>
    </AgentCard>
  );
}

/* ───────────────── ChoiceCard (single question, AideUI Agent harness) ───────────────── */

export type ChoiceOption = { id: string; label: string; description?: string };
export type ChoiceAnswer = { optionId: string } | { optionIds: string[] } | { text: string };

export type ChoiceCardProps = {
  /** Context and facts to review before choosing a candidate. */
  task?: string;
  facts?: { label: string; value: ReactNode }[];
  motion?: MotionPreference;
  title: string;
  options: ChoiceOption[];
  multiple?: boolean;
  allowText?: boolean;
  disabled?: boolean;
  /** What was chosen once answered; the card then shows it instead of the controls. */
  answered?: ReactNode;
  onAnswer: (answer: ChoiceAnswer) => void;
  onCancel?: () => void;
  locale?: AgentLocale;
};

/** One question from the agent, answered with one of its real candidates. A shorthand for `Question`. */
export function ChoiceCard({ title, task, facts, motion = "auto", options, multiple = false, allowText = false, disabled = false, answered, onAnswer, onCancel, locale = "zh" }: ChoiceCardProps) {
  if (answered) {
    return (
      <p role="status" className={cn("flex min-w-0 items-start gap-2 px-3 text-[13px] leading-5 text-fg-grey-700 wrap-anywhere",
        motion !== "none" && "motion-safe:transition-opacity motion-safe:duration-[260ms] motion-safe:starting:opacity-0")}>
        <CheckCircleLinear size={16} className="mt-0.5 shrink-0 text-fg-green-700" />
        <span>{withColon(title)}<span className="font-medium text-fg-black">{answered}</span></span>
      </p>
    );
  }
  return (
    <QuestionBody
      choice={{ task, facts }}
      motion={motion}
      size="sm"
      locale={locale}
      disabled={disabled}
      onCancel={onCancel}
      submitLabel={multiple ? pick(locale, "提交选择", "Submit") : pick(locale, "继续", "Continue")}
      questions={[{ id: "choice", title, options, multiple, allowText, textPlaceholder: allowText && options.length ? pick(locale, "或填写名称、ID", "Or enter a name or ID") : undefined }]}
      onSubmit={answers => {
        const answer = answers.choice ?? { optionIds: [] };
        if (multiple) onAnswer({ optionIds: answer.optionIds });
        else if (answer.optionIds[0]) onAnswer({ optionId: answer.optionIds[0] });
        else if (answer.text?.trim()) onAnswer({ text: answer.text.trim() });
      }}
    />
  );
}

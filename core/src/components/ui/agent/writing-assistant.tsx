"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ArrowUpLinear, MicrophoneLinear, PlusLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { sendAction, iconAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { StreamingAnswer, type StreamingAnswerStatus } from "./streaming-answer";

export type WritingTurn = {
  id: string;
  prompt: string;
  answer: string;
  status?: StreamingAnswerStatus;
};

export type WritingDictation = {
  /** Each partial transcript replaces the previous partial text. */
  update: (transcript: string) => void;
  finish: (transcript: string) => void;
  fail: (message: string) => void;
};

export type WritingAssistantProps = {
  turns: WritingTurn[];
  suggestions: string[];
  onSend: (prompt: string) => void;
  /** Start recognition only on user request. Return controls to finish or abort. */
  onDictate?: (events: WritingDictation) => { stop: () => void; abort: () => void };
  /** Clear the conversation in the host and reset the local draft. */
  onNewChat?: () => void;
  title?: string;
  welcome?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const lights = [
  { color: "bg-[color-mix(in_oklch,var(--fg-red-400)_52%,var(--fg-violet-400))]", box: "-left-[18%] bottom-[6%] h-[40%] w-[58%]", duration: 6000,
    middle: "translate(55%, -22%) scale(1.25)", end: "translate(20%, 14%) scale(.85)" },
  { color: "bg-[var(--fg-violet-400)]", box: "-right-[16%] bottom-[12%] h-[42%] w-[54%]", duration: 7000,
    middle: "translate(-55%, 24%) scale(.85)", end: "translate(-22%, -16%) scale(1.25)" },
  { color: "bg-[color-mix(in_oklch,var(--fg-blue-400)_55%,var(--fg-cyan-500))]", box: "left-[22%] -bottom-[22%] h-[40%] w-[62%]", duration: 5500,
    middle: "translate(-45%, -26%) scale(1.2)", end: "translate(30%, -10%) scale(.88)" },
];

function WritingGlow({ quiet, reduced }: { quiet: boolean; reduced: boolean }) {
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced || !layer.current) return;
    const animations = lights.map(({ middle, end, duration }, i) => layer.current?.children[i]?.animate?.(
      ["translate(0) scale(1)", middle, end].map(transform => ({ transform, easing: "ease-in-out" })),
      { duration, direction: "alternate", iterations: Infinity },
    ));
    return () => animations.forEach(animation => animation?.cancel());
  }, [reduced]);
  return <div ref={layer} aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden",
    !reduced && "motion-safe:transition-opacity motion-safe:duration-[600ms]", quiet ? "opacity-[0.035]" : "opacity-[0.16]")}>
    {lights.map(light => <span key={light.color} className={cn("absolute rounded-full blur-[42px]", light.color, light.box)} />)}
  </div>;
}

function WritingMark() {
  const fill = useId();
  return <svg aria-hidden viewBox="0 0 16 16" className="size-4 shrink-0">
    <defs><linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
      <stop stopColor="color-mix(in oklch,var(--fg-red-400) 52%,var(--fg-violet-400))" /><stop offset=".5" stopColor="var(--fg-violet-400)" /><stop offset="1" stopColor="color-mix(in oklch,var(--fg-blue-400) 55%,var(--fg-cyan-500))" />
    </linearGradient></defs>
    <path fill={"url(#" + fill + ")"} d="M8 1.5Q8.5 5.5 12.5 6Q8.5 6.5 8 10.5Q7.5 6.5 3.5 6Q7.5 5.5 8 1.5M12 10Q12.3 11.7 14 12Q12.3 12.3 12 14Q11.7 12.3 10 12Q11.7 11.7 12 10" />
  </svg>;
}

/** A compact writing conversation with suggestions and optional live dictation. */
export function WritingAssistant({ turns, suggestions, onSend, onDictate, onNewChat, title = "Atlas", welcome, locale = "zh", motion = "auto", className }: WritingAssistantProps) {
  const reduced = useReducedMotion(motion);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const session = useRef<ReturnType<NonNullable<WritingAssistantProps["onDictate"]>> | null>(null);
  const generation = useRef(0);
  const field = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const last = turns.at(-1);
  const busy = last?.status === "streaming";
  useEffect(() => () => {
    generation.current++;
    session.current?.abort();
    session.current = null;
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [last?.id, last?.answer]);

  function send(text: string) {
    if (busy || !text.trim()) return;
    setError("");
    setDraft("");
    onSend(text.trim());
    field.current?.focus({ preventScroll: true });
  }

  function dictate() {
    if (!onDictate) return;
    if (session.current) {
      const current = session.current;
      try {
        current.stop();
      } catch {
        if (session.current !== current) return;
        generation.current++;
        session.current = null;
        setListening(false);
        setError(pick(locale, "无法结束听写，请检查输入后手动发送。", "Could not stop dictation. Check your draft and send manually."));
        current.abort();
      }
      return;
    }
    const token = ++generation.current;
    const prefix = draft;
    setError("");
    setListening(true);
    function close() {
      generation.current++;
      session.current = null;
      setListening(false);
    }
    function fail(message: string) {
      if (generation.current !== token) return;
      close();
      setError(message);
    }
    try {
      const controls = onDictate({
        update: text => { if (generation.current === token) setDraft(prefix + text); },
        finish: text => {
          if (generation.current !== token) return;
          close();
          if (text.trim()) send(prefix + text);
          else setDraft(prefix);
        },
        fail,
      });
      if (generation.current === token) session.current = controls;
    } catch {
      fail(pick(locale, "无法启动听写，请用键盘输入。", "Dictation unavailable. Please type instead."));
    }
  }

  const placeholder = pick(locale, "输入写作需求…", "Ask anything…");
  const enter = motion !== "none" && "motion-safe:animate-[forge-fade-up_380ms_cubic-bezier(0.22,1,0.36,1)_both]";
  const subtitle = pick(locale, "你的写作助手", "Your writing companion.");
  return (
    <section data-ask-ai-response="compact" className={cn("forge-surface-card relative isolate mx-auto flex w-full max-w-[380px] flex-col overflow-hidden rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-foreground/[0.06]", className)}>
      <header className="flex min-h-[61px] items-center justify-between gap-3 border-b border-foreground/[0.06] py-2.5 pr-3 pl-4">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-medium"><WritingMark /><span title={title} className="truncate">{title}</span></h3>
          <p title={subtitle} className="mt-0.5 truncate text-xs leading-[18px] text-fg-grey-700">{subtitle}</p>
        </div>
        {last && onNewChat && <button type="button" className={cn(iconAction, "cursor-pointer rounded-md text-fg-grey-600", !reduced && "motion-safe:starting:scale-80 motion-safe:starting:opacity-0 motion-safe:transition-[color,background-color,opacity,scale] motion-safe:duration-[160ms,160ms,220ms,320ms]")} aria-label={pick(locale, "新会话", "New chat")} onClick={() => {
          generation.current++;
          session.current?.abort();
          session.current = null;
          setListening(false); setDraft(""); setError(""); onNewChat();
          field.current?.focus();
        }}><PlusLinear size={16} aria-hidden /></button>}
      </header>
      <div className="relative isolate flex h-[340px] flex-col">
        <WritingGlow quiet={!!last} reduced={reduced} />
      {last ? (
        <div ref={log} role="log" aria-live="polite" aria-busy={busy} className="flex min-h-0 flex-1 flex-col overflow-y-auto [overflow-wrap:anywhere]">
          <div className="mt-auto shrink-0 space-y-3 px-4 pt-4 pb-3.5">
            {turns.map(turn => <div key={turn.id} className={cn("space-y-3", !reduced && "motion-safe:animate-[forge-fade-up_320ms_cubic-bezier(0.22,1,0.36,1)_both]")}>
              <p dir="auto" className="ml-auto w-fit max-w-[90%] rounded-[10px] bg-foreground/[0.06] px-2.5 py-1.5 whitespace-pre-wrap">{turn.prompt}</p>
              {turn.status === "streaming" && !turn.answer ?
                <p role="status" className={cn("w-fit text-fg-grey-600", !reduced && "motion-safe:animate-[forge-shimmer_1600ms_linear_infinite] motion-safe:bg-linear-to-r motion-safe:from-fg-grey-600 motion-safe:via-fg-black motion-safe:to-fg-grey-600 motion-safe:bg-size-[200%_100%] motion-safe:bg-clip-text motion-safe:text-transparent")}>
                  {pick(locale, "正在写作…", "Writing…")}
                </p> :
                <StreamingAnswer size="sm" text={turn.answer} status={turn.status} locale={locale} motion={motion} duration={180}
                  className="[&_.forge-streaming-body]:text-[13px] [&_.forge-streaming-body]:leading-5" />}
            </div>)}
          </div>
        </div>
      ) : (
        <div className={cn("flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4", enter)}>
          <p dir="auto" className="mt-auto text-[15px] leading-6 font-medium wrap-anywhere text-fg-black">{welcome ?? pick(locale, "今天想写点什么？", "What should we write?")}</p>
          <div className="flex flex-wrap gap-1.5">{suggestions.map(text => (
            <button type="button" key={text} disabled={listening} title={text} dir="auto"
              className={cn("min-h-7 max-w-full cursor-pointer rounded-md bg-background/70 px-2.5 py-1 text-left font-medium wrap-anywhere text-fg-grey-700 hover:bg-background hover:text-fg-black disabled:cursor-default disabled:opacity-50",
                !reduced && "motion-safe:transition-[color,background-color,scale] motion-safe:duration-[160ms] active:scale-[0.98]", labelTracking(text))} onClick={() => send(text)}>{text}</button>
          ))}</div>
        </div>
      )}
      {error && <p role="alert" className="max-h-16 overflow-auto px-4 text-xs leading-[18px] wrap-anywhere text-fg-red">{error}</p>}
      <div className="flex min-h-11 shrink-0 items-end gap-1 pt-1.5 pr-2.5 pb-2.5 pl-4 focus-within:ring-1 focus-within:ring-foreground/35 focus-within:ring-inset">
        <textarea ref={field} rows={1} dir="auto" aria-label={placeholder} placeholder={placeholder} readOnly={listening} value={draft}
          className="max-h-[88px] min-h-7 min-w-0 flex-1 resize-none bg-transparent py-1 pr-1 text-[13px] leading-5 text-fg-black outline-none [field-sizing:content] placeholder:text-fg-grey-500"
          onChange={event => setDraft(event.target.value)} onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
              event.preventDefault();
              if (!listening) send(draft);
            }
          }} />
        {onDictate && <button type="button" className={cn(iconAction, "relative cursor-pointer rounded-md text-fg-grey-600", listening && "bg-foreground/10 text-fg-black")} aria-pressed={listening} disabled={busy} onClick={dictate}
          aria-label={listening ? pick(locale, "结束听写", "Stop dictation") : pick(locale, "开始听写", "Start dictation")}>
          {listening ? <span aria-hidden className="flex items-center gap-0.5">
            {!reduced && <span className="absolute inset-0 rounded-md ring-1 ring-foreground/20 motion-safe:animate-[ping_1600ms_ease-out_infinite]" />}
            {[6, 12, 8].map((height, i) => <span key={height} className={cn("w-0.5 rounded-full bg-current", !reduced && "motion-safe:animate-[forge-activity-grow_600ms_ease-in-out_infinite_alternate]")}
              style={{ height, animationDelay: i * -160 + "ms" }} />)}
          </span> : <MicrophoneLinear size={16} aria-hidden />}
        </button>}
        {draft.trim() && !listening && <button type="button" aria-label={pick(locale, "发送", "Send")} className={cn(sendAction, "cursor-pointer rounded-md bg-foreground text-background")} disabled={busy} onClick={() => send(draft)}><ArrowUpLinear size={16} aria-hidden /></button>}
      </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpLinear, MicrophoneLinear, StarsLinear, StopBold } from "../../../icons";
import { AgentCard, sendAction, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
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
  title?: string;
  welcome?: string;
  locale?: AgentLocale;
  className?: string;
};

/** A compact writing conversation with suggestions and optional live dictation. */
export function WritingAssistant({ turns, suggestions, onSend, onDictate, title = "Atlas", welcome, locale = "zh", className }: WritingAssistantProps) {
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [error, setError] = useState("");
  const session = useRef<ReturnType<NonNullable<WritingAssistantProps["onDictate"]>> | null>(null);
  const generation = useRef(0);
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

  const placeholder = pick(locale, "输入写作需求…", "What do you need?");
  return (
    <AgentCard className={cn("relative isolate overflow-hidden", className)} bodyClassName="flex min-h-96 flex-col gap-4 py-4">
      <div aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-64 bg-[radial-gradient(ellipse_at_70%_55%,var(--fg-violet-200),transparent_65%),radial-gradient(ellipse_at_30%_95%,var(--fg-blue-200),transparent_60%)] motion-safe:transition-opacity motion-safe:duration-700", last ? "opacity-20" : "opacity-70")} />
      <div>
        <h3 className="flex items-center gap-1.5 text-sm font-semibold text-fg-black"><StarsLinear size={16} className="text-fg-violet-500" />{title}</h3>
        <p className="mt-1 text-xs text-fg-grey-700">{pick(locale, "你的写作助手", "Your writing companion")}</p>
      </div>
      {last ? (
        <div ref={log} role="log" aria-busy={busy} className="max-h-80 flex-1 space-y-4 overflow-y-auto pr-1 text-sm [overflow-wrap:anywhere]">
          {turns.map(turn => <div key={turn.id} className="space-y-3">
            <p className="ml-auto w-fit max-w-[90%] whitespace-pre-wrap rounded-xl bg-fg-grey-100 px-3 py-2 text-fg-black">{turn.prompt}</p>
            <StreamingAnswer size="sm" text={turn.answer} status={turn.status} locale={locale} />
          </div>)}
        </div>
      ) : (
        <div className="mt-auto space-y-3">
          <p className="text-base font-medium text-fg-black">{welcome ?? pick(locale, "今天想写点什么？", "What should we write?")}</p>
          <div className="flex flex-wrap gap-2">{suggestions.map(text => (
            <button type="button" key={text} disabled={listening} className={cn(rowAction, "h-auto min-h-8 max-w-full rounded-lg py-1 text-left")} onClick={() => send(text)}>{text}</button>
          ))}</div>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-fg-red-500">{error}</p>}
      <div className="flex items-end gap-1 rounded-xl bg-background/80 p-2 focus-within:ring-1 focus-within:ring-accent">
        <textarea rows={2} aria-label={placeholder} placeholder={placeholder} readOnly={listening} value={draft}
          className="min-w-0 flex-1 resize-none bg-transparent px-1 text-sm leading-5 text-fg-black outline-none placeholder:text-fg-grey-500"
          onChange={event => setDraft(event.target.value)} onKeyDown={event => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (!listening) send(draft);
            }
          }} />
        {onDictate && <button type="button" className={cn(iconAction, listening && "text-accent")} aria-pressed={listening} disabled={busy} onClick={dictate}
          aria-label={listening ? pick(locale, "结束听写", "Stop dictation") : pick(locale, "开始听写", "Start dictation")}>
          {listening ? <StopBold size={16} /> : <MicrophoneLinear size={16} />}
        </button>}
        {draft.trim() && !listening && <button type="button" aria-label={pick(locale, "发送", "Send")} className={sendAction} disabled={busy} onClick={() => send(draft)}><ArrowUpLinear size={16} /></button>}
      </div>
    </AgentCard>
  );
}

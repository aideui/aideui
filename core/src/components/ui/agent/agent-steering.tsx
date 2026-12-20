"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, Spinner, accentButton, fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type SteeringNote = { id: string; text: string };
export type SteeringStep = {
  id: string;
  label: string;
  durationMs?: number;
  applied?: SteeringNote[];
};
export type AgentSteeringProps = {
  steps: SteeringStep[];
  /** Zero-based active step. Use steps.length for a finished run. */
  current: number;
  paused: boolean;
  queue: SteeringNote[];
  onPauseChange: (paused: boolean) => void;
  onQueue: (text: string) => void;
  /** A queued note carries its ID so the host can remove it atomically. */
  onInterrupt: (text: string, queuedId?: string) => void;
  onRemove: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

export function AgentSteering({ steps, current, paused, queue, onPauseChange, onQueue, onInterrupt, onRemove, title, locale = "zh", className }: AgentSteeringProps) {
  const [draft, setDraft] = useState("");
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const finished = current >= steps.length;
  const last = current === steps.length - 1;
  const submit = (now: boolean) => {
    const message = draft.trim();
    if (finished || !message) return;
    if (now || last) onInterrupt(message);
    else onQueue(message);
    setDraft("");
  };
  return <AgentCard title={title ?? text("运行中调整", "Steer a run")} className={cn("w-full", className)}
    subtitle={finished ? text("已完成", "Completed") : text(`第 ${current + 1} 步，共 ${steps.length} 步`, `Step ${current + 1} of ${steps.length}`)}
    action={!finished && <button type="button" className={rowAction} onClick={() => onPauseChange(!paused)}>
      {paused ? text("继续", "Resume") : text("暂停", "Pause")}
    </button>}>
    <ol className="grid gap-3 text-sm wrap-anywhere">
      {steps.map((step, i) => <li key={step.id} aria-current={i === current ? "step" : undefined}>
        <div className="flex items-center gap-2">
          <span className="flex size-5 shrink-0 items-center justify-center text-xs text-accent">
            {i < current ? "✓" : i === current && !paused ? <Spinner size={16} /> : i + 1}
          </span>
          <span className={cn("min-w-0 flex-1", i === current ? "font-medium text-fg-black" : "text-fg-grey-500")}>{step.label}</span>
          {step.durationMs !== undefined && i <= current && <span className="text-xs tabular-nums text-fg-grey-500">{formatDuration(step.durationMs, locale)}</span>}
        </div>
        {step.applied?.map(note => <p key={note.id} className="ml-7 mt-1 border-l-2 border-accent pl-2 text-xs leading-5 text-fg-grey-700 motion-safe:animate-[forge-fade-up_240ms_ease-out]">{note.text}</p>)}
      </li>)}
    </ol>
    {!finished && <>
      {!!queue.length && <div className="mt-4 grid gap-2 border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-700">
        <p>{text("等待下一步", "Queued for next step")} · {queue.length}</p>
        {queue.map(note => <div key={note.id} className="flex flex-wrap items-center gap-1 rounded-lg bg-fg-grey-50 p-2">
          <span className="min-w-0 flex-1 basis-24 border-l-2 border-accent pl-2 leading-5 wrap-anywhere">{note.text}</span>
          <button type="button" className={rowAction} onClick={() => onInterrupt(note.text, note.id)}>{text("立即应用", "Now")}</button>
          <button type="button" className={rowAction} aria-label={text("移除", "Remove") + " · " + note.text} onClick={() => onRemove(note.id)}>×</button>
        </div>)}
      </div>}
      <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={event => { event.preventDefault(); submit(false); }}>
        <input className={cn(fieldInput, "flex-1 basis-32")} aria-label={text("补充指令", "Steering note")} value={draft}
          placeholder={text("补充执行要求…", "Steer the agent…")} onChange={event => setDraft(event.target.value)}
          onKeyDown={event => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (!event.repeat) submit(event.metaKey || event.ctrlKey);
          }} />
        <button type="submit" className={accentButton} disabled={!draft.trim()}>{last ? text("立即应用", "Now") : text("下一步", "Queue")}</button>
        {!last && <button type="button" className={rowAction} disabled={!draft.trim()} onClick={() => submit(true)}>{text("立即应用", "Now")}</button>}
      </form>
      <p className="mt-2 text-xs leading-5 text-fg-grey-500">{last ? text("最后一步，回车立即应用", "Last step · Enter to apply now") :
        text("回车排到下一步，⌘ / Ctrl + 回车立即应用", "Enter to queue, ⌘ / Ctrl + Enter to interrupt")}</p>
    </>}
  </AgentCard>;
}

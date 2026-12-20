"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatDuration, pick, type AgentLocale } from "./agent-utils";

export type SequenceParticipant = { id: string; name: string; model?: string; detail?: string };
export type SequenceMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  at: number;
  duration?: number;
  detail?: string;
  reply?: boolean;
  failed?: boolean;
  frame?: "parallel" | "retry";
};
export type AgentSequenceProps = {
  title: ReactNode;
  participants: SequenceParticipant[];
  messages: SequenceMessage[];
  locale?: AgentLocale;
  className?: string;
};

export function AgentSequence({ title, participants, messages, locale = "zh", className }: AgentSequenceProps) {
  const [selection, select] = useState<{ kind: "actor" | "message"; id: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const cols = new Map(participants.map((p, i) => [p.id, i]));
  const name = (id: string) => participants[cols.get(id) ?? -1]?.name;
  const actor = selection?.kind === "actor" ? participants.find(p => p.id === selection.id) : undefined;
  const message = selection?.kind === "message" ? messages.find(m => m.id === selection.id) : undefined;
  const center = (index: number) => 100 * (index + .5) / participants.length;
  return <AgentCard title={title} className={cn("w-full", className)} onKeyDown={e => { if (e.key === "Escape") select(undefined); }}>
    <div className="overflow-x-auto text-xs">
      <div className="relative ml-12 pb-2" style={{ minWidth: participants.length * 112 }}>
        <div className="flex">{participants.map(p => <button key={p.id} type="button"
          className="mx-1 min-w-0 flex-1 cursor-pointer truncate rounded-lg bg-fg-grey-100 p-2 aria-pressed:text-fg-blue"
          aria-pressed={actor === p} onClick={() => select({ kind: "actor", id: p.id })}>{p.name}</button>)}</div>
        {participants.map((p, i) => <span key={p.id} className="absolute inset-y-0 top-8 border-l border-dashed border-fg-grey-300" style={{ left: center(i) + "%" }} />)}
        {messages.map((m, i) => {
          const a = cols.get(m.from), b = cols.get(m.to);
          if (a === undefined || b === undefined) return null;
          const first = m.frame && messages[i - 1]?.frame !== m.frame;
          const last = m.frame && messages[i + 1]?.frame !== m.frame;
          const self = a === b;
          const left = center(Math.min(a, b));
          const width = self ? 42 / participants.length : Math.abs(center(a) - center(b));
          return <div key={m.id} className={cn("forge-fade-up relative h-11", m.frame && "border-x border-fg-grey-200",
            first && "mt-1 h-16 rounded-t-lg border-t", last && "rounded-b-lg border-b")}>
            {first && <span className="absolute left-1 top-1 rounded bg-fg-grey-100 px-1.5">{m.frame === "parallel" ? text("并行", "PAR") : text("重试", "Retry")}</span>}
            <span className="absolute -left-12 bottom-1 tabular-nums text-fg-grey-600">{m.at / 1000}s</span>
            <button type="button" aria-pressed={message === m} title={m.label}
              className={cn("absolute bottom-2 h-8 cursor-pointer border-b text-fg-blue", m.reply && "border-dashed text-fg-grey-700",
                self && "h-5 rounded-r-lg border-r border-t", m.failed && "text-fg-red", "aria-pressed:border-b-2")}
              style={{ left: left + "%", width: width + "%" }} onClick={() => select({ kind: "message", id: m.id })}>
              <span className={cn("absolute bottom-1 left-1/2 max-w-full -translate-x-1/2 truncate rounded-md bg-fg-grey-50 px-1",
                self && "bottom-0 right-full left-auto max-w-[200%] translate-x-0", m.failed && "bg-fg-red-50")}>{m.failed && "× "}{m.label}</span>
              <span aria-hidden className={cn("absolute -bottom-1 size-2 rotate-45", a < b ? "right-0 border-t border-r" : "left-0 border-b border-l")} />
            </button>
          </div>;
        })}
      </div>
    </div>
    {(actor || message) && <div className="mt-3 space-y-1 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <button type="button" className="float-end cursor-pointer" aria-label={text("关闭", "Close")} onClick={() => select(undefined)}>×</button>
      <strong>{actor?.name ?? message?.label}</strong>
      {actor && <p>{actor.model}</p>}
      {message && <p>{name(message.from)} → {name(message.to)} {message.duration !== undefined && " · " + formatDuration(message.duration, locale)}
        {message.failed && <span className="text-fg-red"> · {text("失败", "Failed")}</span>}</p>}
      <p>{actor?.detail ?? message?.detail}</p>
    </div>}
  </AgentCard>;
}

"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type CollaborationMessage = {
  id: string;
  from: string;
  to: string;
  time: string;
  body: string;
  kind?: "question" | "handoff";
  quote?: string;
  files?: string[];
};
export type CollaborationStreamProps = {
  members: { id: string; name: string; icon?: ReactNode }[];
  messages: CollaborationMessage[];
  live?: boolean;
  onSend?: (recipient: string, body: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function CollaborationStream({ members, messages, live, onSend, locale = "zh", className }: CollaborationStreamProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [filter, select] = useState("");
  const [recipient, address] = useState("");
  const [draft, edit] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(false);
  useEffect(() => {
    if (follow.current && log.current) {
      log.current.scrollTop = log.current.scrollHeight;
      follow.current = false;
    }
  }, [messages]);
  const member = (id: string) => members.find(m => m.id === id);
  const visible = messages.filter(m => !member(filter) || m.from === filter || m.to === filter);
  const chip = "rounded-lg bg-fg-grey-50 px-2 py-1";
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-1">
      {[{ id: "", name: t("全部", "Everyone"), icon: null }, ...members].map(m =>
        <button type="button" key={m.id} aria-pressed={m.id === (member(filter)?.id ?? "")} onClick={() => select(m.id)}
          className="flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100">{m.icon}{m.name}</button>)}
      {live && <span className="ml-auto">{t("● 实时", "● Live")}</span>}
    </header>
    <div ref={log} role="log" aria-label={t("协作记录", "Collaboration history")} className="max-h-96 space-y-3 overflow-y-auto pr-2">
      {!visible.length && <p>{t("暂无消息", "No messages")}</p>}
      {visible.map(m => <article key={m.id} className="flex items-start gap-2">
        {member(m.from)?.icon}
        <div className="min-w-0 flex-1 space-y-2 rounded-xl border border-fg-grey-200 p-3 wrap-anywhere">
          <header className="flex flex-wrap items-center gap-2">
            <strong>{member(m.from)?.name ?? m.from}</strong>→ {member(m.to)?.name ?? m.to}
            {m.kind && <span className={chip}>{m.kind === "question" ? t("提问", "Question") : t("交接", "Handoff")}</span>}
            <time className="ml-auto text-fg-grey-800">{m.time}</time>
          </header>
          {m.quote && <blockquote className="border-l-2 border-fg-grey-200 pl-2 text-fg-grey-800">{m.quote}</blockquote>}
          <p className="whitespace-pre-wrap text-sm">{m.body}</p>
          {!!m.files?.length && <div className="flex flex-wrap gap-2">{m.files.map(file => <span key={file} className={chip}>{file}</span>)}</div>}
        </div>
      </article>)}
    </div>
    {onSend && <form className="flex flex-wrap gap-2" onSubmit={e => {
      e.preventDefault();
      if (!member(recipient) || !draft.trim()) return;
      follow.current = true;
      onSend(recipient, draft.trim());
      edit("");
      select("");
    }}>
      <select aria-label={t("收件人", "Recipient")} className="max-w-full rounded-lg bg-fg-grey-50 p-2"
        value={member(recipient)?.id ?? ""} onChange={e => address(e.target.value)}>
        <option value="">@ {t("选择成员", "Mention")}</option>
        {members.map(m => <option key={m.id} value={m.id}>@ {m.name}</option>)}
      </select>
      <input aria-label={t("消息", "Message")} placeholder={t("输入消息", "Message")} value={draft} onChange={e => edit(e.target.value)}
        className="min-w-24 flex-1 rounded-lg border border-fg-grey-200 bg-background p-2" />
      <button className="rounded-lg bg-fg-grey-100 px-3 py-2 disabled:opacity-50" disabled={!member(recipient) || !draft.trim()}>{t("发送", "Send")}</button>
    </form>}
  </section>;
}

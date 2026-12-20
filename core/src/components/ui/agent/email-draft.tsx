"use client";

import { useRef, useState } from "react";
import { AgentCard, accentButton, fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type DraftRecipient = { id: string; name: string; email: string };
export type DraftTone = { id: string; label: string };
export type DraftMessage = { recipient: DraftRecipient; tone: DraftTone; body: string; subject: string; attachments: string[] };
export type EmailDraftProps = {
  subject: string;
  recipients: DraftRecipient[];
  tones: DraftTone[];
  /** Generate the initial body for a pairing. Switching back restores its edits. */
  compose: (recipient: DraftRecipient, tone: DraftTone) => string;
  attachments?: string[];
  onSend: (message: DraftMessage) => void | Promise<void>;
  locale?: AgentLocale;
  className?: string;
};

/** Review a single draft. Use a new React key for a different draft. */
export function EmailDraft({ subject, recipients, tones, compose, attachments = [], onSend, locale = "zh", className }: EmailDraftProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [recipientId, setRecipient] = useState(recipients[0]?.id);
  const [toneId, setTone] = useState(tones[0]?.id);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [files, setFiles] = useState(attachments);
  const [state, setState] = useState<"review" | "discarded" | "sending" | "sent" | "failed">("review");
  const lock = useRef(false);
  const recipient = recipients.find(item => item.id === recipientId);
  const tone = tones.find(item => item.id === toneId);
  const key = JSON.stringify([recipientId, toneId]);
  const body = edits[key] ?? (recipient && tone ? compose(recipient, tone) : "");
  const busy = state === "sending";
  const valid = !!recipient && !!tone && !!body.trim() && !!subject.trim();
  const send = async () => {
    if (!valid || !recipient || !tone || lock.current || state === "discarded") return;
    lock.current = true;
    setState("sending");
    try {
      await onSend({ subject, recipient, tone, body, attachments: [...files] });
      setState("sent");
    } catch {
      lock.current = false;
      setState("failed");
    }
  };
  return <AgentCard title={subject} className={cn("w-full [overflow-wrap:anywhere]", className)}>
    {state === "sent" ? <p role="status">{t("已发送至", "Sent to")} {recipient?.email}</p>
      : state === "discarded" ? <div className="flex items-center justify-between gap-2">
        <span role="status">{t("已丢弃草稿", "Draft discarded")}</span>
        <button type="button" className={rowAction} onClick={() => setState("review")}>{t("撤销", "Undo")}</button>
      </div> : <fieldset disabled={busy} className="flex min-w-0 flex-col gap-3">
        <label className="flex items-center gap-2 text-xs text-fg-grey-700">
          <span className="shrink-0">{t("收件人", "To")}</span>
          <select className={fieldInput} value={recipientId} onChange={e => setRecipient(e.target.value)}>
            {recipients.map(item => <option key={item.id} value={item.id}>{item.name} · {item.email}</option>)}
          </select>
        </label>
        {files.length > 0 && <div className="flex flex-wrap gap-2">{files.map((file, index) =>
          <button type="button" key={index} className={cn(rowAction, "max-w-full")} aria-label={t(`移除附件 ${file}`, `Remove ${file}`)}
            onClick={() => setFiles(files.filter((_, i) => i !== index))}><span className="truncate">{file}</span> ×</button>)}</div>}
        <textarea aria-label={t("邮件正文", "Message")} rows={6} className={cn(fieldInput, "resize-y")} value={body}
          onChange={e => setEdits({ ...edits, [key]: e.target.value })}
          onKeyDown={e => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing && e.keyCode !== 229 && !e.repeat) {
              e.preventDefault();
              void send();
            }
          }} />
        <div role="group" aria-label={t("语气", "Tone")} className="flex flex-wrap items-center gap-2">
          {tones.map(item => <button type="button" key={item.id} aria-pressed={toneId === item.id}
            className={cn(rowAction, "aria-pressed:bg-accent-soft aria-pressed:outline-accent")} onClick={() => setTone(item.id)}>{item.label}</button>)}
          <span className="ml-auto text-xs text-fg-grey-700">⌘ / Ctrl + Enter</span>
        </div>
        {state === "failed" && <p role="alert" className="text-sm text-fg-red">{t("发送失败，草稿已保留，请重试。", "Send failed. Draft retained. Please retry.")}</p>}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-fg-grey-200 pt-3">
          <button type="button" className={rowAction} onClick={() => setState("discarded")}>{t("丢弃", "Discard")}</button>
          <button type="button" disabled={!valid || busy} className={accentButton} onClick={() => void send()}>
            {busy ? t("发送中", "Sending") : t("发送邮件", "Send email")}
          </button>
        </div>
      </fieldset>}
  </AgentCard>;
}

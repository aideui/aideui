"use client";

import { AltArrowDownLinear, PaperclipLinear, PenLinear } from "../../../icons";
import { useEffect, useId, useRef, useState } from "react";
import { Spinner } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type DraftRecipient = { id: string; name: string; email: string };
export type DraftTone = { id: string; label: string };
export type DraftMessage = { recipient: DraftRecipient; tone: DraftTone; body: string; subject: string; attachments: string[] };
export type EmailDraftProps = {
  subject: string;
  record?: { reference: string; account: string; badge: string; amount: string };
  agent?: string;
  onDiscard?: () => void;
  /** Only offer undo when the host can reverse a completed send. */
  onUndoSend?: () => void | Promise<void>;
  recipients: DraftRecipient[];
  tones: DraftTone[];
  /** Generate the initial body for a pairing. Switching back restores its edits. */
  compose: (recipient: DraftRecipient, tone: DraftTone) => string;
  /** Make the final phrase actionable while keeping the editable body plain text. */
  bodyAction?: { label: string; onClick: () => void };
  attachments?: string[];
  onSend: (message: DraftMessage) => void | Promise<void>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

/** Review a single draft. Use a new React key for a different draft. */
export function EmailDraft({ subject, record, agent, onDiscard, onUndoSend, recipients, tones, compose, bodyAction, attachments = [], onSend, locale = "zh", motion = "auto", className }: EmailDraftProps) {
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
  const action = bodyAction?.label && body.endsWith(bodyAction.label) ? bodyAction : null;
  const busy = state === "sending";
  const valid = !!recipient && !!tone && !!body.trim() && !!subject.trim();
  const send = async () => {
    if (!valid || !recipient || !tone || lock.current || state === "discarded") return;
    lock.current = true;
    setMenu(false);
    setState("sending");
    try {
      await onSend({ subject, recipient, tone, body, attachments: [...files] });
      setState("sent");
    } catch {
      lock.current = false;
      setState("failed");
    }
  };
  const menuId = useId();
  const [menu, setMenu] = useState(false);
  const [editing, edit] = useState(false);
  const [undoing, undo] = useState(false);
  const [undoError, failUndo] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLButtonElement>(null);
  const options = useRef<HTMLDivElement>(null);
  const sendButton = useRef<HTMLButtonElement>(null);
  const receipt = useRef<HTMLDivElement>(null);
  const pencil = useRef<HTMLButtonElement>(null);
  const restoring = useRef(false);
  const closed = state === "sent" || state === "discarded";
  useEffect(() => {
    if (menu) (options.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]') ?? options.current?.querySelector("button"))?.focus();
  },[menu]);
  useEffect(() => {
    if (closed) receipt.current?.focus({preventScroll:true});
    else if (editing) { area.current?.focus(); restoring.current = false; }
    else if (restoring.current) { picker.current?.focus(); restoring.current = false; }
  }, [closed,editing]);
  useEffect(() => {
    if (state === "failed" && document.activeElement === document.body) sendButton.current?.focus();
  }, [state]);
  const restore = async () => {
    if (undoing) return;
    if (state === "sent") {
      if (!onUndoSend) return;
      undo(true);
      try { await onUndoSend(); }
      catch { failUndo(true); return; }
      finally { undo(false); }
    }
    restoring.current = true;
    failUndo(false);
    lock.current = false;
    setState("review");
  };
  const status = busy ? t("发送中","Sending") : editing ? t("编辑中","Editing") : t("待确认","Ready for review");
  const sendLabel = busy ? t("发送中","Sending") : t("发送邮件","Send email");
  const discardLabel = t("丢弃","Discard");
  const toLabel = t("收件人","To");
  const assistant = agent ?? t("邮件助手","Mail agent");
  const actionBase = "inline-flex min-h-[31px] items-center justify-center rounded-[7px] px-[11px] font-medium motion-safe:transition-colors motion-safe:duration-[160ms] focus-visible:outline-accent disabled:opacity-50";
  const button = cn(actionBase, "text-fg-black ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-100");
  return <div data-email-draft={state} data-motion={motion} className={cn("forge-surface-card @container min-w-0 w-full max-w-[520px] rounded-[10px] bg-background text-[14px] leading-[22px] text-fg-grey-700 shadow-sm ring-1 ring-fg-grey-200 wrap-anywhere",className)}>
    <div className="grid min-h-[70px] content-center gap-0.5 border-b border-fg-grey-200 px-[17px] py-3">
      <div className="flex flex-wrap items-center gap-2">
        <strong className={cn("text-[16px] font-medium leading-[25px] text-fg-black", labelTracking(record?.reference ?? subject))}>{record?.reference ?? subject}</strong>
        {record && <><span className="rounded-[5px] bg-fg-yellow-100/60 px-1.5 py-0.5 text-xs font-medium leading-[18px] text-fg-yellow-700">{record.badge}</span>
          <span className="ml-auto text-[16px] font-medium leading-[25px] text-fg-black">{record.amount}</span></>}
      </div>
      {record && <p dir="auto" className="text-xs leading-[18px]">{record.account}<span className="sr-only"> · {subject}</span></p>}
    </div>
    {closed ? <div ref={receipt} tabIndex={-1} className="flex min-h-[52px] flex-wrap items-center justify-between gap-2 px-[17px] py-2 outline-none motion-safe:animate-[forge-tabs-content-in_280ms_ease]">
      <span role="status">{state === "sent" ? t("已发送至","Sent to") + " " + recipient?.email : t("已丢弃草稿","Draft discarded")}</span>
      {(state === "discarded" || onUndoSend) && <button type="button" className={cn(button, labelTracking(t("撤销","Undo")))} disabled={undoing} onClick={() => void restore()}>{t("撤销","Undo")}</button>}
      {undoError && <p role="alert" className="text-fg-red-700">{t("撤销失败，请重试","Undo failed. Please retry.")}</p>}
    </div> : <fieldset disabled={busy} className="min-w-0" onKeyDown={e => {
      if (e.key !== "Enter" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      if (!menu && !e.repeat) void send();
    }}>
      <div className="motion-safe:animate-[forge-change-in_320ms_cubic-bezier(.22,1,.36,1)]">
      <div className="flex min-h-[52px] flex-wrap items-center gap-[9px] border-b border-fg-grey-200 py-2.5 pr-[13px] pl-[17px]">
        <span className={labelTracking(toLabel)}>{toLabel}</span>
        <div className="relative min-w-0 max-w-full" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false); }}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing || e.keyCode === 229 || e.ctrlKey || e.metaKey || e.altKey) return;
            if (e.key === "Escape" && menu) { e.stopPropagation(); setMenu(false); picker.current?.focus(); return; }
            if (!["ArrowDown","ArrowUp","Home","End"].includes(e.key)) return;
            e.preventDefault();
            if (!menu) { setMenu(true); return; }
            const list = Array.from(options.current?.querySelectorAll("button") ?? []);
            const i = list.findIndex(item => item === e.target);
            list[e.key === "Home" ? 0 : e.key === "End" ? list.length-1 : (i+(e.key === "ArrowDown" ? 1 : -1)+list.length)%list.length]?.focus();
          }}>
          <button type="button" ref={picker} disabled={!recipients.length} aria-expanded={menu} aria-haspopup="listbox" aria-controls={menu ? menuId : undefined}
            title={recipient && recipient.name+" <"+recipient.email+">"}
            aria-label={recipient ? recipient.name+" <"+recipient.email+">" : t("选择收件人","Recipient")} onClick={() => setMenu(!menu)} className={cn(button,"max-w-full gap-1.5 pr-[7px]")}>
            <span dir="auto" className="truncate">{recipient?.name ?? t("选择收件人","Recipient")}</span>
            <span className="hidden truncate font-normal text-fg-grey-700 @[420px]:inline">{recipient?.email}</span><AltArrowDownLinear size={12} className={cn("shrink-0 motion-safe:transition-transform motion-safe:duration-[160ms]",menu && "rotate-180")}/>
          </button>
          {menu && <div ref={options} id={menuId} role="listbox" aria-label={t("收件人","To")} className="absolute top-full -left-3 z-20 mt-1 max-h-52 w-64 max-w-[min(75cqw,calc(100cqw-72px))] overflow-auto rounded-lg bg-background p-1 shadow-lg ring-1 ring-fg-grey-200 motion-safe:animate-[forge-comment-in_150ms_ease-out]">
            {recipients.map(item => <button type="button" role="option" tabIndex={-1} key={item.id} aria-selected={recipient === item}
              onClick={() => { setRecipient(item.id); setMenu(false); picker.current?.focus(); }}
              className="block w-full rounded-md px-2 py-1.5 text-left hover:bg-fg-grey-100 focus-visible:outline-accent aria-selected:bg-fg-grey-100">
              <span dir="auto" className="block font-medium text-fg-black">{item.name}</span><span className="mt-0.5 block text-xs leading-[18px]">{item.email}</span>
            </button>)}
          </div>}
        </div>
        {files.map((file,index) => <span key={index} className="ml-auto flex max-w-full min-w-0 items-center gap-1.5">
          <PaperclipLinear size={15} className="shrink-0"/><span className="truncate" title={file}>{file}</span>
          <button type="button" className="grid size-[26px] shrink-0 place-items-center rounded-md hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-accent"
            aria-label={t("移除附件 ","Remove ")+file} onClick={() => { setFiles(files.filter((_,i) => i !== index)); picker.current?.focus(); }}><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeLinecap="round"><path d="m4 4 6 6m0-6-6 6" /></svg></button>
        </span>)}
      </div>
      <div className="px-[17px] pt-[17px]">
        {editing ? <textarea ref={area} aria-label={t("邮件正文","Message")} rows={4} className="block min-h-16 w-full resize-y rounded-lg bg-fg-grey-50 p-2 text-sm leading-5 text-fg-black outline-1 outline-fg-grey-200 focus:outline-accent"
          value={body} onChange={e => setEdits({...edits,[key]:e.target.value})}
          onKeyDown={e => {
            if (e.nativeEvent.isComposing || e.keyCode === 229 || e.repeat) return;
            if (e.key === "Escape") { e.stopPropagation(); edit(false); pencil.current?.focus(); }
          }}/> : <div key={key} className="relative -mx-1.5 rounded-[7px] px-1.5 text-[14px] leading-[21.5px] hover:bg-fg-grey-100/50 motion-safe:transition-colors motion-safe:duration-[160ms] whitespace-pre-wrap text-fg-black motion-safe:animate-[forge-tabs-content-in_280ms_ease]">
            <button type="button" className="absolute inset-0 rounded focus-visible:outline-accent" title={t("编辑正文","Edit text")}
              aria-label={body || t("点击编写正文","Write message")} onClick={() => edit(true)} />
            <span aria-hidden="true">{action ? body.slice(0, -action.label.length) : body || t("点击编写正文","Write message")}</span>
            {action && <button type="button" onClick={action.onClick} className="relative font-medium underline decoration-fg-grey-400 underline-offset-4 hover:decoration-current focus-visible:outline-accent">{action.label}</button>}
          </div>}
      </div>
      <div role="group" aria-label={t("语气","Tone")} className="flex flex-wrap items-center gap-1 px-[17px] pt-[17px] pb-[14px]">
        {tones.map(item => <button type="button" key={item.id} aria-pressed={toneId === item.id} className={cn(button,"text-fg-grey-700 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black",labelTracking(item.label))} onClick={() => setTone(item.id)}>{item.label}</button>)}
        <button ref={pencil} type="button" aria-label={editing ? t("结束编辑","Done editing") : t("编辑正文","Edit text")} className="ml-1 grid size-[31px] place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-accent" onClick={() => edit(!editing)}>
          {editing ? "✓" : <PenLinear size={14}/>}</button>
        <span className="ml-auto hidden text-xs leading-[18px] @[400px]:block">{t("⌘ / Ctrl + Enter 发送","⌘ / Ctrl + Enter to send")}</span>
      </div>
      </div>
      {state === "failed" && <p role="alert" className="px-4 pb-2 text-fg-red-700">{t("发送失败，草稿已保留，请重试。","Send failed. Draft retained. Please retry.")}</p>}
      <div className="flex min-h-[52px] flex-wrap items-center gap-2 border-t border-fg-grey-200 py-2.5 pr-[11px] pl-[17px]">
        <span className={cn("hidden text-fg-black @[400px]:inline", labelTracking(assistant))}>{assistant}</span>
        <span role="status" className="mr-auto"><span key={status} className={cn("block rounded-[5px] bg-fg-green-50/70 px-1.5 py-0.5 text-xs font-medium leading-[18px] text-fg-green-700 motion-safe:animate-[forge-tabs-content-in_260ms_ease]", labelTracking(status))}>{status}</span></span>
        <button type="button" className={cn(button,labelTracking(discardLabel))} onClick={() => { setState("discarded"); onDiscard?.(); }}>{discardLabel}</button>
        <button type="button" ref={sendButton} disabled={!valid || busy} aria-keyshortcuts="Meta+Enter Control+Enter" className={cn(actionBase,"gap-1 bg-foreground text-background shadow-sm hover:bg-foreground/85", labelTracking(sendLabel))} onClick={() => void send()}>
          {busy && <Spinner/>}{sendLabel}
        </button>
      </div>
    </fieldset>}
  </div>;
}

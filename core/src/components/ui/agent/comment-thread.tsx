"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpLinear, CloseCircleLinear } from "../../../icons";
import { AgentCard, fieldInput, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type DiscussionComment = {
  id: string;
  author: string;
  text: string;
  time?: string;
  assistant?: boolean;
  details?: string;
  resolved?: boolean;
  editState?: "running" | "applied" | "failed";
};

type DiscussionProps = {
  comments: DiscussionComment[];
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};
export type CommentThreadProps = DiscussionProps & {
  /** Mention handle without the leading @. */
  assistant?: string;
  onReply: (text: string, mentioned: boolean) => void;
};
export type CommentsPanelProps = DiscussionProps & {
  onComment: (text: string) => void;
  onResolve: (id: string, resolved: boolean) => void;
  /** Only invoked on an explicit click, never on submission of a comment. */
  onRunEdit: (id: string, instruction: string) => void;
};

function Close({ onClose, locale }: { onClose?: () => void; locale: AgentLocale }) {
  return onClose && <button type="button" className={iconAction} aria-label={pick(locale, "关闭", "Close")} onClick={onClose}><CloseCircleLinear size={17} /></button>;
}

function Composer({ placeholder, onSubmit, locale }: { placeholder: string; onSubmit: (text: string) => void; locale: AgentLocale }) {
  const [draft, setDraft] = useState("");
  const submit = () => {
    if (!draft.trim()) return;
    onSubmit(draft.trim());
    setDraft("");
  };
  return <div className="flex items-center gap-2">
    <input className={fieldInput} value={draft} aria-label={placeholder} placeholder={placeholder} onChange={event => setDraft(event.target.value)}
      onKeyDown={event => {
        if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat) return;
        event.preventDefault();
        submit();
      }} />
    <button type="button" className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground disabled:bg-fg-grey-200"
      aria-label={pick(locale, "发送", "Send")} disabled={!draft.trim()} onClick={submit}><ArrowUpLinear size={16} /></button>
  </div>;
}

function Message({ item }: { item: DiscussionComment }) {
  return <div className="flex items-start gap-2 text-sm leading-5 [overflow-wrap:anywhere]">
    <span aria-hidden className={cn("flex size-7 shrink-0 items-center justify-center rounded-full text-xs", item.assistant ? "bg-accent text-accent-foreground" : "bg-fg-grey-100")}>
      {Array.from(item.author)[0]}
    </span>
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap justify-between gap-1 font-medium">{item.author}<span className="text-xs font-normal text-fg-grey-500">{item.time}</span></p>
      {item.details ? <details className="mt-1"><summary className="cursor-pointer text-fg-grey-700">{item.text}</summary>
        <p className="mt-2 whitespace-pre-wrap rounded-xl bg-fg-grey-50 p-2 text-xs">{item.details}</p>
      </details> : <p className="mt-1 whitespace-pre-wrap">{item.text}</p>}
    </div>
  </div>;
}

/** Controlled reply list. The host can answer mentions after adding the user's reply. */
export function CommentThread({ comments, assistant = "Atlas", onReply, onClose, locale = "zh", className }: CommentThreadProps) {
  const list = useRef<HTMLOListElement>(null);
  const last = comments.at(-1)?.id;
  useEffect(() => {
    const node = list.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [last]);
  const reply = (text: string) => {
    const handles = text.matchAll(/(?:^|[^\p{L}\p{N}_.@-])@([\p{L}\p{N}_.-]+)/gu);
    onReply(text, [...handles].some(match => match[1].replace(/\.$/, "").toLowerCase() === assistant.toLowerCase()));
  };
  return <AgentCard className={cn("w-full", className)} title={pick(locale, "评论", "Comment")} size="sm"
    subtitle={pick(locale, `${comments.length} 条消息`, `${comments.length} messages`)} action={<Close locale={locale} onClose={onClose} />}
    footer={<Composer locale={locale} onSubmit={reply} placeholder={pick(locale, `回复或询问 @${assistant}…`, `Reply or ask @${assistant}…`)} />}>
    <ol ref={list} aria-live="polite" className="flex max-h-80 min-h-44 flex-col gap-4 overflow-y-auto">
      {comments.map(item => <li key={item.id} className="forge-fade-up"><Message item={item} /></li>)}
    </ol>
  </AgentCard>;
}

const instruction = (text: string) => text.trim().match(/^\/edit\s+([\s\S]+)$/i)?.[1].trim();

/** Filter comments and run individual edit suggestions independently from resolution. */
export function CommentsPanel({ comments, onClose, onComment, onResolve, onRunEdit, locale = "zh", className }: CommentsPanelProps) {
  const [filter, setFilter] = useState<"all" | "questions" | "edits" | "resolved">("all");
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { all: t("全部", "All"), questions: t("问题", "Questions"), edits: t("修改", "Edits"), resolved: t("已解决", "Resolved") };
  const shown = comments.filter(item => {
    if (filter === "resolved") return item.resolved;
    if (filter === "edits") return !!instruction(item.text);
    if (filter === "questions") return !instruction(item.text) && /[?？]/.test(item.text);
    return true;
  });
  const list = useRef<HTMLOListElement>(null);
  const submit = (text: string) => {
    setFilter("all");
    onComment(text);
    if (list.current) list.current.scrollTop = 0;
  };
  return <AgentCard className={cn("w-full", className)} title={t("评论面板", "Comments")} size="sm" action={<Close locale={locale} onClose={onClose} />}
    footer={<Composer locale={locale} onSubmit={submit} placeholder={t("添加评论或 /edit 指令…", "Add a comment or /edit…")} />}>
    <div role="group" aria-label={t("筛选评论", "Filter comments")} className="mb-2 flex flex-wrap gap-1">
      {(["all", "questions", "edits", "resolved"] as const).map(key => <button key={key} type="button" aria-pressed={key === filter} onClick={() => setFilter(key)}
        className="rounded-lg px-2 py-1 text-xs text-fg-grey-700 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black">{labels[key]}</button>)}
    </div>
    <ol ref={list} className="max-h-80 min-h-48 divide-y divide-fg-grey-200 overflow-y-auto" aria-live="polite">
      {!shown.length && <li className="py-4 text-center text-sm text-fg-grey-700">{t("没有匹配的评论", "No matching comments")}</li>}
      {shown.map(item => {
        const edit = instruction(item.text);
        const running = item.editState === "running";
        return <li key={item.id} className="forge-fade-up py-3">
          <Message item={item} />
          <div className="mt-2 flex flex-wrap items-center gap-2 pl-9">
            {edit && (item.editState === "applied" ? <span role="status" className="text-xs text-fg-green-600">{t("已应用", "Applied")}</span>
              : <button type="button" className={cn(rowAction, "text-accent")} disabled={running || item.resolved} onClick={() => onRunEdit(item.id, edit)}>
                {running ? t("执行中", "Running") : item.editState === "failed" ? t("重试修改", "Retry edit") : t("执行修改", "Run edit")}
              </button>)}
            <button type="button" disabled={running} className={rowAction} onClick={() => onResolve(item.id, !item.resolved)}>
              {item.resolved ? t("重新打开", "Reopen") : t("解决", "Resolve")}
            </button>
          </div>
        </li>;
      })}
    </ol>
  </AgentCard>;
}

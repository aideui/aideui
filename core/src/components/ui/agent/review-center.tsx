"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { TextArea } from "../forms/text-area";
import type { ApprovalRisk } from "./approval";
import { pick, type AgentLocale } from "./agent-utils";

export type ReviewRequest = {
  id: string;
  title: string;
  source?: string;
  risk: ApprovalRisk;
  content: string;
  /** First exact match in content is highlighted. */
  flag?: { excerpt: string; note: string };
};

export type ReviewResult = { id: string; action: "approve" | "reject"; content: string; reason?: string };

export type ReviewCenterProps = {
  title?: ReactNode;
  /** Host removes an item only after the decision is recorded. */
  pending: ReviewRequest[];
  reviewed: number;
  onReview: (result: ReviewResult) => void;
  /** Supply only when undo is available. */
  onUndo?: () => void;
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};

const priority = { high: 0, medium: 1, low: 2 };
export function ReviewCenter({ title, pending, reviewed, onReview, onUndo, busy = false, locale = "zh", className }: ReviewCenterProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [id, setId] = useState<string>();
  const [filter, setFilter] = useState<"all" | "high" | "flag">("all");
  const [draft, setDraft] = useState<string>();
  const [reject, setReject] = useState(false);
  const [note, setNote] = useState(false);
  const queue = pending.filter(item => filter === "all" || (filter === "high" ? item.risk === "high" : !!item.flag))
    .sort((a, b) => priority[a.risk] - priority[b.risk]);
  const item = queue.find(row => row.id === id) ?? queue[0];
  const locked = busy || draft !== undefined || reject;
  const [snapshot, setSnapshot] = useState({ id: item?.id, content: item?.content });
  if (snapshot.id !== item?.id || snapshot.content !== item?.content) {
    setSnapshot({ id: item?.id, content: item?.content });
    setDraft(undefined);
    setReject(false);
    setNote(false);
  }
  const finish = (origin: HTMLElement, reason?: string) => {
    if (!item || busy || (draft !== undefined && !draft.trim())) return;
    origin.closest<HTMLElement>('[role="group"]')?.focus();
    onReview({ id: item.id, action: reason ? "reject" : "approve", content: draft ?? item.content, reason });
  };
  const skip = () => setId(queue[(queue.indexOf(item) + 1) % queue.length]?.id);
  const flag = item?.flag;
  const at = flag?.excerpt ? item.content.indexOf(flag.excerpt) : -1;
  return (
    <AgentCard title={title ?? text("审核中心", "Review center")} className={cn("w-full", className)}
      action={<span role="status" className="text-xs text-fg-grey-700">{text("已审核", "Reviewed")} {reviewed}/{reviewed + pending.length}</span>}>
      <div tabIndex={0} role="group" aria-label={text("审核队列", "Review queue")}
        className="flex flex-wrap gap-4 rounded-xl text-sm focus-visible:outline-accent"
        onKeyDown={event => {
          if (busy || event.nativeEvent.isComposing || event.repeat) return;
          if (event.key === "Escape" && (reject || draft !== undefined)) {
            event.preventDefault(); event.stopPropagation(); setReject(false); setDraft(undefined); event.currentTarget.focus(); return;
          }
          if (draft !== undefined && (event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); finish(event.currentTarget); return; }
          if (locked || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || (event.target as Element).closest("textarea,input,[contenteditable]")) return;
          const key = event.key.toLowerCase();
          if (key === "z" && onUndo) { event.preventDefault(); onUndo(); return; }
          if (!item || !["a","e","r","s"].includes(key)) return;
          event.preventDefault();
          if (key === "a") finish(event.currentTarget);
          if (key === "e") setDraft(item.content);
          if (key === "r") setReject(true);
          if (key === "s") skip();
        }}>
        <div className="min-w-0 flex-1 basis-52">
          <div className="flex flex-wrap gap-2 pb-2">
            {(["all","high","flag"] as const).map(key => <button key={key} type="button" disabled={locked}
              aria-pressed={filter === key} onClick={() => { setFilter(key); setId(undefined); }}
              className={cn("rounded-lg px-2 py-1 text-xs", filter === key ? "bg-fg-grey-100 text-fg-black" : "text-fg-grey-700")}>
              {key === "all" ? text("全部", "All") : key === "high" ? text("高风险", "High risk") : text("待核实", "Flagged")}
            </button>)}
          </div>
          <div className="max-h-60 overflow-y-auto">
            {queue.map(row => <button key={row.id} type="button" disabled={locked} aria-pressed={item.id === row.id}
              onClick={() => setId(row.id)} className={cn("forge-fade-up flex w-full flex-col rounded-lg p-2 text-left [overflow-wrap:anywhere]", item.id === row.id && "bg-fg-grey-100")}>
              <span className="text-fg-black">{row.title}</span>
              <span className="text-xs text-fg-grey-700">{row.source}</span>
            </button>)}
          </div>
        </div>
        <div className="flex min-w-0 flex-[2] basis-72 flex-col gap-3 [overflow-wrap:anywhere]">
          {item ? <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-fg-black">{item.title}</span>
              <SoftBadge tone={item.risk === "high" ? "red" : item.risk === "medium" ? "yellow" : "green"}>
                {item.risk === "high" ? text("高风险", "High risk") : item.risk === "medium" ? text("中风险", "Medium risk") : text("低风险", "Low risk")}
              </SoftBadge>
            </div>
            {draft !== undefined ? <TextArea autoFocus label={text("编辑内容", "Edit")} value={draft} onChange={setDraft} disabled={busy} rows={4} />
              : <div className="max-h-60 overflow-auto whitespace-pre-wrap rounded-xl bg-fg-grey-50 p-3 text-fg-black">
                {flag && at >= 0 ? <>{item.content.slice(0, at)}<button type="button" aria-expanded={note} className="rounded bg-fg-yellow-100 text-fg-black underline"
                  onClick={() => setNote(!note)}>{flag.excerpt}</button>{item.content.slice(at + flag.excerpt.length)}</> : item.content}
                {flag && (note || at < 0) && <p className="mt-2 text-xs text-fg-yellow-700">{flag.note}</p>}
              </div>}
            <div className="flex flex-wrap gap-2">
              {reject ? [text("依据不足", "Insufficient evidence"), text("内容有误", "Incorrect"), text("超出范围", "Out of scope")].map(reason =>
                <Button key={reason} size="sm" color="red" variant="tertiary" disabled={busy} onClick={event => finish(event.currentTarget, reason)}>{reason}</Button>)
                : <Button size="sm" disabled={busy || (draft !== undefined && !draft.trim())} onClick={event => finish(event.currentTarget)}>
                  {draft !== undefined ? text("保存并批准", "Save and approve") : text("批准 A", "Approve A")}
                </Button>}
              {reject || draft !== undefined ? <Button size="sm" variant="tertiary" color="grey" disabled={busy} onClick={() => { setDraft(undefined); setReject(false); }}>{text("取消", "Cancel")}</Button> : <>
                <Button size="sm" variant="tertiary" color="grey" disabled={busy} onClick={() => setDraft(item.content)}>{text("编辑 E", "Edit E")}</Button>
                <Button size="sm" variant="tertiary" color="red" disabled={busy} onClick={() => setReject(true)}>{text("拒绝 R", "Reject R")}</Button>
                <Button size="sm" variant="tertiary" color="grey" disabled={busy || queue.length < 2} onClick={skip}>{text("跳过 S", "Skip S")}</Button>
              </>}
            </div>
          </> : <p>{text("当前列表已清空", "Queue clear")}</p>}
          {onUndo && <button type="button" className="self-start text-xs text-accent" disabled={locked} onClick={onUndo}>{text("撤销上次审核 Z", "Undo review Z")}</button>}
        </div>
      </div>
    </AgentCard>
  );
}

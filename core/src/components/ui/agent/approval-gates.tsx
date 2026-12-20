"use client";

import { useState, type ReactNode } from "react";
import { Button } from "../button";
import { TextArea } from "../forms/text-area";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Approval, type ApprovalField, type ApprovalRisk } from "./approval";
import { pick, type AgentLocale } from "./agent-utils";

export type GateRequest = {
  /** Stable and unique within a run. */
  id: string;
  title: string;
  requester?: string;
  risk?: ApprovalRisk;
  context?: string;
  fields?: ApprovalField[];
  /** Editable content. Omit for a read-only change set. */
  message?: string;
  blockedStep?: string;
  decision?: "approved" | "denied";
};

export type ApprovalGatesProps = {
  title: ReactNode;
  /** Host-owned requests. Keep decided entries in the list for review. */
  requests: GateRequest[];
  /** The host records the decision and the exact content reviewed. */
  onDecide: (id: string, decision: "approved" | "denied", message?: string) => void;
  /** Lock the queue while a decision is being saved. */
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};

export function ApprovalGates({ title, requests, onDecide, busy = false, locale = "zh", className }: ApprovalGatesProps) {
  const [selected, setSelected] = useState<string>();
  const [edit, setEdit] = useState<{ id: string; original: string; value: string }>();
  const waiting = requests.filter(item => !item.decision);
  const history = requests.filter(item => item.decision);
  const index = Math.max(0, waiting.findIndex(item => item.id === selected));
  const current = waiting[index];
  const editing = edit !== undefined && current?.id === edit.id && current.message === edit.original;
  if (edit && !editing) setEdit(undefined);
  const blocked = new Set(waiting.map(item => item.blockedStep).filter(Boolean)).size;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const switchBy = (offset: number) => {
    if (waiting.length > 1 && !busy && !editing) setSelected(waiting[(index + offset + waiting.length) % waiting.length].id);
  };
  return (
    <div className={cn("flex w-full min-w-0 flex-col gap-4 text-sm text-fg-black [overflow-wrap:anywhere]", className)}
      role="group" aria-label={text("运行审批", "Run approvals")} aria-busy={busy}
      onKeyDown={event => {
        if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || event.nativeEvent.isComposing) return;
        if ((event.target as Element).closest("input,textarea,[contenteditable]")) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          switchBy(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}>
      <AgentCard title={title} action={<SoftBadge tone={current ? "yellow" : "green"}>{current ? text("等待审批", "Waiting") : text("已处理", "Reviewed")}</SoftBadge>}>
        <div className="flex flex-wrap justify-between gap-3 text-xs text-fg-grey-700" role="status">
          <span>{text("待审", "Pending")} {waiting.length}</span>
          <span>{text("已决定", "Decided")} {history.length}/{requests.length}</span>
          <span>{text("等待中的步骤", "Blocked steps")} {blocked}</span>
        </div>
      </AgentCard>
      {current && (
        <>
          {waiting.length > 1 && <div className="flex items-center justify-between gap-2">
            <Button size="sm" variant="tertiary" color="grey" disabled={busy || editing} onClick={() => switchBy(-1)}>{text("上一项", "Previous")}</Button>
            <span aria-live="polite">{index + 1} / {waiting.length}</span>
            <Button size="sm" variant="tertiary" color="grey" disabled={busy || editing} onClick={() => switchBy(1)}>{text("下一项", "Next")}</Button>
          </div>}
          <GateEditor key={JSON.stringify([current.id,current.message])} draft={edit?.value} setDraft={value => setEdit(value === undefined ? undefined : { id: current.id, original: current.message ?? "", value })} item={current} locale={locale} busy={busy} onDecide={onDecide} />
        </>
      )}
      {!requests.length && <p>{text("暂无审批请求", "No requests")}</p>}
      {history.length > 0 && <div className="divide-y divide-fg-grey-200">
        {history.map(item => (
          <details key={item.id} className="py-3">
            <summary className="cursor-pointer">{item.title} · {item.decision === "approved" ? text("已允许", "Approved") : text("已拒绝", "Denied")}</summary>
            <div className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap text-fg-grey-700">
              {item.requester && <p>{item.requester}</p>}
              {item.context && <p>{item.context}</p>}
              {item.fields?.map((field, i) => <p key={i}>{field.label} · {field.before !== undefined && <>{field.before} → </>}{field.after}</p>)}
              {item.message}
            </div>
          </details>
        ))}
      </div>}
    </div>
  );
}

function GateEditor({ item, locale, busy, onDecide, draft, setDraft }: Pick<ApprovalGatesProps, "onDecide" | "busy"> & { item: GateRequest; locale: AgentLocale; draft?: string; setDraft: (value?: string) => void }) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const editing = draft !== undefined;
  return (
    <Approval title={item.title} requester={item.requester} risk={item.risk} locale={locale}
      state={busy ? "working" : "pending"}
      description={item.blockedStep && text(`等待审批后执行 · ${item.blockedStep}`, `Waiting for approval · ${item.blockedStep}`)}
      fields={item.fields}
      preview={<div className="flex max-h-64 flex-col gap-2 overflow-auto text-sm">
        {editing ? <>
          <TextArea label={text("编辑内容", "Edit content")} value={draft} onChange={setDraft} rows={4} disabled={busy} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="tertiary" color="grey" disabled={busy} onClick={() => setDraft(undefined)}>{text("取消编辑", "Cancel")}</Button>
            <Button size="sm" disabled={busy || !draft.trim()} onClick={() => onDecide(item.id, "approved", draft)}>{text("保存并允许", "Save and approve")}</Button>
          </div>
        </> : item.message !== undefined && <p className="whitespace-pre-wrap rounded-lg bg-fg-grey-100 p-3">{item.message}</p>}
        {item.context && <details><summary className="cursor-pointer">{text("完整上下文", "Full context")}</summary><p className="whitespace-pre-wrap py-2">{item.context}</p></details>}
      </div>}
      onEdit={!editing && item.message !== undefined ? () => setDraft(item.message) : undefined}
      onApprove={editing ? undefined : () => onDecide(item.id, "approved", item.message)}
      onDeny={editing ? undefined : () => onDecide(item.id, "denied", item.message)}
    />
  );
}

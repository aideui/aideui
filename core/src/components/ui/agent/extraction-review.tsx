"use client";

import { useState } from "react";
import { cn } from "../../../lib/utils";
import { accentButton, rowAction, SoftBadge } from "../../../internal/agent-kit";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type ExtractionField = {
  id: string;
  label: string;
  value: string;
  /** Unique passage in the source text. */
  quote: string;
  type: string;
  status?: "verified" | "wrong";
  correction?: string;
};
export type ExtractionDocument = { id: string; title: string; text: string; fields: ExtractionField[] };
export type ExtractionReviewProps = {
  documents: ExtractionDocument[];
  onReview?: (documentId: string, fieldId: string, correction: string | null) => void;
  locale?: AgentLocale;
  className?: string;
};

function FieldReview({ doc, field, onReview, locale }: {
  doc: ExtractionDocument; field: ExtractionField;
  onReview: ExtractionReviewProps["onReview"]; locale: AgentLocale;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(field.correction ?? "");
  const t = (zh: string, en: string) => pick(locale, zh, en);
  return <aside className="space-y-3 rounded-xl border border-fg-grey-200 bg-background p-3">
    <h4 className="font-medium">{field.label} · {field.type}</h4>
    <p className="text-base font-medium">{field.value}</p>
    <blockquote className="rounded-lg bg-fg-grey-50 p-2 leading-5 text-fg-grey-700">
      {doc.title} · {field.quote && doc.text.includes(field.quote) ? field.quote : t("未找到对应原文", "Source not found")}
    </blockquote>
    {field.status === "wrong" && <p>{t("更正为", "Corrected to")} {field.correction}</p>}
    {onReview && (editing ? <form className="space-y-2" onSubmit={e => {
      e.preventDefault();
      if (!value.trim() || value.trim() === field.value) return;
      onReview(doc.id, field.id, value.trim());
      setEditing(false);
    }}>
      <input autoFocus aria-label={t("正确值", "Correct value")} placeholder={t("输入正确值", "Enter correction")} value={value}
        className="w-full rounded-lg border border-fg-grey-300 bg-background px-2 py-2" onChange={e => setValue(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <button className={accentButton} disabled={!value.trim() || value.trim() === field.value}>{t("保存更正", "Save correction")}</button>
        <button type="button" className={rowAction} onClick={() => setEditing(false)}>{t("取消", "Cancel")}</button>
      </div>
    </form> : <div className="flex flex-wrap gap-2">
      <button type="button" className={rowAction} disabled={field.status === "verified"} onClick={() => onReview(doc.id, field.id, null)}>{t("原值正确", "Looks right")}</button>
      <button type="button" className={rowAction} onClick={() => setEditing(true)}>{t("标记错误", "Mark wrong")}</button>
    </div>)}
  </aside>;
}

export function ExtractionReview({ documents, onReview, locale = "zh", className }: ExtractionReviewProps) {
  const [selection, select] = useState<{ doc: string; field?: string }>();
  const doc = documents.find(item => item.id === selection?.doc) ?? documents[0];
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!doc) return <p>{t("暂无文档", "No documents")}</p>;
  const current = doc.fields.find(item => item.id === selection?.field) ?? doc.fields[0];
  const issues = documents.flatMap(d => d.fields.filter(f => f.status === "wrong").map(f => ({ d, f })));
  const matches = doc.fields.map(field => ({ field, start: field.quote ? doc.text.indexOf(field.quote) : -1 }))
    .filter(item => item.start >= 0).sort((a, b) => a.start - b.start);
  const passages: typeof matches = [];
  for (const match of matches) {
    const prev = passages[passages.length - 1];
    if (!prev || match.start >= prev.start + prev.field.quote.length) passages.push(match);
  }
  const choose = (field: string) => select({ doc: doc.id, field });
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-xs text-fg-black [overflow-wrap:anywhere]", className)}>
    <div className="flex flex-wrap gap-2">
      {documents.map(d => <button type="button" key={d.id} aria-pressed={d === doc} onClick={() => select({ doc: d.id })}
        className={cn(rowAction, "h-auto min-h-7 max-w-full", d === doc && "bg-fg-blue-50 text-fg-blue-800 outline-fg-blue-400")}>{d.title}</button>)}
    </div>
    <div className="overflow-x-auto pb-2">
      <div key={doc.id} className="relative grid min-w-[40rem] grid-cols-[1.1fr_1fr_1fr] items-start gap-8">
        <AgentLinks horizontal edges={passages.map(({field}) => ({ from: "quote-" + field.id, to: "field-" + field.id, active: current === field, color: "text-fg-blue-400" }))} />
        <article data-link-margin="" className="rounded-xl border border-fg-grey-200 p-3">
          <h3 className="mb-3 font-medium">{doc.title}</h3>
          <p className="whitespace-pre-wrap leading-6">
            {passages.map(({field, start}, i) => {
              const prev = passages[i - 1];
              return <span key={field.id}>
                {doc.text.slice(prev ? prev.start + prev.field.quote.length : 0, start)}
                <button type="button" data-link-node={"quote-" + field.id} aria-pressed={field === current}
                  className={cn("relative max-w-full rounded px-1 text-left", field === current ? "bg-fg-blue-100 text-fg-blue-800" : "bg-fg-grey-100")}
                  onClick={() => choose(field.id)}>{field.quote}</button>
              </span>;
            })}
            {doc.text.slice(passages.length ? passages[passages.length - 1].start + passages[passages.length - 1].field.quote.length : 0)}
          </p>
        </article>
        <div className="relative space-y-2">
          <h3 className="font-medium">{t("提取字段", "Fields")} · {doc.fields.filter(f => f.status).length}/{doc.fields.length}</h3>
          {doc.fields.map(field => <button key={field.id} type="button" data-link-node={"field-" + field.id} onClick={() => choose(field.id)}
            aria-pressed={current === field} className={cn("block w-full space-y-1 rounded-lg border bg-background p-2 text-left", current === field ? "border-fg-blue-400" : "border-fg-grey-200")}>
            <span className="block text-fg-grey-700">{field.label}</span>
            <span className="flex flex-wrap items-center justify-between gap-1">
              {field.correction ?? field.value}
              {field.status === "verified" ? <SoftBadge tone="green">{t("已确认", "Verified")}</SoftBadge> : field.status === "wrong" ? <SoftBadge tone="red">{t("已更正", "Corrected")}</SoftBadge> : null}
            </span>
          </button>)}
        </div>
        {current && <FieldReview key={current.id} doc={doc} field={current} locale={locale} onReview={onReview} />}
      </div>
    </div>
    <div className="space-y-2 rounded-xl bg-fg-grey-50 p-3">
      <h3 className="font-medium">{t("错误样例", "Failure cases")} · {issues.length}</h3>
      {issues.map(({d, f}) => <button type="button" key={JSON.stringify([d.id, f.id])} className="block w-full rounded-lg bg-background p-2 text-left"
        onClick={() => select({doc: d.id, field: f.id})}>{d.title} · {f.label} · <del>{f.value}</del> → {f.correction}</button>)}
    </div>
  </section>;
}

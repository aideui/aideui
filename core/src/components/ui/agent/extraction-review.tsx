"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { AgentLinks } from "./agent-links";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ExtractionField = {
  id: string;
  label: string;
  value: string;
  /** Unique passage in the source text. */
  quote: string;
  /** Origin and lookup steps for fields enriched outside the document. */
  source?: string;
  trail?: string[];
  avoided?: number;
  type: string;
  status?: "verified" | "wrong";
  correction?: string;
};
export type ExtractionDocument = {
  id: string;
  title: string;
  text: string;
  fields: ExtractionField[];
  channel?: string;
  subject?: string;
  metadata?: string;
  icon?: ReactNode;
};
export type ExtractionReviewProps = {
  documents: ExtractionDocument[];
  /** Reveal fields progressively on document changes. */
  animate?: boolean;
  onReview?: (documentId: string, fieldId: string, correction: string | null) => void;
  locale?: AgentLocale;
  className?: string;
};

const card = "min-w-0 rounded-[10px] bg-background shadow-sm ring-1 ring-fg-grey-200";
const surface = "rounded-lg bg-fg-grey-50 ring-1 ring-fg-grey-200";
const action = "inline-flex min-h-7 cursor-pointer pointer-coarse:min-h-9 min-w-0 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium ring-1 ring-fg-grey-200 enabled:hover:bg-fg-grey-100 disabled:opacity-60 focus-visible:outline-accent motion-safe:transition-colors motion-safe:duration-[140ms]";
const keyStyle = "shrink-0 max-w-[48%] truncate rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-5";
const enter = "motion-safe:animate-[forge-fade-up_300ms_ease-out]";
const tones = [
  { wire: "text-fg-black", mark: "bg-fg-grey-200 text-fg-black" },
  { wire: "text-fg-violet-600", mark: "bg-fg-violet-600/10 text-fg-violet-700" },
  { wire: "text-fg-green-600", mark: "bg-fg-green-600/10 text-fg-green-700" },
  { wire: "text-fg-yellow-700", mark: "bg-fg-yellow-600/10 text-fg-yellow-700" },
  { wire: "text-[color:var(--review-ink)]", mark: "bg-[color:color-mix(in_oklch,var(--review-ink)_10%,transparent)] text-[color:color-mix(in_oklch,var(--review-ink),var(--foreground)_35%)]" },
];

function Logo({ doc, small }: { doc?: ExtractionDocument; small?: boolean }) {
  return <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-lg bg-background shadow-sm ring-1 ring-fg-grey-200", small ? "size-5 [&>svg]:size-3" : "size-7 [&>svg]:size-4")}>
    {doc?.icon ?? <svg viewBox="0 0 16 16" fill="currentColor">
      {Array.from({length: 9}, (_, i) => <rect key={i} x={2 + i%3 * 4.5} y={2 + Math.floor(i/3) * 4.5} width="3" height="3" rx=".4" opacity={i % 2 ? .55 : 1} />)}
    </svg>}
  </span>;
}

function FieldReview({ doc, field, onReview, locale, onInspect }: {
  onInspect: () => void;
  doc: ExtractionDocument; field: ExtractionField;
  onReview: ExtractionReviewProps["onReview"]; locale: AgentLocale;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(field.correction ?? "");
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const close = () => {
    setEditing(false);
    requestAnimationFrame(() => trigger.current?.focus({preventScroll:true}));
  };
  const lookup = !!field.trail?.length;
  return <aside onFocusCapture={onInspect} className={cn(card, "relative p-3 text-xs leading-[18px] motion-safe:animate-[forge-review-in_360ms_cubic-bezier(.32,.72,.24,1)]")}>
    <span data-link-node="review" aria-hidden="true" className="absolute top-3 left-0 h-5" />
    <div className="flex min-h-5 flex-wrap items-center gap-1.5">
      <h4 className={cn(keyStyle, labelTracking(field.label) ?? "font-mono")} title={field.label}>{field.label}</h4>
      <span className="truncate font-mono text-[11px] text-fg-grey-600">{field.type}</span>
      <span className="ml-auto shrink-0 rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px] text-fg-grey-700">
        {field.status === "verified" ? t("已确认","Verified") : field.status === "wrong" ? t("已更正","Corrected") : lookup ? t("外部查询","Looked up") : t("来自原文","From input")}
      </span>
    </div>
    <p className="mt-2.5 text-base font-medium leading-6 @[900px]:text-[18px]">{field.value}</p>
    {field.status === "wrong" && <p className="mt-1 text-fg-red-700">{t("更正为", "Corrected to")} {field.correction}</p>}
    <h5 className={cn("mt-4 text-fg-grey-700", locale === "zh" && "tracking-[0.04em]")}>{t("字段来源","Where it came from")}</h5>
    {lookup ? <ol className={cn(surface,"mt-1.5 mb-3 space-y-2 p-2.5 motion-safe:animate-[forge-review-in_320ms_cubic-bezier(.32,.72,.24,1)]")}>
      {field.trail!.map((step,i) => <li key={i} className="flex items-center gap-2 motion-safe:animate-[forge-fade-up_260ms_ease-out_both]" style={{animationDelay:i*90+"ms"}}>
        <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-md bg-background text-fg-grey-700 shadow-sm">{i+1}</span>
        <span className={cn("min-w-0", i === 1 && "font-mono text-[11px]")}>{step}</span>
      </li>)}
    </ol> : <blockquote className={cn(surface,"mt-1.5 mb-3 space-y-2 p-2.5 text-fg-grey-700 motion-safe:animate-[forge-review-in_320ms_cubic-bezier(.32,.72,.24,1)]")}>
      <div className="flex items-center gap-2"><Logo doc={doc} small /><span className="min-w-0"><strong className="font-medium text-fg-black">{doc.channel ?? doc.title}</strong>{doc.subject && " · " + doc.subject}</span></div>
      <div className="flex items-start gap-2 text-fg-black"><span className="grid size-5 shrink-0 place-items-center rounded-md bg-background shadow-sm" aria-hidden="true">“</span>
        <span className="min-w-0 leading-5">{field.quote && doc.text.includes(field.quote) ? field.quote : t("未找到对应原文", "Source not found")}</span>
      </div>
    </blockquote>}
    {onReview && (editing ? <form className={cn("space-y-2", enter)} onKeyDown={e=>{if(e.key==="Escape" && !e.nativeEvent.isComposing) close();}} onSubmit={e => {
      e.preventDefault();
      if (!value.trim() || value.trim() === field.value) return;
      onReview(doc.id, field.id, value.trim());
      close();
    }}>
      <input autoFocus aria-label={t("正确值", "Correct value")} placeholder={t("输入正确值", "Enter correction")} value={value}
        className="w-full rounded-lg border border-fg-grey-300 bg-background px-2 py-2" onChange={e => setValue(e.target.value)} />
      <div className="flex flex-wrap items-center gap-2">
        <button className={cn(action, locale === "zh" && "tracking-[0.04em]", "bg-fg-black text-background enabled:hover:bg-fg-grey-800")} disabled={!value.trim() || value.trim() === field.value}>{t("保存更正", "Save correction")}</button>
        <button type="button" className={cn(action, locale === "zh" && "tracking-[0.04em]")} onClick={close}>{t("取消", "Cancel")}</button>
      </div>
    </form> : <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,82px),1fr))] gap-1.5">
      <button type="button" className={cn(action, locale === "zh" && "tracking-[0.04em]")} disabled={field.status === "verified"} onClick={() => onReview(doc.id, field.id, null)}>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="m2 6 3 3 5-6" stroke="currentColor" fill="none"/></svg>{t("原值正确", "Looks right")}</button>
      <button type="button" className={cn(action, locale === "zh" && "tracking-[0.04em]")} ref={trigger} onClick={() => {setValue(field.correction ?? "");setEditing(true);}}>
        <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="M2 11V2q2-1 4 0t4 0v5q-2 1-4 0T2 7" stroke="currentColor" fill="none"/></svg>{t("标记错误", "Mark wrong")}</button>
    </div>)}
  </aside>;
}

export function ExtractionReview({ documents, onReview, animate, locale = "zh", className }: ExtractionReviewProps) {
  const [selection, select] = useState<{ doc: string; field?: string }>();
  const [revealed, reveal] = useState(1);
  const reduced = useReducedMotion();
  const doc = documents.find(item => item.id === selection?.doc) ?? documents[0];
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const count = doc?.fields.length ?? 0;
  const reading = animate && !reduced && revealed < count;
  useEffect(() => {
    if (!reading) return;
    const timer = setInterval(() => reveal(n => n + 1), 420);
    return () => clearInterval(timer);
  }, [reading, doc?.id]);
  if (!doc) return <p>{t("暂无文档", "No documents")}</p>;
  const current = doc.fields.find(item => item.id === selection?.field)
    ?? doc.fields[animate && !reduced ? Math.min(count, revealed) - 1 : 0];
  const tone = (field: ExtractionField) => tones[doc.fields.indexOf(field) % tones.length];
  const issues = documents.flatMap(d => d.fields.filter(f => f.status === "wrong").map(f => ({ d, f })));
  const matches = doc.fields.map(field => ({ field, start: field.quote ? doc.text.indexOf(field.quote) : -1 }))
    .filter(item => item.start >= 0).sort((a, b) => a.start - b.start);
  const active = matches.find(item => item.field === current);
  const passages: typeof matches = [];
  for (const match of matches) {
    // Always reserve the selected passage, even if another field shares its text.
    if (active && match !== active && match.start < active.start + active.field.quote.length && match.start + match.field.quote.length > active.start) continue;
    const prev = passages[passages.length - 1];
    if (!prev || match.start >= prev.start + prev.field.quote.length) passages.push(match);
  }
  const choose = (field: string) => {
    reveal(count);
    select({ doc: doc.id, field });
  };
  return <section data-extraction-review="" aria-label={t("提取审核", "Extraction review")} className={cn("forge-surface-card @container [--review-ink:color-mix(in_oklch,var(--fg-violet-500),var(--fg-red-500)_60%)] mx-auto w-full min-w-0 max-w-[1196px] text-[13px] leading-5 text-fg-black [overflow-wrap:anywhere]", className)}>
    <div role="group" aria-label={t("文档", "Documents")} className="mb-4 flex flex-wrap justify-center gap-1.5">
      {documents.map(d => <button type="button" key={d.id} aria-pressed={d === doc}
        onClick={() => { reveal(1); select({ doc: d.id }); }}
        className={cn("flex min-h-10 max-w-full cursor-pointer items-center gap-2 rounded-[10px] bg-fg-grey-100 pr-3 pl-2 text-[13px] font-medium text-fg-grey-700 hover:text-fg-black focus-visible:outline-accent aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:shadow-sm aria-pressed:ring-1 aria-pressed:ring-fg-grey-200 motion-safe:transition-[background-color,box-shadow,color] motion-safe:duration-[160ms]", labelTracking(d.title))}>
        <Logo doc={d} small />{d.title}
      </button>)}
    </div>
    <div key={doc.id} className="relative grid min-w-0 items-center gap-4 [&>svg]:z-10 @[720px]:grid-cols-[minmax(0,34fr)_minmax(0,37fr)_minmax(0,29fr)] @[720px]:gap-5 @[1000px]:grid-cols-[minmax(0,417fr)_minmax(0,363fr)_minmax(0,320fr)] @[1000px]:gap-[4%] @max-[720px]:[&>svg]:hidden">
      <AgentLinks horizontal ports desk durationMs={620} edges={[
        ...passages.map(({field}) => {
          const visible = !reading || doc.fields.indexOf(field) < revealed;
          return { from: "quote-" + field.id, to: "field-" + field.id, active: current === field || undefined,
            color: visible ? tone(field).wire : "opacity-0", revision: animate !== false && visible ? field.id : undefined };
        }),
        ...(current ? [{from:"field-"+current.id,to:"review",color:"text-fg-grey-700",revision:animate === false ? undefined : current.id}] : []),
      ]} />
      <article data-link-margin="" className={cn(card,"p-1.5", enter)}>
        <header className="mb-2 flex min-h-10 items-center gap-2 px-1.5">
          <Logo doc={doc} />
          <div className="min-w-0"><h3 className={cn("text-[13px] font-medium leading-[18px]", labelTracking(doc.channel ?? doc.title))}>{doc.channel ?? doc.title}</h3>
            <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{t("输入","Input")}</p></div>
        </header>
        <div className={cn(surface,"min-h-[170px] p-2.5 text-xs @[960px]:p-3.5")}>
          <h4 className="font-medium leading-[18px]">{doc.subject ?? doc.title}</h4>
          {doc.metadata && <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{doc.metadata}</p>}
          <p className="mt-2 whitespace-pre-wrap leading-5 text-fg-grey-700">
            {passages.map(({field, start}, i) => {
              const prev = passages[i - 1];
              return <span key={field.id}>
                {doc.text.slice(prev ? prev.start + prev.field.quote.length : 0, start)}
                <button type="button" data-link-node={"quote-" + field.id} aria-pressed={field === current}
                  className={cn("relative max-w-full cursor-pointer rounded-[3px] text-left hover:underline focus-visible:outline-accent aria-pressed:ring-1 aria-pressed:ring-current motion-safe:transition-[color,background-color,box-shadow] duration-[360ms]",
                    (!reading || doc.fields.indexOf(field) < revealed) && tone(field).mark)}
                  onClick={() => choose(field.id)}>{field.quote}</button>
              </span>;
            })}
            {doc.text.slice(passages.length ? passages[passages.length - 1].start + passages[passages.length - 1].field.quote.length : 0)}
          </p>
        </div>
      </article>
      <div className={cn(card, "p-1.5", enter)}>
        <header className="mb-2 flex min-h-10 items-center gap-2 px-1.5">
          <Logo />
          <div className="min-w-0"><h3 className={cn("text-[13px] font-medium leading-[18px]", locale === "zh" && "tracking-[0.04em]")}>{t("字段提取器", "Field extractor")}</h3>
            <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{t("结构化输出", "Typed output")}</p></div>
          <span role="status" className="ml-auto max-w-[48%] rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px] text-fg-grey-700">
            {reading ? t("读取中…","Reading…") : matches.length + "/" + count + t(" 来自原文"," from input")}
          </span>
        </header>
        <div className={cn(surface, "space-y-0.5 p-0.5")}>
          {doc.fields.map((field, i) => {
            const pending = reading && i >= revealed;
            const source = field.status === "verified" ? t("已确认", "Verified") : field.status === "wrong" ? t("已更正", "Corrected") : field.source ?? t("原文","Input");
            const value = field.correction ?? field.value;
            return <button key={field.id} type="button" data-link-node={"field-" + field.id} onClick={() => choose(field.id)}
              aria-label={field.label + ": " + (pending ? t("读取中", "reading") : value + ", " + source)}
              aria-pressed={current === field} className="flex min-h-[34px] w-full cursor-pointer items-center gap-1 rounded-md px-1.5 text-left text-xs leading-5 pointer-coarse:min-h-10 @[960px]:gap-1.5 @[960px]:px-2 hover:bg-background focus-visible:outline-accent aria-pressed:bg-background aria-pressed:shadow-sm aria-pressed:ring-1 aria-pressed:ring-fg-grey-200 motion-safe:transition-colors">
              <span className={cn(keyStyle, labelTracking(field.label) ?? "font-mono", pending && "text-fg-grey-600", !pending && field.quote && tone(field).mark)} title={field.label}>{field.label}</span>
              <span className="hidden font-mono text-[10.5px] text-fg-grey-600 @[1060px]:inline">{field.type}</span>
              {pending ? <span className="ml-auto h-2 w-16 rounded bg-fg-grey-200 motion-safe:animate-pulse" /> : <>
                <span className={cn("ml-auto truncate font-medium", enter)} title={value}>{value}</span>
                <span className={cn("flex w-[68px] max-w-[38%] shrink-0 items-center gap-1 rounded-[5px] px-1 text-xs leading-5 text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200",enter,field.status==="wrong" && "text-fg-red-700",field.status==="verified" && "text-fg-green-700")}>
                  <span aria-hidden="true" className="grid size-3 place-items-center [&>svg]:size-3">{!field.source && doc.icon ? doc.icon : "↗"}</span>
                  <span className={cn("truncate", labelTracking(source))} title={source}>{source}</span>
                </span>
              </>}
            </button>;
          })}
        </div>
      </div>
      {current && <FieldReview key={current.id} doc={doc} field={current} locale={locale} onReview={onReview} onInspect={() => { if (reading) choose(current.id); }} />}
    </div>
    <div className={cn(card,"mx-auto mt-5 max-w-[520px] p-3 @[1000px]:max-w-[720px]")}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div><h3 className={cn("font-medium leading-[18px]", locale === "zh" && "tracking-[0.04em]")}>{t("错误样例", "Failure cases")}</h3>
          <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{t("字段提取器每次查询前会先核对这些样例","Field extractor reads these before every lookup")}</p></div>
        <span role="status" className="rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px] text-fg-grey-700">{issues.length}</span>
      </div>
      {!!issues.length && <div className={cn(surface,"py-0.5")}>
        {issues.map(({d, f}) => <button type="button" key={JSON.stringify([d.id, f.id])} className={cn("flex min-h-7 w-full cursor-pointer flex-wrap items-center gap-1.5 px-2.5 text-left text-xs hover:underline focus-visible:outline-accent",enter)}
          title={d.title} onClick={() => { reveal(d.fields.length); select({doc: d.id, field: f.id}); }}>
          <Logo doc={d} small /><span className={labelTracking(f.label) ?? "font-mono"}>{f.label}</span>
          <del className="text-fg-grey-600 decoration-fg-red">{f.value}</del> → <span className="font-medium">{f.correction}</span>
          {f.avoided != null && <span className="ml-auto text-xs text-fg-grey-700">{t("已避免 ","Avoided ")}{f.avoided}×</span>}
        </button>)}
      </div>}
    </div>
  </section>;
}

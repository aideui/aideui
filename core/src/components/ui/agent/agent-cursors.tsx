"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ChatRoundLineLinear, DocumentTextLinear } from "../../../icons";
import { Popover } from "../popover";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CursorSuggestion = {
  id: string;
  agent: string;
  cost: number;
  comment: string;
  label: string;
  before: string;
  after: string;
  accepted?: boolean;
  rejected?: boolean;
  activity?: string;
  /** Optional playback fraction. Zero waits, one leaves a reviewable edit. */
  progress?: number;
  /** Inline note on the original text. Resolving it preserves the text. An empty original displays a comment pin in anchored layouts. */
  commentOnly?: boolean;
};
export type AgentCursorsProps = {
  title: string;
  suggestions: CursorSuggestion[];
  layout?: "document" | "table";
  preview?: ReactNode;
  /** Place each suggestion at the text it edits by calling edit(id) in the document. */
  renderDocument?: (edit: (id: string) => ReactNode) => ReactNode;
  /** Render anchored changes inside cells while retaining native table semantics and scrolling. */
  renderTable?: (edit: (id: string) => ReactNode) => ReactNode;
  onReject?: (id: string) => void;
  onAccept?: (ids: string[]) => void;
  locale?: AgentLocale;
  className?: string;
};

function EditCursor({ suggestion, price }: { suggestion: CursorSuggestion; price: string }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [flip, setFlip] = useState(false);
  const [above, setAbove] = useState(false);
  const remeasure = useRef<(() => void) | null>(null);
  useLayoutEffect(() => {
    const node = anchor.current;
    const sheet = node?.closest("[data-edit-sheet]");
    if (!node || !sheet) return;
    const measure = () => {
      // The gallery scales the entire sheet. Compare distances in the same coordinate system.
      const bounds = sheet.getBoundingClientRect();
      const scale = bounds.width / (sheet as HTMLElement).offsetWidth || 1;
      const point = node.getBoundingClientRect();
      const left = (point.left - bounds.left) / scale;
      const remaining = (bounds.bottom - point.top) / scale;
      setAbove(remaining < 68 && (point.top - bounds.top) / scale > 80);
      const right = sheet.clientWidth - left;
      setFlip(right < 150 && left > right);
    };
    remeasure.current = measure;
    measure();
    const observer = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(measure);
    observer?.observe(sheet);
    if (node.parentElement) observer?.observe(node.parentElement);
    sheet.addEventListener("scroll", measure, { passive: true });
    return () => {
      remeasure.current = null;
      observer?.disconnect();
      sheet.removeEventListener("scroll", measure);
    };
  }, []);
  useLayoutEffect(() => { remeasure.current?.(); }, [suggestion.progress]);
  return <span ref={anchor} aria-hidden="true" className="pointer-events-none relative inline-block w-0 align-baseline">
    {suggestion.progress !== 1 && <span className="absolute -top-3.5 left-0 h-4 w-[1.5px] rounded-sm bg-foreground motion-safe:animate-[pulse_1.1s_ease-in-out_infinite]" />}
    <span className={cn("absolute z-10 flex w-max max-w-40 font-sans text-xs font-normal leading-4 tracking-normal group-hover/edit:z-20 group-focus-visible/edit:z-20",
      above ? "bottom-3 flex-col-reverse" : "-top-1 flex-col",
      flip ? "right-0 items-end" : "left-0", suggestion.progress === 1 && "hidden group-focus-visible/edit:flex group-hover/edit:flex")}>
      <svg width="17" height="21" viewBox="0 0 15 18" className={cn("fill-fg-black stroke-background drop-shadow-sm motion-safe:transition-transform motion-safe:duration-[140ms]",flip && "-scale-x-100",above && "-scale-y-100")}><path d="M1 1Q1 0 2 1L14 11H8L5 17Z"/></svg>
      <span className={cn("flex max-w-36 flex-col gap-px rounded-lg bg-foreground px-[9px] py-[5px] text-left text-background shadow-md motion-safe:animate-[sd-forge-answer-in_200ms_ease-out]", above ? "-mb-0.5" : "-mt-0.5",
        flip ? "mr-[15px]" : "ml-[15px]", above ? (flip ? "rounded-br-none" : "rounded-bl-none") : (flip ? "rounded-tr-none" : "rounded-tl-none"))}>
        <span className="flex items-center gap-3 font-medium"><span className={cn("truncate", labelTracking(suggestion.agent))}>{suggestion.agent}</span><span className="ml-auto shrink-0 rounded bg-current/10 px-1 text-[11px] tabular-nums">{price}</span></span>
        <span className="block max-w-[123px] truncate leading-[17px] opacity-80">{suggestion.activity ?? suggestion.label}</span>
      </span>
    </span>
  </span>;
}

function TypedEdit({ text, progress }: { text: string; progress?: number }) {
  const chars = Array.from(text);
  const [length, setLength] = useState(0);
  useEffect(() => {
    if (progress !== undefined || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const count = Math.ceil((Date.now() - start) / 95);
      setLength(count);
      if (count >= chars.length) window.clearInterval(timer);
    }, 50);
    return () => window.clearInterval(timer);
  }, [chars.length, progress]);
  return <ins className="bg-fg-black/[0.04] text-fg-black no-underline">
    <span className="sr-only motion-reduce:not-sr-only">{text}</span>
    <span aria-hidden="true" className="motion-reduce:hidden">{chars.slice(0, progress === undefined ? length : Math.ceil(chars.length * progress)).join("")}</span>
  </ins>;
}

export function AgentCursors({ title, suggestions, layout = "document", preview, renderDocument, renderTable, onReject, onAccept, locale = "zh", className }: AgentCursorsProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [following, follow] = useState<string>();
  const [thread, show] = useState<string>();
  const [opened, open] = useState<string>();
  const [replies, reply] = useState<Record<string, string[]>>({});
  const selected = suggestions.find(s => s.id === opened);
  const renderContent = layout === "table" ? renderTable : renderDocument;
  const pending = suggestions.filter(s => !s.commentOnly && !s.accepted && !s.rejected && (s.progress ?? 1) >= 1);
  const active = suggestions.filter(s => (s.progress ?? 0) > 0 && (s.progress ?? 1) < 1);
  const cost = (n: number) => "$" + n.toFixed(2);
  const table = layout === "table";
  const action = cn("cursor-pointer rounded-md bg-foreground px-2.5 py-1 text-[13px] leading-5 text-background hover:opacity-90 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40 motion-safe:transition-opacity motion-safe:duration-[160ms]", locale === "zh" && "tracking-[0.04em]");
  const people = [...new Set(suggestions.map(s => s.agent))];
  const tones = ["text-fg-yellow-700","text-fg-violet-500","text-fg-cyan-500","text-fg-green-700"];
  function edit(id: string) {
    const index = suggestions.findIndex(s => s.id === id);
    const s = suggestions[index];
    if (!s) return null;
    if (s.accepted) return s.commentOnly ? s.before : s.after;
    if (s.progress === 0 || s.rejected || (following && following !== s.agent)) return s.before;
    const pin = s.commentOnly && !s.before;
    return <Popover key={id} title={s.agent + " · " + s.label} width="260px" align="start" openOnHover
      open={thread === id} onOpenChange={value => show(current => value ? id : current === id ? undefined : current)}
      trigger={<button type="button" aria-label={s.commentOnly ? s.agent + t(" 批注 "," comment ") + s.comment : s.agent + t(" 建议改为 "," suggests ") + s.after}
        onFocus={event => { if (event.currentTarget.matches(":focus-visible")) show(id); }}
        className={cn("group/edit relative inline-block max-w-full text-left align-baseline focus-visible:outline-2", pin
          ? "grid size-7 cursor-pointer place-items-center rounded-full rounded-bl-[3px] bg-foreground text-background shadow-md motion-safe:transition-transform motion-safe:duration-[340ms] motion-safe:hover:scale-105"
          : "cursor-pointer rounded-sm hover:bg-fg-black/[0.08]")}>
        {pin ? <ChatRoundLineLinear size={14} /> : s.commentOnly ? <span className="border-b border-dashed">{s.before}</span> : <>
        <del className="opacity-50">{s.before}</del>
        <span className="border-b border-current bg-fg-black/[0.06]"><TypedEdit key={s.after} text={s.after} progress={s.progress} /></span></>}
        {!pin && <EditCursor suggestion={s} price={cost(s.cost)} />}
      </button>}>
      {close => <form className="space-y-2 text-[13px] leading-5 text-fg-black wrap-anywhere" onSubmit={event => {
        event.preventDefault();
        const input = event.currentTarget.elements.namedItem("reply") as HTMLInputElement;
        const text = input.value.trim();
        if (!text) return;
        reply(prev => ({...prev,[id]:[...(prev[id] ?? []),text]}));
        input.value = "";
      }}>
        <p>{s.comment}</p>
        {!s.commentOnly && <p><del>{s.before}</del> → {s.after}</p>}
        {replies[id]?.map((text,i) => <p key={i}>{t("我","Me")} · {text}</p>)}
        <input name="reply" aria-label={t("回复","Reply")+" "+s.agent} placeholder={t("回车回复","Enter to reply")} className="w-full rounded-md border border-fg-grey-200 bg-background px-[9px] py-[3px] focus-visible:outline-2" />
        <div className="flex flex-wrap items-center gap-2">
          {onAccept && (s.progress ?? 1) >= 1 && <button type="button" className={action} onClick={() => { close(); onAccept([id]); }}>{s.commentOnly ? t("解决批注","Resolve") : t("采纳","Accept")}</button>}
          {onReject && !s.commentOnly && <button type="button" onClick={() => { close(); onReject(id); }}>{t("拒绝","Reject")}</button>}
          <button type="button" className="ml-auto" onClick={close}>{t("关闭","Close")}</button>
        </div>
      </form>}
    </Popover>;
  }
  return <section aria-label={title} onKeyDown={event => { if (event.key === "Escape") show(undefined); }}
    className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[700px] overflow-hidden rounded-xl bg-background text-sm text-fg-black ring-1 ring-fg-grey-200 wrap-anywhere",className)}>
    <header className="flex min-h-11 flex-wrap items-center gap-2 border-b border-fg-grey-200 py-1.5 pr-2.5 pl-3.5 text-[13px] leading-5">
      <DocumentTextLinear size={16} className="text-fg-grey-700" />
      <h3 title={title} className={cn("mr-auto min-w-0 flex-1 truncate text-fg-grey-700 @max-[440px]:basis-[80%]", labelTracking(title))}>{title}</h3>
      {onAccept && <button type="button" disabled={!pending.length} className={cn(action,"order-last")} onClick={() => onAccept(pending.map(s => s.id))}>{t("全部采纳","Accept all")}</button>}
      <div role="group" aria-label={t("协作助手","Agents in this document")} className="flex flex-wrap gap-[3px]">
        {people.map((name,i) => <button type="button" key={name} aria-label={t("跟随 ","Follow ")+name} aria-pressed={following === name} title={[name, active.find(s => s.agent === name)?.activity].filter(Boolean).join(" · ")}
          className={cn("grid size-6 cursor-pointer place-items-center rounded-full bg-background text-xs font-medium ring-1 ring-inset ring-fg-grey-300 focus-visible:outline-2 aria-pressed:ring-2 aria-pressed:ring-current motion-safe:transition-[scale,box-shadow,opacity] motion-safe:duration-[220ms] motion-safe:hover:scale-110", tones[i%tones.length], following && following !== name && "opacity-60")}
          onClick={() => { show(undefined); follow(following === name ? undefined : name); }}>{Array.from(name)[0]}</button>)}
      </div>
      <span role="status" className="text-xs text-fg-grey-700">{pending.length ? t(pending.length + " 条建议",pending.length + " suggestions") : active.length ? t(active.length + " 人编辑中", active.length + " editing") : t("无待处理建议","Up to date")}</span>
      <span className="text-xs font-medium tabular-nums">{cost(suggestions.reduce((n,s) => n+s.cost,0))}</span>
    </header>
    <span role="status" className="sr-only">{pending.map(s => s.agent + " · " + s.comment).join(" ")}</span>
    {renderContent ? <div data-edit-sheet="" tabIndex={0} role="region" aria-label={t("协作内容", "Collaborative content")} className={cn("h-[576px] overflow-auto overscroll-contain px-4 pt-9 pb-11 focus-visible:outline-2 focus-visible:-outline-offset-2 @min-[540px]:px-11",
      !table && active.length > 0 && "@min-[640px]:[mask-image:linear-gradient(to_bottom,black_60%,transparent)] @min-[640px]:focus-within:mask-none @min-[640px]:hover:mask-none")}>
      {preview}
      {renderContent(edit)}
    </div> : <div className={cn("max-h-[576px] overflow-auto p-4",table && "h-[576px]")}>
      {preview}
      <div role={table ? "table" : "list"} aria-label={title} className={table ? "min-w-[28rem]" : "space-y-4"}>
        {suggestions.filter(s => !following || s.agent === following).map(s => <div key={s.id} role={table ? "row" : "listitem"} className={table ? "grid grid-cols-[1fr_2fr_1fr] items-start gap-3 border-b border-fg-grey-200 py-3" : "flex flex-wrap items-start gap-2"}>
          <div role={table ? "rowheader" : undefined} className="font-medium">{s.label}</div>
          <div role={table ? "cell" : undefined} className="min-w-0 flex-[1_1_12rem]">
            {s.commentOnly || s.rejected || s.progress === 0 ? s.before : s.accepted ? s.after : <>
              <del className="text-fg-grey-700">{s.before}</del>{" "}
              <TypedEdit key={s.after} text={s.after} progress={s.progress} />
              <span className="inline-block align-top text-fg-black">
                <svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><path d="M1 1L13 10L7 10L4 15Z" /></svg>
                <span className="ml-2 block rounded-lg rounded-tl-none bg-accent p-2 text-xs text-accent-foreground">{s.agent} · {cost(s.cost)}</span>
              </span>
            </>}
          </div>
          <div role={table ? "cell" : undefined} className="min-w-0 flex-[0_1_9rem] space-y-2 text-xs text-fg-grey-700">
            {(s.progress ?? 1) < 1 ? s.activity : s.rejected ? t("已拒绝","Rejected") : s.accepted ? (s.commentOnly ? t("已解决", "Resolved") : t("已采纳", "Accepted")) : <>
              <button type="button" aria-expanded={thread === s.id} onMouseEnter={() => show(s.id)}
                onClick={() => show(s.id)} className={action}>{t("评论", "Comments")} {(replies[s.id]?.length ?? 0) + 1}</button>
              {thread === s.id && <form className="space-y-1" onSubmit={event => {
                event.preventDefault();
                const input = event.currentTarget.elements.namedItem("reply") as HTMLInputElement;
                const text = input.value.trim();
                if (!text) return;
                reply(prev => ({ ...prev, [s.id]: [...(prev[s.id] ?? []), text] }));
                input.value = "";
              }}><p>{s.comment}</p>
                {replies[s.id]?.map((text, i) => <p key={i}>{t("我", "Me")} · {text}</p>)}
                <input name="reply" aria-label={t("回复", "Reply") + " " + s.agent} placeholder={t("回车回复", "Enter to reply")} className="w-full rounded-md border border-fg-grey-200 bg-background p-1" />
                <button type="button" onClick={() => show(undefined)}>{t("收起", "Close")}</button>
              </form>}
              {!s.commentOnly && <button type="button" className={action} aria-haspopup="dialog" onClick={() => open(s.id)}>{t("查看建议", "Review")}</button>}
              {onReject && !s.commentOnly && <button type="button" className="ml-1" onClick={() => onReject(s.id)}>{t("拒绝","Reject")}</button>}
              {onAccept && <button type="button" aria-label={(s.commentOnly ? t("解决批注", "Resolve") : t("采纳", "Accept")) + " " + s.label} className={action} onClick={() => onAccept([s.id])}>{s.commentOnly ? t("解决批注", "Resolve") : t("采纳", "Accept")}</button>}
            </>}
          </div>
        </div>)}
      </div>
    </div>}
    <Modal open={!!selected} title={selected?.label ?? ""} locale={locale} onOpenChange={value => { if (!value) open(undefined); }}>
      {selected && <div className="space-y-2 text-sm"><p>{selected.agent} · {selected.comment}</p><p><del>{selected.before}</del> → {selected.after}</p>
        {!selected.accepted && onAccept && <button type="button" className={action} onClick={() => { onAccept([selected.id]); open(undefined); }}>{t("采纳建议", "Accept suggestion")}</button>}
      </div>}
    </Modal>
  </section>;
}

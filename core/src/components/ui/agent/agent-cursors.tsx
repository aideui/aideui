"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type CursorSuggestion = {
  id: string;
  agent: string;
  cost: number;
  comment: string;
  label: string;
  before: string;
  after: string;
  accepted?: boolean;
};
export type AgentCursorsProps = {
  title: string;
  suggestions: CursorSuggestion[];
  layout?: "document" | "table";
  preview?: ReactNode;
  onAccept?: (ids: string[]) => void;
  locale?: AgentLocale;
  className?: string;
};

function TypedEdit({ text }: { text: string }) {
  const chars = Array.from(text);
  const [length, setLength] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const count = Math.ceil((Date.now() - start) / 95);
      setLength(count);
      if (count >= chars.length) window.clearInterval(timer);
    }, 50);
    return () => window.clearInterval(timer);
  }, [chars.length]);
  return <ins className="bg-fg-blue-50 text-fg-blue-800 no-underline">
    <span className="sr-only motion-reduce:not-sr-only">{text}</span>
    <span aria-hidden="true" className="motion-reduce:hidden">{chars.slice(0, length).join("")}</span>
  </ins>;
}

export function AgentCursors({ title, suggestions, layout = "document", preview, onAccept, locale = "zh", className }: AgentCursorsProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [following, follow] = useState<string>();
  const [thread, show] = useState<string>();
  const [opened, open] = useState<string>();
  const [replies, reply] = useState<Record<string, string[]>>({});
  const selected = suggestions.find(s => s.id === opened);
  const pending = suggestions.filter(s => !s.accepted);
  const cost = (n: number) => "$" + n.toFixed(2);
  const table = layout === "table";
  const action = "rounded-full bg-fg-black px-3 py-1.5 text-xs text-white";
  return <section className={cn("forge-surface-card w-full min-w-0 rounded-2xl border border-fg-grey-200 bg-background text-sm text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center gap-2 border-b border-fg-grey-200 p-3 text-xs">
      <h3 className="mr-auto font-medium">{title}</h3>
      <span role="status">{pending.length ? t(pending.length + " 条建议", pending.length + " suggestions") : t("无待处理建议", "Up to date")}</span>
      <span>{cost(suggestions.reduce((n, s) => n + s.cost, 0))}</span>
      {onAccept && !!pending.length && <button type="button" className={action} onClick={() => onAccept(pending.map(s => s.id))}>{t("全部采纳", "Accept all")}</button>}
    </header>
    <div className={cn("p-4", table && "overflow-x-auto")}>
      <div className="mb-3 flex flex-wrap gap-2">
        {[...new Set(suggestions.map(s => s.agent))].map(name => <button type="button" key={name} aria-pressed={following === name}
          className="inline-flex items-center gap-1 rounded-full border border-fg-grey-200 px-2 py-1 text-xs aria-pressed:border-fg-blue aria-pressed:text-fg-blue"
          onClick={() => follow(following === name ? undefined : name)}>
          <span aria-hidden className="grid size-5 place-items-center rounded-full bg-fg-grey-100">{name.slice(0, 1)}</span>{following === name ? t("跟随中", "Following") : t("跟随", "Follow")} {name}
        </button>)}
      </div>
      {preview}
      <div role={table ? "table" : "list"} aria-label={title} className={table ? "min-w-[28rem]" : "space-y-4"}>
        {suggestions.filter(s => !following || s.agent === following).map(s => <div key={s.id} role={table ? "row" : "listitem"} className={table ? "grid grid-cols-[1fr_2fr_1fr] items-start gap-3 border-b border-fg-grey-200 py-3" : "flex flex-wrap items-start gap-2"}>
          <div role={table ? "rowheader" : undefined} className="font-medium">{s.label}</div>
          <div role={table ? "cell" : undefined} className="min-w-0 flex-[1_1_12rem]">
            {s.accepted ? s.after : <>
              <del className="text-fg-grey-700">{s.before}</del>{" "}
              <TypedEdit key={s.after} text={s.after} />
              <span className="inline-block align-top text-fg-black">
                <svg aria-hidden="true" width="14" height="16" viewBox="0 0 14 16" fill="currentColor"><path d="M1 1L13 10L7 10L4 15Z" /></svg>
                <span className="ml-2 block rounded-lg rounded-tl-none bg-fg-black p-2 text-xs text-white">{s.agent} · {cost(s.cost)}</span>
              </span>
            </>}
          </div>
          <div role={table ? "cell" : undefined} className="min-w-0 flex-[0_1_9rem] space-y-2 text-xs text-fg-grey-700">
            {s.accepted ? t("已采纳", "Accepted") : <>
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
              <button type="button" className={action} aria-haspopup="dialog" onClick={() => open(s.id)}>{t("查看建议", "Review")}</button>
              {onAccept && <button type="button" aria-label={t("采纳", "Accept") + " " + s.label} className={action} onClick={() => onAccept([s.id])}>{t("采纳", "Accept")}</button>}
            </>}
          </div>
        </div>)}
      </div>
    </div>
    <Modal open={!!selected} title={selected?.label ?? ""} locale={locale} onOpenChange={value => { if (!value) open(undefined); }}>
      {selected && <div className="space-y-2 text-sm"><p>{selected.agent} · {selected.comment}</p><p><del>{selected.before}</del> → {selected.after}</p>
        {!selected.accepted && onAccept && <button type="button" className={action} onClick={() => { onAccept([selected.id]); open(undefined); }}>{t("采纳建议", "Accept suggestion")}</button>}
      </div>}
    </Modal>
  </section>;
}

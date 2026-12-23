"use client";

import { useRef, useState, type ReactNode } from "react";
import { PaperclipLinear, AltArrowRightLinear, CheckCircleLinear, CloseCircleLinear, ListCheckLinear, PenLinear, WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { TextArea } from "../forms/text-area";
import type { ApprovalRisk } from "./approval";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ReviewRequest = {
  id: string;
  title: string;
  source?: string;
  /** Agent mark used in the queue and detail heading. */
  icon?: ReactNode;
  /** Supporting document names, in display order. */
  sources?: string[];
  model?: string;
  category?: string;
  ageMinutes?: number;
  context?: string;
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
  const group = useRef<HTMLDivElement>(null);
  const heading = title ?? text("审核中心","Review center");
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
  const cancel = () => {
    setReject(false);
    setDraft(undefined);
    group.current?.focus({ preventScroll: true });
  };
  const undo = () => {
    group.current?.focus({ preventScroll: true });
    onUndo?.();
  };
  const finish = (origin: HTMLElement, reason?: string) => {
    if (!item || busy || (draft !== undefined && !draft.trim())) return;
    origin.closest<HTMLElement>('[role="group"]')?.focus({ preventScroll: true });
    onReview({ id: item.id, action: reason ? "reject" : "approve", content: draft ?? item.content, reason });
  };
  const [skipped, setSkipped] = useState<string[]>([]);
  const skip = () => {
    if (queue.length < 2) return;
    setSkipped(ids => ids.includes(item.id) ? ids : [...ids,item.id]);
    const next = queue[(queue.indexOf(item) + 1) % queue.length];
    setId(next.id);
    const list = group.current?.querySelector<HTMLElement>("[data-review-list]");
    const row = list?.children[queue.indexOf(next)];
    if (list && row) {
      const box = list.getBoundingClientRect();
      const rect = row.getBoundingClientRect();
      list.scrollTop += Math.min(0, rect.top - box.top) + Math.max(0, rect.bottom - box.bottom);
    }
  };
  const flag = item?.flag;
  const at = flag?.excerpt ? item.content.indexOf(flag.excerpt) : -1;
  const total = reviewed + pending.length;
  const oldest = Math.max(0,...pending.map(row => row.ageMinutes ?? 0));
  const counts = { all: pending.length, high: pending.filter(row => row.risk === "high").length, flag: pending.filter(row => row.flag).length };
  const action = cn("inline-flex min-h-7 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2 text-[13px] font-medium ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-100 disabled:cursor-default disabled:opacity-45 motion-safe:transition-colors motion-safe:duration-200 motion-safe:active:scale-[.98]", locale === "zh" && "tracking-[0.04em]");
  const shortcut = (key: string) => <kbd className="inline-flex h-4 min-w-4 items-center justify-center rounded bg-current/10 px-1 font-sans text-xs leading-4 tracking-normal">{key}</kbd>;
  return (
    <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[756px] overflow-hidden rounded-xl bg-background text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200",className)}>
      <div ref={group} tabIndex={0} role="group" aria-busy={busy} aria-label={text("审核队列", "Review queue")} className="rounded-xl outline-offset-[-2px] focus-visible:outline-foreground"
        onKeyDown={event => {
          if (busy || event.nativeEvent.isComposing || event.repeat) return;
          if (event.key === "Escape" && (reject || draft !== undefined)) {
            event.preventDefault(); event.stopPropagation(); cancel(); return;
          }
          if (draft !== undefined && (event.metaKey || event.ctrlKey) && event.key === "Enter") { event.preventDefault(); finish(event.currentTarget); return; }
          if (locked || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || (event.target as Element).closest("textarea,input,[contenteditable]")) return;
          const key = event.key.toLowerCase();
          if (key === "z" && onUndo) { event.preventDefault(); undo(); return; }
          if (!item || !["a","e","r","s"].includes(key)) return;
          event.preventDefault();
          if (key === "a") finish(event.currentTarget);
          if (key === "e") setDraft(item.content);
          if (key === "r") setReject(true);
          if (key === "s") skip();
        }}>
        <header className="flex min-h-[49px] flex-wrap items-center gap-x-2 gap-y-2 border-b border-fg-grey-200 py-2.5 pr-3 pl-4">
          <h3 className={cn("mr-1 flex items-center gap-2 font-medium", labelTracking(heading))}><ListCheckLinear size={16} />{heading}</h3>
          <span aria-hidden className="hidden h-1.5 w-20 overflow-hidden rounded-sm bg-fg-grey-100 @lg:block">
            <span className="block h-full rounded-sm bg-foreground motion-safe:transition-[width] motion-safe:duration-700 motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]" style={{width:(total ? Math.min(100,Math.max(0,reviewed/total*100)) : 0)+"%"}}>
              <span className="block h-full bg-[linear-gradient(90deg,transparent_40%,var(--color-background)_50%,transparent_60%)] bg-size-[200%_100%] opacity-40 motion-safe:animate-[forge-shimmer_1800ms_linear_infinite]" />
            </span>
          </span>
          <span role="status" className="text-xs leading-[18px] text-fg-grey-700 tabular-nums">{text("已审核", "Reviewed")} <strong key={reviewed} className="inline-block font-medium text-fg-black motion-safe:animate-[forge-research-source_420ms_cubic-bezier(.32,.72,.24,1)]">{reviewed}</strong> / {total}</span>
          {oldest > 0 && <span className="text-xs leading-[18px] text-fg-grey-700">· {text("最长等待 ", "Oldest ")}{oldest}{text(" 分钟","m")}</span>}
          {onUndo && <button type="button" className="ml-auto flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-[13px] hover:bg-fg-grey-100 disabled:opacity-50 motion-safe:animate-[forge-review-in_360ms_cubic-bezier(.32,.72,.24,1)]" disabled={locked} aria-keyshortcuts="Z" onClick={undo}>{text("撤销上次审核", "Undo review")} {shortcut("Z")}</button>}
        </header>
        <div className="grid min-w-0 @2xl:h-[552px] @2xl:grid-cols-[268px_minmax(0,1fr)]">
          <aside className="flex min-h-0 min-w-0 flex-col border-b border-fg-grey-200 @2xl:border-r @2xl:border-b-0">
            <div className="flex min-h-[41px] flex-wrap items-center gap-1 border-b border-fg-grey-200 p-2">
              {(["all","high","flag"] as const).map(key => <button key={key} type="button" disabled={locked}
                aria-pressed={filter === key} onClick={() => { setFilter(key); setId(undefined); }}
                className="flex h-6 cursor-pointer items-center gap-[5px] rounded-md px-2.5 text-xs leading-[18px] text-fg-grey-700 hover:bg-fg-grey-50 aria-pressed:font-medium aria-pressed:text-fg-black aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-fg-grey-200 motion-safe:transition-all motion-safe:duration-[160ms]">
                {key === "all" ? text("全部", "All") : key === "high" ? text("高风险", "High risk") : text("待核实", "Flagged")}
                <span className="text-fg-grey-600 tabular-nums">{counts[key]}</span>
              </button>)}
            </div>
            <div data-review-list="" className="max-h-[190px] overflow-y-auto bg-fg-grey-50 px-2 py-[9px] @2xl:max-h-none @2xl:flex-1">
              {queue.map(row => <button key={row.id} type="button" disabled={locked} aria-pressed={item.id === row.id}
                onClick={() => setId(row.id)} className="mb-0.5 flex min-h-14 w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-left motion-safe:[transition:background-color_160ms_ease,box-shadow_200ms_ease] motion-safe:animate-[forge-review-in_460ms_cubic-bezier(.32,.72,.24,1)] hover:bg-fg-grey-100 aria-pressed:bg-background aria-pressed:shadow-sm aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-fg-grey-200">
                <span className="grid size-6 shrink-0 place-items-center rounded-md bg-background ring-1 ring-inset ring-fg-grey-200">{row.icon ?? <WidgetLinear size={14} />}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 leading-[18px]"><span className="flex-1 truncate font-medium" title={row.title}>{row.title}</span>
                    {row.ageMinutes !== undefined && <span className="shrink-0 text-xs leading-[18px] text-fg-grey-600 tabular-nums">{row.ageMinutes}{text("分","m")}</span>}
                  </span>
                  <span className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700">{row.category ?? row.source}{skipped.includes(row.id) && text(" · 已跳过"," · skipped")}</span>
                </span>
              </button>)}
            </div>
          </aside>
          <div className="flex min-h-0 min-w-0 flex-col [overflow-wrap:anywhere]">
            {item ? <>
              <div key={item.id} className="max-h-[460px] overflow-auto px-5 pt-[18px] pb-5 motion-safe:animate-[forge-review-in_320ms_cubic-bezier(.32,.72,.24,1)] @2xl:max-h-none @2xl:flex-1">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg ring-1 ring-fg-grey-200 [&>svg]:size-4">{item.icon ?? <WidgetLinear size={16} />}</span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 font-medium">{item.source}
                      <span className={cn("rounded-[5px] px-[7px] text-xs leading-5",item.risk==="high" ? "bg-fg-red/10 text-fg-red" : "bg-fg-grey-100 text-fg-grey-700")}>
                        {item.risk === "high" ? text("高风险", "High risk") : item.risk === "medium" ? text("中风险", "Medium risk") : text("低风险", "Low risk")}
                      </span>
                    </div>
                    {item.model && <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{item.model}</p>}
                  </div>
                </div>
                <h4 className="mt-4 text-[15px] leading-6 font-medium">{item.title}</h4>
                {item.context && <p className="mt-2.5 text-fg-grey-700"><span className="font-medium text-fg-grey-800">{text("原因","Why")}</span> {item.context}</p>}
                <div className="mt-4 pt-0.5">
                {draft !== undefined ? <TextArea autoFocus label={text("编辑内容","Edit")} value={draft} onChange={setDraft} disabled={busy} rows={7} />
                  : <div className="leading-[22px] whitespace-pre-wrap">
                    {flag && at >= 0 ? <>{item.content.slice(0,at)}<button type="button" aria-expanded={note} className="cursor-pointer rounded-sm bg-fg-yellow-600/10 px-0.5 text-fg-yellow-800 underline decoration-dotted underline-offset-4" onClick={() => setNote(!note)}>{flag.excerpt}</button>{item.content.slice(at+flag.excerpt.length)}</> : item.content}
                    {flag && (note || at < 0) && <p className="mt-4 border-l-2 border-fg-yellow-600 pl-3 text-fg-grey-700 motion-safe:animate-[forge-review-in_200ms_cubic-bezier(.32,.72,.24,1)]">{flag.note}</p>}
                  </div>}
                </div>
                {!!item.sources?.length && <ul aria-label={text("参考资料", "Sources")} className="mt-4 flex flex-wrap gap-x-3.5 gap-y-1 text-xs leading-5 text-fg-grey-700">
                  {item.sources.map((source, i) => <li key={i} className="flex min-w-0 items-center gap-1.5"><PaperclipLinear aria-hidden size={14} className="shrink-0" />{source}</li>)}
                </ul>}
              </div>
              <footer className="border-t border-fg-grey-200 px-4 py-3">
                <div key={reject ? "reject" : draft !== undefined ? "edit" : "review"} className="flex flex-wrap items-center gap-2 motion-safe:animate-[forge-review-in_220ms_cubic-bezier(.32,.72,.24,1)]">
                {reject ? [text("依据不足","Insufficient evidence"),text("内容有误","Incorrect"),text("超出范围","Out of scope")].map((reason,index) =>
                  <button autoFocus={index === 0} key={reason} type="button" className={cn(action,"text-fg-red")} disabled={busy} onClick={event=>finish(event.currentTarget,reason)}>{reason}</button>)
                  : <button type="button" className={cn(action,"bg-foreground text-background ring-foreground hover:bg-foreground hover:opacity-85")} aria-keyshortcuts={draft !== undefined ? "Control+Enter Meta+Enter" : "A"} disabled={busy || (draft !== undefined && !draft.trim())} onClick={event=>finish(event.currentTarget)}>
                    <CheckCircleLinear size={14} />{draft !== undefined ? <>{text("保存并批准","Save and approve")} {shortcut("⌘↵")}</> : <>{text("批准","Approve")} {shortcut("A")}</>}
                  </button>}
                {reject || draft !== undefined ? <button type="button" className={action} disabled={busy} aria-keyshortcuts="Escape" onClick={cancel}>{text("取消","Cancel")} {shortcut("Esc")}</button> : <>
                  <button type="button" className={action} disabled={busy} aria-keyshortcuts="E" onClick={()=>setDraft(item.content)}><PenLinear size={14} />{text("编辑","Edit")} {shortcut("E")}</button>
                  <button type="button" className={action} disabled={busy} aria-keyshortcuts="R" onClick={()=>setReject(true)}><CloseCircleLinear size={14} />{text("拒绝","Reject")} {shortcut("R")}</button>
                  <button type="button" className={action} disabled={busy||queue.length<2} aria-keyshortcuts="S" onClick={skip}><AltArrowRightLinear size={14} />{text("跳过","Skip")} {shortcut("S")}</button>
                </>}
                </div>
              </footer>
            </> : <p className="m-auto p-5">{text("当前列表已清空","Queue clear")}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

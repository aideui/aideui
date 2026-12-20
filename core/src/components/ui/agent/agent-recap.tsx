"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { rowAction, accentButton } from "../../../internal/agent-kit";
import { pick, type AgentLocale } from "./agent-utils";

export type RecapEvent = {
  id: string;
  title: string;
  detail: string;
  icon?: ReactNode;
  time: string;
  /** Relative position in the displayed period, from 0 to 1. */
  position: number;
  status: "needs-you" | "failed" | "done";
  actionLabel?: string;
  canUndo?: boolean;
};
export type AgentRecapProps = {
  start: string;
  end: string;
  events: RecapEvent[];
  onAction?: (id: string, action: "approve" | "retry" | "undo") => void;
  locale?: AgentLocale;
  className?: string;
};

const order = ["needs-you", "failed", "done"] as const;
const pageSize = 3;
const colors = { "needs-you": "text-fg-yellow-800", failed: "text-fg-red-500", done: "text-fg-green-700" };

export function AgentRecap({ start, end, events, onAction, locale = "zh", className }: AgentRecapProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [active, setActive] = useState<string>();
  const [pages, setPages] = useState({ "needs-you": 0, failed: 0, done: 0 });
  const [replay, setReplay] = useState(0);
  const selected = events.find(e => e.id === active);
  const labels = { "needs-you": t("待你处理", "Needs you"), failed: t("失败", "Failed"), done: t("已完成", "Done") };
  const groups = order.map(status => {
    const rows = events.filter(e => e.status === status);
    const count = Math.ceil(rows.length / pageSize);
    const index = rows.findIndex(e => e.id === active);
    const page = index >= 0 ? Math.floor(index / pageSize) : Math.max(0, Math.min(count - 1, pages[status]));
    return { status, rows, count, page };
  });
  const points = [...events].sort((a, b) => a.position - b.position)
    .map(e => ({ ...e, x: 2 + Math.max(0, Math.min(1, e.position)) * 96 }));
  const curve = points.map(({ x }, i) => {
    const left = Math.max(x - 7, ((points[i - 1]?.x ?? -2) + x) / 2);
    const right = Math.min(x + 7, ((points[i + 1]?.x ?? 102) + x) / 2);
    return `L${left} 58 C${(left+x)/2} 58 ${(left+x)/2} 14 ${x} 14 S${(right+x)/2} 58 ${right} 58`;
  }).join(" ");
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 rounded-2xl border border-fg-grey-200 bg-background p-3 text-xs text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center gap-3">
      <h3 className="mr-auto text-sm font-medium">{t("离开期间", "While you were away")}</h3>
      {groups.map(({status, rows}) => <span key={status} className={colors[status]}>{labels[status]} {rows.length}</span>)}
      {points.length > 0 && <button type="button" className={rowAction} onClick={() => setReplay(n => n + 1)}>{t("回放", "Replay")}</button>}
    </header>
    <div className="relative h-16 border-b border-fg-grey-200">
      <svg key={replay} className="forge-recap-curve size-full text-fg-grey-500" aria-hidden="true" viewBox="0 0 100 64" preserveAspectRatio="none">
        <path d={`M0 58 ${curve} L100 58`} fill="none" stroke="currentColor" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
      </svg>
      {points.map(e => <button key={e.id} type="button" title={e.title} aria-label={e.time + " · " + e.title} aria-pressed={e.id === active}
        onClick={() => setActive(e.id === active ? undefined : e.id)}
        style={{ left: e.x + "%" }} className={cn("absolute top-3.5 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full", colors[e.status])}>
        <span key={replay} style={{ animationDelay: e.x * 14 + "ms" }}
          className={cn("forge-recap-point rounded-full bg-current", e.id === active ? "size-3" : "size-2")} />
      </button>)}
    </div>
    <div className="flex justify-between gap-2 text-fg-grey-700"><span>{start}</span><span role="status">{selected ? selected.time + " · " + selected.title : null}</span><span>{end}</span></div>
    {!events.length && <p>{t("暂无活动", "No activity")}</p>}
    {events.length > 0 && <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-2">
      {groups.map(({ status, rows, count, page }) => <section key={status} aria-label={labels[status]} className="min-w-0 rounded-xl bg-fg-grey-50 p-2">
        <h4 className="mb-2 flex justify-between px-1 text-fg-grey-700">{labels[status]} <span>{rows.length}</span></h4>
        {!rows.length && <p className="p-3 text-center text-fg-grey-700">{t("暂无记录", "No events")}</p>}
        <ul className="space-y-2">{rows.slice(page * pageSize, (page + 1) * pageSize).map(e => {
          const action = status === "needs-you" ? "approve" : status === "failed" ? "retry" : "undo";
          return <li key={e.id} className={cn("space-y-2 rounded-lg border bg-background p-3", active === e.id ? "border-fg-blue-400" : "border-fg-grey-200")}>
            <div className="flex items-center gap-2">{e.icon}<strong className="font-medium">{e.title}</strong></div>
            <div className="flex flex-wrap justify-between gap-2 text-fg-grey-700"><span>{e.time}</span><span className={colors[status]}>{labels[status]}</span></div>
            {(active === e.id || status !== "needs-you") && <p className="leading-5 text-fg-grey-700">{e.detail}</p>}
            <div className="flex flex-wrap gap-2">
              {status === "needs-you" && <button type="button" className={rowAction} aria-expanded={active === e.id} onClick={() => setActive(active === e.id ? undefined : e.id)}>{active === e.id ? t("收起", "Hide") : t("审阅", "Review")}</button>}
              {onAction && (action !== "undo" || e.canUndo) && <button type="button" className={action === "approve" ? accentButton : rowAction}
                onClick={() => onAction(e.id, action)}>{action === "approve" ? e.actionLabel ?? t("批准", "Approve") : action === "retry" ? t("重试", "Retry") : t("撤销", "Undo")}</button>}
            </div>
          </li>;
        })}</ul>
        {count > 1 && <div className="mt-2 flex items-center justify-between gap-1">
          <span role="status">{page + 1} / {count}</span>
          <button type="button" className={rowAction} aria-label={labels[status] + " · " + t("下一组", "Next group")}
            onClick={() => {
              if (selected?.status === status) setActive(undefined);
              setPages(prev => ({ ...prev, [status]: (page + 1) % count }));
            }}>{t("下一组", "Next group")}</button>
        </div>}
      </section>)}
    </div>}
  </section>;
}

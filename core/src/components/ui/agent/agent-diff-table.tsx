"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens. Not a replacement for DataTable.
 */

import { useId, useRef, useState } from "react";
import { cn } from "../../../lib/utils";
import { AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick } from "./agent-utils";

export type AgentDiffColumn = {
  key: string;
  label: string;
};

export type AgentDiffChange = "keep" | "remove" | "add";

export type AgentDiffRow = {
  id: string;
  cells: Record<string, string>;
  change: AgentDiffChange;
};

const focusResult = (node: HTMLParagraphElement | null) => node?.focus({ preventScroll: true });
const action = "inline-flex min-h-7 cursor-pointer items-center justify-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium leading-5 hover:bg-foreground/5 focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-[160ms]";

export function AgentDiffTable({
  title,
  locale = "zh",
  columns,
  rows,
  applyLabel,
  appliedLabel = locale === "zh" ? "项变更已应用" : "edits applied",
  onApply,
  toggleHint = locale === "zh" ? "点击变更行可取消或重新选择" : "Click changed rows to toggle",
  formatApplyLabel,
  formatAppliedLabel,
  motion = "auto",
  className = "",
}: {
  title: string;
  locale?: "zh" | "en";
  columns: AgentDiffColumn[];
  rows: AgentDiffRow[];
  applyLabel?: string;
  appliedLabel?: string;
  onApply?: (includedIds: string[]) => void;
  toggleHint?: string;
  /** Format the complete button text, including count and pluralization. */
  formatApplyLabel?: (count: number) => string;
  /** Format the complete completion text, including count. */
  formatAppliedLabel?: (count: number) => string;
  motion?: MotionPreference;
  className?: string;
}) {
  const [excluded, setExcluded] = useState<Set<string>>(() => new Set());
  const [applied, setApplied] = useState<number>();
  const done = applied !== undefined;
  const body = useRef<HTMLTableSectionElement>(null);
  const cursor = useRef<string | undefined>(undefined);
  const hint = useId();
  const changes = rows.filter(row => row.change !== "keep");
  const changed = changes.filter(row => !excluded.has(row.id));
  const removals = changed.filter((row) => row.change === "remove").length;
  const additions = changed.filter((row) => row.change === "add").length;

  function toggle(id: string) {
    if (done) return;
    setExcluded(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function jump(direction: number) {
    const buttons = body.current?.querySelectorAll<HTMLButtonElement>("button[data-change]");
    if (!buttons?.length) return;
    const current = Array.from(buttons).findIndex(button => button.dataset.change === cursor.current);
    const next = current < 0 ? (direction > 0 ? 0 : buttons.length - 1) : (current + direction + buttons.length) % buttons.length;
    buttons[next].focus();
  }

  const text = (zh: string, en: string) => pick(locale, zh, en);
  const all = changes.length === changed.length;
  const toggleAll = all ? text("取消全选", "Deselect all") : text("全部选择", "Select all");
  const apply = formatApplyLabel ? formatApplyLabel(changed.length) : applyLabel
    ? applyLabel.replace("changes", `${changed.length} ${changed.length === 1 ? "change" : "changes"}`)
    : text(`应用 ${changed.length} 项变更`, `Apply ${changed.length} ${changed.length === 1 ? "change" : "changes"}`);

  return (
    <section data-motion={motion} className={cn("forge-surface-card min-w-0 rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200",
      motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}>
      <header className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 px-4 pt-4 pb-2 text-xs leading-4 text-fg-grey-700 wrap-anywhere">
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="shrink-0 text-foreground">
          <path d="M8 1q.5 4.5 5 5-4.5.5-5 5-.5-4.5-5-5 4.5-.5 5-5Zm4.5 9q.3 2.2 2.5 2.5-2.2.3-2.5 2.5-.3-2.2-2.5-2.5 2.2-.3 2.5-2.5Z"/>
        </svg>
        <h2 className={cn("font-medium text-foreground", labelTracking(title))}>{title}</h2>
        {!done && toggleHint && <span id={hint} className="leading-[18px]"><span aria-hidden>· </span>{toggleHint}</span>}
      </header>
      <div role="region" aria-label={title} aria-describedby={!done && toggleHint ? hint : undefined}
        tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2">
        <table aria-label={title} className="w-full text-left whitespace-nowrap tabular-nums">
          <thead>
            <tr className="border-b border-foreground/[0.06] text-xs leading-4 text-fg-grey-700">
              {columns.map(column => (
                <th scope="col" key={column.key} className={cn("px-4 py-2 font-medium", labelTracking(column.label))}>{column.label}</th>
              ))}
            </tr>
          </thead>
          <tbody ref={body}>
            {rows.map(row => {
              const active = row.change !== "keep" && !excluded.has(row.id);
              const interactive = row.change !== "keep" && !done;
              const removal = row.change === "remove";
              const kind = removal ? text("删除", "Remove") : text("新增", "Add");
              const mark = row.change !== "keep" && <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded text-[13px] font-medium leading-4 ring-1 ring-inset motion-safe:transition-colors motion-safe:duration-[360ms]",
                active ? "bg-foreground text-background ring-foreground" : "text-fg-grey-700 ring-foreground/25")}>{removal ? "−" : "+"}</span>;
              return (
                <tr key={row.id} onClick={interactive ? () => toggle(row.id) : undefined}
                  className={cn("border-b border-foreground/[0.04] last:border-0 motion-safe:transition-colors motion-safe:duration-[360ms]",
                    interactive && "cursor-pointer hover:bg-foreground/[0.045]",
                    active && removal && "bg-fg-red-500/[0.08] hover:bg-fg-red-500/[0.13]",
                    active && !removal && "bg-fg-green-500/10 hover:bg-fg-green-500/15",
                    row.change !== "keep" && !active && "text-fg-grey-700")}>
                  {columns.map((column, index) => {
                    const value = row.cells[column.key];
                    const content = <span className={cn("decoration-transparent motion-safe:transition-colors motion-safe:duration-300",
                      index === 0 && removal && "line-through", index === 0 && removal && active && "decoration-fg-red")}>{value}</span>;
                    return <td key={column.key} className="px-4 py-2 leading-[22px]">
                      {index !== 0 ? value : interactive ? (
                        <button type="button" data-change={row.id} aria-pressed={active} aria-label={kind + " " + (value || row.id)}
                          aria-keyshortcuts="ArrowUp ArrowDown Y N" onFocus={() => { cursor.current = row.id; }}
                          onClick={event => { event.stopPropagation(); toggle(row.id); }}
                          onKeyDown={event => {
                            if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return;
                            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
                              event.preventDefault();
                              jump(event.key === "ArrowUp" ? -1 : 1);
                            } else if (/^[yn]$/i.test(event.key)) {
                              event.preventDefault();
                              if (active !== (event.key.toLowerCase() === "y")) toggle(row.id);
                            }
                          }}
                          className="flex w-full cursor-pointer items-center gap-2 rounded text-left focus-visible:outline-2 focus-visible:outline-foreground">
                          {mark}{content}
                        </button>
                      ) : <span className={cn("flex items-center gap-2", row.change === "keep" && "pl-6")}>
                        {mark}{row.change !== "keep" && <span className="sr-only">{kind} {active ? text("已应用", "applied") : text("已排除", "excluded")}</span>}{content}
                      </span>}
                    </td>;
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <footer className="flex min-h-11 flex-wrap items-center gap-2 py-2 pr-2 pl-4 shadow-[inset_0_1px_var(--fg-grey-200)]">
        {done ? <p ref={focusResult} tabIndex={-1} role="status" className="flex items-center gap-1.5 outline-none motion-safe:animate-[forge-fade-up_320ms_ease-out]">
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" className="text-fg-green-700">
            <path d="m3 8 3 3 7-7" pathLength="1" strokeDasharray="1" className="motion-safe:animate-[forge-check-draw_420ms_cubic-bezier(.22,1,.36,1)]" stroke="currentColor" strokeWidth="1.5" fill="none"/>
          </svg>
          {formatAppliedLabel ? formatAppliedLabel(applied) : `${applied} ${appliedLabel}`}
        </p> : <>
          <p aria-live="polite" aria-atomic="true" className="mr-auto flex items-center gap-2 text-fg-grey-700 tabular-nums">
            <span key={changed.length} aria-hidden className="grid h-5 min-w-5 place-items-center rounded-[5px] bg-fg-grey-100 px-1.5 text-xs font-medium text-fg-black motion-safe:animate-[forge-delegate-in_300ms_ease-out]">{changed.length}</span>
            {text(`删除 ${removals} 项 · 新增 ${additions} 项`, `${removals} ${removals === 1 ? "removal" : "removals"} · ${additions} ${additions === 1 ? "addition" : "additions"}`)}
          </p>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {changes.length > 1 && columns.length > 0 && <span className="inline-flex gap-0.5 text-fg-grey-700">
              <button type="button" aria-label={text("上一处", "Previous change")} onClick={() => jump(-1)} className={cn(action,"size-7 px-0")}><AltArrowLeftLinear size={16} /></button>
              <button type="button" aria-label={text("下一处", "Next change")} onClick={() => jump(1)} className={cn(action,"size-7 px-0")}><AltArrowRightLinear size={16} /></button>
            </span>}
            {!!changes.length && <button type="button" className={cn(action, "ring-1 ring-inset ring-foreground/10", labelTracking(toggleAll))}
              onClick={() => setExcluded(new Set(all ? changes.map(row => row.id) : []))}>{toggleAll}</button>}
            <button type="button" disabled={!changed.length} onClick={() => {
              setApplied(changed.length);
              onApply?.(changed.map(row => row.id));
            }} className={cn(action, "bg-foreground text-background hover:bg-foreground/85", labelTracking(apply))}>{apply}</button>
          </div>
        </>}
      </footer>
    </section>
  );
}

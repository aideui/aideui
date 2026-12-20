"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { Spinner } from "../feedback";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type CommitEntry = {
  id: string;
  message: string;
  author: string;
  time: string;
  kind?: "fix" | "release" | "feature" | "merge";
  details?: ReactNode;
  children?: CommitEntry[];
};
export type CommitTrailProps = {
  branch: string;
  commits: CommitEntry[];
  committing?: boolean;
  defaultExpanded?: string[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function CommitTrail({ branch, commits, committing, defaultExpanded = [], locale = "zh", motion = "auto", className }: CommitTrailProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const kinds = {
    fix: [text("修复", "Fix"), "yellow"], feature: [text("新增", "Feature"), "green"],
    release: [text("发布", "Release"), "purple"], merge: [text("合并", "Merge"), "blue"],
  } as const;
  function rows(items: CommitEntry[], depth = 0): ReactNode {
    return <ol className={cn("relative ml-2 border-l border-fg-blue-300", depth > 0 && "rounded-bl-xl border-b")}>
      {items.map(entry => {
        const open = expanded.includes(entry.id);
        const badge = entry.kind && kinds[entry.kind];
        return <li key={entry.id} className="relative pl-3">
          <i aria-hidden className="absolute -left-1 top-5 size-2 rounded-full bg-fg-blue-500 outline-2 outline-background" />
          <button type="button" aria-expanded={open} className="flex min-h-11 w-full cursor-pointer flex-wrap items-center gap-2 rounded-lg px-1 py-2 text-left hover:bg-fg-grey-100"
            onClick={() => setExpanded(ids => ids.includes(entry.id) ? ids.filter(id => id !== entry.id) : [...ids, entry.id])}>
            <span className="min-w-24 flex-1 break-words text-sm">{entry.message}</span>
            {badge && <SoftBadge tone={badge[1]}>{badge[0]}{entry.children?.length ? " " + entry.children.length : ""}</SoftBadge>}
            <span className="text-xs tabular-nums text-fg-grey-700">{entry.time}</span>
          </button>
          {open && <>
            <div className="grid gap-1 break-words px-1 pb-2 text-xs leading-5 text-fg-grey-700">
              <span>{entry.author} · <code>{entry.id}</code></span>{entry.details}
            </div>
            {entry.children?.length ? rows(entry.children, depth + 1) : null}
          </>}
        </li>;
      })}
    </ol>;
  }
  function count(items: CommitEntry[]): number {
    return items.reduce((n, item) => n + 1 + count(item.children ?? []), 0);
  }
  return <AgentCard className={cn("w-full", className)} title={branch} action={count(commits) + text(" 次提交", " commits")}>
    {committing && <div className="flex items-center gap-2 text-xs text-fg-blue" role="status">
      {!reduced && <Spinner size={16} />}{text("正在提交", "Committing")}
    </div>}
    {rows(commits)}
  </AgentCard>;
}

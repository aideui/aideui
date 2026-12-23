"use client";

import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion as Motion, useIsPresent } from "motion/react";
import { AltArrowDownLinear, CodeLinear, FileTextLinear, CopyLinear } from "../../../icons";
import { Spinner } from "../feedback";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CommitEntry = {
  id: string;
  message: string;
  author: string;
  time: string;
  kind?: "fix" | "release" | "feature" | "merge";
  details?: ReactNode;
  coAuthor?: string;
  files?: number;
  added?: number;
  removed?: number;
  pending?: boolean;
  tag?: string;
  children?: CommitEntry[];
};
export type CommitTrailProps = {
  branch: string;
  commits: CommitEntry[];
  branches?: string[];
  onBranchChange?: (branch: string) => void;
  refs?: Record<string, string>;
  maxHeight?: number;
  committing?: boolean;
  defaultExpanded?: string[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function CommitDetails({ children, merge, reduced }: { children: ReactNode; merge: boolean; reduced: boolean }) {
  const present = useIsPresent();
  return <Motion.div inert={!present} initial={reduced ? false : { height: 0, opacity: 0 }}
    animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
    transition={{ duration: reduced ? 0 : merge ? .42 : .36, ease: [0.22, 1, 0.36, 1] }}
    className="relative overflow-clip">{children}</Motion.div>;
}

export function CommitTrail({ branch, commits, branches, onBranchChange, refs, maxHeight = 420, committing, defaultExpanded = [], locale = "zh", motion = "auto", className }: CommitTrailProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [detail, setDetail] = useState<string>();
  const [cursor, setCursor] = useState("");
  const [feedback, setFeedback] = useState<{ id: string; message: string }>();
  const copyVersion = useRef(0);
  function clearFeedback() {
    copyVersion.current++;
    setFeedback(undefined);
  }
  const list = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const kinds = {
    fix: [text("修复", "Fix"), "bg-fg-yellow-50 text-fg-yellow-700"],
    feature: [text("新增", "Feature"), "bg-fg-green-50 text-fg-green-700"],
    release: [text("发布", "Release"), "bg-fg-violet-50 text-fg-violet-700"],
    merge: [text("合并", "Merge"), "bg-fg-grey-100 text-fg-black"],
  } as const;
  function flatten(items: CommitEntry[], all = false): CommitEntry[] {
    return items.flatMap(item => [item, ...(all || expanded.includes(item.id) ? flatten(item.children ?? [], all) : [])]);
  }
  const visible = flatten(commits);
  const count = flatten(commits, true).filter(entry => !entry.pending).length;
  const transition = { duration: reduced ? 0 : .52, ease: [0.22, 1, 0.36, 1] as const };
  const current = visible.find(item => item.id === cursor) ?? visible[0];
  async function copy(id: string) {
    const version = ++copyVersion.current;
    try {
      await navigator.clipboard.writeText(id);
      if (copyVersion.current === version) setFeedback({ id, message: text("已复制提交编号 ", "Copied hash ") + id });
    } catch {
      if (copyVersion.current === version) setFeedback({ id, message: text("未能复制，请手动选择编号", "Select the hash to copy it manually") });
    }
  }
  function rows(items: CommitEntry[], depth = 0): ReactNode {
    return <ol aria-label={depth ? text("分支提交", "Branch commits") : text("提交记录", "Commits") + " · " + branch} className={cn("relative", depth > 0 && "pt-0.5 pb-3.5")}>
      {items.map((entry, index) => {
        const merge = !!entry.children?.length;
        const open = merge ? expanded.includes(entry.id) : detail === entry.id || expanded.includes(entry.id);
        const badge = !entry.pending && entry.kind && !merge && kinds[entry.kind];
        const toggle = () => {
          clearFeedback();
          if (merge) {
            setExpanded(ids => open ? ids.filter(id => id !== entry.id) : [...ids, entry.id]);
            if (open && flatten(entry.children!, true).some(e => e.id === detail)) setDetail(undefined);
          } else {
            setExpanded(ids => ids.filter(id => id !== entry.id));
            setDetail(open ? undefined : entry.id);
          }
        };
        const details = open && <CommitDetails merge={merge} reduced={reduced}>
            {merge ? <div className={cn("relative", depth > 0 && "ml-3")}>
              <span aria-hidden className="absolute inset-y-0 left-2 w-7 text-fg-black/55">
                <svg className="absolute top-0" width="28" height="14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 0C9 7 21 4 21 14" /></svg>
                <i className="absolute inset-y-3.5 left-[20.25px] w-[1.5px] bg-current" />
                <svg className="absolute bottom-0 -scale-y-100" width="28" height="14" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M9 0C9 7 21 4 21 14" /></svg>
              </span>
              {rows(entry.children!, depth + 1)}
            </div> : <div className={cn("space-y-0.5 pt-0.5 pr-2.5 pb-2.5 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]", depth ? "pl-[46px]" : "pl-10")}>
              <div className="flex min-h-6 flex-wrap items-center gap-1.5"><span className="text-fg-grey-800">{entry.author}{entry.coAuthor && " + " + entry.coAuthor}</span> · {entry.time}</div>
              <div className="flex min-h-6 flex-wrap items-center gap-1.5">
                <code>{entry.id}</code>
                <button type="button" aria-label={text("复制提交编号", "Copy hash")} className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100"
                  onClick={() => copy(entry.id)} onKeyDown={event => {
                    if (event.key === "Escape") {
                      event.currentTarget.closest("li")?.querySelector<HTMLButtonElement>("[data-commit]")?.focus();
                      toggle();
                    }
                  }}><CopyLinear size={13} /></button>
                {entry.files != null && <span>{entry.files}{text(" 个文件", " files")}</span>}
                {entry.added != null && <span className="text-fg-green-700">+{entry.added}</span>}
                {entry.removed != null && <span className="text-fg-red-700">−{entry.removed}</span>}
              </div>
              {entry.details != null && <div>{entry.details}</div>}
              {feedback?.id === entry.id && <span role="status" className="block">{feedback.message}</span>}
            </div>}
          </CommitDetails>;
        return <Motion.li key={entry.id} className={cn("relative", !depth && !index && items.length > 1 && "overflow-clip")}
          initial={reduced ? false : entry.pending ? { height: 0, opacity: 0 } : { transform: "translateY(4px)", opacity: 0 }}
          animate={{ height: "auto", opacity: 1, transform: "translateY(0px)" }} transition={transition}>
          {!depth && <span aria-hidden className={cn("absolute left-[16.25px] w-[1.5px] bg-fg-black/55", index === 0 ? "top-4" : "top-0",
            merge && open ? "bottom-[calc(100%_-_32px)]" : index === items.length - 1 ? "-bottom-3 [mask-image:linear-gradient(black_calc(100%_-_16px),transparent)]" : "bottom-0")} />}

          <button type="button" data-commit={entry.id} aria-label={[entry.message, entry.author, entry.coAuthor, entry.pending ? text("正在提交", "Committing") : entry.time, merge ? entry.children!.length + text(" 次提交", " commits") : null].filter(Boolean).join(" · ")}
            aria-expanded={open} tabIndex={current?.id === entry.id ? 0 : -1}
            onFocus={() => setCursor(entry.id)}
            onKeyDown={event => {
              if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                const forward = event.key === "ArrowRight";
                if (forward && !merge && open) return;
                event.preventDefault();
                if (open !== forward) toggle();
                else if (forward) event.currentTarget.closest("li")?.querySelector("ol")?.querySelector<HTMLButtonElement>("[data-commit]:not([inert] *)")?.focus();
                else if (depth) event.currentTarget.closest("ol")?.closest("li")?.querySelector<HTMLButtonElement>("[data-commit]")?.focus();
                return;
              }
              if (event.key === "Escape") {
                if (open) toggle();
                else setDetail(undefined);
                return;
              }
              const index = visible.indexOf(entry);
              const next = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: visible.length - 1 }[event.key];
              if (next === undefined) return;
              event.preventDefault();
              list.current?.querySelectorAll<HTMLButtonElement>("[data-commit]:not([inert] *)")[Math.max(0, Math.min(visible.length - 1, next))]?.focus();
            }}
            className={cn("group relative flex w-full cursor-pointer items-center rounded-md pr-2 text-left hover:bg-fg-black/[.04] focus-visible:-outline-offset-2",
              depth ? "h-6 pl-[26.5px] text-xs text-fg-grey-700" : "h-8 pl-2 text-[13px] leading-5 text-fg-grey-800",
              open && !merge && "bg-fg-black/[.04]", !reduced && "transition-colors duration-[140ms]")}
            onClick={() => { setCursor(entry.id); toggle(); }}>
            <span aria-hidden className={cn("relative grid shrink-0 place-items-center text-fg-black", depth ? "mr-3 w-[5px]" : "mr-3.5 w-[18px]")}>
              {entry.pending ? <span key="pending" className="relative grid size-4 place-items-center rounded-full bg-background">
                {reduced ? "…" : <>
                  <Motion.i className="absolute inset-0 rounded-full border border-current" animate={{ scale: [.5, .5, .66, 1.4, 1.4], opacity: [0, 0, .6, 0, 0] }} transition={{ duration: 2.4, repeat: Infinity, times: [0, .56, .62, .9, 1], ease: "easeOut" }} />
                  <svg width="16" height="16" className="motion-safe:animate-[spin_900ms_linear_infinite]" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="8" cy="8" r="7" opacity=".15" /><circle cx="8" cy="8" r="7" strokeDasharray="14 30" strokeLinecap="round" />
                  </svg>
                </>}
              </span> : depth ? <i className="size-[5px] rounded-full bg-current" /> :
                <Motion.span key="done" initial={reduced ? false : { scale: .4, opacity: 0 }}
                  animate={reduced ? { scale: 1, opacity: 1 } : { scale: [.4, 1.12, 1], opacity: [0, 1, 1] }}
                  transition={{ ...transition, duration: reduced ? 0 : .38, times: [0, .6, 1] }}
                  className="grid size-4 place-items-center rounded-full bg-fg-grey-100 ring-1 ring-background">
                  <svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m3 6 2 2 4-4" pathLength="1" strokeDasharray="1" className={reduced ? undefined : "motion-safe:animate-[forge-check-draw_360ms_cubic-bezier(.22,1,.36,1)_120ms_both]"} /></svg>
                </Motion.span>}
            </span>
            <span className={cn("flex min-w-0 flex-1 items-center", detail && entry.id !== detail && "opacity-40 group-hover:opacity-100 group-focus-visible:opacity-100", !reduced && "transition-opacity duration-[260ms]")}>
              <span title={entry.message} className={cn("min-w-0 truncate", labelTracking(entry.message))}>
                {entry.message.split("`").map((part, index) => index % 2 === 0 ? part :
                  <code key={index} title={refs?.[part] ?? (part.includes(".") ? text("文件", "File") : text("分支", "Branch"))}
                    className={cn("mx-0.5 inline-flex items-center gap-0.5 rounded-md bg-fg-grey-100 px-1 align-middle font-mono text-fg-grey-800", depth ? "text-[10px] leading-[15px]" : "text-[11px] leading-[17px]")}>
                    {part.includes(".") ? <FileTextLinear size={11} /> : <CodeLinear size={11} />}{part}
                  </code>)}
              </span>
              {entry.tag && <span className="max-w-16 truncate rounded bg-fg-grey-100 px-1 text-[11px]">{entry.tag}</span>}
              {merge && <AltArrowDownLinear size={12} className={cn("ml-1 shrink-0 text-fg-grey-600", !reduced && "motion-safe:transition-transform duration-[260ms]", !open && "-rotate-90")} />}
              <span className="mr-1 flex-1" />
              {badge && <span className={cn("shrink-0 rounded-md px-[7px] text-[11px] leading-5", labelTracking(badge[0]), badge[1])}>{badge[0]}</span>}
              <span className={cn("shrink-0 pl-3 text-right tabular-nums text-fg-grey-700", depth ? "text-[11px]" : "text-xs", entry.pending && labelTracking(text("正在提交", "Committing")), entry.pending && !reduced && "forge-text-shimmer [animation-duration:1300ms]!")}>{entry.pending ? text("正在提交", "Committing") : entry.time}</span>
            </span>
          </button>
          {reduced ? details : <AnimatePresence initial={false}>{details}</AnimatePresence>}
        </Motion.li>;
      })}
    </ol>;
  }
  return <section data-motion={reduced ? "none" : "auto"} className={cn("w-full max-w-[440px] rounded-xl bg-background px-2 pt-1 pb-2.5 text-[13px] text-fg-black shadow-sm ring-1 ring-fg-grey-200", className)}>
    <div className="flex h-9 items-center justify-between gap-2 px-2">
      {branches && branches.length > 1 && onBranchChange ?
        <label className="relative min-w-0 rounded focus-within:ring-1">
          <span aria-hidden className="block truncate pr-4 font-medium">{branch}</span>
          <select value={branch} aria-label={text("切换分支", "Switch branch")} className="absolute inset-0 size-full cursor-pointer bg-background opacity-0" onChange={e => {
            setDetail(undefined); setExpanded([]); setCursor(""); clearFeedback(); onBranchChange(e.target.value);
          }}>{branches.map(b => <option key={b}>{b}</option>)}</select>
          <AltArrowDownLinear size={12} className="pointer-events-none absolute top-1/2 right-0 -translate-y-1/2 text-fg-grey-700" />
        </label> : <strong className="truncate font-medium">{branch}</strong>}
      <span className="shrink-0 text-xs text-fg-grey-700">{count + text(" 次提交", " commits")}</span>
    </div>
    {committing && <div className="flex h-8 items-center gap-2 px-2 text-xs text-fg-grey-700" role="status">
      {!reduced && <Spinner size={16} />}{text("正在提交", "Committing")}
    </div>}
    <div ref={list} className="overflow-y-auto overscroll-contain pb-3.5" style={{ maxHeight }}>
      <div className="relative">
        {rows(commits)}
      </div>
      {!commits.length && <p className="p-2 text-fg-grey-700">{text("暂无提交", "No commits")}</p>}
    </div>
  </section>;
}

"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { useId, useRef, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { DangerTriangleLinear, DocumentTextLinear, FolderBoldDuotone, LockKeyholeLinear, RestartCircleLinear } from "../../../icons";
import { accentButton } from "../../../internal/agent-kit";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Button } from "../button";

import { AgentMark } from "./agent-mark";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

/* ───────────────────────── ChangeLedger ───────────────────────── */

export type LedgerField = { label: string; before?: string; after: string };

export type LedgerEntry = {
  id: string;
  /** What changed, e.g. "张三的角色". */
  title: string;
  /** Where, e.g. "账号管理" or a record number. */
  target?: string;
  icon?: ReactNode;
  fields?: LedgerField[];
  time?: string;
  /** Who made it, e.g. the agent's name. */
  actor?: string;
  status?: "applied" | "undone" | "irreversible";
  /** Entries this one builds on; irreversible changes remain in the ledger. */
  dependsOn?: string[];
};

export type ChangeLedgerProps = {
  entries: LedgerEntry[];
  title?: ReactNode;
  /** Undo one entry; only reversible dependents are passed to the callback. */
  onRedo?: (id: string) => void;
  onUndo?: (id: string, alsoUndone: string[]) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

function dependentsOf(id: string, entries: LedgerEntry[]): string[] {
  const found = new Set<string>([id]);
  const visit = (current: string) => {
    for (const entry of entries) {
      if (entry.status !== "undone" && entry.dependsOn?.includes(current) && !found.has(entry.id)) {
        found.add(entry.id);
        if (entry.status !== "irreversible") visit(entry.id);
      }
    }
  };
  visit(id);
  found.delete(id);
  return [...found];
}

/**
 * Everything an agent changed, each change with before and after and an undo. Pointing at Undo
 * marks what builds on it and would be undone too; changes that cannot be taken back say so.
 */
export function ChangeLedger({ entries, title, onUndo, onRedo, locale = "zh", motion: preference = "auto", size = "md", className }: ChangeLedgerProps) {
  const reduced = useReducedMotion(preference);
  const list = useRef<HTMLOListElement>(null);
  const restore = useRef<string | undefined>(undefined);
  const [hover, setHover] = useState<string>();
  const [confirming, setConfirming] = useState<string>();
  const preview = entries.some(item => item.id === confirming && item.status !== "undone") ? confirming : hover;
  const affected = new Set(preview ? dependentsOf(preview, entries) : []);
  const undoneIds = new Set(entries.filter(entry => entry.status === "undone").map(entry => entry.id));
  const applied = entries.length-undoneIds.size;
  const depths = new Map<string,number>();
  function depth(entry: LedgerEntry): number {
    if (depths.has(entry.id)) return depths.get(entry.id)!;
    depths.set(entry.id,0);
    const parents = entries.filter(item => undoneIds.has(item.id) && entry.dependsOn?.includes(item.id));
    const level = Math.max(0,...parents.map(parent => depth(parent)+1));
    depths.set(entry.id,level);
    return level;
  }
  useLayoutEffect(() => {
    const row = Array.from(list.current?.children ?? []).find(node => node.getAttribute("data-entry") === (confirming ?? restore.current));
    const dialog = row?.querySelector('[role="alertdialog"]');
    if (confirming && !dialog?.contains(document.activeElement)) dialog?.querySelector<HTMLButtonElement>("button")?.focus({preventScroll:true});
    else if (restore.current && document.activeElement === document.body) {
      const target = row?.querySelector<HTMLButtonElement>("button:not(:disabled)") ?? list.current;
      target?.focus({preventScroll:true});
    }
    restore.current = undefined;
  }, [confirming, entries]);

  const label = useId();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const action = cn(locale === "zh" && "tracking-[0.04em]", "inline-flex h-6 cursor-pointer items-center justify-center gap-1 rounded-md bg-fg-black/5 px-[7px] text-xs leading-5 text-fg-black hover:bg-fg-black/10 focus-visible:outline-2 disabled:cursor-not-allowed disabled:text-fg-grey-700 pointer-coarse:min-h-9 @max-[480px]:size-8");
  const reveal = cn("col-start-1 row-start-1 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100",!reduced && "transition-[opacity,background-color] duration-[140ms]");
  return (
    <section className={cn("@container mx-auto w-full max-w-[640px] min-w-0 text-fg-black", className)}>
      <header className="mb-4 flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-fg-grey-700">
        <DocumentTextLinear size={16} className="text-fg-black" />
        <h3 id={label} className={cn("mr-auto min-w-0 text-[13px] leading-5 font-medium text-fg-black wrap-anywhere",labelTracking(title ?? t("变更记录","Ledger")))}>{title ?? t("变更记录", "Ledger")}</h3>
        <span role="status" className="flex shrink-0 gap-3.5 tabular-nums @max-[480px]:w-full @max-[480px]:pl-6">
          <span>{t("共 ", "")}<strong className="font-medium text-fg-black">{entries.length}</strong>{t(" 项", " changes")}</span>
          <span className="sr-only">{t(`${applied} 项生效中`, `${applied} applied`)}</span>
          {undoneIds.size > 0 && <span className={cn(!reduced && "animate-[sd-forge-answer-in_240ms_ease-out]")}><strong className="font-medium text-fg-black">{undoneIds.size}</strong>{t(" 项已撤销"," undone")}</span>}
        </span>
      </header>
      <ol ref={list} tabIndex={-1} aria-labelledby={label} className="rounded-[10px] bg-background p-1 ring-1 ring-inset ring-fg-grey-200">
        {entries.map((entry,index) => {
          const undone = entry.status === "undone";
          const related = undone || entry.status === "irreversible" ? [] : dependentsOf(entry.id, entries);
          const retained = entries.filter(item => item.status === "irreversible" && related.includes(item.id));
          const dependents = related.filter(id => !retained.some(item => item.id === id));
          const highlighted = !undone && (preview === entry.id || affected.has(entry.id));
          const canUndo = !undone && entry.status !== "irreversible" && Boolean(onUndo);
          const retainedChange = entry.status === "irreversible";
          const linked = !undone && affected.has(entry.id);
          const metadata = entry.time || entry.actor;
          const blocked = entry.dependsOn?.some(id => undoneIds.has(id));
          const delay = !reduced && undone && blocked ? .11*depth(entry) : 0;
          return (
            <li key={entry.id} data-entry={entry.id} data-status={entry.status ?? "applied"}
              className={cn("group relative grid min-w-0 grid-cols-1 overflow-clip rounded-[7px] pr-3 pl-2.5 text-[13px] not-last:after:absolute not-last:after:inset-x-3 not-last:after:bottom-0 not-last:after:left-[50px] not-last:after:h-px not-last:after:bg-fg-grey-100", !reduced && "transition-colors duration-200 not-last:animate-[forge-ledger-in_520ms_cubic-bezier(.32,.72,.24,1)]", highlighted && (retainedChange ? "bg-fg-yellow-500/10" : "bg-fg-grey-100"))}
              onKeyDown={event => {
                if (event.key !== "Escape" || confirming !== entry.id || event.nativeEvent.isComposing) return;
                event.stopPropagation();
                setConfirming(undefined);
                event.currentTarget.querySelector<HTMLButtonElement>("button")?.focus();
              }}>
              <motion.div className="min-h-0 min-w-0"
                initial={reduced || index === entries.length - 1 ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0 : .42, delay: reduced ? 0 : .14, ease: [.32,.72,.24,1] }}>
              <div className={cn("flex min-w-0 items-center gap-3 py-2", size === "sm" ? "min-h-12" : "min-h-14")}>
                <span style={{transitionDelay:delay+"s"}} className={cn("grid size-7 shrink-0 place-items-center rounded-[7px] bg-background shadow-xs ring-1 ring-fg-grey-200", !reduced && "transition-[filter,opacity] duration-300",undone && "opacity-50 grayscale")}>
                  {entry.icon ?? <AgentMark />}
                </span>
                <div style={{transitionDelay:delay+"s"}} className={cn("min-w-0 flex-1 leading-5 wrap-anywhere",!reduced && "transition-colors duration-300", undone && "text-fg-grey-700")}>
                  <p className="font-medium"><span className="relative inline-block max-w-full"><span className={labelTracking(entry.title)}>{entry.title}</span>{entry.target && <span className={cn("ml-1.5 font-normal", !reduced && "transition-colors duration-300", undone ? "text-fg-grey-700" : "text-fg-grey-800")} style={{transitionDelay:delay+"s"}}>{entry.target}</span>}
                    <motion.span aria-hidden className="pointer-events-none absolute top-1/2 -inset-x-0.5 h-px origin-left bg-current" initial={false} animate={{scaleX:undone ? 1 : 0}} transition={{duration:reduced ? 0 : .38,delay,ease:[.32,.72,.24,1]}} />
                  </span></p>
                  {entry.fields?.map((field, i) => <p key={i} className="text-xs leading-[18px] text-fg-grey-700">
                    {field.label && <span className={cn("mr-1",labelTracking(field.label))}>{field.label}</span>}
                    {field.before !== undefined && <><del>{field.before || t("空","empty")}</del> <span aria-hidden className="mx-0.5">→</span><span className="sr-only">{t("变为", "to")}</span> </>}{field.after}
                  </p>)}
                </div>
                <div className="grid max-w-[42%] shrink-0 items-center justify-items-end text-xs text-fg-grey-700 wrap-anywhere @min-[480px]:min-w-[108px]">
                  {retainedChange ? (
                    <span className="grid justify-items-end rounded focus-visible:outline-2" tabIndex={metadata && (onUndo || onRedo) ? 0 : undefined} title={[entry.time,entry.actor].filter(Boolean).join(" · ")}>
                      {metadata && !linked && <span className="col-start-1 row-start-1 group-hover:invisible group-focus-within:invisible pointer-coarse:sr-only @max-[480px]:sr-only">{[entry.time,entry.actor].filter(Boolean).join(" · ")}</span>}
                      <span className={cn("col-start-1 row-start-1 flex items-center gap-1", labelTracking(t("不可撤销","Can't undo")), linked && "text-fg-yellow-700", metadata && !linked && "@min-[480px]:pointer-fine:opacity-0 @min-[480px]:pointer-fine:group-hover:opacity-100 @min-[480px]:pointer-fine:group-focus-within:opacity-100", !reduced && "transition-opacity duration-[140ms]")}>
                        <LockKeyholeLinear size={13} />{t("不可撤销", "Can't undo")}
                      </span>
                    </span>
                  ) : linked ? <span className={cn("text-fg-black",labelTracking(t("一并撤销","Also undone")))}>{t("一并撤销", "Also undone")}</span> : undone ? <>
                    <span className={cn("col-start-1 row-start-1",labelTracking(t("已撤销","Undone")),onRedo && "pointer-coarse:hidden group-hover:invisible group-focus-within:invisible")}>{t("已撤销", "Undone")}</span>
                    {onRedo && <button type="button" className={cn(action,reveal)} aria-label={t("重做", "Redo") + " · " + entry.title}
                      disabled={blocked} title={blocked ? t("请先重做前置改动","Redo the prerequisite first") : undefined}
                      onClick={() => { restore.current = entry.id; onRedo(entry.id); }}><RestartCircleLinear size={14} /><span className="@max-[480px]:sr-only">{t("重做", "Redo")}</span></button>}
                  </> : <>
                    {metadata && <span className={cn("col-start-1 row-start-1", onUndo && "pointer-coarse:sr-only group-hover:invisible group-focus-within:invisible")}>
                      {entry.time}<span className="@max-[480px]:sr-only">{entry.time && entry.actor && " · "}{entry.actor}</span>
                    </span>}
                    {onUndo && <button type="button" className={cn(action, "col-start-1 row-start-1", !!metadata && reveal)}
                      aria-haspopup={related.length ? "dialog" : undefined} aria-controls={confirming === entry.id ? label + "-confirm" : undefined} aria-expanded={related.length ? confirming === entry.id : undefined}
                      aria-label={t("撤销", "Undo") + " · " + entry.title + (dependents.length ? t(`，关联 ${dependents.length} 项`, `, ${dependents.length} dependents`) : "")}
                      onPointerEnter={() => setHover(entry.id)} onPointerLeave={() => setHover(undefined)} onFocus={() => setHover(entry.id)} onBlur={() => setHover(undefined)}
                      onClick={() => {
                        setConfirming(related.length ? entry.id : undefined);
                        if (!related.length) { restore.current = entry.id; setHover(undefined); onUndo(entry.id, []); }
                      }}><RestartCircleLinear size={14} /><span className="@max-[480px]:sr-only">{t("撤销", "Undo")}</span></button>}
                  </>}
                </div>
              </div>
              {confirming === entry.id && canUndo && (
                <div id={label + "-confirm"} role="alertdialog" aria-label={pick(locale, "确认撤销", "Confirm undo")} className={cn("flex flex-col gap-2 rounded-xl bg-fg-yellow-50 px-3 py-2.5 text-[13px] leading-5 wrap-anywhere outline outline-1 outline-offset-[-1px] outline-fg-yellow-200", !reduced && "forge-fade-up")}>
                  {!!dependents.length && <>
                    <span className="font-medium text-fg-black">{pick(locale, `以下 ${dependents.length} 项基于这次修改，会一并撤销：`, `${dependents.length} later changes build on this and will be undone too:`)}</span>
                    <ul className="flex flex-col gap-0.5 text-xs text-fg-grey-700">{dependents.map(id => <li key={id}>· {entries.find(item => item.id === id)?.title}</li>)}</ul>
                  </>}
                  {!!retained.length && <p className="text-fg-black [overflow-wrap:anywhere]">
                    {pick(locale, "以下记录不可撤销，将保留", "These changes cannot be undone and will remain")} · {retained.map(item => item.title).join(" · ")}
                  </p>}
                  <span className="flex flex-wrap justify-end gap-2">
                    <Button size="sm" variant="tertiary" color="grey" onClick={e => { setConfirming(undefined); e.currentTarget.closest("li")?.querySelector<HTMLButtonElement>("button")?.focus(); }}>{pick(locale, "算了", "Keep")}</Button>
                    <button type="button" className={cn(accentButton,"cursor-pointer bg-foreground text-background focus-visible:outline-2")} onClick={() => { restore.current = entry.id; if (canUndo) onUndo?.(entry.id, dependents); setHover(undefined); setConfirming(undefined); }}>{dependents.length ? pick(locale, `一起撤销 ${dependents.length + 1} 项`, `Undo ${dependents.length + 1}`) : pick(locale, "仅撤销此项", "Undo this change only")}</button>
                  </span>
                </div>
              )}
              </motion.div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ───────────────────────── AgentCheckpoints ───────────────────────── */

export type Checkpoint = {
  /** Small tool or source mark beside the checkpoint. */
  icon?: ReactNode;
  /** Number of files changed at this step. */
  files?: number;
  failed?: boolean;
  stopped?: boolean;
  /** Marks the first checkpoint in a new attempt. */
  attempt?: number;
  id: string;
  label: string;
  detail?: string;
  time?: string;
  /** Earlier checkpoint this attempt starts from. Omit for a linear run. */
  parentId?: string;
  /** An attempt the run moved away from after a rewind; shown faded beside the line. */
  abandoned?: boolean;
};

export type AgentCheckpointsProps = {
  checkpoints: Checkpoint[];
  /** Task name and a formatted cumulative cost, when available. */
  task?: string;
  cost?: string;
  currentId?: string;
  /** Go back to this point; the next attempt branches from it. */
  onRewind?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  motion?: MotionPreference;
  className?: string;
};

function checkpointLayout(checkpoints: Checkpoint[], current?: string) {
  const indices = new Map<string, number>();
  const lanes: number[] = [];
  const lastUsed = [-1, -1, -1, -1];
  let previous = -1;
  const rows = checkpoints.map((point, index) => {
    const parent = point.parentId === undefined ? previous : indices.get(point.parentId) ?? -1;
    const from = lanes[parent] ?? 0;
    // Prefer a clear lane from the fork to this node. Reuse the oldest on dense runs.
    let lane = from;
    if (parent >= 0 && parent !== index - 1) {
      for (let candidate = 0; candidate < lastUsed.length; candidate++) {
        if (candidate === from) continue;
        if (lane === from || lastUsed[candidate] < lastUsed[lane]) lane = candidate;
        if (lastUsed[lane] < parent) break;
      }
    }
    lastUsed[lane] = index;
    lanes.push(lane);
    indices.set(point.id, index);
    if (!point.abandoned) previous = index;
    return { point, parent, from, lane };
  });
  const active = new Set<number>();
  for (let i = indices.get(current ?? "") ?? -1; i >= 0; i = rows[i].parent) active.add(i);
  const branched = checkpoints.some(point => point.parentId !== undefined);
  const rail = 16 + Math.max(0, ...lanes) * 14;
  return { rows, active, branched, rail };
}

/** An agent run as a line of checkpoints, like git for agents: rewind to any of them and try again. */
export function AgentCheckpoints({ checkpoints, task, cost, currentId, onRewind, title, locale = "zh", size = "md", motion: preference = "auto", className }: AgentCheckpointsProps) {
  const current = currentId ?? [...checkpoints].reverse().find(point => !point.abandoned)?.id;
  const { rows, active, branched, rail } = checkpointLayout(checkpoints, current);
  const attempts = rows.reduce((max, { point }) => Math.max(max, point.attempt ?? 1), 1);
  const label = pick(locale, "检查点", "Checkpoints");
  const heading = useId();
  const reduced = useReducedMotion(preference);
  const list = useRef<HTMLOListElement>(null);
  const height = useRef<number | null>(null);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const before = height.current;
    const after = el.offsetHeight;
    height.current = after;
    if (reduced || !el.animate) return;
    const easing = "cubic-bezier(.32,.72,.24,1)";
    const effects: Animation[] = [];
    if (before !== null && before !== after) {
      effects.push(el.animate([{ height: before + "px" }, { height: after + "px" }], { duration: 220, easing }));
    }
    const glint = el.querySelector("[data-glint]");
    if (glint) effects.push(glint.animate([{ transform: "translateX(-10px) rotate(20deg)" },
      { transform: "translateX(10px) rotate(20deg)" }], { duration: 700, delay: 120, easing: "ease-in-out", fill: "both" }));
    const name = el.querySelector("[data-shine]");
    if (name) effects.push(name.animate([{ backgroundPositionX: "100%" }, { backgroundPositionX: "0%" }], { duration: 800 }));
    return () => effects.forEach(effect => effect.cancel());
  }, [current, rows.length, reduced]);
  return (
    <section data-ask-ai-response="compact" className={cn(
      "forge-surface-card @container mx-auto w-full min-w-0 max-w-[480px] rounded-xl bg-background text-fg-black shadow-xs ring-1 ring-fg-grey-200",
      size === "sm" ? "text-xs" : "text-[13px] leading-5", className,
    )}>
      <header className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3.5 pt-3 pb-1.5">
        <svg aria-hidden="true" className="size-4 shrink-0 text-fg-grey-700" viewBox="0 0 16 16" fill="currentColor">
          <path d="M5 2v12M5 8q0 3 5 3" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".45" />
          <circle cx="5" cy="5" r="2.25" /><circle cx="11" cy="11" r="2.25" />
        </svg>
        <h3 id={heading} className={cn("min-w-0 font-medium wrap-anywhere", labelTracking(title ?? label))}>{title ?? label}</h3>
        {task && <span className={cn("min-w-0 flex-1 truncate text-fg-grey-700", labelTracking(task))} title={task}>{task}</span>}
        <span aria-live="polite" className="ml-auto text-xs leading-4 tabular-nums text-fg-grey-700">
          {rows.length} {pick(locale, "个节点", rows.length === 1 ? "checkpoint" : "checkpoints")}
          {attempts > 1 && <> · {attempts} {pick(locale, "次尝试", "attempts")}</>}
          {cost && <> · {cost}</>}
        </span>
      </header>
      <ol ref={list} aria-labelledby={heading} className="isolate grid grid-cols-1 content-start overflow-clip px-3.5 pb-2.5"
        onKeyDown={event => {
          const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[data-point]"));
          const index = items.findIndex(item => item.contains(event.target as Node));
          const next = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 :
            event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : null;
          if (next === null || !items[next]) return;
          event.preventDefault();
          items[next].focus();
        }}>
        {rows.map(({ point, parent, from, lane }, index) => {
          const isCurrent = point.id === current;
          const faded = !isCurrent && (branched && active.size ? !active.has(index) : point.abandoned);
          const rewind = !isCurrent && onRewind;
          return (
            <li key={point.id} className="contents" aria-current={isCurrent ? "step" : undefined}>
              {parent >= 0 && (
                <span aria-hidden="true" style={{
                  gridRow: `${parent + 1} / ${index + 1}`,
                  marginLeft: 8 + Math.min(from, lane) * 14,
                  width: Math.abs(from - lane) * 14 + 1,
                }} className={cn("pointer-events-none relative col-start-1 flex flex-col origin-top",
                  !reduced && "transition-colors duration-200 animate-[forge-checkpoint-line_220ms_cubic-bezier(.32,.72,.24,1)]",
                  size === "sm" ? "top-[13px]" : "top-[15px]",
                  lane < from && "-scale-x-100",
                  faded ? "text-fg-grey-300" : "text-foreground/40")}>
                  {lane !== from && <svg className="h-6 w-full shrink-0 overflow-visible" viewBox="0 0 15 24" preserveAspectRatio="none" fill="none">
                    <path d="M.5 0 C.5 12 14.5 12 14.5 24" stroke="currentColor" vectorEffect="non-scaling-stroke" />
                  </svg>}
                  <span className="flex-1 border-r border-current" />
                </span>
              )}
              <div data-point tabIndex={onRewind ? isCurrent ? 0 : -1 : undefined}
                onKeyDown={event => {
                  if (!rewind || event.target !== event.currentTarget || event.key !== "Enter" || event.nativeEvent.isComposing) return;
                  event.preventDefault();
                  if (!event.repeat) rewind(point.id);
                }}
                style={{ gridRow: index + 1 }} className={cn("group/point relative col-start-1 flex min-w-0 items-start gap-[7px] rounded-md focus-visible:outline-2 focus-visible:-outline-offset-1",
                  !reduced && "transition-[opacity,translate] duration-[180ms] ease-[cubic-bezier(.32,.72,.24,1)] starting:translate-y-1 starting:opacity-0",
                  size === "sm" ? "py-[3px]" : "py-[5px]")}>
                <span aria-hidden="true" style={{ width: rail + 1 }} className={cn("relative z-10 h-5 shrink-0", !reduced && "transition-[width] duration-[240ms] ease-[cubic-bezier(.32,.72,.24,1)]")}>
                  <span style={{ left: lane * 14 + 8 }} className={cn("absolute top-2.5 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full ring-1 ring-background",
                    !reduced && "transition-[background-color,scale,opacity] duration-[180ms] starting:scale-[.4] starting:opacity-0",
                    isCurrent ? "size-[9px]" : "size-[7px]",
                    point.failed ? "bg-fg-red" : isCurrent ? "bg-foreground" : faded ? "bg-fg-grey-400" : "bg-foreground/50")}>
                    {isCurrent && !reduced && <span data-glint className="absolute inset-0 bg-linear-to-r from-transparent via-background/55 to-transparent" />}
                  </span>
                </span>
                {point.icon && <span aria-hidden="true" className={cn("mt-px grid size-[18px] shrink-0 place-items-center rounded-[5px] bg-background ring-1 ring-inset ring-fg-black/[.06]", faded && "opacity-50", !reduced && "transition-opacity duration-200")}>{point.icon}</span>}
                <span className={cn("min-w-0 flex-1 leading-5 wrap-anywhere", faded && "opacity-50", !reduced && "transition-opacity duration-200")}>
                  <span data-shine={isCurrent && !reduced ? "" : undefined} className={cn(labelTracking(point.label),
                    isCurrent && !reduced && "bg-linear-to-r from-foreground from-35% via-fg-grey-500 to-foreground to-65% bg-[length:300%_100%] bg-clip-text text-transparent forced-colors:text-current")}>{point.label}</span>
                  {point.failed && <span className="ml-1.5 inline-flex rounded bg-fg-red/10 px-1.5 text-xs leading-4 text-fg-red">{pick(locale, "失败", "Failed")}</span>}
                  {point.stopped && !point.failed && <span className="ml-1.5 inline-flex rounded bg-fg-grey-100 px-1.5 text-xs leading-4">{pick(locale, "已停止", "Stopped")}</span>}
                  {point.attempt !== undefined && point.attempt > 1 && <span className="ml-1.5 inline-flex rounded bg-fg-grey-100 px-1.5 text-xs">{pick(locale, "尝试", "Attempt")} {point.attempt}</span>}
                  {isCurrent && <span className="sr-only"> {pick(locale, "当前", "Current")}</span>}
                  {faded && <span className="sr-only"> {pick(locale, "已放弃", "Abandoned")}</span>}
                  {point.parentId && parent >= 0 && <span className="sr-only">{pick(locale, "上一步", "Parent")} {checkpoints[parent].label}</span>}
                  {point.detail && <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-700">{point.detail}</span>}
                </span>
                <span className={cn("mt-0.5 flex shrink-0 items-center gap-2.5 text-xs leading-4 tabular-nums text-fg-grey-700",
                  faded && "opacity-50", !reduced && "transition-opacity duration-200",
                  rewind && "[@media(hover:hover)]:group-hover/point:opacity-0 [@media(hover:hover)]:group-focus-within/point:opacity-0")}>
                  {point.files !== undefined && <span className="sr-only items-center gap-1 opacity-75 @[390px]:not-sr-only @[390px]:inline-flex"><FolderBoldDuotone size={12} aria-hidden="true" />{point.files} {pick(locale, "个文件", point.files === 1 ? "file" : "files")}</span>}
                  {point.time && <span className="min-w-[30px] text-right">{point.time}</span>}
                </span>
                {rewind && <button type="button" className={cn("flex min-h-[22px] shrink-0 cursor-pointer items-center gap-1 rounded-md bg-background px-1.5 text-xs leading-4 font-medium text-fg-black shadow-xs ring-1 ring-fg-grey-200 hover:bg-fg-grey-50 focus-visible:outline-2 [@media(hover:hover)]:absolute [@media(hover:hover)]:right-0 [@media(hover:hover)]:top-1/2 [@media(hover:hover)]:-translate-y-1/2 [@media(hover:hover)]:scale-95 [@media(hover:hover)]:opacity-0 group-hover/point:scale-100 group-hover/point:opacity-100 group-focus-within/point:scale-100 group-focus-within/point:opacity-100",
                    labelTracking(pick(locale, "回到这里", "Rewind")), !reduced && "transition-[opacity,scale] duration-150")}
                    aria-label={pick(locale, `回到这里 · ${point.label}`, `Rewind · ${point.label}`)} onClick={() => rewind(point.id)}
                    onKeyDown={event => {
                      if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                      event.preventDefault();
                      if (!event.repeat) rewind(point.id);
                    }}
                  ><RestartCircleLinear size={14} /><span className="hidden @[390px]:inline">{pick(locale, "回到这里", "Rewind")}</span></button>}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ───────────────────────── AutonomySelector ───────────────────────── */

export type AutonomyLevel = "ask" | "balanced" | "auto";
export type AutonomyAction = { detail?: string; id: string; label: string; icon?: ReactNode; risk: "low" | "medium" | "high" };

export type AutonomySelectorProps = {
  motion?: MotionPreference;
  pinned?: string[];
  defaultPinned?: string[];
  onPinnedChange?: (ids: string[]) => void;
  subtitle?: ReactNode;
  value: AutonomyLevel;
  onChange: (value: AutonomyLevel) => void;
  /** Example actions, sorted by what this level lets the agent do on its own. */
  actions?: AutonomyAction[];
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const LEVELS: { value: AutonomyLevel; zh: string; en: string; zhHint: string; enHint: string }[] = [
  { value: "ask", zh: "始终询问", en: "Always ask", zhHint: "所有操作都需确认", enHint: "Asks before every change" },
  { value: "balanced", zh: "有风险时", en: "If risky", zhHint: "低风险操作自动执行，其余操作需确认", enHint: "Does low-risk work, asks for the rest" },
  { value: "auto", zh: "自动执行", en: "Auto", zhHint: "高风险和已锁定的操作仍会询问", enHint: "Asks for high-risk and pinned actions" },
];

const runsAlone = (level: AutonomyLevel, risk: AutonomyAction["risk"]) => level === "auto" ? risk === "low" || risk === "medium" : level === "balanced" && risk === "low";

function watchVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

function AutonomyCount({count,reduced}:{count:number;reduced:boolean}) {
  const previous=useRef(count);
  const amount=useRef<HTMLSpanElement>(null);
  useLayoutEffect(()=>{
    const before=previous.current;
    previous.current=count;
    if (reduced || before===count) return;
    const animation=amount.current?.animate?.([
      {opacity:0,transform:count>before ? "translateY(70%)" : "translateY(-70%)"},
      {opacity:1,transform:"none"},
    ],{duration:360,easing:"cubic-bezier(.32,.72,.24,1)"});
    return ()=>animation?.cancel();
  },[count,reduced]);
  return <span className="min-w-4 overflow-hidden rounded px-0.5 text-center text-xs leading-[18px] text-fg-black ring-1 ring-inset ring-fg-grey-200 tabular-nums">
    <span ref={amount} className="block">{count}</span>
  </span>;
}

/** How much the agent may do on its own, said in plain words, with its real actions sorted by the choice. */
export function AutonomySelector({ value, onChange, motion: preference="auto", pinned, defaultPinned=[], onPinnedChange, subtitle, actions = [], title, locale = "zh", size = "md", className }: AutonomySelectorProps) {
  const groupId = useId();
  const visible=useSyncExternalStore(watchVisibility,()=>document.visibilityState==="visible",()=>false);
  const reduced = useReducedMotion(preference) || !visible;
  const index = Math.max(0, LEVELS.findIndex(level => level.value === value));
  const current = LEVELS[index];
  const [local,setLocal]=useState(defaultPinned);
  const locked=pinned ?? local;
  const card=useRef<HTMLElement>(null);
  const focusId=useRef<string|undefined>(undefined);
  const text=(zh:string,en:string)=>pick(locale,zh,en);
  const headingTitle=title ?? text("自主程度","Autonomy");
  const automatic=(action:AutonomyAction)=>!locked.includes(action.id) && runsAlone(value,action.risk);
  const alone=actions.filter(automatic);
  const asks=actions.filter(action=>!automatic(action));
  useLayoutEffect(()=>{
    if(focusId.current===undefined)return;
    const next=Array.from(card.current?.querySelectorAll<HTMLButtonElement>("[data-lock]") ?? []).find(b=>b.dataset.lock===focusId.current);
    next?.focus({preventScroll:true});
    focusId.current=undefined;
  },[locked]);
  const toggle=(id:string)=>{
    const next=locked.includes(id)?locked.filter(item=>item!==id):[...locked,id];
    focusId.current=id;
    setLocal(next);
    onPinnedChange?.(next);
  };
  return <section data-motion={reduced ? "none" : "auto"} ref={card} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[432px] rounded-[10px] bg-background text-fg-black shadow-sm ring-1 ring-inset ring-fg-grey-200",size==="sm"?"text-[13px]":"text-sm",className)}>
    <header className="flex items-center gap-3 px-[17px] pt-4">
      <svg aria-hidden width="16" height="14" viewBox="0 0 16 14" fill="currentColor" className="shrink-0">
        <path d="M7 1Q8 5 12 6Q8 7 7 11Q6 7 2 6Q6 5 7 1Z"/><circle cx="12" cy="11" r="1" opacity=".55"/>
      </svg>
      <div className="min-w-0 [overflow-wrap:anywhere]">
        <h3 dir="auto" className={cn("text-[15px] font-medium leading-5",labelTracking(headingTitle))}>{headingTitle}</h3>
        <p dir="auto" className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{subtitle ?? text(current.zhHint,current.enHint)}</p>
      </div>
    </header>
    <div role="radiogroup" aria-label={text("自主程度","Autonomy")} aria-describedby={groupId}
      className="mx-[17px] grid grid-cols-3 border-b border-fg-grey-200 pt-[17px]">
      {LEVELS.map((level,i)=><button key={level.value} type="button" role="radio" aria-checked={i===index} tabIndex={i===index?0:-1}
        className={cn("relative -mb-px min-h-[45px] bg-transparent px-1 text-sm leading-5 text-fg-grey-700 hover:text-fg-black aria-checked:font-medium aria-checked:text-fg-black focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-[180ms] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-current after:opacity-0 aria-checked:after:opacity-100 motion-safe:after:transition-opacity motion-safe:after:duration-[180ms]",labelTracking(text(level.zh,level.en)))}
        onClick={()=>onChange(level.value)}
        onKeyDown={event=>{
          const delta=["ArrowUp","ArrowLeft"].includes(event.key)?-1:["ArrowDown","ArrowRight"].includes(event.key)?1:0;
          if(!delta && event.key!=="Home" && event.key!=="End")return;
          event.preventDefault();
          const next=event.key==="Home"?0:event.key==="End"?LEVELS.length-1:(i+delta+LEVELS.length)%LEVELS.length;
          event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
          onChange(LEVELS[next].value);
        }}>{text(level.zh,level.en)}</button>)}
    </div>
    <span id={groupId} className="sr-only" aria-live="polite">{text(current.zh,current.en)} · {text(current.zhHint,current.enHint)} · {alone.length} {text("项自动执行","automatic")} · {asks.length} {text("项需确认","need approval")}</span>
    {!!actions.length && <div className="space-y-[16px] px-[11px] pt-4 pb-3">
      {[alone,asks].map((list,i)=>{
        const heading=i ? text("先问你","Asks you first") : text("自己做","Runs on its own");
        return <section key={i} aria-label={heading}>
          <h4 className="mb-[5px] flex items-center gap-1.5 px-1.5 text-[13px] leading-[18px] font-medium text-fg-grey-700"><span className={labelTracking(heading)}>{heading}</span>
            <AutonomyCount count={list.length} reduced={reduced}/>
          </h4>
          <ul>{list.map(action=>{
            const fixed=action.risk==="high";
            const held=fixed || locked.includes(action.id);
            const label=fixed?text("始终确认","Always ask"):text("始终询问","Always ask");
            return <motion.li key={action.id} layoutId={reduced?undefined:groupId+action.id} transition={{duration:reduced?0:.42,ease:[.32,.72,.24,1]}} style={reduced ? {transform:"none",opacity:1} : undefined}
              className="group flex min-h-8 items-center gap-3 rounded-md pl-1.5 hover:bg-fg-grey-50 motion-safe:transition-colors motion-safe:duration-[160ms] pointer-coarse:min-h-10">
              <span className="grid size-4 shrink-0 place-items-center text-fg-grey-700">{action.icon ?? <AgentMark/>}</span>
              <div className="min-w-0 flex-1"><div className="flex items-center gap-2">
                <span dir="auto" className={cn("min-w-0 flex-1 leading-5 wrap-anywhere",labelTracking(action.label))} title={action.label}>{action.label}</span>
                {action.risk!=="low" && <span className={cn("inline-flex shrink-0 items-center gap-1 text-xs leading-[18px]",labelTracking(fixed ? text("高风险","High risk") : text("有风险","Risky")),fixed?"text-fg-red":"text-fg-yellow-700")}>
                  <DangerTriangleLinear aria-hidden size={13}/>{fixed?text("高风险","High risk"):text("有风险","Risky")}</span>}
              </div>
              {action.detail && <span className="mt-0.5 block text-xs leading-[18px] wrap-anywhere text-fg-grey-700">{action.detail}</span>}</div>
              <button type="button" data-lock={action.id} aria-label={label+" · "+action.label} aria-pressed={held} aria-disabled={fixed}
                title={fixed ? text("高风险操作始终需要确认","High-risk actions always require approval") : held ? text("解除锁定","Unlock") : label} onClick={()=>{if(!fixed)toggle(action.id);}}
                className={cn("grid size-7 shrink-0 place-items-center rounded-md text-fg-grey-700 motion-safe:transition-[opacity,background-color,color] motion-safe:duration-[160ms] focus-visible:opacity-100 pointer-coarse:size-9",fixed?"cursor-not-allowed":"hover:bg-fg-grey-100",!held && "pointer-fine:opacity-0 group-hover:opacity-100")}>
                <LockKeyholeLinear size={15}/>
              </button>
            </motion.li>;
          })}</ul>
          {!list.length && <p className="flex min-h-8 items-center justify-center rounded-md bg-fg-black/[0.035] px-1.5 text-xs leading-[18px] text-fg-grey-700">{i ? text("所有操作都会自动执行","All actions run automatically") : text("所有操作都需你确认","Every action waits for you")}</p>}
        </section>;
      })}
    </div>}
  </section>;
}

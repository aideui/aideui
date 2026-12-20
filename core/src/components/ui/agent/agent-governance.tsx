"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { useId, useState, type ReactNode } from "react";
import { CheckCircleLinear, LockKeyholeLinear, RestartCircleLinear, ShieldCheckBold } from "../../../icons";
import { AgentCard, Collapse, FieldChanges, SoftBadge, accentButton, rowAction } from "../../../internal/agent-kit";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { ButtonGroup } from "../button-group";
import { pick, type AgentLocale } from "./agent-utils";

/* ───────────────────────── ChangeLedger ───────────────────────── */

export type LedgerField = { label: string; before?: string; after: string };

export type LedgerEntry = {
  id: string;
  /** What changed, e.g. "张三的角色". */
  title: string;
  /** Where, e.g. "账号管理" or a record number. */
  target?: string;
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
export function ChangeLedger({ entries, title, onUndo, onRedo, locale = "zh", motion = "auto", size = "md", className }: ChangeLedgerProps) {
  const [hover, setHover] = useState<string>();
  const [confirming, setConfirming] = useState<string>();
  const preview = confirming ?? hover;
  const affected = new Set(preview ? dependentsOf(preview, entries) : []);
  const applied = entries.filter(entry => entry.status !== "undone").length;

  return (
    <AgentCard size={size} className={className} title={title ?? pick(locale, "变更记录", "Changes")} action={<SoftBadge tone={applied ? "blue" : "grey"}>{pick(locale, `${applied} 项生效中`, `${applied} applied`)}</SoftBadge>}>
      <ol className="flex flex-col gap-2">
        {entries.map(entry => {
          const undone = entry.status === "undone";
          const related = dependentsOf(entry.id, entries);
          const retained = entries.filter(item => item.status === "irreversible" && related.includes(item.id));
          const dependents = related.filter(id => !retained.some(item => item.id === id));
          const highlighted = !undone && (preview === entry.id || affected.has(entry.id));
          const canUndo = !undone && entry.status !== "irreversible" && Boolean(onUndo);
          return (
            <li key={entry.id} data-status={entry.status ?? "applied"} className={cn("flex flex-col gap-2 rounded-xl px-3 py-2.5 outline outline-1 outline-offset-[-1px] transition-colors duration-200", highlighted ? "bg-fg-yellow-50 outline-fg-yellow-200" : "bg-background outline-fg-grey-200", undone && "bg-fg-grey-50")}>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                {undone ? <RestartCircleLinear size={16} color="var(--fg-grey-500)" className="shrink-0" /> : <CheckCircleLinear size={16} color="var(--fg-green-500)" className="shrink-0" />}
                <span className="flex min-w-0 flex-[1_1_7rem] flex-col [overflow-wrap:anywhere]">
                  <span className={cn("text-sm font-medium", undone ? "text-fg-grey-500 line-through" : "text-fg-black")}>{entry.title}</span>
                  {(entry.target || entry.actor || entry.time) && <span className="text-xs text-fg-grey-700">{[entry.target, entry.actor, entry.time].filter(Boolean).join(" · ")}</span>}
                </span>
                {undone ? <><SoftBadge>{pick(locale, "已撤销", "Undone")}</SoftBadge>
                  {onRedo && <button type="button" className={rowAction} disabled={entry.dependsOn?.some(id => entries.some(e => e.id === id && e.status === "undone"))}
                    onClick={() => onRedo(entry.id)}>{pick(locale, "重做", "Redo")}</button>}</>
                  : entry.status === "irreversible" ? <SoftBadge><LockKeyholeLinear size={12} />{pick(locale, "不可撤销", "Can't undo")}</SoftBadge>
                    : onUndo && (
                      <span onPointerEnter={() => setHover(entry.id)} onPointerLeave={() => setHover(undefined)} onFocus={() => setHover(entry.id)} onBlur={() => setHover(undefined)}>
                        <button type="button" className={rowAction} onClick={() => {
                          setConfirming(related.length ? entry.id : undefined);
                          if (!related.length) {
                            setHover(undefined);
                            onUndo(entry.id, []);
                          }
                        }}><RestartCircleLinear size={14} />{pick(locale, "撤销", "Undo")}</button>
                      </span>
                    )}
              </div>
              {entry.fields && entry.fields.length > 0 && !undone && <FieldChanges fields={entry.fields} empty={pick(locale, "空", "empty")} />}
              <Collapse open={confirming === entry.id && canUndo} motion={motion}>
                <div role="alertdialog" aria-label={pick(locale, "确认撤销", "Confirm undo")} className="flex flex-col gap-2 rounded-xl bg-fg-yellow-50 px-3 py-2.5 text-sm outline outline-1 outline-offset-[-1px] outline-fg-yellow-200">
                  {!!dependents.length && <>
                    <span className="font-medium text-fg-black">{pick(locale, `以下 ${dependents.length} 项基于这次修改，会一并撤销：`, `${dependents.length} later changes build on this and will be undone too:`)}</span>
                    <ul className="flex flex-col gap-0.5 text-xs text-fg-grey-700">{dependents.map(id => <li key={id}>· {entries.find(item => item.id === id)?.title}</li>)}</ul>
                  </>}
                  {!!retained.length && <p className="text-fg-black [overflow-wrap:anywhere]">
                    {pick(locale, "以下记录不可撤销，将保留", "These changes cannot be undone and will remain")} · {retained.map(item => item.title).join(" · ")}
                  </p>}
                  <span className="flex flex-wrap justify-end gap-2">
                    <Button size="sm" variant="tertiary" color="grey" onClick={() => setConfirming(undefined)}>{pick(locale, "算了", "Keep")}</Button>
                    <button type="button" className={accentButton} onClick={() => { if (canUndo) onUndo?.(entry.id, dependents); setHover(undefined); setConfirming(undefined); }}>{dependents.length ? pick(locale, `一起撤销 ${dependents.length + 1} 项`, `Undo ${dependents.length + 1}`) : pick(locale, "仅撤销此项", "Undo this change only")}</button>
                  </span>
                </div>
              </Collapse>
            </li>
          );
        })}
      </ol>
    </AgentCard>
  );
}

/* ───────────────────────── AgentCheckpoints ───────────────────────── */

export type Checkpoint = {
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
  currentId?: string;
  /** Go back to this point; the next attempt branches from it. */
  onRewind?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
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
export function AgentCheckpoints({ checkpoints, currentId, onRewind, title, locale = "zh", size = "md", className }: AgentCheckpointsProps) {
  const current = currentId ?? [...checkpoints].reverse().find(point => !point.abandoned)?.id;
  const { rows, active, branched, rail } = checkpointLayout(checkpoints, current);
  return (
    <AgentCard size={size} className={className} title={title ?? pick(locale, "检查点", "Checkpoints")} subtitle={pick(locale, "回到任意一步重来，放弃的尝试会保留", "Rewind to any point; abandoned attempts stay")}>
      <ol aria-label={pick(locale, "检查点", "Checkpoints")} className="grid grid-cols-1">
        {rows.map(({ point, parent, from, lane }, index) => {
          const isCurrent = point.id === current;
          const faded = !isCurrent && (branched && active.size ? !active.has(index) : point.abandoned);
          return (
            <li key={point.id} role="listitem" className="contents" aria-current={isCurrent ? "step" : undefined}>
              {parent >= 0 && (
                <span aria-hidden="true" style={{
                  gridRow: `${parent + 1} / ${index + 1}`,
                  marginLeft: 8 + Math.min(from, lane) * 14,
                  width: Math.abs(from - lane) * 14,
                }} className={cn("pointer-events-none col-start-1 relative top-3 origin-top motion-safe:animate-[forge-checkpoint-line_240ms_ease-out]",
                  lane !== from && "border-t", lane < from ? "border-l rounded-tl-lg" : "border-r rounded-tr-lg",
                  faded ? "border-dashed border-fg-grey-300" : "border-accent")} />
              )}
              <div style={{ gridRow: index + 1 }} className={cn("relative col-start-1 flex min-w-0 gap-3", index < rows.length - 1 && "pb-4")}>
                <span aria-hidden="true" style={{ width: rail }} className="shrink-0">
                  <span style={{ marginLeft: lane * 14 }} className={cn("mt-1 block size-4 rounded-full outline outline-2 outline-offset-[-2px] motion-safe:animate-[forge-fade-up_200ms_ease-out]", isCurrent ? "bg-accent outline-accent shadow-[0_0_0_4px_var(--accent-soft)]" : faded ? "bg-background outline-fg-grey-300" : "bg-background outline-accent")} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1">
                    <span className={cn("text-sm wrap-anywhere", isCurrent && "font-semibold", faded ? "text-fg-grey-500 line-through" : "text-fg-black")}>{point.label}</span>
                    {isCurrent && <SoftBadge tone="blue">{pick(locale, "当前", "Current")}</SoftBadge>}
                    {faded && <SoftBadge>{pick(locale, "已放弃", "Abandoned")}</SoftBadge>}
                    {point.time && <span className="text-xs tabular-nums text-fg-grey-500">{point.time}</span>}
                    {!isCurrent && onRewind && (
                      <button type="button" className={cn(rowAction, "ml-auto")} aria-label={pick(locale, `回到这里 · ${point.label}`, `Rewind · ${point.label}`)} onClick={() => onRewind(point.id)}
                        onKeyDown={event => {
                          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                          event.preventDefault();
                          if (!event.repeat) onRewind(point.id);
                        }}
                      ><RestartCircleLinear size={14} />{pick(locale, "回到这里", "Rewind")}</button>
                    )}
                  </div>
                  {point.parentId && parent >= 0 && <span className="sr-only">{pick(locale, "上一步", "Parent")} {checkpoints[parent].label}</span>}
                  {point.detail && <span className="text-xs leading-5 text-fg-grey-500 wrap-anywhere">{point.detail}</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </AgentCard>
  );
}

/* ───────────────────────── AutonomySelector ───────────────────────── */

export type AutonomyLevel = "ask" | "balanced" | "auto";
export type AutonomyAction = { id: string; label: string; icon?: ReactNode; risk: "low" | "medium" | "high" };

export type AutonomySelectorProps = {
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
  { value: "ask", zh: "谨慎", en: "Careful", zhHint: "每个改动都先问你", enHint: "Asks before every change" },
  { value: "balanced", zh: "平衡", en: "Balanced", zhHint: "查询和低风险的自己做，其余先问你", enHint: "Does low-risk work, asks for the rest" },
  { value: "auto", zh: "放手", en: "Hands-off", zhHint: "只有高风险操作才问你", enHint: "Only asks for high-risk actions" },
];

const runsAlone = (level: AutonomyLevel, risk: AutonomyAction["risk"]) => level === "auto" ? risk !== "high" : level === "balanced" ? risk === "low" : false;

/** How much the agent may do on its own, said in plain words, with its real actions sorted by the choice. */
export function AutonomySelector({ value, onChange, actions = [], title, locale = "zh", size = "md", className }: AutonomySelectorProps) {
  const groupId = useId();
  const reduced = useReducedMotion();
  const index = Math.max(0, LEVELS.findIndex(level => level.value === value));
  const current = LEVELS[index];
  const [locked, setLocked] = useState<string[]>([]);
  const automatic = (action: AutonomyAction) => !locked.includes(action.id) && runsAlone(value, action.risk);
  const alone = actions.filter(automatic);
  const asks = actions.filter(action => !automatic(action));
  return (
    <AgentCard size={size} className={className} title={title ?? pick(locale, "自主程度", "Autonomy")} subtitle={pick(locale, current.zhHint, current.enHint)}>
      <div className="flex flex-col gap-4">
        <ButtonGroup
          shape="pill"
          color="blue"
          ariaLabel={pick(locale, "自主程度", "Autonomy")}
          items={LEVELS.map(level => ({ label: pick(locale, level.zh, level.en) }))}
          activeIndex={index}
          onChange={next => onChange(LEVELS[next].value)}
          className="w-full [&>button]:flex-1"
        />
        {actions.length > 0 && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-2">
            {[
              { list: alone, zh: "自己做", en: "Runs on its own", icon: <CheckCircleLinear size={14} color="var(--fg-green-500)" /> },
              { list: asks, zh: "先问你", en: "Asks first", icon: <ShieldCheckBold size={14} color="var(--fg-yellow-700)" /> },
            ].map(column => (
              <div key={column.zh} className="flex flex-col gap-1.5 rounded-xl bg-fg-grey-50 px-3 py-2.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-fg-black">{column.icon}{pick(locale, column.zh, column.en)}<span className="ml-auto tabular-nums text-fg-grey-500">{column.list.length}</span></span>
                {column.list.map(action => (
                  <motion.span key={action.id} layoutId={reduced ? undefined : groupId + action.id}
                    transition={{ duration: 0.22 }} className="flex flex-wrap items-center gap-1.5 rounded-lg bg-background p-2 text-sm text-fg-black">
                    {action.icon}
                    <span className="min-w-0 flex-[1_1_6rem] [overflow-wrap:anywhere]">{action.label}</span>
                    {action.risk === "medium" && <SoftBadge tone="yellow">{pick(locale, "有风险", "Risky")}</SoftBadge>}
                    {action.risk !== "high" && <button type="button" className={cn(rowAction, "aria-pressed:text-fg-blue")} aria-label={pick(locale, "始终询问", "Always ask") + " · " + action.label}
                      aria-pressed={locked.includes(action.id)} onClick={() => setLocked(ids => ids.includes(action.id) ? ids.filter(id => id !== action.id) : [...ids, action.id])}>
                      <LockKeyholeLinear size={14} />{locked.includes(action.id) && pick(locale, "已固定", "Pinned")}
                    </button>}
                    {action.risk === "high"  && <SoftBadge tone="red"><LockKeyholeLinear size={12} />{pick(locale, "始终确认", "Always ask")}</SoftBadge>}
                  </motion.span>
                ))}
                {!column.list.length && <span className="text-sm text-fg-grey-500">—</span>}
              </div>
            ))}
          </div>
        )}
      </div>
    </AgentCard>
  );
}

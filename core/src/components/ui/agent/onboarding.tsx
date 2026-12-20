"use client";

import { useId, useState } from "react";
import { AltArrowDownLinear, CheckCircleLinear, CloseCircleLinear, MinusLinear } from "../../../icons";
import { AgentCard, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type SetupGroup = {
  id: string;
  title: string;
  tasks: { id: string; label: string; done: boolean }[];
};

export type SetupGuideProps = {
  groups: SetupGroup[];
  onToggle: (groupId: string, taskId: string, done: boolean) => void;
  title?: string;
  onEdit?: () => void;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};

/** A grouped checklist that keeps disclosure state when minimized. */
export function SetupGuide({ groups, onToggle, title, onEdit, onClose, locale = "zh", className }: SetupGuideProps) {
  const [minimized, setMinimized] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const id = useId();
  const tasks = groups.flatMap(group => group.tasks);
  const done = tasks.filter(task => task.done).length;
  const heading = title ?? pick(locale, "新手引导", "Setup guide");
  const count = <span className="text-xs tabular-nums text-fg-grey-700" role="status">{done}/{tasks.length}</span>;
  if (minimized) return (
    <button type="button" aria-expanded="false" onClick={() => setMinimized(false)}
      className="ml-auto flex items-center gap-2 rounded-full border border-fg-grey-200 bg-background px-4 py-2 text-sm font-medium text-fg-black shadow-sm">
      <CheckCircleLinear size={16} className="text-accent" />{heading}{count}
    </button>
  );
  return (
    <AgentCard size="sm" className={className} title={heading} action={<>
      {onEdit && <button type="button" className={rowAction} onClick={onEdit}>{pick(locale, "编辑", "Edit")}</button>}
      <button type="button" aria-label={pick(locale, "最小化", "Minimize")} className={iconAction} onClick={() => setMinimized(true)}><MinusLinear size={16} /></button>
      {onClose && <button type="button" aria-label={pick(locale, "关闭引导", "Close guide")} className={iconAction} onClick={onClose}><CloseCircleLinear size={16} /></button>}
    </>}>
      <div className="mb-3 flex items-center gap-3">
        <div role="progressbar" aria-label={heading} aria-valuemin={0} aria-valuemax={tasks.length} aria-valuenow={done} className="h-1.5 flex-1 overflow-hidden rounded-full bg-fg-grey-100">
          <div className="h-full rounded-full bg-accent motion-safe:transition-[width]" style={{ width: (done / Math.max(1, tasks.length)) * 100 + "%" }} />
        </div>
        {count}
      </div>
      {groups.map((group, index) => {
        const open = expanded[group.id] ?? index === 0;
        const complete = group.tasks.length > 0 && group.tasks.every(task => task.done);
        return (
          <div key={group.id} className={cn("rounded-xl px-2", open && "bg-fg-grey-50 pb-2")}>
            <button type="button" aria-expanded={open} aria-controls={id + index} onClick={() => setExpanded({ ...expanded, [group.id]: !open })}
              className="flex w-full items-center justify-between gap-2 py-2.5 text-left text-sm font-medium text-fg-black">
              <span className={cn(complete && "text-fg-grey-500 line-through")}>{group.title}</span>
              <AltArrowDownLinear size={14} className={cn("shrink-0 text-fg-grey-500 motion-safe:transition-transform", open && "rotate-180")} />
            </button>
            <ul id={id + index} hidden={!open}>
              {group.tasks.map(task => (
                <li key={task.id}>
                  <label className="flex min-h-9 cursor-pointer items-center gap-2 text-sm text-fg-grey-900">
                    <input type="checkbox" checked={task.done} onChange={event => onToggle(group.id, task.id, event.target.checked)}
                      className="size-4 shrink-0 cursor-pointer accent-accent" />
                    <span className={cn(task.done && "text-fg-grey-500 line-through")}>{task.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </AgentCard>
  );
}

export type PanelTip = {
  id: string;
  title: string;
  description: string;
  action: string;
  done?: boolean;
  primary?: boolean;
};

export type TipsPanelProps = {
  tips: PanelTip[];
  /** Mark the tip complete in the parent after its action succeeds. */
  onAction: (id: string) => void;
  onClose?: () => void;
  locale?: AgentLocale;
  className?: string;
};

/** A scrollable grid of actionable tips with a shared completion counter. */
export function TipsPanel({ tips, onAction, onClose, locale = "zh", className }: TipsPanelProps) {
  const done = tips.filter(tip => tip.done).length;
  return (
    <AgentCard size="sm" title={pick(locale, "使用技巧", "Tips")} className={cn("@container", className)}
      action={<span role="status" className="text-xs tabular-nums text-fg-grey-700">{done}/{tips.length} {pick(locale, "已完成", "done")}</span>}
      footer={onClose && <div className="flex justify-end"><button type="button" className={rowAction} onClick={onClose}>{pick(locale, "关闭", "Close")}</button></div>}>
      <ul className="grid max-h-80 gap-2 overflow-y-auto pr-1 @min-[400px]:grid-cols-2 @min-[580px]:grid-cols-3">
        {tips.map((tip, i) => (
          <li key={tip.id} className="forge-fade-up flex min-h-36 flex-col items-start gap-1 rounded-xl border border-fg-grey-200 p-3"
            style={{ animationDelay: Math.min(i, 9) * 45 + "ms" }}>
            <h4 className="text-sm font-medium text-fg-black">{tip.title}</h4>
            <p className="mb-2 flex-1 text-xs leading-5 text-fg-grey-700">{tip.description}</p>
            {tip.done ? <span className="forge-fade-up inline-flex min-h-7 items-center gap-1 text-xs font-medium text-fg-green-700">
              <CheckCircleLinear size={15} />{pick(locale, "已完成", "Done")}
            </span> : <button type="button" aria-label={tip.action + " · " + tip.title} className={tip.primary ? "h-7 rounded-full bg-fg-black px-2.5 text-xs font-medium text-white hover:opacity-90" : rowAction} onClick={() => onAction(tip.id)}>{tip.action}</button>}
          </li>
        ))}
      </ul>
    </AgentCard>
  );
}

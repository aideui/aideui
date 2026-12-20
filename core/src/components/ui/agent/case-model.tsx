"use client";

import { cn } from "../../../lib/utils";
import { rowAction, SoftBadge, Spinner } from "../../../internal/agent-kit";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type CaseTask = {
  id: string;
  title: string;
  owner: string;
  /** Task or milestone IDs. A missing prerequisite keeps the task blocked. */
  requires?: string[];
  optional?: boolean;
  manual?: boolean;
};
export type CaseStage = {
  title: string;
  tasks: CaseTask[];
  milestone: { id: string; title: string };
};
export type CaseModelProps = {
  stages: CaseStage[];
  completed: string[];
  planned: string[];
  onAction?: (id: string, action: "plan" | "complete") => void;
  locale?: AgentLocale;
  className?: string;
};

export function CaseModel({ stages, completed, planned, onAction, locale = "zh", className }: CaseModelProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const done = new Set(completed);
  const included = (task: CaseTask) => !task.optional || planned.includes(task.id) || done.has(task.id);
  const stagesByNode = new Map<string, number>();
  stages.forEach(({ tasks, milestone }, i) => {
    for (const node of [...tasks, milestone]) stagesByNode.set(node.id, i);
    if (tasks.filter(included).every(task => done.has(task.id))) done.add(milestone.id);
  });
  const edges = stages.flatMap(({ tasks }, i) => tasks.flatMap(task =>
    (task.requires ?? []).filter(id => stagesByNode.has(id) && stagesByNode.get(id) !== i)
      .map(from => ({ from, to: task.id, color: done.has(from) ? "text-fg-blue-500" : "text-fg-grey-500" }))));
  return <section aria-label={t("案例计划", "Case plan")} className={cn("forge-surface-card w-full min-w-0 text-xs text-fg-black", className)}>
    <div className="overflow-x-auto pb-2">
      <div className="relative flex gap-5" style={{ minWidth: Math.max(0, stages.length * 12.25 - 1.25) + "rem" }}>
        <AgentLinks horizontal edges={edges} />
        {stages.map(({ tasks, milestone, title }) => {
          const reached = done.has(milestone.id);
          return <section key={milestone.id} className="min-w-0 flex-1 rounded-xl bg-fg-grey-50 p-2 [overflow-wrap:anywhere]">
            <h3 className="mb-3 px-1 text-sm font-medium">{title}</h3>
            <ol>
              {tasks.map(task => {
                const prerequisites = task.requires ?? [];
                const met = prerequisites.filter(id => done.has(id)).length;
                const finished = done.has(task.id);
                const optional = !included(task);
                const ready = !finished && !optional && met === prerequisites.length;
                return <li key={task.id} className="relative pb-5 after:absolute after:bottom-0 after:left-1/2 after:h-5 after:border-l after:border-fg-grey-300">
                  <div data-link-node={task.id} className={cn("space-y-2 rounded-xl border bg-background p-3", ready ? "border-fg-blue-400" : "border-fg-grey-200", optional && "border-dashed")}>
                    <h4 className="text-sm font-medium">{task.title}</h4>
                    <p className="text-fg-grey-700">{task.owner}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {finished ? <SoftBadge tone="green">{t("已完成", "Done")}</SoftBadge>
                        : optional ? <SoftBadge>{t("可选", "Optional")}</SoftBadge>
                        : !ready ? <span className="text-fg-grey-700">{t("等待条件", "Waiting")} {met}/{prerequisites.length}</span>
                        : task.manual ? <SoftBadge tone="yellow">{t("待确认", "Review")}</SoftBadge>
                        : <SoftBadge tone="blue"><Spinner size={12} />{t("进行中", "Working")}</SoftBadge>}
                      {onAction && optional && !reached && <button type="button" className={rowAction} onClick={() => onAction(task.id, "plan")}>{t("加入计划", "Plan")}</button>}
                      {onAction && ready && <button type="button" className={rowAction} onClick={() => onAction(task.id, "complete")}>{task.manual ? t("确认", "Confirm") : t("完成", "Complete")}</button>}
                    </div>
                  </div>
                </li>;
              })}
            </ol>
            <div data-link-node={milestone.id} role="status" className="rounded-full bg-background px-3 py-2 text-center">
              <span aria-hidden="true" className={reached ? "text-fg-green-700" : "text-fg-grey-500"}>{reached ? "◆ " : "◇ "}</span>
              {milestone.title} · {reached ? t("已达成", "Reached") : t("待达成", "Pending")}
            </div>
          </section>;
        })}
      </div>
    </div>
  </section>;
}

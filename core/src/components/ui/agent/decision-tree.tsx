"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge, fieldInput } from "../../../internal/agent-kit";
import { Button } from "../button";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";
import type { ApprovalRisk } from "./approval";

export type DecisionBranch = {
  id: string;
  label: string;
  consequence: string;
  risk?: ApprovalRisk;
  recommended?: boolean;
  /** ID of the next question. Omit to finish this path. */
  next?: string;
};

export type DecisionNode = {
  id: string;
  question: string;
  detail?: string;
  branches: DecisionBranch[];
};

export type DecisionTreeProps = {
  title?: ReactNode;
  /** The first node is the root. Node IDs must be unique. */
  nodes: DecisionNode[];
  /** Receives the selected branch IDs in order, or an empty path with a custom plan. */
  onConfirm: (path: string[], custom?: string) => void;
  busy?: boolean;
  locale?: AgentLocale;
  className?: string;
};

export function DecisionTree({ title, nodes, onConfirm, busy, locale = "zh", className }: DecisionTreeProps) {
  const [choices, setChoices] = useState<string[]>([]);
  const [custom, setCustom] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const path: string[] = [];
  const levels: DecisionNode[] = [];
  let node: DecisionNode | undefined = nodes[0];
  let invalid = !node;
  while (node) {
    levels.push(node);
    const choice: DecisionBranch | undefined = node.branches.find(b => b.id === choices[path.length]) ?? node.branches.find(b => b.recommended);
    if (!choice) { invalid = true; break; }
    path.push(choice.id);
    if (!choice.next) break;
    node = nodes.find(item => item.id === choice.next);
    if (!node || levels.includes(node)) { invalid = true; break; }
  }
  const choose = (depth: number, id: string) => {
    setCustom(undefined);
    setChoices([...path.slice(0, depth), id]);
  };
  return (
    <AgentCard title={title ?? text("决策路径", "Decisions")} className={cn("w-full", className)}>
      <div className="flex flex-col gap-4 text-sm [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-start gap-4">
          {levels.map((level, depth) => (
            <div key={level.id} role="group" aria-label={level.question} tabIndex={0}
              className="min-w-0 flex-1 basis-48 rounded-lg focus-visible:outline-accent"
              onKeyDown={event => {
                if (busy || event.nativeEvent.isComposing || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !/^[1-9]$/.test(event.key)) return;
                const option = level.branches[Number(event.key) - 1];
                if (option) { event.preventDefault(); choose(depth, option.id); }
              }}>
              <p className="font-medium text-fg-black">{level.question}</p>
              {level.detail && <p className="mt-1 text-xs text-fg-grey-700">{level.detail}</p>}
              <div className="relative mt-2 flex flex-col gap-2 pl-3 before:absolute before:inset-y-0 before:left-0 before:border-l before:border-fg-grey-200">
                {level.branches.map((branch, i) => {
                  const active = custom === undefined && path[depth] === branch.id;
                  return <button key={branch.id} type="button" disabled={busy} aria-pressed={active}
                    aria-keyshortcuts={i < 9 ? String(i + 1) : undefined}
                    onClick={() => choose(depth, branch.id)}
                    className={cn("relative flex flex-col gap-1 rounded-xl border p-3 text-left before:absolute before:top-1/2 before:-left-3 before:w-3 before:border-t focus-visible:outline-accent",
                      active ? "border-accent bg-accent-soft before:border-accent" : "border-fg-grey-200 before:border-fg-grey-200")}>
                    <span className="font-medium text-fg-black">{i + 1} · {branch.label}</span>
                    <span className="text-xs text-fg-grey-700">{branch.consequence}</span>
                    <span className="flex flex-wrap gap-1">
                      {branch.recommended && <SoftBadge tone="blue">{text("推荐", "Recommended")}</SoftBadge>}
                      {branch.risk && <SoftBadge tone={branch.risk === "high" ? "red" : branch.risk === "medium" ? "yellow" : "green"}>
                        {branch.risk === "high" ? text("高风险", "High risk") : branch.risk === "medium" ? text("中风险", "Medium risk") : text("低风险", "Low risk")}
                      </SoftBadge>}
                    </span>
                  </button>;
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <input className={cn(fieldInput, "min-w-0 flex-1 basis-44")} placeholder={text("或写下自己的方案", "Or write your own plan")}
            aria-label={text("自定义方案", "Custom plan")} value={custom ?? ""} disabled={busy}
            onChange={event => setCustom(event.target.value || undefined)} />
          <Button size="sm" disabled={busy || (custom !== undefined ? !custom.trim() : invalid)}
            onClick={() => custom === undefined ? onConfirm(path) : onConfirm([], custom.trim())}>{text("确认方案", "Confirm")}</Button>
        </div>
      </div>
    </AgentCard>
  );
}

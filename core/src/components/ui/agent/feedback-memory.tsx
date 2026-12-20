"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AgentCard, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type MemoryFeedback = { id: string; ruleId: string; author: string; text: string; time?: string };
export type FeedbackRule = { id: string; text: string; category?: string; uses?: number; state: "pending" | "kept" | "forgotten" };
export type FeedbackMemoryProps = {
  /** Oldest first. Multiple corrections can contribute to the same rule. */
  feedback: MemoryFeedback[];
  rules: FeedbackRule[];
  limit?: number;
  onDecide: (ruleId: string, decision: "kept" | "forgotten") => void;
  locale?: AgentLocale;
  className?: string;
};

/** Show the provenance of a proposed rule before the host remembers it. */
export function FeedbackMemory({ feedback, rules, limit = 4, onDecide, locale = "zh", className }: FeedbackMemoryProps) {
  const [expanded, setExpanded] = useState(false);
  const [active, setActive] = useState<string>();
  const [paths, setPaths] = useState<{ id: string; rule: string; d: string }[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const earlier = Math.max(0, feedback.length - Math.max(1, Math.floor(limit)));
  const shown = feedback.slice(expanded ? 0 : earlier);
  const visible = rules.filter(rule => shown.some(item => item.ruleId === rule.id));
  const t = (zh: string, en: string) => pick(locale, zh, en);

  useLayoutEffect(() => {
    const root = grid.current;
    if (!root) return;
    const left = [...root.querySelectorAll<HTMLElement>("[data-feedback]")];
    const right = [...root.querySelectorAll<HTMLElement>("[data-rule]")];
    const draw = () => {
      const base = root.getBoundingClientRect();
      const targets = new Map(right.map(node => [node.dataset.rule, node.getBoundingClientRect()]));
      setPaths(left.flatMap(node => {
        const rule = node.dataset.target!;
        const target = targets.get(rule);
        if (!target) return [];
        const rect = node.getBoundingClientRect();
        const x = rect.right - base.left, y = rect.top - base.top + rect.height / 2;
        const u = target.left - base.left, v = target.top - base.top + target.height / 2;
        const mid = (x + u) / 2;
        return [{ id: node.dataset.feedback!, rule, d: `M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}` }];
      }));
    };
    draw();
    const observer = new ResizeObserver(draw);
    [root, ...left, ...right].forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [expanded, feedback, limit, rules]);

  return <AgentCard title={t("反馈记忆", "Feedback memory")} className={cn("w-full", className)}
    action={earlier > 0 && <button type="button" className={rowAction} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? t("收起", "Show less") : t(`更早的 ${earlier} 条`, `+${earlier} earlier`)}
    </button>}>
    <div className="mb-2 grid grid-cols-2 gap-8 text-xs text-fg-grey-700"><span>{t("你的反馈", "Your feedback")}</span><span>{t("归纳的规则", "Learned rules")}</span></div>
    <div ref={grid} className="relative grid grid-cols-2 gap-8 text-xs leading-5 [overflow-wrap:anywhere]" onMouseLeave={() => setActive(undefined)}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full text-accent">
        {paths.map(path => <path key={path.id} d={path.d} stroke="currentColor" fill="none" strokeWidth={active === path.rule ? 2 : 1.25}
          opacity={!active ? 0.55 : active === path.rule ? 1 : 0.15} />)}
      </svg>
      <div className="flex flex-col justify-center gap-2">{shown.map(item => <div key={item.id} data-feedback={item.id} data-target={item.ruleId}
        onMouseEnter={() => setActive(item.ruleId)} className={cn("rounded-xl p-2", active === item.ruleId ? "bg-accent-soft" : "bg-fg-grey-50")}>
        <p className="flex flex-wrap justify-between gap-1 text-fg-grey-700"><span>{item.author}</span>{item.time}</p>
        <p>{item.text}</p>
        <span className="sr-only">{rules.find(rule => rule.id === item.ruleId)?.text}</span>
      </div>)}</div>
      <div className="flex flex-col justify-center gap-2">{visible.map(rule => {
        const count = feedback.filter(item => item.ruleId === rule.id).length;
        return <div key={rule.id} data-rule={rule.id} onMouseEnter={() => setActive(rule.id)}
          onFocus={() => setActive(rule.id)} onBlur={() => setActive(undefined)}
          className={cn("rounded-xl border p-2", active === rule.id ? "border-accent bg-accent-soft" : "border-fg-grey-200")}>
          <p className="font-medium">{rule.text}</p>
          <p className="text-fg-grey-700">{[rule.category, t(`${count} 条反馈`, `${count} corrections`), rule.uses != null && t(`已用 ${rule.uses} 次`, `Used ${rule.uses}×`)].filter(Boolean).join(" · ")}</p>
          {rule.state === "pending" ? <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={rule.text}>
            <button type="button" className={cn(rowAction, "text-accent")} onClick={() => onDecide(rule.id, "kept")}>{t("记住", "Keep")}</button>
            <button type="button" className={rowAction} onClick={() => onDecide(rule.id, "forgotten")}>{t("忽略", "Forget")}</button>
          </div> : <p role="status" className="text-fg-grey-700">{rule.state === "kept" ? t("已记住", "Kept") : t("已忽略", "Forgotten")}</p>}
        </div>;
      })}</div>
    </div>
  </AgentCard>;
}

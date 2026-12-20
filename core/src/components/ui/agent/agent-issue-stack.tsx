"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentIssue = {
  id: string;
  kind: string;
  title: string;
  description: string;
  priority: string;
  users: number;
  agent: string;
  status: string;
  time: string;
  pullRequest?: { label: string; href: string };
};

export type AgentIssueStackProps = {
  issues: AgentIssue[];
  variant?: "stack" | "cycle";
  onChange?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function AgentIssueStack({ issues, variant = "stack", onChange, locale = "zh", className }: AgentIssueStackProps) {
  const [id, setId] = useState<string>();
  const [hovered, hover] = useState(false);
  const [focused, focus] = useState(false);
  const [paused, pause] = useState(false);
  const [direction, setDirection] = useState(1);
  const reduced = useReducedMotion();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const index = Math.max(0, issues.findIndex(item => item.id === id));
  const issue = issues[index];
  const cycle = variant === "cycle";
  const count = issues.length;
  const control = "rounded-lg border border-fg-grey-200 p-1.5 hover:bg-fg-grey-50 disabled:opacity-40";
  function move(delta: number) {
    if (count < 2) return;
    const next = issues[(index + delta + count) % count];
    setDirection(delta);
    setId(next.id);
    onChange?.(next.id);
  }
  useEffect(() => {
    if (reduced || paused || hovered || focused || count < 2) return;
    const timer = setTimeout(() => {
      const next = issues[(index + 1) % count];
      setDirection(1);
      setId(next.id);
      onChange?.(next.id);
    }, 3200);
    return () => clearTimeout(timer);
  }, [count, index, issues, onChange, reduced, paused, hovered, focused]);
  return <section onMouseEnter={() => hover(true)} onMouseLeave={() => hover(false)}
    onFocus={() => focus(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) focus(false); }}
    aria-label={t("问题卡片", "Issues")} className={cn("forge-surface-card w-full min-w-0 overflow-hidden text-sm text-fg-black", className)}
    onKeyDown={e => {
      if (e.altKey || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      move(e.key === "Home" ? -index : e.key === "End" ? count - 1 - index : e.key === "ArrowLeft" ? -1 : 1);
    }}>
    {count > 1 && !reduced && <button type="button" className={control} onClick={() => pause(!paused)}>{paused ? t("继续轮播", "Resume") : t("暂停轮播", "Pause")}</button>}
    {issue ? <>
      <div className={cn("relative mx-auto max-w-md pt-6 pb-3", cycle ? "w-4/5" : "px-1")}>
        {count > 1 && (cycle ? <>
          {[-1, 1].map(side => {
            const adjacent = issues[(index + count + side) % count];
            return <button key={side} type="button" aria-label={t("切换至", "Go to") + " " + adjacent.title}
              onClick={() => move(side)}
              className={cn("absolute top-10 bottom-7 w-[10%] overflow-hidden rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-1 text-xs text-fg-grey-700 hover:bg-fg-grey-100", side < 0 ? "right-[102%]" : "left-[102%]")}>
              <span className="[writing-mode:vertical-rl]">{adjacent.kind}</span>
            </button>;
          })}
        </> : [2, 1].map(depth => depth < count && <div key={depth} aria-hidden="true" className="absolute h-10 rounded-xl border border-fg-grey-200 bg-fg-grey-50" style={{ top: 24 - 9 * depth, insetInline: 4 + depth * 12 }} />))}
        <motion.article key={issue.id} initial={reduced ? false : cycle ? { x: direction * 32, opacity: 0 } : { y: -10, scale: 0.97 }}
          animate={{ x: 0, y: 0, opacity: 1, scale: 1 }} transition={{ duration: 0.2 }}
          className="relative rounded-xl border border-fg-grey-200 bg-background p-4 shadow-sm [overflow-wrap:anywhere]">
          <header className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-700">
            <span className="rounded-md bg-fg-grey-100 px-2 py-1">{issue.kind}</span>
            {issue.pullRequest && <a className="underline underline-offset-2" href={issue.pullRequest.href}>{issue.pullRequest.label}</a>}
            <span className="ml-auto">{issue.time}</span>
          </header>
          <h3 className="mt-3 font-medium">{issue.title}</h3>
          <p className="mt-1 text-xs leading-5 text-fg-grey-700">{issue.description}</p>
          <footer className="mt-4 flex flex-wrap gap-2 text-xs">
            <strong>{issue.priority}</strong>
            <span>{t("影响 " + issue.users + " 人", issue.users + " users")}</span>
            <span className="ml-auto">{issue.agent} · {issue.status}</span>
          </footer>
        </motion.article>
      </div>
      <div className="flex items-center justify-center gap-3 text-xs">
        <button type="button" className={control} disabled={count < 2} aria-label={t("上一项", "Previous")} onClick={() => move(-1)}><AltArrowLeftLinear size={16} /></button>
        <span aria-live="polite" className="tabular-nums">{index + 1} / {count}<span className="sr-only"> · {issue.title}</span></span>
        <button type="button" className={control} disabled={count < 2} aria-label={t("下一项", "Next")} onClick={() => move(1)}><AltArrowRightLinear size={16} /></button>
      </div>
    </> : <p className="p-4 text-center">{t("暂无问题", "No issues")}</p>}
  </section>;
}

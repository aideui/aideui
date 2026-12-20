"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "../modal";
import { ProgressBar } from "../progress-bar";
import { AgentCard, SoftBadge, Spinner, rowAction, accentButton } from "../../../internal/agent-kit";
import { formatCost, formatDuration, pick, type AgentLocale } from "./agent-utils";

export type MonitorStep = { id: string; title: string; icon?: ReactNode; duration: number };
export type AgentMonitorProps = {
  name: string;
  model: string;
  cost: number;
  completed: MonitorStep[];
  total: number;
  run: { status: "running" | "paused"; step: MonitorStep }
    | { status: "approval"; step: MonitorStep; command: string }
    | { status: "done" | "cancelled" };
  onAction?: (action: "pause" | "resume" | "cancel" | "approve" | "reject") => void;
  locale?: AgentLocale;
  className?: string;
};

export function AgentMonitor({ name, model, cost, completed, total, run, onAction, locale = "zh", className }: AgentMonitorProps) {
  const [small, minimize] = useState(false);
  const [detail, inspect] = useState<MonitorStep>();
  const [expanded, setExpanded] = useState(false);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { running: t("运行中", "Running"), paused: t("已暂停", "Paused"), cancelled: t("已取消", "Cancelled"), done: t("已完成", "Done"), approval: t("等待批准", "Needs approval") };
  const tones = { running: "blue", paused: "grey", cancelled: "grey", done: "green", approval: "yellow" } as const;
  const count = Math.max(total, completed.length);
  const history = expanded ? completed : completed.slice(-1);
  return <AgentCard title={name} subtitle={model} size="sm" className={className}>
    <div className="space-y-3 text-sm text-fg-black [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center gap-2">
        <SoftBadge tone={tones[run.status]}>{labels[run.status]}</SoftBadge>
        <span className="ml-auto tabular-nums">{formatCost(cost)}</span>
        <button type="button" className={rowAction} aria-expanded={!small} onClick={() => minimize(!small)}>{small ? t("展开监控", "Expand") : t("收起监控", "Minimize")}</button>
      </div>
      {!small && <>
      {"step" in run && <button type="button" aria-haspopup="dialog" onClick={() => inspect(run.step)} className="flex w-full text-left items-center gap-2 rounded-xl bg-fg-grey-50 p-3">
        {run.step.icon}
        <span className="min-w-0 flex-1">{run.step.title}</span>
        {run.status === "running" && <Spinner size={14} />}
        <span className="shrink-0 text-xs tabular-nums">{formatDuration(run.step.duration, locale)}</span>
      </button>}
      <div className="flex items-center gap-3">
        <ProgressBar className="min-w-0 flex-1" locale={locale} value={count ? completed.length / count * 100 : 0} />
        <span className="text-xs tabular-nums">{completed.length}/{count}</span>
      </div>
      {run.status === "approval" && <div onKeyDown={event => {
        if (event.key === "Escape" && onAction) { event.preventDefault(); onAction("reject"); }
      }} className="space-y-2 rounded-xl border border-fg-yellow-200 bg-fg-yellow-50 p-3">
        <pre className="whitespace-pre-wrap break-all text-xs"><code>{run.command}</code></pre>
        {onAction && <div className="flex flex-wrap gap-2">
          <button type="button" className={accentButton} onClick={() => onAction("approve")}>{t("批准", "Approve")}</button>
          <button type="button" className={rowAction} onClick={() => onAction("reject")}>{t("拒绝", "Reject")}</button>
        </div>}
      </div>}
      <ol className="space-y-2 text-xs text-fg-grey-700">
        {history.map(step => <li key={step.id}><button type="button" className="flex w-full items-center gap-2 text-left" aria-haspopup="dialog" onClick={() => inspect(step)}>
          {step.icon}<span className="min-w-0 flex-1">{step.title}</span>
          <span className="shrink-0 tabular-nums">{formatDuration(step.duration, locale)}</span>
        </button></li>)}
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        {onAction && (run.status === "running" || run.status === "paused") && <>
          <button type="button" className={rowAction} onClick={() => onAction(run.status === "running" ? "pause" : "resume")}>{run.status === "running" ? t("暂停", "Pause") : t("继续", "Resume")}</button>
          <button type="button" className={rowAction} onClick={() => onAction("cancel")}>{t("取消", "Cancel")}</button>
        </>}
        {completed.length > 1 && <button type="button" aria-expanded={expanded} className={rowAction} onClick={() => setExpanded(!expanded)}>{expanded ? t("收起日志", "Hide log") : t("完整日志", "Full log")}</button>}
      </div>
      </>}
      <Modal open={!!detail} title={detail?.title ?? ""} locale={locale} onOpenChange={value => { if (!value) inspect(undefined); }}>
        {detail && <div className="space-y-2"><p>{name} · {model}</p><p>{completed.some(step => step.id === detail.id) ? labels.done : labels[run.status]} · {formatDuration(detail.duration, locale)}</p>
          {run.status === "approval" && run.step.id === detail.id && <code>{run.command}</code>}</div>}
      </Modal>
    </div>
  </AgentCard>;
}

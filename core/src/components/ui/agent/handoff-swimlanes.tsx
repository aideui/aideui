"use client";

import { useId, useState } from "react";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type HandoffStep = {
  id: string;
  lane: string;
  /** Zero-based column. Dependencies must occupy earlier columns. */
  column: number;
  label: string;
  after?: string[];
  approval?: boolean;
  state: "pending" | "running" | "done" | "rejected";
};
export type HandoffSwimlanesProps = {
  title: string;
  lanes: { id: string; name: string; role: string }[];
  steps: HandoffStep[];
  onDecision?: (id: string, approve: boolean) => void;
  locale?: AgentLocale;
  className?: string;
};

export function HandoffSwimlanes({ title, lanes, steps, onDecision, locale = "zh", className }: HandoffSwimlanesProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const marker = useId().replace(/:/g, "");
  const nodes = steps.flatMap(step => {
    const row = lanes.findIndex(l => l.id === step.lane);
    return row < 0 ? [] : [{ ...step, x: step.column * 110 + 8, y: row * 72 + 36 }];
  });
  const [id, inspect] = useState<string>();
  const selected = nodes.find(n => n.id === id);
  const width = Math.max(1, ...nodes.map(n => n.column + 1)) * 110;
  const height = lanes.length * 72;
  const ready = (n: HandoffStep) => n.after?.every(id => nodes.some(p => p.id === id && p.state === "done")) ?? true;
  const gates = nodes.filter(n => n.approval && n.state === "running" && ready(n));
  const done = nodes.filter(n => n.state === "done").length;
  const labels = { done: t("完成", "Done"), pending: t("等待", "Pending"), running: t("执行中", "Running"), rejected: t("已拒绝", "Rejected") };
  const status = nodes.some(n => n.state === "rejected") ? labels.rejected : gates.length ? t("待审批", "Approval required") :
    done === nodes.length ? labels.done : nodes.some(n => n.state === "running") ? labels.running : labels.pending;
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-xs text-fg-black", className)}>
    <header className="flex flex-wrap gap-2"><strong className="mr-auto">{title}</strong><span role="status">{done} / {nodes.length} · {status}</span></header>
    <div className="overflow-x-auto">
      <div className="flex" style={{ minWidth: width + 92 }}>
        <div className="sticky left-0 z-10 w-[92px] shrink-0 bg-background">
          {lanes.map(lane => <div key={lane.id} className="flex h-[72px] flex-col justify-center gap-1 border-b border-fg-grey-100">
            <strong>{lane.name}</strong><span className="text-fg-grey-800">{lane.role}</span>
          </div>)}
        </div>
        <div className="relative grow" style={{ height }}>
          {lanes.map(lane => <div key={lane.id} className="h-[72px] border-b border-fg-grey-100" />)}
          <svg aria-hidden="true" className="absolute inset-0 size-full" viewBox={"0 0 " + width + " " + height} preserveAspectRatio="none">
            <defs><marker id={marker} markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0 0 L6 3 L0 6 Z" fill="context-stroke" />
            </marker></defs>
            {nodes.flatMap(target => target.after?.map(id => {
              const source = nodes.find(n => n.id === id);
              if (!source) return null;
              const x = source.x + 82;
              const mid = target.x - 14;
              return <path key={id + "-" + target.id} d={["M", x, source.y, "H", mid, "V", target.y, "H", target.x - 2].join(" ")}
                markerEnd={"url(#" + marker + ")"} stroke="currentColor" fill="none" strokeWidth="1.5" strokeLinejoin="round"
                strokeDasharray={target.state === "pending" ? "4 3" : undefined}
                className={target.state === "running" ? "text-fg-blue" : "text-fg-grey-600"} />;
            }) ?? [])}
          </svg>
          {nodes.map(n => <button type="button" onClick={() => inspect(n.id)} key={n.id} style={{ left: n.x / width * 100 + "%", width: 82 / width * 100 + "%", top: n.y - 26 }}
            className={cn("absolute flex h-[52px] flex-col items-center justify-center gap-1 rounded-lg border border-fg-grey-200 bg-background",
              n.state === "pending" && "border-dashed text-fg-grey-800", n.state === "running" && "border-fg-blue bg-fg-grey-50",
              n.state === "rejected" && "border-fg-red text-fg-red")}>
            <strong className="max-w-full truncate px-1" title={n.label}>{n.approval && "◇ "}{n.label}</strong>
            <span>{gates.includes(n) ? t("待审批", "Review") : labels[n.state]}</span>
          </button>)}
        </div>
      </div>
    </div>
    <Modal open={!!selected} title={selected?.label ?? ""} locale={locale} onOpenChange={v => { if (!v) inspect(undefined); }}>
      {selected && <div className="space-y-3 text-sm">
        <p>{lanes.find(l => l.id === selected.lane)?.name} · {labels[selected.state]}</p>
        {selected.after?.map(key => <p key={key}>{t("前置步骤", "Depends on")} · {nodes.find(n => n.id === key)?.label ?? key}</p>)}
        {onDecision && gates.includes(selected) && [false, true].map(ok =>
          <button key={String(ok)} type="button" className={cn("mr-2 rounded-lg border border-fg-grey-200 px-3 py-2", !ok && "text-fg-red")}
            onClick={() => { inspect(undefined); onDecision(selected.id, ok); }}>{ok ? t("批准", "Approve") : t("拒绝", "Reject")}</button>)}
      </div>}
    </Modal>
    {onDecision && gates.map(n => <div key={n.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-fg-grey-50 p-2">
      <strong className="mr-auto">◇ {n.label}</strong>
      <button type="button" className="rounded-lg border border-fg-grey-200 bg-background px-3 py-2 text-fg-red" onClick={() => onDecision(n.id, false)}>{t("拒绝", "Reject")}</button>
      <button type="button" className="rounded-lg border border-fg-grey-200 bg-background px-3 py-2" onClick={() => onDecision(n.id, true)}>{t("批准", "Approve")}</button>
    </div>)}
  </section>;
}

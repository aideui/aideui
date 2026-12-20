"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type LoopVisit = {
  stageId: string;
  task: string;
  tokens: number;
  seconds: number;
};

export type AgentLoopProps = {
  title: string;
  stages: { id: string; name: string; icon?: ReactNode }[];
  /** Ordered visits through the current stage, including repeated visits. */
  visits: LoopVisit[];
  returns: { from: string; to: string; reason: string }[];
  artifacts: { id: string; name: string; stageId: string; preview: ReactNode; detail: string }[];
  complete?: boolean;
  locale?: AgentLocale;
  className?: string;
};

export function AgentLoop({ title, stages, visits, returns, artifacts, complete = false, locale = "zh", className }: AgentLoopProps) {
  const [detail, show] = useState<{ title: string; body: string[] }>();
  const [artifactId, select] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!stages.length) return null;
  const active = visits.at(-1);
  const stage = (id?: string) => stages.find(s => s.id === id);
  const order = (id: string) => stages.findIndex(s => s.id === id);
  const center = (id: string) => (order(id) + .5) * 1000 / stages.length;
  const arcs = returns.filter(r => order(r.to) >= 0 && order(r.from) > order(r.to)).map(r => ({
    ...r, count: visits.filter((v, i) => v.stageId === r.to && visits[i - 1]?.stageId === r.from).length,
  }));
  function showArc(a: typeof arcs[number]) {
    show({ title: stage(a.from)?.name + " → " + stage(a.to)?.name, body: [a.reason + " × " + a.count,
      ...visits.filter((v, i) => v.stageId === a.to && visits[i - 1]?.stageId === a.from).map(v => v.task)] });
  }
  const iteration = visits.reduce((n, visit, i) => n + Number(i > 0 && order(visit.stageId) < order(visits[i - 1].stageId)), 1);
  const seconds = visits.reduce((sum, v) => sum + v.seconds, 0);
  const tokens = visits.reduce((sum, v) => sum + v.tokens, 0);
  const height = arcs.length * 32 + 14;
  const selected = artifacts.find(a => a.id === artifactId);
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-sm text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-3 text-xs text-fg-grey-800">
      <strong className="mr-auto text-sm text-fg-black">{title}</strong>
      <span>{t("轮次", "Iteration")} {iteration}</span>
      <span>{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} · {tokens} tokens</span>
      <span role="status">{complete ? t("已完成", "Complete") : stage(active?.stageId)?.name ?? t("等待开始", "Ready")}</span>
    </header>
    <div className="overflow-x-auto">
      <div style={{ minWidth: stages.length * 7.5 + "rem" }}>
        <div className="grid auto-cols-fr grid-flow-col">
          {stages.map(s => {
            const history = visits.filter(v => v.stageId === s.id);
            const current = !complete && active?.stageId === s.id;
            return <article key={s.id} aria-current={current ? "step" : undefined}
              className={cn("relative mx-1 space-y-2 rounded-xl border border-fg-grey-200 p-2.5 text-xs", current && "border-fg-blue bg-fg-blue/5")}>
              <h4 className="flex items-center gap-1.5 font-medium">{s.icon}<button type="button" className="after:absolute after:inset-0" onClick={() => show({
                title: s.name, body: history.length ? history.map(v => v.task + " · " + v.seconds + "s · " + v.tokens + " tokens") : [t("等待执行", "Pending")],
              })}>{s.name}</button></h4>
              <p className="min-h-8 text-fg-grey-800 wrap-anywhere">{history.at(-1)?.task ?? t("等待执行", "Pending")}</p>
              <p className="tabular-nums">{history.reduce((n, v) => n + v.tokens, 0)} tokens</p>
            </article>;
          })}
        </div>
        {!!arcs.length && <div className="relative" style={{ height }}>
          <svg aria-hidden viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" className="absolute size-full">
            {arcs.map((a, i) => {
              const x = center(a.from), y = i * 32 + 22, end = center(a.to) + (arcs.length - 1 - i) * 12;
              return <path style={{ cursor: "pointer" }} onClick={() => showArc(a)} key={a.from + ":" + a.to} className={a.count ? "text-fg-blue" : "text-fg-grey-300"}
                d={`M${x} 0 V${y-8} q0 8 -8 8 H${end+8} q-8 0 -8 -8 V1 m-5 6 l5 -6 5 6`}
                stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill="none" />;
            })}
          </svg>
          {arcs.map((a, i) => <button type="button" onClick={() => showArc(a)} key={a.from + ":" + a.to}
            aria-label={`${stage(a.from)?.name} → ${stage(a.to)?.name} · ${a.reason} × ${a.count}`}
            className="absolute -translate-x-1/2 rounded bg-background px-1 text-xs text-fg-grey-800"
            style={{ left: (center(a.from) + center(a.to)) / 20 + "%", top: i * 32 + 14 }}>{a.reason} × {a.count}</button>)}
        </div>}
      </div>
    </div>
    <h4 className="border-t border-fg-grey-200 pt-3 font-medium">{t("交付物", "Artifacts")} · {artifacts.length}</h4>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2">
      {artifacts.map(a => <button type="button" key={a.id} aria-expanded={selected === a} onClick={() => select(selected === a ? undefined : a.id)}
        className="min-w-0 rounded-lg border border-fg-grey-200 p-2 text-left text-xs aria-expanded:border-fg-blue">
        <span className="mb-2 flex h-14 items-center justify-center overflow-hidden rounded-md bg-fg-grey-50">{a.preview}</span>
        <span className="block truncate font-medium">{a.name}</span>
        <span className="text-fg-grey-800">{stage(a.stageId)?.name}</span>
      </button>)}
    </div>
    {selected && <p className="rounded-lg bg-fg-grey-50 p-3 text-xs leading-5">{selected.detail}</p>}
    <Modal locale={locale} open={!!detail} onOpenChange={v => { if (!v) show(undefined); }} title={detail?.title ?? ""}>
      {detail?.body.map((line, i) => <p key={i}>{line}</p>)}
    </Modal>
  </section>;
}

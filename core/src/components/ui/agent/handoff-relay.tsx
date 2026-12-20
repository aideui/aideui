"use client";

import { useEffect, useState } from "react";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type HandoffRelayProps = {
  title: string;
  agents: { id: string; name: string; role: string; mark: string }[];
  /** Ordered events, each with the cumulative elapsed time and cost. */
  events: { agentId: string; label: string; seconds: number; cost: number }[];
  intervalMs?: number;
  locale?: AgentLocale;
  className?: string;
};

export function HandoffRelay({ title, agents, events, intervalMs = 1400, locale = "zh", className }: HandoffRelayProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [cursor, seek] = useState(0);
  const [playing, play] = useState(false);
  const [detail, show] = useState(false);
  const end = Math.max(0, events.length - 1);
  const index = Math.min(cursor, end);
  const current = events[index];
  const running = playing && index < end;
  useEffect(() => {
    if (!running) return;
    const handle = setTimeout(() => seek(index + 1), Math.max(100, intervalMs));
    return () => clearTimeout(handle);
  }, [running, index, intervalMs]);
  const history = events.slice(0, index + 1);
  const name = (id: string) => agents.find(a => a.id === id)?.name ?? id;
  const edges = agents.slice(1).map((a, i) => {
    const active = a.id === current?.agentId && events[index - 1]?.agentId === agents[i].id;
    return { from: agents[i].id, to: a.id, active: active || undefined, revision: active ? index : undefined,
      color: history.some(e => e.agentId === a.id) ? "text-fg-blue" : "text-fg-grey-400" };
  });
  const control = "rounded-lg border border-fg-grey-200 px-2 py-1.5 disabled:opacity-50";
  return <section className={cn("forge-surface-card mx-auto w-full min-w-0 max-w-lg space-y-4 text-xs text-fg-black", className)}>
    <header className="flex flex-wrap gap-2"><strong className="mr-auto">{title}</strong>
      <span>{current?.seconds ?? 0}s</span><span>${(current?.cost ?? 0).toFixed(2)}</span>
    </header>
    <div className="overflow-x-auto">
      <div className="relative grid auto-cols-fr grid-flow-col py-2" style={{ minWidth: agents.length * 4 + "rem" }}>
        {agents.map(a => {
          const seen = history.filter(e => e.agentId === a.id).length;
          const total = events.filter(e => e.agentId === a.id).length;
          return <button type="button" disabled={!total} onClick={() => {
            play(false);
            seek(events.findIndex(e => e.agentId === a.id));
            show(true);
          }} key={a.id} aria-current={a.id === current?.agentId ? "step" : undefined}
            className="space-y-1 text-center text-fg-grey-800 aria-[current=step]:font-semibold aria-[current=step]:text-fg-black">
            <div data-link-node={a.id} className="mx-auto grid size-9 grid-cols-3 gap-0.5 rounded-lg border border-fg-grey-200 p-1.5">
              {Array.from({ length: 9 }, (_, i) => <span key={i} className={cn("rounded-[1px]", a.mark[i] !== "1" ? "bg-transparent" :
                i < 9 * seen / (total || 1) ? "bg-fg-blue" : "bg-fg-grey-200")} />)}
            </div>
            <p>{a.name}</p><p>{a.role}</p>
          </button>;
        })}
        <AgentLinks horizontal edges={edges} />
      </div>
    </div>
    <Modal open={detail && !!current} onOpenChange={show} locale={locale} title={current ? name(current.agentId) : ""}>
      {current && <p>{current.label} · {current.seconds}s · ${current.cost.toFixed(2)}</p>}
    </Modal>
    <ol className="space-y-2">
      {events.map((event, i) => {
        const from = events[i - 1]?.agentId;
        return <li key={i} aria-current={index === i ? "step" : undefined}
          className={cn("flex gap-2 rounded-lg p-1.5 aria-[current=step]:bg-fg-grey-50", i > index && "text-fg-grey-800")}>
          <span>{i < index ? "✓" : i === index ? "●" : "○"}</span>
          <span>{from && from !== event.agentId && name(from) + " → "}{name(event.agentId)} · {event.label}</span>
          <span className="ml-auto">{event.seconds}s</span>
        </li>;
      })}
    </ol>
    <footer className="flex flex-wrap items-center justify-end gap-2">
      <span className="mr-auto" role="status">{history.length} / {events.length}</span>
      <button type="button" className={control} onClick={() => { play(false); seek(0); }}>{t("重置", "Reset")}</button>
      <button type="button" className={control} disabled={running || index === end} onClick={() => seek(index + 1)}>{t("下一步", "Next")}</button>
      <button type="button" className={control} disabled={!end} onClick={() => {
        if (index === end) seek(0);
        play(!running);
      }}>{running ? t("暂停", "Pause") : index === end ? t("重播", "Replay") : t("播放", "Play")}</button>
    </footer>
  </section>;
}

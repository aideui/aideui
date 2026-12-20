"use client";

import { useState } from "react";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type HandoffPacket = {
  id: string;
  title: string;
  /** Content offered and actually received by the next agent. */
  sent: string[];
  received: string[];
};

export type AgentHandoffProps = {
  agents: { id: string; name: string; model: string; role: string; task?: string; cost?: string }[];
  waiting?: { id: string; title: string }[];
  onAssign?: (taskId: string, agentId: string) => void;
  transfers: { from: string; to: string; packets: HandoffPacket[] }[];
  locale?: AgentLocale;
  className?: string;
};

export function AgentHandoff({ agents, transfers, waiting = [], onAssign, locale = "zh", className }: AgentHandoffProps) {
  const [task, choose] = useState<string>();
  const [dispatch, mark] = useState<{ target: string; revision: number }>();
  const pending = waiting.find(w => w.id === task);
  function assign(id: string, target: string) {
    if (!waiting.some(w => w.id === id)) return;
    onAssign?.(id, target);
    mark(prev => ({ target, revision: (prev?.revision ?? 0) + 1 }));
    choose(undefined);
  }
  const [selected, select] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const nodes = new Map(agents.map(a => [a.id, a]));
  const routes = transfers.filter(r => nodes.has(r.from) && nodes.has(r.to));
  const edges = routes.flatMap((r, index) => [r.from, r.to].map(id => ({
    from: "agent-" + id, to: "transfer-" + index, color: "text-fg-blue",
    active: dispatch ? dispatch.target === id : selected ? r.packets.some(p => p.id === selected) : undefined,
    reverse: true,
    revision: dispatch?.target === id ? dispatch.revision : undefined,
  })));
  if (!agents.length) return null;
  return <section className={cn("forge-surface-card w-full min-w-0 overflow-x-auto text-sm text-fg-black", className)}>
    {onAssign && !!waiting.length && <div className="sticky left-0 mb-4 flex flex-wrap items-center gap-2 text-xs">
      <strong>{t("拖到助手或先选任务再点助手", "Drag to an agent or select a task then an agent")}</strong>
      {waiting.map(w => <button type="button" key={w.id} draggable aria-pressed={pending === w}
        className="rounded-lg border border-fg-grey-200 p-2 aria-pressed:border-fg-blue"
        onDragStart={e => e.dataTransfer.setData("application/x-aide-task", w.id)}
        onClick={() => choose(w.id)}>{w.title}</button>)}
    </div>}
    <div className="relative space-y-14 p-1" style={{ minWidth: Math.max(agents.length * 13, routes.length * 15) + "rem" }}>
      <div className="grid auto-cols-fr grid-flow-col gap-3">
        {agents.map(a => <article key={a.id}
          onDragOver={e => { if (onAssign && e.dataTransfer.types.includes("application/x-aide-task")) e.preventDefault(); }}
          onDrop={e => { e.preventDefault(); assign(e.dataTransfer.getData("application/x-aide-task"), a.id); }} data-link-node={"agent-" + a.id} className="relative flex flex-col gap-2 rounded-xl border border-fg-grey-200 bg-background p-3">
          <div className="flex flex-wrap items-center gap-2"><strong className="mr-auto">{a.name}</strong><span className="text-xs text-fg-grey-800">{a.cost}</span></div>
          <p className="text-xs text-fg-grey-800">{a.model}</p>
          <p className="grow text-xs leading-5">{a.role}</p>
          {pending && onAssign && <button type="button" className="text-xs text-fg-blue after:absolute after:inset-0"
            onClick={() => assign(pending.id, a.id)}>{t("派给", "Assign to")} {a.name}</button>}
          <p key={a.task} className="rounded-lg bg-fg-grey-50 p-2 text-xs text-fg-grey-800 motion-safe:animate-[forge-bookmark-drop_420ms_ease-out]">{a.task ?? t("等待交接", "Ready for a task")}</p>
        </article>)}
      </div>
      <div className="mx-auto grid auto-cols-fr grid-flow-col items-start gap-3" style={{ width: Math.min(100, 110 * routes.length / agents.length) + "%" }}>
        {routes.map((r, i) => <section key={i} data-link-node={"transfer-" + i} className="space-y-2 rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-2">
          <h4 className="flex justify-between gap-1 px-1 text-xs font-medium">{nodes.get(r.from)?.name} → {nodes.get(r.to)?.name}<span>{r.packets.length}</span></h4>
          {r.packets.map(packet => {
            const lost = packet.sent.filter(value => !packet.received.includes(value));
            const open = selected === packet.id;
            return <button type="button" key={packet.id} aria-expanded={open} onClick={() => { mark(undefined); select(open ? undefined : packet.id); }}
              className="block w-full space-y-1 rounded-lg border border-fg-grey-200 bg-background p-2 text-left text-xs wrap-anywhere aria-expanded:border-fg-blue">
              <span className="block font-medium">{packet.title}</span>
              <span className="block text-fg-grey-800">{packet.received.join(" · ") || t("未收到内容", "Nothing received")}</span>
              <span className={cn("block", lost.length ? "text-fg-red" : "text-fg-grey-800")}>
                {lost.length ? t(`缺少 ${lost.length} 项`, `${lost.length} missing`) : t("交接完整", "Complete")}
              </span>
              {open && <span className="block space-y-1 border-t border-fg-grey-200 pt-2">
                <span className="block">{t("发出", "Sent")} · {packet.sent.join(" · ")}</span>
                {!!lost.length && <span className="block">{t("缺少", "Missing")} · {lost.join(" · ")}</span>}
              </span>}
            </button>;
          })}
        </section>)}
      </div>
      <AgentLinks edges={edges} />
    </div>
  </section>;
}

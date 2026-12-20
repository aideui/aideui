"use client";

import { useState, type ReactNode } from "react";
import { StarsLinear } from "../../../icons";
import { Avatar } from "../avatar";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type OrgAssistant = { id: string; name: string; model: string; status: "working" | "idle" | "waiting"; request?: string };
export type OrgPerson = { id: string; name: string; role: string; avatar?: string; reports?: OrgPerson[]; agents?: OrgAssistant[] };
export type AgentOrgChartProps = {
  title: string;
  root: OrgPerson;
  onResolve?: (agentId: string, reply?: string) => void;
  onEscalate?: (agentId: string, ownerId: string) => void;
  locale?: AgentLocale;
  className?: string;
};

function people(person: OrgPerson): OrgPerson[] {
  return [person, ...(person.reports ?? []).flatMap(people)];
}

export function AgentOrgChart({ title, root, onEscalate, onResolve, locale = "zh", className }: AgentOrgChartProps) {
  const [hover, highlight] = useState<string>();
  const [reply, write] = useState("");
  const [selected, select] = useState<string>();
  const [pulse, setPulse] = useState<{ agent: string; revision: number }>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const staff = people(root);
  const agents = staff.flatMap(p => p.agents ?? []);
  const owner = staff.find(p => p.agents?.some(a => a.id === selected));
  const current = owner?.agents?.find(a => a.id === selected);
  const chain = (p: OrgPerson) => !!hover && people(p).some(person => person.id === hover || person.agents?.some(a => a.id === hover));
  const edges = staff.flatMap(p => [
    ...(p.reports ?? []).map(r => ({ from: "person-" + p.id, to: "person-" + r.id, color: chain(r) ? "text-fg-blue" : "text-fg-grey-400" })),
    ...(p.agents ?? []).map(a => ({
      from: "person-" + p.id, to: "agent-" + a.id, reverse: true,
      color: hover === a.id ? "text-fg-blue" : a.status === "waiting" ? "text-fg-yellow-700" : "text-fg-grey-400",
      active: selected === a.id || undefined,
      revision: pulse?.agent === a.id ? pulse.revision : undefined,
    })),
  ]);
  const state = (a: OrgAssistant) => a.status === "working" ? t("工作中", "Working") : a.status === "waiting" ? t("待处理", "Waiting") : t("空闲", "Idle");

  function branch(person: OrgPerson): ReactNode {
    const reports = person.reports ?? [];
    const owned = person.agents ?? [];
    const waiting = owned.filter(a => a.status === "waiting");
    return <div key={person.id} className="flex flex-col items-center gap-12">
      <button type="button" disabled={!owned.length} onMouseEnter={() => highlight(person.id)} onMouseLeave={() => highlight(undefined)}
        onClick={() => { write(""); select((waiting[0] ?? owned[0])?.id); }} data-link-node={"person-" + person.id} className={cn("flex w-40 items-center gap-2 rounded-xl border border-fg-grey-200 bg-background p-3", (chain(person) || owner === person) && "border-fg-blue")}>
        <Avatar size="sm" src={person.avatar} initials={person.name.slice(0, 1)} />
        <div className="min-w-0">
          <strong className="block truncate">{person.name}</strong>
          <p className="truncate text-xs text-fg-grey-800">{person.role}</p>
          <p className="text-xs text-fg-grey-800">{reports.length} {t("下属", "reports")} · {owned.length} {t("助手", "agents")}</p>
          {!!waiting.length && <span className="block rounded bg-fg-yellow/10 p-1 text-xs text-fg-yellow-700">{t("待处理", "Waiting")} · {waiting.length}</span>}
        </div>
      </button>
      {reports.length + owned.length > 0 && <div className="flex items-start gap-3">
        {reports.map(branch)}
        {owned.map(a => <button key={a.id} type="button" aria-pressed={a === current} data-link-node={"agent-" + a.id}
          onMouseEnter={() => highlight(a.id)} onMouseLeave={() => highlight(undefined)}
          onClick={() => { write(""); select(current === a ? undefined : a.id); }}
          className={cn("w-28 rounded-xl border border-fg-grey-200 bg-background p-2 text-left text-xs aria-pressed:outline-2 aria-pressed:outline-fg-blue",
            a.status === "waiting" && "border-fg-yellow-500 bg-fg-yellow/10")}>
          <span className="flex items-center gap-1 font-medium"><StarsLinear size={14} />{a.name}</span>
          <span className="mt-1 block truncate text-fg-grey-800">{a.model}</span>
          <span className="mt-2 block border-t border-fg-grey-200 pt-1">{state(a)}</span>
        </button>)}
      </div>}
    </div>;
  }

  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-sm text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-3 text-xs text-fg-grey-800">
      <strong className="mr-auto text-sm text-fg-black">{title}</strong>
      <span>{agents.filter(a => a.status === "waiting").length} {t("待处理", "waiting")}</span>
      <span>{staff.length} {t("人", "people")} · {agents.filter(a => a.status === "working").length}/{agents.length} {t("助手工作中", "working")}</span>
    </header>
    <div className="overflow-x-auto">
      <div className="relative mx-auto w-max p-1">
        {branch(root)}
        <AgentLinks edges={edges} />
      </div>
    </div>
    {current && owner && <aside className="flex flex-wrap items-center gap-3 rounded-xl border border-fg-grey-200 p-3">
      <div className="mr-auto"><strong>{current.name} → {owner.name}</strong>
        <p className="text-xs text-fg-grey-800">{current.request ?? state(current)}</p></div>
      {current.status === "waiting" && onEscalate && <button type="button" className="rounded-lg bg-accent px-3 py-2 text-xs text-accent-foreground"
        onClick={() => {
          setPulse(previous => ({ agent: current.id, revision: (previous?.revision ?? 0) + 1 }));
          onEscalate(current.id, owner.id);
        }}>{t("转交负责人", "Escalate")}</button>}
      {current.status === "waiting" && onResolve && <form className="flex w-full flex-wrap gap-3 text-xs" onSubmit={e => {
        e.preventDefault();
        if (reply.trim()) { onResolve(current.id, reply.trim()); write(""); }
      }}>
        <button type="button" className="rounded-lg border border-fg-grey-200 px-3" onClick={() => onResolve(current.id)}>{t("批准", "Approve")}</button>
        <input className="min-w-0 flex-1 rounded-lg border border-fg-grey-200 p-2" aria-label={t("回复内容", "Reply text")} value={reply} onChange={e => write(e.target.value)} />
        <button disabled={!reply.trim()}>{t("回复", "Reply")}</button>
      </form>}
    </aside>}
  </section>;
}

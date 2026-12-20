"use client";

import { useState, type ReactNode } from "react";
import { FolderBoldDuotone, StarsLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentBoardCard = {
  id: string;
  title: string;
  subtitle: string;
  icon?: ReactNode;
};
export type AgentBoardProject = AgentBoardCard & {
  agentIds: string[];
  outputIds: string[];
  update: string;
  /** Change to replay the project's connector animation. */
  revision?: string | number;
  needsReview?: boolean;
};
export type AgentBoardProps = {
  agents: AgentBoardCard[];
  projects: AgentBoardProject[];
  outputs: AgentBoardCard[];
  onOpen?: (kind: "agent" | "project" | "output", id: string) => void;
  onReview?: (projectId: string) => void;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["text-fg-blue-500", "text-fg-violet-500", "text-fg-cyan-500", "text-fg-yellow-500"];
const keyFor = (kind: string, id: string) => kind + "/" + id;

/** Connected contributors, projects and deliverables with an independent review action. */
export function AgentBoard({ agents, projects, outputs, onOpen, onReview, locale = "zh", className }: AgentBoardProps) {
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const selected = hovered ?? focused;
  const related = new Set<string>();
  const edges = projects.flatMap((project, i) => {
    const center = keyFor("project", project.id);
    const sources = project.agentIds.filter(id => agents.some(agent => agent.id === id)).map(id => keyFor("agent", id));
    const targets = project.outputIds.filter(id => outputs.some(output => output.id === id)).map(id => keyFor("output", id));
    const route = [center, ...sources, ...targets];
    const active = selected ? route.includes(selected) : undefined;
    if (active) route.forEach(id => related.add(id));
    const style = { active, color: colors[i % colors.length], revision: project.revision };
    return [
      ...sources.map(from => ({ ...style, from, to: center })),
      ...targets.map(to => ({ ...style, from: center, to })),
    ];
  });
  const t = (zh: string, en: string) => pick(locale, zh, en);
  function row(kind: "agent" | "project" | "output", cards: AgentBoardCard[]) {
    return <ul className="relative grid auto-cols-fr grid-flow-col gap-3" aria-label={{ agent: t("助手", "Agents"), project: t("项目", "Projects"), output: t("产出", "Outputs") }[kind]}>
      {cards.map((card, index) => {
        const id = keyFor(kind, card.id);
        const project = kind === "project" ? projects[index] : undefined;
        const content = <>
          <span className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("inline-flex shrink-0", colors[index % colors.length])}>
              {card.icon ?? (kind === "output" ? <FolderBoldDuotone size={18} /> : <StarsLinear size={16} />)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-fg-black">{card.title}</span>
              <span className="block truncate text-xs text-fg-grey-700">{card.subtitle}</span>
            </span>
          </span>
          {project && <>
            <span key={project.revision} className="forge-fade-up mt-3 block min-h-16 rounded-lg bg-fg-grey-50 p-2 text-xs leading-5 text-fg-black [overflow-wrap:anywhere]">{project.update}</span>
            <span className="mt-2 block truncate text-xs text-fg-grey-700">{agents.filter(agent => project.agentIds.includes(agent.id)).map(agent => agent.title).join(" · ")}</span>
          </>}
        </>;
        const body = "block w-full min-w-0 rounded-xl p-3 text-left";
        return <li key={id} data-link-node={id} onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(undefined)}
          onFocus={() => setFocused(id)} onBlur={() => setFocused(undefined)}
          className={cn("flex min-w-0 flex-col justify-between rounded-xl border bg-background transition-opacity",
            project?.needsReview ? "border-fg-red-400" : "border-fg-grey-200", selected && selected !== id && !related.has(id) && "opacity-50")}>
          {onOpen ? <button type="button" className={cn(body, "hover:bg-fg-grey-50")} onClick={() => onOpen(kind, card.id)}>{content}</button>
            : <div className={body} tabIndex={0}>{content}</div>}
          {project?.needsReview && <div className="flex items-center justify-between gap-1 px-3 pb-3 text-xs text-fg-red-500">
            <span>{t("待确认", "Pending")}</span>
            {onReview && <button type="button" className="rounded-full border border-fg-red-300 px-2 py-1" onClick={() => onReview(project.id)}>{t("审阅", "Review")}</button>}
          </div>}
        </li>;
      })}
    </ul>;
  }
  return (
    <section aria-label={t("协作看板", "Agent board")} className={cn("forge-surface-card w-full min-w-0 rounded-2xl bg-fg-grey-50 p-3", className)}>
      <div className="overflow-x-auto pb-1">
      <div className="relative flex flex-col gap-12" style={{ minWidth: Math.max(agents.length, projects.length, outputs.length) * 168 }}>
        <AgentLinks edges={edges} />
        {row("agent", agents)}
        {row("project", projects)}
        {row("output", outputs)}
      </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { AgentMark } from "./agent-mark";
import { FolderBoldDuotone } from "../../../icons";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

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
  /** Recent updates, oldest to newest, identified by author. */
  activity?: string[];
  /** Total including updates no longer in the recent history. */
  updateCount?: number;
  /** Change to replay the project's connector animation. */
  revision?: string | number;
  needsReview?: boolean;
};
export type AgentBoardProps = {
  agents: AgentBoardCard[];
  projects: AgentBoardProject[];
  outputs: AgentBoardCard[];
  onOpen?: (kind: "agent" | "project" | "output", id: string) => void;
  /** Pin a card and its path even when focus leaves the board. */
  highlight?: { kind: "agent" | "project" | "output"; id: string } | null;
  onReview?: (projectId: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = ["text-fg-yellow-700", "text-fg-violet-500", "text-fg-green-700", "text-fg-grey-800"];
const keyFor = (kind: string, id: string) => kind + "/" + id;

type Arrivals = Record<string, number | string>;

function ProjectArrival({ id, revision, arrive }: { id: string; revision: string | number; arrive: Dispatch<SetStateAction<Arrivals>> }) {
  useEffect(() => {
    // Each project's outgoing link starts when its own 720ms incoming spark lands.
    const timer = window.setTimeout(() => arrive(values => ({ ...values, [id]: revision })), 720);
    return () => window.clearTimeout(timer);
  }, [id, revision, arrive]);
  return null;
}

/** Connected contributors, projects and deliverables with an independent review action. */
export function AgentBoard({ agents, projects, outputs, onOpen, highlight, onReview, locale = "zh", motion = "auto", className }: AgentBoardProps) {
  const [hovered, setHovered] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const reduced = useReducedMotion(motion);
  const [arrived, setArrived] = useState<Arrivals>({});
  const selected = hovered ?? focused ?? (highlight && keyFor(highlight.kind, highlight.id));
  const related = new Set<string>();
  const tone = (id: string) => colors[agents.findIndex(a => a.id === id) % colors.length] ?? "text-fg-grey-500";
  const edges = projects.flatMap((project, index) => {
    const center = keyFor("project", project.id);
    const sources = project.agentIds.filter(id => agents.some(agent => agent.id === id)).map(id => keyFor("agent", id));
    const targets = project.outputIds.filter(id => outputs.some(output => output.id === id)).map(id => keyFor("output", id));
    const route = [center, ...sources, ...targets];
    const active = selected ? route.includes(selected) : undefined;
    if (active) route.forEach(id => related.add(id));
    const latest = project.activity?.at(-1) ?? project.agentIds[0];
    const style = { active, color: tone(latest) };
    return [
      // Each source gets a separate horizontal lane, shared by its outgoing branches.
      ...sources.map(from => ({ ...style, lane: (agents.findIndex(agent => keyFor("agent", agent.id) === from) + 1) / (agents.length + 1), color: tone(from.slice(6)), from, to: center,
        revision: !reduced && from === keyFor("agent", latest) ? project.revision : undefined })),
      ...targets.map(to => ({ ...style, lane: (index + 1) / (projects.length + 1), from: center, to, revision: reduced || project.revision == null ? undefined : arrived[project.id] })),
    ];
  });
  const t = (zh: string, en: string) => pick(locale, zh, en);
  function port(id: string, top: boolean) {
    const connections = edges.filter(edge => (top ? edge.to : edge.from) === id);
    if (!connections.length) return null;
    const color = connections.every(edge => edge.color === connections[0].color) ? connections[0].color : "text-fg-grey-500";
    return <span aria-hidden data-board-port={top ? "in" : "out"}
      className={cn("pointer-events-none absolute left-1/2 z-10 size-2 -translate-x-1/2 rounded-full border-[1.5px] border-current bg-background @max-[640px]:hidden motion-safe:animate-[forge-tabs-content-in_300ms_ease_200ms_both] motion-safe:transition-colors motion-safe:duration-200",
        top ? "-top-1" : "-bottom-1", color)} />;
  }
  function row(kind: "agent" | "project" | "output", cards: AgentBoardCard[]) {
    return <ul className={cn("relative grid gap-2.5 @min-[640px]:auto-cols-fr @min-[640px]:grid-flow-col", kind !== "project" && "@max-[640px]:grid-cols-2")} aria-label={{ agent: t("助手", "Agents"), project: t("项目", "Projects"), output: t("产出", "Outputs") }[kind]}>
      {cards.map((card, index) => {
        const id = keyFor(kind, card.id);
        const project = kind === "project" ? projects[index] : undefined;
        const contributors = agents.filter(agent => project?.agentIds.includes(agent.id));
        const history = (project?.activity ?? project?.agentIds ?? []).slice(-14);
        const total = project?.updateCount ?? project?.activity?.length;
        const latest = contributors.find(agent => agent.id === history.at(-1));
        const working = kind === "agent" && !reduced && projects.some(p => p.revision != null && arrived[p.id] !== p.revision && p.activity?.at(-1) === card.id);
        const content = <>
          <span className={cn("flex w-full min-w-0 items-center gap-[9px]", project && "min-h-[38px] gap-2 px-1.5 pt-0.5")}>
            <span aria-hidden="true" className={cn("inline-flex shrink-0", kind === "output" ? "text-fg-grey-800" : colors[index % colors.length])}>
              {card.icon ?? (kind === "output" ? <FolderBoldDuotone size={20} /> : <AgentMark className="size-5" />)}
            </span>
            <span className="min-w-0 text-[13px] leading-4">
              <span title={card.title} className={cn("block truncate font-medium text-fg-black",labelTracking(card.title))}>{card.title}</span>
              <span key={card.subtitle} title={card.subtitle} className={cn("mt-0.5 block text-xs leading-[18px] wrap-anywhere text-fg-grey-700 motion-safe:animate-[forge-fade-up_260ms_ease-out]", labelTracking(card.subtitle))}>{card.subtitle}</span>
            </span>
            {kind === "agent" && <>
              <span aria-hidden className={cn("ml-auto size-1.5 shrink-0 rounded-full motion-safe:transition-[background-color,box-shadow,opacity] motion-safe:duration-[240ms]",
                working ? "bg-fg-green-500 ring-[3px] ring-fg-green-500/15" : "bg-fg-grey-300")} />
              <span className="sr-only">{working ? t("更新中", "Working") : t("空闲", "Idle")}</span>
            </>}
          </span>
          {project && <>
            <span title={project.update} aria-live="polite" aria-atomic="true" className="block min-h-[74px] rounded-lg bg-fg-grey-50 px-2.5 py-[9px] text-xs leading-[18px] text-fg-black ring-1 ring-inset ring-fg-grey-200 wrap-anywhere motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[240ms]">
              <span key={arrived[project.id]} className={cn("block", project.revision != null && "motion-safe:animate-[forge-glass-reveal_420ms_ease-out]")}>
                {latest && <span className={cn("mb-0.5 block truncate font-medium leading-4", labelTracking(latest.title), tone(latest.id))}>{latest.title}</span>}
                <span className="block">{project.update}</span>
              </span>
            </span>
            <span aria-hidden="true" className="flex h-4 gap-[3px] px-1.5">
              {Array.from({ length: 14 }, (_, j) => {
                const author = history[j - 14 + history.length];
                return <span key={j === 13 ? "new-" + project.revision : j} className={cn("flex-1 origin-bottom rounded-[2px]", author && j === 13 && "motion-safe:animate-[forge-checkpoint-line_420ms_ease-out]", author ? cn("bg-current",tone(author)) : "bg-fg-grey-100")} />;
              })}
            </span>
            <span className={cn("flex mt-auto h-6 items-center overflow-hidden px-1.5 text-xs leading-5 text-fg-grey-700", project.needsReview && onReview && "pr-14")}>
              {!project.needsReview && contributors.slice(0,3).map(agent => <span key={agent.id} title={agent.title} className={cn("grid size-[22px] shrink-0 place-items-center rounded-full bg-background ring-1 ring-fg-grey-200 not-first:ml-0.5 motion-safe:animate-[forge-tabs-content-in_300ms_ease] [&>svg]:size-3.5", tone(agent.id))}>{agent.icon ?? <AgentMark />}<span className="sr-only">{agent.title}</span></span>)}
              {project.needsReview ? <span className={cn("truncate font-medium text-fg-red motion-safe:animate-[forge-glass-reveal_420ms_ease-out]",labelTracking(t("待确认","Pending")))}>{t("待确认","Pending")}</span> :
                total !== undefined && <span key={total} className="ml-auto truncate tabular-nums motion-safe:animate-[forge-fade-up_260ms_ease-out]">{total + t(" 条更新",total === 1 ? " update" : " updates")}</span>}
            </span>
          </>}
        </>;
        const body = cn("w-full min-w-0 rounded-xl text-left focus-visible:outline-2 focus-visible:-outline-offset-2", project ? "flex flex-1 flex-col gap-2.5 p-1.5 [&>span]:w-full" : "block min-h-12 py-1 pr-2.5 pl-3");
        return <li key={id} data-link-node={id} onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(undefined)}
          onFocus={() => setFocused(id)} onBlur={() => setFocused(undefined)}
          onKeyDown={event => {
            const list = event.currentTarget.parentElement;
            if (event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent.isComposing || !list || event.target !== event.currentTarget.querySelector("[data-board-card]")) return;
            const delta = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
            const vertical = event.key === "ArrowUp" || event.key === "ArrowDown";
            const target = vertical ? (delta === -1 ? list.previousElementSibling : list.nextElementSibling) : list;
            if (!target || target.tagName !== "UL") return;
            const nodes = Array.from(target.querySelectorAll<HTMLElement>("[data-board-card]"));
            const next = vertical ? nodes.find(node => edges.some(edge =>
              (delta === -1 ? edge.to : edge.from) === id && (delta === -1 ? edge.from : edge.to) === node.parentElement?.dataset.linkNode)) :
              event.key === "Home" ? nodes[0] : event.key === "End" ? nodes.at(-1) :
              event.key === "ArrowLeft" || event.key === "ArrowRight" ? nodes[index + delta] : undefined;
            if (next) {
              event.preventDefault();
              setHovered(undefined);
              next.focus();
            }
          }}
          className={cn("relative flex min-w-0 flex-col rounded-xl bg-background shadow-xs ring-1 ring-inset motion-safe:transition-opacity motion-safe:duration-200",
            project?.needsReview ? "ring-fg-red-400" : "ring-fg-grey-200", selected && selected !== id && !related.has(id) && "opacity-50")}>
          {port(id, true)}{port(id, false)}
          {!reduced && project?.revision != null && <ProjectArrival id={project.id} revision={project.revision} arrive={setArrived} />}
          {onOpen ? <button data-board-card type="button" className={cn(body, "cursor-pointer hover:bg-fg-grey-50")} onClick={() => onOpen(kind, card.id)}>{content}</button>
            : <div data-board-card className={cn(body, "flex items-center")} tabIndex={0}>{content}</div>}
          {project?.needsReview && onReview && <button type="button" data-board-review="" className={cn("absolute right-2 bottom-1.5 h-6 cursor-pointer rounded-[7px] px-2.5 text-xs font-medium text-fg-red ring-1 ring-inset ring-fg-red-300 hover:bg-fg-red/5 motion-safe:animate-[forge-glass-reveal_420ms_ease-out] motion-safe:transition-colors motion-safe:duration-[140ms]",labelTracking(t("审阅", "Review")))} onClick={() => onReview(project.id)}>{t("审阅", "Review")}</button>}
        </li>;
      })}
    </ul>;
  }
  return (
    <section data-motion={motion} aria-label={t("协作看板", "Agent board")} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[772px]", className)}>
      <div className="@min-[640px]:overflow-x-auto">
      <div className="relative flex flex-col gap-3 @min-[640px]:min-w-[var(--board-width)] @min-[640px]:gap-[72px]" style={{ "--board-width": Math.max(agents.length, projects.length, outputs.length) * 155 + "px" } as React.CSSProperties}>
        <AgentLinks edges={edges} elbows />
        {row("agent", agents)}
        {row("project", projects)}
        {!!outputs.length && row("output", outputs)}
      </div>
      </div>
    </section>
  );
}

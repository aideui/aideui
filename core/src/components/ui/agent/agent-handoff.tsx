"use client";

import { Fragment, useRef, useState } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { ArrowRightLinear, ChatRoundLineLinear, CodeLinear, DocumentTextLinear, MagniferLinear, StarsLinear } from "../../../icons";
import { AgentLinks } from "./agent-links";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type HandoffPacket = {
  id: string;
  title: string;
  /** Content offered and actually received by the next agent. */
  sent: string[];
  received: string[];
  status?: string;
  passing?: boolean;
};

export type AgentHandoffProps = {
  agents: { id: string; name: string; model: string; role: string; task?: string; activity?: string; cost?: string }[];
  waiting?: { id: string; title: string }[];
  /** Place the assignment list inside the first agent’s task disclosure. */
  compactQueue?: boolean;
  onAssign?: (taskId: string, agentId: string) => void;
  onRestore?: (packetId: string, item: string) => void;
  transfers: { from: string; to: string; packets: HandoffPacket[] }[];
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function startStreak(node: SVGAnimationElement | null) {
  node?.beginElement?.();
}

export function AgentHandoff({ agents, transfers, waiting = [], compactQueue = false, onAssign, onRestore, motion: preference = "auto", locale = "zh", className }: AgentHandoffProps) {
  const reduced = useReducedMotion(preference);
  const swap = !reduced && "motion-safe:starting:translate-y-[70%] motion-safe:starting:opacity-0 motion-safe:starting:blur-[2px] motion-safe:transition-[translate,opacity,filter] motion-safe:duration-[380ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]";
  const panel = useRef<HTMLElement>(null);
  function focusTask(index = 0) {
    requestAnimationFrame(() => panel.current?.querySelectorAll<HTMLElement>("[data-agent-task]")[index]?.focus());
  }
  const [task, choose] = useState<string>();
  const [dispatch, mark] = useState<{ target: string; revision: number }>();
  const pending = waiting.find(w => w.id === task);
  function assign(id: string, target: string) {
    if (!onAssign || !waiting.some(w => w.id === id)) return;
    onAssign(id, target);
    focusTask(agents.findIndex(a => a.id === target));
    mark(prev => ({ target, revision: (prev?.revision ?? 0) + 1 }));
    choose(undefined);
  }
  const [selected, select] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const nodes = new Map(agents.map(a => [a.id, a]));
  const routes = transfers.filter(r => nodes.has(r.from) && nodes.has(r.to));
  const edges = routes.flatMap((r, index) => [r.from, r.to].map((id, side) => {
    const packet = r.packets.find(p => p.passing);
    const assigned = !packet && dispatch?.target === id;
    return {
      from: "agent-" + id, to: "transfer-" + index + "-" + side, color: "text-fg-grey-700",
      active: selected ? r.packets.some(p => p.id === selected) : packet || assigned ? true : undefined,
      reverse: assigned || side === 1,
      revision: reduced ? undefined : assigned ? dispatch.revision : packet?.id,
    };
  }));
  if (!agents.length) return null;
  const linear = agents.length === 3 && routes.length === 2 && routes.every((r,i) => r.from === agents[i].id && r.to === agents[i+1].id);
  function badge(index: number, small = false) {
    const Icon = [MagniferLinear,DocumentTextLinear,StarsLinear][index % 3];
    return <span aria-hidden className={cn("grid shrink-0 place-items-center bg-background ring-1 ring-inset ring-fg-grey-200",small ? "size-4 rounded" : "size-[26px] rounded-[7px]")}><Icon size={small ? 11 : 16} /></span>;
  }
  const columns = Math.max(agents.length, routes.length);
  const track = (column: number, row: number) => ({ "--track": column + " / span 2", "--line": row } as React.CSSProperties);
  const queue = onAssign && !!waiting.length && <div className="flex flex-wrap items-center gap-2 p-2 text-xs leading-[18px] text-fg-grey-700">
    <strong className="mr-auto font-medium">{t("拖到助手或先选任务再点助手", "Drag to an agent or select a task then an agent")}</strong>
    {waiting.map(w => <button type="button" key={w.id} draggable aria-pressed={pending === w}
      className="cursor-grab rounded-md border border-fg-grey-200 px-2 py-1 hover:border-fg-grey-400 focus-visible:outline-2 active:cursor-grabbing aria-pressed:bg-foreground aria-pressed:text-background"
      onDragStart={e => e.dataTransfer.setData("application/x-aide-task", w.id)}
      onClick={() => { choose(pending === w ? undefined : w.id); if (compactQueue) focusTask(); }}>{w.title}</button>)}
  </div>;
  return <section ref={panel} data-motion={preference} className={cn("@container mx-auto w-full max-w-[804px] min-w-0 text-sm text-fg-black", className)}
    onKeyDown={e => {
      if (e.key !== "Escape") return;
      if (pending) focusTask();
      else if (selected && e.target instanceof HTMLElement) {
        e.target.closest("li")?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus({ preventScroll: true });
      }
      choose(undefined);
      select(undefined);
    }}>
    {(!compactQueue || pending) && queue}
    <div className="overflow-x-auto">
      <div className="relative grid grid-cols-1 gap-4 px-2 pt-2 @min-[620px]:min-w-[var(--minimum)] @min-[620px]:grid-cols-[var(--tracks)] @min-[620px]:gap-y-[72px]"
        style={{ "--tracks": `repeat(${columns * 2}, minmax(0, 1fr))`, "--minimum": columns * 200 + "px" } as React.CSSProperties}>
        {Array.from({ length: columns }, (_, i) => {
          const a = agents[i], r = routes[i];
          const title = r && nodes.get(r.from)?.name + " → " + nodes.get(r.to)?.name;
          return <Fragment key={i}>
            {a && <article style={track(1 + columns - agents.length + 2*i, 1)} aria-label={a.name}
              onDragOver={e => { if (onAssign && e.dataTransfer.types.includes("application/x-aide-task")) e.preventDefault(); }}
              onDrop={e => { e.preventDefault(); assign(e.dataTransfer.getData("application/x-aide-task"), a.id); }} data-link-node={"agent-" + a.id}
              className={cn("relative flex min-h-36 min-w-0 flex-col justify-between gap-2.5 rounded-[14px] bg-background px-3.5 pt-3.5 pb-3 shadow-md ring-1 ring-inset ring-fg-grey-200 motion-safe:transition-shadow motion-safe:duration-200 @min-[620px]:[grid-column:var(--track)] @min-[620px]:[grid-row:var(--line)]", pending && "hover:shadow-lg hover:ring-foreground focus-within:ring-foreground")}>
              <div className="flex items-center gap-2">
                {badge(i)}
                <div className="mr-auto min-w-0"><strong title={a.name} className={cn("block truncate text-[13px] leading-4 font-medium", labelTracking(a.name))}>{a.name}</strong><p title={a.model} className="truncate text-[11px] leading-[14px] text-fg-grey-700">{a.model}</p></div>
                <span className={cn("shrink-0 text-[11px] leading-[14px] text-fg-grey-700 tabular-nums", a.activity && !reduced && "forge-text-shimmer motion-safe:[animation-duration:1.5s]!")}>{a.cost}</span>
                <span className={cn("shrink-0 overflow-hidden rounded px-1.5 text-[11px] leading-[18px] motion-safe:transition-colors motion-safe:duration-300", locale === "zh" && "tracking-[0.04em]", a.activity ? "bg-foreground text-background" : "bg-fg-black/[0.055] text-fg-grey-700")}>
                  <span key={String(!!a.activity)} className={cn("block", swap)}>{a.activity ? t("工作中","Working") : t("空闲","Idle")}</span>
                </span>
              </div>
              <p className="grow text-[12.5px] leading-[18px] text-fg-grey-800 wrap-anywhere">{a.role}</p>
              {pending && onAssign ? <button data-agent-task type="button" className="cursor-pointer rounded-lg bg-foreground p-2 text-xs text-background after:absolute after:inset-0 focus-visible:outline-2"
                onClick={() => assign(pending.id, a.id)}>{t("派给", "Assign to")} {a.name}</button> :
                <details className="rounded-lg bg-fg-black/[0.045] text-xs text-fg-grey-700">
                  <summary data-agent-task className="cursor-pointer list-none overflow-hidden rounded-lg px-[9px] py-1.5 leading-5 hover:bg-fg-black/[0.04] focus-visible:outline-2">
                    <span key={a.task + ":" + a.activity} className={cn("flex items-center gap-1.5", swap)}>
                      {a.task && !a.activity && <span className="shrink-0">{t("待办","Up next")}</span>}
                      {a.task && <DocumentTextLinear size={14} className="shrink-0 text-fg-grey-800" />}
                      <span title={a.task} className={cn("min-w-0 truncate", a.task && "font-medium text-fg-black")}>{a.task || t("等待交接", "Ready for a task")}</span>
                      {a.activity && <span className={cn("ml-auto max-w-1/2 truncate", !reduced && "forge-text-shimmer", labelTracking(a.activity))} style={{ animationDuration: "1.5s" }}>{a.activity}</span>}
                      {compactQueue && i === 0 && waiting.length > 0 && <span className="ml-auto shrink-0 tabular-nums"><span className="sr-only">{t("派单","Assign")} </span>+{waiting.length}</span>}
                    </span>
                  </summary>
                  <p className="px-[9px] pb-2 leading-[18px] wrap-anywhere">{a.task ? a.name + " · " + a.task : a.role}</p>
                  {compactQueue && i === 0 && queue}
                </details>}
            </article>}
            {r && <section style={track(1 + columns - routes.length + 2*i, 2)} aria-label={title}
              className="relative min-w-0 rounded-[14px] bg-fg-black/[0.045] px-1 pt-1 @min-[620px]:[grid-column:var(--track)] @min-[620px]:[grid-row:var(--line)]">
              {[0,1].map(side => <span key={side} aria-hidden data-link-node={"transfer-"+i+"-"+side} className="absolute top-0" style={{left:"calc(50% + "+(side ? 14 : -14)+"px)"}} />)}
              <h4 className="flex h-[30px] items-center gap-[5px] pr-1.5 pl-2 text-[11.5px] leading-5 text-fg-grey-700">
                {badge(agents.indexOf(nodes.get(r.from)!),true)}<span className={cn("truncate", labelTracking(nodes.get(r.from)?.name))}>{nodes.get(r.from)?.name}</span><ArrowRightLinear size={12} className="shrink-0" />
                {badge(agents.indexOf(nodes.get(r.to)!),true)}<span className={cn("truncate", labelTracking(nodes.get(r.to)?.name))}>{nodes.get(r.to)?.name}</span>
                <span className="ml-auto min-w-5 shrink-0 rounded-md bg-fg-black/5 px-[5px] text-center text-[11px] leading-[18px] tabular-nums">{r.packets.length}</span>
              </h4>
              <ul aria-label={title} className={cn("h-[194px] space-y-1 overflow-y-auto overscroll-contain rounded-[10px]", !r.packets.some(p => p.id === selected) && r.packets.length > 2 && "[mask-image:linear-gradient(black_68%,transparent)] hover:[mask-image:none] focus-within:[mask-image:none] data-[scrolled]:[mask-image:none]")}
                onScroll={e => e.currentTarget.toggleAttribute("data-scrolled", e.currentTarget.scrollTop > 1)}>
                {r.packets.map((packet, position) => {
                  const lost = packet.sent.filter(value => !packet.received.includes(value));
                  const open = selected === packet.id;
                  const Icon = [ChatRoundLineLinear,CodeLinear,DocumentTextLinear][(r.packets.length - position) % 3];
                  return <motion.li key={packet.id} layout={reduced ? false : "position"} layoutDependency={r.packets[0]?.id}
                    initial={reduced ? false : { opacity: 0, y: -6, scale: .97 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: reduced ? 0 : .42, ease: [.32,.72,.24,1], layout: { duration: reduced ? 0 : .48, ease: [.32,.72,.24,1] } }}
                    className="rounded-[10px] bg-background ring-1 ring-inset ring-fg-grey-200 hover:shadow-xs motion-safe:transition-shadow motion-safe:duration-200">
                    <button type="button" aria-expanded={open} onClick={() => { mark(undefined); select(open ? undefined : packet.id); }}
                      className="relative block min-h-[82px] w-full cursor-pointer rounded-[10px] py-[9px] pr-3 pl-8 text-left text-xs wrap-anywhere hover:bg-fg-black/[0.025] focus-visible:outline-2 focus-visible:-outline-offset-2">
                      <span aria-hidden className="absolute top-[11px] left-2.5"><Icon size={14} /></span>
                      <span className={cn("block text-[13px] leading-[18px] font-medium", labelTracking(packet.title), !open && "truncate")}>{packet.title}</span>
                      <span className={cn("mt-0.5 block leading-[18px] text-fg-grey-700", !open && "truncate")}>{packet.received.join(" · ") || t("未收到内容", "Nothing received")}</span>
                      <span key={packet.status ?? lost.length} className={cn("mt-1.5 flex items-center gap-1.5 leading-5", swap, lost.length ? "text-fg-red" : "text-fg-grey-800")}>
                        <span aria-hidden className="grid size-[11px] shrink-0 place-items-center"><span className={cn("rounded-full", packet.passing ? "size-2.5 border border-current border-t-transparent motion-safe:animate-[spin_900ms_linear_infinite]" : cn("size-1.5",lost.length ? "bg-fg-red" : packet.status ? "bg-fg-black" : "bg-fg-green-500"))} /></span>
                        {packet.status ?? (lost.length ? t(`缺少 ${lost.length} 项`, `${lost.length} missing`) : t("交接完整", "Complete"))}
                      </span>
                      {open && <span className="sr-only">{t("发出", "Sent")} · {packet.sent.join(" · ")} {!!lost.length && t("缺少", "Missing") + " · " + lost.join(" · ")}</span>}
                    </button>
                    <div aria-hidden={!open} inert={!open} className={cn("grid motion-safe:transition-[grid-template-rows] motion-safe:duration-[360ms]",open ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                      <div className="overflow-hidden">
                        <div className="mx-2.5 space-y-1 border-t border-fg-grey-200 py-2 text-xs">
                          {packet.sent.map((item,index) => <div key={index} className={cn("flex items-center gap-1.5 rounded-md bg-fg-black/[0.035] px-2 py-1 wrap-anywhere",lost.includes(item) && "bg-fg-red-500/5 text-fg-red")}>
                            <span aria-hidden>{lost.includes(item) ? "−" : "✓"}</span>
                            <span className={cn("min-w-0",lost.includes(item) && "line-through")}>{item}</span>
                            {lost.includes(item) && onRestore && <button type="button" className="ml-auto shrink-0 cursor-pointer rounded bg-foreground px-2 py-1 text-background focus-visible:outline-2" aria-label={t("补回","Add back")+" "+item} onClick={event => {
                              event.currentTarget.closest("li")?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus({ preventScroll: true });
                              onRestore(packet.id,item);
                            }}>{t("补回","Add back")}</button>}
                          </div>)}
                        </div>
                      </div>
                    </div>
                  </motion.li>;
                })}
              </ul>
            </section>}
          </Fragment>;
        })}
        {linear ? <svg aria-hidden="true" className="pointer-events-none absolute -top-[72px] -left-2 col-span-full row-start-2 hidden h-[72px] w-[calc(100%+16px)] overflow-visible @min-[620px]:block" viewBox="0 0 804 72" preserveAspectRatio="none">
          {edges.map((edge,i) => {
            // Two separate sockets per lane keep incoming and outgoing handoffs distinguishable.
            const offset = Math.floor(i/2)*268;
            const incoming = i % 2 === 0;
            const d = incoming ? "M134 0V26Q134 36 144 36H244Q254 36 254 46V72" : "M282 72V46Q282 36 292 36H392Q402 36 402 26V0";
            return <g key={edge.from+edge.to} transform={`translate(${offset} 0)`} className={cn("motion-safe:transition-opacity motion-safe:duration-300",edge.active === false && "opacity-25")}>
              <path d={d} stroke="currentColor" strokeWidth="1.4" className={cn("motion-safe:transition-colors motion-safe:duration-300", edge.active ? "text-fg-grey-700" : "text-fg-grey-400")} fill="none" />
              {edge.revision !== undefined && <path key={edge.revision} d={d} pathLength="1" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray=".22 1" strokeDashoffset=".22" className="motion-reduce:hidden">
                <animate attributeName="stroke-dashoffset" from={incoming && edge.reverse ? "-1" : ".22"} to={incoming && edge.reverse ? ".22" : "-1"} dur="1s" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .55 1" begin="indefinite" ref={startStreak} />
              </path>}
              <circle cx={incoming ? 134 : 402} cy="0" r="3.25" fill="var(--background)" stroke="currentColor" strokeWidth="1.5" className="text-fg-grey-500" />
              <circle cx={incoming ? 254 : 282} cy="72" r="3.25" fill="var(--background)" stroke="currentColor" strokeWidth="1.5" className="text-fg-grey-500" />
            </g>;
          })}
        </svg> : <AgentLinks edges={edges} relay />}
      </div>
    </div>
  </section>;
}

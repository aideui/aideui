"use client";

import { useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { pick, type AgentLocale } from "./agent-utils";

export type AgentGraphNode = {
  id: string;
  name: string;
  kind: "agent" | "tool" | "user";
  icon: ReactNode;
  detail?: string;
  /** Center of the node as percentages of the canvas. */
  x: number;
  y: number;
  needsYou?: boolean;
};

export type AgentGraphProps = {
  nodes: AgentGraphNode[];
  connections: { from: string; to: string }[];
  /** Change id for each request or response, including consecutive calls to the same tool. */
  event?: { id: string | number; from: string; to: string; label: string };
  callsPerMinute?: number;
  cost?: string;
  onReview?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

function begin(node: SVGAnimationElement | null) {
  node?.beginElement?.();
}

export function AgentGraph({ nodes, connections, event, callsPerMinute, cost, onReview, locale = "zh", className }: AgentGraphProps) {
  const [focus, select] = useState<string>();
  const reduced = useReducedMotion();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const byId = new Map(nodes.map(node => [node.id, node]));
  const selected = focus ? byId.get(focus) : undefined;
  const sender = event && byId.get(event.from);
  const receiver = event && byId.get(event.to);
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-sm text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-3 text-xs text-fg-grey-800">
      <h4 className="mr-auto text-sm font-semibold text-fg-black">{t("协作网络", "Agent graph")}</h4>
      <span>{nodes.filter(n => n.kind === "agent").length} {t("个助手", "agents")}</span>
      <span>{nodes.filter(n => n.kind === "tool").length} {t("个工具", "tools")}</span>
      {callsPerMinute != null && <span>{callsPerMinute} {t("次/分钟", "calls/min")}</span>}
      <span>{cost}</span>
    </header>
    <div className="overflow-x-auto rounded-xl border border-fg-grey-200 bg-background">
      <div className="relative h-[28rem] min-w-[40rem]">
        <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          {connections.map(({ from, to }) => {
            const a = byId.get(from), b = byId.get(to);
            if (!a || !b) return null;
            const reverse = event?.from === to && event.to === from;
            const active = reverse || (event?.from === from && event.to === to);
            const [s, e] = reverse ? [b, a] : [a, b];
            const x = s.x * 10, y = s.y * 6, u = e.x * 10, v = e.y * 6;
            const d = `M${x} ${y} C${(x+u)/2} ${y} ${(x+u)/2} ${v} ${u} ${v}`;
            return <g key={JSON.stringify([from, to])} className={active ? "text-fg-blue" : "text-fg-grey-300"}>
              <path d={d} stroke="currentColor" strokeWidth={active || selected === a || selected === b ? 2.5 : 1.3} fill="none" vectorEffect="non-scaling-stroke" />
              {active && !reduced && <circle key={event?.id} r="6" fill="currentColor" opacity="0">
                <animate ref={begin} attributeName="opacity" values="0;1;1;0" dur="1s" begin="indefinite" />
                <animateMotion ref={begin} path={d} dur="1s" begin="indefinite" />
              </circle>}
            </g>;
          })}
        </svg>
        {nodes.map(node => <button key={node.id} type="button" aria-pressed={selected === node}
          onClick={() => select(selected === node ? undefined : node.id)}
          className="absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 text-xs"
          style={{ left: node.x + "%", top: node.y + "%" }}>
          <span className={cn("flex items-center justify-center rounded-xl border border-fg-grey-200 bg-background shadow-sm",
            node.kind === "agent" ? "size-12" : "size-9", (node === sender || node === receiver) && "border-fg-blue ring-4 ring-fg-blue/10",
            node.needsYou && "border-fg-yellow-500 bg-fg-yellow-50 text-fg-yellow-700", selected === node && "outline-2 outline-fg-black")}>{node.icon}</span>
          <span className="max-w-full truncate rounded bg-background px-1 font-medium">{node.name}</span>
          {(node.needsYou || node.detail) && <span className="max-w-full truncate bg-background text-fg-grey-800">{node.needsYou ? t("待你确认", "Needs you") : node.detail}</span>}
        </button>)}
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-800">
      {selected ? <span>{selected.name} · {selected.detail ?? t("查看连接", "Connections")}</span>
        : sender && receiver && <span>{sender.name} → {receiver.name} · {event?.label}</span>}
      {selected?.needsYou && onReview && <button type="button" className="rounded-lg bg-accent px-3 py-2 text-accent-foreground" onClick={() => onReview(selected.id)}>{t("查看请求", "Review request")}</button>}
    </div>
  </section>;
}

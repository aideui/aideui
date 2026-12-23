"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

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
  status?: "idle" | "working" | "done" | "error";
  activity?: string;
  /** Metrics for this node alone. Network totals stay in the header. */
  cost?: string;
  callsPerMinute?: number;
  /** Play the exit while the caller retains this node for another 420ms. */
  leaving?: boolean;
};

export type AgentGraphProps = {
  nodes: AgentGraphNode[];
  connections: { from: string; to: string }[];
  /** Change id for each request or response, including consecutive calls to the same tool. */
  event?: { id: string | number; from: string; to: string; label: string };
  callsPerMinute?: number;
  cost?: string;
  onReview?: (id: string) => void;
  onInspect?: (id?: string) => void;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};

function begin(node: SVGAnimationElement | null) {
  node?.beginElement?.();
}

const graphEase = "cubic-bezier(.32,.72,.24,1)";

function revealNode(el: HTMLElement | null) {
  if (!el?.animate) return;
  const leaving = el.hasAttribute("disabled");
  const animation = el.animate(
    leaving ? [{opacity:1, scale:"1"},{opacity:0, scale:".5"}] : [{opacity:0, scale:".4"},{opacity:1, scale:"1"}],
    { duration: leaving ? 420 : el.tagName === "BUTTON" ? 560 : 360, easing: graphEase },
  );
  return () => animation.cancel();
}

// A separate ref triggers the exit when the host marks an existing node as leaving.
function dismissNode(el: HTMLButtonElement | null) {
  return revealNode(el);
}

function breathe(el: HTMLSpanElement | null) {
  if (!el?.animate) return;
  const shadow = (size: number, percent: number) =>
    `0 0 0 ${size}px color-mix(in oklch, var(--foreground) ${percent}%, transparent)`;
  const animation = el.animate({ boxShadow: [shadow(5,12), shadow(11,2), shadow(5,12)] },
    { duration: 2600, iterations: Infinity, easing: "ease-in-out" });
  return () => animation.cancel();
}

export function AgentGraph({ nodes, connections, event, callsPerMinute, cost, onReview, onInspect, motion = "auto", locale = "zh", className }: AgentGraphProps) {
  const [focus, select] = useState<string>();
  const origin = useRef<HTMLButtonElement>(null);
  const [highlight, highlightNode] = useState<string>();
  const reduced = useReducedMotion(motion);
  const panelId = useId();
  const tracking = locale === "zh" ? "tracking-[0.04em]" : undefined;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const byId = new Map(nodes.map(node => [node.id, node]));
  const selected = focus ? byId.get(focus) : undefined;
  const sender = event && byId.get(event.from);
  const receiver = event && byId.get(event.to);
  const near = selected?.id ?? highlight;
  const neighbours = new Set(connections.filter(c => c.from === near || c.to === near).flatMap(c => [c.from, c.to]));
  const hub = nodes.find(n => n.kind === "agent" && n.x === 50 && n.y === 50);
  const alert = nodes.find(n => n.status === "error") ?? nodes.find(n => n.needsYou);
  const status = (node: AgentGraphNode) => node.status === "error" ? t("失败", "Failed") : node.needsYou ? t("待确认", "Needs you")
    : node.status === "done" ? t("完成", "Done") : node.status === "working" ? t("工作中", "Working") : node.status === "idle" ? t("空闲", "Idle") : undefined;
  function close() {
    select(undefined);
    onInspect?.();
    origin.current?.focus();
  }
  return <section className={cn("@container mx-auto w-full max-w-[756px] min-w-0 text-[13px] leading-5 text-fg-black [&_button]:cursor-pointer [&_button:focus-visible]:outline-2", reduced && "[&_*]:animate-none! [&_*]:transition-none!", className)}
    onKeyDown={e => { if (selected && e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); close(); } }}>
    <header className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs leading-[18px] text-fg-grey-700 tabular-nums">
      <h4 className={cn("flex items-center gap-2 text-[13px] leading-5 font-medium text-fg-black", tracking)}>
        <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
          <polyline points="2,4 8,8 13,4 8,8 12,13" stroke="currentColor" fill="none" />
          {[[2,4],[8,8],[13,4],[12,13]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="1.7" />)}
        </svg>
        {t("协作网络", "Agent graph")}
      </h4>
      <span role="status" className="mr-auto min-w-0 max-w-full">{alert && <span key={alert.id + status(alert)}
        className={cn("flex min-w-0 items-center gap-1 rounded-[5px] pr-[7px] pl-[5px] font-medium motion-safe:animate-[forge-surface-in_320ms_cubic-bezier(.32,.72,.24,1)]",
          alert.status === "error" ? "bg-fg-red-500/10 text-fg-red-700" : "bg-fg-yellow-500/10 text-fg-yellow-800")}>
        <span aria-hidden>!</span><span className="truncate">{alert.name} · {status(alert)}</span>
      </span>}</span>
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 @max-[520px]:basis-full [&>span]:whitespace-nowrap">
        <span><strong className="font-medium text-fg-black">{nodes.filter(n => n.kind === "agent").length}</strong> {t("个助手", "agents")}</span>
        <span><strong className="font-medium text-fg-black">{nodes.filter(n => n.kind === "tool" && !n.leaving).length}</strong> {t("个工具", "tools")}</span>
        {callsPerMinute != null && <span><strong className="font-medium text-fg-black">{callsPerMinute}</strong> {t("次/分钟", "calls/min")}</span>}
        {cost && <span className="font-medium text-fg-black">{cost}</span>}
      </div>
    </header>
    <div className="relative rounded-[10px] bg-background shadow-xs ring-1 ring-inset ring-fg-grey-200 dark:ring-fg-grey-300">
      <div className="relative h-[clamp(400px,120cqw,560px)] @min-[520px]:h-[clamp(400px,64.3cqw,486px)]">
        {hub && <span aria-hidden className="pointer-events-none absolute top-1/2 left-1/2 h-1/3 w-[37%] -translate-x-1/2 -translate-y-1/2 bg-radial from-fg-black/[0.09] to-transparent to-70% motion-safe:animate-[forge-ledger-fade_1200ms_ease]" />}
        <svg aria-hidden className="absolute inset-0 size-full" viewBox="0 0 1000 600" preserveAspectRatio="none">
          {connections.map(({ from, to }) => {
            const a = byId.get(from), b = byId.get(to);
            if (!a || !b) return null;
            const reverse = event?.from === to && event.to === from;
            const active = reverse || (event?.from === from && event.to === to);
            const [s, e] = reverse ? [b, a] : [a, b];
            const port = (n: AgentGraphNode, peer: AgentGraphNode) => n === hub && peer.kind === "agent"
              ? Math.sign(peer.x - n.x) * (peer.y < n.y ? 10.6 : 5.3) : 0;
            const x = s.x * 10 + port(s,e), y = s.y * 6, u = e.x * 10 + port(e,s), v = e.y * 6;
            const r = Math.min(8, Math.abs(u-x), Math.abs(v-y));
            const dx = Math.sign(u-x)*r, dy = Math.sign(v-y)*r;
            const verticalFirst = a.kind === "agent" && (b.kind === "agent" || b.kind === "tool" && b.y < 20);
            const d = reverse !== verticalFirst ? `M${x} ${y} V${v-dy} Q${x} ${v} ${x+dx} ${v} H${u}`
              : `M${x} ${y} H${u-dx} Q${u} ${y} ${u} ${y+dy} V${v}`;
            const tone = receiver?.status === "error" || sender?.status === "error" ? "text-fg-red-500" : receiver?.needsYou || sender?.needsYou ? "text-fg-yellow-500" : reverse ? "text-fg-green-500" : "text-fg-black";
            return <g key={JSON.stringify([from, to])} className="motion-safe:transition-opacity motion-safe:duration-[320ms]" opacity={a.leaving || b.leaving ? 0 : near && near !== from && near !== to ? 0.25 : 1}>
              <path d={d} className={cn("motion-safe:animate-[forge-check-draw_560ms_cubic-bezier(.32,.72,.24,1)] motion-safe:transition-colors motion-safe:duration-[120ms]",active && (reduced || receiver?.status === "error") ? tone : "text-fg-black/[0.08]")} pathLength="1" strokeDasharray="1" stroke="currentColor" strokeWidth="1.5" fill="none" />
              {active && !reduced && <path key={event?.id} d={d} className={tone} stroke="currentColor" fill="none" strokeLinecap="round" strokeWidth="3" pathLength="1" strokeDasharray=".18 1" opacity="0">
                <animate ref={begin} attributeName="opacity" values="0;1;1;0" dur="1s" begin="indefinite" />
                <animate ref={begin} attributeName="stroke-dashoffset" from=".18" to="-1" dur="1s" begin="indefinite" />
              </path>}
            </g>;
          })}
        </svg>
        {nodes.map(node => <button key={node.id} ref={reduced ? undefined : node.leaving ? dismissNode : revealNode} data-graph-node={node.id} type="button" disabled={node.leaving} aria-hidden={node.leaving} aria-pressed={selected === node} aria-expanded={selected === node} aria-controls={selected === node ? panelId : undefined} aria-haspopup="dialog"
          aria-label={[node.name,node.detail,status(node),node.activity].filter(Boolean).join(" · ")}
          onFocus={() => highlightNode(node.id)} onBlur={() => highlightNode(undefined)}
          onMouseEnter={() => highlightNode(node.id)} onMouseLeave={() => highlightNode(undefined)}
          onClick={e => { if (selected === node) return close(); origin.current = e.currentTarget; select(node.id); onInspect?.(node.id); }}
          className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-lg text-xs shadow-xs ring-1 ring-inset ring-fg-grey-200 motion-safe:[transition:opacity_320ms_ease,background-color_480ms_ease,box-shadow_240ms_ease] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-fg-black",
            node.kind === "user" ? "bg-foreground text-background" : "bg-background",
            node.leaving && "pointer-events-none opacity-0",
            node.kind === "agent" ? node === hub ? "size-9 rounded-xl @min-[520px]:size-14" : "size-8 rounded-xl @min-[520px]:size-[46px]" : "size-7 @min-[520px]:size-[34px]",
            !node.leaving && near && near !== node.id && !neighbours.has(node.id) && "opacity-35",
            node.status === "error" ? "ring-fg-red-500 text-fg-red-500" : node.needsYou ? "outline-2 outline-fg-yellow-500" : (node === sender || node === receiver || node === hub) && "outline-4 outline-fg-black/[0.04]",
            selected === node && "outline-2 outline-fg-black")}
          style={{ left: node.x + "%", top: node.y + "%" }}>
          {node.icon}
          {node.status === "working" && <span ref={reduced ? undefined : breathe} aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" />}
          {event && node === receiver && <span aria-hidden key={event.id} className="absolute inset-0 rounded-[inherit] border border-current opacity-0 motion-safe:animate-[ping_560ms_ease-out_640ms]" />}
          {(node.needsYou || node.status === "error" || node.status === "done") && <span ref={reduced ? undefined : revealNode} aria-hidden key={status(node)} className={cn("absolute -top-1 -right-1 grid size-3.5 place-items-center rounded-full text-xs leading-none font-medium ring-2 ring-background",node.status === "error" ? "bg-fg-red-500 text-background" : node.needsYou ? "bg-fg-yellow-500 text-background" : "bg-fg-green-100 text-fg-green-700")}>{node.status === "done" && !node.needsYou ? "✓" : "!"}</span>}
          <span className={cn("absolute flex w-max max-w-[18cqw] flex-col items-center gap-0.5 rounded-[5px] bg-background px-0.5 text-xs leading-[18px] text-fg-grey-700 @min-[520px]:px-[5px]", node.kind === "agent" && "@max-[520px]:max-w-[23cqw]", node.y < 20 ? "bottom-full mb-1" : "top-full mt-1")}>
            <span className={cn("max-w-full truncate", labelTracking(node.name), node.kind === "agent" && "font-medium text-fg-black")}>{node.name}</span>
            {(node.needsYou || node.detail || node.status === "error") && <span className={cn("max-w-full truncate text-xs @max-[520px]:sr-only",node.status === "error" && "text-fg-red-700",node.needsYou && "text-fg-yellow-700")}>{node.needsYou || node.status === "error" ? status(node) : node.detail}</span>}
          </span>
        </button>)}
        {selected && <div role="dialog" id={panelId} aria-label={selected.name} className={cn("absolute bottom-1 z-20 max-h-[90%] w-65 max-w-[95%] overflow-y-auto rounded-xl border border-fg-grey-200 bg-background text-xs leading-[18px] shadow-md @min-[640px]:top-1/2 @min-[640px]:bottom-auto @min-[640px]:-translate-y-1/2",
          selected.x >= 50 ? "left-2 @min-[640px]:right-[56%] @min-[640px]:left-auto" : "right-2 @min-[640px]:right-auto @min-[640px]:left-[56%]")}>
          <div className="flex items-center gap-2 px-2.5 pt-2.5">
            <span aria-hidden className="grid size-7 place-items-center rounded-md border border-fg-grey-200">{selected.icon}</span>
            <div className="mr-auto min-w-0"><strong className={cn("block truncate text-[13px] leading-5 font-medium",labelTracking(selected.name))}>{selected.name}</strong><span className="mt-0.5 block text-fg-grey-700 wrap-anywhere">{selected.detail}</span></div>
            <span className={cn("shrink-0",selected.status === "error" && "text-fg-red-500")}>{status(selected)}</span>
            <button type="button" autoFocus onClick={close} aria-label={t("关闭", "Close")} className="size-6 shrink-0 rounded text-base hover:bg-fg-grey-100">×</button>
          </div>
          {selected.activity && <p className="px-2.5 pt-2 wrap-anywhere">{selected.activity}</p>}
          {selected.needsYou && onReview && <button type="button" data-graph-review="" className={cn("mx-2.5 mt-2 rounded-md bg-foreground px-3 py-2 text-background", tracking)} onClick={() => onReview(selected.id)}>{t("查看请求", "Review request")}</button>}
          <ul aria-label={t("连接", "Connections")} className="my-2 divide-y divide-fg-grey-200 px-2.5">
            {nodes.filter(n => n !== selected && neighbours.has(n.id)).map(n => <li key={n.id} className="flex h-7 items-center gap-1.5">
              <span aria-hidden className="text-fg-grey-600">{connections.some(link => link.from === selected.id && link.to === n.id) ? "→" : "←"}</span>
              <span aria-hidden className="[&_svg]:size-3">{n.icon}</span>
              <span className={cn("max-w-[44%] shrink-0 truncate font-medium", labelTracking(n.name))} title={n.name}>{n.name}</span>
              <span className="truncate text-fg-grey-700" title={n.activity}>{n.activity ?? n.detail}</span>
              {n.status === "working" && <span aria-hidden className="ml-auto size-2.5 shrink-0 rounded-full border border-fg-black border-t-transparent motion-safe:animate-[spin_900ms_linear_infinite]" />}
            </li>)}
          </ul>
          {(selected.cost || selected.callsPerMinute != null) && <p className="flex gap-2 border-t border-fg-grey-200 px-2.5 py-2 text-fg-grey-700">
            {selected.cost && <strong className="font-medium text-fg-black">{selected.cost}</strong>}
            {selected.callsPerMinute != null && <span>{selected.callsPerMinute} {t("次/分钟","calls/min")}</span>}
          </p>}
        </div>}
      </div>
      <div className="flex min-h-[26px] flex-wrap items-start justify-center gap-x-4 px-2.5 pb-2 text-xs leading-[18px] text-fg-grey-700">
        {[[t("调用", "Call"), "from-fg-black"], [t("应答", "Answer"), "from-fg-green-500"], [t("待确认", "Needs you"), "from-fg-yellow-500"], [t("失败", "Failed"), "from-fg-red"]].map(([label, color]) =>
          <span key={label} className={cn("flex items-center gap-1", tracking)}><span className={cn("h-0.5 w-4 bg-linear-to-l to-transparent", color)} />{label}</span>)}
        {sender && receiver && <span className="sr-only">{sender.name} → {receiver.name} · {event?.label}</span>}
      </div>
    </div>
  </section>;
}

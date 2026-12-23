"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  BoxLinear, ChatRoundLineLinear, CheckCircleLinear, DangerTriangleLinear, DocumentTextLinear,
  LockKeyholeLinear, TransferHorizontalBoldDuotone, UserLinear, WalletLinear, WidgetLinear,
} from "../../../icons";
import { Popover } from "../popover";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type TrustZone = {
  id: string;
  label: string;
  nodes: {
    id: string;
    label: string;
    detail?: string;
    kind?: "person" | "agent" | "store" | "service" | "payment" | "chat";
    note?: string;
  }[];
};

export type ThreatFlow = {
  id: string;
  from: string;
  to: string;
  data: string;
  encrypted: boolean;
  personalData: "none" | "redacted" | "raw";
  mitigation?: string;
  /** Host-reported remediation status. The original flow remains visible. */
  fixed?: boolean;
};

export type ThreatModelProps = {
  zones: TrustZone[];
  flows: ThreatFlow[];
  onMarkFixed?: (id: string) => void;
  title?: ReactNode;
  /** Start with the graph and open details when a node or flow is selected. */
  overview?: boolean;
  locale?: AgentLocale;
  className?: string;
};

const pitch = 280;
const height = 112;
const icons = { person: UserLinear, agent: WidgetLinear, store: DocumentTextLinear, service: BoxLinear, payment: WalletLinear, chat: ChatRoundLineLinear };

export function ThreatModel({ zones, flows, onMarkFixed, title, overview = false, locale = "zh", className }: ThreatModelProps) {
  const diagram = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ type: "node" | "flow"; id: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion();
  const [hovered, hover] = useState<string>();
  const [frame, advance] = useState<number>();
  const playing = overview && !reduced && !selection && !hovered && flows.length > 0;
  useEffect(() => {
    if (!playing || diagram.current?.closest("[inert]")) return;
    const timer = setInterval(() => {
      if (!diagram.current?.contains(document.activeElement)) advance(index => index === undefined ? 0 : (index + 1) % flows.length);
    }, 1800);
    return () => clearInterval(timer);
  }, [playing, flows.length]);
  const levels = Math.max(0, ...zones.map(z => z.nodes.length));
  const nodes = zones.flatMap((zone, column) => zone.nodes.map((node, row) => ({
    ...node, zone, x: column * pitch + 98, y: 71 + (row + (levels - zone.nodes.length) / 2) * height,
  })));
  const byId = new Map(nodes.map(node => [node.id, node]));
  if (!nodes.length) return <p>{text("暂无数据流", "No data flows")}</p>;
  if (byId.size !== nodes.length || new Set(zones.map(z => z.id)).size !== zones.length ||
    new Set(flows.map(f => f.id)).size !== flows.length || flows.some(f => !f.id || !byId.has(f.from) || !byId.has(f.to) || f.from === f.to)) {
    return <p role="alert">{text("请检查节点、边界和数据流编号", "Check node, boundary and flow IDs")}</p>;
  }
  const edges = flows.map(flow => {
    const a = byId.get(flow.from)!;
    const b = byId.get(flow.to)!;
    const crosses = a.zone !== b.zone;
    const exposed = crosses && flow.personalData === "raw";
    const risk = (exposed || !flow.encrypted) && !flow.fixed;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    return { ...flow, a, b, x, y, crosses, exposed, risk };
  });
  const node = selection?.type === "node" ? byId.get(selection.id) : undefined;
  const selected = node ? undefined : edges.find(f => selection?.type === "flow" && f.id === selection.id) ?? (overview ? undefined : edges.find(f => f.risk) ?? edges[0]);
  const linked = (edge: typeof edges[number]) => node ? edge.a === node || edge.b === node : edge === selected;
  const width = (zones.length - 1) * pitch + 196;
  const diagramHeight = levels * height + 6;
  const live = playing && frame !== undefined ? edges[frame % edges.length] : undefined;
  const current = hovered ?? live?.id;
  const route = (edge: typeof edges[number]) => edge.a.label + " → " + edge.b.label;
  const inspecting = !overview && Boolean(node || selected);
  const openRisks = edges.filter(edge => edge.risk).length;
  const choose = (edge: typeof edges[number]) => {
    setSelection({ type: "flow", id: edge.id });
    if (diagram.current) diagram.current.scrollLeft = edge.x - diagram.current.clientWidth / 2;
  };
  function details(edge: typeof edges[number]) {
    return <div className="grid gap-1.5 text-xs leading-[18px] text-fg-black [overflow-wrap:anywhere]">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-md bg-fg-grey-50 p-2 text-fg-grey-700">
        <dt>{text("信任边界", "Boundary")}</dt>
        <dd className="text-right text-fg-black">{edge.crosses ? edge.a.zone.label + " → " + edge.b.zone.label : text("同一信任区", "Same trust zone")}</dd>
        <dt>{text("传输", "In transit")}</dt>
        <dd className={cn("text-right", edge.encrypted ? "text-fg-black" : "text-fg-red")}>{edge.encrypted ? text("已加密", "Encrypted") : text("未加密", "Unencrypted")}</dd>
        <dt>{text("个人信息", "Personal data")}</dt>
        <dd className={cn("text-right", edge.exposed ? "text-fg-red" : "text-fg-black")}>{edge.personalData === "raw" ? text("个人信息未脱敏", "Raw PII") :
          edge.personalData === "redacted" ? text("已脱敏", "Redacted") : text("无个人信息", "No PII")}</dd>
      </dl>
      {edge.fixed ? <p role="status">{text("已标记修复，图中保留原始记录", "Marked fixed. Original flow retained.")}</p> : edge.risk && <>
        <div className="space-y-0.5 rounded-md bg-fg-red-50 p-2">
          <p className="text-[13px] leading-5 font-medium text-fg-red">{edge.exposed ? text("个人信息未经脱敏跨区传输", "Raw personal data leaves the trust zone") : text("未加密传输", "Unencrypted transfer")}</p>
          <p>{edge.mitigation ?? [
            edge.exposed && text("跨边界传输前先脱敏", "Redact personal data before transfer"),
            !edge.encrypted && text("启用传输加密", "Encrypt in transit"),
          ].filter(Boolean).join(" · ")}</p>
        </div>
        {onMarkFixed && <button type="button" className="cursor-pointer rounded-md bg-foreground px-3 py-1.5 font-medium text-background hover:opacity-90" onClick={() => onMarkFixed(edge.id)}>{text("标记已修复", "Mark fixed")}</button>}
      </>}
    </div>;
  }
  return <section aria-label={typeof title === "string" ? title : text("数据流与信任边界", "Threat model")} className={cn("@container w-full min-w-0 max-w-[756px] text-[13px] leading-5 text-fg-black [overflow-wrap:anywhere]", className)}>
    <div ref={diagram} className="overflow-x-auto" role="region" aria-label={text("数据流图", "Data flow diagram")}>
      <div className="relative mx-auto" style={{ width, height: diagramHeight }}>
        {zones.map((zone, i) => zone.nodes.length === 1 && zone.nodes[0].kind === "person" ? null :
          <div key={zone.id} className="absolute inset-y-0.5 w-[192px] rounded-[13px] bg-foreground/[.035] px-2.5 py-2 ring-1 ring-inset ring-fg-grey-200" style={{ left: i * pitch + 2 }}>
            <div title={zone.label} className={cn("w-fit max-w-full truncate rounded-[5px] bg-background px-1.5 text-xs leading-[18px] font-medium text-fg-grey-700", labelTracking(zone.label))}>{zone.label}</div>
          </div>)}
        <svg width={width} height={diagramHeight} className="pointer-events-none absolute inset-0" aria-hidden>
          {edges.map(edge => {
            const dx = Math.sign(edge.b.x - edge.a.x);
            const dy = Math.sign(edge.b.y - edge.a.y);
            const startX = edge.a.x + dx * 84;
            const startY = edge.a.y + (dx ? 0 : dy * 35);
            const endX = edge.b.x - dx * 84;
            const endY = edge.b.y - (dx ? 0 : dy * 35);
            const r = dx && dy ? 10 : 0;
            const path = r ? `M${startX} ${startY} H${edge.x - dx * r} Q${edge.x} ${startY} ${edge.x} ${startY + dy * r} V${endY - dy * r} Q${edge.x} ${endY} ${edge.x + dx * r} ${endY} H${endX}`
              : `M${startX} ${startY} L${endX} ${endY}`;
            const active = current === edge.id || linked(edge);
            const distance = Math.abs(endX - startX) + Math.abs(endY - startY);
            return <g key={edge.id} stroke="currentColor" strokeWidth={active ? 1.5 : 1}
              className={cn("motion-safe:transition-colors motion-safe:duration-300", active ? "text-fg-black" : "text-fg-grey-400", active && edge.risk && "text-fg-red")}>
              <path fill="none" d={path} />
              {edge === live && [18, 36, 54, 72].map((length, i) =>
                <motion.path key={length} d={path} fill="none"
                  strokeDasharray={length + " " + (distance + 144)} strokeLinecap="round" opacity={0.55 - i * 0.15}
                  initial={{ strokeDashoffset: length }} animate={{ strokeDashoffset: -distance - 54 }}
                  transition={{ duration: 0.6, ease: "linear" }} />)}
              <circle cx={startX} cy={startY} r="3" className="fill-background" />
              <circle cx={endX} cy={endY} r="3" className="fill-background" />
            </g>;
          })}
        </svg>
        {nodes.map(item => {
          const related = edges.filter(edge => edge.a === item || edge.b === item);
          const risks = related.filter(edge => edge.risk).length;
          const personal = related.some(edge => edge.personalData !== "none");
          const Icon = item.kind ? icons[item.kind] : WidgetLinear;
          const label = [item.label, item.detail, item.zone.label, item.note,
            text(`${related.length} 条数据流`, `${related.length} flow${related.length === 1 ? "" : "s"}`),
            risks ? text(`${risks} 项待处理风险`, `${risks} open risk${risks === 1 ? "" : "s"}`) : null,
          ].filter(Boolean).join(" · ");
          const receiving = live?.b === item;
          const vertical = receiving && live.a.x === item.x;
          const trigger = <button type="button" key={item.id} data-node={item.id} aria-expanded={item === node} aria-label={label} title={overview ? undefined : label}
            style={{ left: item.x - 84, top: item.y - 35 }}
            className={cn("absolute flex h-[70px] w-[168px] cursor-pointer flex-col justify-between overflow-hidden rounded-[10px] bg-background p-[5px] text-left shadow-xs ring-1 ring-inset hover:ring-fg-grey-500 motion-safe:transition-shadow motion-safe:duration-200 focus-visible:outline-2 focus-visible:outline-offset-2",
              item === node || selected && related.includes(selected) ? "ring-foreground" : "ring-fg-grey-200")}
            onKeyDown={overview ? undefined : event => {
              if (event.key === "Escape" && node === item) setSelection(undefined);
            }}
            onClick={overview ? undefined : () => setSelection(node === item ? undefined : { type: "node", id: item.id })}>
            {receiving && <motion.span key={live.id} aria-hidden
              className={cn("pointer-events-none absolute inset-0", live.risk ? "text-fg-red" : "text-fg-black")}
              initial={vertical ? { y: "-110%", opacity: 0 } : { x: "-110%", opacity: 0 }}
              animate={vertical ? { y: "110%", opacity: [0, 1, 1, 0] } : { x: "110%", opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.15, delay: 0.46, ease: [0.35, 0.05, 0.45, 0.95], times: [0, 0.18, 0.78, 1] }}>
              {[0, 1, 2].map(i => <motion.i key={i} className="absolute inset-0 rounded-full bg-current opacity-[0.04] blur-sm"
                animate={{ x: ["0%", "28%", "-12%", "0%"], y: ["0%", "18%", "32%", "0%"], rotate: [0, 60, -40, 0], scale: [1, 1.12, 0.95, 1] }}
                transition={{ duration: 1.5, delay: i * 0.14, ease: "easeInOut" }} />)}
            </motion.span>}
            <span className="relative flex h-9 w-full items-center gap-2 px-[5px]">
              <span aria-hidden className="grid size-[23px] shrink-0 place-items-center rounded-[7px] shadow-xs ring-1 ring-inset ring-fg-grey-200">
                {item.kind === "agent" ? <span className="grid size-3.5 grid-cols-3 gap-px p-px">
                  {Array.from("101111101", (bit, i) => <i key={i} style={{ animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms" }}
                    className={cn("rounded-[0.5px]", bit === "1" && "bg-current", live && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />)}
                </span> : item.kind === "store" ? <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor">
                  <ellipse cx="8" cy="4" rx="5" ry="2"/><path d="M3 4v8a5 2 0 0 0 10 0V4M3 8a5 2 0 0 0 10 0"/>
                </svg> : <Icon size={15} />}
              </span>
              <span className="min-w-0">
                <span className={cn("block truncate text-[13px] leading-4 font-medium", labelTracking(item.label))}>{item.label}</span>
                {item.detail && <span className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700">{item.detail}</span>}
              </span>
            </span>
            <span className="relative flex h-6 w-full items-center gap-1 rounded-[7px] bg-foreground/[.035] px-1 text-xs leading-[18px] text-fg-grey-700">
              {personal && <span className="shrink-0 rounded bg-fg-grey-200 px-1 font-medium text-fg-black">PII</span>}
              <span className="truncate rounded bg-background px-1">{item.note ?? item.zone.label}</span>
              <span className={cn("ml-auto inline-flex shrink-0 items-center gap-0.5 rounded px-1 tabular-nums", risks > 0 && "bg-fg-red-50 text-fg-red")}>
                {risks ? <DangerTriangleLinear size={12} /> : <TransferHorizontalBoldDuotone size={12} />}{risks || related.length}
              </span>
            </span>
          </button>;
          if (!overview) return trigger;
          const incoming = related.some(edge => edge.b === item && edge.personalData !== "none");
          const outgoing = related.some(edge => edge.a === item && edge.personalData !== "none");
          return <Popover key={item.id} trigger={trigger} width="246px" className="gap-2! p-1.5!"
            title={<span className="px-1">{item.label}</span>} description={item.detail && <span className="px-1">{item.detail}</span>}
            open={node === item} onOpenChange={open => setSelection(current => open ? { type: "node", id: item.id }
              : current?.type === "node" && current.id === item.id ? undefined : current)}>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-1 rounded-md bg-foreground/[.035] p-2 text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">
              <dt>{text("信任边界", "Boundary")}</dt><dd className="text-right text-fg-black">{item.zone.label}</dd>
              <dt>{text("个人信息", "Personal data")}</dt><dd className="text-right text-fg-black">
                {incoming && outgoing ? text("收发", "Sends and receives") : incoming ? text("接收", "Receives") : outgoing ? text("发送", "Sends") : text("无", "None")}
              </dd>
              {item.note && <><dt>{text("备注", "Facts")}</dt><dd className="text-right text-fg-black">{item.note}</dd></>}
            </dl>
            <div role="group" aria-label={text("流入与流出", "Inbound and outbound")} className="grid text-xs leading-[18px] [overflow-wrap:anywhere]">
              {related.map(edge => <button key={edge.id} type="button"
                className={cn("cursor-pointer rounded-md p-1 text-left hover:bg-fg-grey-100", edge.risk && "text-fg-red")}
                onClick={() => choose(edge)}>{route(edge)} · {edge.data}</button>)}
              {!related.length && text("暂无连接", "No connections")}
            </div>
          </Popover>;
        })}
        {edges.map(edge => {
          const Icon = edge.risk ? DangerTriangleLinear : edge.fixed ? CheckCircleLinear : LockKeyholeLinear;
          const label = route(edge) + " · " + edge.data + (edge.risk ? text(" · 待处理风险", " · Open risk") : edge.fixed ? text(" · 已标记修复", " · Marked fixed") : "");
          const trigger = <button type="button" key={edge.id} aria-pressed={edge === selected} aria-label={label}
            style={{ left: edge.x, top: edge.y }} data-chip={edge.id}
            onMouseEnter={() => hover(edge.id)} onMouseLeave={() => hover(undefined)}
            onClick={overview ? undefined : () => choose(edge)}
            className={cn("group absolute grid size-[23px] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-[7px] bg-fg-grey-100 text-fg-grey-700 ring-1 ring-transparent hover:z-10 hover:ring-current focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors motion-safe:duration-200",
              current === edge.id && "bg-fg-grey-200 text-fg-black", linked(edge) && "text-fg-black ring-current", edge.risk && "bg-fg-red-50 text-fg-red")}>
            <Icon size={14} aria-hidden />
            {overview && selected !== edge &&
              <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-max max-w-40 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs leading-[18px] text-background shadow-sm hidden group-hover:block group-focus-visible:block motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-[140ms]">{edge.data}</span>}
          </button>;
          return overview ? <Popover key={edge.id} trigger={trigger} width="246px" className="gap-2! p-1.5!"
            title={<span className="px-1">{edge.data}</span>} description={<span className="px-1">{route(edge)}</span>}
            open={selected === edge} onOpenChange={open => setSelection(current => open ? { type: "flow", id: edge.id }
              : current?.type === "flow" && current.id === edge.id ? undefined : current)}>
            {details(edge)}
          </Popover> : trigger;
        })}
      </div>
    </div>
    <header className={cn("mt-3 flex flex-wrap items-center gap-2", overview && "sr-only focus-within:not-sr-only")}>
      <h3 className="text-sm font-medium">{title ?? text("数据流与信任边界", "Threat model")}</h3>
      <span role="status" className={openRisks ? "text-fg-red" : "text-fg-grey-700"}>{text("待处理风险", "Open risks") + " · " + openRisks}</span>
      {edges.length > 0 && <select className="ml-auto min-w-0 max-w-full rounded-md border border-fg-grey-200 bg-background p-1.5"
        aria-label={text("选择数据流", "Choose a flow")} value={selected?.id ?? ""}
        onChange={event => {
          const edge = edges.find(item => item.id === event.target.value);
          if (edge) choose(edge);
        }}>
        <option disabled value="">{text("选择数据流", "Choose a flow")}</option>
        {edges.map(edge => <option key={edge.id} value={edge.id}>{edge.risk && "⚠ "}{route(edge)} · {edge.data}</option>)}
      </select>}
    </header>
    {inspecting && <div className="mt-2 grid gap-2 rounded-lg bg-fg-grey-50 p-3 text-sm leading-5 text-fg-grey-700">
      {node && <>
        <strong className="text-fg-black">{node.label} · {text("流入与流出", "Inbound and outbound")}</strong>
        {edges.filter(linked).map(edge => <button key={edge.id} type="button" className={cn("cursor-pointer rounded-md bg-background p-2 text-left hover:underline", edge.risk && "text-fg-red")}
          onClick={() => choose(edge)}>{route(edge)} · {edge.data}</button>)}
        {!edges.some(linked) && text("暂无连接", "No connections")}
      </>}
      {selected && <>
        <strong className="text-fg-black">{route(selected)} · {selected.data}</strong>
        {details(selected)}
      </>}
    </div>}
  </section>;
}

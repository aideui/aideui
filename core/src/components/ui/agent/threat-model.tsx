"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard, SoftBadge, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type TrustZone = {
  id: string;
  label: string;
  nodes: { id: string; label: string; detail?: string }[];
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
  locale?: AgentLocale;
  className?: string;
};

const pitch = 260;
const height = 112;

export function ThreatModel({ zones, flows, onMarkFixed, title, locale = "zh", className }: ThreatModelProps) {
  const diagram = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ type: "node" | "flow"; id: string }>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const levels = Math.max(0, ...zones.map(z => z.nodes.length));
  const nodes = zones.flatMap((zone, column) => zone.nodes.map((node, row) => ({
    ...node, zone, x: column * pitch + 84, y: 80 + (row + (levels - zone.nodes.length) / 2) * height,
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
    const y = crosses ? b.y : (a.y + b.y) / 2;
    return { ...flow, a, b, x, y, crosses, exposed, risk };
  });
  const node = selection?.type === "node" ? byId.get(selection.id) : undefined;
  const selected = node ? undefined : edges.find(f => selection?.type === "flow" && f.id === selection.id) ?? edges.find(f => f.risk) ?? edges[0];
  const linked = (edge: typeof edges[number]) => node ? edge.a === node || edge.b === node : edge === selected;
  const width = (zones.length - 1) * pitch + 168;
  const diagramHeight = levels * height + 32;
  const route = (edge: typeof edges[number]) => edge.a.label + " → " + edge.b.label;
  return <AgentCard title={title ?? text("数据流与信任边界", "Threat model")} className={cn("w-full", className)}
    subtitle={text("待处理风险", "Open risks") + " · " + edges.filter(f => f.risk).length}>
    {edges.length > 0 && <select className="mb-3 w-full rounded-lg border border-fg-grey-200 bg-background p-2 text-xs text-fg-black"
      aria-label={text("选择数据流", "Choose a flow")} value={selected?.id ?? ""}
      onChange={event => {
        const edge = edges.find(item => item.id === event.target.value);
        if (!edge) return;
        setSelection({ type: "flow", id: edge.id });
        if (diagram.current) diagram.current.scrollLeft = edge.x - diagram.current.clientWidth / 2;
      }}>
      <option disabled value="">{text("选择数据流", "Choose a flow")}</option>
      {edges.map(edge => <option key={edge.id} value={edge.id}>{edge.risk && "⚠ "}{route(edge)} · {edge.data}</option>)}
    </select>}
    <div ref={diagram} className="overflow-x-auto pb-2 text-xs text-fg-grey-700" role="region" aria-label={text("数据流图", "Data flow diagram")}>
      <div className="relative mx-auto" style={{ width, height: diagramHeight }}>
        {zones.map((zone, i) => <div key={zone.id} className="absolute inset-y-0 w-[168px] rounded-xl border border-dashed border-fg-grey-300 bg-fg-grey-50 px-3 py-2" style={{ left: i * pitch }}>
          <strong>{zone.label}</strong>
        </div>)}
        <svg width={width} height={diagramHeight} className="pointer-events-none absolute inset-0" aria-hidden="true">
          {edges.map(edge => <path key={edge.id} fill="none" stroke="currentColor" strokeWidth={linked(edge) ? 2 : 1}
            className={edge.risk ? "text-fg-red" : linked(edge) ? "text-accent" : "text-fg-grey-300"}
            d={`M${edge.a.x} ${edge.a.y} H${edge.x} V${edge.b.y} H${edge.b.x}`} />)}
        </svg>
        {nodes.map(item => <button type="button" key={item.id} aria-expanded={item === node}
          style={{ left: item.x - 74, top: item.y - 31 }}
          className={cn("absolute flex h-[62px] w-[148px] flex-col justify-center gap-1 rounded-lg border bg-background px-3 text-left", item === node ? "border-accent" : "border-fg-grey-200")}
          onClick={() => setSelection(node === item ? undefined : { type: "node", id: item.id })}>
          <span className="w-full truncate font-medium text-fg-black">{item.label}</span>
          <span className="w-full truncate">{item.detail}</span>
        </button>)}
        {edges.map(edge => <button type="button" key={edge.id} aria-pressed={edge === selected} aria-label={route(edge) + " · " + edge.data}
          style={{ left: edge.x, top: edge.y }} title={route(edge) + " · " + edge.data}
          onClick={() => setSelection({ type: "flow", id: edge.id })}
          className={cn("absolute max-w-[86px] -translate-x-1/2 -translate-y-1/2 truncate rounded-md border bg-background px-2 py-1",
            edge.risk ? "border-fg-red-200 text-fg-red" : linked(edge) ? "border-accent text-accent" : "border-fg-grey-200")}>
          {edge.risk && "! "}{edge.data} {edge.a.x === edge.b.x ? edge.b.y > edge.a.y ? "↓" : "↑" : edge.b.x > edge.a.x ? "→" : "←"}
        </button>)}
      </div>
    </div>
    <div className="mt-2 grid gap-2 border-t border-fg-grey-200 pt-3 text-xs leading-5 text-fg-grey-700 wrap-anywhere">
      {node && <>
        <strong className="text-fg-black">{node.label} · {text("流入与流出", "Inbound and outbound")}</strong>
        {edges.filter(linked).map(edge => <button key={edge.id} type="button" className={cn("rounded-lg bg-fg-grey-50 p-2 text-left", edge.risk && "text-fg-red")}
          onClick={() => setSelection({ type: "flow", id: edge.id })}>{route(edge)} · {edge.data}</button>)}
        {!edges.some(linked) && text("暂无连接", "No connections")}
      </>}
      {selected && <>
        <strong className="text-fg-black">{route(selected)} · {selected.data}</strong>
        <div className="flex flex-wrap items-center gap-2">
          {selected.crosses ? selected.a.zone.label + " → " + selected.b.zone.label : text("同一信任区", "Same trust zone")}
          <SoftBadge tone={selected.encrypted ? "green" : "red"}>{selected.encrypted ? text("已加密", "Encrypted") : text("未加密", "Unencrypted")}</SoftBadge>
          <SoftBadge tone={selected.exposed ? "red" : "grey"}>{selected.personalData === "raw" ? text("个人信息未脱敏", "Raw PII") :
            selected.personalData === "redacted" ? text("已脱敏", "Redacted") : text("无个人信息", "No PII")}</SoftBadge>
        </div>
        {selected.fixed ? <p role="status">{text("已标记修复，图中保留原始记录", "Marked fixed. Original flow retained.")}</p> : selected.risk && <>
          <p className="text-fg-red">{selected.mitigation ?? [
            selected.exposed && text("跨边界传输前先脱敏", "Redact personal data before transfer"),
            !selected.encrypted && text("启用传输加密", "Encrypt in transit"),
          ].filter(Boolean).join(" · ")}</p>
          {onMarkFixed && <button type="button" className={cn(rowAction, "justify-self-start")} onClick={() => onMarkFixed(selected.id)}>{text("标记已修复", "Mark fixed")}</button>}
        </>}
      </>}
    </div>
  </AgentCard>;
}

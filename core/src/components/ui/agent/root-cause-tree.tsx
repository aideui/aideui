"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type CauseNode = {
  id: string;
  label: string;
  source?: string;
  state: "failure" | "pending" | "checking" | "excluded" | "confirmed";
  evidence?: ReactNode;
  operator?: "AND" | "OR";
  children?: CauseNode[];
};
export type RootCauseTreeProps = {
  title: ReactNode;
  root: CauseNode;
  locale?: AgentLocale;
  className?: string;
};

export function RootCauseTree({ title, root, locale = "zh", className }: RootCauseTreeProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [selection, select] = useState<string>();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const labels = {
    failure: text("失败", "Failed"), pending: text("未检查", "Pending"), checking: text("检查中", "Checking"),
    excluded: text("已排除", "Ruled out"), confirmed: text("已确认", "Confirmed"),
  };
  const levels: CauseNode[][] = [];
  const marked = new Set<string>();
  const positions = new Map<string,{ x: number; depth: number; parent?: CauseNode }>();
  function layout(node: CauseNode, depth: number, left: number, parent?: CauseNode) {
    (levels[depth] ??= []).push(node);
    let width = 0;
    for (const child of node.children ?? []) width += layout(child,depth+1,left+width,node);
    width = Math.max(1,width);
    positions.set(node.id,{ x: (left + width/2)*156, depth, parent });
    const children = node.children ?? [];
    const resolved = children.length
      ? node.operator === "AND"
        ? children.every(child => marked.has(child.id))
        : children.some(child => marked.has(child.id))
      : node.state === "confirmed";
    if (node.state !== "excluded" && resolved) marked.add(node.id);
    return width;
  }
  const width = layout(root,0,0)*156;
  const nodes = levels.flat();
  const active = nodes.find(n => n.id === selection);
  const confirmed = marked.has(root.id);
  // Highlight only complete paths from the failure to a confirmed cause.
  for (const node of nodes) {
    const parent = positions.get(node.id)?.parent;
    if (parent && !marked.has(parent.id)) marked.delete(node.id);
  }
  return <AgentCard title={title} className={cn("w-full", className)}>
    <div className="mb-3 flex flex-wrap gap-3 text-xs">
      <strong>{confirmed ? text("已定位根因", "Root cause found") : text("排查中", "Investigating")}</strong>
      <span>{nodes.length-1} {text("项假设", "hypotheses")}</span><span>{nodes.filter(n => n.state === "excluded").length} {labels.excluded}</span>
    </div>
    <div className="overflow-auto">
      <div className="relative mx-auto text-xs" style={{ width, height: levels.length*120-24 }}>
        <svg aria-hidden className="absolute size-full">
          {[...nodes].sort((a,b) => Number(marked.has(a.id))-Number(marked.has(b.id))).map(n => {
            const { x,depth,parent } = positions.get(n.id)!;
            if (!parent) return null;
            const from = positions.get(parent.id)!;
            return <path key={n.id} d={`M${from.x} ${depth*120-32} v20 H${x} v20`} fill="none" stroke="currentColor"
              strokeWidth={marked.has(n.id) ? 2 : 1} className={marked.has(n.id) ? "text-fg-red" : "text-fg-grey-300"} />;
          })}
        </svg>
        {nodes.map(n => {
          const { x, depth, parent } = positions.get(n.id)!;
          const row = levels[depth], index = row.indexOf(n);
          return <div key={n.id} className="absolute" style={{ left: x-70, top: depth*120+8 }}>
            <button type="button" aria-label={n.label} aria-expanded={active === n} ref={el => { if (el) refs.current.set(n.id,el); else refs.current.delete(n.id); }}
              className={cn("flex h-20 w-[140px] cursor-pointer flex-col justify-center gap-1 rounded-xl border border-fg-grey-200 bg-background px-2 text-left aria-expanded:ring-2 aria-expanded:ring-fg-blue",
                n.state === "checking" && "border-fg-blue-400", marked.has(n.id) && "border-fg-red-400")}
              onClick={() => select(active === n ? undefined : n.id)}
              onKeyDown={e => {
                if (e.key === "Escape") { select(undefined); return; }
                const target = e.key === "ArrowUp" ? parent : e.key === "ArrowDown" ? n.children?.[0] :
                  e.key === "ArrowLeft" ? row[index-1] : e.key === "ArrowRight" ? row[index+1] : e.key === "Home" ? root : undefined;
                if (target) { e.preventDefault(); refs.current.get(target.id)?.focus(); }
              }}>
              <strong className="max-w-full truncate">{n.label}</strong>
              {n.source && <span className="max-w-full truncate text-fg-grey-600">{n.source}</span>}
              <span className={cn("text-fg-grey-600", n.state === "checking" && "text-fg-blue", (n.state === "confirmed" || n.state === "failure") && "text-fg-red")}>{labels[n.state]}</span>
            </button>
            {n.operator && !!n.children?.length && <span className="absolute top-[90px] left-1/2 -translate-x-1/2 rounded bg-background px-1">{n.operator}</span>}
          </div>;
        })}
      </div>
    </div>
    {active && <div role="status" className="mt-3 space-y-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
      <strong>{active.label} · {labels[active.state]}</strong>
      <div>{active.state === "pending" || active.state === "checking" ? text("等待检查结果", "Awaiting results") : active.evidence ?? text("暂无证据", "No evidence")}</div>
    </div>}
  </AgentCard>;
}

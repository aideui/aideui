"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens. Static/selectable nodes, no drag engine.
 */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking } from "./agent-utils";
import { ChartSquareLinear, ListCheckLinear, TransferVerticalLinear } from "../../../icons";

export type AgentFlowKind = "trigger" | "action" | "condition";

export type AgentFlowNode = {
  id: string;
  kind: AgentFlowKind;
  title: string;
  body?: string;
  detail?: string;
  icon?: ReactNode;
  /** Terminal branch label. Put branch steps after the common sequence. */
  branch?: string;
  status?: "ready" | "running" | "passed" | "skipped";
  elapsed?: string;
  x?: number;
  y?: number;
};

export type AgentFlowEdge = {
  from: string;
  to: string;
  label?: string;
};

const KIND_LABEL: Record<AgentFlowKind, string> = {
  trigger: "Trigger",
  action: "Action",
  condition: "Condition",
};

const KIND_ICON = { trigger: ChartSquareLinear, action: ListCheckLinear, condition: TransferVerticalLinear };

export function AgentFlowchart({
  locale = "zh",
  title = locale === "zh" ? "工作流程" : "Workflow",
  nodes,
  edges = [],
  selectedId: controlledId,
  onSelect,
  kindLabels,
  selectedLabel = locale === "zh" ? "当前节点" : "Selected",
  nextLabel = locale === "zh" ? "下一步" : "Next",
  action,
  note,
  renderInsert,
  motion = "auto",
  className = "",
}: {
  title?: string;
  locale?: "zh" | "en";
  nodes: AgentFlowNode[];
  edges?: AgentFlowEdge[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  kindLabels?: Partial<Record<AgentFlowNode["kind"], string>>;
  selectedLabel?: string;
  nextLabel?: string;
  /** Optional controls alongside the workflow title. */
  action?: ReactNode;
  /** Optional run summary to display alongside the current selection. */
  note?: ReactNode;
  /** An insertion control between two steps or at the end of a branch. */
  renderInsert?: (after: AgentFlowNode, before?: AgentFlowNode) => ReactNode;
  motion?: MotionPreference;
  className?: string;
}) {
  const labels = locale === "zh" ? { trigger: "触发", action: "操作", condition: "条件" } : KIND_LABEL;
  const [uncontrolled, setUncontrolled] = useState(nodes[0]?.id);
  const canvas = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const reduced = useReducedMotion(motion);
  const selected = nodes.find(node => node.id === (controlledId ?? uncontrolled)) ?? nodes[0];
  const byId = new Map(nodes.map(node => [node.id, node]));
  const outgoing = edges.filter(edge => edge.from === selected?.id && byId.has(edge.to));

  const branches = [...new Set(nodes.flatMap(node => node.branch ? [node.branch] : []))];
  const fork = branches.length === 2;
  const main = fork ? nodes.filter(node => !node.branch) : nodes;
  const active = nodes.find(node => node.status === "running")?.id;
  const t = (zh: string, en: string) => locale === "zh" ? zh : en;

  useEffect(() => {
    const root = canvas.current;
    if (!root || !active) return;
    const card = buttons.current.get(active);
    if (!card || !root.scrollTo) return;
    const top = card.getBoundingClientRect().top - root.getBoundingClientRect().top;
    if (top < 16 || top + card.offsetHeight > root.clientHeight - 16) {
      root.scrollTo({ top: root.scrollTop + top - (root.clientHeight - card.offsetHeight) / 2, behavior: reduced ? "instant" : "smooth" });
    }
  }, [active, reduced]);

  function select(id: string, focus = false) {
    if (controlledId === undefined) setUncontrolled(id);
    if (focus) buttons.current.get(id)?.focus();
    onSelect?.(id);
  }

  function link(node: AgentFlowNode, next?: AgentFlowNode, start = false) {
    const connection = next && edges.find(edge => edge.from === node.id && edge.to === next.id);
    if (next && edges.length && !connection) return <div className="h-4" />;
    if (!next && !renderInsert) return null;
    const skipped = (start ? next : node)?.status === "skipped";
    return <div className={cn("relative mx-auto flex w-full max-w-64 items-center justify-center", start ? "h-7" : "h-12")}>
      <span aria-hidden className={cn("absolute inset-y-0 origin-top border-l border-foreground/35", skipped && "border-dashed", !reduced && "transition-[scale] duration-[420ms] delay-[165ms] starting:scale-y-0")} />
      {!start && <span aria-hidden className={cn("absolute -top-[3px] size-1.5 rounded-full border border-foreground/60 bg-background",!reduced && "transition-[opacity,scale] duration-300 delay-[125ms] starting:scale-50 starting:opacity-0")} />}
      {renderInsert && <span className="relative inline-flex">{renderInsert(node,next)}</span>}
      {connection?.label && !start && <span className="absolute left-[calc(50%+18px)] max-w-[calc(50%-18px)] truncate text-xs leading-[18px] text-foreground/55" title={connection.label}>{connection.label}</span>}
    </div>;
  }

  function steps(items: AgentFlowNode[], terminal: boolean) {
    return <ol className="mx-auto w-full max-w-64">
      {items.map((node, at) => {
        const index = nodes.indexOf(node);
        const Icon = KIND_ICON[node.kind];
        const kind = kindLabels?.[node.kind] ?? labels[node.kind];
        const skipped = node.status === "skipped";
        const passed = node.status === "passed";
        const running = node.status === "running";
        const status = skipped ? t("跳过","Skipped") : passed ? t("通过","Passed") : running ? t("运行中","Running") : kind;
        const titleText = [node.title,kind,node.detail,node.body].filter(Boolean).join(" · ");
        return <li key={node.id}>
          <div className={cn(!reduced && "transition-[opacity,translate,scale,filter] duration-[420ms] ease-[cubic-bezier(.32,.72,.24,1)] starting:translate-y-2 starting:scale-[.97] starting:opacity-0 starting:blur-[2px]")}>
            <button type="button" ref={el => { if (el) buttons.current.set(node.id,el); else buttons.current.delete(node.id); }}
              data-flow-node="" aria-pressed={node === selected} title={titleText} data-status={node.status} onClick={() => select(node.id)}
              onKeyDown={event => {
                if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
                const target = event.key === "ArrowDown" ? Math.min(nodes.length-1,index+1)
                  : event.key === "ArrowUp" ? Math.max(0,index-1)
                  : event.key === "Home" ? 0 : event.key === "End" ? nodes.length-1 : null;
                if (target === null) return;
                event.preventDefault();
                select(nodes[target].id,true);
              }}
              className={cn("flex w-full min-w-0 cursor-pointer flex-col gap-1.5 rounded-lg bg-background px-2.5 pt-2.5 pb-[9px] text-left shadow-xs ring-1 ring-foreground/[.08] hover:ring-foreground/35 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:ring-foreground/65", running && "bg-linear-to-b from-foreground/[.09] to-background",
                !reduced && "transition-[opacity,box-shadow] duration-200",skipped && "opacity-60 hover:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100")}>
              <span className="flex w-full min-w-0 items-center gap-2">
                <span aria-hidden className={cn("grid size-6 shrink-0 place-items-center rounded-[7px] ring-1 ring-inset ring-foreground/[.08]",node.kind === "trigger" && "bg-foreground text-background")}>{node.icon ?? <Icon size={14} />}</span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block truncate text-[13px] leading-4 font-medium text-foreground",labelTracking(node.title))}>{node.title}</span>
                  <span className="block truncate text-[11px] leading-[14px] text-foreground/55">{kind}{node.detail && ` · ${node.detail}`}</span>
                </span>
                {node.status && <span key={node.status} className={cn("inline-flex shrink-0 items-center gap-1 self-start rounded px-1.5 text-[11px] leading-[18px] font-medium",
                  passed ? "bg-fg-green-500/10 text-fg-green-700 dark:text-fg-green-400" : "bg-foreground/[.06] text-foreground/65",labelTracking(status),
                  !reduced && "transition-[opacity,scale,filter] duration-[320ms] starting:scale-85 starting:opacity-0 starting:blur-[1px]")}>
                  {passed && <svg aria-hidden viewBox="0 0 12 12" width="10" height="10" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M2 6l2.5 2.5L10 3"/></svg>}{status}
                </span>}
              </span>
              {node.body && <span className="block w-full text-xs leading-[17px] wrap-anywhere text-foreground/65">{node.body}</span>}
              {node.status && <span aria-hidden className="flex h-3.5 w-full items-center gap-2">
                <span className="h-[3px] flex-1 overflow-hidden rounded-sm bg-foreground/[.07]">
                  <span className={cn("block size-full origin-left rounded-sm bg-foreground/75",passed ? "scale-x-100" : running ? "scale-x-75" : "scale-x-0", !reduced && "transition-[scale,background-color] duration-[600ms,300ms]")} />
                </span>
                <span className="min-w-[22px] text-right text-[11px] leading-[14px] text-foreground/55 tabular-nums">{skipped ? "–" : passed && node.elapsed}</span>
              </span>}
            </button>
          </div>
          {(at < items.length - 1 || terminal) && link(node, items[at+1])}
        </li>;
      })}
    </ol>;
  }

  return (
    <section aria-label={title} data-motion={motion} className={cn("forge-surface-card @container w-full min-w-0 text-[13px] leading-5 text-foreground/90", className)}>
      <header className="mb-1 flex min-h-8 flex-wrap items-center justify-between gap-3">
        <h3 className="flex min-w-0 items-center gap-2 font-medium"><span className={cn("truncate",labelTracking(title))}>{title}</span>
          <span className="shrink-0 text-xs leading-5 font-normal text-foreground/55">{nodes.length} {locale === "zh" ? "步" : nodes.length === 1 ? "step" : "steps"}</span>
        </h3>
        {action}
      </header>
      <div ref={canvas} role="group" aria-label={t("流程步骤","Workflow steps")}
        className="[&:has([data-flow-node]:focus)_[data-flow-node]:not(:focus)]:opacity-50 [&_[data-flow-node]:focus]:shadow-md max-h-[420px] overflow-y-auto overscroll-contain px-4 pt-6 pb-7 [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,transparent,black_16px,black_calc(100%-16px),transparent)]">
        {steps(main,!fork)}
        {fork && <div className="relative mx-auto grid max-w-[568px] grid-cols-2 pt-9 @max-[560px]:grid-cols-1 @max-[560px]:gap-y-5">
          <span aria-hidden className="absolute top-0 left-1/2 h-[18px] border-l border-foreground/35" />
          <span aria-hidden className="absolute top-[18px] right-1/4 left-1/4 h-[18px] rounded-t-[10px] border-x border-t border-foreground/35 @max-[560px]:hidden" />
          {branches.map(branch => {
            const lane = nodes.filter(node => node.branch === branch);
            return <div key={branch} role="group" aria-label={branch} className="min-w-0 px-3.5 @max-[560px]:px-0">
              <div className="mx-auto w-fit max-w-full truncate rounded-full bg-foreground/[.06] px-[7px] text-[11px] leading-[18px] font-medium">{branch}</div>
              {!!main.length && link(main[main.length-1],lane[0],true)}
              {steps(lane,true)}
            </div>;
          })}
        </div>}
      </div>
      {selected && <footer className="mt-1 flex min-h-8 flex-wrap items-center gap-2 text-xs leading-5 text-foreground/60">
        <span aria-live="polite" className="min-w-0 flex-1 wrap-anywhere">{note ?? <>{selectedLabel} · {selected.title}</>}</span>
        {outgoing.map((edge,index) => <button key={index} type="button" title={edge.label}
          className="max-w-full cursor-pointer truncate rounded-md px-2 py-1 font-medium text-foreground hover:bg-foreground/5 focus-visible:outline-2"
          onClick={() => select(edge.to,true)}>{nextLabel} · {byId.get(edge.to)?.title} →</button>)}
      </footer>}
    </section>
  );
}

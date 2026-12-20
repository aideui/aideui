"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { AltArrowDownLinear, PlusLinear, StarsLinear } from "../../../icons";
import { AgentCard, Disclosure, DisclosurePanel, DisclosureTrigger, SoftBadge, iconAction, type AgentTone } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { Button } from "../button";
import { formatCost, formatDuration, formatTokens, pick, type AgentLocale } from "./agent-utils";

const popover = "forge-fade-up z-30 rounded-2xl bg-background p-4 shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200";

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-xs text-fg-grey-500">{label}</span>
      <span className="text-base font-semibold tabular-nums tracking-fg text-fg-black">{value}</span>
    </div>
  );
}

/* ───────────────────────── ContextUsage ───────────────────────── */

export type ContextSegmentKind = "system" | "tools" | "memory" | "files" | "chat" | "other";

export type ContextSegment = {
  id: string;
  label: string;
  tokens: number;
  kind?: ContextSegmentKind;
  /** Files and memories can be taken out of the context. */
  removable?: boolean;
};

export type ContextUsageProps = {
  segments: ContextSegment[];
  /** The model's context window in tokens. */
  limit: number;
  /** Spend so far in this conversation. */
  cost?: number;
  currency?: string;
  onRemove?: (id: string) => void;
  /** Summarise older turns to free room. */
  onCompact?: () => void;
  /** inline: a small ring for the composer toolbar that opens the breakdown. */
  variant?: "card" | "inline" | "matrix";
  /** Highlight the conversation during asynchronous compaction. */
  compacting?: boolean;
  model?: string;
  onNewChat?: () => void;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const KIND_COLOR: Record<ContextSegmentKind, string> = {
  system: "bg-fg-grey-400",
  tools: "bg-fg-green-400",
  memory: "bg-fg-cyan-400",
  files: "bg-fg-yellow-400",
  chat: "bg-accent",
  other: "bg-fg-grey-300",
};

const KIND_LABEL: Record<ContextSegmentKind, { zh: string; en: string }> = {
  system: { zh: "系统", en: "System" },
  tools: { zh: "工具", en: "Tools" },
  memory: { zh: "记忆", en: "Memory" },
  files: { zh: "文件", en: "Files" },
  chat: { zh: "对话", en: "Chat" },
  other: { zh: "其他", en: "Other" },
};

function usageTone(ratio: number): AgentTone {
  return ratio > 0.9 ? "red" : ratio > 0.7 ? "yellow" : "blue";
}

function ContextBody({ segments, limit, cost, currency, onRemove, onCompact, locale }: Omit<ContextUsageProps, "variant" | "className" | "size"> & { locale: AgentLocale }) {
  const used = segments.reduce((sum, segment) => sum + segment.tokens, 0);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-fg-grey-100" aria-hidden="true">
        {segments.map(segment => <span key={segment.id} className={cn("h-full border-r-2 border-background transition-[width] duration-500 last:border-r-0", KIND_COLOR[segment.kind ?? "other"])} style={{ width: `${(segment.tokens / Math.max(limit, used)) * 100}%` }} />)}
      </div>
      <ul className="flex flex-col gap-0.5">
        {segments.map(segment => (
          <li key={segment.id} className="group flex min-h-8 min-w-0 items-center gap-2.5 rounded-lg px-1.5 hover:bg-fg-grey-50">
            <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-[3px]", KIND_COLOR[segment.kind ?? "other"])} />
            <span className="min-w-0 flex-1 truncate text-sm text-fg-black">{segment.label}</span>
            <span className="shrink-0 text-xs text-fg-grey-500">{pick(locale, KIND_LABEL[segment.kind ?? "other"].zh, KIND_LABEL[segment.kind ?? "other"].en)}</span>
            <span className="w-12 shrink-0 text-right text-xs tabular-nums text-fg-grey-700">{formatTokens(segment.tokens)}</span>
            {onRemove && (segment.removable
              ? <button type="button" aria-label={pick(locale, `移出上下文：${segment.label}`, `Remove ${segment.label}`)} onClick={() => onRemove(segment.id)} className={cn(iconAction, "size-6 opacity-0 focus:opacity-100 group-hover:opacity-100")}><PlusLinear size={14} className="rotate-45" /></button>
              : <span className="size-6 shrink-0" />)}
          </li>
        ))}
      </ul>
      {(cost !== undefined || onCompact) && (
        <div className="flex items-center justify-between gap-3 border-t border-fg-grey-200 pt-3">
          {cost !== undefined ? <span className="text-xs text-fg-grey-500">{pick(locale, "本次对话花费", "Spent in this chat")} <span className="font-medium tabular-nums text-fg-black">{formatCost(cost, currency)}</span></span> : <span />}
          {onCompact && <Button size="sm" variant="tertiary" color="grey" onClick={onCompact}>{pick(locale, "压缩早期对话", "Compact")}</Button>}
        </div>
      )}
    </div>
  );
}

const matrixColor = { ...KIND_COLOR, system: "bg-fg-blue-500", tools: "bg-fg-cyan-400", files: "bg-fg-blue-300", chat: "bg-fg-violet-400", memory: "bg-fg-green-400" };

function ContextMatrix({ segments, limit, onCompact, onRemove, compacting, onNewChat, locale, cost, currency }: ContextUsageProps & { locale: AgentLocale }) {
  const [active, setActive] = useState<ContextSegmentKind>();
  const groups = (["system", "tools", "files", "chat", "memory", "other"] as const).map(kind => {
    const items = segments.filter(item => (item.kind ?? "other") === kind);
    return { kind, items, tokens: items.reduce((sum, item) => sum + item.tokens, 0) };
  }).filter(group => group.items.length);
  const used = groups.reduce((sum, group) => sum + group.tokens, 0);
  // Round cumulative boundaries so independent rounding never adds an extra cell.
  const cells = Array<ContextSegmentKind | null>(200).fill(null);
  let total = 0;
  let start = 0;
  for (const group of groups) {
    total += group.tokens;
    const end = Math.round(total * cells.length / Math.max(used, limit, 1));
    cells.fill(group.kind, start, end);
    start = end;
  }
  return (
    <div className="flex flex-col gap-3 text-sm text-fg-black">
      <div className="grid grid-cols-[repeat(40,minmax(0,1fr))] gap-px" aria-hidden="true">
        {cells.map((kind, index) => (
          <span key={index} className={cn("aspect-square rounded-[1px] motion-safe:transition-colors motion-safe:duration-300", kind ? matrixColor[kind] : "bg-fg-grey-100", active && active !== kind && "opacity-20", compacting && kind === "chat" && "motion-safe:animate-pulse")}
            style={{ transitionDelay: index * 2 + "ms", animationDelay: -index * 20 + "ms" }} />
        ))}
      </div>
      <ul>
        {groups.map(({ kind, items, tokens }) => {
          const label = pick(locale, KIND_LABEL[kind].zh, KIND_LABEL[kind].en);
          const row = <>
            <span className={cn("size-2 rounded-sm", matrixColor[kind])} />
            <span className="flex-1">{label}</span>
            {kind === "chat" && onCompact && <Button size="sm" variant="tertiary" color="grey" disabled={compacting} onClick={onCompact}>{compacting ? pick(locale, "压缩中", "Compacting") : pick(locale, "压缩", "Compact")}</Button>}
            <span className="text-xs tabular-nums text-fg-grey-700">{formatTokens(tokens)}</span>
          </>;
          const line = "flex min-h-9 items-center gap-2 rounded-lg px-1.5 hover:bg-fg-grey-50";
          return (
            <li key={kind} onMouseEnter={() => setActive(kind)} onMouseLeave={() => setActive(undefined)} onFocus={() => setActive(kind)} onBlur={() => setActive(undefined)}>
              {kind === "files" || items.some(item => item.removable) && kind !== "chat" ? (
                <details open className="group">
                  <summary className={cn(line, "cursor-pointer list-none")}>{row}<AltArrowDownLinear size={14} className="group-open:rotate-180" /></summary>
                  {items.map(item => (
                    <div key={item.id} className="flex min-h-8 items-center gap-2 pl-5 text-xs text-fg-grey-700">
                      <span className="min-w-0 flex-1 truncate" title={item.label}>{item.label}</span>
                      {formatTokens(item.tokens)}
                      {onRemove && item.removable && <button type="button" className={cn(iconAction, "size-7")} onClick={() => onRemove(item.id)} aria-label={pick(locale, `移出上下文：${item.label}`, `Remove ${item.label}`)}><PlusLinear size={14} className="rotate-45" /></button>}
                    </div>
                  ))}
                </details>
              ) : <div className={line}>{row}</div>}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fg-grey-200 pt-2 text-xs text-fg-grey-700">
        <span role="status">{pick(locale, "剩余", "Remaining")} {formatTokens(Math.max(0, limit - used))}</span>
        {cost !== undefined && <span>{formatCost(cost, currency)}</span>}
        {onNewChat && <Button variant="tertiary" size="sm" onClick={onNewChat}>{pick(locale, "新对话", "New chat")}</Button>}
      </div>
    </div>
  );
}

/** What fills the model's context: a bar by part, files you can take out, and compacting older turns. */
export function ContextUsage({ variant = "card", locale = "zh", size = "md", className, ...props }: ContextUsageProps) {
  const [open, setOpen] = useState(false);
  const used = props.segments.reduce((sum, segment) => sum + segment.tokens, 0);
  const ratio = Math.min(1, used / Math.max(1, props.limit));
  const percent = Math.round(ratio * 100);
  const summary = `${formatTokens(used)} / ${formatTokens(props.limit)}`;

  if (variant === "matrix") {
    return (
      <AgentCard size={size} className={className} title={pick(locale, "上下文窗口", "Context window")} subtitle={[props.model, summary].filter(Boolean).join(" · ")} action={<SoftBadge tone={usageTone(ratio)}>{percent}%</SoftBadge>}>
        <ContextMatrix {...props} locale={locale} />
      </AgentCard>
    );
  }

  if (variant === "card") {
    return (
      <AgentCard size={size} className={className} title={pick(locale, "上下文", "Context")} subtitle={summary} action={<SoftBadge tone={usageTone(ratio)}>{pick(locale, `已用 ${percent}%`, `${percent}% used`)}</SoftBadge>}>
        <ContextBody {...props} locale={locale} />
      </AgentCard>
    );
  }

  const tone = ratio > 0.9 ? "var(--fg-red)" : ratio > 0.7 ? "var(--fg-yellow-500)" : "var(--accent)";
  return (
    <div className={cn("relative inline-flex tracking-fg", className)}>
      <AnchoredPanel open={open} onOpenChange={setOpen} side="top" align="start" label={pick(locale, "上下文", "Context")} trigger={
      <button type="button" aria-label={pick(locale, `上下文已用 ${percent}%`, `Context ${percent}% used`)} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium tabular-nums text-fg-grey-700 hover:bg-fg-grey-100">
        <span aria-hidden="true" className="size-4 rounded-full" style={{ background: `conic-gradient(${tone} ${ratio * 360}deg, var(--fg-grey-200) 0deg)`, mask: "radial-gradient(circle, transparent 4.5px, black 5px)", WebkitMask: "radial-gradient(circle, transparent 4.5px, black 5px)" }} />
        {percent}%
      </button>}>
        <div className={cn(popover, "w-80 max-w-[calc(100vw-2rem)]")}>
          <div className="mb-3 flex items-baseline justify-between"><span className="text-sm font-medium text-fg-black">{pick(locale, "上下文", "Context")}</span><span className="text-xs tabular-nums text-fg-grey-500">{summary}</span></div>
          <ContextBody {...props} locale={locale} />
        </div>
      </AnchoredPanel>
    </div>
  );
}

/* ───────────────────────── TraceWaterfall ───────────────────────── */

export type TraceSpan = {
  id: string;
  name: string;
  kind: "llm" | "tool" | "agent" | "other";
  /** Milliseconds from the start of the run. */
  start: number;
  /** Milliseconds; omit while running. */
  duration?: number;
  depth?: number;
  tokens?: number;
  cost?: number;
  status?: "ok" | "error" | "running";
};

export type TraceWaterfallProps = {
  spans: TraceSpan[];
  /** Optional sliding time window in milliseconds. */
  windowMs?: number;
  /** Milliseconds since the start, for spans still running. */
  now?: number;
  selectedId?: string;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  currency?: string;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const SPAN_COLOR: Record<TraceSpan["kind"], string> = { llm: "bg-fg-green-400", tool: "bg-fg-cyan-400", agent: "bg-accent", other: "bg-fg-grey-400" };
const SPAN_LABEL: Record<TraceSpan["kind"], { zh: string; en: string }> = { llm: { zh: "模型", en: "LLM" }, tool: { zh: "工具", en: "Tool" }, agent: { zh: "子智能体", en: "Agent" }, other: { zh: "其他", en: "Other" } };

/** Where the time and money of a run go: every model call, tool call and sub-agent as a bar on one timeline. */
export function TraceWaterfall({ spans, windowMs, now, selectedId, onSelect, title, currency, locale = "zh", size = "md", className }: TraceWaterfallProps) {
  const end = (span: TraceSpan) => span.start + (span.duration ?? Math.max(0, (now ?? span.start) - span.start));
  const total = Math.max(1, now ?? 0, ...spans.map(end));
  const tokens = spans.reduce((sum, span) => sum + (span.tokens ?? 0), 0);
  const cost = spans.reduce((sum, span) => sum + (span.cost ?? 0), 0);
  const kinds = (Object.keys(SPAN_COLOR) as TraceSpan["kind"][]).filter(kind => spans.some(span => span.kind === kind));
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [offset, setOffset] = useState<number>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const depth = (span: TraceSpan) => Math.max(0, span.depth ?? 0);
  const duration = (span: TraceSpan) => Math.max(0, end(span) - span.start);
  const slowest = spans.reduce<TraceSpan | undefined>((best, span) => !best || duration(span) > duration(best) ? span : best, undefined);
  const width = windowMs && windowMs > 0 ? Math.min(windowMs, total) : total;
  const start = Math.max(0, Math.min(total - width, offset ?? total - width));
  const current = spans.find(span => span.id === selectedId);
  let hiddenBelow = Infinity;
  const visible = [];
  for (const [i, span] of spans.entries()) {
    if (depth(span) > hiddenBelow) continue;
    const parent = i + 1 < spans.length && depth(spans[i + 1]) > depth(span);
    const folded = parent && collapsed.includes(span.id);
    hiddenBelow = folded ? depth(span) : Infinity;
    visible.push({ span, parent, folded });
  }
  function toggle(id: string) {
    setCollapsed(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }
  return <AgentCard size={size} className={cn("@container", className)} title={title ?? text("调用耗时", "Trace")}
    action={spans.some(span => span.status === "running") && <SoftBadge tone="blue">{text("运行中", "Live")}</SoftBadge>}>
    <div className="grid grid-cols-1 gap-3">
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-fg-grey-50 p-3 @2xl:grid-cols-6">
        <Stat label={text("总耗时", "Total")} value={formatDuration(total, locale)} />
        <Stat label="Tokens" value={tokens ? formatTokens(tokens) : "—"} />
        <Stat label={text("花费", "Cost")} value={cost ? formatCost(cost, currency) : "—"} />
        <Stat label={text("模型", "LLM")} value={spans.filter(span => span.kind === "llm").length} />
        <Stat label={text("工具", "Tools")} value={spans.filter(span => span.kind === "tool").length} />
        <Stat label={text("错误", "Errors")} value={spans.filter(span => span.status === "error").length} />
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-fg-grey-700">{kinds.map(kind => <span key={kind} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-sm", SPAN_COLOR[kind])} />{pick(locale, SPAN_LABEL[kind].zh, SPAN_LABEL[kind].en)}</span>)}</div>
      {width < total && <div className="grid gap-1 text-xs">
        <div className="flex justify-between"><span>{formatDuration(start, locale)} – {formatDuration(start + width, locale)}</span>
          <button type="button" className="cursor-pointer text-fg-blue" onClick={() => setOffset(undefined)}>{text("跟随最新", "Latest")}</button>
        </div>
        <input type="range" className="w-full" min={0} max={total - width} value={start} aria-label={text("时间范围", "Time range")}
          onChange={e => setOffset(e.currentTarget.valueAsNumber)} />
      </div>}
      <ul>{visible.map(({ span, parent, folded }, i) => {
        const left = Math.max(0, (span.start - start) / width * 100);
        const right = Math.min(100, (end(span) - start) / width * 100);
        const running = span.status === "running" || span.duration === undefined;
        return <li key={span.id} className="forge-fade-up flex items-center gap-1">
          {parent ? <button type="button" aria-expanded={!folded} aria-label={text("子调用 ", "Children ") + span.name}
            onClick={() => toggle(span.id)} className="flex size-5 shrink-0 cursor-pointer items-center justify-center">
            <AltArrowDownLinear size={14} className={folded ? "-rotate-90" : undefined} /></button> : <span className="size-5 shrink-0" />}
          <button type="button" data-trace-row disabled={!onSelect} aria-pressed={selectedId === span.id} onClick={() => onSelect?.(span.id)}
            onKeyDown={e => {
              if (parent && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
                e.preventDefault();
                if (folded === (e.key === "ArrowRight")) toggle(span.id);
              }
              if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
              e.preventDefault();
              const next = e.key === "Home" ? 0 : e.key === "End" ? visible.length - 1 : i + (e.key === "ArrowDown" ? 1 : -1);
              e.currentTarget.closest("ul")?.querySelectorAll<HTMLButtonElement>("[data-trace-row]")[next]?.focus();
            }}
            className="grid min-w-0 flex-1 grid-cols-[1fr_auto] items-center gap-2 rounded-lg p-1.5 text-left text-xs enabled:cursor-pointer hover:bg-fg-grey-50 aria-pressed:bg-accent-soft @lg:grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto]">
            <span className={cn("min-w-0 truncate", span.status === "error" ? "text-fg-red" : "text-fg-black")} title={span.name} style={{ paddingLeft: Math.min(3, depth(span)) * 10 }}>
              {span.name}{slowest === span && <span className="ml-1 text-fg-blue">{text("最慢", "Slowest")}</span>}
            </span>
            <span className="relative col-span-full row-start-2 h-2.5 rounded-full bg-fg-grey-100 @lg:col-span-1 @lg:row-start-auto">
              {right > left && <span className={cn("absolute inset-y-0 rounded-full motion-safe:transition-[width,left] motion-safe:duration-300", span.status === "error" ? "bg-fg-red" : SPAN_COLOR[span.kind], running && "forge-pulse-dot")}
                style={{ left: left + "%", width: Math.min(100 - left, Math.max(.8, right - left)) + "%" }} />}
            </span>
            <span className="text-right tabular-nums text-fg-grey-700">{formatDuration(duration(span), locale)}{span.cost !== undefined && " · " + formatCost(span.cost, currency)}</span>
          </button>
        </li>;
      })}</ul>
      {current && <div role="status" className="grid gap-1 rounded-lg bg-fg-grey-50 p-3 text-xs">
        <strong className="break-all">{current.name} · {current.status === "error" ? text("失败", "Failed") : pick(locale, SPAN_LABEL[current.kind].zh, SPAN_LABEL[current.kind].en)}</strong>
        <span>{formatDuration(current.start, locale)} – {formatDuration(end(current), locale)} · {formatTokens(current.tokens ?? 0)} tokens · {current.cost === undefined ? "—" : formatCost(current.cost, currency)}</span>
      </div>}
    </div>
  </AgentCard>;
}

/* ───────────────────────── AgentTree ───────────────────────── */

export type TreeAgentStatus = "running" | "waiting" | "done" | "failed" | "idle";

export type TreeAgent = {
  id: string;
  name: string;
  role?: string;
  model?: string;
  detail?: string;
  status: TreeAgentStatus;
  /** What it is doing right now. */
  activity?: string;
  cost?: number;
  duration?: number;
  children?: TreeAgent[];
};

export type AgentTreeProps = {
  root: TreeAgent;
  layout?: "list" | "tree";
  onAction?: (agent: TreeAgent, action: "approve" | "reject" | "retry" | "dismiss") => void;
  selectedId?: string;
  onSelect?: (id: string) => void;
  currency?: string;
  locale?: AgentLocale;
  className?: string;
};

const TREE_STATUS: Record<TreeAgentStatus, { zh: string; en: string; tone: AgentTone }> = {
  running: { zh: "运行中", en: "Running", tone: "blue" },
  waiting: { zh: "等你", en: "Needs you", tone: "yellow" },
  done: { zh: "完成", en: "Done", tone: "green" },
  failed: { zh: "失败", en: "Failed", tone: "red" },
  idle: { zh: "待命", en: "Idle", tone: "grey" },
};

const branchCost = (agent: TreeAgent): number => (agent.cost ?? 0) + (agent.children ?? []).reduce((sum, child) => sum + branchCost(child), 0);

function TreeNode({ agent, root, selectedId, onSelect, currency, locale, onAction, layout }: Omit<AgentTreeProps, "root" | "locale"> & { agent: TreeAgent; root?: boolean; locale: AgentLocale }) {
  const [open, setOpen] = useState(false);
  const tree = layout === "tree";
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const actions = agent.status === "waiting" ? (["approve", "reject"] as const) : agent.status === "failed" ? (["retry", "dismiss"] as const) : [];
  const labels = { approve: text("批准", "Approve"), reject: text("拒绝", "Reject"), retry: text("重试", "Retry"), dismiss: text("忽略", "Dismiss") };
  const [folded, setFolded] = useState(false);
  const branch = useRef<HTMLLIElement>(null);
  useLayoutEffect(() => {
    const list = branch.current?.parentElement;
    if (!root || !tree || !list) return;
    list.scrollLeft = (list.scrollWidth - list.clientWidth) / 2;
  }, [root, tree, folded, agent.id]);
  const children = agent.children ?? [];
  const total = branchCost(agent);
  const selected = selectedId === agent.id;
  const trigger = (
    <button type="button" disabled={!onSelect && !onAction && !agent.detail} aria-pressed={selected} onClick={() => onSelect?.(agent.id)} className={cn("flex min-w-0 flex-1 items-center gap-3 text-left", tree && "flex-col items-start gap-1")}>
      <span className={cn("size-8 shrink-0 items-center justify-center rounded-xl", tree ? "hidden" : "flex", root ? "bg-accent text-accent-foreground" : "bg-accent-soft text-accent")}><StarsLinear size={16} /></span>
      <span className="flex min-w-0 max-w-full flex-1 flex-col">
        <span className="flex min-w-0 items-baseline gap-2"><span className="min-w-0 truncate text-sm font-medium text-fg-black">{agent.name}</span>{!tree && agent.role && <span className="hidden shrink-0 text-xs text-fg-grey-500 @[22rem]:inline">{agent.role}</span>}</span>
        {agent.model && <span className="truncate text-xs text-fg-grey-600">{agent.model}</span>}
        {agent.activity && <span key={agent.activity} className={cn("forge-fade-up truncate text-xs text-fg-grey-700", agent.status === "running" && "forge-text-shimmer")}>{agent.activity}</span>}
      </span>
      <span className={cn("flex shrink-0 flex-col items-end gap-0.5", tree && "items-start")}>
        <SoftBadge tone={TREE_STATUS[agent.status].tone}>{pick(locale, TREE_STATUS[agent.status].zh, TREE_STATUS[agent.status].en)}</SoftBadge>
        {(total > 0 || agent.duration !== undefined) && (
          <span className="text-xs tabular-nums text-fg-grey-500" title={children.length ? pick(locale, "含子智能体", "Including sub-agents") : undefined}>
            {[total > 0 ? formatCost(total, currency) : "", agent.duration !== undefined ? formatDuration(agent.duration, locale) : ""].filter(Boolean).join(" · ")}
          </span>
        )}
      </span>
    </button>
  );
  return (
    <li ref={branch} className={cn("relative flex flex-col", tree ? "items-center" : "@container", !root && !tree && "before:absolute before:-left-4 before:top-6 before:h-px before:w-4 before:bg-fg-grey-200")}>
      <Disclosure open={!folded} onOpenChange={next => setFolded(!next)} className="contents">
      <div className={cn("flex min-w-0 items-center gap-3 rounded-2xl bg-background px-3 py-2.5 outline outline-1 outline-offset-[-1px] transition-colors", tree && "relative w-[clamp(10rem,32cqw,12rem)] items-start", selected ? "outline-accent shadow-[0_0_0_3px_var(--accent-soft)]" : "outline-fg-grey-200 hover:outline-fg-grey-300")}>
        {agent.detail || onAction ? <AnchoredPanel label={agent.name} open={open} onOpenChange={setOpen} align="center" trigger={trigger}>
          <div className={cn(popover, "w-72 max-w-[calc(100vw-2rem)] space-y-2 text-sm")}>
            <strong>{agent.name}</strong>
            <p className="text-xs text-fg-grey-600">{[agent.model, agent.role, formatCost(total, currency), agent.duration !== undefined && formatDuration(agent.duration, locale)].filter(Boolean).join(" · ")}</p>
            <p>{agent.detail ?? agent.activity}</p>
            {onAction && <div className="flex gap-3">{actions.map(action => <button key={action} type="button"
              className={cn("cursor-pointer text-fg-blue", action === "reject" && "text-fg-red")}
              onClick={() => { setOpen(false); onAction(agent, action); }}>{labels[action]}</button>)}</div>}
          </div>
        </AnchoredPanel> : trigger}
        {children.length > 0 && (
          <DisclosureTrigger aria-label={folded ? pick(locale, "展开", "Expand") : pick(locale, "折叠", "Collapse")} className={iconAction}>
            <AltArrowDownLinear size={14} className={cn("transition-transform", folded && "-rotate-90")} />
          </DisclosureTrigger>
        )}
      </div>
      {children.length > 0 && (!tree || !folded) && (
        <DisclosurePanel motion={tree ? "none" : "auto"} className={tree ? "w-max px-1 pb-1" : undefined}>
        <ul className={tree ? "relative mt-4 flex gap-4 border-t border-fg-grey-300 pt-4 before:absolute before:-top-4 before:left-1/2 before:h-4 before:border-l before:border-fg-grey-300 [&>li]:before:absolute [&>li]:before:-top-4 [&>li]:before:h-4 [&>li]:before:border-l [&>li]:before:border-fg-grey-300" : "relative ml-7 flex flex-col gap-2 pl-4 pt-2 before:absolute before:bottom-6 before:left-0 before:top-0 before:w-px before:bg-fg-grey-200"}>
          {children.map(child => <TreeNode key={child.id} agent={child} selectedId={selectedId} onSelect={onSelect} onAction={onAction} layout={layout} currency={currency} locale={locale} />)}
        </ul>
        </DisclosurePanel>
      )}
      </Disclosure>
    </li>
  );
}

/** Who started whom: an orchestrator and its sub-agents as a live tree, with status, time and cost rolling up each branch. */
export function AgentTree({ root, selectedId, onSelect, onAction, layout, currency, locale = "zh", className }: AgentTreeProps) {
  return <ul aria-label={pick(locale, "智能体", "Agents")} className={cn("flex flex-col tracking-fg", layout === "tree" && "@container overflow-x-auto p-1 [&>li]:min-w-max", className)}><TreeNode root agent={root} selectedId={selectedId} onSelect={onSelect} onAction={onAction} layout={layout} currency={currency} locale={locale} /></ul>;
}

/* ───────────────────────── AgentLanes ───────────────────────── */

export type LaneBlock = {
  id: string;
  laneId: string;
  /** Id of the upstream block that handed this task over. */
  fromId?: string;
  title: string;
  /** Milliseconds from the start of the window. */
  start: number;
  /** Omit while it is still running; it then grows to `now`. */
  end?: number;
  status: "running" | "waiting" | "done" | "failed";
};

export type AgentLanesProps = {
  lanes: { id: string; name: string; model?: string; icon?: ReactNode }[];
  blocks: LaneBlock[];
  /** Milliseconds since the start of the window. */
  now: number;
  /** Optional fixed timeline window in milliseconds. */
  duration?: number;
  onDecision?: (id: string, approved: boolean) => void;
  onSelect?: (id: string) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

const LANE_STYLE: Record<LaneBlock["status"], string> = {
  running: "bg-accent-soft text-accent outline-accent",
  waiting: "bg-fg-yellow-50 text-fg-yellow-700 outline-fg-yellow-200",
  done: "bg-fg-grey-50 text-fg-grey-700 outline-fg-grey-200",
  failed: "bg-fg-red-50 text-fg-red outline-fg-red-200",
};

/** Where every agent is right now: one lane per agent, tasks as blocks growing into "now". */
export function AgentLanes({ lanes, blocks, now, duration, onDecision, onSelect, title, locale = "zh", size = "md", className }: AgentLanesProps) {
  const span = Math.max(1, duration ?? now, now, ...blocks.map(block => block.end ?? now));
  const position = (value: number) => `${(value / span) * 100}%`;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const detailed = !!duration || !!onDecision || blocks.some(b => b.fromId);
  const visible = detailed ? blocks.filter(block => block.start <= now) : blocks;
  const running = visible.filter(b => b.status === "running").length;
  const waiting = visible.filter(b => b.status === "waiting").length;
  const [review, setReview] = useState<string>();
  const request = visible.find(b => b.id === review && b.status === "waiting");
  const handoffs = visible.flatMap(target => {
    const source = visible.find(b => b.id === target.fromId);
    if (!source || source.end == null) return [];
    const i = lanes.findIndex(l => l.id === source.laneId);
    const j = lanes.findIndex(l => l.id === target.laneId);
    if (i < 0 || j < 0) return [];
    const x = source.end / span * 1000, u = target.start / span * 1000;
    const y = i * 56 + 24, v = j * 56 + 24;
    return [{ id: target.id, path: `M${x} ${y} C${(x+u)/2} ${y} ${(x+u)/2} ${v} ${u} ${v}` }];
  });
  return (
    <AgentCard size={size} className={className} title={title ?? t("协作时间线", "Timeline")}
      subtitle={detailed ? t(`${running} 项运行中 · ${waiting} 项待你确认`, `${running} running · ${waiting} need you`) : undefined}>
      <div className={cn(detailed && "overflow-x-auto")}>
        <div className={cn("relative flex flex-col gap-2", detailed && "min-w-[38rem]")}>
          {handoffs.length > 0 && <div className="pointer-events-none absolute right-0 left-[8.75rem] top-0 z-10" style={{ height: lanes.length * 56 }}>
            <svg aria-hidden className="size-full" viewBox={`0 0 1000 ${lanes.length * 56}`} preserveAspectRatio="none">
              {handoffs.map(edge => <path key={edge.id} d={edge.path} fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" className="text-fg-grey-600" />)}
            </svg>
          </div>}
          {lanes.map(lane => (
            <div key={lane.id} className="flex items-center gap-3">
              <span className={cn("flex shrink-0 items-center gap-2 text-sm font-medium text-fg-black", detailed ? "w-32" : "w-24")}>
                <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">{lane.icon ?? <StarsLinear size={12} />}</span>
                <span className="truncate">{lane.name}{lane.model && <span className="block text-xs text-fg-grey-800">{lane.model}</span>}</span>
              </span>
              <div className={cn("relative min-w-0 flex-1 rounded-lg bg-fg-grey-50", detailed ? "h-12" : "h-8")}>
                {visible.filter(block => block.laneId === lane.id).map(block => {
                  const actionable = block.status === "waiting" && !!onDecision;
                  return <button key={block.id} type="button" disabled={!onSelect && !actionable}
                    title={block.title} aria-expanded={actionable ? block.id === review : undefined}
                    onClick={() => actionable ? setReview(review === block.id ? undefined : block.id) : onSelect?.(block.id)}
                    className={cn("absolute inset-y-1 truncate rounded-md px-2 text-left text-xs font-medium outline outline-1 outline-offset-[-1px] transition-[width] duration-500", LANE_STYLE[block.status], detailed && block.status !== "failed" && "text-fg-black")}
                    style={{ left: position(block.start), width: detailed
                      ? `min(${position(span - block.start)}, max(1.5rem, ${position((block.end ?? now) - block.start)}))`
                      : `max(1.5rem, ${position((block.end ?? now) - block.start)})` }}>
                    {block.title}{actionable && t(" · 待确认", " · Review")}
                  </button>;
                })}
                <span aria-hidden="true" className="absolute -inset-y-1 w-px bg-fg-red" style={{ left: position(now) }} />
              </div>
            </div>
          ))}
          <div className={cn("relative flex justify-between text-xs tabular-nums text-fg-grey-800", detailed ? "ml-[8.75rem] pb-6" : "ml-[6.75rem]")}>
            <span>0</span><span>{formatDuration(span / 2, locale)}</span>
            <span className="text-fg-red">{detailed ? formatDuration(span, locale) : t("现在", "Now")}</span>
            {detailed && <span className={cn("absolute bottom-0 text-fg-red", now / span > .8 ? "-translate-x-full" : now / span > .2 && "-translate-x-1/2")} style={{ left: position(now) }}>{t("现在", "Now")} {formatDuration(now, locale)}</span>}
          </div>
        </div>
      </div>
      {request && onDecision && <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-fg-yellow-200 p-3 text-sm text-fg-black">
        <span className="mr-auto">{request.title}</span>
        {[false, true].map(ok => <button key={String(ok)} type="button" className={cn("rounded-lg px-3 py-2 text-xs", ok ? "bg-accent text-accent-foreground" : "bg-fg-grey-100")}
          onClick={() => { setReview(undefined); onDecision(request.id, ok); }}>{ok ? t("批准", "Approve") : t("驳回", "Reject")}</button>)}
      </div>}
    </AgentCard>
  );
}

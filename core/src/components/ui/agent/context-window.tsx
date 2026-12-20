"use client";

import { useState } from "react";
import { CloseCircleLinear } from "../../../icons";
import { AgentCard, SoftBadge, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatTokens, pick, type AgentLocale } from "./agent-utils";
import type { ContextSegment, ContextSegmentKind } from "./agent-observe";

export type ContextSlice = Omit<ContextSegment, "kind"> & {
  kind: ContextSegmentKind | "user" | "assistant" | "summary";
};

const fills = {
  system: "bg-fg-grey-400", tools: "bg-fg-yellow-400", memory: "bg-fg-green-400", files: "bg-fg-violet-400",
  chat: "bg-fg-blue-400", user: "bg-fg-red-300", assistant: "bg-fg-blue-400", summary: "bg-fg-green-400", other: "bg-fg-cyan-400",
};
const sum = (items: ContextSlice[]) => items.reduce((n, item) => n + item.tokens, 0);

export type ContextCompactionProps = {
  title: string;
  items: ContextSlice[];
  limit: number;
  /** Token count at which the host starts automatic compaction. */
  threshold: number;
  compacting?: boolean;
  onCompact?: () => void;
  locale?: AgentLocale;
  className?: string;
};

/** Token-weighted activity log. The host replaces compressed slices with a summary. */
export function ContextCompaction({ title, items, limit, threshold, compacting, onCompact, locale = "zh", className }: ContextCompactionProps) {
  const used = sum(items);
  const scale = Math.max(used, limit, 1);
  const percent = Math.round(used / Math.max(limit, 1) * 100);
  const free = formatTokens(Math.max(limit - used, 0));
  return (
    <AgentCard className={className} title={title} action={<SoftBadge tone={used >= threshold ? "yellow" : "grey"}>{percent}%</SoftBadge>}
      footer={<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-grey-700">
        <span role="status">{compacting ? pick(locale, "正在压缩…", "Compacting…") : pick(locale, `剩余 ${free}`, `${free} free`)}</span>
        {onCompact && <button type="button" className={rowAction} disabled={compacting || !used} onClick={onCompact}>{pick(locale, "立即压缩", "Compact now")}</button>}
      </div>}>
      <div className="relative flex h-2 rounded-full bg-fg-grey-100" aria-hidden="true">
        {items.map(item => <span key={item.id} className={cn("rounded-sm motion-safe:transition-[width]", fills[item.kind], compacting && item.kind !== "system" && item.kind !== "tools" && "motion-safe:animate-pulse")} style={{ width: item.tokens / scale * 100 + "%" }} />)}
        <span className="absolute -top-1 h-4 border-l border-fg-grey-700" style={{ left: Math.min(100, Math.max(0, threshold / scale * 100)) + "%" }} />
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-1 text-xs tabular-nums text-fg-grey-700">
        <span>{formatTokens(used)} / {formatTokens(limit)}</span>
        <span>{pick(locale, "自动压缩阈值", "Auto compact at")} {formatTokens(threshold)}</span>
      </div>
      <ol aria-busy={!!compacting} className="mt-4 max-h-64 space-y-2 overflow-y-auto text-sm text-fg-black">
        {items.map(item => (
          <li key={item.id} className={cn("grid grid-cols-[1fr_auto] items-center gap-3 overflow-hidden motion-safe:transition-all motion-safe:duration-700", compacting && item.kind !== "system" && item.kind !== "tools" ? "max-h-0 opacity-0" : "max-h-40 opacity-100")}>
            <div className="flex min-w-0 items-start gap-2">
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-sm", fills[item.kind])} />
              <span className="[overflow-wrap:anywhere]">{item.kind === "summary" && <strong>{pick(locale, "摘要 · ", "Summary · ")}</strong>}{item.label}</span>
            </div>
            <span className="text-xs tabular-nums text-fg-grey-700">{formatTokens(item.tokens)}</span>
          </li>
        ))}
      </ol>
    </AgentCard>
  );
}

export type ContextMapAgent = { id: string; name: string; limit: number; segments: ContextSegment[] };
export type ContextMapProps = {
  agents: ContextMapAgent[];
  value: string;
  onChange: (agentId: string) => void;
  onRemove?: (agentId: string, segmentId: string) => void;
  locale?: AgentLocale;
  className?: string;
};

const categories = {
  system: ["系统", "System", "bg-fg-grey-100"],
  tools: ["工具", "Tools", "bg-fg-cyan-100"],
  memory: ["记忆", "Memory", "bg-fg-violet-100"],
  files: ["文件", "Files", "bg-fg-blue-100"],
  chat: ["对话", "Chat", "bg-fg-green-100"],
  other: ["其他", "Other", "bg-fg-yellow-100"],
};
type Tile = { kind: ContextSegmentKind; tokens: number; items: ContextSegment[] };
type Rect = { x: number; y: number; width: number; height: number };

// Split at stable category boundaries so a growing conversation doesn't reshuffle the other tiles.
function partition(tiles: Tile[], box: Rect, horizontal = true): (Tile & Rect)[] {
  if (!tiles.length) return [];
  if (tiles.length === 1) return [{ ...tiles[0], ...box }];
  const split = Math.ceil(tiles.length / 2);
  const a = tiles.slice(0, split);
  const b = tiles.slice(split);
  const weight = (group: Tile[]) => group.reduce((n, tile) => n + tile.tokens, 0);
  const ratio = weight(a) / weight(tiles);
  const { x, y, width, height } = box;
  const first = horizontal ? { ...box, height: height * ratio } : { ...box, width: width * ratio };
  const second = horizontal ? { ...box, y: y + first.height, height: height - first.height } : { ...box, x: x + first.width, width: width - first.width };
  return [...partition(a, first, !horizontal), ...partition(b, second, !horizontal)];
}

/** A proportional treemap with transient previews and pinned detail rows. */
export function ContextMap({ agents, value, onChange, onRemove, locale = "zh", className }: ContextMapProps) {
  const [preview, setPreview] = useState<ContextSegmentKind>();
  const [pinned, setPinned] = useState<ContextSegmentKind>();
  const agent = agents.find(item => item.id === value);
  if (!agent) return null;
  const groups = (Object.keys(categories) as ContextSegmentKind[]).map(kind => {
    const items = agent.segments.filter(item => (item.kind ?? "other") === kind);
    return { kind, items, tokens: items.reduce((n, item) => n + item.tokens, 0) };
  }).filter(group => group.tokens > 0);
  const used = groups.reduce((n, group) => n + group.tokens, 0);
  const width = 100 * used / Math.max(used, agent.limit, 1);
  const tiles = partition(groups, { x: 0, y: 0, width, height: 100 });
  const label = (kind: ContextSegmentKind) => pick(locale, categories[kind][0], categories[kind][1]);
  const selected = groups.find(group => group.kind === (pinned ?? preview));
  const reset = () => { setPreview(undefined); setPinned(undefined); };
  const toggle = (kind: ContextSegmentKind) => {
    setPreview(undefined);
    setPinned(pinned === kind ? undefined : kind);
  };
  return (
    <AgentCard className={className} title={pick(locale, "上下文分布", "Context map")}
      subtitle={formatTokens(used) + " / " + formatTokens(agent.limit)}
      action={<select aria-label={pick(locale, "切换助手", "Switch agent")} className="max-w-32 rounded-lg bg-fg-grey-100 p-1.5 text-xs text-fg-black"
        value={value} onChange={event => { reset(); onChange(event.target.value); }}>
        {agents.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>}>
      <div className="relative h-56 overflow-hidden rounded-xl border border-fg-grey-200 bg-fg-grey-50"
        onMouseLeave={() => setPreview(undefined)} onBlur={() => setPreview(undefined)}>
        {tiles.map(tile => (
          <button key={tile.kind} type="button" className={cn("@container absolute overflow-hidden rounded-lg border border-background text-left text-xs text-fg-black motion-safe:transition-all motion-safe:duration-500", categories[tile.kind][2], selected?.kind === tile.kind && "ring-1 ring-inset ring-accent")}
            style={{ left: tile.x + "%", top: tile.y + "%", width: tile.width + "%", height: tile.height + "%" }}
            aria-label={label(tile.kind) + " " + formatTokens(tile.tokens)} aria-pressed={pinned === tile.kind}
            onMouseEnter={() => setPreview(tile.kind)} onFocus={() => setPreview(tile.kind)}
            onClick={() => toggle(tile.kind)}>
            {tile.height >= 11 && <span className="absolute inset-x-1 top-1 hidden truncate font-medium @min-[38px]:block">{label(tile.kind)}
              {tile.height >= 19 && <span className="hidden truncate font-normal @min-[48px]:block">{formatTokens(tile.tokens)}</span>}
            </span>}
          </button>
        ))}
        <div className="absolute inset-y-0 right-0 overflow-hidden bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--fg-grey-100)_5px_6px)] motion-safe:transition-[width] motion-safe:duration-500" style={{ width: 100 - width + "%" }} onMouseEnter={() => setPreview(undefined)}>
          <span className="m-2 block truncate text-xs text-fg-grey-700">{pick(locale, "可用", "Free")} {formatTokens(Math.max(0, agent.limit - used))}</span>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {tiles.map(tile => (
          <button key={tile.kind} type="button" aria-pressed={tile.kind === pinned} className="inline-flex min-h-8 items-center gap-1 rounded-lg px-1.5 text-xs tabular-nums text-fg-grey-900 hover:bg-fg-grey-100 aria-pressed:bg-fg-grey-100"
            onClick={() => toggle(tile.kind)}>
            <span className={cn("size-2 rounded-sm", fills[tile.kind])} />{label(tile.kind)} · {formatTokens(tile.tokens)}
          </button>
        ))}
      </div>
      {selected ? <div className="mt-3 space-y-1 text-xs text-fg-black">
        <div className="flex items-center justify-between"><strong>{label(selected.kind)} · {formatTokens(selected.tokens)}</strong>
          {pinned && <button type="button" aria-label={pick(locale, "关闭详情", "Close details")} className={iconAction} onClick={reset}><CloseCircleLinear size={16} /></button>}</div>
        <ul className="max-h-32 overflow-y-auto">{selected.items.map(item => (
          <li key={item.id} className="flex min-h-7 items-center gap-2">
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.label}</span>
            <span className="tabular-nums text-fg-grey-700">{formatTokens(item.tokens)}</span>
            {pinned && item.removable && onRemove && <button type="button" className={rowAction} onClick={() => {
              if (selected.items.length === 1) reset();
              onRemove(agent.id, item.id);
            }}>{pick(locale, "移出", "Remove")}</button>}
          </li>
        ))}</ul>
      </div> : <p className="mt-3 text-xs text-fg-grey-700">{pick(locale, "悬停预览，点击区块展开详情。", "Hover to preview or select a tile for details.")}</p>}
    </AgentCard>
  );
}

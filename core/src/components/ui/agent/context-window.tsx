"use client";

import { useState, useRef, useEffect, useId } from "react";
import { AgentMark } from "./agent-mark";
import { CodeLinear, DocumentTextLinear, FileTextLinear, CloseCircleLinear, MagniferLinear, PlayBoldDuotone, WidgetLinear, SettingsBoldDuotone } from "../../../icons";
import { iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { formatTokens, labelTracking, pick, type AgentLocale } from "./agent-utils";
import type { ContextSegment, ContextSegmentKind } from "./agent-observe";

type ToolAction = "search" | "read" | "run";
export type ContextSlice = Omit<ContextSegment, "kind"> & {
  kind: ContextSegmentKind | "user" | "assistant" | "summary" | "tool";
  apps?: string[];
  appActions?: ToolAction[];
  action?: ToolAction;
  before?: number;
  count?: number;
};

const fills = {
  system: "bg-fg-grey-400", tools: "bg-fg-yellow-400", memory: "bg-fg-green-400", files: "bg-fg-violet-400",
  tool: "bg-fg-cyan-500", chat: "bg-fg-black", user: "bg-fg-red-300", assistant: "bg-fg-black", summary: "bg-fg-green-400", other: "bg-fg-cyan-400",
};
const sumTokens = (items: { tokens: number }[]) => items.reduce((n, item) => n + item.tokens, 0);
const toolIcons = { search: MagniferLinear, read: FileTextLinear, run: PlayBoldDuotone };

function SliceIcon({ item }: { item: ContextSlice }) {
  if (item.kind === "user") return <span className="grid size-3.5 grid-cols-3 gap-[1.5px]">
    {Array.from({ length: 9 }, (_, i) => <i key={i} className="rounded-[0.5px] bg-current" />)}
  </span>;
  if (item.kind === "assistant") return <AgentMark className="size-3.5" />;
  if (item.kind === "files" && /\.tsx?$/i.test(item.label)) return <span className="relative">
    <FileTextLinear size={16} />
    <span className="absolute bottom-0 left-1 bg-background text-[7px] leading-2 font-semibold text-fg-violet-700">TS</span>
  </span>;
  const Icon = item.action ? toolIcons[item.action] : item.kind === "tools" ? WidgetLinear : item.kind === "tool" ? CodeLinear : item.kind === "system" ? SettingsBoldDuotone : item.kind === "files" ? FileTextLinear : DocumentTextLinear;
  return <Icon size={16} />;
}

export type ContextCompactionProps = {
  title: string;
  items: ContextSlice[];
  limit: number;
  /** Token count at which the host starts automatic compaction. */
  threshold: number;
  compacting?: boolean | string[];
  model?: string;
  rows?: number;
  motion?: "auto" | "none";
  onReplay?: () => void;
  onCompact?: () => void;
  locale?: AgentLocale;
  className?: string;
};

/** Token-weighted activity log. The host replaces compressed slices with a summary. */
export function ContextCompaction({ title, model, items, limit, threshold, rows = 7, motion = "auto", compacting, onCompact, onReplay, locale = "zh", className }: ContextCompactionProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const animate = motion !== "none";
  const sheen = animate && "motion-safe:bg-linear-to-r motion-safe:from-transparent motion-safe:via-fg-black/10 motion-safe:to-transparent motion-safe:bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_1300ms_ease-in-out_infinite]";
  const log = useRef<HTMLOListElement>(null);
  const follow = useRef(true);
  const [cursor, setCursor] = useState<string>();
  const [hover, setHover] = useState<string>();
  const [pin, setPin] = useState<string>();
  const current = items.find(item => item.id === cursor) ?? items[0];
  const pinned = items.find(item => item.id === pin);
  const active = pinned ?? items.find(item => item.id === hover);
  const detailsId = useId();
  const [showAbove, setShowAbove] = useState(false);
  function placeDetails(button: HTMLElement) {
    const bounds = log.current?.getBoundingClientRect();
    if (bounds) setShowAbove(button.getBoundingClientRect().top + 16 > bounds.top + bounds.height / 2);
  }
  const busy = Array.isArray(compacting) ? compacting.length > 0 : !!compacting;
  const shrinking = (entry: ContextSlice) => Array.isArray(compacting) ? compacting.includes(entry.id) : busy && !["system", "tools"].includes(entry.kind);
  const used = sumTokens(items);
  const scale = Math.max(used, limit, 1);
  const percent = Math.round(used / Math.max(limit, 1) * 100);
  const displayTokens = (count: number) => formatTokens(count >= 100000 ? Math.round(count / 1000) * 1000 : count);
  const free = displayTokens(Math.max(limit - used, 0));
  const latest = items.at(-1)?.id;
  useEffect(() => {
    if (animate && log.current && follow.current && !log.current.contains(document.activeElement)) log.current.scrollTop = log.current.scrollHeight;
  }, [latest, animate]);
  const legend = { user: t("你","You"), assistant: t("助手","Agent"), tool: t("工具","Tools"), files: t("文件","Files"), summary: t("摘要","Summary") };
  const kinds = { ...legend, system: t("系统","System"), tools: t("工具定义","Tool definitions"), memory: t("记忆","Memory"), chat: t("对话","Chat"), other: t("其他","Other") };
  const action = onReplay ? t("重新演示", "Replay") : t("立即压缩", "Compact now");
  return <section aria-label={title} data-motion={motion} className={cn("w-full max-w-[460px] rounded-[10px] bg-background px-4 pt-3.5 pb-1.5 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200", className)}>
    <div className="flex h-5 items-center gap-2 font-medium">
      <h3 title={title} className={cn("truncate", labelTracking(title))}>{title}</h3>
      {model && <span title={model} className="truncate rounded-md bg-fg-grey-100 px-1.5 text-xs leading-5 text-fg-grey-700">{model}</span>}
      <span className={cn("ml-auto flex shrink-0 items-center gap-2 text-xs leading-4 tabular-nums", animate && "motion-safe:transition-colors motion-safe:duration-200", used >= threshold && "text-fg-red")}>
        {(busy || used >= threshold) && <span className={cn("flex items-center gap-1", animate && "motion-safe:animate-[forge-tabs-content-in_240ms_ease_both]")}>
          {busy && <AgentMark className={cn(animate && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />}
          {busy ? t(`压缩中 · ${items.filter(shrinking).length} 条`, `Compacting ${items.filter(shrinking).length}`) : t("接近上限", "Near the limit")}
        </span>}
        {percent}%
      </span>
    </div>
    <div role="meter" aria-label={t("上下文用量", "Context usage")} aria-valuemin={0} aria-valuemax={scale} aria-valuenow={used} aria-valuetext={used + " / " + limit + " tokens"}
      className="relative mt-3 flex h-4 items-center">
      <div className="flex h-2 w-full overflow-hidden rounded-[3px] bg-fg-grey-100">
        {items.map(item => <span key={item.id} className={cn("relative shrink-0", fills[item.kind],
          animate && "motion-safe:animate-[forge-recap-draw_700ms_cubic-bezier(0.32,0.72,0.24,1)_both] motion-safe:transition-opacity motion-safe:duration-[160ms]",
          active && active !== item && "opacity-35")} style={{ width: item.tokens / scale * 100 + "%" }}>
          <span className={cn("absolute inset-0 overflow-hidden border-r border-background", shrinking(item) && sheen)} />
        </span>)}
      </div>
      <span className="absolute inset-y-0 border-l border-dashed border-fg-yellow-600" style={{ left: Math.min(100, Math.max(0, threshold / scale * 100)) + "%" }} />
    </div>
    <div className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs leading-4 text-fg-grey-600 tabular-nums">
      <span><strong className="font-medium text-fg-black">{displayTokens(used)}</strong> / {displayTokens(limit)}</span>
      <span role="status">{busy && <span className="sr-only">{t("正在压缩…", "Compacting…")}</span>}{t(`剩余 ${free}`, `${free} free`)} · {t("压缩阈值", "Compacts at")} {formatTokens(threshold)}</span>
    </div>
    <div className="relative mt-2.5">
      <ol ref={log} aria-busy={busy} aria-label={t("上下文记录", "Context entries")} className="-mx-2 overflow-y-auto overscroll-contain py-1.5 [scrollbar-width:thin]" style={{ height: Math.max(1, rows) * 32 }}
        onScroll={e => {
          const el = e.currentTarget;
          follow.current = el.scrollTop + el.clientHeight >= el.scrollHeight - 12;
          const trigger = el.querySelector<HTMLElement>("[aria-controls]");
          if (trigger) {
            const rect = trigger.getBoundingClientRect();
            const bounds = el.getBoundingClientRect();
            if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) {
              setPin(undefined);
              setHover(undefined);
            } else placeDetails(trigger);
          }
        }}
        onMouseLeave={() => setHover(undefined)} onBlur={() => setHover(undefined)}>
        {items.map((item, i) => {
          const details = item.kind === "summary" || !!item.apps?.length;
          const muted = item.kind === "system" || item.kind === "tools" || shrinking(item);
          return <li key={item.id} className={cn(animate && "motion-safe:animate-[forge-review-in_320ms_cubic-bezier(0.32,0.72,0.24,1)_both]")}>
            <button type="button" tabIndex={item === current ? 0 : -1} aria-label={kinds[item.kind] + " · " + item.label + " · " + item.tokens}
              aria-expanded={details ? active === item : undefined}
              aria-controls={details && active === item ? detailsId : undefined}
              className={cn("flex h-8 w-full items-center gap-2 rounded-md px-2 text-left focus-visible:-outline-offset-2", active === item && "bg-fg-grey-100", details && "cursor-pointer", animate && "motion-safe:transition-colors motion-safe:duration-[160ms]", shrinking(item) && sheen)}
              onMouseEnter={e => { if (!pinned) placeDetails(e.currentTarget); setHover(item.id); }}
              onFocus={e => { if (!pinned) placeDetails(e.currentTarget); setCursor(item.id); setHover(item.id); }}
              onClick={e => { if (details) { placeDetails(e.currentTarget); setPin(pin === item.id ? undefined : item.id); setHover(undefined); } }}
              onKeyDown={e => {
                if (details && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  if (!e.repeat) e.currentTarget.click();
                  return;
                }
                if (e.key === "Escape") { setPin(undefined); setHover(undefined); return; }
                const next = { ArrowUp: i-1, ArrowDown: i+1, Home: 0, End: items.length-1 }[e.key];
                if (next === undefined) return;
                e.preventDefault();
                setPin(undefined);
                log.current?.querySelectorAll("button")[Math.max(0, Math.min(next, items.length-1))]?.focus();
              }}>
              <span aria-hidden className={cn("flex h-5 w-4 shrink-0 items-center justify-center", item.kind === "tools" ? "text-fg-yellow-700" : item.kind === "tool" ? "text-fg-cyan-700" : item.kind === "assistant" || item.kind === "user" ? "text-fg-black" : "text-fg-grey-700")}>
                <SliceIcon item={item} />
              </span>
              <span title={item.label} className={cn("truncate", muted && "text-fg-grey-700", animate && "motion-safe:transition-colors motion-safe:duration-200", labelTracking(item.label))}>{item.kind === "summary" && <strong>{t("摘要 · ", "Summary · ")}</strong>}{item.label}</span>
              {item.kind === "summary" && item.count !== undefined && item.before !== undefined && <span className="shrink-0 text-xs text-fg-grey-600 tabular-nums">
                {item.count} {t("条", "entries")} · −{displayTokens(Math.max(0, item.before - item.tokens))}
              </span>}
              {item.apps && <span aria-hidden className="ml-2 flex shrink-0 items-center text-xs text-fg-grey-700">{item.apps.slice(0,3).map((app, index) => {
                const action = item.appActions?.[index];
                const AppIcon = action && toolIcons[action];
                return <span key={app} className="-mr-0.5 grid size-[18px] place-items-center rounded bg-fg-grey-100 ring-1 ring-background">{AppIcon ? <AppIcon size={13} /> : app.slice(0,1)}</span>;
              })}{item.apps.length > 3 && <span className="ml-1">+{item.apps.length-3}</span>}</span>}
              <span className="ml-auto min-w-10 shrink-0 text-right text-xs text-fg-grey-600 tabular-nums">{formatTokens(item.tokens)}</span>
            </button>
          </li>;
        })}
      </ol>
      {active && (active.kind === "summary" || !!active.apps?.length) && <div key={active.id} id={detailsId}
        role="region" aria-label={kinds[active.kind]} tabIndex={pin === active.id ? 0 : undefined}
        onKeyDown={e => {
          if (e.key !== "Escape") return;
          e.stopPropagation();
          log.current?.querySelector<HTMLElement>("[aria-controls]")?.focus();
          setPin(undefined);
          setHover(undefined);
        }}
        className={cn("absolute left-0 z-10 max-h-[max(96px,50%)] w-full max-w-[300px] overflow-y-auto overscroll-contain rounded-lg bg-background p-3 text-xs leading-5 wrap-anywhere shadow-md ring-1 ring-fg-grey-200", pin !== active.id && "pointer-events-none", showAbove ? "top-0" : "bottom-0")}>
        {active.apps?.length ? <>
          <div className="mb-2 flex justify-between gap-2 font-medium">
            {active.label}<span className="text-fg-grey-700">{formatTokens(active.tokens)} tokens</span>
          </div>
          <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
            {active.apps.map((app, index) => {
              const action = active.appActions?.[index];
              const Icon = action ? toolIcons[action] : WidgetLinear;
              return <li key={app} className="flex items-start gap-1.5">
                <span aria-hidden className="mt-0.5 shrink-0 text-fg-grey-700"><Icon size={15} /></span>{app}
              </li>;
            })}
          </ul>
        </> : active.label}
        {active.before !== undefined && <p className="text-fg-grey-700">{active.count} {t("条记录", "entries")} · {formatTokens(active.before)} → {formatTokens(active.tokens)}</p>}
      </div>}
    </div>
    <div className="mt-1.5 flex min-h-[41px] flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-fg-grey-100 pt-2 pb-1">
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs leading-4 text-fg-grey-600">{(Object.keys(legend) as (keyof typeof legend)[]).map(kind =>
        <span key={kind} className={cn("flex items-center gap-1", labelTracking(legend[kind]))}><i className={cn("size-2 rounded-[2px]", fills[kind])} />{legend[kind]}</span>)}</div>
      {(onCompact || onReplay) && <button type="button" className={cn("ml-auto h-7 cursor-pointer rounded-md bg-background px-2.5 font-medium shadow-sm ring-1 ring-fg-grey-200 enabled:hover:bg-fg-grey-100 enabled:active:bg-fg-grey-200 disabled:cursor-default disabled:opacity-50", labelTracking(action), animate && "motion-safe:transition-colors motion-safe:duration-[160ms]")} disabled={busy || (!onReplay && (!used || items.every(item => item.kind === "system" || item.kind === "tools")))} onClick={() => {
          setPin(undefined);
          setHover(undefined);
          if (onReplay) {
            follow.current = true;
            setCursor(undefined);
            onReplay();
          } else onCompact?.();
        }}>
        {action}</button>}
    </div>
  </section>;
}

export type ContextMapAgent = { id: string; name: string; limit: number; segments: ContextSegment[]; before?: ContextSegment[] };
export type ContextMapProps = {
  agents: ContextMapAgent[];
  value: string;
  onChange: (agentId: string) => void;
  individual?: boolean;
  compacting?: boolean;
  onCompact?: () => void;
  onReset?: () => void;
  onRemove?: (agentId: string, segmentId: string) => void;
  locale?: AgentLocale;
  className?: string;
};

const categories = {
  system: ["系统", "System", "bg-fg-grey-100 text-fg-grey-800"],
  tools: ["工具", "Tools", "bg-fg-cyan-500/10 text-fg-cyan-900 dark:bg-fg-cyan-500/15 dark:text-fg-cyan-300"],
  memory: ["记忆", "Memory", "bg-fg-violet-500/[.08] text-fg-violet-700 dark:bg-fg-violet-500/20 dark:text-fg-violet-300"],
  files: ["文件", "Files", "bg-fg-blue-500/[.08] text-fg-blue-700 dark:bg-fg-blue-500/20 dark:text-fg-blue-300"],
  chat: ["对话", "Chat", "bg-fg-violet-500/[.08] text-fg-violet-700 dark:bg-fg-violet-500/20 dark:text-fg-violet-300"],
  other: ["其他", "Other", "bg-fg-yellow-500/10 text-fg-yellow-900 dark:bg-fg-yellow-500/15 dark:text-fg-yellow-300"],
};
type Tile = { key: string; name: string; kind: ContextSegmentKind; tokens: number; items: ContextSegment[] };
type Rect = { x: number; y: number; width: number; height: number };

// Keep source order, splitting each rectangle as close to half its weight as possible.
function partition(tiles: Tile[], box: Rect, aspect: number): (Tile & Rect)[] {
  if (!tiles.length) return [];
  if (tiles.length === 1) return [{ ...tiles[0], ...box }];
  const total = sumTokens(tiles);
  let split = 1;
  let left = tiles[0].tokens;
  while (split < tiles.length - 1) {
    const next = left + tiles[split].tokens;
    if (Math.abs(next - total / 2) >= Math.abs(left - total / 2)) break;
    left = next;
    split++;
  }
  const a = tiles.slice(0, split);
  const b = tiles.slice(split);
  const ratio = left / total;
  const { x, y, width, height } = box;
  const horizontal = width * aspect < height;
  const first = horizontal ? { ...box, height: height * ratio } : { ...box, width: width * ratio };
  const second = horizontal ? { ...box, y: y + first.height, height: height - first.height } : { ...box, x: x + first.width, width: width - first.width };
  return [...partition(a, first, aspect), ...partition(b, second, aspect)];
}

const mapTokens = (tokens: number) => formatTokens(Number(tokens.toPrecision(3))).replace("K", "k");

/** A proportional treemap with transient previews and pinned detail rows. */
export function ContextMap({ agents, value, onChange, onRemove, onCompact, onReset, individual, compacting, locale = "zh", className }: ContextMapProps) {
  const [preview, setPreview] = useState<string>();
  const [pinned, setPinned] = useState<string>();
  const [beforeId, setBeforeId] = useState<string>();
  const agent = agents.find(item => item.id === value);
  const plot = useRef<HTMLDivElement>(null);
  const [aspect, setAspect] = useState(670 / 270);
  useEffect(() => {
    if (!plot.current) return;
    const observer = new ResizeObserver(([{ contentRect }]) => {
      if (contentRect.height) setAspect(contentRect.width / contentRect.height);
    });
    observer.observe(plot.current);
    return () => observer.disconnect();
  }, [agent?.id]);
  if (!agent) return null;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const label = (kind: ContextSegmentKind) => t(categories[kind][0], categories[kind][1]);
  const before = beforeId === value && !!agent.before;
  const segments = before ? agent.before! : agent.segments;
  const groups: Tile[] = (individual ? segments.map(item => ({
    kind: item.kind ?? "other", name: item.label, key: item.id, items: [item], tokens: item.tokens,
  })) : (Object.keys(categories) as ContextSegmentKind[]).map(kind => {
    const items = segments.filter(item => (item.kind ?? "other") === kind);
    return { kind, name: label(kind), key: kind, items, tokens: sumTokens(items) };
  })).filter(group => group.tokens > 0);
  const used = sumTokens(groups);
  const width = 100 * used / Math.max(used, agent.limit, 1);
  const free: Tile = { key: "", kind: "other", name: t("可用", "Free"), tokens: agent.limit - used, items: [] };
  const layout = partition(free.tokens > 0 ? [...groups, free] : groups, { x: 0, y: 0, width: 100, height: 100 }, aspect);
  const tiles = layout.filter(tile => tile.items.length);
  const remaining = layout.find(tile => !tile.items.length);
  const key = (tile: Tile) => agent.id + ":" + tile.key;
  const selected = groups.find(tile => key(tile) === pinned) ?? groups.find(tile => key(tile) === preview);
  const reset = () => { setPreview(undefined); setPinned(undefined); };
  const toggle = (tile: Tile) => {
    setPreview(undefined);
    setPinned(pinned === key(tile) ? undefined : key(tile));
  };
  const button = cn("cursor-pointer rounded-md px-1.5 leading-5 hover:bg-fg-grey-100 aria-pressed:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]", locale === "zh" && "tracking-[.04em]");
  return <section aria-label={t("上下文分布", "Context map")} className={cn("w-full max-w-[680px] text-xs text-fg-black", className)}
    onKeyDown={event => { if (event.key === "Escape") reset(); }}>
    <div className="flex min-h-5 flex-wrap items-center gap-x-2 gap-y-1">
      <span className="flex items-center gap-2 text-[13px] font-medium">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current"><rect x="2" y="2" width="7" height="12" rx="1.5"/><rect x="10" y="2" width="4" height="6" rx="1.5" opacity=".65"/><rect x="10" y="9" width="4" height="5" rx="1.5" opacity=".35"/></svg>
        <span className={labelTracking(t("上下文", "Context"))}>{t("上下文", "Context")}</span>
      </span>
      <div className="relative -my-1 flex h-7 max-w-full items-center gap-[7px] rounded-lg bg-background pr-1.5 pl-2 text-[13px] text-fg-grey-800 shadow-sm ring-1 ring-fg-grey-200 focus-within:outline focus-within:outline-offset-2 hover:shadow-md motion-safe:transition-shadow motion-safe:duration-[160ms]">
        <AgentMark className="size-3.5 text-fg-black" />
        <span className={cn("truncate", labelTracking(agent.name))}>{agent.name}</span>
        <span className="rounded bg-fg-grey-100 px-1.5 text-[11px] leading-[18px]">{mapTokens(agent.limit)}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 shrink-0 fill-none stroke-current"><path d="m3 4.5 3 3 3-3" strokeWidth="1.5" /></svg>
        <select aria-label={t("切换助手", "Switch agent")} className="absolute inset-0 size-full cursor-pointer opacity-0"
          value={value} onChange={event => { reset(); setBeforeId(undefined); onChange(event.target.value); }}>
          {agents.map(item => <option key={item.id} value={item.id}>{item.name} · {mapTokens(item.limit)}</option>)}
        </select>
      </div>
      {compacting && !agent.before && <span role="status" className={cn("inline-flex items-center gap-1.5 rounded-md bg-fg-grey-100 px-2 text-[11.5px] leading-5 motion-safe:animate-[forge-ledger-fade_240ms_ease-out]", labelTracking(t("压缩中", "Compacting")))}>
        <i aria-hidden className="size-2.5 rounded-full border border-current/20 border-t-current motion-safe:animate-spin motion-safe:[animation-duration:800ms]" />
        {t("压缩中", "Compacting")}
      </span>}
      {agent.before && <div className="inline-flex rounded-md ring-1 ring-fg-grey-200">{[true,false].map(old =>
        <button key={String(old)} type="button" className={button} aria-pressed={old === before} onClick={() => { reset(); setBeforeId(old ? value : undefined); }}>
          {old ? t("压缩前", "Before") : t("压缩后", "After")}</button>)}</div>}
      <span className="ml-auto text-fg-grey-700 tabular-nums"><strong className={cn("font-medium text-fg-black", compacting && "forge-text-shimmer [animation-duration:1100ms]")}>{mapTokens(used)}</strong> / {mapTokens(agent.limit)}
        <span className={cn("ml-2 inline-block rounded-md px-1.5 text-[11.5px] leading-5 font-medium motion-safe:transition-colors motion-safe:duration-300", width >= 90 ? "bg-fg-red-50 text-fg-red-700" : "bg-fg-black/[.05]")}>{Math.round(width)}%</span></span>
    </div>
    <div className="relative mt-4 h-[280px] rounded-[10px] bg-background p-[5px] shadow-sm ring-1 ring-fg-grey-200">
      <div ref={plot} className="relative h-full" onMouseLeave={() => setPreview(undefined)} onBlur={() => setPreview(undefined)}>
        {tiles.map(tile => <button key={key(tile)} type="button"
          className="@container absolute cursor-pointer overflow-hidden rounded-md text-left motion-safe:transition-[top,left,width,height,opacity] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] motion-safe:starting:opacity-0 focus-visible:outline-2 focus-visible:z-10 focus-visible:-outline-offset-2"
          style={{ left: tile.x + "%", top: tile.y + "%", width: tile.width + "%", height: tile.height + "%" }}
          aria-label={tile.name + " " + formatTokens(tile.tokens)} aria-pressed={pinned === key(tile)}
          onMouseEnter={() => setPreview(key(tile))} onFocus={() => setPreview(key(tile))} onClick={() => toggle(tile)}>
          {/* Keep the hit area proportional. Only the visible fill has a gutter. */}
          <span className={cn("absolute inset-0 right-[3px] overflow-hidden rounded-md border border-current/20",
            tile.y + tile.height < 99.99 && "bottom-[3px]", categories[tile.kind][2],
            selected?.key === tile.key && "ring-1 ring-current ring-inset")}>
            {tile.height >= 9 && <span className="absolute inset-x-0.5 top-1 hidden text-center font-medium @min-[42px]:block @min-[70px]:inset-x-2 @min-[70px]:top-1.5 @min-[70px]:text-left">
              <span className={cn("block truncate @min-[70px]:hidden",labelTracking(label(tile.kind)))}>{label(tile.kind)}</span>
              <span className={cn("hidden truncate @min-[70px]:block",labelTracking(tile.name))}>{tile.name}</span>
              {tile.height >= 16 && <span className="block truncate text-[11.5px] font-normal tabular-nums opacity-80">{mapTokens(tile.tokens)}{individual && <span className="hidden @min-[126px]:inline"> · {label(tile.kind)}</span>}</span>}
            </span>}
          </span>
        </button>)}
        {remaining && <button type="button" aria-label={t("可用", "Free") + " " + formatTokens(agent.limit-used)} onClick={reset}
          className="@container absolute cursor-pointer overflow-hidden rounded-lg border border-dashed border-fg-grey-200 bg-[repeating-linear-gradient(135deg,transparent_0_5px,var(--fg-grey-100)_5px_6px)] text-left focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-[top,left,width,height] motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]"
          style={{ left: remaining.x + "%", top: remaining.y + "%", width: remaining.width + "%", height: remaining.height + "%" }} onMouseEnter={() => setPreview(undefined)}>
          <span className="absolute inset-x-0.5 top-1.5 hidden text-center text-fg-grey-700 @min-[42px]:block @min-[70px]:inset-x-2 @min-[70px]:text-left"><span className={labelTracking(remaining.name)}>{remaining.name}</span><br />{mapTokens(remaining.tokens)}</span>
        </button>}
      </div>
      {selected && <div className={cn("absolute right-2 bottom-2 left-2 z-10 mx-auto max-w-xs rounded-lg bg-background p-3 shadow-lg motion-safe:animate-[forge-ledger-fade_240ms_ease-out] ring-1 ring-fg-grey-200", !pinned && "pointer-events-none")}>
        <div className="flex items-center justify-between"><strong>{label(selected.kind)} · {formatTokens(selected.tokens)}</strong>
          {pinned && <button type="button" aria-label={t("关闭详情", "Close details")} className={iconAction} onClick={reset}><CloseCircleLinear size={16} /></button>}</div>
        <ul className="max-h-32 overflow-y-auto">{selected.items.map(item => (
          <li key={item.id} className="flex min-h-7 items-center gap-2">
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.label}</span>
            <span className="tabular-nums text-fg-grey-700">{formatTokens(item.tokens)}</span>
            {pinned && !before && item.removable && onRemove && <button type="button" className={cn(rowAction, labelTracking(t("移出", "Remove")))} onClick={() => {
              if (selected.items.length === 1) reset();
              onRemove(agent.id, item.id);
            }}>{t("移出", "Remove")}</button>}
          </li>
        ))}</ul>
      </div>}
    </div>
    <div className="mt-1.5 flex min-h-5 flex-wrap items-center justify-between gap-x-1 text-fg-grey-700">
      <span key={agent.id + String(!!agent.before) + String(before)} role="status" className="leading-[18px] motion-safe:animate-[forge-comment-in_340ms_cubic-bezier(.32,.72,.24,1)_both]">{agent.before
        ? t("压缩记录", "Compaction") + " · " + formatTokens(sumTokens(agent.before)) + " → " + formatTokens(sumTokens(agent.segments))
        : t("压缩后可对比前后变化", "Not compacted yet")}</span>
      <div className="flex">
        {!before && !compacting && onCompact && <button type="button" className={button} onClick={() => { reset(); onCompact(); }}>{t("压缩旧对话", "Compact chat")}</button>}
        {onReset && <button type="button" className={button} onClick={() => { reset(); setBeforeId(undefined); onReset(); }}>{t("重置示例", "Reset")}</button>}
      </div>
    </div>
    {!individual && <div className="mt-2 flex flex-wrap gap-1">{tiles.map(tile => <button key={tile.key} type="button" aria-pressed={key(tile) === pinned}
      className={cn(button,"inline-flex items-center gap-1")} onClick={() => toggle(tile)}>
      <span className={cn("size-2 rounded-sm", fills[tile.kind])} />{tile.name} · {formatTokens(tile.tokens)}
    </button>)}</div>}
  </section>;
}

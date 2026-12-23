"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { InfoCircleLinear, MagniferLinear, AltArrowLeftLinear, AltArrowRightLinear, DocumentTextBoldDuotone, FolderWithFilesBoldDuotone, ListCheckLinear, WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { ContextMenu } from "../dropdown-menu";
import { Modal } from "../modal";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type FinderEntry = {
  id: string;
  name: string;
  tokens: number;
  cost?: number;
  model?: string;
  /** Fraction from 0 to 1 when completion is known. */
  progress?: number;
  status: "done" | "running" | "failed" | "paused";
} & ({ kind: "agent"; children: FinderEntry[] } | { kind: "call"; input: string; output: string });

export type AgentFinderProps = {
  title: string;
  entries: FinderEntry[];
  onAction?: (entry: FinderEntry, action: "pause" | "restart" | "retry" | "remove") => void;
  description?: string;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function flatten(entries: FinderEntry[]): FinderEntry[] {
  return entries.flatMap(entry => entry.kind === "agent" ? [entry, ...flatten(entry.children)] : [entry]);
}

const stamps = ["345678", "02357", "012678", "02468", "01235", "012345"];
function Folder({ large, running, variant = 0 }: { large?: boolean; running?: boolean; variant?: number }) {
  const id = useId();
  return <svg aria-hidden viewBox="0 0 64 52" className={large ? "h-[68px] w-[76px]" : "h-[54px] w-14"}>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor="var(--fg-grey-200)" /><stop offset="1" stopColor="var(--fg-grey-400)" />
    </linearGradient></defs>
    <path d="M1 8Q1 2 7 2H21L27 8H57Q63 8 63 14V43Q63 50 57 50H7Q1 50 1 43Z" fill="var(--fg-grey-700)" />
    <rect x="3" y="11" width="58" height="34" rx="3" fill="var(--background)" />
    <rect x="1" y="13" width="62" height="37" rx="5" fill={`url(#${id})`} />
    <g fill="var(--fg-grey-800)" opacity=".82">
      {Array.from(stamps[variant % stamps.length], Number).map(i => <rect key={i} x={24+(i%3)*6} y={24+Math.floor(i/3)*6} width="4" height="4" rx="1"
        className={running ? "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]" : undefined} style={{ animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms" }} />)}
    </g>
  </svg>;
}

const tool = "grid size-7 shrink-0 place-items-center rounded-md focus-visible:outline-2 aria-pressed:bg-background aria-pressed:shadow-xs enabled:cursor-pointer enabled:hover:bg-fg-grey-100 disabled:opacity-40";

type Point = [number, number];
type PositionMap = Record<string, Point>;
type IconBox = { key: string; x: number; y: number; w: number; h: number };
const overlaps = (a: IconBox, b: IconBox) => Math.abs(a.x + a.w/2 - b.x - b.w/2) < (a.w+b.w)/2 - .5 &&
  Math.abs(a.y + a.h/2 - b.y - b.h/2) < (a.h+b.h)/2 - .5;

function iconBoxes(area: HTMLElement) {
  const bounds = area.getBoundingClientRect();
  return Array.from(area.querySelectorAll<HTMLElement>("[data-finder-item]"), item => {
    const rect = item.getBoundingClientRect();
    return { key: item.dataset.finderItem!, x: rect.left-bounds.left+area.scrollLeft, y: rect.top-bounds.top+area.scrollTop, w: rect.width, h: rect.height };
  });
}

// Reserve the release point first. Neighbours take the closest clear edge or vacated slot.
function arrange(boxes: IconBox[], key: string, dx: number, dy: number, width: number, height: number, positions: PositionMap) {
  const source = boxes.find(box => box.key === key);
  if (!source) return positions;
  const target = { ...source, x: Math.max(0, Math.min(width-source.w, source.x+dx)), y: Math.max(0, Math.min(height-source.h, source.y+dy)) };
  const others = boxes.filter(box => box !== source);
  const fixed = [target, ...others.filter(box => !overlaps(box, target))];
  const next = { ...positions };
  const place = (box: IconBox, at: IconBox) => {
    const [x,y] = positions[box.key] ?? [0,0];
    next[box.key] = [x+at.x-box.x, y+at.y-box.y];
  };
  place(source, target);
  for (const box of others.filter(box => overlaps(box, target))) {
    const candidates = fixed.flatMap(item => [
      { x: item.x-box.w-4, y: box.y }, { x: item.x+item.w+4, y: box.y },
      { x: box.x, y: item.y-box.h-4 }, { x: box.x, y: item.y+item.h+4 },
    ]);
    const distance = (p: { x:number; y:number }) => Math.hypot(box.x-p.x, box.y-p.y);
    const free = [source,...candidates.sort((a,b) => distance(a)-distance(b))].map(({x,y}) => ({ ...box,x,y }))
      .find(p => p.x >= 0 && p.y >= 0 && p.x+box.w <= width+.5 && p.y+box.h <= height+.5 && !fixed.some(item => overlaps(item,p)));
    if (!free) return positions;
    fixed.push(free);
    place(box,free);
  }
  return next;
}

export function AgentFinder({ title, entries, onAction, description, locale = "zh", motion = "auto", className }: AgentFinderProps) {
  const [history, setHistory] = useState({ paths: [[]] as string[][], index: 0 });
  const [query, search] = useState("");
  const [list, toggle] = useState(false);
  const [positions, move] = useState<PositionMap>({});
  const drag = useRef<{ node: HTMLButtonElement; x: number; y: number; boxes: IconBox[]; dx: number; dy: number } | null>(null);
  const suppressClick = useRef(false);
  const [notice, report] = useState("");
  const areaRef = useRef<HTMLDivElement>(null);
  const [info, setInfo] = useState(false);
  const [focusId, focus] = useState<string>();
  const [look, preview] = useState<string>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const path = history.paths[history.index];
  const crumbs: FinderEntry[] = [];
  let items = entries;
  for (const id of path) {
    const folder = items.find(entry => entry.id === id);
    if (folder?.kind !== "agent") break;
    crumbs.push(folder);
    items = folder.children;
  }
  const all = flatten(items);
  const calls = all.filter(entry => entry.kind === "call");
  const current = crumbs.at(-1);
  const term = query.trim().toLocaleLowerCase();
  const visible = items.filter(item => item.name.toLocaleLowerCase().includes(term))
    .sort((a,b) => Number(b.kind === "agent") - Number(a.kind === "agent"));
  const file = items.find(entry => entry.id === look);
  const status = (e: FinderEntry) => e.status === "paused" ? t("已暂停", "Paused") : e.status === "running" ? t("运行中", "Running") : e.status === "failed" ? t("失败", "Failed") : t("完成", "Done");
  function visit(next: string[] | number) {
    focus(undefined);
    search("");
    if (areaRef.current?.contains(document.activeElement)) {
      requestAnimationFrame(() => {
        const area = areaRef.current;
        (area?.querySelector<HTMLButtonElement>("[data-finder-item]") ?? area)?.focus();
      });
    }
    preview(undefined);
    if (typeof next === "number") setHistory({ ...history, index: next });
    else setHistory({ paths: [...history.paths.slice(0, history.index + 1), next], index: history.index + 1 });
  }
  const running = visible.filter(e => e.status === "running").length;
  const totalCost = all.reduce((n,e) => n+(e.cost ?? 0),current?.cost ?? 0);
  const summary = [
    [t("助手", "Agents"), all.length - calls.length],
    [t("工具调用", "Tool calls"), calls.length],
    [t("失败调用", "Failed calls"), calls.filter(c => c.status === "failed").length],
    ["Tokens", all.reduce((sum, e) => sum + e.tokens, current?.tokens ?? 0)],
  ] as const;
  const name = current?.name ?? title;
  const subtitle = current ? status(current) : description;
  const activeCount = items.filter(entry => entry.status === "running").length;
  const animate = motion !== "none";
  const details = <div className="min-w-0 text-xs leading-[18px] wrap-anywhere">
    <div className="mb-3.5 flex justify-center pt-2"><Folder large running={animate && activeCount > 0} /></div>
    <div className="text-center">
      <p className={cn("text-[15px] leading-5 font-medium", labelTracking(name))}>{name}</p>
      <p className="mt-0.5 text-fg-grey-700 tabular-nums">{items.length} {t("项","items")} · {activeCount} {t("运行中","running")}</p>
      {subtitle && <p className={cn("mt-1.5 text-pretty text-fg-grey-700",labelTracking(subtitle))}>{subtitle}</p>}
    </div>
    <h5 className={cn("mt-3.5 border-b border-fg-grey-200 pb-1.5 font-medium",locale === "zh" && "tracking-[0.04em]")}>{t("本次运行","This run")}</h5>
    <dl className="divide-y divide-fg-grey-200 text-fg-grey-700">
      {summary.map(([label,count],i) => <div key={label} className="flex justify-between gap-2 py-[3px]">
        <dt className={labelTracking(label)}>{label}</dt>
        <dd className={cn("flex items-center gap-1 text-right tabular-nums",i === 2 && count > 0 ? "text-fg-red" : "text-fg-black")}>
          {i === 2 && count > 0 && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-current" />}{count.toLocaleString(locale)}
        </dd>
      </div>)}
      {totalCost > 0 && <div className="flex justify-between gap-2 py-[3px]"><dt className={labelTracking(t("费用","Cost"))}>{t("费用","Cost")}</dt><dd className="text-right text-fg-black tabular-nums">${totalCost.toFixed(2)}</dd></div>}
    </dl>
  </div>;
  function finishDrag(commit: boolean) {
    const area = areaRef.current;
    const data = drag.current;
    if (!area || !data) return;
    drag.current = null;
    const { node, boxes, dx, dy } = data;
    node.style.translate = "";
    node.style.zIndex = "";
    if (commit && (dx || dy)) {
      const key = node.dataset.finderItem!;
      const next = arrange(boxes, key, dx, dy, area.clientWidth, area.scrollHeight, positions);
      // Commit the pointer position before restoring transitions for keyboard moves and neighbours.
      const [x,y] = next[key] ?? [0,0];
      node.style.transform = `translate(${x}px,${y}px)`;
      node.getBoundingClientRect();
      move(next);
    }
    node.style.transitionProperty = "";
  }
  const arrangement = JSON.stringify([path,visible.map(item => item.id)]);
  useLayoutEffect(() => {
    const area = areaRef.current;
    if (!area) return;
    // The nested item already handles Shift+F10. Keep only one tab stop in the grid.
    for (const trigger of area.querySelectorAll<HTMLElement>('[role="group"]')) trigger.tabIndex = -1;
    if (list || typeof ResizeObserver === "undefined") return;
    let width = area.clientWidth;
    const observer = new ResizeObserver(() => {
      if (width === area.clientWidth) return;
      width = area.clientWidth;
      const boxes = iconBoxes(area);
      move(prev => {
        if (!boxes.some(box => prev[box.key])) return prev;
        const next = { ...prev };
        const placed = boxes.filter(box => !prev[box.key]);
        for (const box of boxes.filter(box => prev[box.key])) {
          const adjusted = { ...box, x: Math.max(0, Math.min(box.x, width-box.w)), y: Math.max(0, box.y) };
          if (placed.some(item => overlaps(item, adjusted))) {
            for (const item of boxes) delete next[item.key];
            break;
          }
          next[box.key] = [prev[box.key][0]+adjusted.x-box.x, prev[box.key][1]+adjusted.y-box.y];
          placed.push(adjusted);
        }
        return next;
      });
    });
    observer.observe(area);
    return () => observer.disconnect();
  },[arrangement,list]);
  const active = visible.find(e => e.id === focusId) ?? visible[0];
  return <section data-motion={motion} aria-label={title} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[804px] overflow-hidden rounded-[14px] bg-background text-[13px] leading-[18px] text-fg-black shadow-xs ring-1 ring-fg-grey-200",className)}
    onKeyDown={event => {
      if (event.defaultPrevented || event.target instanceof HTMLInputElement || !event.currentTarget.contains(event.target as Node)) return;
      const command = event.metaKey || event.ctrlKey;
      if (command && event.key === "[" && history.index) { event.preventDefault(); visit(history.index-1); }
      if (command && event.key === "]" && history.index+1 < history.paths.length) { event.preventDefault(); visit(history.index+1); }
      if ((event.key === "Backspace" || (command && event.key === "ArrowUp")) && crumbs.length) { event.preventDefault(); visit(path.slice(0,-1)); }
    }}>
    <header className="flex min-h-[52px] flex-wrap items-center gap-x-1.5 gap-y-1 border-b border-fg-grey-200 pr-3 pl-2.5 py-[5px]">
      <div className="flex shrink-0 gap-0.5">
        <button type="button" className={tool} disabled={!history.index} aria-label={t("后退","Back")} onClick={() => visit(history.index-1)}><AltArrowLeftLinear size={14} /></button>
        <button type="button" className={tool} disabled={history.index === history.paths.length-1} aria-label={t("前进","Forward")} onClick={() => visit(history.index+1)}><AltArrowRightLinear size={14} /></button>
      </div>
      <div className="mr-auto min-w-0 flex-1 px-1">
        <h4 title={name} className={cn("text-[15px] leading-5 font-medium wrap-anywhere @min-[540px]:truncate",labelTracking(name))}>{name}</h4>
        {subtitle && <p title={subtitle} className={cn("mt-0.5 hidden truncate text-xs leading-[18px] text-fg-grey-700 @min-[540px]:block",labelTracking(subtitle))}>{subtitle}</p>}
      </div>
      <button type="button" className={cn(tool,"@min-[800px]:hidden")} aria-label={t("运行信息","Get Info")} onClick={() => setInfo(true)}><InfoCircleLinear size={16} /></button>
      <div role="group" aria-label={t("视图","View")} className="flex shrink-0 gap-0.5 rounded-[7px] bg-foreground/[0.05] p-0.5 [&>button]:h-6 [&>button]:w-[30px] [&>button]:rounded-[5px]">
        <button type="button" className={tool} aria-pressed={!list} aria-label={t("图标视图","Icons")} onClick={() => toggle(false)}><WidgetLinear size={14} /></button>
        <button type="button" className={tool} aria-pressed={list} aria-label={t("列表视图","List")} onClick={() => toggle(true)}><ListCheckLinear size={14} /></button>
      </div>
      {subtitle && <p className={cn("w-full px-1 text-xs leading-[18px] text-fg-grey-700 wrap-anywhere @min-[540px]:hidden",labelTracking(subtitle))}>{subtitle}</p>}
      <label className="flex h-7 w-full items-center gap-1.5 rounded-[7px] bg-foreground/[0.05] px-[9px] focus-within:ring-1 focus-within:ring-fg-grey-400 motion-safe:transition-colors motion-safe:duration-[160ms] @min-[540px]:ml-1 @min-[540px]:w-[170px]">
        <MagniferLinear aria-hidden size={14} /><input type="search" className="min-w-0 flex-1 bg-transparent text-[13px] leading-[18px] outline-none"
          aria-label={t("搜索当前目录","Search folder")} placeholder={t("搜索","Search")} value={query} onChange={e => search(e.target.value)} />
      </label>
    </header>
    <div className="grid h-[362px] @min-[800px]:grid-cols-[minmax(0,1fr)_220px]">
      <div ref={areaRef} key={JSON.stringify(path)} tabIndex={-1} role="group" aria-label={name}
        className={cn("grid min-h-0 min-w-0 content-start overflow-auto overscroll-contain p-3 focus-visible:outline-2 focus-visible:-outline-offset-2",
          animate && "motion-safe:transition-[opacity,scale] motion-safe:duration-[260ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] motion-safe:starting:scale-[.985] motion-safe:starting:opacity-0",
          list ? "grid-cols-1" : "grid-cols-2 gap-x-1.5 gap-y-5 pt-6 @min-[276px]:grid-cols-3 @min-[420px]:grid-cols-4 @min-[540px]:grid-cols-5 @min-[540px]:px-5")}
        onFocus={event => { if (event.target !== event.currentTarget && event.target.getAttribute("role") === "group") event.target.querySelector<HTMLButtonElement>("button")?.focus(); }}>
        {list && <div className="sticky top-0 z-10 flex items-center gap-1 border-b border-fg-grey-200 bg-background px-2 pb-1.5 text-xs leading-[18px] font-medium text-fg-grey-700">
          <span className="mr-auto pl-[37px]">{t("名称","Name")}</span><span className="w-20 text-left">{t("状态","Status")}</span>
          <span className="hidden w-28 @min-[640px]:block">{t("模型","Model")}</span>
          <span className="hidden w-24 text-right @min-[420px]:block">Tokens</span>
        </div>}
        {!visible.length && <p className="col-span-full p-4 text-fg-grey-800">{t("没有匹配项", "No matches")}</p>}
        {visible.map((entry,index) => {
          const folder = entry.kind === "agent";
          const Icon = folder ? FolderWithFilesBoldDuotone : DocumentTextBoldDuotone;
          const open = () => folder ? visit([...crumbs.map(c => c.id), entry.id]) : preview(entry.id);
          const key = JSON.stringify([path, term, entry.id]);
          const [x, y] = positions[key] ?? [0, 0];
          return <ContextMenu key={entry.id} motion={motion} accent="black" areaClassName="min-w-0" areaLabel={entry.name}
            onOpenChange={opened => { if (opened) { suppressClick.current = true; finishDrag(false); } }} items={[
            { label: t("打开", "Open"), onSelect: open },
            { label: t("信息", "Info"), onSelect: () => preview(entry.id) },
            ...(folder ? [] : [{ label: t("复制请求", "Copy request"), onSelect: async () => {
              try { await navigator.clipboard.writeText(entry.input); report(t("已复制请求", "Request copied")); }
              catch { report(t("无法复制，请从信息卡手动复制", "Copy from the info card")); }
            } }]),
            ...(onAction ? [
              { label: t("暂停", "Pause"), disabled: entry.status !== "running", onSelect: () => onAction(entry, "pause") },
              { label: t("重启", "Restart"), onSelect: () => onAction(entry, "restart") },
              { label: t("重试", "Retry"), disabled: entry.status !== "failed", onSelect: () => onAction(entry, "retry") },
              { label: t("移除", "Remove"), onSelect: () => onAction(entry, "remove") },
            ] : []),
          ]}>
          <button type="button" title={entry.name} draggable={false} data-finder-item={key} tabIndex={active === entry ? 0 : -1} onFocus={() => focus(entry.id)}
            aria-keyshortcuts="Space Shift+F10 ContextMenu" aria-label={folder ? [entry.name,status(entry),entry.children.length + t(" 项"," items")].join(", ") : undefined}
            style={{ width: "100%", transitionDelay: list || !animate ? undefined : `0ms,${Math.min(index,10)*24}ms,${Math.min(index,10)*24}ms`, transform: list ? undefined : `translate(${x}px,${y}px)` }}
            onPointerDown={e => {
              suppressClick.current = false;
              const area = areaRef.current;
              if (!area || list || e.button !== 0 || e.pointerType === "touch") return;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              drag.current = { node:e.currentTarget, x:e.clientX, y:e.clientY, dx:0, dy:0, boxes:iconBoxes(area) };
            }}
            onPointerMove={e => {
              const data = drag.current, area = areaRef.current;
              if (!area || !data || data.node !== e.currentTarget) return;
              const box = data.boxes.find(item => item.key === key);
              if (!box || (!suppressClick.current && Math.hypot(e.clientX-data.x,e.clientY-data.y) < 5)) return;
              suppressClick.current = true;
              data.dx = Math.max(-box.x, Math.min(area.clientWidth-box.w-box.x, e.clientX-data.x));
              data.dy = Math.max(-box.y, Math.min(area.scrollHeight-box.h-box.y, e.clientY-data.y));
              data.node.style.transitionProperty = "none";
              data.node.style.translate = `${data.dx}px ${data.dy}px`;
              data.node.style.zIndex = "1";
            }}
            onPointerUp={() => finishDrag(true)}
            onLostPointerCapture={() => finishDrag(false)}
            onPointerCancel={() => finishDrag(false)}
            onKeyDown={e => {
              if (e.key === "Escape") { finishDrag(false); return; }
              if (e.key === "Enter") suppressClick.current = false;
              if (e.key === " ") { e.preventDefault(); preview(entry.id); return; }
              if (e.ctrlKey || e.metaKey) return;
              if (list && e.key === "ArrowRight" && folder) { e.preventDefault(); open(); return; }
              if (list && e.key === "ArrowLeft" && crumbs.length) { e.preventDefault(); visit(path.slice(0,-1)); return; }
              const area = areaRef.current;
              if (!area) return;
              const nodes = [...area.querySelectorAll<HTMLButtonElement>("[data-finder-item]")];
              const arrows = ["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"];
              if (!arrows.includes(e.key) && !["Home","End"].includes(e.key)) return;
              e.preventDefault();
              if (e.key === "Home" || e.key === "End") { nodes[e.key === "Home" ? 0 : nodes.length-1]?.focus(); return; }
              const rect = e.currentTarget.getBoundingClientRect();
              const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
              const dy = Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp");
              if (e.altKey && !list) {
                const boxes = iconBoxes(area);
                move(prev => arrange(boxes, key, dx*(rect.width+6), dy*(rect.height+20), area.clientWidth, area.scrollHeight, prev));
                return;
              }
              const next = nodes.map(node => {
                const box = node.getBoundingClientRect();
                const a = box.left-rect.left, b = box.top-rect.top;
                return {node, distance: a*dx+b*dy > 1 ? Math.hypot(a,b) + Math.abs(a*dy-b*dx) : Infinity};
              }).sort((a,b) => a.distance-b.distance)[0];
              if (next && Number.isFinite(next.distance)) next.node.focus();
              else if (list && dy) nodes[index+dy]?.focus();
            }}
            onClick={() => { if (!suppressClick.current) open(); suppressClick.current = false; }}
            className={cn("relative flex min-w-0 cursor-pointer items-center gap-1 rounded-md select-none hover:bg-fg-black/[0.075] focus-visible:outline-2", list ? cn("min-h-8 px-2",index%2===1 && "bg-fg-black/[0.035]") : cn("min-h-[104px] flex-col justify-start rounded-lg px-0.5 py-1",animate && "motion-safe:transition-[transform,scale,opacity] motion-safe:duration-[200ms,300ms,300ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] motion-safe:starting:scale-[.92] motion-safe:starting:opacity-0"))}>
            {list && <span className="w-3 shrink-0">{folder && !!entry.children.length && <AltArrowRightLinear size={12} />}</span>}
            {folder && !list ? <Folder variant={items.indexOf(entry)} running={animate && entry.status === "running"} /> : <Icon className="shrink-0 text-fg-grey-800" size={list ? 17 : 48} />}
            <span className={cn("flex min-w-0 max-w-full items-center gap-1", list ? "mr-auto" : "order-last text-xs leading-[18px]")}>
              {entry.status !== "done" && <span className={cn("size-1.5 shrink-0 rounded-full",list && "order-last",entry.status === "failed" ? "bg-fg-red" : entry.status === "paused" ? "bg-fg-yellow-500" : "bg-foreground")} />}
              <span className={cn(list ? "truncate" : "line-clamp-2 wrap-anywhere",labelTracking(entry.name))}>{entry.name}</span>
            </span>
            <span className={cn("shrink-0 text-left text-xs leading-[18px] text-fg-grey-700",list ? "w-20" : "h-1 w-[52px]",entry.status === "failed" && "text-fg-red")}>
              <span className={cn((!list || entry.status === "running") && "sr-only")}>{status(entry)}</span>
              {entry.status === "running" && <span aria-hidden className={cn("block h-1 overflow-hidden rounded-sm bg-fg-black/10",list && "w-16")}>
                <span className={cn("block h-full rounded-sm bg-foreground motion-safe:transition-[width] motion-safe:duration-[600ms]",animate && entry.progress === undefined && "motion-safe:animate-pulse")} style={{width:entry.progress === undefined ? "45%" : Math.min(100,Math.max(0,entry.progress*100))+"%"}} />
              </span>}
            </span>
            {list && <><span className="hidden w-28 shrink-0 truncate text-left text-xs text-fg-grey-700 @min-[640px]:block">{entry.model}</span>
              <span title={entry.tokens.toLocaleString(locale)} className="hidden w-24 shrink-0 text-right text-xs tabular-nums @min-[420px]:block">{entry.tokens >= 1000000 ? compact.format(entry.tokens) : entry.tokens.toLocaleString(locale)}</span></>}
          </button></ContextMenu>;
        })}
      </div>
      <aside aria-label={t("运行信息","Get Info")} className="hidden min-h-0 overflow-y-auto overscroll-contain border-l border-fg-grey-200 px-4 pt-4 pb-2 @min-[800px]:block">{details}</aside>
    </div>
    <footer className="flex min-h-[26px] flex-wrap items-center gap-1.5 border-t border-fg-grey-200 px-3 py-[3px] text-xs leading-[18px] text-fg-grey-700">
      <FolderWithFilesBoldDuotone size={13} className="text-fg-grey-800" />
      {[title, ...crumbs.map(c => c.name)].map((label, i) => <button key={i} type="button" disabled={i === crumbs.length}
        onClick={() => visit(path.slice(0, i))} className={cn("min-w-0 wrap-anywhere enabled:cursor-pointer enabled:hover:underline focus-visible:outline-2",labelTracking(label))}>{i > 0 && " / "}{label}</button>)}
      <span role="status">{notice}</span>
      {!!Object.keys(positions).length && <button type="button" onClick={() => move({})}>{t("整理图标", "Arrange icons")}</button>}
      <span className="ml-auto tabular-nums">{visible.length} {t("项","items")} · {running} {t("运行中","running")}</span>
    </footer>
    <Modal motion={motion} open={info} locale={locale} title={t("运行信息","Get Info")} onOpenChange={setInfo}>{details}</Modal>
    <Modal motion={motion} open={!!file} onOpenChange={open => { if (!open) preview(undefined); }} title={file?.name ?? t("快速查看", "Quick Look")} locale={locale}>
      {file && <div className="space-y-3 text-[13px] leading-5 text-fg-black wrap-anywhere">
        <p className="text-fg-grey-700 tabular-nums">{[status(file), `${file.tokens.toLocaleString(locale)} tokens`, file.model, file.cost != null ? "$" + file.cost.toFixed(2) : undefined].filter(Boolean).join(" · ")}</p>
        {file.kind === "agent" ? file.children.map(child => <p key={child.id}>{child.name} · {status(child)}</p>) : [[t("请求", "Input"), file.input], [t("返回", "Output"), file.output]].map(([label, content]) =>
          <div key={label}><h5 className="mb-2 font-medium">{label}</h5>
            <pre tabIndex={0} className="max-h-48 overflow-auto rounded-lg bg-fg-grey-50 p-3 text-xs leading-[18px] whitespace-pre-wrap wrap-anywhere focus-visible:outline-2">{content}</pre></div>)}
      </div>}
    </Modal>
  </section>;
}

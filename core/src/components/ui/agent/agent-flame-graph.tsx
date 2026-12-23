"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { AgentMark } from "./agent-mark";
import { MagniferLinear, PlayBoldDuotone, CodeLinear, StarsLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { formatCost, formatTokens, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type FlameSpan = {
  id: string;
  label: string;
  ms: number;
  /** Milliseconds from the start of the parent span. Only used by the time axis. */
  startMs?: number;
  tokens: number;
  cost: number;
  failed?: boolean;
  kind?: "agent" | "model" | "tool";
  running?: boolean;
  children?: FlameSpan[];
};
export type AgentFlameGraphProps = {
  title: ReactNode;
  root: FlameSpan;
  onRetry?: (span: FlameSpan) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function trail(node: FlameSpan, id: string): FlameSpan[] {
  if (node.id === id) return [node];
  for (const child of node.children ?? []) {
    const path = trail(child, id);
    if (path.length) return [node, ...path];
  }
  return [];
}

// Stable refs animate only newly mounted calls, not every sample of the live clock.
function revealCall(node: HTMLButtonElement | null) {
  if (!node?.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const animation = node.animate([
    { clipPath: "inset(0 100% 0 0 round 4px)" },
    { clipPath: "inset(0 round 4px)" },
  ], { duration: 560, easing: "cubic-bezier(.32,.72,0,1)" });
  return () => animation.cancel();
}

export function AgentFlameGraph({ title, root, onRetry, locale = "zh", motion = "auto", className }: AgentFlameGraphProps) {
  const [metric, setMetric] = useState<"ms" | "tokens" | "cost">("ms");
  const [zoom, setZoom] = useState(root.id);
  const graphId = useId();
  const tree = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState(root.id);
  const gesture = useRef<{ distance: number; target: string; ratio: number } | null>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [peek, show] = useState<string>();
  const [searching, search] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const path = trail(root, zoom);
  const current = path.at(-1) ?? root;
  const value = (s: FlameSpan) => Number.isFinite(s[metric]) ? Math.max(0,s[metric]) : 0;
  const duration = (ms: number) => {
    if (ms < 1000) return Math.round(ms)+" ms";
    if (ms < 10000) return (ms/1000).toFixed(1)+text("秒","s");
    const seconds = Math.floor(ms/1000);
    return (seconds >= 60 ? Math.floor(seconds/60)+text("分","m ") : "") + (seconds%60 ? seconds%60+text("秒","s") : "");
  };
  const format = (n: number) => metric === "cost" ? formatCost(n) : metric === "ms" ? duration(n) : formatTokens(n);
  const term = query.trim().toLowerCase();
  const measure = value(current);
  const liveTime = metric === "ms" && current.running && current === root;
  const interval = measure <= 100000 ? 10 ** Math.max(0, Math.ceil(Math.log10(measure || 1)) - 1) : 30000;
  const maximum = liveTime ? Math.max(interval, Math.ceil(measure / interval) * interval) : measure;
  const extent = maximum ? measure / maximum * 100 : 100;
  const rows: { depth: number; span: FlameSpan; x: number; width: number; match: boolean }[][] = [];
  function layout(span: FlameSpan, depth: number, x: number, width: number) {
    const match = !!term && span.label.toLowerCase().includes(term);
    (rows[depth] ??= []).push({ depth, span, x, width, match });
    const children = span.children ?? [];
    const sum = children.reduce((a, b) => a + value(b), 0);
    const timed = metric === "ms" && children.some(child => child.startMs !== undefined);
    const total = timed ? value(span) : Math.max(sum, value(span));
    let offset = x;
    for (const child of children) {
      if (timed && total && Number.isFinite(child.startMs)) offset = x + width * Math.max(0, Math.min(1, child.startMs! / total));
      const size = Math.max(0, Math.min(x + width - offset, total ? width * value(child) / total : width / children.length));
      layout(child, depth + 1, offset, size);
      offset += size;
    }
  }
  layout(current, 0, 0, 100);
  const items = rows.flat();
  const highlighted = items.find(item => item.span.id === peek);
  // Concurrent calls and nested matches may cover the same part of the axis.
  const matches = items.filter(item => item.match).sort((a,b) => a.x - b.x);
  const matchCount = matches.length;
  let matched = 0;
  let end = 0;
  for (const item of matches) {
    const right = item.x + item.width;
    matched += Math.max(0, right - Math.max(end, item.x));
    end = Math.max(end, right);
  }
  const focused = items.find(item => item.span.id === cursor)?.span ?? current;
  const parent = path.at(-2);
  const anchor = (highlighted?.depth ?? 0) * 22 - scrollTop;
  const steps = metric === "ms" ? [1,5,10,25,50,100,250,500,1000,2000,5000,10000,15000,30000,60000,120000,300000,600000] : [];
  const desired = maximum/7;
  const base = Math.pow(10,Math.floor(Math.log10(desired || 1)));
  const step = steps.find(n => n >= desired) ?? [1,2,2.5,5,10].map(n => n*base).find(n => n >= desired) ?? 1;
  const ticks = Array.from({length: Math.min(8,Math.ceil(maximum*.951/step) || 1)},(_,i) => i*step);
  function focus(span: FlameSpan) {
    setCursor(span.id);
    const index = items.findIndex(n => n.span === span);
    tree.current?.querySelectorAll<HTMLButtonElement>('[role="treeitem"]')[index]?.focus();
  }
  function navigate(span: FlameSpan) {
    show(undefined);
    setZoom(span.id);
    setCursor(span.id);
    if (tree.current) tree.current.scrollTop = 0;
    setScrollTop(0);
    requestAnimationFrame(() => tree.current?.querySelector<HTMLButtonElement>('[role="treeitem"]')?.focus({preventScroll:true}));
  }
  const metrics = ["ms","tokens","cost"] as const;
  return <section data-motion={motion} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[756px] overflow-hidden rounded-[14px] bg-background text-[13px] leading-5 text-fg-black ring-1 ring-fg-grey-200",className)}
    onKeyDown={event => {
      if (event.nativeEvent.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target === field.current) {
        if (event.key === "Escape") {
          event.preventDefault();
          setQuery("");
          search(false);
          focus(focused);
        }
        return;
      }
      if (event.key === "/") {
        event.preventDefault();
        search(true);
        requestAnimationFrame(() => field.current?.focus());
        return;
      }
      if (event.key === "Escape" || event.key === "Backspace") {
        event.preventDefault();
        if (event.target instanceof HTMLButtonElement && event.target.dataset.retry) { focus(focused); return; }
        if (parent) navigate(parent);
        else show(undefined);
      }
    }}>
    <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-fg-grey-200 px-4 py-3">
      <div className="mr-auto min-w-0 flex-1">
        <div className="flex items-center gap-2"><strong className={cn("truncate font-medium",labelTracking(title))}>{title}</strong>
          {root.running && <span className={cn("flex shrink-0 items-center gap-[5px] rounded bg-fg-black/[0.07] px-1.5 text-xs leading-[18px] text-fg-black",labelTracking(text("实时","Live")))}><span className="size-1.5 rounded-full bg-current motion-safe:animate-[pulse_1400ms_ease-in-out_infinite]" />{text("实时","Live")}</span>}
        </div>
        <p className={cn("mt-0.5 text-xs leading-[18px] wrap-anywhere text-fg-grey-700 tabular-nums", root.running && motion !== "none" && "forge-text-shimmer motion-safe:[animation-duration:1400ms]!")}>{duration(current.ms)} · {formatTokens(current.tokens)} tokens · {formatCost(current.cost)}</p>
      </div>
      <button type="button" aria-expanded={searching} aria-label={text("切换搜索","Toggle search")} className="rounded-lg p-1.5 hover:bg-fg-grey-100 @min-[500px]:hidden"
        onClick={() => { search(!searching); if (!searching) requestAnimationFrame(() => field.current?.focus()); else setQuery(""); }}><MagniferLinear size={16} /></button>
      <div role="radiogroup" aria-label={text("指标","Metric")} className="relative flex h-7 w-full rounded-lg bg-fg-black/[0.06] p-0.5 text-xs @min-[500px]:max-w-[200px]">
        <span aria-hidden className="absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-md bg-background shadow-sm motion-safe:transition-transform motion-safe:duration-[320ms]" style={{transform:"translateX("+metrics.indexOf(metric)*100+"%)"}} />
        {metrics.map((key,i) => <button key={key} type="button" role="radio" tabIndex={metric===key ? 0 : -1} aria-checked={metric === key}
          className={cn("relative flex-1 rounded-md text-fg-grey-700 aria-checked:text-fg-black motion-safe:transition-colors motion-safe:duration-[160ms]",key !== "tokens" && locale === "zh" && "tracking-[0.04em]")} onClick={() => setMetric(key)}
          onKeyDown={e => {
            if (e.altKey || e.ctrlKey || e.metaKey || !["ArrowRight","ArrowDown","ArrowLeft","ArrowUp","Home","End"].includes(e.key)) return;
            e.preventDefault();
            const next = e.key === "Home" ? 0 : e.key === "End" ? 2 : (i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : 2))%3;
            setMetric(metrics[next]);
            e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
          }}>{key === "ms" ? text("耗时","Time") : key === "tokens" ? "Tokens" : text("费用","Cost")}</button>)}
      </div>
    </header>
    <div className="flex min-h-11 flex-wrap items-center gap-2 px-4 py-2">
      <nav aria-label={text("缩放路径","Zoom path")} className="mr-auto flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
        <PlayBoldDuotone size={12} className="shrink-0 text-fg-grey-700" />
        {(path.length ? path : [root]).map((s,i) => <button type="button" key={s.id} aria-current={s===current ? "location" : undefined}
          onClick={() => navigate(s)} title={s.label} className={cn("h-6 min-w-0 truncate rounded-md px-1 hover:bg-fg-grey-100 motion-safe:animate-[forge-tabs-content-in_260ms_ease] motion-safe:transition-colors motion-safe:duration-[140ms]",labelTracking(s.label), i>0 && s!==current && "@max-[500px]:hidden")}>{i>0 && "› "}{s.label}</button>)}
        {path.length===1 && !term && <span className="hidden truncate text-xs leading-[18px] text-fg-grey-700 @min-[540px]:block">{text("点击区块放大","Click a block to zoom in")}</span>}
      </nav>
      {current.failed && <span className="text-fg-red-700">{text("失败","Failed")}</span>}
      {current.failed && onRetry && <button type="button" className="rounded bg-fg-red-500/10 px-2 py-1 text-xs text-fg-red-700" onClick={() => onRetry(current)}>{text("重试","Retry")}</button>}
      {term && <output className="text-xs">{text("匹配","Matched")} {matchCount} · {Number(matched.toFixed(1))}%</output>}
      <label className={cn("h-7 w-full items-center gap-2 rounded-md bg-fg-black/[0.06] px-2 text-fg-grey-700 ring-inset focus-within:ring-1 focus-within:ring-fg-grey-400 @min-[500px]:flex @min-[500px]:max-w-[200px]",searching ? "flex" : "hidden")}>
        <MagniferLinear size={14} /><input ref={field} type="search" value={query} aria-label={text("搜索调用","Search calls")} placeholder={text("搜索","Search")} className="min-w-0 flex-1 bg-transparent text-fg-black outline-none" onChange={e => setQuery(e.target.value)} />
      </label>
    </div>
    <div className="px-3 pb-3.5">
      <div className="relative h-6 text-xs leading-[18px] text-fg-grey-700 tabular-nums" aria-hidden="true">
        {ticks.map((n,i) => <span key={i} style={{left:(maximum ? 100*n/maximum : 0)+"%"}} className={cn("absolute top-0 whitespace-nowrap motion-safe:transition-[left] motion-safe:duration-[320ms]",i%2===1 && "@max-[500px]:hidden",i && n>maximum*.93 ? "-translate-x-full" : i>0 && "-translate-x-1/2")}>{i ? format(n) : "0"}</span>)}
      </div>
      <div className="relative" onMouseLeave={event => { if (document.activeElement instanceof HTMLElement && !document.activeElement.dataset.retry) show(event.currentTarget.contains(document.activeElement) ? document.activeElement.dataset.span : undefined); }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) show(undefined); }}>
        <div ref={tree} role="tree" aria-label={text("调用火焰图","Call graph")} className="relative h-[220px] touch-pan-y overflow-x-hidden overflow-y-auto overscroll-contain"
          onScroll={event => setScrollTop(event.currentTarget.scrollTop)}
          onTouchStart={event => {
            const [a,b] = Array.from(event.touches);
            if (event.touches.length !== 2) { gesture.current = null; return; }
            const target = (event.target as Element).closest<HTMLElement>("[data-span]")?.dataset.span;
            gesture.current = { target: target ?? focused.id, distance: Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY), ratio: 1 };
          }}
          onTouchMove={event => {
            if (!gesture.current || event.touches.length !== 2 || !gesture.current.distance) return;
            const [a,b] = Array.from(event.touches);
            gesture.current.ratio = Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY) / gesture.current.distance;
          }}
          onTouchCancel={() => { gesture.current = null; }}
          onTouchEnd={() => {
            const pinch = gesture.current;
            gesture.current = null;
            if (!pinch) return;
            const target = items.find(({span}) => span.id === pinch.target)?.span;
            if (pinch.ratio > 1.2 && target && target !== current) navigate(target);
            else if (pinch.ratio < .8 && parent) navigate(parent);
          }}>
          {ticks.map((n,i) => <span key={i} aria-hidden="true" className={cn("pointer-events-none absolute inset-y-0 border-l border-fg-grey-200/60",i%2===1 && "@max-[500px]:hidden")} style={{left:(maximum ? 100*n/maximum : 0)+"%"}} />)}
          {rows.map((row,depth) => <div key={depth} role="presentation" className="relative h-[22px]">
            {row.map(({span,x,width,match},index) => {
              const kind = span.kind ?? (span.children?.length ? "agent" : "tool");
              const kindName = kind === "agent" ? text("助手","Agent") : kind === "model" ? text("模型","Model") : text("工具","Tool");
              const label = kindName + (span.running ? text(" · 运行中"," · Running") : "") + " · " + duration(span.ms) + " · " + formatTokens(span.tokens) + " tokens · " + formatCost(span.cost) + (span.failed ? text(" 失败"," Failed") : "");
              return <button key={span.id} ref={motion === "none" ? undefined : revealCall} type="button" role="treeitem" data-span={span.id} data-kind={kind} aria-current={span === current || undefined} aria-keyshortcuts={span.failed && onRetry ? "R" : undefined} aria-level={depth+1} aria-label={span.label} aria-selected={focused === span} aria-describedby={graphId + "-" + depth + "-" + index}
                tabIndex={span===focused ? 0 : -1} style={{left:x*extent/100+"%",width:width*extent/100+"%"}}
                onMouseEnter={() => show(span.id)} onFocus={() => { setCursor(span.id); show(span.id); }}
                onClick={() => navigate(span===current && parent ? parent : span)}
                onKeyDown={e => {
                  if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey) return;
                  if (e.key.toLowerCase()==="r" && !e.repeat && span.failed && onRetry) { e.preventDefault(); onRetry(span); return; }
                  const next = e.key==="ArrowUp" ? trail(current,span.id).at(-2) : e.key==="ArrowDown" ? span.children?.[0] :
                    e.key==="ArrowLeft" ? row[index-1]?.span : e.key==="ArrowRight" ? row[index+1]?.span : e.key==="Home" ? current : e.key==="End" ? items.at(-1)?.span : undefined;
                  if (next) { e.preventDefault(); focus(next); }
                }}
                className={cn("@container absolute top-px h-5 min-w-px overflow-hidden rounded border-r border-background text-left text-xs ring-inset motion-safe:transition-[left,width,opacity,box-shadow] hover:ring-1 focus-visible:ring-1",
                  liveTime ? "motion-safe:duration-[140ms,140ms,160ms,160ms] motion-safe:ease-linear" : "motion-safe:duration-[320ms,320ms,160ms,160ms]",
                  span.failed ? "bg-fg-red-500/20 text-fg-red-700" : kind==="agent" ? "bg-fg-black/[0.075]" : kind==="model" ? "bg-fg-violet-500/10" : "bg-fg-black/[0.035] ring-1 ring-fg-grey-200",
                  term && !match && "opacity-35", match && "ring-1 ring-fg-black")}>
                <span hidden id={graphId + "-" + depth + "-" + index}>{label}</span>
                <span className="hidden h-full items-center gap-[5px] pr-0.5 pl-1.5 leading-4 @min-[40px]:flex">
                  {kind==="agent" ? <AgentMark className={cn("text-fg-grey-700",span.running && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} /> : kind==="model" ? <StarsLinear size={12} className="shrink-0 text-fg-violet-500" /> : <CodeLinear size={12} className="shrink-0" />}
                  <span className={cn("truncate",labelTracking(span.label),span.running && motion !== "none" && "forge-text-shimmer [animation-duration:1400ms]!")}>{span.label}</span>
                  <span className="ml-auto hidden shrink-0 rounded-[2px] bg-background/60 px-1 text-xs leading-4 tabular-nums @min-[120px]:block">{format(value(span))}</span>
                </span>
              </button>;
            })}
          </div>)}
        </div>
        {current.running && metric === "ms" && <span aria-hidden="true" style={{left:extent+"%"}} className="pointer-events-none absolute -top-6 bottom-0 border-l border-fg-black/50 motion-safe:transition-[left] motion-safe:duration-[140ms] motion-safe:ease-linear">
          <span className="absolute top-[21px] -left-[3px] size-[5px] rounded-full bg-fg-black motion-safe:animate-[pulse_1100ms_ease-in-out_infinite]" />
        </span>}
        {highlighted && anchor > -22 && anchor < 220 && <div role="tooltip"
          className={cn("absolute z-10 w-[230px] max-w-full rounded-lg bg-background px-3 py-2 text-xs leading-[18px] wrap-anywhere shadow-lg ring-1 ring-fg-grey-200", (!highlighted.span.failed || highlighted.span === current || !onRetry) && "pointer-events-none")}
          style={{left:"clamp(0px, calc("+((highlighted.x+highlighted.width/2)*extent/100)+"% - 115px), max(0px, 100% - 230px))",
            ...(anchor < 110 ? {top:anchor + 22} : {bottom:220-anchor})}}>
          <div className="flex items-center gap-2">
            <strong className={cn("truncate font-medium",labelTracking(highlighted.span.label))}>{highlighted.span.label}</strong>
            {highlighted.span.failed && <span className="shrink-0 text-fg-red-700">{text("失败","Failed")}</span>}
            <span className="ml-auto tabular-nums">{Number(highlighted.width.toFixed(1))}%</span>
          </div>
          <p className="mt-0.5 text-fg-grey-700 tabular-nums">{duration(highlighted.span.ms)} · {formatTokens(highlighted.span.tokens)} tokens · {formatCost(highlighted.span.cost)}</p>
          {highlighted.span.failed && onRetry && highlighted.span!==current && <button type="button" data-retry="true" className="text-fg-red-700" onClick={() => { focus(highlighted.span); onRetry(highlighted.span); }}>{text("重试","Retry")}</button>}
        </div>}
      </div>
    </div>
  </section>;
}

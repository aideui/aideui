"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentMark } from "./agent-mark";
import { StarsLinear, CodeLinear, AltArrowRightLinear, DangerTriangleLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { formatTokens, formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";
import { MotionPresence, useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";


export type CostStep = {
  id: string;
  name: string;
  kind: "model" | "tool" | "agent";
  cost: number;
  input: number;
  output: number;
  duration: number;
  running?: boolean;
  model?: string;
  request?: string;
  response?: string;
  error?: string;
  children?: CostStep[];
};
export type CostWaterfallProps = {
  title: ReactNode;
  steps: CostStep[];
  task?: string;
  order?: "rank" | "run";
  defaultCollapsed?: string[];
  defaultOpenId?: string;
  maxHeight?: number;
  mode?: "cost" | "tokens";
  onModeChange?: (mode: "cost" | "tokens") => void;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};

function formatCost(value: number) {
  const amount = Math.abs(value);
  const digits = amount < 0.01 ? amount.toFixed(4).replace(/0+$/, "") : amount.toFixed(2);
  return (value < 0 ? "−$" : "$") + (amount ? digits : "0");
}
function stepDuration(ms: number, locale: AgentLocale) {
  return ms > 0 && ms < 1000 ? Math.round(ms) + pick(locale, " 毫秒", "ms") : formatDuration(ms, locale);
}
function tokenLabel(n: number) {
  if (n < 1000 || n >= 1_000_000) return formatTokens(n);
  // Round in whole tokens first so 5,550 is displayed as 5.6k.
  return n >= 100000 ? Math.round(n / 1000) + "k" : (Math.round(n / 100) / 10).toFixed(1) + "k";
}

export function CostWaterfall({ title, task, steps, order = "rank", defaultCollapsed, defaultOpenId, maxHeight = 436, mode, onModeChange, locale = "zh", className, motion }: CostWaterfallProps) {
  const [metricName, setMetric] = useState<"cost" | "tokens">("cost");
  const tokens = (mode ?? metricName) === "tokens";
  const [folded, setFolded] = useState<string[]>(defaultCollapsed ?? []);
  const [opened, open] = useState(defaultOpenId);
  const [cursor, focus] = useState<string>();
  const tree = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(motion);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const metric = (s: CostStep) => tokens ? s.input + s.output : s.cost;
  const sort = (items: CostStep[]) => order === "run" ? items : [...items].sort((a,b) => metric(b) - metric(a));
  const top = steps.reduce<CostStep | undefined>((a,b) => !a || metric(b) > metric(a) ? b : a, undefined);
  const total = steps.reduce((a, s) => ({ cost: a.cost + s.cost, input: a.input + s.input, output: a.output + s.output }), { cost: 0, input: 0, output: 0 });
  const kinds = { model: t("模型", "LLM"), tool: t("工具", "Tool"), agent: t("子智能体", "Agent") };
  const format = (n: number) => tokens ? tokenLabel(n) : formatCost(n);
  const rows: { step: CostStep; depth: number; start: number; end: number; parent?: string }[] = [];
  // Accumulate in run units so credits can run backwards through zero. Parents already include their children.
  function visit(items: CostStep[], depth = 0, left = 0, parent?: string) {
    let start = left;
    for (const step of sort(items)) {
      const end = start + metric(step);
      rows.push({ step, depth, start, end, parent });
      if (step.children?.length && !folded.includes(step.id)) visit(step.children, depth + 1, start, step.id);
      start = end;
    }
  }
  visit(steps);
  const lo = Math.min(0,...rows.map(r => r.end));
  const peak = Math.max(tokens ? 1 : .05,...rows.map(r => r.end));
  const interval = tokens ? Math.max(1, 10 ** Math.floor(Math.log10(peak)) / 2) : .1;
  const hi = lo < 0 || rows.some(r => r.step.cost < 0) ? peak : Math.ceil(peak / interval - 1e-9) * interval;
  const thirds = tokens && lo === 0 && hi === 3 * interval;
  const pos = (n: number) => (n-lo)/(hi-lo)*100;
  const current = rows.find(r => r.step.id === cursor) ?? rows[0];
  const running = (s: CostStep): boolean => !!s.running || !!s.children?.some(running);
  const live = !steps.length || steps.some(running);
  const failed = !live && steps.some(s => !!s.error);
  const status = live ? t("运行中","Live") : failed ? t("失败","Failed") : t("完成","Done");
  const highest = tokens ? t("用量最高", "Most tokens") : t("费用最高", "Most expensive");
  const shimmer = live && !reduced && "forge-text-shimmer [animation-duration:1100ms]!";
  const scroll = (id: string) => {
    const row = tree.current?.querySelectorAll<HTMLElement>('[role=treeitem]')[rows.findIndex(r => r.step.id === id)];
    row?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  };
  const go = (index: number) => {
    const target = tree.current?.querySelectorAll<HTMLElement>('[role="treeitem"]')[index];
    if (target) { focus(rows[index].step.id); target.focus(); }
  };
  const columns = "grid grid-cols-[minmax(0,1fr)_60px_60px] @[480px]:grid-cols-[37%_minmax(0,1fr)_68px_64px] @[720px]:grid-cols-[33.07%_minmax(0,1fr)_56px_56px_64px_78px] items-center text-right";
  const column = "truncate pr-3";
  const toggle = (id: string) => setFolded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  return <section data-motion={motion ?? "auto"} className={cn("@container w-full max-w-[756px] rounded-xl bg-background text-xs text-fg-black shadow-sm ring-1 ring-fg-grey-200",className)}>
    <div className="flex min-h-[49px] flex-wrap items-center gap-2 border-b border-fg-grey-100 px-3 py-2.5 @[420px]:pl-4">
      <h3 className={cn("flex min-w-0 items-center gap-2 text-[13px] leading-5 font-medium wrap-anywhere", labelTracking(title))}><StarsLinear size={16} className="shrink-0" />{title}</h3>
      {task && <span className="order-last min-w-0 basis-full truncate text-[13px] leading-5 @[420px]:order-none @[420px]:flex-1 @[420px]:basis-auto text-fg-grey-600" title={task}>{task}</span>}
      <div role="group" aria-label={t("统计指标","Metric")} className="relative ml-auto grid h-7 grid-cols-2 rounded-[7px] bg-fg-grey-100 p-0.5 @[420px]:w-[127px]">
        <span aria-hidden className={cn("pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-[5px] bg-background shadow-sm",tokens && "translate-x-full", !reduced && "transition-transform duration-[320ms] ease-[cubic-bezier(.32,.72,.24,1)]")} />
        {(["cost","tokens"] as const).map(key => <button key={key} type="button" aria-pressed={(tokens ? "tokens" : "cost") === key}
          className={cn("relative cursor-pointer rounded-[5px] px-2 font-medium text-fg-grey-700 aria-pressed:text-fg-black", !reduced && "transition-colors duration-200", key === "cost" && labelTracking(t("费用","Cost")))}
          onKeyDown={event => {
            if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
            event.preventDefault();
            const index = event.key === "Home" ? 0 : event.key === "End" ? 1 : key === "cost" ? 1 : 0;
            const next = event.currentTarget.parentElement?.querySelectorAll("button")[index];
            next?.focus();
            if (next !== event.currentTarget) next?.click();
          }}
          onClick={() => { setMetric(key); onModeChange?.(key); }}>{key === "tokens" ? "Tokens" : t("费用","Cost")}</button>)}
      </div>
      <span role="status" className={cn("flex items-center gap-[5px] rounded-[5px] px-[7px] font-medium leading-5",labelTracking(status),live ? "bg-fg-grey-100" : failed ? "bg-fg-red-50 text-fg-red-700" : "bg-fg-green-50 text-fg-green-800")}>
        {live && <i aria-hidden className={cn("size-1.5 rounded-full bg-current",!reduced && "animate-[forge-pulse-dot_1400ms_ease-in-out_infinite]")} />}
        {status}</span>
    </div>
    <dl className="grid min-h-[66px] grid-cols-[1fr_1fr_1.4fr] items-center divide-x divide-fg-grey-100 border-b border-fg-grey-100 text-xs leading-4 text-fg-grey-600 [&_dt]:font-medium tabular-nums [&>div]:min-h-[42px]">
      <div className="min-w-0 px-2 @[520px]:pr-4 @[520px]:pl-[22px]"><dt className={labelTracking(t("总费用", "Total cost"))}>{t("总费用", "Total cost")}</dt><dd className={cn("mt-0.5 truncate text-[15px] leading-6 font-medium text-fg-black",shimmer)}>{formatCost(total.cost)}</dd></div>
      <div className="min-w-0 px-2 @[520px]:px-4"><dt className={labelTracking(t("总用量", "Total tokens"))}>{t("总用量", "Total tokens")}</dt><div className="mt-0.5 flex items-center gap-x-2">
        <dd className={cn("text-[15px] leading-6 font-medium text-fg-black",shimmer)}>{tokenLabel(total.input + total.output)}</dd>
        <span className="sr-only truncate text-xs @[640px]:not-sr-only">{tokenLabel(total.input)} {t("入","in")} · {tokenLabel(total.output)} {t("出","out")}</span></div></div>
      <div className="min-w-0 px-2 @[520px]:px-4"><dt className={labelTracking(highest)}>{highest}</dt>
        <dd className="mt-0.5 truncate text-[15px] leading-6 font-medium text-fg-black">{top ? <button type="button" className="max-w-full cursor-pointer truncate rounded-md align-top hover:bg-fg-grey-100 focus-visible:-outline-offset-2"
          onClick={() => { if (folded.includes(top.id)) toggle(top.id); open(top.id); go(rows.findIndex(r => r.step === top)); scroll(top.id); }}><span className={labelTracking(top.name)}>{top.name}</span><span className="text-xs font-normal text-fg-grey-700"> · {format(metric(top))}</span></button> : <span className="text-xs text-fg-grey-600">—</span>}</dd>
      </div>
    </dl>
    <div className="overflow-auto overscroll-contain rounded-b-xl tabular-nums" style={{maxHeight}}>
      <div className="min-w-[15rem]">
        <div className={cn(columns,"sticky top-0 z-10 h-[30px] border-b border-fg-grey-100 bg-background text-xs leading-4 font-medium text-fg-grey-600")}>
          <span className={cn("pl-4 text-left",labelTracking(t("步骤","Step")))}>{t("步骤","Step")}</span>
          <span aria-hidden className={cn("hidden h-full items-center border-l border-fg-grey-100 text-left text-xs font-normal @[480px]:grid", thirds ? "grid-cols-3" : "grid-cols-2")}>
            <span className="pl-1.5">{format(lo)}</span>
            {(thirds ? [interval, 2 * interval] : [(lo+hi)/2]).map(mark =>
              <span key={mark} className={cn("flex h-full items-center border-l border-fg-grey-100 pl-1.5",!reduced && "animate-[forge-tabs-content-in_420ms_ease_both]")}>{format(mark)}</span>)}
          </span>
          {[t("输入","In"),t("输出","Out")].map(label => <span key={label} className={cn(column,"hidden @[720px]:block",labelTracking(label))}>{label}</span>)}
          <span className={cn(column,labelTracking(t("费用","Cost")))}>{tokens ? <><span className="@[720px]:hidden">Tokens</span><span className="hidden @[720px]:inline">{t("费用","Cost")}</span></> : t("费用","Cost")}</span>
          <span className={cn(column,labelTracking(t("耗时","Time")))}>{t("耗时","Time")}</span>
        </div>
        {!rows.length && <p className="pt-[22px] pb-6 text-center leading-4 text-fg-grey-700">{t("等待第一步…","Waiting for the first step…")}</p>}
        <div ref={tree} role="tree" aria-label={t("执行步骤","Steps")}>
          {rows.map(({step:s, depth, start, end, parent},i) => {
            const branch = !!s.children?.length;
            const closed = folded.includes(s.id);
            const detail = opened === s.id;
            const labels = s.kind === "model" ? [t("提示","Prompt"),t("回答","Response")] : s.kind === "tool" ? [t("输入","Input"),t("输出","Output")] : [t("任务","Task"),t("结果","Result")];
            const state = s.error ? t("失败","Failed") : running(s) ? t("运行中","Running") : t("完成","Done");
            return <div key={s.id} role="treeitem" tabIndex={current?.step === s ? 0 : -1} aria-level={depth+1}
              aria-label={[s.name,kinds[s.kind],state,formatCost(s.cost),formatTokens(s.input+s.output),stepDuration(s.duration,locale)].join(" · ")}
              aria-expanded={branch ? !closed : detail} aria-selected={detail}
              className={cn("scroll-mt-8 focus-visible:outline-2 focus-visible:-outline-offset-2",detail && "bg-fg-grey-50","grid grid-rows-[1fr]", !reduced && "transition-[opacity,grid-template-rows] duration-[420ms] ease-[cubic-bezier(.32,.72,.24,1)] starting:grid-rows-[0fr] starting:opacity-0")}
              onFocus={() => focus(s.id)}
              onKeyDown={e => {
                if (e.key === "Escape" && detail) { e.preventDefault(); open(undefined); e.currentTarget.focus(); return; }
                if (e.target !== e.currentTarget) return;
                const index = {ArrowUp:i-1,ArrowDown:i+1,Home:0,End:rows.length-1}[e.key];
                if (index !== undefined) go(index);
                else if (e.key === "ArrowRight" && branch) { if (closed) toggle(s.id); else go(i+1); }
                else if (e.key === "ArrowLeft") { if (branch && !closed) toggle(s.id); else if (parent) go(rows.findIndex(r => r.step.id === parent)); }
                else if (e.key === "Enter" || e.key === " ") open(detail ? undefined : s.id);
                else if (e.key === "Escape") open(undefined);
                else return;
                e.preventDefault();
              }}>
              <div className="min-h-0 overflow-clip">
              <div className={cn(columns,"group/step min-h-8 cursor-pointer hover:bg-fg-grey-50",!reduced && "transition-colors duration-[140ms]")} onClick={e => { e.currentTarget.parentElement?.focus(); open(detail ? undefined : s.id); }}>
                <div className="relative flex min-w-0 items-center gap-1.5 pr-3 text-left leading-5" style={{paddingLeft:10+Math.min(depth,4)*14}}>
                  {depth > 0 && <span aria-hidden className="absolute top-1/2 hidden h-8 w-2 -translate-y-1/2 border-l border-fg-grey-200 after:absolute after:top-1/2 after:w-2 after:border-t after:border-fg-grey-200 @[480px]:block" style={{left:18+(Math.min(depth,4)-1)*14}} />}
                  {branch ? <button type="button" aria-label={s.name} aria-expanded={!closed} tabIndex={-1} className="grid h-7 w-3 shrink-0 cursor-pointer place-items-center text-fg-grey-600 hover:text-fg-black" onClick={e => { e.stopPropagation(); e.currentTarget.parentElement?.closest<HTMLElement>('[role=treeitem]')?.focus(); toggle(s.id); }}><AltArrowRightLinear size={12} className={cn(!closed && "rotate-90", !reduced && "transition-transform duration-[140ms]")} /></button> : <i className="hidden w-3 shrink-0 @[420px]:block" />}
                  <span className={cn("mx-0.5 grid size-5 shrink-0 place-items-center rounded-[5px] ring-1 ring-fg-grey-200",s.kind === "tool" ? "text-fg-cyan-800" : s.kind === "agent" ? "text-fg-black" : "text-fg-yellow-800")}>
                    {s.kind === "model" ? <StarsLinear size={13} /> : s.kind === "agent" ? <AgentMark /> : <CodeLinear size={13} />}</span>
                  <span className={cn("truncate text-[13px] @[560px]:max-w-[55%] @[560px]:shrink-0",labelTracking(s.name))} title={s.name}>{s.name}</span>
                  <span title={s.model} className="hidden min-w-0 truncate text-fg-grey-600 @[560px]:block">{s.model}</span>
                  {s.error ? <DangerTriangleLinear size={14} className="shrink-0 text-fg-red" /> : s === top ? <span className={cn("hidden shrink-0 rounded-[5px] bg-fg-yellow-50 px-1 text-[10px] leading-4 font-semibold text-fg-yellow-800 @[560px]:block",!reduced && "animate-[forge-surface-in_260ms_ease-out_both]")}>TOP</span> : branch && closed && <span className={cn("shrink-0 rounded bg-fg-grey-100 px-[5px] text-[11px] leading-[18px] text-fg-grey-700", !reduced && "animate-[forge-surface-in_220ms_ease-out_both]")}>+{s.children!.length}</span>}
                  {running(s) && <i aria-hidden className={cn("size-2.5 shrink-0 rounded-full border border-fg-grey-300 border-t-fg-black", !reduced && "animate-[forge-spin_900ms_linear_infinite]")} />}
                </div>
                <div className="relative col-span-full row-start-2 mx-3 h-4 @[480px]:col-span-1 @[480px]:row-auto @[480px]:mx-0 @[480px]:h-8 @[480px]:border-l @[480px]:border-fg-grey-200">
                  <span aria-hidden className={cn("absolute inset-y-0 border-l border-fg-grey-100", thirds ? "left-1/3" : "left-1/2")} />
                  {thirds && <span aria-hidden className="absolute inset-y-0 left-2/3 border-l border-fg-grey-100" />}
                  <span data-cost-bar={s.id} className={cn("absolute top-0 h-2 min-w-0.5 overflow-hidden rounded ring-1 ring-inset group-hover/step:ring-current/30 @[480px]:top-[9px] @[480px]:h-3.5", !reduced && "transition-[left,width,box-shadow,background-color] duration-[560ms,560ms,160ms,240ms] ease-[cubic-bezier(.32,.72,.24,1)] animate-[forge-recap-draw_560ms_cubic-bezier(.32,.72,.24,1)_both]",s.error ? "bg-fg-red-100 ring-fg-red-500" : s.kind === "model" ? "bg-fg-violet-500/10 ring-fg-violet-500/25" : s.kind === "agent" ? "bg-fg-grey-100 ring-fg-grey-200" : "bg-fg-cyan-500/15 ring-fg-cyan-500/30",running(s) && !reduced && "shadow-[3px_0_5px_var(--fg-grey-300)]")}
                    style={{ transformOrigin: end < start ? "right" : "left", left: pos(Math.min(start,end))+"%", width: Math.abs(pos(end)-pos(start))+"%" }}>
                    <span aria-hidden className={cn("absolute inset-y-0 right-0 bg-current/10", !reduced && "transition-[width] duration-[560ms]")} style={{width: tokens && metric(s) ? s.output / metric(s) * 100 + "%" : "0%"}} />
                    {running(s) && !reduced && <span aria-hidden className="absolute inset-0 bg-linear-to-r from-transparent via-current/10 to-transparent bg-size-[200%_100%] animate-[forge-shimmer_1500ms_linear_infinite]" />}
                  </span>
                </div>
                {[s.input,s.output].map((n,j) => <span key={j} className={cn(column,"hidden @[720px]:block",running(s) && shimmer)}>{tokenLabel(n)}</span>)}
                <span className={cn(column,running(s) && shimmer)}>{tokens ? <><span className="@[720px]:hidden">{format(metric(s))}</span><span className="hidden @[720px]:inline">{formatCost(s.cost)}</span></> : formatCost(s.cost)}</span>
                <span className={cn(column,s.error && "text-fg-red-700")}>{stepDuration(s.duration,locale)}</span>
              </div>
              <MotionPresence open={detail} motion={motion} className="grid grid-cols-1 [--forge-motion-enter-duration:300ms] [--forge-motion-exit-duration:220ms] gap-2 px-3 pt-1 pb-3 @[480px]:grid-cols-2 @[480px]:pl-10">
                {[s.request ?? s.name, s.error ?? s.response ?? state].map((body,j) => <div key={j} className="min-w-0 rounded-lg bg-fg-grey-50 p-2 ring-1 ring-fg-grey-200 @[480px]:min-h-[88px]">
                  <p className={cn("mb-0.5 text-xs leading-[18px] text-fg-grey-700",labelTracking(labels[j]))}>{labels[j]}</p>
                  <p tabIndex={detail ? 0 : -1} className={cn("max-h-32 overflow-auto leading-[18px] whitespace-pre-wrap [overflow-wrap:anywhere]",j===1 && s.error && "text-fg-red-700")}>{body}</p>
                </div>)}
              </MotionPresence>
              </div>
            </div>;
          })}
        </div>
      </div>
    </div>
  </section>;
}

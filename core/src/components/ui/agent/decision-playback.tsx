"use client";

import { CardSendBoldDuotone, CheckCircleLinear, MagniferLinear, PauseLinear, PlayBoldDuotone, ShareLinear, LetterLinear, StarsLinear, UserLinear, ChatRoundLinear, AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { rowAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

type PlaybackOptions = {
  title?: ReactNode;
  /** Start the demonstration on mount. Reduced motion uses manual stepping. */
  autoPlay?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function useTray() {
  const [open, set] = useState<number>();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open === undefined) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node) || !(event.target as Element).closest?.("[data-tray]")) set(undefined);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);
  return { root, open, set };
}

export type DecisionChoice = { label: string; score: number; action: string; destination?: string; count?: number };
type RoutingEvent = {
  event: string;
  source?: string;
  /** Known outcome for simulated routing statistics. Omit when unknown. */
  expectedAction?: string;
  model: string;
  modelName?: string;
  /** Highest score wins. Ties preserve input order. */
  choices: DecisionChoice[];
  subject?: string;
  tags?: string[];
  checks?: { label: string; passed: boolean }[];
  review: string;
  feedback: string;
  reviewCount?: number;
};
export type DecisionLoopProps = PlaybackOptions & RoutingEvent & {
  /** Minimum automatic score, from 0 to 1. */
  threshold: number;
  onThresholdChange?: (threshold: number) => void;
  /** Additional events share the same threshold and loop after feedback. */
  events?: RoutingEvent[];
};

const nodeStyle = "relative min-w-0 rounded-xl bg-background p-1.5 ring-1 ring-fg-grey-200";
const inset = "rounded-lg bg-fg-grey-100/60 ring-1 ring-fg-grey-200";
const control = "grid size-6 shrink-0 place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-accent aria-disabled:opacity-40";
const nodeHeader = "flex min-h-10 items-center px-1.5";
const chip = "rounded-md bg-fg-grey-200/60 px-1.5 py-0.5 text-[11px] leading-4";

/** Illustrates a routing policy without performing the action. */
export function DecisionLoop(props: DecisionLoopProps) {
  const { threshold, events = [], locale = "zh" } = props;
  const valid = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
  if (!valid(threshold) || [props, ...events].some(item => !item.choices.length || item.choices.some(c => !valid(c.score)))) {
    return <p role="alert">{pick(locale, "请提供候选项，并将分数与阈值设为 0 到 1", "Provide choices and scores and threshold between 0 and 1")}</p>;
  }
  return <RoutingDiagram {...props} />;
}

type LoopResults = { known: number; correct: number; counts: Record<string, number> };

function recordOutcome(prev: LoopResults, action: string, expected: string): LoopResults {
  return {
    known: prev.known + 1, correct: prev.correct + Number(action === expected),
    counts: { ...prev.counts, [action]: (Object.hasOwn(prev.counts, action) ? prev.counts[action] : 0) + 1 },
  };
}

function RoutingDiagram(props: DecisionLoopProps) {
  const { autoPlay = true, motion, locale = "zh", threshold, onThresholdChange, events = [], className } = props;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [playing, play] = useState(autoPlay);
  const [index, select] = useState(0);
  const [detail, show] = useState<number>();
  const root = useRef<HTMLDivElement>(null);
  const queue = [props, ...events];
  const at = index % queue.length;
  const { event, source, expectedAction, subject, tags, model, modelName, choices, checks = [], review, feedback, reviewCount } = queue[at];
  const winner = choices.reduce((a, b) => b.score > a.score ? b : a);
  const rules = [{ label: text("分数", "Score") + " ≥", passed: winner.score >= threshold }, ...checks];
  const failure = rules.findIndex(rule => !rule.passed);
  const [results, setResults] = useState<LoopResults>({ known: 0, correct: 0, counts: {} });
  const hint = useId();
  const chosen = failure < 0 ? choices.indexOf(winner) : choices.length;
  const routes = [...choices.map(c => ({ label: c.action, caption: c.destination ?? c.label, count: c.count, info: c.label + " · " + c.score.toFixed(2) })),
    { label: review, caption: text("支持团队", "Support team"), count: reviewCount, info: failure === 0 ? rules[0].label + " " + threshold : rules[failure]?.label ?? text("所有规则通过", "All checks passed") }];
  const action = routes[chosen].label;
  const decision = rules.length + 2;
  const last = decision + 1;
  const multi = queue.length > 1;
  const moving = playing && !reduced && detail === undefined;
  const policy = JSON.stringify([event, model, choices, checks, threshold, at]);
  const [previous, remember] = useState(policy);
  const [step, go] = useState(!autoPlay && multi ? last : 0);
  if (previous !== policy) {
    remember(policy);
    go(multi && (!playing || reduced) ? last : 0);
    show(undefined);
  }
  useEffect(() => {
    if (!moving || (!multi && step === last)) return;
    const timer = setTimeout(() => {
      if (step === last) select((at + 1) % queue.length);
      else {
        if (step === decision && expectedAction) setResults(prev => recordOutcome(prev, action, expectedAction));
        go(step + 1);
      }
    }, step === last ? 2000 : step === decision ? 1900 : 1000);
    return () => clearTimeout(timer);
  }, [moving, step, decision, last, at, multi, queue.length, policy, action, expectedAction]);
  useEffect(() => {
    if (detail === undefined) return;
    const close = (e: PointerEvent) => {
      if (!root.current?.querySelector("[data-info]")?.contains(e.target as Node)) show(undefined);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [detail]);
  const jump = (delta: number) => {
    play(false);
    select((at + delta + queue.length) % queue.length);
    go(last);
  };
  const highlightNode = (active: boolean) => active && "ring-fg-grey-400";
  const logo = "grid size-7 shrink-0 place-items-center rounded-lg bg-background shadow-sm ring-1 ring-fg-grey-200";
  const head = cn(nodeHeader, "gap-2.5 pt-1 pb-0 mb-2");
  const content = cn(inset, "bg-fg-grey-50 ring-inset ring-fg-grey-100");
  const icon = (i: number) => i === choices.length ? UserLinear : [StarsLinear, ChatRoundLinear, LetterLinear][i % 3];
  const color = (i: number) => i === choices.length ? "text-fg-black" : ["text-fg-violet-600", "text-fg-cyan-700", "text-fg-violet-700"][i % 3];
  const rows = choices.map((c, i) => ({ c, i })).sort((a,b) => b.c.score - a.c.score);
  const info = (id: number, content: string) => detail === id && <div id={hint} role="note" className={cn("absolute inset-x-1 top-full z-20 rounded-lg bg-background p-3 text-xs leading-[18px] shadow-lg ring-1 ring-fg-grey-200", !reduced && "motion-safe:animate-[forge-change-in_260ms_ease-out]")}>{content}</div>;
  const loopChip = "rounded-[5px] bg-fg-grey-100 px-1.5 text-[11px] leading-[18px]";
  const badge = results.known ? (text("准确率 ", "") + Math.round(100 * results.correct / results.known) + text("%", "% right")) : text("结构化输出", "Typed output");
  const tweak = (direction: number) => {
    const disabled = direction < 0 ? threshold <= 0 : threshold >= 1;
    return onThresholdChange && <button type="button" aria-label={direction < 0 ? text("降低阈值", "Lower") : text("提高阈值", "Raise")}
      className={cn(control, "size-5 cursor-pointer aria-disabled:cursor-default")} aria-disabled={disabled} onClick={() => {
        if (!disabled) onThresholdChange(Math.min(1, Math.max(0, Math.round(threshold * 100 + direction * 5) / 100)));
      }}>{direction < 0 ? <AltArrowLeftLinear size={12}/> : <AltArrowRightLinear size={12}/>}</button>;
  };
  const wire = (d: string, active: boolean) => <g>
    <path d={d} className={reduced ? undefined : "motion-safe:transition-[stroke] duration-300"} stroke={active ? "var(--fg-black)" : "currentColor"}/>
    {active && moving && <path d={d} pathLength="100" stroke="var(--fg-black)" strokeWidth="2.5" strokeDasharray="12 100" className="motion-safe:animate-[forge-decision-wire_600ms_cubic-bezier(.45,0,.25,1)_both]"/>}
  </g>;
  const sweep = (active: boolean) => active && moving && <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
    <span className="absolute inset-0 bg-linear-to-r from-transparent via-fg-black/5 to-transparent motion-safe:animate-[forge-decision-sweep_1150ms_cubic-bezier(.35,.05,.45,.95)_both]" />
  </span>;
  // Normalize measured centers to the SVG viewBox, including catalog scaling.
  const [ports, setPorts] = useState<number[]>([]);
  useLayoutEffect(() => {
    const grid = root.current?.querySelector<HTMLElement>("[data-loop-grid]");
    if (!grid || typeof ResizeObserver === "undefined") return;
    const nodes = [...grid.querySelectorAll<HTMLElement>("[data-loop-node]")];
    const measure = () => {
      const box = grid.getBoundingClientRect();
      if (!box.height || grid.offsetWidth < 700) return;
      const normalized = nodes.flatMap(node => {
        const rect = node.getBoundingClientRect();
        return [rect.top, rect.bottom].map(y => (y - box.top) * 440 / box.height);
      });
      setPorts(prev => normalized.length === prev.length && normalized.every((n, i) => Math.abs(n - prev[i]) < .05) ? prev : normalized);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    nodes.forEach(node => observer.observe(node));
    measure();
    return () => observer.disconnect();
  }, [routes.length]);
  const inputEnd = ports[1] ?? 294;
  const modelEnd = ports[3] ?? 172;
  const rulesStart = ports[4] ?? 200;
  const rulesY = (rulesStart + (ports[5] ?? 396)) / 2;
  const modelY = ((ports[2] ?? 0) + modelEnd) / 2;
  const routeY = (i: number) => ports[6 + i * 2] !== undefined
    ? (ports[6 + i * 2] + ports[7 + i * 2]) / 2
    : 198 - (routes.length - 1) * 31 - 3 + i * 62 + (i === choices.length ? 6 : 0);
  const reviewEnd = ports[7 + choices.length * 2] ?? routeY(choices.length) + 26;
  return <div ref={root} role="group" aria-label={typeof props.title === "string" ? props.title : text("决策循环", "Decision loop")} className={cn("@container w-full text-xs leading-4 text-fg-grey-700 wrap-anywhere", className)}
    onKeyDown={e => { if (detail !== undefined && e.key === "Escape") { e.stopPropagation(); show(undefined); } }}>
    <div data-loop-grid className="relative grid items-center gap-6 pb-11 @[700px]:grid-cols-[253fr_253fr_194fr] @[700px]:gap-x-[4.66%]">
      <svg aria-hidden="true" className="absolute inset-0 hidden size-full text-fg-grey-300 @[700px]:block" viewBox="0 0 772 440" preserveAspectRatio="none" fill="none" strokeWidth="1.4">
        {wire(`M253 198 H259 Q271 198 271 186 V${modelY+12} Q271 ${modelY} 283 ${modelY} H289`, step === 1)}
        {wire(`M415 ${modelEnd} V${rulesStart}`, step === 2)}
        {routes.map((_, i) => {
          const y = routeY(i);
          const r = Math.min(12,Math.abs(rulesY-y)/2) * Math.sign(rulesY-y);
          return <g key={i} strokeDasharray={i === choices.length ? "4 4" : undefined}>{wire(`M542 ${rulesY} H548 Q560 ${rulesY} 560 ${rulesY-r} V${y+r} Q560 ${y} 572 ${y} H578`, step === decision && chosen === i)}</g>;
        })}
        <g strokeDasharray="4 4">{wire(`M675 ${reviewEnd} V410 Q675 422 663 422 H138 Q126 422 126 410 V${inputEnd}`, step === last)}</g>
      </svg>
      <div data-loop-node className={cn(nodeStyle, "flex min-h-48 flex-col", highlightNode(step === 0))}>
        <div className={head}>
          <span className={cn(logo, source === "Intercom" ? "text-fg-black" : "text-fg-red-600")}>{source === "Intercom" ? <ChatRoundLinear size={16}/> : <LetterLinear size={16}/>}</span>
          <div className="min-w-0 flex-1"><p className={cn("text-[13px] font-medium text-fg-black", labelTracking(source ?? props.title))}>{source ?? props.title ?? text("决策循环", "Decision loop")}</p>
            <span className={cn("mt-0.5 block leading-[18px]", labelTracking(text("输入", "Input")))}>{text("输入", "Input")}</span></div>
          {!reduced && (multi || step < last) && <button className={control} type="button" aria-label={playing ? text("暂停", "Pause") : text("播放", "Play")} onClick={() => play(!playing)}>{playing ? "Ⅱ" : "▶"}</button>}
          {(!multi || (reduced && step < last)) && <button data-loop-controls type="button" className={rowAction} onClick={() => { if (step === decision && expectedAction) setResults(prev => recordOutcome(prev, action, expectedAction)); play(step === last); go(step === last ? 0 : step + 1); }}>{step === last ? text("重播", "Replay") : text("下一步", "Next")}</button>}
        </div>
        <div key={at} className={cn(content, "flex min-h-[132px] flex-1 flex-col gap-2 px-3 py-2.5 leading-[18px]", !reduced && "motion-safe:animate-[forge-change-in_460ms_ease-out]")}>
          {subject && <p className={cn("font-medium text-fg-black", labelTracking(subject))}>{subject}</p>}<p className="min-h-[54px]">{event}</p>
          {tags && <div className="flex flex-wrap gap-1">{tags.map((tag, i) => <span key={i} className={cn(loopChip, labelTracking(tag), i === 1 ? "bg-fg-violet-100 text-fg-violet-700" : i === 2 ? "bg-fg-green-100 text-fg-green-700" : "bg-fg-grey-200 text-fg-black")}>{tag}</span>)}</div>}
        </div>
        {multi && (!playing || reduced) && <div data-loop-controls className="flex items-center justify-center gap-2 pt-1 pb-1.5 tabular-nums">
          <button type="button" className={control} aria-label={text("上一事件", "Previous event")} onClick={() => jump(-1)}><AltArrowLeftLinear size={14}/></button>
          {at + 1} / {queue.length}
          <button type="button" className={control} aria-label={text("下一事件", "Next event")} onClick={() => jump(1)}><AltArrowRightLinear size={14}/></button>
        </div>}
      </div>
      <div className="relative grid gap-7 before:absolute before:inset-y-[-24px] before:left-1/2 before:border-l before:border-fg-grey-300 @[700px]:before:hidden">
        <div data-loop-node data-info={detail === -1 || undefined} className={cn(nodeStyle, "min-h-[172px]", highlightNode(step === 1))}>
          {sweep(step === 1)}
          <button type="button" aria-expanded={detail === -1} aria-describedby={detail === -1 ? hint : undefined} className={cn(head, "w-full rounded-lg text-left hover:bg-fg-grey-50 focus-visible:outline-accent")} onClick={() => show(detail === -1 ? undefined : -1)}>
            <span className={logo} aria-hidden><svg width="16" height="16" fill="currentColor">
              {[3, 8, 13].map(y => <g key={y}><circle cx="4" cy={y} r="1.7"/><circle cx="12" cy={y} r="1.7"/></g>)}
            </svg></span>
            <span className="flex-1"><span className={cn("block text-[13px] font-medium text-fg-black", labelTracking(model))}>{model}</span>{modelName}</span>
            <span className={cn(loopChip, labelTracking(badge))} title={results.known ? text("已知结果的决策数 ", "Decisions with known outcomes ") + results.known : undefined}>{badge}</span>
          </button>
          {info(-1, text("取最高分，分数相同时优先选择靠前的选项。", "Highest score wins. Ties follow input order."))}
          <div className={cn(content, "flex min-h-9 items-center gap-2 px-3 py-2")}><span className={cn("text-[11px]", labelTracking(text("选择", "Choice")))}>{text("选择", "Choice")}</span><span className={cn("flex-1 leading-[18px] text-fg-black", labelTracking(winner.label))}>{step ? winner.label : text("判断中…","Deciding…")}</span><span className={cn(loopChip, "bg-fg-grey-200 px-[5px] text-fg-black")}>{step ? winner.score.toFixed(2) : "—"}</span></div>
          <div className="mt-2 grid gap-0.5 px-1.5 pt-0.5 pb-0.5">{rows.map(({c, i}) => {
            const Icon = icon(i);
            return <div key={i} className="grid min-h-5 grid-cols-[minmax(0,96px)_1fr_32px] items-center gap-2">
            <span className={cn("flex items-center gap-1.5", labelTracking(c.label), step > 0 && c === winner && "font-medium text-fg-black")}><Icon className={cn("shrink-0",color(i))} size={14}/>{c.label}</span>
            <span className="h-1 overflow-hidden rounded bg-fg-grey-200"><span className={cn("block h-full rounded", c === winner ? "bg-foreground" : "bg-fg-grey-500", !reduced && step > 0 && "transition-[width] duration-700 ease-[cubic-bezier(.32,.72,.24,1)]")} style={{ width: (step ? c.score * 100 : 0) + "%" }}/></span>
            <span className="text-right tabular-nums">{step ? c.score.toFixed(2) : "—"}</span>
          </div>;})}</div>
        </div>
        <div data-loop-node className={cn(nodeStyle, "min-h-[196px]", highlightNode(step >= 2 && step < decision))}>
          {sweep(step >= 2 && step < decision)}
          <div className={head}><span aria-hidden="true" className={cn(logo,"font-mono")}>&lt;&gt;</span><div><p className={cn("text-[13px] font-medium text-fg-black", labelTracking(text("规则", "Rules")))}>{text("规则", "Rules")}</p><p className="mt-0.5 leading-[18px]">{text("全部通过才自动执行", "All checks must pass")}</p></div></div>
          <div className={cn(content, "grid")}>
            {rules.map((rule, i) => {
              const skip = failure >= 0 && i > failure;
              const checked = !skip && step >= i + 2;
              return <div key={i} className="flex min-h-[34px] flex-wrap items-center gap-[5px] px-2 text-[11px] leading-5">
                <span className={cn(loopChip, "px-[5px] text-[10px]", i ? "bg-fg-yellow-100 text-fg-yellow-700" : "bg-fg-red-50 text-fg-red-700")}>{i ? "AND" : "IF"}</span>
                {rule.label.split(/\s*([≤≥<>])\s*/).map((part, index) => index % 2 ? <span key={index} className="text-fg-green-700">{part}</span> :
                  part && <code key={index} className={cn("rounded-[5px] bg-fg-grey-100 px-1.5 leading-5", labelTracking(part))}>{part}</code>)}
                {!i && <span className="flex items-center rounded-md bg-fg-grey-200 tabular-nums text-fg-black">{tweak(-1)}{Number(threshold.toFixed(4))}{tweak(1)}</span>}
                <span aria-label={checked ? rule.passed ? text("通过", "Passed") : text("未通过", "Failed") : text("未检查", "Unchecked")} key={String(checked)} className={cn("ml-auto", checked && !reduced && "motion-safe:animate-[forge-checklist-pop_260ms_ease-out]", checked && (rule.passed ? "text-fg-green-700" : "text-fg-red-700"))}>
                  {checked ? rule.passed ? "✓" : "✕" : skip && step >= failure + 2 ? text("未检查", "Skipped") : moving ? <span className="block size-3 rounded-full border border-fg-grey-300 border-t-fg-black motion-safe:animate-[spin_800ms_linear_infinite]"/> : "·"}
                </span>
              </div>;
            })}
            <div className="flex min-h-[34px] flex-wrap items-center gap-[5px] px-2 text-[11px] leading-5"><span className={cn(loopChip,"bg-fg-green-100 px-[5px] text-[10px] text-fg-green-700")}>THEN</span>{text("自动执行", "Act alone")}<span className={cn(loopChip,"px-[5px] text-[10px]")}>ELSE</span>{text("转人工", "Review")}</div>
          </div>
        </div>
      </div>
      <div className="grid gap-2.5">
        {routes.map((route, i) => {
          const Icon = icon(i);
          const extra = Object.hasOwn(results.counts, route.label) ? results.counts[route.label] : 0;
          return <div className={cn("relative",i === choices.length && "mt-1.5")} key={i} data-info={detail === i || undefined}>
            <button data-loop-node type="button" aria-expanded={detail === i} aria-describedby={detail === i ? hint : undefined} onClick={() => show(detail === i ? undefined : i)}
              className={cn(nodeStyle, "flex min-h-[52px] w-full items-center gap-3 px-3 text-left hover:bg-fg-grey-50 focus-visible:outline-accent", highlightNode(step >= decision && chosen === i))}>
              <span className={cn(logo,color(i))}><Icon size={16}/></span><span className="flex-1"><span className={cn("block text-[13px] font-medium text-fg-black", labelTracking(route.label))}>{route.label}</span><span className="mt-0.5 block leading-[18px]">{route.caption}</span></span>
              {route.count !== undefined && <span key={extra} className={cn(loopChip, "px-[5px] tabular-nums", extra > 0 && !reduced && "motion-safe:animate-[forge-checklist-pop_360ms_ease-out]", step >= decision && chosen === i && "bg-fg-grey-200 text-fg-black")}>{route.count + extra}</span>}
            </button>
            {info(i, route.info)}
          </div>;
        })}
      </div>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 hidden size-full text-fg-grey-300 @[700px]:block" viewBox="0 0 772 440" preserveAspectRatio="none">
        {[[253,198],[289,modelY],[415,modelEnd],[415,rulesStart],[542,rulesY],[126,inputEnd],[675,reviewEnd],...routes.map((_,i) => [578,routeY(i)])].map(([cx,cy],i) =>
          <circle key={i} cx={cx} cy={cy} r="3.25" fill="var(--background)" stroke="currentColor" strokeWidth="1.5"/>)}
      </svg>
      <div className="relative -mb-10 text-center @[700px]:absolute @[700px]:inset-x-0 @[700px]:bottom-2 @[700px]:mb-0">
        <span className={cn(loopChip, "inline-block bg-background", labelTracking(text("学习", "Learn")), step === last && "bg-fg-grey-100 text-fg-black")}>{text("学习", "Learn")}</span>
        <span role="status" className={multi ? "sr-only" : "bg-background"}>{multi && step >= decision && <span className="sr-only">{subject ?? event} · {winner.label} {winner.score.toFixed(2)} → </span>}{step >= decision && routes[chosen].label}{step === last && " · " + feedback}</span>
      </div>
    </div>
  </div>;
}

export type DecisionCall = { kind?: string; confidence?: number; wireValue?: string; label: string; question: string; value: string; durationMs: number; costUsd: number };
export type DecisionRun = { subject?: string; source?: string; action?: string; destination?: string; input: string; calls: DecisionCall[]; result: string };
export type DecisionPipelineProps = PlaybackOptions & { runs: DecisionRun[]; initialStep?: number };

export function DecisionPipeline({ runs, locale = "zh", title, ...options }: DecisionPipelineProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  if (!runs.length || runs.some(run => !run.calls.length || run.calls.some(call =>
    !Number.isFinite(call.durationMs + call.costUsd) || (call.confidence !== undefined && !(call.confidence >= 0 && call.confidence <= 1)) || call.costUsd < 0 || call.durationMs < 0))) {
    return <p role="alert">{text("请检查调用记录、耗时与费用", "Check calls, durations and costs")}</p>;
  }
  return <PipelinePlayer key={JSON.stringify(runs)} {...options} title={title} locale={locale} runs={runs} />;
}


function PipelineWire({ wrap, active, reached, reduced, value }: {
  wrap: boolean; active: boolean; reached: boolean; reduced: boolean; value?: string;
}) {
  const port = cn("absolute z-10 size-[5px] rounded-full bg-background ring-1", active || reached ? "ring-fg-black" : "ring-fg-grey-400", !reduced && "transition-shadow duration-300");
  function line(path: string) {
    return <>
      <path d={path} vectorEffect="non-scaling-stroke" className={cn(active || reached ? "stroke-fg-black/35" : "stroke-fg-grey-300", !reduced && "transition-[stroke] duration-300")} />
      {active && <path d={path} pathLength="1" strokeDasharray=".14 1.86" strokeLinecap="round" strokeWidth="2" className="stroke-fg-black [stroke-dashoffset:-1.02] transition-[stroke-dashoffset] duration-[560ms] ease-linear starting:[stroke-dashoffset:0.14]" />}
    </>;
  }
  return <div aria-hidden className={cn("pointer-events-none absolute bottom-full left-1/2 z-10 flex h-12 w-0 items-center justify-center",
    wrap ? "@[720px]:w-[calc(200%+10rem)] @[720px]:h-[72px]" : "@[720px]:-left-20 @[720px]:top-[75px] @[720px]:h-0 @[720px]:w-20")}>
    <svg viewBox="0 0 8 48" className="absolute h-12 w-2 overflow-visible fill-none @[720px]:hidden">{line("M4 0V48")}</svg>
    <svg viewBox={wrap ? "0 0 568 72" : "0 0 80 8"} preserveAspectRatio="none" className={cn("absolute hidden w-full overflow-visible fill-none @[720px]:block",wrap ? "h-full" : "h-2")}>
      {line(wrap ? "M568 0V26Q568 36 558 36H10Q0 36 0 46V72" : "M0 4H80")}
    </svg>
    <span className={cn(port,"-top-[2.5px]",wrap ? "@[720px]:-right-[2.5px]" : "@[720px]:-left-[2.5px]")} />
    <span className={cn(port,"-bottom-[2.5px]",wrap ? "@[720px]:-left-[2.5px]" : "@[720px]:-right-[2.5px]")} />
    {reached && <span className={cn("absolute max-w-28 truncate rounded-[5px] bg-fg-grey-100 px-1.5 font-mono text-[11px] leading-[18px] text-fg-black @[720px]:max-w-[76px]",!wrap && "@[720px]:-top-6",!reduced && "transition-[opacity,scale] duration-[240ms,360ms] starting:scale-85 starting:opacity-0")}>{value}</span>}
  </div>;
}

function PipelinePlayer({ runs, title, initialStep = 0, autoPlay = true, motion, className, locale = "zh" }: DecisionPipelineProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const { root, open, set } = useTray();
  const [playing, play] = useState(autoPlay);
  const [index, select] = useState(0);
  const [stage, advance] = useState(() => Number.isInteger(initialStep) ? Math.max(0, Math.min(initialStep, runs[0].calls.length + 1)) : 0);
  const trayId = useId();
  const reduced = useReducedMotion(motion);
  const moving = !reduced && playing && open === undefined;
  const run = runs[index];
  const last = run.calls.length + 1;
  const end = stage === last && index === runs.length - 1;
  const completed = run.calls.slice(0, stage);
  const total = completed.reduce((sum, c) => sum + c.costUsd, 0);
  const duration = Number(completed.reduce((sum, c) => sum + c.durationMs, 0).toFixed(6));
  const metrics = completed.length + text(" 次调用", " calls") + " · " + duration + " ms · $" + total.toFixed(5);
  const jump = (delta: number) => {
    const next = (index + delta + runs.length) % runs.length;
    select(next);
    advance(runs[next].calls.length + 1);
    set(undefined);
  };
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => {
      if (stage === last) { select((index + 1) % runs.length); advance(0); }
      else advance(stage + 1);
    }, stage === last ? 3600 : 1800);
    return () => clearTimeout(timer);
  }, [moving, stage, index, last, runs.length]);
  const nodes = [{ label: run.source ?? title ?? text("请求", "Request"), value: run.input },
    ...run.calls, { label: run.action ?? text("执行", "Action"), value: run.result }];
  const captions = locale === "zh" ? ["信息提取", "事实核对", "推理", "决策"] : ["Extraction", "Fact check", "Inference", "Decision"];
  const card = "relative flex h-[150px] w-full min-w-0 flex-col gap-2 rounded-xl bg-background p-1.5 text-left shadow-sm ring-1 ring-fg-grey-200";
  const reveal = !reduced && "transition-[opacity,filter,translate] duration-[420ms] ease-[cubic-bezier(.32,.72,.24,1)] starting:translate-y-1.5 starting:opacity-0 starting:blur-[6px]";
  return <div ref={root} data-motion={motion ?? "auto"} className={cn("@container w-full text-xs leading-4 text-fg-grey-700 wrap-anywhere", className)}
    onKeyDown={e => { if (open !== undefined && e.key === "Escape") { e.stopPropagation(); root.current?.querySelector<HTMLButtonElement>("[aria-expanded=true]")?.focus(); set(undefined); } }}>
    <p className="sr-only" role="status">{index + 1} / {runs.length} · {stage === last && run.result} {metrics}</p>
    <ol className="grid gap-y-12 @[720px]:grid-cols-3 @[720px]:gap-x-20 @[720px]:gap-y-[72px]">
      {nodes.map((node, i) => {
        const call = run.calls[i - 1];
        const reached = stage >= i;
        const active = moving && i === stage + 1;
        const wrap = i % 3 === 0;
        const Icon = !i ? (run.source === "Intercom" ? ChatRoundLinear : LetterLinear)
          : call ? [MagniferLinear, CheckCircleLinear, ShareLinear, ShareLinear][(i - 1) % 4]
          : run.destination === "Stripe" ? CardSendBoldDuotone : run.destination === "Linear" ? StarsLinear : UserLinear;
        const caption = !i ? text("输入", "Input") : call ? call.kind ?? captions[i - 1] ?? text("调用", "Call") : run.destination ?? text("结果", "Result");
        const incoming = nodes[i - 1]?.value;
        const wire = i === 1 ? text("文本", "text") : run.calls[i - 2]?.wireValue ?? incoming;
        const status = active ? text("处理中", "Working") : reached ? text("完成", "Done") : text("等待", "Waiting");
        const body = <>
          <span className="flex h-10 items-center gap-2.5 px-1.5 pt-1.5 pb-0.5">
            <span key={"logo-" + index} className={cn("grid size-7 shrink-0 place-items-center rounded-lg ring-1 ring-fg-grey-200", !i && "text-fg-black", i === last && "text-fg-violet-600", call && i === 4 && "-scale-x-100", reveal)}><Icon size={16}/></span>
            <span key={"heading-" + index} className={cn("min-w-0 flex-1 text-[13px] leading-4", reveal)}>
              <span className={cn("block truncate font-medium text-fg-black", labelTracking(node.label))}>{node.label}</span>
              <span className={cn("block truncate text-xs text-fg-grey-600",labelTracking(caption))}>{caption}</span>
            </span>
            {!!i && (active ? <span aria-hidden className="size-3 animate-[forge-spin_800ms_linear_infinite] rounded-full border-2 border-fg-grey-300 border-t-fg-black motion-reduce:animate-none"/> :
              reached ? <svg aria-hidden viewBox="0 0 12 12" className={cn("size-3 fill-none stroke-fg-green-700", !reduced && "animate-[forge-rule-result_260ms_ease-out_both]")}><path d="m2.5 6.5 2.4 2.2L10 3.5" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.6" /></svg> : <span aria-hidden className="size-1.5 rounded-full bg-fg-grey-500" />)}
            {!i && !reduced && <button type="button" className={cn(control,"cursor-pointer transition-colors duration-[140ms]")} aria-label={playing ? text("暂停", "Pause") : text("播放", "Play")} onClick={() => play(!playing)}>{playing ? <PauseLinear size={12}/> : <PlayBoldDuotone size={12}/>}</button>}
          </span>
          <span key={"values-" + index} className={cn("grid rounded-lg bg-fg-grey-50 px-3 ring-1 ring-inset ring-fg-grey-100", i ? "h-16 py-2" : "h-[82px] content-center gap-1.5 py-2.5 leading-[18px]")}>
            {!i ? <><span className={cn("truncate font-medium text-fg-black", labelTracking(run.subject),reveal)}>{run.subject ?? text("请求", "Request") + " " + (index + 1)}</span><span className={cn("line-clamp-2",reveal)} title={run.input}>{run.input}</span></> :
              [[call ? text("问题", "Asks") : text("结果", "Result"), call ? call.question : reached && node.value],
               [call ? text("回答", "Answer") : text("调用", "Calls"), reached && (call ? node.value : completed.length + text(" 次模型调用", " model calls"))]].map(([label,value],j) =>
                <span key={j} className="flex min-w-0 items-center gap-2.5 leading-5"><span className={cn("w-[46px] shrink-0 text-xs text-fg-grey-600",labelTracking(label))}>{label}</span>
                  {value ? <span className={cn("min-w-0 truncate", labelTracking(value), reveal, !call && j === 0 ? "max-w-full rounded-[5px] bg-fg-green-50 px-1.5 font-medium text-fg-green-800" : j === 1 ? "flex-1 font-medium text-fg-black" : "flex-1")} title={String(value)}>{value}</span> : <span className={cn("h-2 w-[42%] rounded bg-fg-grey-200", active && "bg-linear-to-r from-transparent via-background/70 to-transparent bg-size-[200%_100%] animate-[forge-shimmer_1400ms_linear_infinite]")}/>}
                  {j === 1 && reached && call?.confidence !== undefined && <span className={cn("rounded-[5px] bg-fg-grey-200/60 px-[5px] text-[11px] leading-[18px] font-medium text-fg-black tabular-nums", reveal)}>{call.confidence.toFixed(2)}</span>}
                </span>)}
          </span>
          {!!i && <span className="flex justify-between gap-2 px-1.5 pb-0.5 text-[11px] leading-4 text-fg-grey-600 tabular-nums">
            {!reached ? "–" : <><span className="truncate">{call ? call.durationMs.toFixed(2) + " ms" : duration.toFixed(2) + text(" ms 合计"," ms total")}</span><span>${(call ? call.costUsd : total).toFixed(5)}</span></>}
          </span>}
        </>;
        return <li key={i} aria-current={stage === i ? "step" : undefined} className="relative min-w-0">
          {i > 0 && <PipelineWire wrap={wrap} active={active} reached={reached} reduced={reduced} value={wire} />}
          {!i ? <div className={card}>{body}
            {(!playing || reduced) && <div data-runs="" className={cn("absolute inset-x-0 bottom-full flex items-center justify-center gap-1 rounded-t-xl bg-fg-grey-100 py-1", !reduced && "animate-[forge-review-in_340ms_ease-out_both]")}>
              <button className={control} type="button" aria-label={text("上一轮", "Previous run")} onClick={() => jump(-1)}><AltArrowLeftLinear size={14}/></button>
              {index + 1} / {runs.length}
              <button className={control} type="button" aria-label={text("下一轮", "Next run")} onClick={() => jump(1)}><AltArrowRightLinear size={14}/></button>
              <button className={rowAction} type="button" onClick={() => {
                if (stage === last) { select((index + 1) % runs.length); advance(0); }
                else advance(stage + 1);
              }}>{end ? text("重播","Replay") : text("下一步","Next")}</button>
            </div>}
          </div> : <div data-tray={open === i || undefined}>
            <button type="button" aria-expanded={open === i} aria-controls={open === i ? trayId : undefined} onClick={() => set(open === i ? undefined : i)}
              className={cn(card, "cursor-pointer focus-visible:outline-accent hover:opacity-100 focus-visible:opacity-100", !reached && !active && "opacity-60", !reduced && "transition-opacity duration-300")}>
              {body}<span className="sr-only">{status} · {text("详情", "Details")}</span>
            </button>
            {open === i && <div id={trayId} className={cn("relative z-20 rounded-b-xl bg-fg-grey-100 px-3 py-2 text-xs leading-[18px] shadow-sm @[720px]:absolute @[720px]:inset-x-0 @[720px]:py-1.5", Math.floor(i/3) % 2 ? "@[720px]:top-full" : "@[720px]:bottom-full @[720px]:rounded-t-xl @[720px]:rounded-b-none", !reduced && "animate-[forge-review-in_340ms_ease-out_both]")}>
              <p className="truncate" title={call?.question}>{status} · {call?.question ?? text("结果", "Result")}</p>
              <p className="truncate" title={stage >= i - 1 ? incoming : undefined}>{text("输入", "Input")} · {stage >= i - 1 ? incoming : "—"}</p>
              <p className="truncate" title={reached ? node.value : undefined}>{text("输出", "Output")} · {reached ? node.value : "—"}</p>
            </div>}
          </div>}
        </li>;
      })}
    </ol>
  </div>;
}

/** null matches any value. Ranges are inclusive unless an endpoint is marked exclusive. */
export type DecisionCondition = null | string[] | {
  min?: number;
  max?: number;
  excludeMin?: boolean;
  excludeMax?: boolean;
};
export type DecisionRule = { tone?: "green" | "red" | "yellow"; note?: string; nextIcon?: ReactNode; conditions: DecisionCondition[]; output: string; next: string };
export type DecisionTableProps = PlaybackOptions & {
  request: string;
  sourceIcon?: ReactNode;
  version?: string;
  recent?: ReactNode;
  /** Display values are presentation-only. Conditions always evaluate value. */
  inputs: { label: string; value: string | number; display?: string }[];
  /** Render the completed evaluation without playback. */
  showResult?: boolean;
  /** Called after the result has been visible for 3.8 s during automatic playback. */
  onNextRequest?: () => void;
  /** First matching rule wins. Conditions follow the order of inputs. */
  rules: DecisionRule[];
};

function evaluate(condition: DecisionCondition, value: string | number) {
  if (condition === null) return { label: "—", pass: true };
  if (Array.isArray(condition)) {
    if (!condition.length || typeof value !== "string") return;
    return { label: condition.join(" / "), pass: condition.includes(value) };
  }
  const { min, max, excludeMin, excludeMax } = condition;
  if (typeof value !== "number" || (min === undefined && max === undefined) ||
    (min !== undefined && !Number.isFinite(min)) || (max !== undefined && !Number.isFinite(max)) ||
    (min !== undefined && max !== undefined && (min > max || (min === max && (excludeMin || excludeMax))))) return;
  const label = min === undefined ? (excludeMax ? "< " : "≤ ") + max :
    max === undefined ? (excludeMin ? "> " : "≥ ") + min :
      (excludeMin ? "(" : "[") + min + ", " + max + (excludeMax ? ")" : "]");
  const pass = (min === undefined || (excludeMin ? value > min : value >= min)) &&
    (max === undefined || (excludeMax ? value < max : value <= max));
  return { label, pass };
}

export function DecisionTable(props: DecisionTableProps) {
  return <RulePlayer key={JSON.stringify([props.request, props.inputs, props.rules.map(({ tone, note, conditions, output, next }) => [tone, note, conditions, output, next])])} {...props}/>;
}

function RulePlayer({ request, sourceIcon, version, recent, inputs, rules, showResult, onNextRequest, locale = "zh", title, autoPlay = true, motion, className }: DecisionTableProps) {
  const reduced = useReducedMotion(motion);
  const { root, open, set } = useTray();
  const [row, focus] = useState(0);
  const [playing, play] = useState(autoPlay);
  const [step, advance] = useState(0);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const rows = rules.map(rule => rule.conditions.map((condition, i) => evaluate(condition, inputs[i]?.value)));
  const match = rows.findIndex(cells => cells.every(cell => cell?.pass));
  const last = match < 0 ? rows.length : match + 1;
  const frames = rows.slice(0,last).flatMap((cells,i) => {
    const failure = cells.findIndex(cell => !cell?.pass);
    const columns = cells.flatMap((_,col) => (failure < 0 || col <= failure) ? [col] : []);
    return (columns.length ? columns : [-1]).map(col => ({ i, col }));
  });
  const animated = autoPlay && !reduced;
  const limit = animated ? frames.length : last;
  const done = !!showResult || step >= limit;
  const current = done ? undefined : animated ? frames[step] : { i: step, col: -1 };
  const scan = current?.i ?? last;
  useEffect(() => {
    if (!playing || reduced || done || open !== undefined) return;
    const timer = setTimeout(() => advance(step + 1), step === 0 ? 430 : 205);
    return () => clearTimeout(timer);
  }, [playing, reduced, done, step, open]);
  useEffect(() => {
    if (!done || !animated || !playing || showResult || !onNextRequest || open !== undefined) return;
    const timer = setTimeout(onNextRequest, 3800);
    return () => clearTimeout(timer);
  }, [done, animated, playing, showResult, onNextRequest, open]);
  useEffect(() => {
    if (!done || match < 0 || reduced || showResult) return;
    const hit = root.current?.querySelector<HTMLElement>('tbody tr[aria-current="step"]');
    const sweep = hit?.animate?.([
      { backgroundPosition: "100% 0" }, { backgroundPosition: "-100% 0" },
    ], { duration: 900, easing: "cubic-bezier(.32,.72,.24,1)" });
    return () => sweep?.cancel();
  }, [done, match, reduced, root, showResult]);
  if (!inputs.length || !rules.length || inputs.some(input => typeof input.value === "number" && !Number.isFinite(input.value)) ||
    rows.some(row => row.length !== inputs.length || row.some(cell => !cell))) {
    return <p role="alert">{text("请检查输入类型、条件数量和区间", "Check input types, condition counts and ranges")}</p>;
  }
  const [person, ...details] = request.split(" · ");
  const source = details.join(" · ");
  const outputStyle = (rule: DecisionRule) => cn("inline-flex h-6 items-center rounded-md px-2 text-xs font-medium", labelTracking(rule.output),
    rule.tone === "red" ? "bg-fg-red-100 text-fg-red-700 dark:bg-fg-red-500/15 dark:text-fg-red-300" : rule.tone === "yellow" ? "bg-fg-yellow-50 text-fg-yellow-800 dark:bg-fg-yellow-500/15 dark:text-fg-yellow-300" :
      rule.tone === "green" ? "bg-fg-green-50 text-fg-green-800 dark:bg-fg-green-500/15 dark:text-fg-green-300" : "bg-fg-grey-100");
  const destination = (rule: DecisionRule) => <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-[5px] bg-background ring-1 ring-fg-grey-100">{rule.nextIcon ?? <LetterLinear size={14}/>}</span>;
  return <div ref={root} className={cn("@container w-full rounded-2xl bg-background px-3.5 text-[13px] leading-5 text-fg-grey-700 shadow-sm ring-1 ring-fg-grey-200", className)}
    onKeyDown={e => { if (open !== undefined && e.key === "Escape") { e.stopPropagation(); set(undefined); } }}>
    <div className="mb-3 flex min-h-[38px] flex-wrap items-center gap-2 pl-1 pr-0.5 pt-3.5">
      <span aria-hidden className="grid size-4 grid-cols-3 gap-[1.5px] text-fg-black">
        {[1,0,0,1,1,0,1,1,1].map((v,i) => <span key={i} className={cn(v ? "bg-current" : "bg-fg-grey-200", !!v && animated && playing && !done && "animate-[forge-skeleton-pulse_1.2s_ease-in-out_infinite]")} style={{animationDelay:i*80+"ms"}} />)}
      </span>
      <span className={cn("font-medium text-fg-black",labelTracking(title ?? text("决策表", "Decision table")))}>{title ?? text("决策表", "Decision table")}</span>
      {version && <span className="rounded-[5px] bg-fg-grey-100 px-1.5 text-[11.5px] leading-5">{version}</span>}
      <span className="ml-auto text-xs">{rules.length} {text("条规则", "rules")}</span>
      <span className="flex h-6 items-center gap-1.5 rounded-[7px] pl-[3px] pr-2 text-xs ring-1 ring-fg-grey-200" title={text("首条命中即停止","First matching rule wins")}>
        <b className="grid size-[18px] place-items-center rounded bg-foreground font-normal text-background">F</b><span className={labelTracking(text("首条命中","First"))}>{text("首条命中","First")}</span>
      </span>
    </div>
    <div className="mb-3 flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl bg-fg-grey-50 px-3 py-2.5 ring-1 ring-fg-grey-100">
      <div className={cn("mr-auto flex min-w-0 items-center gap-2.5 leading-4 wrap-anywhere", !reduced && !showResult && "animate-[forge-fade-up_360ms_ease-out]")}>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-fg-grey-200 text-fg-grey-800">{person.slice(0,1)}</span>
        <div><p className="font-medium text-fg-black">{person}</p>{source && <p className="flex items-center gap-1 text-xs leading-4">{sourceIcon && <span aria-hidden className="shrink-0">{sourceIcon}</span>}{source}</p>}</div>
      </div>
      <div className={cn("flex flex-wrap gap-1.5", !reduced && !showResult && "animate-[forge-fade-up_360ms_ease-out]")}>
        {inputs.map((input,i) => <span key={i} className={cn("inline-flex min-h-[26px] items-center gap-1.5 rounded-[7px] bg-background px-[9px] text-xs shadow-sm wrap-anywhere", !reduced && "transition-[background-color,box-shadow] duration-200", current?.col === i && "ring-1 ring-fg-black bg-fg-grey-50")}>
          <span className={labelTracking(input.label)}>{input.label}</span> <b className={cn("font-medium text-fg-black",labelTracking(input.display ?? input.value))}>{input.display ?? input.value}</b></span>)}
      </div>
    </div>
    <div className="relative">
    <div tabIndex={0} className="overflow-x-auto rounded-xl ring-1 ring-fg-grey-200 focus-visible:outline-2 focus-visible:outline-offset-2" role="region" aria-label={text("规则明细", "Rules")}>
      <table className="w-full text-left whitespace-nowrap">
        <caption className="sr-only">{text("首条命中的规则决定结果", "First matching rule wins")}</caption>
        <thead><tr className="h-[47.5px] font-medium text-fg-black"><th scope="col" className="w-[34px] min-w-[34px] text-center text-[11.5px] font-normal text-fg-grey-700">F</th>
          {inputs.map((input,i) => <th key={i} scope="col" className={cn("min-w-[80px] px-2.5 font-medium leading-4", !reduced && "transition-shadow duration-200", current?.col === i && "shadow-[inset_0_-2px_currentColor]")}>
            <span className={labelTracking(input.label)}>{input.label}</span><span className="block text-[11px] leading-4 font-normal text-fg-grey-600">{typeof input.value}</span></th>)}
          <th scope="col" className="border-l border-fg-grey-200 px-3 font-medium"><span className={labelTracking(text("决策","Decision"))}>{text("决策","Decision")}</span></th>
          <th scope="col" className="px-3 font-medium"><span className={labelTracking(text("下一步","Next step"))}>{text("下一步","Next step")}</span></th>
        </tr></thead>
        <tbody>{rows.map((cells,i) => {
          const rule = rules[i];
          const failure = cells.findIndex(cell => !cell?.pass);
          const hit = done && match === i;
          const active = hit || (!done && scan === i);
          return <tr key={i} tabIndex={i === row ? 0 : -1} onFocus={() => focus(i)} aria-expanded={open === i}
            aria-current={active ? "step" : undefined} data-tray={open === i || undefined}
            className={cn("h-11 cursor-pointer border-t border-fg-grey-100 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
              !reduced && "transition-[background-color,opacity] duration-[240ms,320ms]",
              (i < scan && !hit || done && !hit) && "opacity-55 hover:opacity-100 focus-visible:opacity-100", active && "bg-fg-grey-100 text-fg-black", hit && "bg-fg-grey-100 text-fg-black", hit && !reduced && !showResult && "bg-[linear-gradient(90deg,transparent_35%,var(--fg-grey-200)_50%,transparent_65%)] bg-size-[200%_100%] bg-position-[100%_0]")}
            onClick={e => { focus(i); e.currentTarget.focus(); set(open === i ? undefined : i); }}
            onKeyDown={e => {
              if (e.metaKey || e.ctrlKey || e.altKey) return;
              if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(open === i ? undefined : i); return; }
              const to = e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : e.key === "ArrowUp" ? i-1 : e.key === "ArrowDown" ? i+1 : undefined;
              if (to !== undefined) {
                e.preventDefault();
                const target = root.current?.querySelectorAll<HTMLTableRowElement>("tbody tr")[to];
                if (!target) return;
                set(undefined);
                focus(to);
                target.scrollIntoView?.({ block: "nearest", inline: "nearest" });
                target.focus({ preventScroll: true });
              }
            }}>
            <th scope="row" className={cn("text-center text-xs font-normal", active && "shadow-[inset_2px_0_currentColor]")}>{i+1}
              <span className="sr-only">{hit ? text("命中","Matched") : i < scan ? text("未命中","Failed") : text("未完成","Pending")}</span>
            </th>
            {cells.map((cell,col) => {
              const checked = (failure < 0 || col <= failure) && (i < scan || (scan === i && col <= (current?.col ?? -1)));
              const condition = rule.conditions[col];
              return <td key={col} className={cn("px-2.5",active && col === current?.col && "bg-fg-grey-200")}>
                {Array.isArray(condition) ? condition.map(value => <span key={value} className={cn("mr-[3px] inline-flex rounded-[5px] bg-fg-grey-200/60 px-[5px] text-[11.5px] leading-5", labelTracking(value))}>{value}</span>) : cell?.label}
                <span aria-hidden={!checked} className={cn("ml-1.5 inline-grid size-4 place-items-center rounded-full align-middle text-[10px] leading-4", !checked && "invisible", checked && !reduced && !showResult && "animate-[forge-rule-result_260ms_cubic-bezier(.32,.72,.24,1)]", cell?.pass ? "bg-fg-green-100 text-fg-green-800" : "bg-fg-red-100 text-fg-red-700")}>{checked && (cell?.pass ? "✓" : "✕")}</span>
              </td>;
            })}
            <td className="border-l border-fg-grey-200 px-3"><span className={outputStyle(rule)}>{rule.output}</span></td>
            <td className="px-3 text-fg-black"><span className={cn("flex items-center gap-1.5 text-xs",labelTracking(rule.next))}>{destination(rule)}{rule.next}</span></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {open !== undefined && <div data-tray className="absolute left-0 z-20 w-full max-w-[340px] rounded-xl bg-background p-3 shadow-lg ring-1 ring-fg-grey-200 wrap-anywhere @[400px]:left-10"
      style={open < rows.length/2 ? { top: 96 + open*44 } : { bottom: 4 + (rows.length-open)*44 }}>
      <div className="flex items-center justify-between gap-2 font-medium text-fg-black">{text("规则","Rule")} {open+1}
        <span className={chip}>{rows[open].every(cell => cell?.pass) ? text("符合条件","Matches") : text("不符合条件","Doesn’t match")}</span>
      </div>
      <div className={cn(inset,"my-2 grid gap-2 p-2.5 text-xs leading-[18px]")}>
        {rows[open].map((cell,i) => <div key={i} className="grid grid-cols-[1fr_2fr_auto] items-center gap-2">
          <span>{inputs[i].label}</span>
          <span><b className="font-medium text-fg-black">{inputs[i].display ?? inputs[i].value}</b> · {rules[open].conditions[i] === null ? text("任意","Any") : cell?.label}</span>
          <span className={cn("grid size-4 place-items-center rounded-full",cell?.pass ? "bg-fg-green-100 text-fg-green-800" : "bg-fg-red-100 text-fg-red-700")}>{cell?.pass ? "✓" : "✕"}</span>
        </div>)}
      </div>
      {rules[open].note ?? rules[open].output + " → " + rules[open].next}
    </div>}
    </div>
    <div className="-mx-3.5 mt-3 flex min-h-14 flex-wrap items-center gap-2 border-t border-fg-grey-100 py-2 pl-[18px] pr-3.5 text-xs">
      <p className="mr-auto text-[12.5px] leading-5" role="status">{!done ? text("检查规则", "Checking rule") + " " + (scan + 1) + " / " + rows.length :
        match < 0 ? text("没有匹配的规则", "No matching rule") : <>
          <span className="sr-only">{"#" + (match + 1) + " · " + rules[match].output + " → " + rules[match].next}</span>
          <span aria-hidden className="flex flex-wrap items-center gap-2">{text("规则","Rule")} {match+1} → <span className={outputStyle(rules[match])}>{rules[match].output}</span>
            {destination(rules[match])}<span className={labelTracking(rules[match].next)}>{rules[match].next}</span></span>
        </>}</p>
      {!done && animated && <button type="button" className={rowAction} onClick={() => play(!playing)}>{playing ? text("暂停","Pause") : text("播放","Play")}</button>}
      {!showResult && (done || !playing || !animated) && <button type="button" className={rowAction} onClick={() => {
        if (done) { advance(0); play(autoPlay); } else advance(step+1);
      }}>{done ? text("重播","Replay") : text("下一步","Next")}</button>}
      {recent}
    </div>
  </div>;
}

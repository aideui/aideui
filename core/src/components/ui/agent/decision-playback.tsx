"use client";

import { LetterLinear, StarsLinear, UserLinear, ChatRoundLinear, AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { rowAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick } from "./agent-utils";
import { type PlaybackOptions, control, inset } from "../../../internal/decision-players";

export { DecisionPipeline, DecisionTable } from "../../../internal/decision-players";
export type { DecisionCall, DecisionRun, DecisionPipelineProps, DecisionCondition, DecisionRule, DecisionTableProps } from "../../../internal/decision-players";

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
const nodeHeader = "flex min-h-10 items-center px-1.5";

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

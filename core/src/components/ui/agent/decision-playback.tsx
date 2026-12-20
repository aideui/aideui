"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AgentCard, SoftBadge, rowAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

type PlaybackOptions = {
  title?: ReactNode;
  /** Start the demonstration on mount. Reduced motion uses manual stepping. */
  autoPlay?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function Playback({ title, autoPlay = true, motion, locale = "zh", className, last, children }: PlaybackOptions & {
  last: number;
  children: (step: number, moving: boolean) => ReactNode;
}) {
  const reduced = useReducedMotion(motion);
  const [playing, setPlaying] = useState(autoPlay);
  const [index, setIndex] = useState(0);
  const done = index >= last;
  const moving = playing && !reduced && !done;
  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => setIndex(index + 1), 1150);
    return () => clearTimeout(timer);
  }, [index, moving]);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  return (
    <AgentCard title={title} className={cn("w-full", className)} bodyClassName="@container py-4 text-xs leading-5 text-fg-grey-700 wrap-anywhere"
      footer={<div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="mr-auto tabular-nums text-fg-grey-500">{Math.min(index, last) + 1} / {last + 1}</span>
        {!done && !reduced && <button type="button" className={rowAction} onClick={() => setPlaying(!playing)}>{moving ? text("暂停", "Pause") : text("播放", "Play")}</button>}
        <button type="button" className={rowAction} onClick={() => {
          setPlaying(done);
          setIndex(done ? 0 : index + 1);
        }}>{done ? text("重播", "Replay") : text("下一步", "Next")}</button>
      </div>}>
      {children(Math.min(index, last), moving)}
    </AgentCard>
  );
}

const panel = "relative min-w-0 rounded-xl border border-fg-grey-200 bg-background p-3";
const heading = "mb-2 font-medium text-fg-black";
const highlight = "border-accent bg-accent/5";

export type DecisionChoice = { label: string; score: number; action: string; count?: number };
export type DecisionLoopProps = PlaybackOptions & {
  event: string;
  model: string;
  /** Highest score wins. Ties preserve input order. */
  choices: DecisionChoice[];
  /** Minimum automatic score, from 0 to 1. */
  threshold: number;
  checks?: { label: string; passed: boolean }[];
  review: string;
  feedback: string;
};

/** Illustrates a routing policy without performing the action. */
export function DecisionLoop({ event, model, choices, threshold, checks = [], review, feedback, locale = "zh", title, ...options }: DecisionLoopProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const valid = (n: number) => Number.isFinite(n) && n >= 0 && n <= 1;
  if (!choices.length || !valid(threshold) || choices.some(c => !valid(c.score))) {
    return <p role="alert">{text("请提供候选项，并将分数与阈值设为 0 到 1", "Provide choices and scores and threshold between 0 and 1")}</p>;
  }
  const winner = choices.reduce((a, b) => b.score > a.score ? b : a);
  const rules = [{ label: text("分数", "Score") + " ≥ " + threshold, passed: winner.score >= threshold }, ...checks];
  const automatic = rules.every(rule => rule.passed);
  const routes = [...choices.map(c => ({ label: c.action, count: c.count, chosen: automatic && c === winner })),
    { label: review, count: undefined, chosen: !automatic }];
  const decision = rules.length + 2;
  return (
    <Playback key={JSON.stringify([event, model, choices, rules])} {...options} locale={locale} last={decision + 1} title={title ?? text("决策循环", "Decision loop")}>
      {step => <>
        <div className="grid items-center gap-3 @[36rem]:grid-cols-[1fr_1.35fr_1fr] @[36rem]:gap-7">
          <div className={cn(panel, step === 0 && highlight)}>
            <p className={heading}>{text("输入事件", "Event")}</p>{event}
          </div>
          <div className="relative grid gap-3 before:absolute before:-top-3 before:left-1/2 before:h-3 before:border-l before:border-accent @[36rem]:before:top-1/2 @[36rem]:before:-left-7 @[36rem]:before:h-0 @[36rem]:before:w-7 @[36rem]:before:border-t">
            <div className={cn(panel, step === 1 && highlight)}>
              <p className={heading}>{model}</p>
              {choices.map((c, i) => <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                <span className={cn(step >= 1 && c === winner && "font-semibold text-accent")}>{c.label}</span>
                <span className="h-1 overflow-hidden rounded bg-fg-grey-100"><span className="block h-full bg-accent" style={{ width: (step >= 1 ? c.score * 100 : 0) + "%" }} /></span>
                <span className="tabular-nums">{step >= 1 ? c.score : "—"}</span>
              </div>)}
            </div>
            <div className={cn(panel, "before:absolute before:-top-3 before:left-1/2 before:h-3 before:border-l before:border-accent", step >= 2 && step < decision && highlight)}>
              <p className={heading}>{text("全部通过才自动执行", "All checks must pass")}</p>
              {rules.map((rule, i) => <div key={i} className="flex justify-between gap-2">
                <span>{rule.label}</span>
                <span className={cn(step >= i + 2 && (rule.passed ? "text-fg-green-500" : "text-fg-red"))}>{step < i + 2 ? "·" : rule.passed ? "✓" : "✕"}</span>
              </div>)}
            </div>
          </div>
          <div className="relative grid gap-2 @[36rem]:before:absolute @[36rem]:before:-left-3.5 @[36rem]:before:inset-y-6 @[36rem]:before:border-l @[36rem]:before:border-fg-grey-300 @[36rem]:after:absolute @[36rem]:after:top-1/2 @[36rem]:after:-left-7 @[36rem]:after:w-3.5 @[36rem]:after:border-t @[36rem]:after:border-accent">
            {routes.map((route, i) => {
              const selected = step >= decision && route.chosen;
              return <div key={i} className={cn(panel, "flex items-center justify-between gap-1 @[36rem]:before:absolute @[36rem]:before:-left-3.5 @[36rem]:before:w-3.5 @[36rem]:before:border-t", selected ? "border-accent bg-accent/5 text-accent before:border-accent" : "before:border-fg-grey-200")}>
                <span>{selected && "✓ "}{route.label}</span>{route.count !== undefined && <span>{route.count}</span>}
              </div>;
            })}
          </div>
        </div>
        <div role="status" className="mt-3 rounded-b-xl border-x border-b border-dashed border-fg-grey-300 px-3 pb-2 text-center">
          {step >= decision && <SoftBadge tone={automatic ? "green" : "yellow"}>{automatic ? winner.action : review}</SoftBadge>}
          {step > decision && <p className="mt-2">↶ {text("反馈", "Feedback")} · {feedback}</p>}
        </div>
      </>}
    </Playback>
  );
}

export type DecisionCall = { label: string; question: string; value: string; durationMs: number; costUsd: number };
export type DecisionRun = { input: string; calls: DecisionCall[]; result: string };
export type DecisionPipelineProps = PlaybackOptions & { runs: DecisionRun[] };

export function DecisionPipeline({ runs, locale = "zh", title, ...options }: DecisionPipelineProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  if (!runs.length || runs.some(run => !run.calls.length || run.calls.some(call =>
    !Number.isFinite(call.durationMs + call.costUsd) || call.costUsd < 0 || call.durationMs < 0))) {
    return <p role="alert">{text("请检查调用记录、耗时与费用", "Check calls, durations and costs")}</p>;
  }
  const frames = runs.flatMap((run, index) => Array.from({ length: run.calls.length + 2 }, (_, stage) => ({ run, index, stage })));
  return (
    <Playback key={JSON.stringify(runs)} {...options} locale={locale} last={frames.length - 1} title={title ?? text("决策调用链", "Decision pipeline")}>
      {(step, moving) => {
        const { run, index, stage } = frames[step];
        const completed = run.calls.slice(0, stage);
        const total = completed.reduce((sum, c) => sum + c.costUsd, 0);
        const duration = completed.reduce((sum, c) => sum + c.durationMs, 0);
        const nodes = [
          { label: text("输入", "Input"), value: run.input },
          ...run.calls,
          { label: text("结果", "Result"), value: run.result },
        ];
        return <>
          <div className="mb-3 flex flex-wrap items-center gap-3 tabular-nums" role="status">
            <SoftBadge tone="blue">{text("请求", "Run")} {index + 1} / {runs.length}</SoftBadge>
            {completed.length} {text("次调用", "calls")} · {duration} ms · ${total.toFixed(5)}
          </div>
          <ol className="grid gap-y-9 @[36rem]:grid-cols-3 @[36rem]:gap-x-16 @[36rem]:gap-y-12">
            {nodes.map((node, i) => {
              const call = run.calls[i - 1];
              const wrap = i % 3 === 0;
              return <li key={i} aria-current={stage === i ? "step" : undefined} className={cn(panel, stage === i && highlight)}>
                {i > 0 && <div aria-hidden="true" className={cn("absolute bottom-full left-1/2 flex h-9 items-center justify-center border-l",
                  stage >= i ? "border-accent text-accent" : "border-fg-grey-200",
                  wrap ? "@[36rem]:h-6 @[36rem]:w-[calc(200%+8rem)] @[36rem]:rounded-t-lg @[36rem]:border-t @[36rem]:before:absolute @[36rem]:before:right-0 @[36rem]:before:bottom-full @[36rem]:before:h-6 @[36rem]:before:border-r @[36rem]:before:border-inherit" :
                    "@[36rem]:top-1/2 @[36rem]:bottom-auto @[36rem]:-left-16 @[36rem]:h-0 @[36rem]:w-16 @[36rem]:border-t")}>
                  {stage >= i && <span className={cn("absolute max-w-28 truncate rounded bg-background px-1 font-mono text-[10px] @[36rem]:max-w-16",
                    wrap && "@[36rem]:-top-2.5")}>{nodes[i - 1].value}</span>}
                  {moving && stage === i && <span className={cn("absolute z-10 max-w-28 -translate-x-1/2 -translate-y-1/2 truncate rounded bg-accent px-1 font-mono text-[10px] text-white motion-safe:animate-[forge-value-down_850ms_ease-in-out_both]",
                    wrap ? "@[36rem]:motion-safe:animate-[forge-value-return_850ms_ease-in-out_both]" : "@[36rem]:motion-safe:animate-[forge-value-right_850ms_ease-in-out_both]")}>{nodes[i - 1].value}</span>}
                </div>}
                <p className={heading}>{stage >= i && "✓ "}{node.label}</p>
                {call && <p>{call.question}</p>}
                <p className="font-medium text-fg-black">{stage >= i ? node.value : "—"}</p>
                {call && <p className="mt-2 border-t border-fg-grey-200 pt-2 tabular-nums">{stage >= i ? `${call.durationMs} ms · $${call.costUsd.toFixed(5)}` : "—"}</p>}
              </li>;
            })}
          </ol>
        </>;
      }}
    </Playback>
  );
}

/** null matches any value. Ranges are inclusive unless an endpoint is marked exclusive. */
export type DecisionCondition = null | string[] | {
  min?: number;
  max?: number;
  excludeMin?: boolean;
  excludeMax?: boolean;
};
export type DecisionRule = { conditions: DecisionCondition[]; output: string; next: string };
export type DecisionTableProps = PlaybackOptions & {
  request: string;
  inputs: { label: string; value: string | number }[];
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

export function DecisionTable({ request, inputs, rules, locale = "zh", title, ...options }: DecisionTableProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const rows = rules.map(rule => rule.conditions.map((condition, i) => evaluate(condition, inputs[i]?.value)));
  if (!inputs.length || !rules.length || inputs.some(input => typeof input.value === "number" && !Number.isFinite(input.value)) ||
    rows.some(row => row.length !== inputs.length || row.some(cell => !cell))) {
    return <p role="alert">{text("请检查输入类型、条件数量和区间", "Check input types, condition counts and ranges")}</p>;
  }
  const match = rows.findIndex(row => row.every(cell => cell?.pass));
  const last = match < 0 ? rows.length : match + 1;
  return (
    <Playback key={JSON.stringify([request, inputs, rules])} {...options} locale={locale} last={last} title={title ?? text("决策表", "Decision table")}>
      {step => <>
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-lg bg-fg-grey-50 p-3">
          <strong className="mr-auto text-fg-black">{request}</strong>
          {inputs.map((input, i) => <span key={i}>{input.label} <b className="text-fg-black">{input.value}</b></span>)}
        </div>
        <div className="overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={text("规则明细", "Rules")}>
          <table className="w-full text-left">
            <caption className="pb-2 text-left">{rules.length} {text("条规则 · 首条命中即停止", "rules · First match")}</caption>
            <thead><tr className="text-fg-black"><th scope="col" className="p-2">#</th>
              {inputs.map((input, i) => <th scope="col" key={i} className="min-w-24 p-2">{input.label}<span className="block font-normal text-fg-grey-500">{typeof input.value}</span></th>)}
              <th scope="col" className="min-w-20 p-2">{text("决策", "Decision")}</th>
              <th scope="col" className="min-w-28 p-2">{text("下一步", "Next step")}</th>
            </tr></thead>
            <tbody>{rows.map((cells, i) => {
              const scanned = step > i;
              const hit = scanned && i === match;
              return <tr key={i} aria-current={step === i + 1 ? "step" : undefined}
                className={cn("border-t border-fg-grey-200", !scanned && "text-fg-grey-500", step === i + 1 && "bg-accent/5", hit && "bg-fg-green-50 text-fg-black")}>
                <th scope="row" className="p-2">{i + 1}</th>
                {cells.map((cell, col) => <td key={col} className="p-2">
                  {cell?.label} {scanned && <span className={cell?.pass ? "text-fg-green-500" : "text-fg-red"}>{cell?.pass ? "✓" : "✕"}</span>}
                </td>)}
                <td className="p-2"><SoftBadge tone={hit ? "green" : "grey"}>{rules[i].output}</SoftBadge></td>
                <td className="p-2">{rules[i].next}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <p role="status" className="mt-2 font-medium text-fg-black">{step < last ? text("已检查", "Checked") + " " + step + " / " + rows.length :
          match < 0 ? text("没有匹配的规则", "No matching rule") : `#${match + 1} · ${rules[match].output} → ${rules[match].next}`}</p>
      </>}
    </Playback>
  );
}

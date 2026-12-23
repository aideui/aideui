"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ReviewRound = { draft: string; critique: string; score: number };
export type SelfReviewLoopProps = {
  rounds: ReviewRound[];
  /** First score at or above this value ends the review. */
  threshold: number;
  /** Defaults to the number of supplied rounds. */
  limit?: number;
  title?: ReactNode;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

export function SelfReviewLoop({ rounds, threshold, limit = rounds.length, title, motion, locale = "zh", className }: SelfReviewLoopProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const valid = (n: number) => Number.isFinite(n) && n >= 0 && n <= 100;
  if (!rounds.length) return <p>{text("等待初稿", "Waiting for draft")}</p>;
  if (!valid(threshold) || !Number.isSafeInteger(limit) || limit < 1 || rounds.some(round => !valid(round.score))) {
    return <p role="alert">{text("请检查评分和轮次上限", "Check scores and round limit")}</p>;
  }
  const passed = rounds.findIndex(round => round.score >= threshold);
  const visible = rounds.slice(0, Math.min(limit, passed < 0 ? rounds.length : passed + 1));
  return <ReviewAnimation key={JSON.stringify([visible, threshold, limit])} rounds={visible} threshold={threshold}
    limit={limit} title={title} motion={motion} locale={locale} className={className} />;
}

// Connect writer and critic with consecutive half turns on a single spiral.
function spiral(turn: number, spacing: number) {
  return Array.from({ length: 49 }, (_, i) => {
    const t = turn + i / 48;
    const radius = 92 - t * spacing / 2;
    const x = 100 + radius * Math.sin(Math.PI * t);
    const y = 100 - radius * Math.cos(Math.PI * t);
    return (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
  }).join("");
}

const draw = "cubic-bezier(.45,0,.25,1)";
const enter = "cubic-bezier(.32,.72,.24,1)";
function Turn({ turn, spacing, reduced }: { turn: number; spacing: number; reduced: boolean }) {
  const path = spiral(turn, spacing);
  const group = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    if (reduced || !group.current?.animate) return;
    const [arc, spark, dot] = Array.from(group.current.children);
    const effects = [
      arc.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 640, easing: draw, fill: "both" }),
      spark.animate([{ strokeDashoffset: .42 }, { strokeDashoffset: -1 }], { duration: 864, easing: draw, fill: "both" }),
      dot.animate([{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "none" }], { delay: 544, duration: 220, easing: enter, fill: "both" }),
    ];
    return () => effects.forEach(effect => effect.cancel());
  }, [reduced]);
  return <g ref={group} className={turn % 2 ? "text-fg-grey-600" : "text-fg-black"}>
    <path d={path} pathLength="1" stroke="currentColor" strokeDasharray="1" />
    <path d={path} pathLength="1" stroke="currentColor" strokeWidth="4" strokeDasharray=".42 1.1" opacity={reduced ? 0 : .18} />
    <circle cx="100" cy={100 + (turn % 2 ? -1 : 1) * (92 - (turn + 1) * spacing / 2)} r="3.5"
      fill="currentColor" className="origin-center stroke-background [transform-box:fill-box]" />
  </g>;
}

function ReviewAnimation({ rounds, threshold, limit, title, motion, locale = "zh", className }: SelfReviewLoopProps) {
  const reduced = useReducedMotion(motion);
  const [frame, setFrame] = useState(0);
  const gradient = useId();
  const panel = useRef<HTMLDivElement>(null);
  const exitLine = useRef<SVGPathElement>(null);
  const final = rounds.length * 3 - 1;
  useEffect(() => {
    if (reduced || frame >= final) return;
    const timer = setTimeout(() => setFrame(frame + 1), frame % 3 === 2 ? 750 : 1300);
    return () => clearTimeout(timer);
  }, [frame, final, reduced]);
  const step = reduced ? final : frame;
  const index = Math.floor(step / 3);
  const phase = step % 3;
  const scored = phase === 2;
  const round = rounds[index];
  const score = scored ? round.score : rounds[index - 1]?.score;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const pass = scored && round.score >= threshold;
  const exhausted = scored && !pass && index + 1 === limit;
  const state = pass ? text("已通过", "Passed") : exhausted ? text("达到上限，需人工复核", "Limit reached · review needed") :
    scored ? text("等待改写", "Awaiting rewrite") : phase === 0 ? text("起草中", "Writing") : text("评审中", "Reviewing");
  const result = pass ? text(`第 ${index + 1} 轮通过`, `Passed in ${index + 1} ${index ? "rounds" : "round"}`)
    : text(`第 ${index + 1} 轮 · ${state}`, `Round ${index + 1} · ${state}`);
  const draftLabel = text("起草", "Writer");
  const critiqueLabel = text("评审", "Critic");
  const ringCount = Math.max(5, Math.min(6, rounds.length));
  const spacing = 54 / ringCount;
  const firstRing = Math.max(0, index + 1 - ringCount);
  const turns = (index - firstRing) * 2 + phase;
  useLayoutEffect(() => {
    const root = panel.current;
    if (reduced || !root?.animate) return;
    const effects: Animation[] = [];
    if (exitLine.current) effects.push(exitLine.current.animate(
      [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
      { duration: 420, delay: 120, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" }));
    if (!scored) root.querySelectorAll("[data-sweep]").forEach(bar => {
      effects.push(bar.animate([{ transform: "translateX(-100%)", easing: enter },
        { transform: "translateX(100%)", offset: .6 }, { transform: "translateX(100%)" }],
        { duration: 1600, iterations: Infinity }));
    });
    const meter = root.querySelector("[data-current] svg");
    if (scored) {
      const points = root.querySelector("[data-current] [data-points]");
      if (points) effects.push(points.animate([{ opacity: 0, transform: "translateY(3px)", filter: "blur(4px)" },
        { opacity: 1, transform: "none", filter: "none" }], { duration: 300, easing: enter }));
      if (meter?.lastElementChild) effects.push(meter.lastElementChild.animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 100 - round.score }],
        { duration: 700, easing: enter }));
    } else {
      if (meter) effects.push(meter.animate([{ transform: "rotate(-90deg)" }, { transform: "rotate(270deg)" }], { duration: 900, iterations: Infinity }));
      const live = root.querySelector("[data-live]");
      if (live) effects.push(live.animate([{ backgroundPositionX: "100%" }, { backgroundPositionX: "0%" }], { duration: 1100, iterations: Infinity }));
      root.querySelectorAll("[data-busy] [data-pixel]").forEach(pixel => {
        const i = Number(pixel.getAttribute("data-pixel"));
        effects.push(pixel.animate([1,.2,1].map(opacity => ({ opacity, easing: "ease-in-out" })),
          { duration: 1200, delay: (Math.floor(i / 3) + i % 3) * 120, iterations: Infinity }));
      });
    }
    return () => effects.forEach(effect => effect.cancel());
  }, [step, reduced, round.score, scored]);

  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[600px] rounded-xl bg-background px-4 pt-3 pb-4 text-[13px] leading-5 text-fg-black tabular-nums ring-1 ring-inset ring-fg-grey-200 [overflow-wrap:anywhere]", className)}>
    <header className="mb-3 flex min-h-[25px] flex-wrap items-center gap-x-2 gap-y-1 leading-6">
      <h3 className={cn("font-medium", labelTracking(text("自审","Self-review")))}>{text("自审", "Self-review")}</h3>
      {title && <div className="min-w-0 text-fg-grey-700">{title}</div>}
      <span role="status" className={cn("ml-auto text-xs leading-6 text-fg-grey-700", pass && "font-medium text-fg-green-800", exhausted && "text-fg-red")}>{result}</span>
    </header>
    <div className="grid items-center gap-4 @min-[460px]:grid-cols-[min(196px,35%)_minmax(0,1fr)] @min-[536px]:gap-6">
      <div className="relative mx-auto aspect-square w-full max-w-[196px]">
        <svg viewBox="0 0 200 200" className="size-full" fill="none" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <defs>
            <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="currentColor" stopOpacity=".065" />
              <stop offset=".42" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {Array.from({ length: ringCount }, (_, i) =>
            <circle key={i} cx="100" cy="100" r={98 - i * spacing} fill={`url(#${gradient})`} strokeWidth="1" className="stroke-fg-grey-100" />)}
          {Array.from({ length: turns }, (_, i) =>
            <Turn key={firstRing * 2 + i} turn={i} spacing={spacing} reduced={reduced} />)}
          {!scored && <path key={step} d={spiral(turns, spacing)} pathLength="1" stroke="currentColor" strokeDasharray=".1 .9"
            className={cn("opacity-35", !reduced && "motion-safe:animate-[forge-review-turn_1300ms_linear_both]")} />}
          {pass && <path ref={exitLine} pathLength="1" strokeDasharray="1" d={`M100 ${8 + turns * spacing / 2} V80`} className="stroke-fg-green-800" />}
          <circle cx="100" cy="100" r="29" strokeWidth="1" className={pass ? "fill-fg-green-50 stroke-fg-green-100" : "fill-background stroke-fg-grey-100"} />
        </svg>
        <div className={cn("absolute inset-0 flex flex-col items-center justify-center", pass && "text-fg-green-800")}>
          <strong className="text-[22px] font-medium leading-6">{score ?? "–"}</strong>
          <span className={cn("text-xs leading-4", !pass && "text-fg-grey-700")}>
            {pass ? state : null}<span className={pass ? "sr-only" : undefined}>{text("目标 ", "Pass ")}{threshold}</span>
          </span>
        </div>
      </div>
      <div ref={panel} className="min-w-0 rounded-xl bg-fg-grey-50 p-1">
        <div className="mb-0.5 flex min-h-[22px] flex-wrap items-center gap-x-3.5 px-2 text-xs leading-5 font-medium">
          {[draftLabel, critiqueLabel].map((label, i) => <span key={label} className={cn("inline-flex items-center gap-[5px]", labelTracking(label))}>
            <span aria-hidden data-busy={phase === i || undefined} className={cn("grid size-4 grid-cols-3 gap-0.5", i === 1 && "text-fg-grey-600")}>
              {Array.from(i ? "000101111" : "111000111", (bit,j) => bit === "1" ? <span key={j} data-pixel={j} className="bg-current" /> : <span key={j} />)}
            </span>{label}
          </span>)}
        </div>
        <ol className="grid grid-cols-1 gap-px">
          {rounds.slice(0, index + 1).map((entry, i) => {
            const active = i === index;
            const known = !active || scored;
            const delta = i ? Number((entry.score - rounds[i - 1].score).toFixed(2)) : 0;
            const success = active && pass;
            return <li key={i} data-current={active || undefined}>
              <details className={cn("rounded-lg open:bg-background", active && "bg-background shadow-sm", !reduced && "transition-[background-color,box-shadow] duration-200")}>
                <summary className="flex min-h-[30px] cursor-pointer list-none items-center gap-2 rounded-lg px-[9px] py-1 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-foreground [&::-webkit-details-marker]:hidden">
                  <span className="sr-only">{text(`第 ${i + 1} 轮，查看稿件`, `Round ${i + 1}, view draft`)}</span>
                  <svg aria-hidden viewBox="0 0 16 16" fill="none" strokeWidth="2" className="size-[15px] shrink-0" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="8" cy="8" r="6" className="stroke-fg-grey-200" />
                    <circle cx="8" cy="8" r="6" pathLength="100" strokeDasharray="100" strokeDashoffset={known ? 100-entry.score : 72}
                      className={success ? "stroke-fg-black" : "stroke-fg-grey-700"} />
                  </svg>
                  <span data-live={!known || undefined} className={cn("min-w-0 flex-1", !known && "bg-[linear-gradient(105deg,var(--fg-grey-700)_30%,var(--foreground)_50%,var(--fg-grey-700)_70%)] bg-size-[200%_100%] bg-clip-text text-transparent forced-colors:text-current")}>
                    {known ? entry.critique : phase === 0 ? text(`正在起草第 ${i + 1} 稿`, `Writing draft ${i + 1}`) : text(`正在评审第 ${i + 1} 稿`, `Reviewing draft ${i + 1}`)}
                  </span>
                  {known && <span data-points className="inline-flex items-center gap-2">
                    {delta !== 0 && <span className={cn("text-xs", delta > 0 ? "text-fg-green-800" : "text-fg-red")}>{delta > 0 ? "+" : ""}{delta}</span>}
                    <span className="font-medium">{entry.score}</span>
                  </span>}
                </summary>
                <p className="pr-3 pb-2 pl-8 text-[13px] leading-5 whitespace-pre-wrap text-fg-grey-700">{entry.draft}</p>
              </details>
            </li>;
          })}
          {Array.from({ length: Math.max(0, 4 - index) }, (_, i) => <li aria-hidden key={"empty"+i} className="flex h-[30px] items-center pl-8">
            <span className={cn("h-[7px] overflow-hidden rounded bg-fg-grey-200", ["w-[63%]", "w-[75%]", "w-[58%]", "w-[68%]"][index+i])}>
              {!scored && !reduced && <span data-sweep className="block h-full bg-linear-to-r from-transparent via-background/70 to-transparent" />}
            </span>
          </li>)}
        </ol>
      </div>
    </div>
  </section>;
}

"use client";

import { useId, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { DocumentTextLinear } from "../../../icons";
import { motion as animated } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type BeliefSource = {
  id: string;
  title: string;
  domain: string;
  reason: string;
  /** Probability of a yes answer, from zero to one. */
  probability: number;
  href?: string;
  icon?: ReactNode;
};

export type BeliefTrailProps = {
  question: ReactNode;
  prior?: number;
  expected?: number;
  sources: BeliefSource[];
  /** Number of sources already read. Omit to show the final conclusion. */
  read?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function watchVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

function spark(path:SVGPathElement|null) {
  path?.animate?.([{strokeDashoffset:".035"},{strokeDashoffset:"-1.315"}], {duration:567,easing:"cubic-bezier(.45,0,.25,1)"});
}
const entryEase = [.32,.72,.24,1] as const;
const railX = (value:number) => 9 + .94 * value;

function ResearchMark({busy=false}: {busy?:boolean}){
  return <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 place-items-center text-fg-black">
    {Array.from({length:9},(_,i)=><span key={i} className={cn("size-[3px] rounded-[0.5px] bg-current",i===4 && "invisible",busy && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} style={{animationDelay:(Math.floor(i/3)+i%3)*120+"ms"}}/>)}
  </span>;
}

export function BeliefTrail({ question, prior = .5, sources, expected = sources.length, read = sources.length, locale = "zh", motion = "auto", className }: BeliefTrailProps) {
  const [hover, setHover] = useState<string>();
  const [focused, setFocused] = useState<string>();
  const [pinned, pin] = useState<string>();
  const active = pinned ?? hover ?? focused;
  const tooltip = useId();
  const dismiss = () => { setHover(undefined); setFocused(undefined); pin(undefined); };
  const visiblePage = useSyncExternalStore(watchVisibility, () => document.visibilityState === "visible", () => false);
  const reduced = useReducedMotion(motion) || !visiblePage;
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const count = Number.isFinite(read) ? Math.max(0, Math.min(sources.length, Math.floor(read))) : 0;
  const scores = sources.slice(0, count).map(source => Number.isFinite(source.probability) ? Math.round(Math.max(0, Math.min(1, source.probability)) * 100) : 50);
  const start = Number.isFinite(prior) ? Math.round(Math.max(0, Math.min(1, prior)) * 100) : 50;
  const size = Number.isFinite(expected) ? Math.max(sources.length, Math.floor(expected)) : sources.length;
  const score = scores.at(-1) ?? start;
  const done = count > 0 && count === size;
  const verdict = (score === 50 ? text("待定", "Undecided") : score > 50 ? text("是", "Yes") : text("否", "No")) + " · " + Math.max(score, 100 - score) + "%";
  const title = text("判断轨迹", "Belief trail");
  const result = <strong className="rounded-md bg-fg-grey-100 px-1.5 text-xs leading-5 font-medium text-fg-black">{verdict}</strong>;
  const ordinal = count>0 && count<sources.length ? count+1 : count;
  const chip = "flex min-w-0 items-center gap-1.5 rounded-md bg-fg-grey-100 pr-[7px] pl-[5px] text-xs leading-[22px]";
  return <section aria-label={title} className={cn("@container w-full min-w-0 max-w-[620px] rounded-xl bg-background px-4 pt-3 pb-3 text-[13px] leading-6 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <div className="flex h-6 items-center gap-2">
      <strong className={cn("shrink-0 font-medium",labelTracking(title))}>{title}</strong>
      <span className="sr-only truncate text-fg-grey-700 @[448px]:not-sr-only @[448px]:min-w-0">{question}</span>
      <span role="status" className="ml-auto flex shrink-0 items-center gap-1.5 text-xs leading-5 text-fg-grey-700 tabular-nums">
        {!done && <span aria-hidden className="size-3 rounded-full p-0.5" style={{ background: `conic-gradient(currentColor ${100 * ordinal / (size || 1)}%, var(--fg-grey-200) 0)` }}><span className="block size-full rounded-full bg-background" /></span>}
        {done ? result : count ? text("阅读中 ", "Reading ") + ordinal + "/" + size : text("等待来源", "Waiting for sources")}
      </span>
    </div>
    <div className="mt-3 mb-0.5 flex h-[18px] w-16 justify-between px-0.5 text-[11px] leading-[18px] text-fg-grey-600 @[448px]:w-28"><span>{text("否", "No")}</span><span>{text("是", "Yes")}</span></div>
    <ol className="relative">
      {Array.from({ length: size + 1 }, (_, i) => {
        const final = i === size;
        const source = sources[i];
        const visible = final ? done : i < count;
        const reading = count > 0 && i === count && !final && !!source;
        const previous = scores[i - 1] ?? start;
        const value = final ? score : scores[i] ?? previous;
        const delta = value - previous;
        const x = railX(value), from = railX(previous);
        const path = i ? `M${from} 0 V6 C${from} 13.7 ${x} 13 ${x} 20 V36` : `M${from} 18 V24 C${from} 31.7 ${x} 29 ${x} 36`;
        const label = <><span aria-hidden className="grid size-3.5 shrink-0 place-items-center">{source?.icon ?? <DocumentTextLinear className="size-3.5" />}</span><span className={cn("truncate",labelTracking(source?.title))}>{source?.title}</span></>;
        const open = !!source && active === source.id && visible;
        const attrs = {
          className: cn(chip,"cursor-pointer hover:bg-fg-grey-200 focus-visible:outline-2",open && "bg-fg-grey-200"),
          onFocus: () => setFocused(source.id),
          onBlur: dismiss,
          onMouseEnter: () => setHover(source.id),
          onMouseLeave: () => setHover(undefined),
          onKeyDown: (e: KeyboardEvent) => {
            if (e.key === "Escape" && open && !e.nativeEvent.isComposing) { e.stopPropagation(); dismiss(); }
          },
          "aria-label": source?.title + " · " + value + "%",
          "aria-describedby": open ? tooltip : undefined,
        };
        return <li key={source ? "source:"+source.id : "pending:"+i} className="flex h-9 items-center gap-2">
          <div aria-hidden className="relative h-full w-16 shrink-0 @[448px]:w-28">
            <i className="absolute inset-y-0 left-1/2 w-px bg-fg-grey-200" />
            {(visible || reading) && <svg fill="none" viewBox="0 0 112 36" preserveAspectRatio="none" className={cn("absolute inset-x-0 bottom-1/2 h-9 w-full overflow-visible", delta < 0 ? "text-fg-red-700" : "text-fg-black")}>
              {reading ? <>
                <animated.line x1={x} x2={x} y1="0" y2="36" stroke="currentColor" strokeDasharray="2 3" opacity=".55"
                  animate={reduced ? undefined : {strokeDashoffset:[0,-10]}} transition={{duration:.9,ease:"linear",repeat:Infinity}}/>
                <g transform={`translate(${x},36)`}>
                  {!reduced && <animated.rect x="-3" y="-3" width="6" height="6" rx="3" fill="currentColor" animate={{opacity:[.35,0],scale:[1,2.6]}} transition={{duration:1.4,ease:"easeOut",repeat:Infinity}}/>}
                  <rect x="-2" y="-2" width="4" height="4" rx="2" fill="currentColor"/>
                </g>
              </> : <>
                <path d={path} stroke="currentColor" strokeWidth={1.5} pathLength={1} strokeDasharray="1"
                  className={reduced ? undefined : "motion-safe:animate-[forge-evidence-line_420ms_cubic-bezier(.45,0,.25,1)]"} />
                {!reduced && <path ref={spark} d={path} stroke="var(--background)" strokeWidth="1.5" pathLength={1} strokeDasharray=".035 2" strokeDashoffset="-1.315"/>}
                <animated.path d="M0 36H112" stroke="var(--fg-grey-300)" strokeDasharray="2 3" style={{transformOrigin:x+"px 36px"}}
                  initial={reduced ? false : {opacity:0,scaleX:0}} animate={{opacity:1,scaleX:1}} transition={{duration:reduced ? 0 : .3,ease:entryEase}}/>
                <animated.circle cx={x} cy={36} r={open ? 4 : 3} stroke="var(--background)" strokeWidth={1.5} fill="currentColor"
                  initial={reduced ? false : {opacity:0,scale:.3}} animate={{opacity:1,scale:1}} transition={{duration:reduced ? 0 : .14,ease:entryEase}} />
              </>}
            </svg>}
          </div>
          {!visible && !reading ? <span aria-hidden className="relative ml-1.5 h-[7px] overflow-hidden rounded-full bg-fg-grey-100" style={{ width: [46,36,52,33,42,49,26][i % 7] + "%" }}>
            {!reduced && <animated.span className="absolute inset-0 bg-linear-to-r from-transparent via-background/75 to-transparent" animate={{x:["-100%","100%"]}} transition={{duration:1.6,repeat:Infinity,ease:[.22,1,.36,1]}}/>}
          </span> :
            final ? <div className={cn("flex min-w-0 items-center gap-1.5 px-1.5 text-fg-grey-700", !reduced && "animate-[forge-fade-up_240ms_ease-out]")}>
              <ResearchMark/><span className={labelTracking(text("结论","concluded"))}>{text("结论", "concluded")}</span>
              {result}
            </div> :
              <animated.div className={cn("relative flex min-w-0 flex-1 items-center gap-1.5 px-1.5",open && "z-10")}
                initial={reduced ? false : {opacity:0,y:4,filter:"blur(4px)"}} animate={{opacity:1,y:0,filter:"blur(0px)"}} transition={{duration:reduced ? 0 : .24,ease:entryEase}}>
                <ResearchMark busy={reading && !reduced} />
                <span className={cn("shrink-0 text-fg-grey-700",locale==="zh" && "tracking-[0.04em]",reading && !reduced && "forge-text-shimmer [animation-duration:700ms]")}>{reading ? text("正在查阅", "is reading") : text("查阅", "read")}</span>
                {reading ? <span className={chip}>{label}</span> : source.href ? <a {...attrs} href={source.href}>{label}</a> :
                  <button type="button" {...attrs} onClick={() => { if (pinned===source.id) dismiss(); else pin(source.id); }}>{label}</button>}
                {!reading && <span className={cn("ml-auto min-w-7 shrink-0 text-right font-mono text-xs tabular-nums", delta < 0 ? "text-fg-red-700" : "text-fg-black")}>{delta > 0 ? "+" : ""}{delta}</span>}
                {open && <span id={tooltip} role="tooltip" className="absolute inset-x-0 bottom-full z-10 mb-1 rounded-lg border border-fg-grey-200 bg-background p-2 text-xs leading-[18px] shadow-md wrap-anywhere"><strong>{source.domain}</strong> · {value}% · {source.reason}</span>}
              </animated.div>}
        </li>;
      })}
    </ol>
  </section>;
}

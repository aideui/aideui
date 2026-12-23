"use client";

import { AgentMark } from "./agent-mark";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ConsensusVote = { agentId: string; optionId: string; reason: string };
export type AgentConsensusProps = {
  question: string;
  agents: { id: string; name: string }[];
  options: { id: string; name: string; hint?: string; hintIcon?: ReactNode }[];
  rounds: ConsensusVote[][];
  /** Reveal ballots in order. Manual round navigation stops playback. */
  autoPlay?: boolean;
  /** Restart automatic playback after holding the final result. */
  loop?: boolean;
  locale?: AgentLocale;
  className?: string;
};

function startVoteMotion(node: SVGAnimationElement | null) {
  node?.beginElement?.();
}

const colors = ["text-fg-black", "text-fg-violet-600", "text-fg-violet-700", "text-fg-yellow-700", "text-fg-green-700"];
const travelMs = 620;
const retractMs = 420;
// Overlap the two paths during a revision to preserve the 660ms ballot cadence.
const revisionMs = 660;
const drawEase = ".65 0 .35 1";

export function AgentConsensus({ question, agents, options, rounds, autoPlay = false, loop = false, locale = "zh", className }: AgentConsensusProps) {
  const [step, setStep] = useState({ from: 0, to: 0 });
  const [cycle, restart] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const verdict = useRef<HTMLSpanElement>(null);
  const [selected, select] = useState<string>();
  const reduced = useReducedMotion();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const tracking = locale === "zh" ? "tracking-[0.04em]" : undefined;
  const button = cn("min-h-8 shrink-0 rounded-md px-1.5 text-xs leading-[18px] focus-visible:outline-2 enabled:cursor-pointer enabled:hover:bg-fg-grey-100 disabled:opacity-50", tracking);
  const round = Math.min(step.to, rounds.length - 1);
  const [automatic, play] = useState(autoPlay);
  const [count, reveal] = useState(0);
  const playing = automatic && !reduced;
  const ballots = (n: number) => agents.map(a => rounds[n]?.find(v => v.agentId === a.id && options.some(o => o.id === v.optionId)));
  const current = ballots(round);
  const previous = ballots(step.from);
  // Keep unchanged lines and votes in place. Only revised ballots travel again.
  const changes = agents.flatMap((_, i) => step.from === round || current[i]?.optionId !== previous[i]?.optionId ? [i] : []);
  const collecting = playing && count < changes.length;
  const inFlight = collecting ? changes[count] : -1;
  const retracting = step.from !== round && !!previous[inFlight];
  const ballotMs = retracting ? revisionMs : 1000;
  const last = round === rounds.length - 1;
  useEffect(() => {
    if (!playing || round < 0 || !agents.length || selected || (!collecting && last && !loop)) return;
    const timer = setTimeout(() => {
      if (collecting) reveal(count + 1);
      else {
        reveal(0);
        setStep(last ? { from: 0, to: 0 } : { from: round, to: round + 1 });
      }
    }, collecting ? ballotMs : last ? 7000 : round === 0 ? 1340 : 340);
    return () => clearTimeout(timer);
  }, [playing, collecting, round, count, agents.length, last, selected, ballotMs, loop]);
  useLayoutEffect(() => {
    if (!autoPlay || reduced || !list.current?.animate) return;
    const animations = Array.from(list.current.children, row => row.animate([
      { opacity: 0, transform: "translateY(3px)", filter: "blur(4px)" },
      { opacity: 1, transform: "none", filter: "none" },
    ], { duration: 300, easing: "cubic-bezier(.32,.72,.24,1)" }));
    return () => animations.forEach(animation => animation.cancel());
  }, [autoPlay, reduced, cycle]);
  useLayoutEffect(() => {
    if (reduced || !verdict.current?.animate || (!autoPlay && rounds.length === 1 && !selected)) return;
    const animation = verdict.current.animate([{opacity:0}, {opacity:1}], {duration:400,easing:"ease"});
    return () => animation.cancel();
  }, [round, collecting, selected, reduced, autoPlay, rounds.length]);
  if (!agents.length || !options.length || round < 0) return null;
  const votes = current.map((vote, i) => {
    if (!collecting || changes.indexOf(i) < count) return vote;
    return i === inFlight || step.from === round ? undefined : previous[i];
  });
  const totals = options.map(o => votes.filter(v => v?.optionId === o.id).length);
  const leader = options.find((_, i) => totals[i] > agents.length / 2);
  const unanimous = totals.includes(agents.length);
  const height = Math.max(agents.length * 42 - 6, options.length * 68 - 10);
  const origin = (i: number) => (height - (agents.length-1)*42)/2 + i*42;
  const end = (optionId: string) => (height - (options.length-1)*68)/2 + options.findIndex(o => o.id === optionId)*68;
  const path = (i: number, vote: ConsensusVote, group: (ConsensusVote | undefined)[]) => {
    const peers = group.flatMap((other, j) => other?.optionId === vote.optionId ? [j] : []);
    const y = end(vote.optionId) + (peers.indexOf(i) - (peers.length - 1) / 2) * Math.min(5, 40 / peers.length);
    return `M0 ${origin(i)} C54 ${origin(i)} 46 ${y} 100 ${y}`;
  };
  const move = (to: number) => { play(false); setStep({ from: round, to }); select(undefined); };
  const tally = votes.filter(Boolean).length;
  const agreed = !collecting && leader;
  const agreement = Math.max(...totals);
  const result = collecting ? t("投票中","Voting") : unanimous ? t("全票通过","Unanimous") : leader ? t("多数支持","Majority") + " " + leader.name : t("未过半","No majority");
  const dissent = agents.flatMap((agent,i) => {
    const vote = votes[i];
    if (selected ? selected !== agent.id : collecting || !leader || (vote && leader.id === vote.optionId)) return [];
    const reason = vote?.reason || (vote ? options.find(o => o.id === vote.optionId)?.name : t("未投票","Pending"));
    return [{ color: colors[i % colors.length], text: agent.name + (vote && leader && leader.id !== vote.optionId ? t(" 有异议 · ", " disagrees · ") : " · ") + reason }];
  });
  return <section aria-label={question} onKeyDown={e => {
    if (e.key === "Escape" && selected !== undefined && !e.nativeEvent.isComposing) {
      e.stopPropagation();
      select(undefined);
    }
  }} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[640px] rounded-xl bg-background px-4 pt-3 pb-3 text-[13px] leading-5 text-fg-black ring-1 ring-fg-grey-200 dark:ring-fg-grey-300", className)}>
    <header className="flex min-h-6 flex-wrap items-center gap-2 leading-6">
      <strong className={cn("font-medium", tracking)}>{t("共识","Consensus")}</strong>
      <span className="min-w-0 flex-1 basis-28 wrap-anywhere text-fg-grey-700 @max-[400px]:order-last @max-[400px]:basis-full @max-[400px]:text-xs @max-[400px]:leading-[18px]" title={question}>{question}</span>
      <span role="status" className={cn("ml-auto flex items-center gap-1.5 text-xs leading-5 tabular-nums", agreed ? "rounded-md bg-fg-green-500/10 px-2 text-fg-green-800" : "text-fg-grey-700")}>
        {agreed ? <><span aria-hidden>✓</span>{agreement}/{agents.length} {t("同意","agree")}</> : !collecting ? t("未达成共识","No consensus") : <><svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" strokeWidth="1.5" stroke="currentColor">
          <circle cx="6" cy="6" r="5" opacity=".25" /><circle cx="6" cy="6" r="5" pathLength="1" strokeDasharray={tally/agents.length+" 1"} transform="rotate(-90 6 6)" />
        </svg>
        {t("第 ","Round ")}{round+1}{t(" 轮","")} · {tally}/{agents.length}</>}
      </span>
    </header>
    <div className="mt-4 grid gap-y-3 @min-[508px]:grid-cols-[168px_minmax(0,1fr)_216px]">
      <ul ref={list} className="flex flex-col justify-center gap-1.5">
        {agents.map((a,i) => <li key={a.id}>
          <button type="button" aria-pressed={selected === a.id} onClick={() => select(selected === a.id ? undefined : a.id)}
            onKeyDown={e => {
              if (e.altKey || e.metaKey || e.ctrlKey || e.nativeEvent.isComposing) return;
              const index = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: agents.length - 1 }[e.key];
              if (index === undefined) return;
              e.preventDefault();
              list.current?.querySelectorAll("button")[Math.max(0, Math.min(agents.length - 1, index))]?.focus();
            }}
            className="flex h-9 w-full cursor-pointer items-center gap-[7px] rounded-[10px] bg-fg-black/[0.045] pr-3.5 pl-2.5 motion-safe:transition-colors motion-safe:duration-300 text-left text-fg-grey-800 hover:bg-fg-black/[0.09] focus-visible:outline-2 aria-pressed:ring-1 aria-pressed:ring-fg-grey-400">
            <span className="grid size-4 shrink-0 place-items-center"><AgentMark className={cn(colors[i%colors.length],collecting && !votes[i] && "motion-safe:animate-pulse")} /></span>
            <span className={cn("min-w-0 truncate", labelTracking(a.name), agreed && votes[i]?.optionId !== agreed.id && "text-fg-grey-700")} title={a.name}>{a.name}</span>
            <span className="ml-auto max-w-1/2 truncate text-xs @min-[508px]:sr-only">{options.find(o => o.id === votes[i]?.optionId)?.name ?? t("待投票","Pending")}</span>
          </button>
        </li>)}
      </ul>
      <svg key={cycle} aria-hidden viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="relative hidden w-full overflow-visible @min-[508px]:block" style={{height}}>
        {agents.map((agent,i) => {
          const vote = i === inFlight ? current[i] : votes[i];
          const revised = step.from !== round && changes.includes(i);
          const moving = !reduced && (i === inFlight || (!automatic && revised));
          const old = moving && revised ? previous[i] : undefined;
          const duration = old ? revisionMs : travelMs;
          const split = 1 - travelMs / duration;
          const splines = split ? "0 0 1 1;" + drawEase : drawEase;
          const wire = vote && path(i, vote, vote === previous[i] ? previous : current);
          const minority = agreed && vote && vote.optionId !== agreed.id;
          return <g key={agent.id} className={cn(colors[i%colors.length], "motion-safe:transition-opacity motion-safe:duration-[400ms]")} opacity={selected && selected !== agent.id ? .16 : 1}>
            {old && <path key={"old-" + round} d={path(i,old,previous)} pathLength={1} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray="0 1">
              <animate ref={startVoteMotion} begin="indefinite" attributeName="stroke-dasharray" values="1 0;0 1" calcMode="spline" keySplines=".55 0 .75 .2" dur={retractMs + "ms"} />
              <animate ref={startVoteMotion} begin="indefinite" attributeName="opacity" values=".9;0" calcMode="spline" keySplines=".55 0 .75 .2" dur={retractMs + "ms"} />
            </path>}
            {wire && <path key={vote?.optionId} d={wire} pathLength={1} vectorEffect="non-scaling-stroke" fill="none" stroke="currentColor" strokeWidth="1.4" strokeDasharray={minority ? ".012 .009" : undefined} opacity={minority ? .65 : .9}>
              {moving && <animate ref={startVoteMotion} begin="indefinite" attributeName="stroke-dasharray" calcMode="spline" keySplines={splines} values={split ? "0 1;0 1;1 0" : "0 1;1 0"} keyTimes={split ? `0;${split};1` : undefined} dur={duration + "ms"} />}
            </path>}
            <ellipse cy={origin(i)} rx="1.3" ry="3" fill="currentColor" opacity={vote ? 1 : .25} />
            {wire && moving && <ellipse key={"moving-" + round} rx="1.3" ry="3" opacity="0" fill="currentColor">
              <animate ref={startVoteMotion} begin="indefinite" attributeName="opacity" values="0;1;1;0" keyTimes={`0;${split || .05};0.95;1`} dur={duration + "ms"} />
              <animateMotion ref={startVoteMotion} begin="indefinite" path={wire} keyPoints={split ? "0;0;1" : "0;1"} keyTimes={split ? `0;${split};1` : "0;1"} calcMode="spline" keySplines={splines} dur={duration + "ms"} />
            </ellipse>}
          </g>;
        })}
      </svg>
      <ul className="flex flex-col justify-center gap-2.5">
        {options.map((o,i) => <li key={o.id} className={cn("relative flex h-[58px] flex-col justify-center gap-0.5 rounded-xl pr-3 pl-3.5 ring-1 ring-fg-grey-200 dark:ring-fg-grey-300 motion-safe:transition-[box-shadow,opacity] motion-safe:duration-300",leader === o && !collecting ? "bg-background shadow-sm" : leader && !collecting && "opacity-70")}>
          <span aria-hidden className={cn("absolute top-1/2 left-0 hidden size-1.5 -translate-1/2 rounded-full ring-2 ring-background motion-safe:transition-colors motion-safe:duration-300 @min-[508px]:block", agreed === o ? "bg-fg-green-700" : "border border-fg-grey-500 bg-background")} />
          <span className="flex items-center gap-1"><strong title={o.name} className={cn("min-w-0 truncate font-medium", labelTracking(o.name))}>{o.name}</strong>
            <span aria-hidden={agreed !== o} className={cn("ml-auto grid shrink-0 overflow-hidden motion-safe:[transition:grid-template-columns_320ms_cubic-bezier(.32,.72,.24,1),opacity_220ms_ease]",agreed === o ? "grid-cols-[1fr] opacity-100" : "grid-cols-[0fr] opacity-0")}>
              <span className="min-w-0 overflow-hidden"><span className={cn("block w-max rounded-md bg-fg-green-500/10 px-[7px] text-xs leading-5 whitespace-nowrap text-fg-green-700",tracking)}>{t("达成共识","Consensus")}</span></span>
            </span></span>
          <span className="flex h-5 items-center gap-1 text-xs leading-[18px] text-fg-grey-700">
            {votes.map((v,j) => v?.optionId === o.id && <span key={agents[j].id} aria-hidden className={cn("h-3 w-0.5 rounded bg-current", colors[j%colors.length], !reduced && (playing || step.from !== round) && "forge-fade-up")}
              style={!automatic && !reduced && step.from !== round && changes.includes(j) ? { animationDelay: (previous[j] ? revisionMs : travelMs) + "ms" } : undefined} />)}
            <span className="shrink-0 tabular-nums">{totals[i]} {t("票",totals[i] === 1 ? "vote" : "votes")}</span>
            {o.hint && <span className="ml-auto flex min-w-0 items-center gap-1 pl-2" title={o.hint}>
              {o.hintIcon && <span aria-hidden className="inline-flex shrink-0 text-fg-grey-600">{o.hintIcon}</span>}
              <span className="truncate">{o.hint}</span>
            </span>}
          </span>
        </li>)}
      </ul>
    </div>
    <footer className="mt-3 flex min-h-10 flex-wrap items-center gap-1 text-fg-grey-700">
      <span ref={verdict} role="status" className={cn("mr-auto flex min-h-9 min-w-0 flex-1 basis-40 items-center gap-1.5 rounded-lg text-xs leading-[18px] [overflow-wrap:anywhere] @max-[400px]:basis-full", dissent.length > 0 && "bg-fg-grey-100 px-2.5 py-2 text-fg-black")}>
        {dissent.length ? <><span className="sr-only">{result}</span>
          <AgentMark className={dissent[0].color} />
          <span>{dissent.map(item => item.text).join(" · ")}</span></> : result}
      </span>
      {rounds.length > 1 && <>
      <button type="button" disabled={!round} onClick={() => move(round-1)} className={button}>{t("上一轮","Previous")}</button>
      <button type="button" disabled={round === rounds.length-1} onClick={() => move(round+1)} className={button}>{t("下一轮","Next")}</button>
      </>}
      {autoPlay && !reduced && <button type="button" className={button} onClick={() => { select(undefined); restart(n => n + 1); setStep({from:0,to:0}); reveal(0); play(true); }}>{t("重播","Replay")}</button>}
    </footer>
  </section>;
}

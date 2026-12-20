"use client";

import { useState } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { pick, type AgentLocale } from "./agent-utils";

export type ConsensusVote = { agentId: string; optionId: string; reason: string };
export type AgentConsensusProps = {
  question: string;
  agents: { id: string; name: string }[];
  options: { id: string; name: string; hint?: string }[];
  rounds: ConsensusVote[][];
  locale?: AgentLocale;
  className?: string;
};

function startVoteMotion(node: SVGAnimationElement | null) {
  node?.beginElement?.();
}

const colors = ["text-fg-blue", "text-fg-violet", "text-fg-yellow-700", "text-fg-cyan-500", "text-fg-green-500"];
const button = "rounded-lg border border-fg-grey-200 px-3 py-1.5 text-xs enabled:hover:bg-fg-grey-100 disabled:opacity-50";

export function AgentConsensus({ question, agents, options, rounds, locale = "zh", className }: AgentConsensusProps) {
  const [step, setStep] = useState({ from: 0, to: 0 });
  const [selected, select] = useState<string>();
  const reduced = useReducedMotion();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const round = Math.min(step.to, rounds.length - 1);
  if (!agents.length || !options.length || round < 0) return null;
  const ballots = (n: number) => agents.map(a => rounds[n]?.find(v => v.agentId === a.id && options.some(o => o.id === v.optionId)));
  const votes = ballots(round);
  const previous = ballots(step.from);
  const totals = options.map(o => votes.filter(v => v?.optionId === o.id).length);
  const leader = options.find((_, i) => totals[i] > agents.length / 2);
  const unanimous = totals.includes(agents.length);
  const height = Math.max(agents.length * 52, options.length * 76);
  const path = (i: number, vote: ConsensusVote) => {
    const start = (i + .5) * height / agents.length;
    const end = (options.findIndex(o => o.id === vote.optionId) + .5) * height / options.length;
    return `M0 ${start} C50 ${start} 50 ${end} 100 ${end}`;
  };
  const move = (to: number) => { setStep({ from: round, to }); select(undefined); };
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-sm text-fg-black", className)}>
    <header className="flex flex-wrap items-center gap-2">
      <strong className="mr-auto">{question}</strong>
      <span className="text-xs text-fg-grey-800">{t("轮次", "Round")} {round + 1}/{rounds.length}</span>
      <button type="button" disabled={!round} onClick={() => move(round - 1)} className={button}>{t("上一轮", "Previous")}</button>
      <button type="button" disabled={round === rounds.length - 1} onClick={() => move(round + 1)} className={button}>{t("下一轮", "Next")}</button>
    </header>
    <div className="overflow-x-auto">
      <div className="grid min-w-[30rem] grid-cols-[1fr_1fr_1.25fr]" style={{ height }}>
        <div className="grid auto-rows-fr">
          {agents.map((a, i) => <button type="button" key={a.id} aria-pressed={selected === a.id}
            onClick={() => select(selected === a.id ? undefined : a.id)}
            className="flex items-center gap-2 self-center rounded-xl bg-fg-grey-50 px-3 py-2 text-left aria-pressed:bg-fg-grey-200">
            <span className={cn("size-2 shrink-0 rounded-full bg-current", colors[i % colors.length])} />
            <span className="truncate">{a.name}</span>
          </button>)}
        </div>
        <svg className="size-full" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden>
          {votes.map((v, i) => v && <path key={v.agentId} d={path(i, v)} fill="none" stroke="currentColor"
            strokeWidth={selected === v.agentId ? 3 : 1.6} vectorEffect="non-scaling-stroke"
            className={colors[i % colors.length]} opacity={selected && selected !== v.agentId ? .15 : .8}>
            {!reduced && previous[i] && previous[i]?.optionId !== v.optionId &&
              <animate key={round} ref={startVoteMotion} attributeName="d" begin="indefinite"
                from={path(i, previous[i]!)} to={path(i, v)} dur="0.5s" />}
          </path>)}
        </svg>
        <div className="grid auto-rows-fr">
          {options.map((o, i) => <div key={o.id} className={cn("self-center rounded-xl border border-fg-grey-200 p-3", leader === o && "border-fg-blue")}>
            <p className="truncate font-medium">{o.name}</p>
            <p className="truncate text-xs text-fg-grey-800">{totals[i]} {t("票", "votes")} · {o.hint}</p>
          </div>)}
        </div>
      </div>
    </div>
    <p role="status" className="font-medium">
      {unanimous ? t("全票通过", "Unanimous") : leader ? t("多数支持", "Majority") : t("未过半", "No majority")} {leader?.name}
    </p>
    {agents.map((agent, i) => {
      const vote = votes[i];
      if (selected ? selected !== agent.id : vote && leader?.id === vote.optionId) return null;
      const option = options.find(o => o.id === vote?.optionId);
      return <p key={agent.id} className="text-xs leading-5 text-fg-grey-800">
        <strong>{agent.name} · {option?.name ?? t("未投票", "Pending")}</strong> {vote?.reason}
      </p>;
    })}
  </section>;
}

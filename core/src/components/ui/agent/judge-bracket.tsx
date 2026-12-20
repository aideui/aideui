"use client";

import { useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type JudgeAnswer = { id: string; name: string; answer: string };
export type JudgeVerdict = { round: number; match: number; winner: string; reason: string };
export type JudgeBracketProps = {
  title: ReactNode;
  answers: JudgeAnswer[];
  verdicts: JudgeVerdict[];
  locale?: AgentLocale;
  className?: string;
};
type Match = { a?: JudgeAnswer; b?: JudgeAnswer; winner?: JudgeAnswer; reason?: string; bye: boolean };

function bracket(answers: JudgeAnswer[], verdicts: JudgeVerdict[]) {
  const rounds: Match[][] = [];
  let pool: (JudgeAnswer | undefined)[] = answers;
  while (pool.length > 1) {
    const round: Match[] = [];
    for (let i = 0; i < pool.length; i += 2) {
      const a = pool[i], b = pool[i + 1];
      const bye = i + 1 === pool.length;
      const result = verdicts.find(v => v.round === rounds.length && v.match === i / 2);
      const winner = bye ? a : a && b && result ? [a,b].find(item => item.id === result.winner) : undefined;
      round.push({ a, b, winner, reason: winner && !bye ? result?.reason : undefined, bye });
    }
    rounds.push(round);
    pool = round.map(m => m.winner);
  }
  return rounds;
}

export function JudgeBracket({ title, answers, verdicts, locale = "zh", className }: JudgeBracketProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [selected, select] = useState<[number,number]>();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const rounds = bracket(answers, verdicts);
  const active = selected && rounds[selected[0]]?.[selected[1]];
  const champion = rounds.at(-1)?.[0]?.winner ?? (answers.length === 1 ? answers[0] : undefined);
  const total = Math.max(0, answers.length - 1);
  const complete = rounds.flat().filter(m => m.winner && !m.bye).length;
  const heading = (round: number) => {
    const remaining = rounds.length - round;
    if (remaining === 1) return text("决赛", "Final");
    if (remaining === 2) return text("半决赛", "Semifinal");
    if (remaining === 3) return text("四分之一决赛", "Quarterfinal");
    return text("第 " + (round + 1) + " 轮", "Round " + (round + 1));
  };
  function move(r: number, m: number, key: string) {
    const next: Record<string,[number,number]> = {
      ArrowUp: [r,m-1], ArrowDown: [r,m+1], ArrowRight: [r+1,Math.floor(m/2)], ArrowLeft: [r-1,m*2],
      Home: [0,0], End: [rounds.length-1,0],
    };
    const target = next[key];
    if (!target) return;
    const [column,index] = target;
    const btn = refs.current.get(column + "-" + index);
    if (btn) { btn.focus(); select(target); }
  }
  return <AgentCard title={title} className={cn("@container w-full", className)}
    subtitle={champion ? text("获胜方案 · ", "Winner · ") + champion.name : total ? text("评审中 · ", "Judging · ") + complete + "/" + total : text("暂无答案", "No answers")}>
    <div className="overflow-auto p-1">
      <div className="flex gap-8" style={{ minWidth: Math.max(0, rounds.length * 182 - 32) }}>
        {rounds.map((round, r) => <div key={r} className="min-w-0 flex-1">
          <h4 className="mb-2 text-xs text-fg-grey-600">{heading(r)}</h4>
          {round.map((match, i) => {
            const id = r + "-" + i;
            const height = 96 * 2 ** r;
            return <div key={id} className="relative flex items-center" style={{ height }}>
              {r > 0 && <span aria-hidden className="absolute -left-8 h-1/2 w-4 rounded-r-lg border-y border-r border-fg-grey-300" />}
              {r > 0 && <span aria-hidden className="absolute -left-4 w-4 border-t border-fg-grey-300" />}
              <button type="button" aria-label={heading(r) + " " + (i + 1)} aria-pressed={active === match}
                ref={el => { if (el) refs.current.set(id, el); else refs.current.delete(id); }}
                className="w-full min-w-0 cursor-pointer space-y-1 rounded-lg text-left text-xs aria-pressed:ring-2 aria-pressed:ring-fg-blue"
                onClick={() => select([r,i])} onKeyDown={e => {
                  if (e.key === "Escape") select(undefined);
                  if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key)) {
                    e.preventDefault(); move(r,i,e.key);
                  }
                }}>
                {[match.a,match.b].map((entry,k) => <span key={k}
                  className={cn("block truncate rounded-lg border border-fg-grey-200 px-2 py-2", entry && entry === match.winner && "bg-fg-green-50 text-fg-green-700")}>
                  {entry && entry === match.winner && "✓ "}{entry?.name ?? (k && match.bye ? text("轮空", "Bye") : text("待晋级", "Pending"))}
                </span>)}
              </button>
            </div>;
          })}
        </div>)}
      </div>
    </div>
    {active && selected && <div className="mt-3 space-y-3 rounded-xl bg-fg-grey-50 p-3 text-xs">
      <button type="button" className="float-end cursor-pointer" aria-label={text("关闭", "Close")} onClick={() => select(undefined)}>×</button>
      <strong>{heading(selected[0])} {selected[1]+1}</strong>
      <div className="grid gap-3 @[24rem]:grid-cols-2">{[active.a,active.b].map((entry,i) => entry && <div key={i} className="min-w-0 space-y-1 break-words">
        <strong>{entry.name}</strong><p className="whitespace-pre-wrap">{entry.answer}</p>
      </div>)}</div>
      <p role="status">{active.bye ? text("轮空", "Bye") : active.winner ? active.winner.name + " · " + active.reason : text("等待评审", "Awaiting verdict")}</p>
    </div>}
  </AgentCard>;
}

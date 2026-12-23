"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type JudgeAnswer = { id: string; name: string; answer: string; icon?: ReactNode; meta?: string };
export type JudgeVerdict = { round: number; match: number; winner: string; reason: string; scores?: [number, number]; judge?: string };
export type JudgeBracketProps = {
  title: ReactNode;
  answers: JudgeAnswer[];
  verdicts: JudgeVerdict[];
  /** Name of the judge currently comparing the next undecided match. */
  judging?: string;
  /** Explicitly select the winning answer in the final. */
  onUse?: (answer: JudgeAnswer) => void;
  locale?: AgentLocale;
  className?: string;
};
type Match = { a?: JudgeAnswer; b?: JudgeAnswer; winner?: JudgeAnswer; reason?: string; result?: JudgeVerdict; bye: boolean };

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
      round.push({ a, b, winner, result: winner && !bye ? result : undefined, reason: winner && !bye ? result?.reason : undefined, bye });
    }
    rounds.push(round);
    pool = round.map(m => m.winner);
  }
  return rounds;
}

export function JudgeBracket({ title, answers, verdicts, judging, onUse, locale = "zh", className }: JudgeBracketProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [choice, select] = useState<[number,number] | null>();
  const description = useId();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const rounds = bracket(answers, verdicts);
  const pending = rounds.flatMap((round,r) => round.flatMap((m,i): [number,number][] =>
    m.a && m.b && !m.winner ? [[r,i]] : []))[0];
  const selected = choice === null ? null : choice && rounds[choice[0]]?.[choice[1]] ? choice : pending ?? [rounds.length-1,0];
  const comparing = judging && pending ? rounds[pending[0]][pending[1]] : undefined;
  // Each promoted slot lies on its feeder's centerline, including uneven brackets with byes.
  const centers: number[][] = [];
  const positions = rounds.map((round,r) => {
    const pairs = round.map((_,i) => {
      const top = r ? centers[r - 1][i * 2] : i * 100 + 20;
      const bottom = centers[r - 1]?.[i * 2 + 1] ?? top + 44;
      return { top, bottom };
    });
    centers.push(pairs.map(pair => (pair.top + pair.bottom) / 2));
    return pairs;
  });
  const height = Math.max(0, ...positions.map(pairs => (pairs.at(-1)?.bottom ?? 0) + 20));
  const active = selected && rounds[selected[0]]?.[selected[1]];
  const champion = rounds.at(-1)?.[0]?.winner ?? (answers.length === 1 ? answers[0] : undefined);
  const total = Math.max(0, answers.length - 1);
  const complete = rounds.flat().filter(m => m.winner && !m.bye).length;
  const panelKey = selected?.join("-");
  const canUse = !!onUse;
  const panel = useRef<HTMLDivElement>(null);
  const lastHeight = useRef(0);
  useLayoutEffect(() => {
    const node = panel.current;
    const from = lastHeight.current;
    const to = node?.offsetHeight ?? 0;
    lastHeight.current = to;
    if (!from || from === to || !node?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const movement = node.animate([{height: from + "px"}, {height: to + "px"}],
      {duration: 280, easing: "cubic-bezier(.32,.72,.24,1)"});
    return () => movement.cancel();
  }, [active?.result, panelKey, canUse]);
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
  const close = () => {
    if (selected) refs.current.get(selected.join("-"))?.focus({ preventScroll: true });
    select(null);
  };
  const name = (entry: JudgeAnswer, live = false) => <>
    {entry.icon && <span aria-hidden="true" className="grid size-[18px] shrink-0 place-items-center rounded-[5px] bg-background shadow-sm ring-1 ring-fg-grey-200 [&>svg]:size-3 motion-safe:[&>svg]:transition-[filter] motion-safe:[&>svg]:duration-300">{entry.icon}</span>}
    <span title={entry.name} className={cn("min-w-0 truncate text-[12.5px] font-medium leading-[18px] motion-safe:transition-colors motion-safe:duration-300",labelTracking(entry.name),live && "forge-text-shimmer [animation-duration:900ms]!")}>{entry.name}</span>
  </>;
  return <section data-judge-bracket="" className={cn("forge-surface-card @container w-full min-w-0 max-w-[680px] text-[13px] leading-5 text-fg-black",className)}>
    <header className="flex min-h-8 flex-wrap items-start gap-x-2 gap-y-1 px-0.5 pb-3">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className="mt-0.5 shrink-0 text-fg-grey-700">
        <path d="M2 3.5h3.5v9H2M5.5 8h5" fill="none" stroke="currentColor" opacity=".65" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <rect x="9.5" y="5.5" width="5" height="5" rx="1.2" fill="currentColor"/>
      </svg>
      <h3 className={cn("mr-auto min-w-0 flex-1 basis-[60%] break-words font-medium @[460px]:basis-0",labelTracking(title))}>{title}</h3>
      {comparing && <span className={cn("mt-px inline-flex h-[18px] items-center gap-1.5 rounded-[5px] bg-fg-grey-100 px-1.5 text-[11px] leading-4 text-fg-grey-700 motion-safe:animate-[forge-ledger-fade_200ms_ease]",labelTracking(text("评审中","Judging")))}>
        <span aria-hidden="true" className="size-2.5 rounded-full border border-fg-grey-300 border-t-foreground motion-safe:animate-[spin_900ms_linear_infinite]" />
        {text("评审中","Judging")}
      </span>}
      <span aria-live="polite" className="ml-auto min-w-0 break-words text-xs leading-5 text-fg-grey-700 tabular-nums">{champion ? text("获胜方案 · ", "Winner · ") + champion.name : pending ? heading(pending[0]) + " · " + complete + "/" + total : text("暂无答案", "No answers")}</span>
    </header>
    {!!rounds.length && <div role="region" aria-label={text("评审对阵","Judge bracket")} className="overflow-x-auto [overflow-y:clip] [scrollbar-width:thin]">
      <div className="flex gap-7" style={{ minWidth: rounds.length * 196 - 28 }}>
        {rounds.map((round, r) => <div key={r} className="min-w-0 flex-1">
          <h4 className={cn("mb-1.5 text-[10px] font-medium uppercase leading-4 text-fg-grey-700",locale === "zh" ? "text-[11px] tracking-[.04em]" : "tracking-[.05em]", !round.some(m => m.a || m.b) && "opacity-60")}>{heading(r)}</h4>
          <div className="relative" style={{height}}>
            {round.map((match, i) => {
              const id = r + "-" + i;
              const { top, bottom } = positions[r][i];
              const spread = (bottom - top) / 2;
              const next = r < rounds.length - 1;
              const live = comparing === match;
              const current = active === match;
              return <div key={id}>
                {next && <svg aria-hidden="true" className="pointer-events-none absolute left-full w-7 overflow-visible text-fg-grey-300" style={{top,height:spread*2}}>
                  {[match.a, match.b].map((entry,k) => {
                    const advanced = !!entry && entry === match.winner;
                    const eliminated = !!match.winner && !advanced;
                    return <path key={k} d={`M0 0 H8 Q14 0 14 6 V${spread-6} Q14 ${spread} 20 ${spread} H28`}
                      transform={k ? `translate(0 ${spread*2}) scale(1 -1)` : undefined}
                      stroke="currentColor" strokeWidth="1.5" fill="none" pathLength={1}
                      className={cn("motion-safe:transition-[color,stroke] duration-300", advanced && "motion-safe:animate-[forge-evidence-line_420ms_cubic-bezier(.32,.72,.24,1)]",
                        advanced && (champion === entry ? "text-fg-blue-500 dark:text-fg-blue-400" : "text-fg-grey-500"), eliminated && "text-fg-grey-200")}
                      strokeDasharray={advanced ? "1" : eliminated ? ".06 .06" : undefined}/>;
                  })}
                </svg>}
                <button type="button" data-match={id} aria-label={heading(r) + " " + (i + 1)} aria-pressed={current}
                  aria-describedby={description + id}
                  ref={el => { if (el) refs.current.set(id, el); else refs.current.delete(id); }}
                  className="group absolute inset-x-0 cursor-pointer rounded-[10px] text-left focus-visible:outline-2 focus-visible:outline-accent focus-visible:-outline-offset-2"
                  style={{top:top-20,height:spread*2+40}}
                  onClick={() => select([r,i])} onKeyDown={e => {
                    if (e.key === "Escape") close();
                    if (["ArrowLeft","ArrowRight","ArrowDown","ArrowUp","Home","End"].includes(e.key)) {
                      e.preventDefault(); move(r,i,e.key);
                    }
                  }}>
                  <span id={description + id} className="sr-only">{[match.a?.name, match.b?.name, live && text("评审中","Judging"),
                    match.winner && text("晋级 · ","Advanced · ") + match.winner.name,match.reason].filter(Boolean).join(" · ")}</span>
                  {[match.a,match.b].map((entry,k) => {
                    const won = !!entry && entry === match.winner;
                    return <span key={k} data-slot={entry?.id ?? ""} className={cn(
                      "absolute inset-x-0 flex h-10 items-center gap-[7px] rounded-[10px] px-2.5 motion-safe:transition-[opacity,box-shadow,background-color] duration-300",
                      k ? "bottom-0" : "top-0",
                      entry ? "bg-background shadow-sm ring-1 ring-inset ring-fg-grey-200 group-hover:ring-fg-grey-400 group-aria-pressed:ring-fg-grey-400"
                        : "border border-dashed border-fg-grey-300 bg-fg-grey-50 text-fg-grey-700",
                      entry && match.winner && !won && "text-fg-grey-600 [&_svg]:grayscale",
                      live && "ring-fg-grey-400 shadow-md")}>
                      {entry ? <span key={entry.id} className={cn("flex min-w-0 items-center gap-[7px]",r > 0 && "motion-safe:starting:-translate-x-[28px] motion-safe:starting:opacity-0 motion-safe:transition-[translate,opacity] duration-[420ms] ease-[cubic-bezier(.32,.72,.24,1)]")}>
                        {name(entry,live)}
                      </span> : k && match.bye ? text("轮空","Bye") : <span className="sr-only">{text("待晋级","Pending")}</span>}
                      {entry && match.winner && <span className={cn("ml-auto flex shrink-0 items-center gap-1 text-[11.5px] leading-4 tabular-nums motion-safe:animate-[forge-ledger-fade_220ms_ease]",won ? "font-medium text-fg-black" : "text-fg-grey-600")}>
                        {won && !next && <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-[5px] bg-fg-blue-500/10 text-fg-blue-700 dark:text-fg-blue-300 motion-safe:animate-[forge-rule-result_300ms_ease-out_760ms_backwards]">
                          <svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor"><path d="M4 2h8v1h3v2a4 4 0 0 1-4 4 4 4 0 0 1-2 1v2h2v2H5v-2h2v-2a4 4 0 0 1-2-1 4 4 0 0 1-4-4V3h3Zm0 2H2v1a3 3 0 0 0 2.5 3L4 6Zm8 0v2l-.5 2A3 3 0 0 0 14 5V4Z"/></svg>
                        </span>}
                        {match.result?.scores?.[k]?.toFixed(1)}
                      </span>}
                    </span>;
                  })}
                </button>
              </div>;
            })}
          </div>
        </div>)}
      </div>
    </div>}
    {active && selected && <div ref={panel} data-judge-detail="" className="mt-[18px] overflow-clip rounded-xl bg-background shadow-sm ring-1 ring-fg-grey-200"
      onKeyDown={event => { if (event.key === "Escape") { event.preventDefault(); close(); } }}>
      <div key={panelKey} className="flex flex-col gap-2.5 px-3.5 py-3 motion-safe:animate-[forge-ledger-fade_220ms_ease]">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="mr-auto font-medium"><span className={labelTracking(heading(selected[0]))}>{heading(selected[0])}</span>{selected[0] !== rounds.length-1 && " " + (selected[1]+1)}</strong>
          <span className="text-xs leading-4 text-fg-grey-700">{active.bye ? text("轮空","Bye") : active === comparing
            ? judging + text(" 正在比较…"," is comparing…")
            : active.result?.judge ?? (active.winner ? text("已评审","Judged") : text("尚未评审","Not judged yet"))}</span>
          <button type="button" className="grid size-5 cursor-pointer place-items-center rounded text-fg-grey-600 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-accent" aria-label={text("关闭","Close")} onClick={close}>
            <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12"><path d="m2 2 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.25"/></svg>
          </button>
        </div>
        <div className="grid gap-2 @[460px]:grid-cols-2">
          {[active.a,active.b].map((entry,i) => entry ? <div key={entry.id} className={cn(
            "flex min-h-[133px] min-w-0 flex-col rounded-[9px] bg-fg-grey-50 px-2.5 pt-[9px] pb-2.5 break-words ring-1 ring-inset ring-fg-grey-100 motion-safe:transition-colors duration-300",
            active.winner && active.winner !== entry && "text-fg-grey-700")}>
            <div className="flex items-center gap-[7px] leading-[18px]">
              {name(entry)}
              {active.result && <span className="ml-auto flex shrink-0 items-center gap-[7px] text-[11.5px] font-medium leading-4 tabular-nums">
                {active.winner === entry && <span className={cn("rounded bg-fg-blue-500/10 px-[5px] text-[11px] text-fg-blue-700 dark:text-fg-blue-300 motion-safe:animate-[forge-rule-result_260ms_ease-out]",labelTracking(text("晋级","Winner")))}>{text("晋级","Winner")}</span>}
                {active.result.scores?.[i]?.toFixed(1)}
              </span>}
            </div>
            {entry.meta && <p className="mt-0.5 text-[11.5px] leading-[18px] text-fg-grey-700">{entry.meta}</p>}
            <p tabIndex={0} aria-label={text("方案内容 · ","Answer of ") + entry.name}
              className="mt-1 max-h-[72px] overflow-y-auto rounded whitespace-pre-wrap text-xs leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere] [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">{entry.answer}</p>
          </div> : <p key={i} className="grid min-h-[133px] place-items-center rounded-[9px] border border-dashed border-fg-grey-200 text-xs text-fg-grey-700">{active.bye ? text("轮空","Bye") : text("待晋级","Pending")}</p>)}
        </div>
        {active.reason && <p role="status" className="text-[12.5px] leading-[18px] text-fg-grey-700 wrap-anywhere motion-safe:animate-[forge-fade-up_280ms_ease-out]"><span className="sr-only">{active.winner?.name} · </span>{active.reason}</p>}
        {champion && selected[0] === rounds.length - 1 && onUse && <div className="flex justify-end">
          <button type="button" className={cn("min-h-6 cursor-pointer rounded-md bg-foreground px-[9px] text-xs font-medium text-background hover:opacity-85 focus-visible:outline-2 focus-visible:outline-accent motion-safe:transition-opacity duration-[160ms]",labelTracking(text("采用","Use ") + champion.name))}
            onClick={() => onUse(champion)}>{text("采用","Use ")}{champion.name}</button>
        </div>}
      </div>
    </div>}
  </section>;
}

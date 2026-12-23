"use client";

import { useId, useState, type ReactNode } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ConflictFile = {
  path: string;
  /** One proposed change per agent. */
  changes: { agent: string; summary: string; lines?: [number, number]; writing?: boolean }[];
};

export type ConflictRadarProps = {
  title: ReactNode;
  agents: string[];
  descriptions?: Record<string, string>;
  merged?: boolean;
  onReset?: () => void;
  files: ConflictFile[];
  /** Agents still working. Merge stays unavailable until they finish. */
  pending?: string[];
  choices: Record<string, string>;
  onChoose: (path: string, agent: string) => void;
  onMerge: (resolved: Record<string, string>) => void;
  disabled?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function RadarHint({ children, content, header, reduced }: {
  children: ReactNode;
  content: ReactNode;
  header?: boolean;
  reduced: boolean;
}) {
  return <Tooltip.Root>
    <Tooltip.Trigger delay={180} render={<span tabIndex={0} className={cn("relative inline-flex cursor-help items-center justify-center rounded align-middle focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-foreground", header ? "min-h-7 min-w-8 gap-1.5" : "size-8")} />}>
      {children}
    </Tooltip.Trigger>
    <Tooltip.Portal>
      <Tooltip.Positioner side={header ? "bottom" : "top"} sideOffset={3} collisionPadding={8} className="z-50">
        <Tooltip.Popup role="tooltip" data-motion={reduced ? "none" : "auto"}
          className={cn("forge-popup w-[232px] max-w-[min(var(--available-width),calc(100vw-16px))] rounded-lg bg-background text-left text-xs leading-[18px] wrap-anywhere text-fg-grey-700 shadow-md ring-1 ring-fg-grey-200",
            header ? "px-3 py-2.5" : "px-2.5 py-[7px]")}>
          {content}
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  </Tooltip.Root>;
}

export function ConflictRadar({ title, agents, descriptions, merged, onReset, files, pending = [], choices, onChoose, onMerge, disabled, locale = "zh", motion = "auto", className }: ConflictRadarProps) {
  const id = useId();
  const reduced = useReducedMotion(motion);
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [selected, select] = useState<string>();
  const groups = files.map(file => ({
    ...file, candidates: file.changes.filter(a => file.changes.some(b => a !== b &&
      (!a.lines || !b.lines || (a.lines[0] <= b.lines[1] && b.lines[0] <= a.lines[1])))),
  }));
  const conflicts = groups.filter(f => f.candidates.length > 1);
  const resolved = conflicts.filter(f => f.candidates.some(c => c.agent === choices[f.path]));
  const remaining = conflicts.length - resolved.length;
  const current = conflicts.find(f => f.path === selected) ?? conflicts.find(f => !resolved.includes(f)) ?? conflicts.at(-1);
  const ranges = current?.candidates.flatMap(c => c.lines ? [c.lines] : []) ?? [];
  const range = ranges.length && ranges.length === current?.candidates.length
    ? [Math.min(...ranges.map(r => r[0])), Math.max(...ranges.map(r => r[1]))].join("–") : "";
  const working = new Set([...pending, ...files.flatMap(f => f.changes.filter(c => c.writing).map(c => c.agent))]);
  const ready = !working.size && !remaining && files.some(f => f.changes.length);
  const locked = disabled || merged;
  const hues = ["bg-fg-black/10 ring-fg-black/25", "bg-fg-yellow-100 ring-fg-yellow-500", "bg-fg-green-100 ring-fg-green-500"];
  const labels = [text("改动", "Changed"), text("冲突", "Conflict"), text("保留", "Kept")];
  const mark = (agent: string, active = false) => {
    const index = agents.indexOf(agent) % 3;
    return <svg aria-hidden viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
      className={cn("size-[18px] shrink-0 rounded-[5px] bg-background p-[3px] text-fg-black ring-1 ring-fg-grey-200", active && !reduced && "motion-safe:animate-[pulse_1400ms_ease-in-out_infinite_alternate]", index === 0 && "text-fg-yellow-700")}>
      {index === 0 ? <path d="M8 1v14M1 8h14M3 3l10 10M3 13L13 3M5 2l6 12M2 11l12-6" /> :
        index === 1 ? <><circle cx="8" cy="8" r="6.5" /><ellipse cx="8" cy="8" rx="3" ry="6.5" /><path d="M2 6h12M2 10h12" /></> :
        <path d="M2 7a6 6 0 0 1 10-3l2 2m0-4v4h-4M14 9A6 6 0 0 1 4 12l-2-2m0 4v-4h4" />}
    </svg>;
  };
  const wait = text("等待 ", "Waiting for ") + working.size + text(" 个助手", " agents");
  const count = remaining + text(" 处冲突待处理", " conflicts to settle");
  function merge() {
    if (!ready || locked) return;
    onMerge(Object.fromEntries(resolved.map(file => [file.path, choices[file.path]])));
  }
  return <section className={cn("@container w-full max-w-[560px] rounded-[10px] bg-background text-xs text-fg-black shadow-sm ring-1 ring-fg-grey-200", className)}>
    <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-2 px-3">
      <h3 className={cn("flex min-w-0 items-center gap-2.5 px-1 text-[13px] leading-5 font-medium [overflow-wrap:anywhere]", labelTracking(title))}>
        <svg aria-hidden className="size-4 shrink-0 text-fg-black" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
          <circle cx="8" cy="8" r="6.4" opacity=".45" /><circle cx="8" cy="8" r="3.3" opacity=".7" /><path d="M8 8l4.6-4.6" strokeLinecap="round" /><circle cx="11.2" cy="10.6" r="1.3" stroke="none" fill="currentColor" />
        </svg>{title}
      </h3>
      {merged && onReset ? <button type="button" className="cursor-pointer rounded-md px-2 py-1 ring-1 ring-fg-grey-200" onClick={() => { select(undefined); onReset(); }}>{text("重新演示", "Replay")}</button> :
        <button type="button" disabled={!ready || locked} onClick={merge}
          className={cn("min-h-6 shrink-0 cursor-pointer rounded-md px-2 font-medium disabled:cursor-default", !reduced && "motion-safe:transition-colors duration-[240ms]", ready && !locked ? "bg-accent text-accent-foreground" : "text-fg-grey-700 ring-1 ring-fg-grey-200")}>
          {merged ? text("已合并", "Merged") : remaining ? count : working.size ? wait : text("合并 ", "Merge ") + agents.length + text(" 个分支", " branches")}
        </button>}
    </div>
    <div className="relative overflow-x-auto">
      <table aria-label={text("各助手的文件改动", "Files by agent")} className="w-full text-left text-fg-grey-700">
        <thead><tr className="h-8 border-y border-fg-grey-200"><th scope="col" className="min-w-[128px] px-1 @[280px]:min-w-[148px] @[280px]:px-2 @[440px]:px-4 font-normal">
          <span className="sr-only">{text("文件", "File")}</span>
          <span aria-hidden className="flex flex-wrap gap-1 text-[11px] @[440px]:gap-3">{labels.map((label,i) => <span key={label} className={cn("flex items-center gap-1", labelTracking(label))}>
            <i className={cn("h-1.5 w-3 rounded-full ring-1 ring-inset", hues[i])} />{label}</span>)}</span>
        </th>
        {agents.map(agent => {
          const involved = conflicts.filter(f => f.candidates.some(c => c.agent === agent));
          const busy = working.has(agent);
          const status = busy ? text("工作中", "Working") : text("完成", "Done");
          const stats = [
            [files.filter(f => f.changes.some(c => c.agent === agent)).length, text("文件", "Files")],
            [involved.filter(f => !resolved.includes(f)).length, text("待处理", "Conflicts")],
            [resolved.filter(f => choices[f.path] === agent).length, text("保留", "Kept")],
          ] as const;
          return <th key={agent} scope="col" className="w-11 min-w-11 @[300px]:w-12 border-l border-fg-grey-200 px-1 text-center font-normal @[440px]:w-[18.57%] @[440px]:min-w-20">
            <RadarHint header reduced={reduced} content={<>
              <div className="flex items-center gap-2 text-[13px] leading-5 font-medium text-fg-black">
                {mark(agent)}<span className={labelTracking(agent)}>{agent}</span>
                <span className={cn("ml-auto shrink-0 rounded-[5px] px-1.5 text-[11px]", labelTracking(status), busy ? "bg-fg-grey-100" : "bg-fg-green-100 text-fg-green-700")}>{status}</span>
              </div>
              {descriptions?.[agent] && <div className="mt-0.5 text-xs leading-[18px]">{descriptions[agent]}</div>}
              <dl className="mt-2.5 grid grid-cols-3 gap-1.5">
                {stats.map(([value, label]) => <div key={label} className="flex min-h-6 items-center justify-center gap-1 rounded bg-fg-grey-50">
                  <dt className={cn("text-[11px]", labelTracking(label))}>{label}</dt><dd className="order-first font-medium text-fg-black tabular-nums">{value}</dd>
                </div>)}
              </dl>
            </>}>
              {mark(agent, busy)}<span className={cn("sr-only @[440px]:not-sr-only", labelTracking(agent))}>{agent}</span>
            </RadarHint>
          </th>;
        })}</tr></thead>
        <tbody>{groups.map((file,i) => {
          const settled = resolved.includes(file);
          const conflict = conflicts.includes(file);
          const participants = agents.filter(agent => file.candidates.some(c => c.agent === agent));
          const first = agents.indexOf(participants[0]);
          const last = agents.indexOf(participants[participants.length - 1]);
          const split = file.path.lastIndexOf("/") + 1;
          const dot = file.path.indexOf(".", split + 1);
          const label = <><i aria-hidden className={cn("size-1.5 shrink-0 rounded-full", settled ? "bg-fg-green-600" : conflict ? "bg-fg-yellow-700" : "bg-fg-grey-200", !reduced && "motion-safe:transition-colors duration-300")} />
            <span className="wrap-anywhere text-balance text-fg-grey-800"><span className="sr-only text-fg-grey-600 @[440px]:not-sr-only">{file.path.slice(0,split)}</span>{dot < 0 ? file.path.slice(split) : <>{file.path.slice(split,dot)}<wbr />{file.path.slice(dot)}</>}</span></>;
          return <tr key={file.path} className={cn("h-9 border-b border-fg-grey-200 text-[13px] leading-5", !reduced && "motion-safe:transition-colors duration-[160ms]", file === current ? (settled ? "bg-fg-grey-100" : "bg-fg-yellow-100/40") : i % 2 === 1 && "bg-fg-grey-50")}>
            <th scope="row" className="font-normal">
              {conflict ? <button type="button" aria-pressed={file === current} aria-controls={merged ? undefined : id} aria-label={(settled ? labels[2] : labels[1]) + " " + file.path}
                className="flex min-h-[35px] w-full cursor-pointer items-center gap-2 px-2 @[440px]:gap-2.5 @[440px]:px-4 text-left hover:bg-fg-grey-100 focus-visible:-outline-offset-2"
                onClick={() => select(file.path)}>{label}</button> : <span className="flex items-center gap-2 px-2 @[440px]:gap-2.5 @[440px]:px-4">{label}</span>}
            </th>
            {agents.map((agent, column) => {
              const c = file.changes.find(change => change.agent === agent);
              const overlapping = c && file.candidates.includes(c);
              const state = !c ? -1 : !overlapping ? 0 : !settled ? 1 : choices[file.path] === agent ? 2 : -2;
              const status = c?.writing ? text("写入中", "Writing") : labels[state] ?? (c ? text("未采用", "Left out") : text("无改动", "No changes"));
              const peers = overlapping && file.candidates.filter(other => other !== c && (!other.lines || !c.lines ||
                (other.lines[0] <= c.lines[1] && c.lines[0] <= other.lines[1]))).map(other => other.agent);
              const info = [agent, status, c?.lines?.join("–"), c?.summary, peers && peers.length && (text("重叠成员 ", "Overlaps ") + peers.join(", "))].filter(Boolean).join(" · ");
              const linked = !settled && first >= 0 && first < last && column >= first && column <= last;
              return <td key={agent} className="relative border-l border-fg-grey-200 text-center">
                {linked && <span aria-hidden className={cn("pointer-events-none absolute top-1/2 h-[1.5px] -translate-y-1/2 overflow-hidden bg-fg-yellow-500/60",
                  column === first ? "left-1/2 origin-left" : "left-0", column === last ? "right-1/2 origin-right" : "right-0",
                  !reduced && "motion-safe:transition-transform motion-safe:duration-[560ms] motion-safe:starting:scale-x-0")}>
                  {!reduced && <span className="forge-shimmer block h-full [animation-duration:1600ms]!" />}
                </span>}
                {c ? <RadarHint reduced={reduced} content={<>
                  <div className="flex flex-wrap items-center gap-2 font-medium text-fg-black">
                    <span className={labelTracking(agent)}>{agent}</span>
                    <span className={cn("rounded-[5px] px-1.5 text-[11px]", labelTracking(status),
                      state === 1 ? "bg-fg-yellow-100 text-fg-yellow-700" : state === 2 ? "bg-fg-green-100 text-fg-green-700" : "bg-fg-grey-100")}>{status}</span>
                  </div>
                  {(c.lines || (peers && peers.length > 0)) && <div className="mt-0.5 text-[11px] leading-4">
                    {[c.lines && text("第 ", "Lines ") + c.lines.join("–") + text(" 行", ""), peers && peers.length && text("重叠成员 ", "Overlaps ") + peers.join(text("、", ", "))].filter(Boolean).join(" · ")}
                  </div>}
                  <div className="mt-0.5">{c.summary}</div>
                </>}>
                  <span className="sr-only">{info}</span>
                  <span aria-hidden className={cn("h-2 overflow-hidden rounded-full",
                    !reduced && "motion-safe:transition-[width,box-shadow,background-color,clip-path] motion-safe:duration-[300ms,300ms,300ms,520ms] [clip-path:inset(0_round_4px)] motion-safe:starting:[clip-path:inset(0_100%_0_0_round_4px)]",
                    state < 0 ? "w-3 bg-fg-grey-200" : "w-8 ring-1 ring-inset", hues[state])}>
                    {c.writing && !reduced && <span className="forge-shimmer block h-full [animation-duration:1300ms]!" />}
                  </span>
                </RadarHint> : <><span className="sr-only">{status}</span><span aria-hidden className="relative mx-auto block size-1 rounded-full bg-fg-grey-200" /></>}
              </td>;
            })}
          </tr>;
        })}</tbody>
      </table>
    </div>
    <div className="relative grid min-h-[163px] items-center p-3">
      <span role="status" className={current && !merged ? "sr-only" : "text-center text-fg-grey-700"}>
        {merged ? text("已合并所有分支", "Branches merged") : working.size ? wait : remaining ? count : text("没有待处理的冲突", "No conflicts left")}
      </span>
      {current && !merged && <fieldset id={id} disabled={disabled} className="min-w-0"
        onKeyDown={event => {
          if (event.key.startsWith("Arrow") || event.key === " ") select(current.path);
        }}>
        <legend className={cn("mb-2.5 px-1 font-medium", !reduced && "motion-safe:animate-[forge-change-in_320ms_ease-out]")}>
          <span className={cn("text-[13px] leading-5", labelTracking(text("选择方案", "Choose a change")))}>{resolved.includes(current) ? text("已解决", "Settled") : text("选择方案", "Choose a change")}</span>
          <span className="ml-2 font-normal wrap-anywhere text-fg-grey-700">{current.path.split("/").pop()}{range && <> · <span className="inline-block">{text("第 ", "lines ") + range + text(" 行", "")}</span></>}</span></legend>
        <div key={current.path} className={cn("grid gap-2 [grid-template-columns:repeat(auto-fit,minmax(min(144px,100%),1fr))]", !reduced && "motion-safe:animate-[forge-change-in_360ms_ease-out]")}>
          {current.candidates.map(c => <label key={c.agent} className={cn("min-h-[104px] cursor-pointer rounded-lg bg-fg-grey-50 p-3 ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 has-focus-visible:outline has-disabled:cursor-default",
            !reduced && "motion-safe:transition-[background-color,box-shadow,transform] duration-[200ms,300ms,160ms]",
            choices[current.path] === c.agent && "bg-background",
            resolved.includes(current) && choices[current.path] !== c.agent && "bg-fg-grey-50 text-fg-grey-700 ring-fg-grey-100 hover:text-fg-black")}>
            <input type="radio" className="sr-only" name={id + current.path} value={c.agent} checked={choices[current.path] === c.agent}
              onChange={() => onChoose(current.path, c.agent)} />
            <span className="flex flex-wrap items-center gap-2 text-[13px] leading-5 font-medium">{mark(c.agent)}<span className={cn("min-w-0 wrap-anywhere", labelTracking(c.agent))}>{c.agent}</span>
              {choices[current.path] === c.agent && <span className={cn("ml-auto rounded bg-fg-green-100 px-1.5 text-[11px] leading-[18px] text-fg-green-700", labelTracking(labels[2]))}>✓ {labels[2]}</span>}</span>
            <span className="mt-0.5 block leading-[18px] text-fg-grey-700 [overflow-wrap:anywhere]">{c.lines && <span className="sr-only">{c.lines.join("–")} </span>}{c.summary}</span>
          </label>)}
        </div>
      </fieldset>}
    </div>
  </section>;
}

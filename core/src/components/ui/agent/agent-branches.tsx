"use client";

import { useState } from "react";
import { PauseLinear, PlayBoldDuotone } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { AgentMark } from "./agent-mark";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentBranch = {
  id: string;
  name: string;
  task: string;
  /** Start and finish in seconds relative to the beginning of the run. */
  start: number;
  end: number;
  tokens: number;
  /** Optional timed work blocks. The original task remains the accessible summary. */
  tasks?: { label: string; start: number; end: number; tokens?: number; failed?: boolean }[];
};
export type AgentBranchesProps = {
  title: string;
  lead: string;
  leadTokens: number;
  contextLimit: number;
  duration: number;
  elapsed: number;
  /** Each group forks together and rejoins when its last agent finishes. */
  groups: AgentBranch[][];
  /** A trailing time window in seconds. Omit to show the complete run. */
  windowSeconds?: number;
  /** Fill the leading edge of the timeline with the preceding cycle during replay. */
  loop?: boolean;
  playing?: boolean;
  onPlayingChange?: (playing: boolean) => void;
  onSeek?: (seconds: number) => void;
  /** Labels for the lead segments before, between and after forks. */
  leadTasks?: string[];
  locale?: AgentLocale;
  className?: string;
};

const colors = ["text-fg-violet-500", "text-fg-cyan-500", "text-fg-yellow-700", "text-fg-violet-400", "text-fg-green-600"];
const labels = ["text-fg-violet-800", "text-fg-cyan-800", "text-fg-yellow-800", "text-fg-violet-800", "text-fg-green-800"];
const compact = (n: number) => n >= 1000000 ? Math.round(n / 100000) / 10 + "M" : n >= 1000 ? Math.round(n / 1000) + "k" : String(n);
const time = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const progress = (now: number, start: number, end: number) => Math.max(0, Math.min(1, (now - start) / Math.max(end - start, 0.001)));
const lane = 52;
const rail = 34;

function tokensAt(branch: AgentBranch, now: number) {
  if (branch.tasks?.length && branch.tasks.every(task => task.tokens !== undefined)) {
    return Math.round(branch.tasks.reduce((total, task) => total + task.tokens! * progress(now, task.start, task.end), 0));
  }
  return Math.round(branch.tokens * progress(now, branch.start, branch.end));
}

function Spark({ path, fraction }: { path: string; fraction: number }) {
  if (fraction < 0 || fraction >= 1) return null;
  return <path d={path} fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" pathLength={100}
    strokeDasharray="9 110" strokeDashoffset={-fraction * 91} />;
}

export function AgentBranches({ title, lead, leadTokens, contextLimit, duration, elapsed, groups, windowSeconds, loop, playing, onPlayingChange, onSeek, leadTasks, locale = "zh", className }: AgentBranchesProps) {
  const [selected, select] = useState<string>();
  const [focused, focus] = useState<string>();
  const [hovered, hover] = useState<string>();
  const reduced = useReducedMotion();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!(duration > 0 && contextLimit > 0) || !Number.isFinite(elapsed)) return null;
  const now = Math.max(0, Math.min(duration, elapsed));
  const runs = groups.filter(group => group.length).map(group => ({
    group, fork: Math.min(...group.map(b => b.start)), join: Math.max(...group.map(b => b.end)),
  }));
  const agents = runs.flatMap(({ group }) => group);
  const live = agents.filter(b => b.start <= now && b.end > now);
  const active = agents.find(b => b.id === selected);
  const status = (b: AgentBranch) => now < b.start ? t("未开始", "Queued") : now < b.end ? t("执行中", "Running") : t("已完成", "Done");
  const sliding = windowSeconds !== undefined && windowSeconds > 0;
  const span = sliding ? Math.min(duration, windowSeconds) : duration;
  const left = (sliding ? now : duration) - span;
  const x = (seconds: number) => (seconds - left) / span * 100;
  const height = lane * (1 + Math.max(1, ...runs.map(r => r.group.length)));
  const tone = (b: AgentBranch) => colors[agents.indexOf(b) % colors.length];
  const usage = [{ id: "lead", name: lead, tokens: leadTokens, color: "text-fg-black" }, ...agents.map(b => ({
    ...b, color: tone(b), tokens: tokensAt(b, now),
  }))];
  const highlighted = focused ?? hovered ?? selected;
  const animate = playing && !reduced;
  const events = (id: string) => ({
    onMouseEnter: () => hover(id), onMouseLeave: () => hover(undefined),
    onFocus: () => focus(id), onBlur: () => focus(undefined),
    onClick: () => select(selected === id ? undefined : id),
  });
  const chart = (shift: number) => {
    const pos = (seconds: number) => x(seconds + shift);
    const end = shift ? duration : now;
    const px = (seconds: number) => pos(seconds) * 10;
    return <div key={shift} className="absolute inset-0" aria-hidden={shift ? true : undefined}>
      <svg className="pointer-events-none absolute inset-0 size-full" viewBox={`0 0 1000 ${height}`} preserveAspectRatio="none" aria-hidden>
        <path d={`M${px(0)} ${rail}H${px(end)}`} stroke="currentColor" strokeDasharray="3 4" className="text-fg-grey-400" />
        {runs.map(({group, fork, join}) => fork <= end && join + shift >= left && <g key={group[0].id}>
          {group.map((b, i) => {
            const y = rail + (i + 1) * lane;
            const gap = Math.min(8, (px(join) - px(fork)) / (group.length * 4));
            const a = px(fork) + (group.length - 1 - i) * gap;
            const z = px(join) - (group.length - 1 - i) * gap;
            const r = Math.min(10, (z - a) / 4);
            const down = `M${a} ${rail}V${y-r}Q${a} ${y} ${a+r} ${y}H${a+r*2}`;
            const up = `M${z-r*2} ${y}H${z-r}Q${z} ${y} ${z} ${y-r}V${rail}`;
            return <g key={b.id} className={cn(tone(b), "motion-safe:transition-opacity motion-safe:duration-200", highlighted && highlighted !== b.id && "opacity-50")} fill="none" stroke="currentColor" strokeWidth={highlighted === b.id ? 2.5 : 1.5}>
              <path d={down} strokeOpacity=".65" />
              <path d={`M${a+r} ${y}H${Math.max(a+r, Math.min(z-r, px(Math.min(end,b.end))))}`} strokeOpacity=".65" />
              {b.end < join && b.end < end && <path d={`M${px(b.end)} ${y}H${Math.min(z-r, px(end))}`} strokeDasharray="3 4" strokeOpacity=".55" />}
              {end >= join && <path d={up} strokeOpacity=".65" />}
              {animate && !shift && <>
                <Spark path={down} fraction={(end-fork)/1.6} />
                <Spark path={up} fraction={(end-join)/1.6} />
              </>}
            </g>;
          })}

        </g>)}
      </svg>
      {leadTasks?.map((label, j) => {
        const start = j ? runs[j - 1]?.join : 0;
        if (start === undefined || start >= end) return null;
        const finish = Math.min(end, runs[j]?.fork ?? duration);
        if (finish + shift < left || finish <= start) return null;
        return <span key={j} className="absolute top-[23px] truncate rounded-[6px] bg-fg-grey-100 px-[7px] text-[11.5px] leading-[22px] text-fg-black ring-1 ring-inset ring-fg-grey-300 @max-[560px]:px-0 @max-[560px]:text-transparent"
          style={{ left: `calc(${pos(start)}% + ${j ? 15 : 0}px)`, width: `max(0px, calc(${pos(finish)-pos(start)}% - ${j ? 24 : 9}px))` }}>{label}</span>;
      })}
      {runs.map(({group, fork, join}) => fork <= end && join + shift >= left && <div key={group[0].id}>
        <span aria-hidden className={cn("absolute top-6 size-2 -translate-x-1/2 rounded-full border-[1.5px] border-foreground/60 bg-background", animate && "motion-safe:starting:opacity-0 motion-safe:starting:scale-[0.3] motion-safe:transition-[scale,opacity] motion-safe:duration-[260ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]")} style={{left: pos(fork)+"%"}} />
        <span aria-hidden className={cn("absolute top-5 -translate-x-1/2 rounded-[5px] px-[5px] text-[10.5px] leading-4 tabular-nums motion-safe:transition-colors motion-safe:duration-300 @max-[560px]:hidden", join <= end ? "bg-fg-grey-100 text-fg-black" : "bg-background text-fg-grey-700")} style={{left: pos(join)+"%"}}>
          {group.filter(b => b.end <= end).length}/{group.length}
        </span>
        {group.map((b,i) => {
          if (b.start > end || b.end + shift <= left) return null;
          const finish = Math.min(end, b.end);
          const start = Math.max(0, pos(b.start));
          const width = Math.max(0, pos(finish) - start);
          const tasks: NonNullable<AgentBranch["tasks"]> = b.tasks?.length ? b.tasks : [{ label: b.task, start: b.start, end: b.end }];
          const working = !shift && live.includes(b);
          const lit = highlighted === b.id;
          const labelStart = Math.min(40, Math.max(0, 100 * (pos(tasks[0].start) - start) / (width || 1)));
          return <button key={b.id} type="button" title={b.name + " · " + b.task} aria-pressed={!shift && active === b}
              style={{left: start+"%", width: width+"%", top: (i+1)*lane}}
              aria-label={b.name + " · " + b.task + " · " + (shift ? t("已完成","Done") : status(b))} tabIndex={shift || width < 1 ? -1 : 0} disabled={!!shift}
              {...events(b.id)}
              className={cn("absolute h-[48px] cursor-pointer rounded-md text-left focus-visible:outline-2 focus-visible:-outline-offset-2 disabled:cursor-default motion-safe:transition-opacity motion-safe:duration-200", tone(b), highlighted && !lit && "opacity-50")}>
            <span style={{ left: labelStart+"%", maxWidth: (100-labelStart)+"%" }}
              className={cn("absolute top-0.5 flex h-[18px] items-center gap-1.5 overflow-hidden rounded-[5px] bg-background pr-1.5 pl-0.5 text-xs leading-[18px] text-nowrap", animate && "motion-safe:starting:-translate-x-1 motion-safe:starting:opacity-0 motion-safe:transition-[translate,opacity] motion-safe:duration-300", lit && "bg-fg-grey-100")}>
              <AgentMark className={cn("size-3.5", animate && working && "motion-safe:animate-[pulse_1.2s_ease-in-out_infinite]")} /><span className={cn("truncate text-fg-black @max-[560px]:hidden", labelTracking(b.name))}>{b.name}</span>
            </span>
            {tasks.map((task, index) => {
              const from = Math.max(start, pos(task.start));
              const to = Math.min(pos(finish), pos(task.end));
              if (to <= from || !width) return null;
              const running = working && now < task.end;
              return <span key={index} aria-hidden className={cn("pointer-events-none absolute top-[23px] h-[22px] overflow-hidden rounded-[6px] bg-background text-[11.5px] leading-[22px] ring-1 ring-inset ring-current/25",
                task.failed && "text-fg-red", lit && "ring-current")}
                style={{left: 100*(from-start)/width+"%", width: `max(0px, calc(${100*(to-from)/width}% - 2px))`}}>
                <span className={cn("absolute inset-0 bg-current", running ? "opacity-[0.18]" : "opacity-[0.12]")} />
                <span className={cn("relative block truncate px-[7px] @max-[560px]:invisible", labels[agents.indexOf(b) % labels.length], labelTracking(task.label), task.failed && "text-fg-red", animate && running && "forge-text-shimmer motion-safe:[animation-duration:2s]!")}>{task.label}</span>
              </span>;
            })}
          </button>;
        })}
      </div>)}
    </div>;
  };
  // Use quarter-minute marks in a 48-second viewport, independent of the run length.
  const interval = sliding && span >= 48 && span < 60 ? 15 : span / 4;
  const joined = runs.filter(run => run.join <= now).length;
  return <section aria-label={title} onKeyDown={event => { if (event.key === "Escape") select(undefined); }}
    className={cn("@container mx-auto w-full min-w-0 max-w-[772px] text-[13px] leading-5 text-fg-black", className)}>
    <div className="forge-surface-card relative z-10 overflow-hidden rounded-xl bg-background shadow-xs ring-1 ring-fg-grey-200">
      <header className="flex min-h-[50.5px] flex-wrap items-center gap-x-2.5 gap-y-1 py-3 pr-3 pl-4 relative after:absolute after:inset-x-0 after:bottom-0 after:h-px after:bg-fg-grey-200 after:opacity-50">
        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 fill-none stroke-current text-fg-grey-700" strokeWidth={1.25} strokeLinecap="round">
          <path d="M4 5v6m1-1c4 0 7-1 7-3" /><circle cx="4" cy="3.5" r="1.5" /><circle cx="4" cy="12.5" r="1.5" /><circle cx="12" cy="5.5" r="1.5" />
        </svg>
        <strong title={title} className={cn("min-w-0 truncate font-medium @max-[440px]:max-w-[45%]", labelTracking(title))}>{title}</strong>
        <span role="status" className="flex min-w-0 items-center gap-1.5 text-xs text-fg-grey-700 @max-[440px]:order-last @max-[440px]:w-full @max-[440px]:pl-[26px]">
          {live.length > 0 && <span aria-hidden className={cn("size-2 shrink-0 rounded-full border border-foreground/50 border-t-transparent", animate && "motion-safe:animate-[spin_800ms_linear_infinite]")} />}
          {live.length ? t(`等待 ${live.length} 个助手汇合`, `Waiting for ${live.length} agents`) : now === duration ? t("已完成","Complete") : t("主线执行中","Lead running")}
          {joined > 0 && <span className="sr-only">{t(`已汇合 ${joined} 组`, `${joined} groups joined`)}</span>}
        </span>
        <span className="ml-auto shrink-0 rounded-[6px] bg-fg-grey-100 px-[7px] py-px text-xs font-medium text-nowrap text-fg-grey-800 tabular-nums">{time(now)} / {time(duration)}</span>
        {onPlayingChange && <button type="button" className="grid size-[26px] shrink-0 cursor-pointer place-items-center rounded-[7px] text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms]" aria-label={playing ? t("暂停","Pause") : t("播放","Play")} onClick={() => onPlayingChange(!playing)}>
          {playing ? <PauseLinear size={13} /> : <PlayBoldDuotone size={14} />}
        </button>}
      </header>
      <div className="relative px-5 pt-[30px] pb-4">
        <div className="relative" style={{height}}>
          {[1,2,3].map(i => <span key={i} className="absolute inset-y-0 border-l border-fg-grey-200" style={{left: (sliding ? 100 - 100*i*interval/span : i*25)+"%"}}>
            <span className="absolute -top-[23px] -translate-x-1/2 text-[11px] leading-[14px] whitespace-nowrap text-fg-grey-700 tabular-nums">{sliding ? "−"+Math.round(i*interval)+"s" : time(i*interval)}</span>
          </span>)}
          {Array.from({length: height/lane - 1}, (_, i) => <span key={i} aria-hidden className="absolute inset-x-0 border-t border-fg-grey-100" style={{top:(i+1)*lane}} />)}
          <button type="button" {...events("lead")} aria-pressed={selected === "lead"} aria-label={lead}
            className={cn("absolute top-0.5 -left-1 z-10 flex h-[18px] max-w-1/3 cursor-pointer items-center gap-1.5 rounded-[5px] bg-background pr-1.5 pl-0.5 text-xs leading-[18px] focus-visible:outline-2", highlighted === "lead" && "bg-fg-grey-100")}>
            <AgentMark className="size-3.5" /><span className={cn("truncate @max-[560px]:sr-only", labelTracking(lead))}>{lead}</span>
          </button>
          <div className={cn("absolute inset-0 overflow-hidden", sliding && "[mask-image:linear-gradient(to_right,transparent,black_6%,black)]")}>
            {loop && sliding && left < 0 && chart(-duration)}
            {chart(0)}
          </div>
          <span className="pointer-events-none absolute -top-1.5 bottom-0 border-l border-foreground/50" style={{left:x(now)+"%"}}>
            <span className="absolute -top-4 -translate-x-1/2 rounded-[5px] bg-fg-grey-100 px-1 text-[11px] leading-[14px] whitespace-nowrap text-fg-black">{t("现在","now")}</span>
          </span>
        </div>
        {onSeek && <input type="range" aria-label={t("回放进度","Playback position")} min={0} max={duration} step={0.25} value={now} onChange={e => onSeek(Number(e.target.value))} className="absolute inset-x-0 bottom-0 h-3 w-full cursor-ew-resize accent-foreground opacity-0 hover:opacity-100 focus-visible:opacity-100" />}
      </div>
      {selected === "lead" && <p role="status" className="px-4 pb-2 text-xs leading-[18px]">{lead} · {leadTokens} / {contextLimit} tokens · {time(now)}</p>}
      {active && <p role="status" className="px-4 pb-2 text-xs leading-[18px] wrap-anywhere">{active.name} · {active.task} · {time(active.start)}–{time(active.end)} · {status(active)}</p>}
    </div>
    <div className={cn("-mt-3.5 rounded-xl border border-fg-grey-200 bg-fg-grey-50 px-4 pt-6 pb-3 text-[11px] leading-4 text-fg-grey-700", animate && "motion-safe:starting:[clip-path:inset(0_-2px_100%)] motion-safe:[clip-path:inset(0_-2px_-2px)] motion-safe:transition-[clip-path] motion-safe:duration-[520ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]")}>
      <div className="mb-1.5 flex flex-wrap justify-between gap-1">
        <span className={cn("font-medium", labelTracking(t("上下文","Context")))}>{t("上下文","Context")}</span><span>{t("每个助手","Per agent")} {compact(contextLimit)} tokens</span>
      </div>
      <div className="grid grid-cols-1 gap-x-6 @min-[560px]:grid-cols-2">
        {usage.map(row => <button key={row.id} type="button" aria-label={row.name + " " + row.tokens + " / " + contextLimit + " tokens" + (row.tokens > contextLimit ? t(" 超出上限"," over limit") : "")} aria-pressed={selected === row.id} {...events(row.id)}
          className={cn("flex h-[22px] min-w-0 cursor-pointer items-center gap-2 rounded text-[11.5px] leading-5 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-200 pointer-coarse:h-7", highlighted === row.id && "bg-fg-grey-100", !row.tokens && highlighted !== row.id && "text-fg-grey-600")}>
          <AgentMark className={cn("size-3.5", row.color, !row.tokens && "opacity-50", animate && live.some(b => b.id === row.id) && "motion-safe:animate-[pulse_1.2s_ease-in-out_infinite]")} /><span title={row.name} dir="auto" className={cn("w-[104px] max-w-2/5 truncate text-left", labelTracking(row.name))}>{row.name}</span>
          <span className="h-[5px] flex-1 overflow-hidden rounded bg-fg-grey-200">
            <span style={{width: Math.min(100,row.tokens/contextLimit*100)+"%"}} className={cn("block h-full rounded bg-current", animate && "motion-safe:transition-[width] motion-safe:duration-[240ms]", row.tokens > contextLimit ? "text-fg-red-500" : row.color)} />
          </span>
          <span title={String(row.tokens)} className={cn("min-w-[30px] text-right text-[11px] font-medium tabular-nums", row.tokens > contextLimit && "text-fg-red")}>{row.tokens ? compact(row.tokens) : "–"}</span>
        </button>)}
      </div>
    </div>
  </section>;
}

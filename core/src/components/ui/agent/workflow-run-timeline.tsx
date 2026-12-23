"use client";

import { useRef, useState } from "react";
import { CloseCircleLinear } from "../../../icons";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { formatDuration, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type WorkflowPhase = {
  id: string;
  label: string;
  start: number;
  end: number;
  kind: "lookup" | "agent" | "approval" | "send" | "waiting" | "crm";
  needsReview?: boolean;
  failed?: boolean;
};
export type WorkflowTrack = {
  id: string;
  title: string;
  phases: WorkflowPhase[];
  upcoming?: boolean;
  /** Optional scheduled end beyond the actual phases. */
  plannedEnd?: number;
};
export type WorkflowRunTimelineProps = {
  /** UTC timestamps in milliseconds. */
  start: number;
  end: number;
  now: number;
  tracks: WorkflowTrack[];
  onReview?: (trackId: string, phaseId: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const tones = {
  lookup: "bg-fg-cyan-500", agent: "bg-foreground", approval: "bg-fg-yellow-500",
  send: "bg-fg-green-400", waiting: "bg-fg-violet-400", crm: "bg-fg-cyan-700",
};
const valid = (time: number) => Number.isFinite(new Date(time).getTime());
const clock = (time: number) => new Date(time).toISOString().slice(11, 16);
const day = (time: number) => new Date(time).toISOString().slice(5, 10);

export function WorkflowRunTimeline({ start, end, now, tracks, onReview, locale = "zh", motion = "auto", className }: WorkflowRunTimelineProps) {
  const [choice, choose] = useState<{ track: string; phase: string }>();
  const trigger = useRef<HTMLButtonElement>(null);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!(end > start) || ![start, end, now].every(valid)) return null;
  const scale = (time: number) => Math.min(100, Math.max(0, 100 * (time - start) / (end - start)));
  const labels = {
    lookup: t("查询", "Lookup"), agent: t("智能体", "Agent"), approval: t("审批", "Approval"),
    send: t("发送", "Send"), waiting: t("等待回复", "Waiting for reply"), crm: "CRM",
  };
  const visible = (phase: WorkflowPhase) => valid(phase.start) && valid(phase.end) && phase.start < end && phase.end > start && phase.end > phase.start;
  const current = tracks.find(track => track.id === choice?.track);
  const detail = current?.phases.find(p => p.id === choice?.phase && visible(p));
  const animate = motion !== "none";
  const showNow = now >= start && now <= end;
  const position = scale(now);
  const rowMotion = animate && "motion-safe:transition-[left,width] motion-safe:duration-300 motion-safe:ease-linear";
  const formatDate = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const formatDay = new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", { weekday: "short", day: "numeric", timeZone: "UTC" });
  function select(button: HTMLButtonElement, track: WorkflowTrack, phase: WorkflowPhase) {
    trigger.current = button;
    choose(current === track && phase === detail ? undefined : { track: track.id, phase: phase.id });
  }
  function clear() {
    choose(undefined);
    trigger.current?.focus();
  }
  return <section className={cn("forge-surface-card w-full min-w-0 max-w-[756px] rounded-[14px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-inset ring-fg-grey-200", className)}
    onKeyDown={event => { if (detail && event.key === "Escape") { event.stopPropagation(); clear(); } }}>
    <div className="overflow-x-auto rounded-t-[14px]" role="region" aria-label={t("运行时间轴（UTC）", "Run timeline (UTC)")} tabIndex={0}>
      <div className="min-w-160 px-7">
        <div className="relative">
          <div className="h-16 text-[11px] leading-4 text-fg-grey-700 tabular-nums">
            {Array.from({ length: 9 }, (_, i) => {
              const time = start + (end - start) * i / 8;
              const left = i * 12.5;
              return <div key={i} className="absolute inset-y-0" style={{ left: left + "%" }}>
                <span aria-hidden className={cn("absolute top-[22px] h-1.5 border-l border-foreground/25", i % 2 === 0 && "top-[18px] bottom-0 h-auto border-dashed border-foreground/10")} />
                {i % 2 === 0 && i < 8 && <span className="absolute top-4 bg-background pr-1 pl-px leading-[18px] font-medium tracking-[0.04em] whitespace-nowrap uppercase">{formatDay.format(time)}</span>}
                <span className={cn("absolute top-[38px] -translate-x-1/2 bg-background px-0.5 text-fg-grey-600", animate && "motion-safe:transition-opacity motion-safe:duration-[160ms]", showNow && Math.abs(position - left) < 6.5 && "opacity-0")}>{clock(time)}</span>
              </div>;
            })}
          </div>
          {showNow && <div aria-label={t("当前时间", "Now")} className={cn("pointer-events-none absolute inset-y-0 top-[55px] w-px -translate-x-1/2 bg-foreground/25", rowMotion)} style={{ left: position + "%" }}>
            <span className="absolute -top-[18px] left-1/2 -translate-x-1/2 rounded-[5px] bg-foreground px-1.5 text-[11px] leading-[18px] font-medium text-background tabular-nums">{clock(now)}</span>
          </div>}
          <ol aria-label={t("运行记录", "Runs")} className="py-2">
            {tracks.map(track => {
              const phases = track.phases.filter(visible);
              const first = phases[0];
              const latest = phases.at(-1);
              if (!first || !latest) return null;
              const approval = phases.find(p => p.needsReview);
              const active = approval ?? phases.find(p => p.start <= now && p.end >= now) ?? latest;
              const upcoming = track.upcoming || first.start > now;
              const running = !upcoming && (latest.end >= now || !!approval);
              const left = scale(first.start);
              const right = scale(latest.end);
              const planned = track.plannedEnd !== undefined && valid(track.plannedEnd) ? Math.max(right, scale(track.plannedEnd)) : right;
              const state = upcoming ? t("已计划", "Scheduled") : approval ? t("待你审批", "Needs you") : running ? t("运行中", "Running") : t("已完成", "Done");
              const [id, ...name] = track.title.split(" ");
              const title = track.title + " · " + state + " · " + clock(first.start) + "–" + (running ? t("现在", "now") : clock(latest.end));
              return <li key={track.id} className={cn("relative h-16", animate && "motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-[220ms]")}>
                <div className="absolute top-0 flex h-4 max-w-60 items-center gap-1.5 text-xs leading-4"
                  style={{ left: `clamp(0px, ${left}% - 6px, 100% - 240px)` }}>
                  <button type="button" aria-label={title} aria-pressed={current === track} onClick={event => select(event.currentTarget, track, active)}
                    className="flex min-w-0 cursor-pointer items-center gap-1.5 hover:underline focus-visible:outline-2">
                    <bdi className="truncate font-medium text-foreground/75">{id}</bdi>
                    {name.length > 0 && <bdi className="truncate text-fg-grey-600">{name.join(" ")}</bdi>}
                  </button>
                  {approval && <button type="button" className={cn("shrink-0 cursor-pointer rounded bg-fg-yellow-500/[0.16] px-[5px] text-[11px] font-medium text-fg-yellow-900 hover:underline dark:text-fg-yellow-300", labelTracking(state))}
                    onClick={event => select(event.currentTarget, track, approval)}>{state}</button>}
                </div>
                <button type="button" title={track.title} aria-label={title} tabIndex={-1} aria-pressed={current === track}
                  onClick={event => select(event.currentTarget, track, active)}
                  className={cn("absolute top-5 h-[18px] cursor-pointer rounded-full hover:ring-1 hover:ring-foreground/25 focus-visible:z-10 focus-visible:outline-2",
                    upcoming ? "border border-dashed border-foreground/15" : "bg-background shadow-xs ring-1 ring-foreground/[0.07] dark:bg-foreground/[0.045]",
                    current === track && "ring-1 ring-foreground/35", rowMotion)}
                  style={{ left: `calc(${left}% - 10px)`, width: `calc(${planned - left}% + 20px)` }} />
                {!upcoming && <div aria-hidden className={cn("pointer-events-none absolute top-[22px] h-3.5 overflow-hidden rounded-full bg-fg-violet-500/[0.04] text-fg-violet-500/10 dark:text-fg-violet-400/15", rowMotion)}
                  style={{ left: `calc(${left}% - 8px)`, width: `calc(${right - left}% + ${running ? 8 : 16}px)`,
                    backgroundImage: "repeating-linear-gradient(-45deg, transparent 0 4px, currentColor 4px 5px)" }}>
                  {running && animate && <span className="absolute inset-0 bg-linear-to-r from-transparent via-fg-violet-400/15 to-transparent bg-size-[45%_100%] bg-no-repeat motion-safe:animate-[forge-shimmer_2600ms_ease-in-out_infinite]" />}
                </div>}
                {phases.map(phase => {
                  const from = scale(phase.start);
                  const size = scale(phase.end) - from;
                  const live = running && phase === active;
                  const color = phase.failed ? "text-fg-red" : upcoming ? "text-foreground/30" :
                    !live ? "text-fg-grey-700 dark:text-fg-grey-600" :
                    phase.needsReview ? "text-fg-yellow-900 dark:text-fg-yellow-300" : "text-fg-violet-700 dark:text-fg-violet-300";
                  return <button key={phase.id} type="button" title={phase.label}
                    aria-label={`${track.title} · ${phase.label} · ${clock(phase.start)}–${clock(phase.end)}`}
                    aria-pressed={current === track && phase === detail}
                    onClick={event => select(event.currentTarget, track, phase)}
                    className={cn("group absolute top-[18px] flex h-[22px] min-w-px cursor-pointer items-center rounded-sm focus-visible:z-10 focus-visible:outline-2 aria-pressed:ring-1 aria-pressed:ring-foreground", rowMotion, color)}
                    style={{ left: from + "%", width: size + "%" }}>
                    <span aria-hidden className={cn("h-[1.5px] w-full rounded-full group-hover:bg-foreground",
                      upcoming || live && phase.needsReview ? "border-t border-dashed border-current" : "bg-current", live && "opacity-75")} />
                    <span aria-hidden className={cn("absolute left-0 size-[4.5px] -translate-x-1/2 rounded-full ring-2 ring-background", upcoming ? "bg-foreground/30" : tones[phase.kind])} />
                    {live ? <span aria-hidden className="absolute right-0 size-[7px] translate-x-1/2 rounded-full border-[1.5px] border-current bg-background">
                      {animate && <span className="absolute -inset-[1.5px] rounded-full border border-current motion-safe:animate-[ping_2200ms_ease-out_infinite]" />}
                    </span> : <span aria-hidden className={cn("absolute right-0 size-[3px] translate-x-1/2 rotate-45 rounded-[0.75px] bg-current",
                      animate && "motion-safe:starting:scale-[0.3] motion-safe:starting:opacity-0 motion-safe:transition-[scale,opacity] motion-safe:duration-[320ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0.24,1)]")} />}
                    {!upcoming && size >= 10 && <span className={cn("absolute top-6 w-full truncate text-center text-[11px] leading-[14px]", !live && !phase.failed && "text-fg-grey-600", labelTracking(phase.label))}>{phase.label}</span>}
                  </button>;
                })}
              </li>;
            })}
          </ol>
        </div>
      </div>
    </div>
    <footer className="flex min-h-[37px] flex-wrap items-center gap-x-4 gap-y-1 border-t border-foreground/[0.06] py-1.5 pr-3 pl-4 text-[11.5px] leading-4 text-fg-grey-700">
      <ul aria-label={t("阶段", "Phases")} className="flex flex-wrap gap-x-3 gap-y-0.5">
        {(Object.keys(tones) as WorkflowPhase["kind"][]).filter(kind => tracks.some(track => track.phases.some(phase => phase.kind === kind && visible(phase)))).map(key => <li key={key} className={cn("flex items-center gap-1.5", labelTracking(labels[key]))}>
          {key === "agent" ? <span aria-hidden className="grid size-3 grid-cols-3 gap-[1.5px] text-foreground">
            {Array.from("010101101", (bit, i) => <i key={i} className={cn("rounded-[0.5px]", bit === "1" && "bg-current")} />)}
          </span> : <span aria-hidden className={cn("size-1.5 rounded-full", tones[key])} />}{labels[key]}</li>)}
      </ul>
      <span className="ml-auto px-1 leading-5 text-fg-black">
        <span aria-hidden>{formatDate.format(start)} – {formatDate.format(end - 1)}</span>
        <span className="sr-only">{day(start)} – {day(end - 1)} UTC</span>
      </span>
    </footer>
    {current && detail && <aside className="flex flex-wrap items-center gap-2 border-t border-fg-grey-200 px-4 py-3">
      <div className="mr-auto min-w-0 wrap-anywhere"><strong className="font-medium">{current.title} · {detail.label}</strong>
        <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{day(detail.start)} {clock(detail.start)} – {day(detail.end)} {clock(detail.end)} UTC · {formatDuration(detail.end - detail.start, locale)}</p></div>
      {detail.needsReview && onReview && <button type="button" className="cursor-pointer rounded-md bg-foreground px-3 py-1.5 font-medium text-background"
        onClick={() => onReview(current.id, detail.id)}>{t("查看审批", "Review")}</button>}
      <button type="button" className="cursor-pointer rounded-md p-1 text-fg-grey-700 hover:bg-fg-grey-100" aria-label={t("关闭阶段详情", "Close phase details")} onClick={clear}><CloseCircleLinear size={16} /></button>
    </aside>}
  </section>;
}

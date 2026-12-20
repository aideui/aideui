"use client";

import { useState } from "react";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type WorkflowPhase = {
  id: string;
  label: string;
  start: number;
  end: number;
  kind: "lookup" | "agent" | "approval" | "send" | "waiting" | "crm";
  needsReview?: boolean;
};
export type WorkflowTrack = { id: string; title: string; phases: WorkflowPhase[]; upcoming?: boolean };
export type WorkflowRunTimelineProps = {
  /** UTC timestamps in milliseconds. */
  start: number;
  end: number;
  now: number;
  tracks: WorkflowTrack[];
  onReview?: (trackId: string, phaseId: string) => void;
  locale?: AgentLocale;
  className?: string;
};

const tones = {
  lookup: "bg-fg-cyan-500", agent: "bg-fg-blue", approval: "bg-fg-yellow-500",
  send: "bg-fg-green-500", waiting: "bg-fg-violet", crm: "bg-fg-grey-500",
};

export function WorkflowRunTimeline({ start, end, now, tracks, onReview, locale = "zh", className }: WorkflowRunTimelineProps) {
  const [choice, choose] = useState<{ track: string; phase: string }>();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!(end > start) || ![start, end, now].every(n => Number.isFinite(new Date(n).getTime()))) return null;
  const scale = (time: number) => Math.min(100, Math.max(0, 100 * (time - start) / (end - start)));
  const clock = (time: number) => new Date(time).toISOString().slice(11, 16);
  const day = (time: number) => new Date(time).toISOString().slice(5, 10);
  const labels = {
    lookup: t("查询", "Lookup"), agent: t("智能体", "Agent"), approval: t("审批", "Approval"),
    send: t("发送", "Send"), waiting: t("等待回复", "Waiting"), crm: "CRM",
  };
  const visible = (phase: WorkflowPhase) => phase.start < end && phase.end > start && phase.end > phase.start;
  const current = tracks.find(track => track.id === choice?.track);
  const detail = current?.phases.find(p => p.id === choice?.phase && visible(p));
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-3 text-sm text-fg-black", className)}>
    <div className="overflow-x-auto rounded-xl border border-fg-grey-200">
      <div className="min-w-[41rem] px-5 py-4">
        <div className="relative">
          <div className="grid h-16 grid-cols-8 text-xs tabular-nums text-fg-grey-700">
            {Array.from({ length: 8 }, (_, i) => {
              const time = start + (end - start) * i / 8;
              return <div key={i}>{day(time)}<br />{clock(time)}
                <span aria-hidden className="absolute inset-y-0 border-l border-dashed border-fg-grey-200" style={{ left: i * 12.5 + "%" }} />
              </div>;
            })}
          </div>
          {tracks.map(track => {
            const phases = track.phases.filter(visible);
            const approval = phases.find(p => p.needsReview);
            const latest = phases.at(-1);
            const left = Math.min(64, scale(phases[0]?.start ?? start));
            return <div key={track.id} className="relative min-h-20">
              <div style={{ marginLeft: left + "%" }} className="flex flex-wrap items-center gap-2">
                <strong className="font-medium wrap-anywhere">{track.title}</strong>
                {approval && <button type="button" className="rounded-md bg-fg-yellow/10 px-2 py-1 text-xs font-medium text-fg-yellow-700"
                  onClick={() => choose({ track: track.id, phase: approval.id })}>{t("待你审批", "Needs you")}</button>}
              </div>
              <div className="relative my-1 h-4">
                {phases.map(phase => <button key={phase.id} type="button" title={phase.label}
                  aria-label={`${track.title} · ${phase.label} · ${clock(phase.start)}–${clock(phase.end)}`}
                  aria-pressed={current === track && phase === detail}
                  onClick={() => choose({ track: track.id, phase: phase.id })}
                  className={cn("absolute inset-y-0 flex min-w-px items-center rounded-full focus-visible:z-10 aria-pressed:ring-1 aria-pressed:ring-fg-black", track.upcoming && "opacity-50")}
                  style={{ left: scale(phase.start) + "%", width: (scale(phase.end) - scale(phase.start)) + "%" }}>
                  <span className={cn("h-2 w-full rounded-full", tones[phase.kind])} />
                </button>)}
              </div>
              {latest && <p className="text-xs text-fg-grey-700" style={{ marginLeft: Math.min(80, scale(latest.start)) + "%" }}>
                {track.upcoming ? t("即将运行", "Upcoming") : latest.label}
              </p>}
            </div>;
          })}
          {now >= start && now <= end && <div aria-label={t("当前时间", "Now")} className="pointer-events-none absolute inset-y-0 w-px bg-fg-black/40" style={{ left: scale(now) + "%" }}>
            <span className={cn("absolute top-9 rounded bg-fg-black px-1.5 text-xs tabular-nums text-background", scale(now) < 5 ? "left-0" : scale(now) > 95 ? "right-0" : "-translate-x-1/2")}>{clock(now)}</span>
          </div>}
        </div>
        <div className="flex flex-wrap gap-3 border-t border-fg-grey-200 pt-3 text-xs text-fg-grey-700">
          {(Object.keys(tones) as WorkflowPhase["kind"][]).map(key => <span key={key} className="flex items-center gap-1">
            <span className={cn("size-2 rounded-full", tones[key])} />{labels[key]}</span>)}
          <span className="ml-auto">{day(start)} – {day(end)} UTC</span>
        </div>
      </div>
    </div>
    {current && detail && <aside className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-fg-grey-50 p-3">
      <div><strong>{current.title} · {detail.label}</strong>
        <p className="text-xs text-fg-grey-700">{day(detail.start)} {clock(detail.start)} – {day(detail.end)} {clock(detail.end)} UTC</p></div>
      {detail.needsReview && onReview && <button type="button" className="rounded-lg bg-accent px-3 py-2 text-accent-foreground"
        onClick={() => onReview(current.id, detail.id)}>{t("查看审批", "Review")}</button>}
    </aside>}
  </section>;
}

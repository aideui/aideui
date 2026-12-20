"use client";

import { useState } from "react";
import { SettingsBoldDuotone } from "../../../icons";
import { AgentCard, SoftBadge, iconAction, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type VoiceTrack = {
  name: string;
  transcript: string;
  /** Normalized amplitudes from 0 to 1, one per time slot. */
  samples: number[];
};
export type VoiceSessionProps = {
  title: string;
  turn: number;
  phase: "listening" | "thinking" | "speaking" | "complete" | "interrupted";
  user: VoiceTrack;
  assistant: VoiceTrack;
  pauseMs: number;
  /** Ordered latency measurements in milliseconds. */
  latency: { label: string; ms: number }[];
  budgetMs: number;
  paused: boolean;
  onPauseChange: (paused: boolean) => void;
  onInterrupt: () => void;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-fg-grey-400", "bg-fg-violet-400", "bg-fg-blue-400", "bg-fg-red-300", "bg-fg-cyan-400"];

/** Synchronized voice tracks with incremental transcripts and a latency budget. */
export function VoiceSession({ title, turn, phase, user, assistant, pauseMs, latency, budgetMs, paused, onPauseChange, onInterrupt, locale = "zh", className }: VoiceSessionProps) {
  const [settings, setSettings] = useState(false);
  const [showText, setShowText] = useState(true);
  const [showLatency, setShowLatency] = useState(true);
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const phases = { listening: t("聆听中", "Listening"), thinking: t("思考中", "Thinking"), speaking: t("回答中", "Speaking"), complete: t("已结束", "Complete"), interrupted: t("已打断", "Interrupted") };
  const total = latency.reduce((n, part) => n + part.ms, 0);
  const remaining = budgetMs - total;
  const finished = phase === "complete" || phase === "interrupted";
  const slots = Math.max(user.samples.length, assistant.samples.length, 1);
  return (
    <AgentCard className={className} title={title} action={<button type="button" className={iconAction} aria-expanded={settings}
      aria-label={t("会话设置", "Session settings")} onClick={() => setSettings(!settings)}><SettingsBoldDuotone size={18} /></button>}>
      {settings && <div className="mb-4 flex flex-wrap gap-4 rounded-lg bg-fg-grey-50 p-3 text-xs text-fg-black">
        <label className="flex items-center gap-1"><input type="checkbox" checked={showText} onChange={event => setShowText(event.target.checked)} />{t("显示转写", "Transcript")}</label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={showLatency} onChange={event => setShowLatency(event.target.checked)} />{t("显示延迟", "Latency")}</label>
      </div>}
      <div className="flex flex-wrap items-center gap-2 text-xs text-fg-grey-700">
        <span>{t(`第 ${turn} 轮`, `Turn ${turn}`)}</span>
        <span role="status"><SoftBadge tone={paused || finished ? "grey" : phase === "thinking" ? "blue" : "green"}>{paused && !finished ? t("已暂停", "Paused") : phases[phase]}</SoftBadge></span>
        <span className="ml-auto tabular-nums">{t("停顿", "Pause")} {pauseMs} ms</span>
      </div>
      {showText && <div className="mt-3 space-y-2 text-sm text-fg-black">
        {[user, assistant].map((track, index) => <div className="flex gap-2" key={index}>
          <span className="w-14 shrink-0 truncate text-fg-grey-700">{track.name}</span>
          <p className="[overflow-wrap:anywhere]">{track.transcript || "…"}</p>
        </div>)}
      </div>}
      <div className="my-5 space-y-1">
        {[user, assistant].map((track, index) => (
          <div key={index} className="flex items-center gap-2">
            <span className="w-14 shrink-0 truncate text-xs text-fg-grey-700">{track.name}</span>
            <div aria-hidden="true" className="relative flex h-10 min-w-0 flex-1 items-center">
              {Array.from({ length: slots }, (_, slot) => (
                <span key={slot} className="h-full flex-1 px-px">
                  <span className={cn("block h-full rounded-full motion-safe:transition-transform motion-safe:duration-100", index ? "bg-fg-blue-400" : "bg-fg-grey-400")}
                    style={{ transform: `scaleY(${Math.max(0.04, Math.min(1, track.samples[slot] ?? 0))})` }} />
                </span>
              ))}
              {index === 1 && phase === "thinking" && <span className={cn("absolute inset-x-0 h-2 rounded-full bg-linear-to-r from-transparent via-fg-blue-400 to-transparent bg-size-[200%_100%]", !paused && "motion-safe:animate-[forge-shimmer_1s_linear_infinite_reverse]")} />}
            </div>
          </div>
        ))}
      </div>
      {showLatency && <div className="space-y-2 border-t border-fg-grey-200 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums text-fg-grey-700">
          <span><strong className="text-lg text-fg-black">{total}</strong> ms / {budgetMs} ms</span>
          <SoftBadge tone={remaining < 0 ? "red" : "green"}>{remaining < 0 ? t("超出", "Over") : t("余量", "Under")} {Math.abs(remaining)} ms</SoftBadge>
        </div>
        <div className="flex h-2 overflow-hidden rounded-full bg-fg-grey-100" aria-hidden="true">
          {latency.map((part, i) => <span key={part.label} className={colors[i % colors.length]} style={{ width: part.ms / Math.max(total, budgetMs, 1) * 100 + "%" }} />)}
        </div>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-fg-grey-700">
          {latency.map((part, i) => <li key={part.label} className="flex items-center gap-1"><span className={cn("size-2 rounded-sm", colors[i % colors.length])} />{part.label} {part.ms} ms</li>)}
        </ul>
      </div>}
      {!finished && <div className="mt-4 flex justify-end gap-2">
        <button type="button" className={rowAction} onClick={() => onPauseChange(!paused)}>{paused ? t("继续", "Resume") : t("暂停", "Pause")}</button>
        <button type="button" className={rowAction} onClick={onInterrupt}>{t("打断", "Interrupt")}</button>
      </div>}
    </AgentCard>
  );
}

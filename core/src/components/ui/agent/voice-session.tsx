"use client";

import { useState, type ReactNode } from "react";
import {
  ChatRoundLineLinear, ClockCircleLinear, CopyLinear, DownloadLinear, MicrophoneLinear,
  PauseLinear, PlayBoldDuotone, UserLinear,
} from "../../../icons";
import { Popover } from "../popover";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type VoiceTrack = {
  name: string;
  transcript: string;
  /** Upcoming words are dimmed and excluded from the copied transcript. */
  upcoming?: string;
  avatar?: ReactNode;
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
  latency: { label: string; ms: number; icon?: ReactNode }[];
  budgetMs: number;
  onBudgetChange?: (ms: number) => void;
  elapsedMs?: number;
  medianMs?: number;
  noiseReduction?: boolean;
  onNoiseReductionChange?: (enabled: boolean) => void;
  /** The host owns all audio. This component never requests microphone access. */
  recording?: boolean;
  onRecordingChange?: (enabled: boolean) => void;
  onDownloadRecording?: () => void;
  /** Put the assistant's previous reply before the current user turn. */
  assistantFirst?: boolean;
  paused: boolean;
  onPauseChange: (paused: boolean) => void;
  onInterrupt: () => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const colors = ["text-foreground/30", "text-foreground/65", "text-foreground", "text-foreground/80", "text-foreground/45"];
const menuRow = "flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left hover:bg-foreground/5 focus-within:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-50 has-disabled:cursor-not-allowed has-disabled:opacity-50 [&>svg]:shrink-0 [&>svg]:text-foreground/55";
const action = "inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-md pl-2 pr-2.5 font-medium focus-visible:outline-2 motion-safe:transition-[color,background-color,box-shadow] motion-safe:duration-[160ms]";
const metric = "inline-flex min-h-[22px] items-center gap-[5px] rounded-md bg-foreground/[.04] pl-1.5 pr-[7px] text-xs leading-[18px] text-foreground/65 [&>svg]:text-foreground/50";
const badge = "inline-flex min-h-5 items-center rounded-[5px] px-1.5 text-xs leading-[18px] font-medium motion-safe:transition-colors motion-safe:duration-200";
const positive = "bg-fg-green-500/15 text-fg-green-800 dark:bg-fg-green-500/20 dark:text-fg-green-300";

function VoiceMark({ active }: { active: boolean }) {
  return <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px] p-[1.5px] text-foreground">
    {Array.from({ length: 9 }, (_, i) => <i key={i}
      className={cn("rounded-[.75px] bg-current", active && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")}
      style={{ animationDelay: (Math.floor(i / 3) + i % 3) * 120 + "ms" }} />)}
  </span>;
}

function Transcript({ track, finished }: { track: VoiceTrack; finished: boolean }) {
  if (!track.upcoming || finished) return track.transcript || "…";
  const spoken = Array.from(track.transcript).length;
  return Array.from(track.transcript + track.upcoming).map((character, i) =>
    <span key={i} aria-hidden={i >= spoken || undefined} className={cn("motion-safe:transition-colors motion-safe:duration-[220ms]", i >= spoken && "text-foreground/35")}>{character}</span>);
}

function Gauge() {
  return <svg width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.1" fill="none" strokeLinecap="round" aria-hidden>
    <path d="M2.5 11a5.5 5.5 0 1 1 11 0M8 10l3-3" /><circle cx={8} cy={10} r={1} />
  </svg>;
}

/** Synchronized voice tracks with incremental transcripts and a latency budget. */
export function VoiceSession({
  title, turn, phase, user, assistant, assistantFirst, pauseMs, latency, budgetMs, onBudgetChange,
  elapsedMs, medianMs, noiseReduction, onNoiseReductionChange, recording, onRecordingChange,
  onDownloadRecording, paused, onPauseChange, onInterrupt, locale = "zh", motion = "auto", className,
}: VoiceSessionProps) {
  const reduced = useReducedMotion(motion);
  const [hovered, hover] = useState<number>();
  const [focused, focus] = useState<number>();
  const [showParts, setShowParts] = useState(false);
  const hot = hovered ?? focused;
  const [showText, setShowText] = useState(true);
  const [showLatency, setShowLatency] = useState(true);
  const [copyResult, setCopyResult] = useState<"copied" | "failed">();
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const phases = { listening: t("聆听中", "Listening"), thinking: t("思考中", "Thinking"), speaking: t("回答中", "Speaking"), complete: t("已结束", "Complete"), interrupted: t("已打断", "Interrupted") };
  const total = latency.reduce((n, part) => n + part.ms, 0);
  const remaining = budgetMs - total;
  const scale = Math.max(1000, budgetMs, total);
  const finished = phase === "complete" || phase === "interrupted";
  const slots = Math.max(user.samples.length, assistant.samples.length, 1);
  const tracks = [user, assistant];
  const order = assistantFirst ? [1, 0] : [0, 1];
  const seconds = Math.floor((elapsedMs ?? 0) / 1000);
  const clock = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
  const active = !paused && !finished && phase !== "listening" && !reduced;
  const progress = (ms: number) => total > 0 ? Math.round(ms / total * 100) : 0;
  const parts = latency.map((part, i) => ({ ...part, i, percentage: progress(part.ms) })).sort((a, b) => b.ms - a.ms);
  const speaker = (index: number) => <span dir="auto" className="flex min-w-0 items-center gap-1.5 pr-1.5 text-xs leading-5 text-foreground/65">
    <span aria-hidden className="grid size-4 shrink-0 place-items-center overflow-hidden [&>*]:size-4!">
      {tracks[index].avatar ?? (index ? <VoiceMark active={active} /> : <UserLinear size={16} />)}
    </span>
    <span className="truncate" title={tracks[index].name}>{tracks[index].name}</span>
  </span>;
  const toggle = (label: string, icon: ReactNode, checked: boolean, change: (enabled: boolean) => void, disabled = false) =>
    <label className={menuRow}>{icon}<span className={cn("flex-1", labelTracking(label))}>{label}</span>
      <span className="relative grid size-4 place-items-center">
        <input className="peer size-4 cursor-pointer appearance-none rounded-sm focus-visible:outline-2 disabled:cursor-not-allowed forced-colors:appearance-auto"
          type="checkbox" checked={checked} disabled={disabled} onChange={event => change(event.target.checked)} />
        <svg aria-hidden className="pointer-events-none absolute hidden size-4 peer-checked:block forced-colors:invisible" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><path d="m3 8 3 3 7-7" /></svg>
      </span>
    </label>;
  async function copyTranscript() {
    try {
      await navigator.clipboard.writeText(order.map(i => tracks[i].name + ": " + tracks[i].transcript).join("\n"));
      setCopyResult("copied");
    } catch { setCopyResult("failed"); }
  }
  return <section data-status={phase} data-paused={paused || undefined} aria-label={t("与 " + assistant.name + " 的语音会话", "Voice call with " + assistant.name)}
    className={cn("forge-surface-card @container w-full min-w-0 max-w-[480px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-inset ring-foreground/[.08] [overflow-wrap:anywhere]", reduced && "[&_*]:transition-none! [&_*]:animate-none!", className)}>
    <header className="flex items-center gap-2 pr-3.5 pl-5 pt-4">
      <VoiceMark active={active} />
      <h3 className={cn("max-w-[45%] truncate font-medium", labelTracking(assistant.name))}>{assistant.name}</h3>
      <p className={cn("min-w-0 flex-1 truncate text-foreground/55", labelTracking(title))}>{title}</p>
      <Popover motion={motion} width="220px" align="end" sideOffset={6} className="gap-1 p-1.5 text-[13px] leading-5 text-fg-black"
        onOpenChange={() => setCopyResult(undefined)}
        trigger={<button type="button" aria-label={t("会话设置", "Session settings")} className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 aria-expanded:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[160ms]">
          <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M1 5h3m3 0h8M1 11h8m3 0h3" /><circle cx="5.5" cy="5" r="1.5"/><circle cx="10.5" cy="11" r="1.5"/>
          </svg>
        </button>}>
        <div className="grid gap-1" onKeyDown={event => {
          if (event.altKey || event.metaKey || event.ctrlKey || event.nativeEvent.isComposing) return;
          const controls = [...event.currentTarget.querySelectorAll<HTMLElement>("button:enabled,input:enabled")];
          const i = controls.indexOf(event.target as HTMLElement);
          const next = event.key === "Home" ? 0 : event.key === "End" ? controls.length - 1 :
            event.key === "ArrowDown" ? (i + 1) % controls.length : event.key === "ArrowUp" ? (i - 1 + controls.length) % controls.length : undefined;
          if (next !== undefined) { event.preventDefault(); controls[next]?.focus(); }
        }}>
          <fieldset>
            <legend className="px-2 py-1 text-xs leading-[18px] text-foreground/55">{t("会话", "Call")}</legend>
            {toggle(t("显示转写", "Transcript"), <ChatRoundLineLinear size={16} />, showText, setShowText)}
            {toggle(t("显示延迟", "Latency"), <Gauge />, showLatency, setShowLatency)}
            {onNoiseReductionChange && toggle(t("降噪", "Noise reduction"), <MicrophoneLinear size={16} />, !!noiseReduction, onNoiseReductionChange)}
            {onRecordingChange && toggle(t("录制会话", "Record call"), <span aria-hidden className="mx-0.5 grid size-3 place-items-center rounded-full border border-foreground/55"><i className="size-1.5 rounded-full bg-foreground/55" /></span>, !!recording, onRecordingChange, finished)}
          </fieldset>
          {onBudgetChange && <div className="border-t border-fg-grey-200 pt-1">
            <fieldset>
              <legend className="px-2 py-1 text-xs leading-[18px] text-foreground/55">{t("延迟目标", "Latency budget")}</legend>
              {[600, 800, 1000].map(ms => <button key={ms} type="button" className={menuRow} aria-pressed={budgetMs === ms} onClick={() => onBudgetChange(ms)}>
                <Gauge />{ms.toLocaleString("en-US")} ms{budgetMs === ms && <span aria-hidden className="ml-auto">✓</span>}
              </button>)}
            </fieldset>
          </div>}
          <div className="border-t border-fg-grey-200 pt-1">
            <button type="button" className={menuRow} onClick={copyTranscript} disabled={!user.transcript && !assistant.transcript}><CopyLinear size={16} />{t("复制转写", "Copy transcript")}</button>
            {copyResult && <p role="status" className="px-2">{copyResult === "copied" ? t("已复制", "Copied") : t("复制失败", "Copy failed")}</p>}
            {onDownloadRecording && <button type="button" className={menuRow} onClick={onDownloadRecording}><DownloadLinear size={16} />{t("下载录音", "Download recording")}</button>}
          </div>
        </div>
      </Popover>
    </header>
    <div className="px-5 pt-[18px] pb-[30px]">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{t(`第 ${turn} 轮`, `Turn ${turn}`)}</span>
        <span role="status" className={cn(badge, "tracking-[.04em]", paused || finished ? "bg-foreground/5" : phase === "listening" ? positive : "bg-foreground/10 text-foreground")}>
          {paused && !finished ? t("已暂停", "Paused") : phases[phase]}
        </span>
        {recording && !finished && <span className="text-fg-red">{t("录制中", "Recording")}</span>}
        {phase === "thinking" && <span className="ml-auto text-fg-grey-700">{t("停顿", "Pause")} {pauseMs} ms</span>}
      </div>
      {showText && <div className="mt-3 min-h-16 space-y-1">
        {order.map(i => <div key={i} className="grid grid-cols-[72px_minmax(0,1fr)] items-start">
          {speaker(i)}
          <p dir="auto" className="whitespace-pre-wrap text-foreground/[.88]">
            <Transcript track={tracks[i]} finished={finished} />
          </p>
        </div>)}
      </div>}
      <div className="relative mt-4 flex flex-col gap-5">
        {tracks.map((track, index) => <div key={index} className="grid grid-cols-[72px_minmax(0,1fr)] items-center">
          {speaker(index)}
          <div aria-hidden className="relative flex h-8 min-w-0 items-center [mask-image:linear-gradient(to_right,transparent,currentColor_10%,currentColor)]">
            {Array.from({ length: slots }, (_, slot) => {
              const sample = Math.min(1, Math.max(0, track.samples[slot] ?? 0));
              return <span key={slot} className="grid h-full min-w-0 flex-1 place-items-center">
                <span className={cn("h-full w-1/2 max-w-0.5 rounded-full motion-safe:transition-[transform,background-color] motion-safe:duration-100",
                  !sample ? "bg-foreground/20" : index ? "bg-foreground" : "bg-foreground/60")}
                  style={{ transform: `scaleY(${Math.max(.05, sample)})` }} />
              </span>;
            })}
            {index === 1 && phase === "thinking" && !paused && !reduced && <span className="forge-shimmer absolute inset-x-0 h-1" />}
          </div>
        </div>)}
        {showLatency && phase === "speaking" && pauseMs > 0 && <button type="button"
          aria-label={t(`响应耗时 ${pauseMs} 毫秒，`, `Answered in ${pauseMs} ms, `) + parts.map(part => part.label + " " + part.percentage + "%").join(", ")}
          aria-expanded={showParts}
          onMouseEnter={() => setShowParts(true)} onMouseLeave={() => setShowParts(false)}
          onClick={() => setShowParts(true)} onBlur={() => setShowParts(false)}
          onKeyDown={event => { if (event.key === "Escape") setShowParts(false); }}
          className="absolute top-8 left-1/2 z-10 h-5 -translate-x-1/2 cursor-pointer rounded px-1 text-xs font-medium tabular-nums hover:bg-foreground/5 focus-visible:outline-2">
          {pauseMs} ms
          <span aria-hidden className={cn("pointer-events-none absolute bottom-full left-1/2 mb-1 grid w-44 -translate-x-1/2 gap-1 rounded-lg bg-background p-2.5 text-left font-normal shadow-lg ring-1 ring-foreground/10 motion-safe:transition-opacity motion-safe:duration-[160ms]",
            !showParts && "opacity-0")}>
            <span className="font-medium">{pauseMs} ms · {t("语音响应延迟", "Voice to voice")}</span>
            {parts.map(part => <span key={part.i} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-xs bg-current", colors[part.i % colors.length])} />
              {part.label}<span className="ml-auto">{part.percentage}%</span>
            </span>)}
          </span>
        </button>}
      </div>
    </div>
    {showLatency && <div className="border-t border-foreground/[.06] px-5 pt-7 pb-[30px] tabular-nums">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-x-1 text-xs leading-[18px] text-foreground/55">
          <strong className="text-xl leading-7 font-medium tracking-[-.01em] text-fg-black">{total}</strong> ms
          <span className="ml-1">{t("语音响应延迟", "Voice to voice")}</span>
        </div>
        <span className={cn(badge, remaining < 0 ? "bg-fg-red/10 text-fg-red" : positive)}>
          {remaining < 0 ? t("超出", "Over") : t("余量", "Under")} {Math.abs(remaining)} ms
        </span>
      </div>
      <div className="relative mt-3.5 flex h-1.5 gap-0.5 rounded-[3px] bg-foreground/[.035]" role="img"
        aria-label={`${total} ms / ${budgetMs} ms · ` + latency.map(part => part.label + " " + part.ms + " ms").join(", ")}>
        {latency.map((part, i) => <span key={i} data-dim={hot != null && hot !== i || undefined}
          className={cn("rounded-sm bg-current first:rounded-l-[3px] last-of-type:rounded-r-[3px] data-[dim]:opacity-30 motion-safe:[transition:width_600ms_ease,opacity_200ms_ease]", colors[i % colors.length])}
          style={{ width: `calc(${part.ms / scale * 100}% - ${2 * (latency.length - 1) / latency.length}px)` }} />)}
        <i className="absolute -top-[3px] h-3 w-px bg-foreground/30 motion-safe:transition-[left] motion-safe:duration-[420ms]" style={{ left: budgetMs / scale * 100 + "%" }} />
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-x-5 gap-y-2.5 text-xs leading-4 @min-[324px]:grid-cols-2 @min-[450px]:grid-cols-3">
        {latency.map((part, i) => <div key={i} tabIndex={0} data-hot={hot === i || undefined} data-dim={hot != null && hot !== i || undefined}
          aria-label={`${part.label} ${part.ms} ms · ${progress(part.ms)}%`}
          onFocus={() => focus(i)} onBlur={() => focus(undefined)}
          onPointerEnter={() => hover(i)} onPointerLeave={() => hover(undefined)}
          className="-mx-1.5 -my-1 flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 focus-visible:outline-2 data-[hot]:bg-foreground/5 data-[dim]:opacity-35 motion-safe:transition-[opacity,background-color] motion-safe:duration-[160ms]">
          <dt dir="auto" className="flex min-w-0 items-center gap-2 text-foreground/65">
            <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center", colors[i % colors.length])}>
              {part.icon ?? <i className="size-2 rounded-sm bg-current" />}
            </span>
            <span className={labelTracking(part.label)}>{part.label}</span>
          </dt>
          <dd className="ml-auto shrink-0 font-medium">{part.ms} ms</dd>
        </div>)}
      </dl>
    </div>}
    {showText && <p className="sr-only" aria-live="polite">{phase === "thinking" || phase === "speaking" ? user.name + " · " + user.transcript : phase === "complete" ? assistant.name + " · " + assistant.transcript : ""}</p>}
    <footer className="flex min-h-16 flex-wrap items-center gap-2 border-t border-foreground/[.06] py-3 pr-3.5 pl-5">
      <div className="flex flex-wrap gap-1.5 tabular-nums">
        {elapsedMs != null && <span className={metric} title={t("通话时间", "Call time")}><ClockCircleLinear size={16} />{clock}</span>}
        <span className={metric}><ChatRoundLineLinear size={16} />{t(`${turn} 轮`, `${turn} turns`)}</span>
        {medianMs != null && <span className={metric} title={t("语音响应延迟中位数", "Median voice to voice")}><Gauge />P50 {medianMs} ms</span>}
      </div>
      {!finished && <div className="ml-auto flex flex-wrap gap-1.5">
        <button type="button" aria-pressed={paused} className={cn(action, "bg-background shadow-xs ring-1 ring-inset ring-foreground/10 hover:bg-foreground/5", locale === "zh" && "tracking-[.04em]")} onClick={() => onPauseChange(!paused)}>
          {paused ? <PlayBoldDuotone size={16} /> : <PauseLinear size={16} />}{paused ? t("继续", "Resume") : t("暂停", "Pause")}
        </button>
        <button type="button" className={cn(action, "bg-foreground text-background hover:bg-foreground/85", locale === "zh" && "tracking-[.04em]")} onClick={onInterrupt}><MicrophoneLinear size={16} />{t("打断", "Barge in")}</button>
      </div>}
    </footer>
  </section>;
}

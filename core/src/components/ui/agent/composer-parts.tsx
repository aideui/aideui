"use client";

import { AnimatePresence, motion as animated } from "motion/react";
import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import {
  AltArrowDownLinear,
  AltArrowUpLinear,
  ArrowUpLinear,
  ChatRoundLineLinear,
  CheckCircleLinear,
  DangerTriangleLinear,
  PauseLinear,
  PenLinear,
  PlayBoldDuotone,
  PlusLinear,
  RefreshLinear,
  TrashBinMinimalisticLinear,
} from "../../../icons";
import { Disclosure, DisclosurePanel, DisclosureTrigger, Spinner, fieldInput, iconAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { FileTypeIcon } from "../forms/file-upload";
import { formatDuration, labelTracking, pick, useElapsed, type AgentLocale } from "./agent-utils";

/* ───────────────────────── PromptQueue ───────────────────────── */

export type QueuedPrompt = { id: string; text: string; attachments?: number };

export type PromptQueueProps = {
  items: QueuedPrompt[];
  onRemove?: (id: string) => void;
  onEdit?: (id: string, text: string) => void;
  /** Sends this one next, ahead of the rest. */
  onSendNow?: (id: string) => void;
  onMove?: (id: string, direction: -1 | 1) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

/** Messages written while the agent is still answering, waiting their turn above the composer. */
export function PromptQueue({ items, onRemove, onEdit, onSendNow, onMove, locale = "zh", motion = "auto", className }: PromptQueueProps) {
  const reduced = useReducedMotion(motion);
  const [editing, setEditing] = useState<string>();
  const [draft, setDraft] = useState("");
  if (!items.length) return null;
  return (
    <section aria-label={pick(locale, "排队中的消息", "Queued messages")} className={cn("flex flex-col gap-1 rounded-2xl bg-fg-grey-50 p-2 tracking-fg outline outline-1 outline-offset-[-1px] outline-fg-grey-200", className)}>
      <p className="px-2 pt-0.5 text-[13px] font-medium text-fg-grey-700">{pick(locale, `排队中 ${items.length} 条 · 当前回答结束后依次发送`, `${items.length} queued · sent after the current reply`)}</p>
      <ol className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {items.map((item, index) => (
            <animated.li
              key={item.id}
              layout={!reduced}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.2, 0.8, 0.2, 1] }}
              className="group flex min-w-0 items-center gap-2 rounded-xl bg-background py-1 pl-3 pr-1 text-sm text-fg-black outline outline-1 outline-offset-[-1px] outline-fg-grey-200"
            >
              <span className="w-4 shrink-0 text-center text-xs tabular-nums text-fg-grey-500">{index + 1}</span>
              {editing === item.id ? (
                <form className="flex min-w-0 flex-1 items-center gap-1 py-0.5" onSubmit={event => { event.preventDefault(); if (draft.trim()) onEdit?.(item.id, draft.trim()); setEditing(undefined); }}>
                  <input autoFocus value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === "Escape") setEditing(undefined); }} aria-label={pick(locale, "编辑消息", "Edit message")} className={cn(fieldInput, "py-1.5")} />
                  <button type="submit" aria-label={pick(locale, "保存", "Save")} className={iconAction}><CheckCircleLinear size={16} color="var(--fg-green-500)" /></button>
                </form>
              ) : (
                <span className="min-w-0 flex-1 truncate py-1" title={item.text}>{item.text}{item.attachments ? <span className="ml-1.5 rounded-md bg-fg-grey-100 px-1.5 py-0.5 text-xs text-fg-grey-700">+{item.attachments}</span> : null}</span>
              )}
              {editing !== item.id && (
                <span className="flex shrink-0 items-center opacity-70 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                  {onMove && <button type="button" aria-label={pick(locale, "上移", "Move up")} disabled={index === 0} onClick={() => onMove(item.id, -1)} className={iconAction}><AltArrowUpLinear size={14} /></button>}
                  {onMove && <button type="button" aria-label={pick(locale, "下移", "Move down")} disabled={index === items.length - 1} onClick={() => onMove(item.id, 1)} className={iconAction}><AltArrowDownLinear size={14} /></button>}
                  {onEdit && <button type="button" aria-label={pick(locale, "编辑", "Edit")} onClick={() => { setEditing(item.id); setDraft(item.text); }} className={iconAction}><PenLinear size={14} /></button>}
                  {onSendNow && <button type="button" aria-label={pick(locale, "下一条就发", "Send next")} title={pick(locale, "下一条就发", "Send next")} onClick={() => onSendNow(item.id)} className={iconAction}><ArrowUpLinear size={14} /></button>}
                  {onRemove && <button type="button" aria-label={pick(locale, "移除", "Remove")} onClick={() => onRemove(item.id)} className={cn(iconAction, "hover:text-fg-red")}><TrashBinMinimalisticLinear size={14} /></button>}
                </span>
              )}
            </animated.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}

/* ───────────────────────── RunControls ───────────────────────── */

export type RunStatus = "running" | "stopping" | "stopped" | "failed" | "done";

export type RunControlsProps = {
  status: RunStatus;
  /** What the agent is doing now, e.g. "正在核对 3 张发票". */
  activity?: string;
  startedAt?: number | Date;
  duration?: number;
  /** Shown when failed. */
  error?: string;
  onStop?: () => void;
  /** Continue a stopped run from where it stopped. */
  onResume?: () => void;
  onRetry?: () => void;
  onDismiss?: () => void;
  /** Enable the integrated composer. Alt/Option + Enter queues a later turn. */
  onQueue?: (note: string) => void;
  /** Use a two-line composer with Shift + Enter for newlines in standalone controls. */
  multiline?: boolean;
  /** Host-controlled run mode. Changing the UI alone never grants write permission. */
  mode?: "chat" | "act";
  onModeChange?: (mode: "chat" | "act") => void;
  /** Host-owned permission selector or other controls beside the run mode. */
  modeExtra?: ReactNode;
  /** Completion percentage reported by the host (0–100). */
  progress?: number;
  /** Provide additional instructions to the current run. */
  onSteer?: (note: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const controlButton = "inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] font-medium tracking-fg text-fg-black outline outline-1 outline-offset-[-1px] outline-fg-grey-200 transition-colors hover:bg-fg-grey-100 disabled:opacity-50";

/** Everything a running agent needs in one bar: stop, resume, retry, dismiss, and a note to steer it. */
export function RunControls(props: RunControlsProps) {
  return <RunControlBody {...props} />;
}

export function RunControlBody({ inline = false, status, activity, startedAt, duration, error, onStop, onResume, onRetry, onDismiss, onSteer, onQueue, multiline = false, mode = "chat", onModeChange, modeExtra, progress, locale = "zh", motion = "auto", className }: RunControlsProps & { inline?: boolean }) {
  const running = status === "running" || status === "stopping";
  const integrated = !inline && running && Boolean(onQueue);
  const percent = progress != null && Number.isFinite(progress) ? Math.round(Math.min(100, Math.max(0, progress))) : undefined;
  const elapsed = useElapsed(startedAt, running);
  const time = duration ?? elapsed;
  const [note, setNote] = useState("");
  const [steering, setSteering] = useState(false);
  const submit = (queue: boolean) => {
    const handler = queue ? onQueue : onSteer;
    if (status !== "running" || !note.trim() || !handler) return;
    handler(note.trim());
    setNote("");
    setSteering(false);
  };
  const helpId = useId();
  const field = {
    value: note,
    disabled: status === "stopping",
    "aria-label": pick(locale, "调整回答或排队", "Steer or queue"),
    "aria-describedby": integrated ? helpId : undefined,
    placeholder: pick(locale, "补充要求或排队下一问…", "Steer or queue a follow-up…"),
    onKeyDown(event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) {
      if (event.key !== "Enter" || event.nativeEvent.isComposing || event.keyCode === 229 || event.repeat || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      submit(event.altKey || !onSteer);
    },
  };
  const word = status === "running" ? activity ?? pick(locale, "正在处理", "Working")
    : status === "stopping" ? pick(locale, "正在停止…", "Stopping…")
      : status === "stopped" ? pick(locale, "已停止，可以从这里继续", "Stopped — resume from here")
        : status === "failed" ? error ?? pick(locale, "运行失败", "Run failed")
          : pick(locale, "已完成", "Done");

  return (
    <section data-status={status} onKeyDown={event => {
      if (event.key === "Escape" && event.keyCode !== 229 && status === "running" && onStop && !event.repeat && !event.nativeEvent.isComposing && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        onStop();
      }
    }} className={cn("flex flex-col tracking-fg", integrated && "tracking-normal", !inline && "rounded-[10px] bg-background outline outline-1 outline-offset-[-1px]", status === "failed" ? "outline-fg-red-200" : "outline-fg-grey-200", className)}>
      <Disclosure open={running && steering && Boolean(onSteer)} onOpenChange={setSteering} className="contents">
      <div data-slot="run-status" className={cn("flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5", integrated ? "px-3 py-2" : !inline && "py-2 pl-4 pr-2")}>
        {!inline && !integrated && (running ? <Spinner size={14} />
          : status === "failed" ? <DangerTriangleLinear size={16} color="var(--fg-red)" className="shrink-0" />
            : status === "done" ? <CheckCircleLinear size={16} color="var(--fg-green-500)" className="shrink-0" />
              : <PauseLinear size={16} color="var(--fg-grey-700)" className="shrink-0" />)}
        <span role="status" key={word} className={cn(inline ? running ? "sr-only" : "flex w-full items-center gap-2 text-[13px] text-fg-grey-700 after:flex-1 after:border-t after:border-fg-grey-200" : integrated ? "min-w-0 flex-1 text-[13px] text-fg-grey-700 [overflow-wrap:anywhere]" : "forge-fade-up min-w-[8rem] flex-1 truncate text-sm font-medium text-fg-black", status === "failed" && "text-fg-red", !inline && !integrated && status === "running" && "forge-text-shimmer")}>{word}</span>
        {time !== undefined && <span className="shrink-0 tabular-nums text-xs text-fg-grey-500">{formatDuration(time, locale)}</span>}
        <span className={cn("flex flex-wrap items-center gap-1.5", inline ? "[&_button]:h-7 [&_button]:cursor-pointer [&_button]:px-2" : "ml-auto shrink-0")}>
          {running && !onQueue && onSteer && <DisclosureTrigger className={cn(controlButton, steering && "bg-fg-grey-100")}><ChatRoundLineLinear size={14} />{pick(locale, "插一句", "Steer")}</DisclosureTrigger>}
          {integrated && onStop && <span className="text-[13px] text-fg-grey-700"><kbd className="rounded border border-fg-grey-200 px-1 font-sans">Esc</kbd> {pick(locale, "停止", "to stop")}</span>}
          {!integrated && running && onStop && <button type="button" disabled={status === "stopping"} onClick={onStop} className={controlButton}><span className={cn("size-2.5 rounded-[3px]", inline ? "border border-current" : "bg-fg-black")} />{pick(locale, "停止", "Stop")}{inline && <kbd aria-hidden className="rounded bg-fg-grey-100 px-1 font-sans font-normal text-fg-grey-700">Esc</kbd>}</button>}
          {status === "stopped" && onResume && <button type="button" onClick={onResume} className="inline-flex h-8 items-center gap-1.5 rounded-md bg-foreground px-3 text-[13px] font-medium text-background hover:opacity-90"><PlayBoldDuotone size={14} />{pick(locale, "继续", "Resume")}</button>}
          {(status === "failed" || status === "stopped") && onRetry && <button type="button" onClick={onRetry} className={controlButton}><RefreshLinear size={14} />{pick(locale, "重试", "Retry")}</button>}
          {!running && onDismiss && <button type="button" aria-label={pick(locale, "关闭", "Dismiss")} onClick={onDismiss} className={iconAction}><PlusLinear size={16} className="rotate-45" /></button>}
        </span>
      </div>
      <DisclosurePanel motion={motion}>
        <form className="flex items-center gap-2 border-t border-fg-grey-200 px-3 py-2.5" onSubmit={event => { event.preventDefault(); submit(false); }}>
          <input autoFocus value={note} onChange={event => setNote(event.target.value)} placeholder={pick(locale, "补充一句，它下一步会看到", "Add a note for its next step")} aria-label={pick(locale, "补充说明", "Steering note")} className={cn(fieldInput, "py-2")} />
          <button type="submit" disabled={!note.trim()} className="inline-flex h-9 shrink-0 items-center rounded-md bg-foreground px-3.5 text-[13px] font-medium text-background disabled:opacity-50">{pick(locale, "发送", "Send")}</button>
        </form>
      </DisclosurePanel>
      </Disclosure>
      {onQueue && running && <div className={cn("flex flex-col gap-2", inline ? "mt-2" : "m-1 rounded-lg bg-background px-2 pt-2.5 pb-2 ring-1 ring-inset ring-fg-grey-200 focus-within:ring-foreground motion-safe:transition-shadow motion-safe:duration-[160ms]")}>
        {integrated && multiline
          ? <textarea {...field} rows={2} onChange={event => setNote(event.target.value)}
              className="h-10 min-w-0 resize-none bg-transparent px-1 text-[13px] leading-5 outline-none placeholder:text-fg-grey-600 disabled:opacity-50" />
          : <input {...field} onChange={event => setNote(event.target.value)}
              className={cn(fieldInput, !inline && "rounded-md px-1 text-[13px] outline-none focus:outline-none")} />}
        <div className={cn("flex flex-wrap items-center gap-2", integrated && "gap-x-1.5")}>
          {onModeChange && <div role="group" aria-label={pick(locale, "运行模式", "Run mode")} className={cn("flex", inline ? "gap-1" : "rounded-[7px] bg-fg-grey-100 p-0.5")}>
            {(["chat", "act"] as const).map(option => {
              const label = option === "chat" ? pick(locale, "对话", "Chat") : pick(locale, "执行", "Act");
              return <button key={option} type="button" disabled={status !== "running"} aria-pressed={mode === option}
                onClick={() => onModeChange(option)}
                onKeyDown={integrated ? event => {
                  if (event.nativeEvent.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
                  const target = event.key === "Home" ? "chat" : event.key === "End" ? "act"
                    : ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) ? (option === "chat" ? "act" : "chat") : undefined;
                  if (!target) return;
                  event.preventDefault();
                  event.currentTarget.parentElement?.querySelectorAll("button")[target === "chat" ? 0 : 1]?.focus();
                  if (mode !== target) onModeChange(target);
                } : undefined}
                className={cn(inline ? controlButton : "inline-flex items-center font-medium transition-colors disabled:opacity-50", inline ? "aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:outline-fg-black" : "h-6 cursor-pointer rounded-[5px] px-2.5 text-[13px] tracking-normal text-fg-grey-700 outline-none hover:text-fg-black aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:shadow-sm focus-visible:ring-1 focus-visible:ring-foreground", integrated && labelTracking(label))}>
                {label}
              </button>;
            })}
          </div>}
          {modeExtra}
          <div className="ml-auto flex flex-wrap items-center gap-1">
            {percent !== undefined && <span role="progressbar" aria-label={pick(locale, "运行进度", "Run progress")} aria-valuenow={percent} className={cn("mr-2 inline-flex items-center gap-1.5 text-[13px] tabular-nums text-fg-grey-700", integrated && "mr-0.5 h-7 gap-[5px] px-1.5 text-xs leading-[18px]")}>
              <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="8" cy="8" r="6" opacity="0.2" />
                <circle className={integrated && motion !== "none" ? "motion-safe:transition-[stroke-dasharray] motion-safe:duration-[400ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]" : undefined} cx="8" cy="8" r="6" pathLength="100" strokeDasharray={`${percent} 100`} transform="rotate(-90 8 8)" />
              </svg>{percent}%
            </span>}
            {(inline || note.trim()) && <>
              <button type="button" className={controlButton} disabled={!note.trim() || status !== "running"} onClick={() => submit(true)}>{pick(locale, "排队", "Queue")}</button>
              {onSteer && <button type="button" className={controlButton} disabled={!note.trim() || status !== "running"} onClick={() => submit(false)}>{pick(locale, "立即调整", "Steer")}</button>}
            </>}
            {integrated && onStop && <button type="button" aria-label={pick(locale, "停止运行", "Stop the run")} aria-keyshortcuts="Escape" disabled={status === "stopping"} onClick={onStop} className={cn("grid size-7 cursor-pointer place-items-center rounded-full bg-foreground text-background hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50", motion !== "none" && "motion-safe:animate-[forge-surface-in_260ms_cubic-bezier(.22,1,.36,1)] motion-safe:transition-opacity motion-safe:duration-[160ms]")}><span className="size-2 rounded-[2px] bg-current" /></button>}
          </div>
        </div>
        <p id={integrated ? helpId : undefined} className={cn("leading-5 text-fg-grey-700", inline || !note.trim() ? "sr-only" : "text-xs leading-[18px]")}>
          {onSteer ? pick(locale, "Enter 发送 · Alt / ⌥ + Enter 排队", "Enter send · Alt + Enter queue") : pick(locale, "Enter 排队", "Enter queue")}
          {onStop && pick(locale, " · Esc 停止", " · Esc stop")}
        </p>
      </div>}
    </section>
  );
}

/* ───────────────────────── AttachmentList ───────────────────────── */

export type AttachmentKind = "image" | "document" | "sheet" | "file";

export type AttachmentItem = {
  id: string;
  /** File name; its extension picks the file-type icon. */
  name: string;
  /** Bytes. */
  size?: number;
  kind?: AttachmentKind;
  /** Thumbnail for images. */
  previewUrl?: string;
  /** Upload progress from 0 to 100; omit when done. */
  progress?: number;
  error?: string;
};

export type AttachmentListProps = {
  items: AttachmentItem[];
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
  onOpen?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

const formatSize = (bytes: number) => bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : bytes >= 1024 ? `${Math.round(bytes / 1024)} KB` : `${bytes} B`;

/** Files attached to a message: file-type icons or thumbnails, upload progress, errors with retry. */
export function AttachmentList({ items, onRemove, onRetry, onOpen, locale = "zh", className }: AttachmentListProps) {
  if (!items.length) return null;
  return (
    <ul aria-label={pick(locale, "附件", "Attachments")} className={cn("flex flex-wrap gap-2 tracking-fg", className)}>
      {items.map(item => {
        const uploading = item.progress !== undefined && item.progress < 100 && !item.error;
        return (
          <li key={item.id} className={cn("forge-fade-up group relative flex w-60 max-w-full items-center gap-2.5 overflow-hidden rounded-xl bg-background py-2 pl-2 pr-1.5 outline outline-1 outline-offset-[-1px]", item.error ? "bg-fg-red-50 outline-fg-red-200" : "outline-fg-grey-200")}>
            <button type="button" disabled={!onOpen} onClick={() => onOpen?.(item.id)} aria-label={pick(locale, `打开 ${item.name}`, `Open ${item.name}`)} className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg enabled:hover:opacity-80">
              {/* eslint-disable-next-line @next/next/no-img-element -- core does not depend on Next.js images */}
              {item.previewUrl ? <img src={item.previewUrl} alt="" className="size-full object-cover" /> : <FileTypeIcon fileName={item.name} dim={uploading} className="size-9" />}
            </button>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm font-medium text-fg-black" title={item.name}>{item.name}</span>
              <span className={cn("truncate text-xs", item.error ? "text-fg-red" : "text-fg-grey-500")}>
                {item.error ?? (uploading ? pick(locale, `上传中 ${Math.round(item.progress ?? 0)}%`, `Uploading ${Math.round(item.progress ?? 0)}%`) : item.size !== undefined ? formatSize(item.size) : "")}
              </span>
            </span>
            {item.error && onRetry && <button type="button" aria-label={pick(locale, `重试上传 ${item.name}`, `Retry ${item.name}`)} onClick={() => onRetry(item.id)} className={iconAction}><RefreshLinear size={14} /></button>}
            {onRemove && <button type="button" aria-label={pick(locale, `移除 ${item.name}`, `Remove ${item.name}`)} onClick={() => onRemove(item.id)} className={iconAction}><PlusLinear size={16} className="rotate-45" /></button>}
            {uploading && <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-fg-grey-100"><span className="block h-full bg-accent transition-[width] duration-300" style={{ width: `${item.progress}%` }} /></span>}
          </li>
        );
      })}
    </ul>
  );
}

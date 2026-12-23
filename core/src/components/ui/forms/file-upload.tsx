"use client";

import { useInheritedDisabled } from "../../../internal/disabled-scope";

import { useId, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import {
  CloseCircleLinear,
  RefreshLinear,
  CheckCircleLinear,
} from "../../../icons";

// ============================================================
// FileUpload — Figma "File Upload" component
// 1. FileCard — individual file row with icon + name + size + status + actions
// 2. FileUpload — list of files + "Add File" button
// Supports 3 colors: purple / blue / black
// Supports 3 states: uploaded / success / uploading
// ============================================================

import { accentColors, type AccentColor } from "../accent-utils";

export type FileUploadColor = AccentColor;
export type FileState = "uploaded" | "success" | "uploading" | "error";

export interface FileItem {
  id: string;
  name: string;
  size: string;
  state?: FileState;
  /** Upload progress supplied by the caller, from 0 to 100. */
  progress?: number;
  uploadedBytes?: number;
  totalBytes?: number;
  /** Estimated seconds remaining, supplied by the transfer service. */
  remainingSeconds?: number;
  errorMessage?: string;
  /** Hide Retry for permanent failures in the dropzone, such as rejected files. */
  retryable?: boolean;
}

// ── FileTypeIcon — inline SVG assets bundled into the package ──
// Icons are data URLs generated from src/assets/file-icons/*.svg by
// scripts/gen-assets.mjs. Zero dependency on consumer public/ folder.

import { fileIconDataUrls } from "../../../assets/_inlined";

const extToIcon: Record<string, string> = {
  pdf: "pdf",
  doc: "doc", docx: "doc",
  txt: "txt", rtf: "txt",
  xls: "xls", xlsx: "xls", csv: "xls",
  ppt: "ppt", pptx: "ppt",
  png: "png", webp: "png",
  jpg: "jpg", jpeg: "jpg",
  gif: "gif", svg: "svg",
  eps: "eps",
  mp4: "mp4", mov: "mov", avi: "avi", mkv: "mkv",
  mp3: "mp3", wav: "wav", flac: "mp3",
  zip: "zip", tar: "zip", gz: "zip",
  rar: "rar",
  fig: "fig", psd: "psd", ai: "ai",
  folder: "folder",
};

function getFileExt(name: string): string {
  const parts = name.toLowerCase().split(".");
  // Fallback to full name so callers can pass bare keywords like "folder".
  return parts.length > 1 ? parts[parts.length - 1] : parts[0];
}

export function FileTypeIcon({ fileName, dim = false, className }: {
  fileName: string;
  dim?: boolean;
  className?: string;
}) {
  const ext = getFileExt(fileName);
  const iconName = extToIcon[ext] ?? "txt";
  const src = fileIconDataUrls[iconName] ?? fileIconDataUrls.txt;

  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src={src}
      alt={ext}
      className={cn("w-12 h-12 shrink-0 object-contain", dim && "opacity-50", className)}
    />
  );
}

// ── FileCard ─────────────────────────────────────────────

export function FileCard({
  file,
  onRemove,
  onRetry,
  locale = "zh",
  color = "blue",
  className,
}: {
  file: FileItem;
  locale?: "zh" | "en";
  color?: FileUploadColor;
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
  className?: string;
}) {
  const disabled = useInheritedDisabled();
  const state = file.state ?? "uploaded";
  const isUploading = state === "uploading";
  const isSuccess = state === "success";
  const isError = state === "error";
  const progress = typeof file.progress === "number" && Number.isFinite(file.progress) ? Math.max(0, Math.min(100, file.progress)) : undefined;
  const en = locale === "en";

  return (
    <div
      className={cn(
        "self-stretch p-4 bg-background rounded-xl outline outline-1 outline-offset-[-1px] outline-fg-grey-200 inline-flex items-center gap-3 overflow-hidden",
        className,
      )}
    >
      <FileTypeIcon fileName={file.name} dim={isUploading} />

      <div className="flex-1 inline-flex flex-col justify-center items-start gap-1 min-w-0">
        <span className="self-stretch text-fg-black text-sm font-medium leading-5 tracking-fg truncate">
          {file.name}
        </span>
        <div className="self-stretch inline-flex flex-wrap items-center gap-1">
          <span className="text-fg-grey-700 text-xs font-medium leading-4 tracking-fg">
            {file.size}
          </span>
          {(isSuccess || isUploading || isError) && (
            <>
              <span className="text-fg-grey-700 text-xs font-medium leading-4 tracking-fg">-</span>
              <div className="flex items-center gap-1">
                {isSuccess && (
                  <>
                    <div className="p-1 bg-fg-green-500 rounded-full flex items-center justify-center">
                      <CheckCircleLinear size={12} color="currentColor" />
                    </div>
                    <span className="text-fg-green-500 text-xs font-medium leading-4 tracking-fg">
                      {en ? "Uploaded" : "已上传"}
                    </span>
                  </>
                )}
                {isUploading && (
                  <>
                    <div className="p-1 bg-fg-yellow rounded-full flex items-center justify-center text-white">
                      <RefreshLinear size={10} />
                    </div>
                    <span className="text-fg-yellow text-xs font-medium leading-4 tracking-fg">
                      {en ? "Uploading" : "上传中"}
                    </span>
                  </>
                )}
                {isError && (
                  <>
                    <div className="p-1 bg-fg-red rounded-full flex items-center justify-center text-white">
                      <CloseCircleLinear size={10} />
                    </div>
                    <span className="text-fg-red text-xs font-medium leading-4 tracking-fg">
                      {file.errorMessage || (en ? "Upload failed" : "上传失败")}
                    </span>
                  </>
                )}
              </div>
            </>
          )}
        </div>
        {isUploading && file.remainingSeconds != null && Number.isFinite(file.remainingSeconds) && file.remainingSeconds >= 0 &&
          <span className="text-xs text-fg-grey-700">{en ? `${Math.ceil(file.remainingSeconds)}s left` : `剩余 ${Math.ceil(file.remainingSeconds)} 秒`}</span>}
        {progress !== undefined && <div className="w-full mt-1" data-file-progress={progress}>
          <div className="mb-1 flex justify-between text-xs text-fg-grey-700"><span>{file.uploadedBytes !== undefined && file.totalBytes !== undefined ? `${new Intl.NumberFormat(locale).format(file.uploadedBytes)} / ${new Intl.NumberFormat(locale).format(file.totalBytes)} B` : en ? "Upload progress" : "上传进度"}</span><span>{Math.round(progress)}%</span></div>
          <div role="progressbar" aria-label={`${file.name} ${en ? "upload progress" : "上传进度"}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} className="h-1 w-full overflow-hidden rounded-full bg-fg-grey-200"><div className={cn("h-full rounded-full transition-[width] motion-reduce:transition-none", accentColors[color].bg)} style={{ width: `${progress}%` }} /></div>
        </div>}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {isError && onRetry && (
          <button
            type="button"
            disabled={disabled}
            aria-label={`${en ? "Retry upload" : "重试上传"} ${file.name}`}
            title={en ? "Retry upload" : "重试上传"}
            onClick={() => onRetry(file.id)}
            className="w-5 h-5 flex items-center justify-center text-fg-grey-700 cursor-pointer hover:text-fg-black"
          >
            <RefreshLinear size={16} />
          </button>
        )}
        {onRemove && (
          <button
            type="button"
            disabled={disabled}
            aria-label={`${en ? "Remove attachment" : "移除附件"} ${file.name}`}
            title={en ? "Remove attachment" : "移除附件"}
            onClick={() => onRemove(file.id)}
            className="w-5 h-5 flex items-center justify-center text-fg-grey-700 cursor-pointer hover:text-fg-black"
          >
            <CloseCircleLinear size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

// ── FileUpload ───────────────────────────────────────────

function removeDropzoneRow(button: HTMLButtonElement, remove: () => void) {
  const row = button.closest<HTMLElement>("[data-dropzone-row]");
  if (row?.inert) return;
  if (row && row.contains(document.activeElement)) {
    const host = row.closest("[data-dropzone]");
    const targets = Array.from(host?.querySelectorAll<HTMLButtonElement>("[data-remove]:not([inert] *)") ?? []);
    const index = targets.indexOf(button);
    (targets[index + 1] ?? targets[index - 1] ?? host?.querySelector<HTMLButtonElement>("button:not(:disabled)"))?.focus({ preventScroll: true });
  }
  if (!row?.animate || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return remove();
  row.inert = true;
  const fold = row.animate([
    { height: row.offsetHeight + "px", opacity: 1 },
    { height: "0px", opacity: 0 },
  ], { duration: 260, easing: "cubic-bezier(.22,1,.36,1)" });
  // A background tab can defer animation events indefinitely.
  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    window.clearTimeout(fallback);
    row.inert = false;
    if (row.isConnected) remove();
  };
  const fallback = window.setTimeout(finish, 320);
  fold.finished.then(finish, finish);
}

function DropzoneSheet({ extension, compact, className }: { extension: string; compact?: boolean; className?: string }) {
  const tone = extension === "pdf" ? "text-fg-red-700"
    : ["jpg", "jpeg", "png", "webp"].includes(extension) ? "text-fg-violet-700"
    : ["xls", "xlsx", "csv"].includes(extension) ? "text-fg-green-700"
    : extension === "mp4" ? "text-fg-yellow" : "text-fg-grey-700";
  if (compact) return <svg aria-hidden="true" className="mt-0.5 size-4 shrink-0 self-start" viewBox="0 0 16 16">
    <path d="M4 1.75h5l3.25 3.25v8A1.25 1.25 0 0 1 11 14.25H4A1.25 1.25 0 0 1 2.75 13V3A1.25 1.25 0 0 1 4 1.75ZM9 1.75V4a1 1 0 0 0 1 1h2.25" stroke="currentColor" fill="none" strokeLinejoin="round" />
    <rect x="1" y="8.5" width="9" height="4.5" rx="1.25" className={tone} fill="currentColor" />
  </svg>;
  return <svg aria-hidden="true" viewBox="0 0 30 36" width="30" height="36" className={cn("shrink-0 text-fg-grey-300", className)}>
    <path d="M5 1h14l10 10v20a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4V5a4 4 0 0 1 4-4Z" stroke="currentColor" className="fill-background" />
    <path d="M19 1v6a4 4 0 0 0 4 4h6" stroke="currentColor" fill="none" />
    <g className={tone} fill="currentColor">
      <rect x={extension === "png" ? 6.4 : 0} y="19" width="23.6" height="11" rx="3" opacity=".12" />
      <text x={extension === "png" ? 10.4 : 4} y="27.2" fontSize="6.5" fontWeight="600">{extension.slice(0, 4).toUpperCase()}</text>
    </g>
  </svg>;
}

export function FileUpload({
  files = [],
  dropzone = false,
  previewCount = 0,
  accept,
  maxSize,
  hint,
  emptyAction,
  onClear,
  label,
  buttonLabel,
  locale = "zh",
  color = "blue",
  onUpload,
  onRemove,
  onRetry,
  className,
}: {
  files?: FileItem[];
  /** Show a full-width drag target with a fan of file icons. */
  dropzone?: boolean;
  /** Preview a drag without sending any files. Actual drag events take precedence. */
  previewCount?: number;
  /** Allowed extensions in dropzone mode, for example [".pdf", ".png"]. */
  accept?: string[];
  /** Per-file byte limit for the dropzone. */
  maxSize?: number;
  hint?: string;
  emptyAction?: ReactNode;
  onClear?: () => void;
  label?: string;
  buttonLabel?: string;
  locale?: "zh" | "en";
  color?: FileUploadColor;
  onUpload?: (files: FileList) => void;
  onRemove?: (id: string) => void;
  onRetry?: (id: string) => void;
  className?: string;
}) {
  const disabled = useInheritedDisabled();
  const inputRef = useRef<HTMLInputElement>(null);
  const accent = accentColors[color];
  const [dragOver, setDragOver] = useState(false);

  const hintId = useId();
  const serial = useRef(0);
  const [dragCount, count] = useState(0);
  const [rejected, reject] = useState<FileItem[]>([]);
  const en = locale === "en";
  const types = accept?.map(ext => ext.trim().replace(/^\./,"").toLowerCase()).filter(Boolean) ?? [];
  const limit = maxSize ?? 25 * 1024 * 1024;
  const receive = (list: FileList) => {
    if (disabled || !onUpload || !list.length) return;
    if (!dropzone) return onUpload(list);
    const errors: FileItem[] = [];
    const valid = Array.from(list).filter(file => {
      const error = file.size > limit ? (en ? "Too large" : "文件过大")
        : types.length && !types.some(type => file.name.toLowerCase().endsWith("." + type)) ? (en ? "Unsupported type" : "不支持此格式") : undefined;
      if (!error) return true;
      errors.push({ id: "rejected-" + ++serial.current, name: file.name, size: Math.ceil(file.size / 1024) + " KB", state: "error", errorMessage: error });
      return false;
    });
    if (!errors.length) return onUpload(list);
    reject(previous => [...previous,...errors]);
    if (valid.length) {
      const accepted = new DataTransfer();
      valid.forEach(file => accepted.items.add(file));
      onUpload(accepted.files);
    }
  };
  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    receive(e.dataTransfer.files);
  }
  if (dropzone) {
    const done = files.filter(f => !f.state || f.state === "success" || f.state === "uploaded").length;
    const failed = files.filter(f => f.state === "error").length + rejected.length;
    const total = files.length + rejected.length;
    const pending = dragOver ? dragCount : Math.max(0, Math.floor(previewCount) || 0);
    const tracking = en ? undefined : "tracking-[0.04em]";
    const titleId = hintId + "-title";
    const browse = <span className="underline decoration-fg-grey-400 underline-offset-2 group-hover:decoration-current">{buttonLabel ?? (en ? "browse" : "浏览文件")}</span>;
    const dragging = !!onUpload && !disabled && (dragOver || pending > 0);
    const title = dragging ? !pending ? (en ? "Release to upload" : "松开以上传文件") : (en ? "Release to upload " + pending + (pending === 1 ? " file" : " files") : "松开以上传 " + pending + " 个文件")
      : (en ? "Drop files here or " : "拖入文件或") + (buttonLabel ?? (en ? "browse" : "浏览文件"));
    const description = hint ?? [(types.length ? types.join(", ").toUpperCase() : (en ? "All files" : "全部格式")),
      (en ? "Up to " : "每个文件不超过 ") + (limit >= 1048576 ? limit / 1048576 + " MB" : limit + " B")].join(" · ");
    return <div data-dropzone="" className={cn("w-full max-w-[520px] rounded-[10px] bg-background text-xs leading-4 text-fg-grey-700 shadow-sm ring-1 ring-fg-grey-200", className)}>
      {label && <p className="px-4 pt-3 font-medium text-fg-black">{label}</p>}
      <div className={total ? "px-2 pt-2 pb-1" : "p-2"}>
        <input type="file" multiple hidden ref={inputRef} disabled={disabled || !onUpload} accept={types.length ? types.map(type => "."+type).join(",") : undefined}
          onChange={e => { if (e.target.files) receive(e.target.files); e.target.value = ""; }}/>
        <button type="button" disabled={disabled || !onUpload} aria-label={title} aria-labelledby={titleId} aria-describedby={hintId}
          onClick={() => inputRef.current?.click()} onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); if (!disabled && onUpload) {
            const items = Array.from(e.dataTransfer.items ?? []);
            const fileCount = items.filter(item => item.kind === "file").length || e.dataTransfer.files.length;
            if (items.length && !fileCount) { setDragOver(false); return; }
            setDragOver(true);
            count(fileCount);
          } }}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false); }}
          className={cn("group flex min-h-[138px] w-full cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed px-4 pt-6 pb-5 focus-visible:outline-accent disabled:cursor-default disabled:opacity-50 motion-safe:transition-colors duration-[160ms]",
            dragging ? "border-fg-black bg-fg-grey-50" : "border-fg-grey-300 enabled:hover:bg-fg-grey-50")}>
          <span aria-hidden="true" className="relative mb-2 flex h-11 w-16 items-center justify-center">
            <DropzoneSheet extension="pdf" className={cn("absolute left-[5px] top-[10px] motion-safe:transition-transform duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]", dragging ? "-translate-x-3 -rotate-[14deg]" : "-rotate-[10deg] group-enabled:group-hover:-translate-x-1")} />
            <DropzoneSheet extension="png" className={cn("absolute right-[5px] top-[10px] motion-safe:transition-transform duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]", dragging ? "translate-x-3 rotate-[14deg]" : "rotate-[10deg] group-enabled:group-hover:translate-x-1")} />
            <span className={cn("z-10 grid h-9 w-[30px] place-items-center rounded-md bg-background shadow-sm ring-1 ring-fg-grey-200 motion-safe:transition-transform duration-[420ms]",dragging ? "-translate-y-1 text-fg-black" : "translate-y-0.5 group-enabled:group-hover:-translate-y-0.5")}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round"><path d="M8 10V2.5m-3 3 3-3 3 3M3 10v2q0 1.5 1.5 1.5h7Q13 13.5 13 12v-2"/></svg>
            </span>
          </span>
          <span id={titleId} key={dragging ? "drag" : "idle"} className={cn("text-[13px] font-medium leading-5 text-fg-black motion-safe:animate-[forge-delegate-in_260ms_cubic-bezier(.22,1,.36,1)]", !dragging && tracking)}>
            {dragging ? title : <>
              <span className="[@media(pointer:coarse)]:hidden">{en ? "Drop files here or " : "拖入文件或"}{browse}</span>
              <span className="hidden [@media(pointer:coarse)]:inline">{en ? "Tap to " : "点按"}{browse}</span>
            </>}
          </span>
          <span id={hintId} className="mt-0.5 leading-[18px] wrap-anywhere">{description}</span>
        </button>
        {!!total && <ul aria-label={en ? "Uploads" : "上传列表"} className="pt-1">
          {[...files,...rejected].map((file,i) => {
            const invalid = i >= files.length;
            const error = file.state === "error";
            const uploading = file.state === "uploading";
            const progress = uploading || error ? Number.isFinite(file.progress) ? Math.max(0,Math.min(100,file.progress!)) : 0 : 100;
            const seconds = Math.ceil(file.remainingSeconds ?? 0);
            const retryable = !invalid && file.retryable !== false;
            const retry = error && retryable && onRetry;
            return <li key={(invalid ? "invalid-" : "file-") + file.id} data-dropzone-row=""
              className="grid grid-rows-[1fr] overflow-hidden motion-safe:starting:grid-rows-[0fr] motion-safe:starting:opacity-0 motion-safe:transition-[grid-template-rows,opacity] duration-[420ms] ease-[cubic-bezier(.22,1,.36,1)]">
              <div className="min-h-0">
                <div className={cn("flex items-center gap-2.5 py-2 pl-2", i > 0 && "border-t-[0.5px] border-fg-grey-100", error && "motion-safe:animate-[forge-hold-shake_126.67ms_linear_3]")}>
                  <DropzoneSheet extension={getFileExt(file.name)} compact />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span dir="auto" className="truncate text-[13px] font-medium leading-4 text-fg-black" title={file.name}>{file.name}</span>
                      {!error && !uploading && <svg viewBox="0 0 16 16" role="img" aria-label={en ? "Uploaded" : "已上传"} className="size-3.5 shrink-0 text-fg-green-700 motion-safe:animate-[forge-rule-result_420ms_cubic-bezier(.34,1.56,.64,1)]">
                        <circle cx="8" cy="8" r="7" fill="currentColor" /><path d="m5 8 2 2 4-4" fill="none" stroke="var(--background)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>}
                    </div>
                    <div key={file.state} className="mt-0.5 flex flex-wrap gap-x-1.5 leading-[18px] tabular-nums motion-safe:animate-[forge-delegate-in_240ms_cubic-bezier(.22,1,.36,1)]">
                      {error ? <span className="text-fg-red-700 wrap-anywhere">{file.errorMessage ?? (en ? "Upload failed" : "上传失败")}</span>
                        : <>{file.size}{uploading && <span>· {Math.round(progress)}% {seconds>0 && (en ? seconds+"s left" : "剩余 "+seconds+" 秒")}</span>}</>}
                    </div>
                    <div role="progressbar" aria-label={file.name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}
                      aria-valuetext={error ? file.errorMessage ?? (en ? "Upload failed" : "上传失败") : undefined}
                      className={retryable ? cn("overflow-hidden rounded bg-fg-grey-100 motion-safe:transition-[height,margin-top,margin-bottom,opacity] motion-safe:duration-[320ms,320ms,320ms,200ms] ease-[cubic-bezier(.22,1,.36,1),cubic-bezier(.22,1,.36,1),cubic-bezier(.22,1,.36,1),ease]", uploading || error ? "mt-1.5 mb-0.5 h-0.5" : "h-0 opacity-0 motion-safe:delay-[250ms,250ms,250ms,200ms]") : "sr-only"}>
                      <div className={cn("h-full origin-left motion-safe:transition-[transform,background-color] duration-200 ease-[linear,ease]", error ? "bg-fg-red" : "bg-fg-black")} style={{ transform: "scaleX(" + progress / 100 + ")" }}/>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    {retry && <button type="button" className="grid size-7 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-accent disabled:cursor-default motion-safe:transition-colors duration-[120ms]" disabled={disabled} aria-label={(en ? "Retry upload " : "重试上传 ")+file.name} onClick={event => {
                      event.currentTarget.parentElement?.querySelector<HTMLButtonElement>("[data-remove]")?.focus({ preventScroll: true });
                      retry(file.id);
                    }}><RefreshLinear size={15}/></button>}
                    {(invalid || onRemove) && <button data-remove type="button" className="grid size-7 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-accent disabled:cursor-default motion-safe:transition-colors duration-[120ms]" disabled={disabled}
                      aria-label={(en ? "Remove attachment " : "移除附件 ")+file.name}
                      onClick={event => removeDropzoneRow(event.currentTarget, () => invalid ? reject(items => items.filter(item => item !== file)) : onRemove?.(file.id))}>
                      <svg aria-hidden="true" viewBox="0 0 16 16" width="16" height="16"><path d="m4.7 4.7 6.6 6.6m0-6.6-6.6 6.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
                    </button>}
                  </div>
                </div>
              </div>
            </li>;
          })}
        </ul>}
      </div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3 border-t border-fg-grey-100 pl-4 pr-2 py-1.5">
        <span role="status" className={cn("flex items-center gap-1.5", !total && tracking, done + failed < total ? "forge-text-shimmer" : !!total && "text-fg-black")}>
          {!!failed && done + failed === total && <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 text-fg-yellow"><circle cx="8" cy="8" r="6.5" fill="currentColor" /><path d="M8 4v5m0 1.5V12" stroke="var(--background)" strokeWidth="1.5" /></svg>}
          {total ? (en ? "Uploaded " : "已完成 ") + done + " / " + total : en ? "No files yet" : "暂无文件"}
          {!!failed && <span className="sr-only"> · {failed} {en ? "failed" : "项失败"}</span>}</span>
        {!total ? emptyAction : onClear && <button type="button" className={cn("h-7 cursor-pointer rounded-md ring-1 ring-fg-grey-200 px-2.5 text-[13px] font-medium text-fg-black motion-safe:animate-[forge-delegate-in_260ms_ease-out] hover:bg-fg-grey-100 focus-visible:outline-accent motion-safe:transition-colors duration-[120ms]", tracking)} disabled={disabled} onClick={() => {
          inputRef.current?.parentElement?.querySelector("button")?.focus({ preventScroll: true });
          reject([]); onClear();
        }}>{en ? "Clear" : "清空"}</button>}
      </div>
    </div>;
  }

  return (
    <div className={cn("flex w-full max-w-72 flex-col gap-2", className)}>
      {label && (
        <span className="text-sm font-medium text-fg-grey-700 leading-5 tracking-fg">
          {label}
        </span>
      )}

      <div
        className={cn(
          "self-stretch flex flex-col gap-4 p-4 rounded-xl border-2 border-dashed transition-colors",
          dragOver ? cn("border-accent bg-accent-soft") : "border-transparent",
        )}
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragOver(!disabled); }}
        onDragLeave={() => setDragOver(false)}
      >
        {files.length > 0 && (
          <div className="self-stretch flex flex-col gap-3 overflow-hidden">
            {files.map((file) => (
              <FileCard
                key={file.id}
                file={file}
                locale={locale}
                color={color}
                onRemove={onRemove}
                onRetry={onRetry}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          disabled={disabled || !onUpload}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "px-4 py-3.5 rounded-full flex justify-center items-center overflow-hidden cursor-pointer self-start",
            accent.bg,
          )}
        >
          <span className="text-white text-sm font-medium leading-5 tracking-fg">
            {buttonLabel ?? (locale === "en" ? "Add files" : "添加文件")}
          </span>
        </button>

        <input
          ref={inputRef}
          type="file"
          disabled={disabled || !onUpload}
          multiple
          className="hidden"
          onChange={(e) => {
            if (!disabled && e.target.files && e.target.files.length > 0) onUpload?.(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

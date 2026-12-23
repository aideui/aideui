"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens + solar-icon-set.
 */

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, CopyBoldDuotone } from "../../../icons";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking } from "./agent-utils";
import { cn } from "../../../lib/utils";
import { SurfaceCard } from "../surface-card";

export type AgentCodeDiffType = "ctx" | "add" | "del";

export type AgentCodePiece = {
  text: string;
  change?: "add" | "del";
};

export type AgentCodeDiffRow = {
  old: number | null;
  cur: number | null;
  type: AgentCodeDiffType;
  pieces: AgentCodePiece[];
};

export type AgentCodeFoldRange = {
  id: string;
  /** One-based header line; it stays visible while folded. */
  startLine: number;
  /** Last hidden line, inclusive. Ranges may nest but must not cross. */
  endLine: number;
  label?: string;
};

const KEYWORDS = new Set([
  "import", "from", "export", "default", "async", "function", "const", "let", "var",
  "await", "return", "if", "else", "for", "while", "new", "throw", "try", "catch",
  "null", "true", "false", "undefined",
]);
const TOKEN =
  /(\/\/.*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`|\b\d+(?:\.\d+)?\b|\b(?:import|from|export|default|async|function|const|let|var|await|return|if|else|for|while|new|throw|try|catch|null|true|false|undefined)\b|[A-Za-z_$][\w$]*(?=\s*\())/g;

const commandColor = "text-foreground";
const backdrop = "bg-fg-grey-50 dark:bg-fg-grey-100";

function highlight(text: string, shell = false): ReactNode[] {
  if (shell) {
    const command = /^(\s*)([\w./-]+)(.*)$/.exec(text);
    if (command) return [command[1], <span key="command" className={commandColor}>{command[2]}</span>, command[3]];
  }
  const nodes: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    const token = match[0];
    if (index > last) nodes.push(text.slice(last, index));
    const color = token.startsWith("//") ? "text-fg-grey-700" :
      /^["'`]/.test(token) ? "text-fg-green-800 dark:text-fg-green-400" :
      /^(?:\d|null$|true$|false$|undefined$)/.test(token) ? "text-fg-yellow-800 dark:text-fg-yellow-400" :
      KEYWORDS.has(token) ? "text-fg-violet-600 dark:text-fg-violet-300" : commandColor;
    nodes.push(
      <span key={`${index}-${token}`} className={color}>
        {token}
      </span>,
    );
    last = index + token.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function AgentCodeBlock({
  filename,
  lines,
  highlightLines = [],
  lineNumbers = true,
  diff,
  view: controlledView,
  onViewChange,
  locale = "zh",
  codeLabel,
  diffLabel,
  copyLabel,
  copiedLabel,
  foldRanges = [],
  collapsedRangeIds,
  defaultCollapsedRangeIds = [],
  onCollapsedRangeIdsChange,
  motion = "auto",
  className = "",
}: {
  filename: string;
  lines?: string[];
  /** One-based line numbers in the original listing. */
  highlightLines?: readonly number[];
  lineNumbers?: boolean;
  diff?: AgentCodeDiffRow[];
  view?: "code" | "diff";
  onViewChange?: (view: "code" | "diff") => void;
  locale?: "zh" | "en";
  codeLabel?: string;
  diffLabel?: string;
  copyLabel?: string;
  copiedLabel?: string;
  foldRanges?: AgentCodeFoldRange[];
  collapsedRangeIds?: string[];
  defaultCollapsedRangeIds?: string[];
  onCollapsedRangeIdsChange?: (ids: string[]) => void;
  motion?: MotionPreference;
  className?: string;
}) {
  const [uncontrolled, setUncontrolled] = useState<"code" | "diff">(diff && !lines ? "diff" : "code");
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [localCollapsed, setLocalCollapsed] = useState(defaultCollapsedRangeIds);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(false);
  const regionId = useId();
  const zh = locale === "zh";
  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; if (copyTimer.current) clearTimeout(copyTimer.current); };
  }, []);
  const view = controlledView ?? uncontrolled;
  const listing = lines ?? [];
  const highlighted = new Set(highlightLines);
  const shell = /^(?:bash|sh|zsh|shell)$|\.(?:ba|z)?sh$/i.test(filename);
  const digits = String(Math.max(1, listing.length, diff?.length ?? 0)).length;
  const gutter = { width: "calc(" + digits + "ch + 30px)" };
  const transition = motion !== "none" && "motion-safe:transition-colors motion-safe:duration-[140ms]";
  const copyIcon = motion !== "none" && "motion-safe:transition-[opacity,scale,filter] motion-safe:duration-[200ms,320ms,200ms] motion-safe:ease-[cubic-bezier(.22,1,.36,1)]";
  const labels = { code: codeLabel ?? (zh ? "代码" : "Code"), diff: diffLabel ?? (zh ? "差异" : "Diff") };
  const copyText = copied ? (copiedLabel ?? (zh ? "已复制" : "Copied")) : (copyLabel ?? (zh ? "复制" : "Copy"));
  const ranges: AgentCodeFoldRange[] = [];
  for (const range of [...foldRanges].sort((a, b) => a.startLine - b.startLine || b.endLine - a.endLine)) {
    if (!range.id || !Number.isInteger(range.startLine) || !Number.isInteger(range.endLine)
      || range.startLine < 1 || range.endLine > listing.length || range.endLine <= range.startLine
      || ranges.some(other => other.id === range.id || other.startLine === range.startLine
        || (other.startLine < range.startLine && other.endLine >= range.startLine && other.endLine < range.endLine))) continue;
    ranges.push(range);
  }
  const folded = new Set(collapsedRangeIds ?? localCollapsed);
  function toggleRange(range: AgentCodeFoldRange) {
    const next = ranges.filter(item => item.id === range.id ? !folded.has(item.id) : folded.has(item.id)).map(item => item.id);
    if (collapsedRangeIds === undefined) setLocalCollapsed(next);
    onCollapsedRangeIdsChange?.(next);
  }
  const added = diff?.filter((row) => row.type === "add").length ?? 0;
  const removed = diff?.filter((row) => row.type === "del").length ?? 0;

  function setView(next: "code" | "diff") {
    if (controlledView === undefined) setUncontrolled(next);
    onViewChange?.(next);
  }

  async function copy() {
    const text = listing.join("\n");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (!alive.current) return;
      setCopyFailed(false);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1500);
    } catch {
      if (alive.current) { setCopied(false); setCopyFailed(true); }
    }
  }

  return (
    <SurfaceCard
      motion={motion}
      className={cn("min-w-0 overflow-hidden rounded-[10px]! bg-fg-grey-50! outline-fg-black/[.06]! dark:bg-fg-grey-100!", className)}
      padding="none"
      headerClassName="flex-nowrap! items-center! gap-x-2! min-h-9 border-fg-black/[.05]! pr-1.5! pl-3.5! py-1! [&_h2]:text-xs! [&_h2]:leading-4! [&_h2]:font-medium! [&_h2]:tracking-normal!"
      title={<span dir="auto" title={filename} className="block truncate text-fg-grey-700">{filename}</span>}
      action={
        <div className="flex max-w-full flex-wrap items-center justify-end gap-x-2 gap-y-1">
          {diff && listing.length > 0 && (
            <div role="group" aria-label={zh ? "显示模式" : "View"} className="inline-flex min-w-0 gap-0.5">
              {(["code", "diff"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={view === option}
                  aria-controls={regionId}
                  onClick={() => setView(option)}
                  onKeyDown={event => {
                    if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
                    const next = event.key === "ArrowLeft" || event.key === "Home" ? 0 :
                      event.key === "ArrowRight" || event.key === "End" ? 1 : null;
                    if (next === null) return;
                    event.preventDefault();
                    event.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
                    setView(next ? "diff" : "code");
                  }}
                  className={cn(
                    "min-h-6 min-w-0 cursor-pointer rounded-md px-2 text-xs leading-4 font-medium hover:bg-fg-black/[.05] focus-visible:outline-2",
                    labelTracking(labels[option]), transition,
                    view === option ? "bg-fg-black/[.06] text-fg-black" : "text-fg-grey-700",
                  )}
                >
                  {labels[option]}
                </button>
              ))}
            </div>
          )}
          {view === "diff" ? (
            <span className="pr-1 text-xs leading-4 font-medium tabular-nums">
              <span className="text-fg-green-700">+{added}</span>{" "}
              <span className="text-fg-red">−{removed}</span>
            </span>
          ) : (
            <button
              type="button"
              title={copyText}
              aria-label={copyText}
              disabled={!listing.length}
              onClick={() => void copy()}
              className={cn("inline-flex min-h-6 min-w-6 cursor-pointer items-center justify-center gap-1 rounded-md text-xs leading-4 text-fg-grey-700 hover:bg-fg-black/[.05] hover:text-fg-black focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50",
                transition, (copyLabel || copiedLabel) && "px-1.5", labelTracking(copyText))}
            >
              <span aria-hidden className="relative grid size-[15px] place-items-center">
                <CopyBoldDuotone size={15} className={cn(copyIcon, copied && "scale-60 opacity-0 blur-[2px]")} />
                <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7"
                  className={cn("absolute text-fg-green-700", copyIcon, !copied && "scale-60 opacity-0 blur-[2px]")}>
                  <path d="M3 8.5 6.5 12 13 4" />
                </svg>
              </span>
              <span aria-live="polite" className={copyLabel || copiedLabel ? undefined : "sr-only"}>{copyText}</span>
            </button>
          )}
        </div>
      }
    >
      {copyFailed && <p role="status" className="px-4 pt-3 text-xs text-fg-red">{zh ? "复制失败，请重试或手动选择代码。" : "Copy failed. Retry or select the code manually."}</p>}
      <pre id={regionId} aria-label={filename} dir="ltr" tabIndex={0}
        className="max-w-full overflow-x-auto overscroll-x-contain py-2.5 text-xs leading-5 tracking-normal whitespace-pre text-fg-black focus-visible:outline-2 focus-visible:-outline-offset-2"
        style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace" }}>
        <code style={{ fontFamily: "inherit" }} className={cn("block w-max min-w-full", !lineNumbers && view === "code" && "pl-3.5")}>
        {view === "diff" && diff
          ? diff.map((row, index) => (
              <div
                key={`${row.type}-${index}`}
                className={cn(
                  "flex min-h-5 pr-3.5",
                  row.type === "add" && "bg-fg-green-50",
                  row.type === "del" && "bg-fg-red-50",
                )}
              >
                <span aria-hidden style={gutter} className={cn("sticky left-0 z-10 shrink-0 pr-3.5 text-right text-fg-grey-600 select-none",
                  row.type === "add" ? "bg-fg-green-50" : row.type === "del" ? "bg-fg-red-50" : backdrop)}>{row.type === "del" ? row.old : row.cur}</span>
                <span className={cn("w-3 shrink-0", row.type === "add" && "text-fg-green-700", row.type === "del" && "text-fg-red")}>
                  {row.type === "add" ? "+" : row.type === "del" ? "−" : " "}
                </span>
                <span>
                  {row.pieces.map((piece, pieceIndex) => (
                    <span
                      key={`${piece.text}-${pieceIndex}`}
                      className={cn(
                        piece.change === "add" && "bg-fg-green-100 text-fg-green-700",
                        piece.change === "del" && "bg-fg-red-100 text-fg-red",
                      )}
                    >
                      {piece.change ? piece.text : highlight(piece.text, shell)}
                    </span>
                  ))}
                </span>
              </div>
            ))
          : listing.map((line, index) => {
              const number = index + 1;
              if (ranges.some(range => folded.has(range.id) && number > range.startLine && number <= range.endLine)) return null;
              const range = ranges.find(item => item.startLine === number);
              const marked = highlighted.has(number);
              const toggle = range && <button type="button" aria-expanded={!folded.has(range.id)} aria-controls={regionId}
                  aria-label={`${folded.has(range.id) ? (zh ? "展开" : "Expand") : (zh ? "折叠" : "Collapse")} ${range.label ?? (zh ? `第 ${number} 行` : `line ${number}`)}`}
                  onClick={() => toggleRange(range)} className={cn("inline-flex min-h-5 shrink-0 cursor-pointer items-center justify-center gap-1 rounded text-fg-grey-700 hover:bg-fg-black/[.06] focus-visible:outline-2 focus-visible:-outline-offset-2",
                    lineNumbers && !folded.has(range.id) ? "absolute left-0 w-4" : "mr-2 px-1", transition)}>
                  <AltArrowDownLinear size={14} className={cn(folded.has(range.id) && "-rotate-90", motion !== "none" && "motion-safe:transition-transform motion-safe:duration-200")} />
                  {folded.has(range.id) && <span>{range.endLine - range.startLine} {zh ? "行" : "lines"}</span>}
                </button>;
              return <div key={index} data-code-line={number} data-highlighted={marked || undefined}
                className={cn("relative flex min-h-5 items-start pr-3.5", marked && "bg-fg-black/[.055] shadow-[inset_2px_0_currentColor]")}>
                {lineNumbers && <span style={gutter} className={cn("sticky left-0 z-10 shrink-0 pr-3.5 text-right select-none",
                  marked ? "bg-fg-grey-100 text-fg-grey-700 shadow-[inset_2px_0_var(--foreground)]" : backdrop)}>
                  <span aria-hidden className={marked ? undefined : "text-fg-grey-600"}>{number}</span>
                  {range && !folded.has(range.id) && toggle}
                </span>}
                {range && (!lineNumbers || folded.has(range.id)) && toggle}
                <span>{highlight(line, shell)}</span>
              </div>;
            })}
        </code>
      </pre>
    </SurfaceCard>
  );
}

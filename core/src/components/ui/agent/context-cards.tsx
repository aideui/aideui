"use client";

/**
 * Interaction pattern adapted from Beautiful UI (MIT, Shane Levine).
 * AideUI rewrite: fg-* tokens + solar-icon-set.
 */

import { useEffect, useId, useRef, useState } from "react";
import { AltArrowDownLinear, CheckCircleLinear, CopyLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking } from "./agent-utils";

export type ContextChunk = {
  id: string;
  title: string;
  body: string;
  sourceLabel?: string;
  sourceKind?: string;
  charCount?: number;
  /** Optional longer source passage containing this exact excerpt. */
  sourceText?: string;
};

function SourceMark({ chunk }: { chunk: ContextChunk }) {
  return <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded bg-foreground/[.06] text-[10px] leading-none font-medium text-foreground/60">
    {Array.from(chunk.sourceKind || chunk.sourceLabel || chunk.title)[0]}
  </span>;
}

function Passage({ chunk }: { chunk: ContextChunk }) {
  const text = chunk.sourceText || chunk.body;
  const offset = chunk.body ? text.indexOf(chunk.body) : -1;
  if (offset < 0 || text === chunk.body) return text;
  return <>{text.slice(0, offset)}<mark className="rounded-sm bg-foreground/[.08] text-foreground">{chunk.body}</mark>{text.slice(offset + chunk.body.length)}</>;
}

export function ContextCards({
  chunks,
  locale = "zh",
  total,
  allChunksLabel = locale === "zh" ? "全部片段" : "All chunks",
  charactersLabel = locale === "zh" ? "字符" : "characters",
  motion = "auto",
  className = "",
}: {
  chunks: ContextChunk[];
  locale?: "zh" | "en";
  total?: number;
  allChunksLabel?: string;
  charactersLabel?: string;
  motion?: MotionPreference;
  className?: string;
}) {
  const id = useId();
  const reduced = useReducedMotion(motion);
  const [folded, setFolded] = useState<Set<string>>(() => new Set());
  const [hover, setHover] = useState<string>();
  const [focus, setFocus] = useState<string>();
  const [preview, setPreview] = useState<{ id: string; open: boolean }>();
  const [notice, setNotice] = useState<"copied" | "error">();
  const origin = useRef<HTMLButtonElement | null>(null);
  const request = useRef(0);
  const t = (zh: string, en: string) => locale === "zh" ? zh : en;
  const selected = preview && chunks.find(chunk => chunk.id === preview.id);
  const open = !!selected && preview?.open;
  const highlighted = hover ?? focus ?? (open ? selected.id : undefined);
  const caption = chunks.find(chunk => chunk.id === highlighted) ?? chunks[0];
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(undefined), 1800);
    return () => clearTimeout(timer);
  }, [notice]);
  const collapsed = chunks.every(chunk => folded.has(chunk.id));
  const sources = chunks.flatMap((chunk, index) => chunk.sourceKind || chunk.sourceLabel || chunk.sourceText ? [{chunk,number:index+1}] : []);
  const hot = (key: string) => ({
    onMouseEnter: () => setHover(key),
    onMouseLeave: () => setHover(undefined),
    onFocus: () => setFocus(key),
    onBlur: () => setFocus(undefined),
  });
  useEffect(() => {
    if (!preview || preview.open) return;
    const timer = setTimeout(() => setPreview(undefined), 420);
    return () => clearTimeout(timer);
  }, [preview]);
  function close() {
    request.current++;
    setNotice(undefined);
    setPreview(previous => previous && !reduced ? { ...previous, open: false } : undefined);
    const trigger = origin.current;
    if (trigger?.closest("[inert]")) {
      trigger.closest("[inert]")?.parentElement?.querySelector("button")?.focus({ preventScroll: true });
    } else trigger?.focus({ preventScroll: true });
  }
  function sourceProps(chunk: ContextChunk, number: number) {
    const active = !!open && chunk.id === selected.id;
    return {
      ...hot(chunk.id),
      "aria-label": t(`来源 ${number}：${chunk.title}`, `Source ${number}: ${chunk.title}`),
      "aria-expanded": active,
      "aria-controls": active ? id + "-source" : undefined,
      onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
        origin.current = event.currentTarget;
        if (active) { close(); return; }
        request.current++;
        setNotice(undefined);
        setPreview({ id: chunk.id, open: true });
      },
    };
  }
  const action = cn("inline-flex min-h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[13px] leading-5 font-medium hover:bg-foreground/5 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms]", locale === "zh" && "tracking-[.04em]");
  return (
    <section data-motion={motion} aria-labelledby={id + "-heading"}
      className={cn("forge-surface-card @container w-full min-w-0 rounded-[10px] bg-background text-[13px] leading-5 wrap-anywhere text-foreground/[.88] shadow-[0_1px_3px_rgb(0_0_0/0.032)] ring-1 ring-foreground/[.06]", className)}
      onKeyDown={event => {
        if (!open || event.key !== "Escape" || event.defaultPrevented) return;
        event.preventDefault();
        event.stopPropagation();
        close();
      }}>
      <div className="px-5 py-4 @max-[400px]:px-3">
        <h3 id={id + "-heading"} className="mb-3 flex items-center gap-2 text-xs leading-4 text-foreground/55">
          {!!chunks.length && <span className="flex shrink-0 -space-x-1">{chunks.slice(0,3).map(chunk => <span key={chunk.id} className="rounded bg-background ring-1 ring-background"><SourceMark chunk={chunk} /></span>)}</span>}
          <span className={labelTracking(allChunksLabel)}>{allChunksLabel}</span>
          <span className="shrink-0 tabular-nums">{total ?? chunks.length}</span>
        </h3>
        <div className="space-y-3.5">
          {chunks.map((chunk,index) => {
            const panel = `${id}-chunk-${index}`;
            const expanded = !folded.has(chunk.id);
            const active = highlighted === chunk.id;
            const hasSource = chunk.sourceKind || chunk.sourceLabel || chunk.sourceText;
            return <div key={chunk.id}>
              <button type="button" aria-expanded={expanded} aria-controls={panel} {...hot(chunk.id)}
                onClick={() => setFolded(current => {
                  const next = new Set(current);
                  if (next.has(chunk.id)) next.delete(chunk.id); else next.add(chunk.id);
                  return next;
                })}
                className="flex min-h-6 w-full cursor-pointer items-center gap-2 rounded text-left hover:text-foreground focus-visible:outline-2">
                <span className={cn("min-w-0 flex-1 font-medium",labelTracking(chunk.title))}>{chunk.title}</span>
                {chunk.charCount !== undefined && <span className="max-w-[45%] text-xs leading-[18px] text-foreground/55 tabular-nums">{chunk.charCount.toLocaleString(locale === "zh" ? "zh-CN" : "en-US")} {charactersLabel}</span>}
                <AltArrowDownLinear aria-hidden size={14} className={cn("shrink-0 text-foreground/55 motion-safe:transition-transform motion-safe:duration-200", expanded && "rotate-180")} />
              </button>
              <div id={panel} inert={!expanded || undefined} aria-hidden={!expanded || undefined}
                className={cn("grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-[420ms,320ms]", expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                <div className="min-h-0 overflow-hidden">
                  <p className="mt-1 leading-[22px] whitespace-pre-wrap">
                    <span className={cn("rounded box-decoration-clone py-0.5 motion-safe:transition-colors motion-safe:duration-200",active && "bg-foreground/[.07] text-foreground")}>{chunk.body}</span>
                    {hasSource && <button type="button" {...sourceProps(chunk,index+1)}
                      className={cn("ml-[3px] inline-flex h-4 min-w-4 cursor-pointer items-center justify-center rounded px-1 align-[1px] text-[10px] leading-4 font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors motion-safe:duration-[160ms]", active ? "bg-foreground/10 text-foreground" : "bg-foreground/[.06] text-foreground/60")}>{index+1}</button>}
                  </p>
                  {(chunk.sourceLabel || chunk.sourceKind) && <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs leading-[18px] text-foreground/60">
                    {chunk.sourceKind && <span className="font-medium">{chunk.sourceKind}</span>}{chunk.sourceLabel}
                  </p>}
                </div>
              </div>
            </div>;
          })}
        </div>
        {!!sources.length && <ol aria-label={t("来源","Sources")} className="mt-4 flex flex-wrap gap-1"
          onKeyDown={event => {
            if (!["Home","End","ArrowLeft","ArrowRight"].includes(event.key)) return;
            const buttons = [...event.currentTarget.querySelectorAll("button")];
            const index = buttons.indexOf(event.target as HTMLButtonElement);
            if (index < 0) return;
            event.preventDefault();
            const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
            buttons[next].focus();
          }}>
          {sources.map(({chunk,number}) => {
            return <li key={chunk.id} className="min-w-0 max-w-full">
              <button type="button" {...sourceProps(chunk,number)} title={chunk.sourceLabel}
                className={cn("flex h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-md pr-2 pl-1.5 text-xs leading-4 ring-1 ring-inset ring-foreground/[.06] focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-[140ms] [@media(pointer:coarse)]:h-9", highlighted === chunk.id ? "bg-foreground/[.06] text-foreground/90" : "text-foreground/60")}>
                <SourceMark chunk={chunk} /><span className={cn("truncate",labelTracking(chunk.title))}>{chunk.title}</span><span className="text-[11px] text-foreground/40">{number}</span>
              </button>
            </li>;
          })}
        </ol>}
        {selected && <div className={cn("grid", !reduced && "transition-[grid-template-rows,opacity] duration-[420ms,320ms] starting:grid-rows-[0fr] starting:opacity-0",open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")} inert={!open || undefined} aria-hidden={!open || undefined}>
          <div className="min-h-0 overflow-hidden">
            <figure key={selected.id} role="region" aria-label={selected.title} id={id + "-source"} className="mt-3 rounded-lg px-3 pt-2.5 pb-3 ring-1 ring-inset ring-foreground/[.08] motion-safe:animate-[sd-forge-answer-blur_320ms_ease]">
              <figcaption className="flex items-center gap-2 text-xs leading-[18px] text-foreground/60">
                <SourceMark chunk={selected} />
                <span className="min-w-0 flex-1">{[selected.sourceKind, selected.sourceLabel].filter(Boolean).join(" · ")}</span>
                <span className="rounded bg-foreground/[.06] px-1 text-[10px] leading-4">{chunks.indexOf(selected)+1}</span>
                <button type="button" aria-label={t("关闭来源","Close source")} className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-foreground/5 focus-visible:outline-2" onClick={close}>
                  <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M5 5l6 6m0-6-6 6" /></svg>
                </button>
              </figcaption>
              <div className={cn("mt-1.5 mb-2 font-medium",labelTracking(selected.title))}>{selected.title}</div>
              <blockquote className="border-l-2 border-foreground/10 pl-2.5 text-xs leading-5 whitespace-pre-wrap text-foreground/65"><Passage chunk={selected} /></blockquote>
              <button type="button" className={cn(action,"mt-3 text-foreground/65")} onClick={async () => {
                const token = ++request.current;
                try {
                  await navigator.clipboard.writeText(selected.body);
                  if (token === request.current) setNotice("copied");
                } catch { if (token === request.current) setNotice("error"); }
              }}>
                {notice === "copied" ? <CheckCircleLinear size={16} /> : <CopyLinear size={16} />}{t("复制片段","Copy excerpt")}
              </button>
            </figure>
          </div>
        </div>}
      </div>
      {caption && <footer className="flex min-h-11 items-center gap-3 border-t border-foreground/[.06] pr-2 pl-5 @max-[400px]:pl-3">
        <span role="status" className="min-w-0 flex-1 truncate text-xs leading-[18px] text-foreground/55">
          <span key={notice || caption.id} className="block truncate motion-safe:animate-[sd-forge-answer-blur_320ms_ease]">{notice === "copied" ? t("已复制片段","Excerpt copied") : notice === "error" ? t("复制失败","Copy failed") : caption.sourceLabel || caption.title}</span>
        </span>
        <button type="button" className={cn(action,"shrink-0 ring-1 ring-inset ring-foreground/10")} onClick={() => setFolded(new Set(collapsed ? [] : chunks.map(chunk => chunk.id)))}>
          {collapsed ? t("展开全部","Expand all") : t("收起全部","Collapse all")}<AltArrowDownLinear aria-hidden size={14} className={cn("text-foreground/50 motion-safe:transition-transform motion-safe:duration-[220ms]", !collapsed && "rotate-180")} />
        </button>
      </footer>}
    </section>
  );
}

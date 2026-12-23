"use client";

import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AltArrowDownLinear, ArrowRightLinear, ArrowRightUpLinear, CheckCircleLinear, CopyLinear, DocumentTextLinear, LinkLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type CitationSource = {
  /** The number used in the text: "[2]" refers to id 2. */
  id: number;
  title: string;
  href?: string;
  /** e.g. "docs.example.com" or "订单中心". */
  domain?: string;
  /** Display date of publication, already formatted for the selected locale. */
  date?: string;
  tone?: "gray" | "green";
  /** Optional identity mark shared by tiles, chips and the source stack. */
  icon?: typeof DocumentTextLinear;
  /** The passage the claim rests on, shown in the preview. */
  quote?: string;
  /** Literal phrases to mark in the expanded passage. Defaults to shared words and numbers. */
  matches?: string[];
};

export type CitationProps = {
  source: CitationSource;
  active?: boolean;
  expanded?: boolean;
  controls?: string;
  onExpand?: () => void;
  onActiveChange?: (active: boolean) => void;
  locale?: AgentLocale;
};

function safeHost(href: string) {
  try { return new URL(href).hostname; } catch { return href; }
}

/** A numbered citation chip; pointing at it previews the source and its quote. */
export function Citation(props: CitationProps) {
  return <CitationMarker {...props} />;
}

function CitationMarker({ source, active = false, expanded, controls, onExpand, onActiveChange, locale = "zh", framed, motion = "auto" }: CitationProps & { framed?: boolean; motion?: MotionPreference }) {
  const [open, setOpen] = useState(false);
  const show = (value: boolean) => { setOpen(value); onActiveChange?.(value); };
  const where = source.domain ?? (source.href ? safeHost(source.href) : pick(locale, "资料", "Document"));
  return (
    <TooltipPrimitive.Root open={open} onOpenChange={next => show(next)}>
      <TooltipPrimitive.Trigger
        delay={0}
        closeDelay={80}
        aria-label={pick(locale, `来源 ${source.id}：${source.title}`, `Source ${source.id}: ${source.title}`)}
        aria-expanded={expanded}
        aria-controls={expanded ? controls : undefined}
        onClick={() => { if (onExpand) { show(false); onExpand(); } else if (source.href) window.open(source.href, "_blank", "noopener"); }}
        className={framed ? cn("ml-[3px] inline-flex h-4 min-w-4 items-center justify-center rounded px-1 align-[1px] text-[10px] font-medium leading-4 motion-safe:transition-colors motion-safe:duration-[160ms]", active || open ? "bg-foreground/10 text-foreground/90" : "bg-foreground/[0.06] text-foreground/60 hover:bg-foreground/10") : cn("mx-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-[4px] px-1 align-[1px] text-2xs font-medium leading-none tracking-fg transition-colors", active || open ? "bg-accent text-accent-foreground" : "bg-fg-black/[0.07] text-fg-grey-700 hover:bg-fg-grey-200")}
      >
        {source.id}
      </TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-50">
          <TooltipPrimitive.Popup data-motion={motion} className="forge-popup flex w-72 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl bg-background p-4 text-left tracking-fg shadow-[0px_4px_30px_0px_rgba(77,84,100,0.20)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
            <span className="flex items-center gap-1.5 text-xs text-fg-grey-500">
              {source.href ? <LinkLinear size={12} color="var(--fg-grey-500)" /> : <DocumentTextLinear size={12} color="var(--fg-grey-500)" />}
              <span className="truncate">{where}</span>
            </span>
            <span className="text-sm font-medium leading-5 text-fg-black">{source.title}</span>
            {source.quote && <span className="rounded-xl bg-fg-grey-50 px-3 py-2 text-xs leading-5 text-fg-grey-900">{source.quote}</span>}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export type CitedAnswerProps = {
  /** Plain text with citation markers like "[1]" or "[1][3]"; blank lines separate paragraphs. */
  text: string;
  sources: CitationSource[];
  /** Hide the source list under the answer. */
  hideSourceList?: boolean;
  /** Whether the source list starts open. */
  defaultSourcesOpen?: boolean;
  /** Initially show the quote for the first sentence citing this source ID. */
  defaultSourceId?: number;
  sourcesLabel?: string;
  /** Number of pages consulted, including pages not cited. */
  pagesRead?: number;
  onFollowUp?: (source?: CitationSource) => void;
  onCopyQuote?: (quote: string) => void | Promise<void>;
  locale?: AgentLocale;
  motion?: MotionPreference;
  size?: "md" | "sm";
  className?: string;
};

const SENTENCE = /[\s\S]+?(?:[。！？!?]+|\.(?!\d)|$)(?:[ \t]*\[\d+\])*/g;

function passage(source: CitationSource, sentence: string) {
  const quote = source.quote ?? "";
  const words = source.matches ?? (sentence.replace(MARKER, "").match(/[\p{L}]{2,}|\d+(?:\.\d+)?%?/gu) ?? []);
  const terms = [...new Set(words.filter(word => word.trim()))].sort((a, b) => b.length - a.length);
  if (!terms.length) return quote;
  const pattern = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");
  return quote.split(new RegExp(`(${pattern})`, "giu")).map((part, i) => i % 2
    ? <mark key={i} className="rounded-sm bg-fg-blue-500/10 text-foreground">{part}</mark> : part);
}
const MARKER = /\[(\d+)\]/g;

/**
 * An answer wired to its sources: citation chips in the text preview the source and quote, and
 * pointing at one lights up the sentence it supports and its entry in the source list.
 */
export function CitedAnswer({ text, sources, hideSourceList = false, defaultSourcesOpen = true, defaultSourceId, sourcesLabel, pagesRead, onFollowUp, onCopyQuote, locale = "zh", motion = "auto", size = "md", className }: CitedAnswerProps) {
  const [active, setActive] = useState<{ sentence?: string; source: number }>();
  const previewId = useId();
  const chips = useRef<HTMLOListElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const [all, setAll] = useState(false);
  const [limit, setLimit] = useState(3);
  const copyRequest = useRef(0);
  const [notice, setNotice] = useState("");
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const framed = size === "md" && !hideSourceList;

  const reduced = useReducedMotion(motion);
  const paragraphs = text.split(/\n{2,}/).map(paragraph => paragraph.trim()).filter(Boolean)
    .map(paragraph => paragraph.match(SENTENCE) ?? [paragraph]);
  const byId = new Map(sources.map(source => [source.id, source]));
  const [expanded, setExpanded] = useState(() => {
    if (defaultSourceId === undefined || !byId.get(defaultSourceId)?.quote) return;
    for (const [index, paragraph] of paragraphs.entries()) {
      const at = paragraph.findIndex(sentence => sentence.includes(`[${defaultSourceId}]`));
      if (at >= 0) return { sentence: `${index}-${at}`, source: defaultSourceId, claim: paragraph[at], text };
    }
  });
  const [closing, setClosing] = useState(false);
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => { setExpanded(undefined); setClosing(false); }, 420);
    return () => clearTimeout(timer);
  }, [closing]);
  const current = expanded?.text === text && byId.get(expanded.source)?.quote ? expanded : undefined;
  const selected = closing ? undefined : current;
  const highlighted = active ?? selected;
  function close() {
    if (!reduced && framed && document.getElementById(previewId)?.offsetHeight) setClosing(true);
    else setExpanded(undefined);
    setActive(undefined);
    copyRequest.current++;
    setNotice("");
    origin.current?.focus();
  }
  function toggle(source: number, sentence: string, claim: string, isOpen: boolean) {
    if (isOpen) { close(); return; }
    origin.current = document.activeElement as HTMLElement | null;
    copyRequest.current++;
    setNotice("");
    setClosing(false);
    setExpanded({ source, sentence, claim, text });
  }
  const [sourcesOpen, setSourcesOpen] = useState(defaultSourcesOpen);
  const used = new Set<number>();
  const claims = new Map<number,string>();


  const renderSentence = (sentence: string, key: string): ReactNode => {
    const pieces: ReactNode[] = [];
    let last = 0;
    for (const match of sentence.matchAll(MARKER)) {
      const source = byId.get(Number(match[1]));
      const prefix = sentence.slice(last, match.index);
      if (prefix) pieces.push(prefix);
      last = (match.index ?? 0) + match[0].length;
      if (!source) { pieces.push(match[0]); continue; }
      used.add(source.id);
      if (!claims.has(source.id)) claims.set(source.id, sentence);
      const open = selected?.sentence === key && selected.source === source.id;
      if (framed && prefix) pieces.push("\u2060");
      pieces.push(<CitationMarker framed={framed} motion={motion} key={`${key}-${match.index}`} source={source} locale={locale}
        controls={previewId} active={highlighted?.source === source.id && (!highlighted.sentence || highlighted.sentence === key)}
        expanded={source.quote ? open : undefined}
        onExpand={source.quote ? () => toggle(source.id, key, sentence, open) : undefined}
        onActiveChange={on => setActive(previous => on ? { sentence: key, source: source.id }
          : previous?.sentence === key && previous.source === source.id ? undefined : previous)} />);
    }
    pieces.push(sentence.slice(last));
    const linked = highlighted && !highlighted.sentence;
    const lit = linked ? sentence.includes("[" + highlighted.source + "]") : highlighted?.sentence === key;
    return <span key={key} className={cn("rounded-[4px]", framed && "-mx-0.5 box-decoration-clone p-0.5", motion !== "none" && "motion-safe:transition-colors motion-safe:duration-200", lit && "bg-fg-blue-500/[0.07] text-foreground", linked && !lit && "text-fg-grey-700")}>{pieces}</span>;
  };

  const body = paragraphs.map((paragraph, index) => (
    <p key={index}>{paragraph.map((sentence, at) => renderSentence(sentence, `${index}-${at}`))}</p>
  ));
  const detail = current && byId.get(current.source);
  const listed = sources.filter(source => used.has(source.id));

  const selectedSource = highlighted && byId.get(highlighted.source);
  const visible = all ? listed : listed.slice(0, limit);
  const domain = (s: CitationSource) => s.domain || (s.href && safeHost(s.href)) || s.title;
  useEffect(() => {
    const root = chips.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const width = root.clientWidth;
      const sizes = [...root.querySelectorAll<HTMLElement>("[data-source-width]")].map(el => el.offsetWidth + 4);
      if (!width || !sizes.length) return;
      const total = sizes.reduce((sum,w) => sum + w, 0);
      let room = width + 4 - (total > width + 4 ? 44 : 0);
      const firstHidden = sizes.findIndex(w => (room -= w) < 0);
      setLimit(firstHidden < 0 ? sizes.length : Math.max(1,firstHidden));
    });
    observer.observe(root);
    return () => observer.disconnect();
  }, [sourcesOpen, hideSourceList, text, sources]);
  const chipStyle = "inline-flex h-7 max-w-[min(180px,100%)] items-center gap-1.5 rounded-md pr-2 pl-1.5 text-xs leading-4 text-foreground/60 ring-1 ring-inset ring-foreground/[0.05] motion-safe:transition-colors motion-safe:duration-[140ms] [@media(pointer:coarse)]:h-9";
  const glyph = (source: CitationSource) => <span aria-hidden="true" className={cn("grid size-4 shrink-0 place-items-center rounded text-[9.5px] leading-none font-medium", source.tone === "green" ? "bg-fg-green-500/[.09] text-fg-green-700 dark:text-fg-green-400" : "bg-foreground/[0.06] text-foreground/55")}>{source.icon ? <source.icon size={13} /> : Array.from(domain(source))[0]}</span>;
  const chip = (source: CitationSource) => <>{glyph(source)}<span className="truncate">{domain(source)}</span><span className="-ml-px text-[11px] text-foreground/30">{source.id}</span></>;
  const caption = selectedSource ?? listed[0];
  const action = "group inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md pr-2.5 pl-2 text-[13px] leading-5 font-medium hover:bg-foreground/[0.05] motion-safe:transition-colors motion-safe:duration-[140ms]";
  const swap = motion === "none" ? "" : "motion-safe:animate-[sd-forge-answer-blur_320ms_ease]";
  const copied = notice === t("已复制引文","Quote copied");
  return <div role="group" aria-label={t("带来源的回答", "Answer with sources")} data-motion={motion} className={cn("@container min-w-0 text-[13px] leading-[22px] text-fg-black wrap-anywhere",
    framed && "forge-surface-card mx-auto w-full max-w-[440px] rounded-[10px] bg-background text-foreground/[0.88] shadow-[0_1px_3px_rgb(0_0_0/0.03)] ring-1 ring-foreground/[0.06]", className)}
    onKeyDown={event => { if (event.key === "Escape" && selected) { event.preventDefault(); event.stopPropagation(); close(); } }}>
    <div className={cn("flex min-w-0 flex-col", framed && "px-5 py-4 @max-[400px]:px-3")}>
      {!hideSourceList && listed.length > 0 && <button type="button" aria-expanded={sourcesOpen} onClick={() => setSourcesOpen(!sourcesOpen)}
        className="group mb-3 flex w-fit max-w-full items-center gap-2 rounded text-xs leading-4 text-foreground/50 hover:text-foreground">
        <span className="flex -space-x-1">{listed.slice(0,3).map(s => <span key={s.id} className="rounded bg-background ring-1 ring-background">{glyph(s)}</span>)}</span>
        {sourcesLabel ?? t(listed.length + " 个来源", listed.length + " sources")}
        {pagesRead !== undefined && <span>· {t("已读 " + pagesRead + " 页", pagesRead + " pages read")}</span>}
        <AltArrowDownLinear size={12} className={cn("opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 [@media(hover:none)]:opacity-100", sourcesOpen && "rotate-180")} />
      </button>}
      <div className="space-y-2.5">{body}</div>
      {!hideSourceList && sourcesOpen && !!listed.length && <ol ref={chips} aria-label={t("来源", "Sources")} className="relative mt-4 flex min-w-0 flex-wrap gap-1"
        onKeyDown={event => {
          if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
          const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button,a,[tabindex="0"]')];
          const index = items.indexOf(event.target as HTMLElement);
          if (index < 0) return;
          event.preventDefault();
          const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
          items[next].focus();
        }}>
        <li aria-hidden="true" className="invisible absolute inset-x-0 top-0 flex h-0 overflow-hidden">
          {listed.map(source => <span key={source.id} data-source-width="" className={cn(chipStyle,"shrink-0")}>{chip(source)}</span>)}
        </li>
        {visible.map(source => {
          const open = selected?.source === source.id;
          const style = cn(chipStyle, "hover:bg-fg-black/[0.06]", highlighted?.source === source.id ? "bg-foreground/[0.06] text-foreground/90" : highlighted && "text-foreground/50");
          const label = t("来源 ", "Source ") + source.id + " · " + domain(source) + " · " + source.title;
          const start = () => setActive({ source: source.id });
          const end = () => setActive(previous => previous?.source === source.id ? undefined : previous);
          return <li key={source.id} className="flex min-w-0" onMouseEnter={start} onMouseLeave={end} onFocus={start} onBlur={end}>
            {source.quote ? <button type="button" className={style} aria-label={label} title={source.title} aria-controls={open ? previewId : undefined}
              aria-expanded={open} onClick={() => toggle(source.id,"",claims.get(source.id) ?? "",open)}>{chip(source)}</button> :
              source.href ? <a className={style} aria-label={label} href={source.href} target="_blank" rel="noreferrer">{chip(source)}</a> :
              <span tabIndex={0} className={style} title={source.title}>{chip(source)}</span>}
          </li>;
        })}
        {listed.length > limit && <li><button type="button" className={chipStyle} aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? t("收起","Less") : "+" + (listed.length - limit)}
        </button></li>}
      </ol>}
      {current && detail?.quote && <div
        className={cn("grid", !reduced && "transition-[grid-template-rows,opacity] duration-[420ms,320ms] starting:grid-rows-[0fr] starting:opacity-0", closing ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100")}
        inert={closing || undefined} aria-hidden={closing || undefined}>
        <div className="-mx-1 min-h-0 overflow-hidden px-1">
          <figure key={detail.id} id={previewId} role="region" aria-label={detail.title}
            className={cn("mt-3 rounded-lg bg-background px-3 pt-2.5 pb-3 leading-5 ring-1 ring-inset ring-foreground/[0.08]", swap)}>
            <figcaption className="flex items-center gap-2 text-xs leading-4 text-foreground/45">
              {glyph(detail)}
              <span className="min-w-0 flex-1 truncate" title={detail.href}>
                <span className="text-foreground/60">{detail.href ? safeHost(detail.href) : domain(detail)}</span>
                {detail.date && <> · {detail.date}</>}
              </span>
              <span className="min-w-4 rounded bg-foreground/[0.06] px-1 text-center text-[10px] font-medium text-foreground/60">{detail.id}</span>
              <button type="button" className="grid size-6 shrink-0 place-items-center rounded-md hover:bg-foreground/5 hover:text-foreground motion-safe:transition-colors motion-safe:duration-[140ms]" aria-label={t("收起原文", "Hide passage")} onClick={close}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden><path d="M5 5l6 6m0-6-6 6" /></svg>
              </button>
            </figcaption>
            <div className="mt-1.5 mb-2 font-medium text-foreground">{detail.title}</div>
            <blockquote className="border-l-2 border-foreground/10 pl-2.5 text-xs leading-5 text-foreground/65">{passage(detail, current.claim)}</blockquote>
            <div className="mt-3 flex flex-wrap gap-2">
              {detail.href && <a className={cn(action,locale === "zh" && "tracking-[0.04em]","text-foreground ring-1 ring-inset ring-foreground/10")} target="_blank" rel="noreferrer noopener" href={detail.href}>
                <ArrowRightUpLinear size={16} className="text-foreground/45 motion-safe:transition-transform motion-safe:duration-[220ms] motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />{t("打开来源","Open source")}
              </a>}
              <button type="button" className={cn(action,locale === "zh" && "tracking-[0.04em]","text-foreground/65")} onClick={async () => {
                const request = ++copyRequest.current;
                try {
                  if (onCopyQuote) await onCopyQuote(detail.quote!); else await navigator.clipboard.writeText(detail.quote!);
                  if (request === copyRequest.current) setNotice(t("已复制引文","Quote copied"));
                } catch { if (request === copyRequest.current) setNotice(t("复制失败","Copy failed")); }
              }}>
                <span key={notice} aria-hidden className="text-foreground/50 motion-safe:animate-[sd-forge-answer-blur_280ms_ease]">{copied ? <CheckCircleLinear size={16} /> : <CopyLinear size={16} />}</span>
                {t("复制引文","Copy quote")}
              </button>
            </div>
          </figure>
        </div>
      </div>}
      {!framed && notice && <span role="status" className="text-xs">{notice}</span>}
    </div>
    {framed && caption && <footer className="flex min-h-11 items-center gap-3 border-t border-foreground/[0.06] pr-2 pl-5 @max-[400px]:pl-3">
      <span role="status" className="min-w-0 flex-1 truncate text-xs leading-4 text-foreground/50" title={caption.title}>
        <span key={notice || caption.id} className={cn("block truncate",swap)}>{notice || (selected || active
          ? <>{t("引自 ","Quote from ")}<b className="font-medium text-foreground">{domain(caption)}</b></>
          : <>{domain(caption)} · {caption.title}</>)}</span>
      </span>
      {onFollowUp && <button type="button" onClick={() => onFollowUp(caption)} className={cn(action,locale === "zh" && "tracking-[0.04em]","pr-2 pl-2.5 text-foreground ring-1 ring-inset ring-foreground/10")}>
        {t("追问","Follow up")}<ArrowRightLinear size={16} className="text-foreground/45 motion-safe:transition-transform motion-safe:duration-[220ms] motion-safe:group-hover:translate-x-0.5" />
      </button>}
    </footer>}
  </div>;
}

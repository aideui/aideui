"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { StarsLinear, DocumentTextLinear, MagniferLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { Spinner, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ResearchSource = { id: string; title: string; domain?: string; icon?: ReactNode; excerpt?: string; skipped?: boolean; sectionId: string };
export type ResearchSection = {
  id: string; title: string; summary?: string; words?: number; citations?: number; deeper?: boolean;
  /** Already processed sources cited here in addition to this chapter's reading queue. */
  referenceIds?: string[];
  /** Confirmed draft length before the chapter is complete. */
  draftWords?: number;
};
export type DeepResearchProgressProps = {
  sources: ResearchSource[];
  sections: ResearchSection[];
  /** Number of sources already processed, in reading order. */
  completed: number;
  /** Limit the visible queue while sources are being discovered. */
  discovered?: number;
  stopped?: boolean;
  motion?: import("../../../lib/motion").MotionPreference;
  model?: string;
  elapsedSeconds?: number;
  onOpen?: () => void;
  onExplore?: (sectionId: string) => void;
  onStop?: () => void;
  title?: string;
  locale?: AgentLocale;
  className?: string;
};

/** Show how reading a source advances its destination chapter. */
export function DeepResearchProgress({ motion = "auto", sources, sections, completed, discovered, stopped, model, elapsedSeconds, onOpen, onExplore, onStop, title, locale = "zh", className }: DeepResearchProgressProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const count = Math.min(sources.length, Math.max(0, Math.floor(completed) || 0));
  const current = stopped ? undefined : sources[count];
  const visible = sources.slice(0, Number.isFinite(discovered) ? Math.max(count + 1, Math.floor(discovered!)) : sources.length);
  const [selection, select] = useState<string>();
  const selected = Math.max(0,visible.findIndex(source => source.id === selection));
  const [peek, show] = useState<string>();
  const [pinned, pin] = useState<string>();
  const detail = visible.find(source => source.id === (pinned ?? peek));
  const reduced = useReducedMotion(motion);
  const hintId = useId();
  const grid = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLLIElement>(null);
  const to = useRef<HTMLLIElement>(null);
  const [line, setLine] = useState<{ path: string; x: number; y: number; u: number; v: number }>();
  useLayoutEffect(() => {
    const host = grid.current, start = from.current, end = to.current;
    if (!host || !start || !end) { setLine(undefined); return; }
    function draw() {
      const box = host!.getBoundingClientRect(), a = start!.getBoundingClientRect(), b = end!.getBoundingClientRect();
      const listBox = start!.parentElement!.getBoundingClientRect();
      if (b.left < a.right || a.bottom < listBox.top || a.top > listBox.bottom) { setLine(undefined); return; }
      const sx = box.width ? host!.offsetWidth / box.width : 1;
      const sy = box.height ? host!.offsetHeight / box.height : 1;
      const x = (listBox.right - box.left) * sx + 8, u = (b.left - box.left) * sx;
      const y = (Math.min(listBox.bottom - 4, Math.max(listBox.top + 4, a.top + a.height / 2)) - box.top) * sy;
      const v = (b.top - box.top) * sy + 22;
      const mid = (x + u) / 2;
      const radius = Math.min(7, Math.abs(y-v)/2);
      const sign = Math.sign(v-y);
      const path = `M${x} ${y} H${mid-radius} Q${mid} ${y} ${mid} ${y+sign*radius} V${v-sign*radius} Q${mid} ${v} ${mid+radius} ${v} H${u}`;
      setLine(previous => previous?.path === path ? previous : { path, x, y, u, v });
    }
    const list = start.parentElement!;
    if (!list.contains(document.activeElement)) {
      const box = list.getBoundingClientRect(), item = start.getBoundingClientRect();
      if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom;
      if (item.top < box.top) list.scrollTop -= box.top - item.top;
    }
    list.addEventListener("scroll", draw);
    draw();
    const observer = new ResizeObserver(draw);
    host.querySelectorAll("li,ol").forEach(node => observer.observe(node));
    observer.observe(host);
    return () => { list.removeEventListener("scroll", draw); observer.disconnect(); };
  }, [current, sections, sources]);
  const done = count === sources.length;
  const processed = sources.slice(0, count);
  const accepted = processed.filter(source => !source.skipped);
  const skipped = count - accepted.length;
  const report = sections.map(section => {
    const assigned = sources.filter(source => source.sectionId === section.id);
    const read = accepted.filter(source => source.sectionId === section.id);
    const references = accepted.filter(source => source.sectionId === section.id || section.referenceIds?.includes(source.id));
    const ready = read.length > 0 && assigned.every(source => processed.includes(source));
    const length = ready ? section.words ?? section.summary?.length ?? 0 : section.draftWords ?? 0;
    return { ...section, references, read, ready, length };
  });
  const written = report.filter(section => section.ready);
  const words = report.reduce((n, section) => n + section.length, 0);
  const citations = report.reduce((n, section) => n + (section.ready ? section.citations ?? section.references.length : section.read.length), 0);
  const number = (n: number) => <b key={n} className={reduced ? undefined : "motion-safe:animate-[forge-change-in_320ms_ease-out]"}>{n.toLocaleString(locale === "zh" ? "zh-CN" : "en-US")}</b>;
  const check = <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 13l4 4L19 7" /></svg>;
  const spin = <Spinner size={12} className={cn("border-[1.5px] border-fg-grey-200 border-t-foreground [animation-duration:800ms]!", reduced && "animate-none!")}/>;
  const mark = (source: ResearchSource, small = false) => <span key={source.id} aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-[7px] font-semibold uppercase ring-1 ring-background",small ? "size-[18px] rounded-md text-[10px]" : "size-6 text-[13px]", small && !reduced && "motion-safe:animate-[forge-research-cite_520ms_cubic-bezier(.32,.72,.24,1)]",
    source.icon ? "overflow-hidden bg-background text-fg-black ring-fg-grey-200" :
    ["bg-fg-violet-600 text-white","bg-foreground text-background","bg-fg-red-50 text-fg-red-700","bg-fg-grey-100 text-fg-black","bg-fg-cyan-100 text-fg-cyan-800","bg-fg-yellow-100 text-fg-yellow-800"][sources.indexOf(source)%6])}>{source.icon ?? (source.domain || source.title).slice(0,1)}</span>;
  return <section aria-label={title ?? t("深度调研","Deep research")} className={cn("@container w-full max-w-[756px] rounded-2xl bg-background text-xs leading-5 text-fg-grey-700 shadow-lg ring-1 ring-fg-grey-200",className)}>
    <div className="flex min-h-[42px] flex-wrap items-center gap-2 pt-3.5 pl-[18px] pr-3.5">
      <span aria-hidden className="grid size-4 grid-cols-3 gap-[1.5px] p-0.5">{[1,1,1,0,1,0,1,0,1].map((on,i) =>
        <span key={i} className={cn("rounded-[1px]",on ? "bg-foreground" : "bg-fg-grey-300",!reduced && !!current && !!on && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} style={{animationDelay:(i%3 + Math.floor(i/3))*120+"ms"}} />)}</span><span className={cn("text-[13px] font-medium text-fg-black", labelTracking(title ?? t("深度调研","Deep research")))}>{title ?? t("深度调研","Deep research")}</span>
      {model && <span className="hidden h-[22px] max-w-[40%] items-center gap-[5px] rounded-md bg-fg-grey-100 px-1.5 @[420px]:inline-flex"><StarsLinear size={12} className="shrink-0 text-fg-yellow-700"/><span className="truncate">{model}</span></span>}
      <span role="status" className="ml-auto tabular-nums">{stopped && !done ? t("已停止","Stopped") : done ? t("已完成","Complete") :
        elapsedSeconds === undefined ? t("正在阅读","Reading") : Math.floor(elapsedSeconds/60) + ":" + String(elapsedSeconds%60).padStart(2,"0")}
        {current && <span className="sr-only">{current.title} · {sections.find(section => section.id === current.sectionId)?.title}</span>}</span>
      {current && onStop && <button type="button" className={cn(rowAction,"h-7 gap-1.5 rounded-lg px-2.5 text-[13px]", labelTracking(t("停止","Stop")))} onClick={onStop}><span aria-hidden="true" className="inline-block size-2 rounded-[2px] bg-foreground"/>{t("停止","Stop")}</button>}
    </div>
    <div ref={grid} className="relative mx-3.5 mt-3 mb-3.5 grid gap-4 @[550px]:grid-cols-[minmax(0,301fr)_minmax(0,391fr)] @[550px]:gap-9">
      {line && current && <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] size-full text-accent">
        <path d={line.path} fill="none" stroke="currentColor" strokeOpacity=".4"/>
        {!reduced && <path key={current.id} d={line.path} pathLength="100" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" strokeDasharray="12 100" className="motion-safe:animate-[forge-decision-wire_900ms_ease-in-out_infinite]"/>}
        <g fill="var(--background)" stroke="currentColor" strokeWidth="1.5">
          <circle cx={line.x} cy={line.y} r="3.25"/><circle cx={line.u} cy={line.v} r="3.25"/>
        </g>
      </svg>}
      <div className="relative min-w-0 @[550px]:min-h-[168px]">
        <p className={cn("flex h-7 items-center justify-between gap-2 px-1.5 pb-1", labelTracking(t("资料来源","Sources")))}>
          {t("资料来源","Sources")}
          {current && <span className="rounded-[5px] bg-fg-grey-100 px-1.5 text-[11px] leading-[18px] text-fg-black">{t("阅读中","Reading")}</span>}
        </p>
        <ol role="listbox" aria-label={t("资料来源","Sources")} className="max-h-36 overflow-y-auto overscroll-contain [scrollbar-width:thin] @[550px]:absolute @[550px]:inset-x-0 @[550px]:bottom-0 @[550px]:top-7 @[550px]:max-h-none"
          onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) { pin(undefined); show(undefined); } }}
          onKeyDown={e => {
            const options = Array.from(e.currentTarget.querySelectorAll("li"));
            const i = options.findIndex(option => option.contains(e.target as Node));
            if (i < 0) return;
            if (e.key === "Escape") { pin(undefined); show(undefined); e.stopPropagation(); return; }
            if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pin(pinned === sources[i].id ? undefined : sources[i].id); show(undefined); return; }
            const to = e.key === "End" ? visible.length-1 : e.key === "Home" ? 0 : e.key === "ArrowDown" ? i+1 : e.key === "ArrowUp" ? i-1 : undefined;
            if (to !== undefined) {
              e.preventDefault();
              if (options[to]) {
                pin(undefined); select(sources[to].id); show(sources[to].id);
                options[to].focus();
              }
            }
          }}>
          {visible.map((source,index) => <li key={source.id} ref={source === current ? from : undefined} role="option"
            aria-describedby={detail?.id === source.id ? hintId : undefined} aria-selected={source.id === pinned} aria-current={source === current ? "step" : undefined}
            tabIndex={index === Math.min(selected,visible.length-1) ? 0 : -1}
            onFocus={() => { select(source.id); show(source.id); }} onMouseEnter={() => show(source.id)} onMouseLeave={() => show(undefined)}
            onClick={event => { event.currentTarget.focus(); pin(pinned === source.id ? undefined : source.id); show(undefined); }}
            className={cn("flex h-9 cursor-pointer items-center gap-2.5 rounded-lg pl-1.5 pr-2 hover:bg-fg-grey-100 focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-accent", !reduced && "motion-safe:animate-[forge-research-source_380ms_cubic-bezier(.32,.72,.24,1)] motion-safe:transition-colors duration-200",source === current && "bg-fg-grey-50",index >= count && source !== current && "opacity-60")}>
            {mark(source)}
            <span className="min-w-0 flex-1 leading-[15px]"><span className={cn("block truncate text-[13px] text-fg-black", source === current && !reduced && "forge-text-shimmer [animation-duration:2000ms]!")}>{source.title}</span>
              <span className="mt-0.5 block truncate text-[11.5px]">{source.domain}</span></span>
            <span className={cn("grid min-w-3.5 shrink-0 place-items-center text-[11px]", source.skipped && index < count && labelTracking(t("跳过","Skipped")))}>
              {source === current ? <>{spin}<span className="sr-only">{t("阅读中","Reading")}</span></> : index < count ? source.skipped ? t("跳过","Skipped") :
                <span className={cn("text-fg-green-700", !reduced && "motion-safe:animate-[forge-rule-result_360ms_ease-out]")}>{check}<span className="sr-only">{t("已读","Read")}</span></span> :
                <span className="sr-only">{t("未读","Unread")}</span>}
            </span>
          </li>)}
        </ol>
        {detail && <div id={hintId} role="status" className="pointer-events-none relative mx-1 mt-2 z-10 rounded-xl bg-background p-3 shadow-lg ring-1 ring-fg-grey-200 wrap-anywhere @[550px]:absolute @[550px]:m-0 @[550px]:top-6 @[550px]:left-full @[550px]:w-56">
          <strong>{detail.title}</strong> · {detail.domain}<p className="mt-0.5 text-xs leading-[18px]">{detail.excerpt ?? sections.find(section => section.id === detail.sectionId)?.title}</p></div>}
      </div>
      <div className="min-w-0"><p className={cn("flex h-7 items-center gap-1.5 px-1.5 pb-1", labelTracking(t("报告章节","Report")))}><DocumentTextLinear size={14}/>{t("报告章节","Report")}</p>
        <ol className="space-y-1.5">{report.map((section,i) => {
          const writing = current?.sectionId === section.id;
          const canExplore = onExplore && !section.deeper && !section.ready && !stopped && !done;
          return <li key={section.id} ref={writing ? to : undefined} aria-current={writing ? "step" : undefined}
            className={cn("group relative flex min-h-[61px] items-start gap-2.5 rounded-[10px] pl-3 pr-2.5 py-2.5 ring-1 ring-fg-grey-200", !reduced && "motion-safe:transition-[background-color,box-shadow] duration-300",writing && "bg-fg-grey-50 ring-fg-grey-400")}>
            <span className="grid h-5 w-4 shrink-0 place-items-center">{writing ? spin : section.ready ? <span className={cn("grid size-4 place-items-center rounded-full bg-fg-green-100 text-fg-green-700", !reduced && "motion-safe:animate-[forge-rule-result_360ms_ease-out]")}>{check}</span> : <span className="size-3 rounded-full border border-dashed border-fg-grey-400"/>}</span>
            <div className="min-w-0 flex-1">
              <div className={cn("flex gap-1.5 text-[13px] leading-[19px]", canExplore && "pr-6 [@media(hover:hover)]:pr-0 group-hover:pr-6! group-focus-within:pr-6!")}>{i+1}<span title={section.title} className={cn("min-w-0 flex-1 truncate font-medium", labelTracking(section.title), (writing || section.ready) && "text-fg-black")}>{section.title}</span>
                {section.length > 0 && <span key={section.length} className={cn("shrink-0 text-xs leading-[19px] tabular-nums", !reduced && "motion-safe:animate-[forge-change-in_320ms_ease-out]")}>{section.length} {t("字","words")}</span>}
                {canExplore && <button type="button" title={t("深入调研","Dig deeper")} aria-label={t("深入调研","Dig deeper into ") + section.title}
                  className="absolute top-2 right-2 z-[1] grid size-[22px] cursor-pointer place-items-center rounded-md bg-background hover:bg-fg-grey-200 focus-visible:outline-accent motion-safe:transition-colors duration-[160ms] [@media(hover:hover)]:opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => onExplore?.(section.id)}><MagniferLinear size={13}/></button>}
              </div>
              <div className="mt-0.5 flex h-5 items-center gap-2.5"><span title={section.ready ? section.summary : undefined} className={cn("min-w-0 flex-1 truncate text-xs leading-[18px]", writing && !reduced && "forge-text-shimmer [animation-duration:2000ms]!")}>{section.ready ? section.summary || t("已完成","Complete") : writing ? t("撰写中…","Writing…") : t("等待资料","Waiting for sources")}</span>
                {!!section.references.length && <span role="img" aria-label={section.references.length + t(" 个引用来源"," citations")} title={section.references.map(source => source.title).join(t("、", ", "))} className="flex shrink-0 items-center">
                  <span className="flex -space-x-1">{section.references.slice(-3).map(source => mark(source,true))}</span>
                  {section.references.length>3 && <span className="ml-1 text-[11.5px]">+{section.references.length-3}</span>}
                </span>}
                {section.deeper && <span className={cn("shrink-0 text-fg-violet-700", labelTracking(t("深入调研","Deeper")))}>{t("深入调研","Deeper")}</span>}
              </div>
            </div>
          </li>;
        })}</ol>
      </div>
    </div>
    <div className="flex min-h-[52px] flex-wrap items-center gap-x-[18px] gap-y-1.5 border-t border-fg-grey-200 pl-[18px] pr-3.5 py-2 tabular-nums [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5 [&_b]:text-[13px] [&_b]:font-medium [&_b]:text-fg-black">
      <span><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M3 9H21M3 15H21"/></svg><span className={labelTracking(t("来源","Sources"))}>{t("来源","Sources")}</span> {number(accepted.length)}/{visible.length - skipped}</span>
      <span><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M9 4Q2 6 2 15M21 4Q14 6 14 15"/><rect x="2" y="12" width="8" height="8" rx="2"/><rect x="14" y="12" width="8" height="8" rx="2"/></svg><span className={labelTracking(t("引用","Citations"))}>{t("引用","Citations")}</span> {number(citations)}</span>
      <span><svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M3 6H21M3 10H15M3 14H21M3 18H11"/></svg><span className={labelTracking(t("字数","Words"))}>{t("字数","Words")}</span> {number(words)}</span>
      {done && onOpen ? <button type="button" className={cn(rowAction,"ml-auto")} onClick={onOpen}>{t("打开报告","Open report")}</button> :
      <span className="ml-auto flex items-center gap-1.5"><svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" strokeWidth="2">
        <circle cx="8" cy="8" r="6" className="stroke-fg-grey-200" />
        <circle cx="8" cy="8" r="6" transform="rotate(-90 8 8)" stroke="currentColor" strokeLinecap="round" pathLength="100" strokeDasharray={written.length / Math.max(1, sections.length) * 100 + " 100"} className={cn("text-fg-black", !reduced && "motion-safe:transition-[stroke-dasharray] duration-[600ms]")}/>
      </svg>
        <b>{written.length}/{sections.length}</b> {t("章节","sections")}</span>}
    </div>
  </section>;
}

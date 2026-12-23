"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import { FileTextBoldDuotone } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type TimelineEdit = {
  file: string;
  /** Elapsed seconds since the run started, in chronological order. */
  at: number;
  /** Each entry represents one line, without a diff prefix. */
  added: string[];
  removed: string[];
  /** Full counts when added/removed contain only the excerpt shown on hover. */
  lineCounts?: { added: number; removed: number };
  binary?: boolean;
};

export type DiffTimelineProps = {
  edits: TimelineEdit[];
  title?: ReactNode;
  autoPlay?: boolean;
  maxRows?: number;
  durationSeconds?: number;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export function DiffTimeline({ edits, title, autoPlay = false, maxRows = 7, durationSeconds, motion, locale = "zh", className }: DiffTimelineProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const gradient = useId();
  const reduced = useReducedMotion(motion);
  const [position, setPosition] = useState<number>();
  const [preview, setPreview] = useState<number>();
  const [pinned, pin] = useState(false);
  const [marked, mark] = useState<string>();
  const [playing, setPlaying] = useState<boolean>();
  const last = edits.length - 1;
  const cursor = Math.min(position ?? (autoPlay && !reduced ? -1 : last), last);
  const active = Math.min(preview ?? cursor, last);
  const running = (playing ?? (autoPlay && !reduced)) && cursor < last;
  const delay = cursor < 0 ? 460 : Math.min(1250, Math.max(420, ((edits[cursor + 1]?.at ?? 0) - edits[cursor].at) * 60));
  useEffect(() => {
    if (!running || preview !== undefined) return;
    const timer = setTimeout(() => setPosition(cursor + 1), delay);
    return () => clearTimeout(timer);
  }, [running, preview, cursor, delay]);
  if (!edits.length) return <p>{text("暂无编辑记录", "No edits yet")}</p>;
  if (edits.some((edit, i) => !edit.file || (edit.lineCounts && [edit.lineCounts.added, edit.lineCounts.removed].some(n => !Number.isSafeInteger(n) || n < 0)) || !Number.isFinite(edit.at) || edit.at < (edits[i - 1]?.at ?? 0))) {
    return <p role="alert">{text("请检查文件名、行数和编辑时间顺序", "Check file names, line counts and edit order")}</p>;
  }
  function seek(index: number) {
    pin(true);
    setPlaying(false);
    setPreview(undefined);
    setPosition(Math.max(0, Math.min(index, last)));
  }

  const files = new Map<string, { added: number; removed: number; pieces: number[] }>();
  // Use the same scale throughout playback so earlier bars never shrink as new files appear.
  const fileTotals = new Map<string, number>();
  const points = [{ at: 0, added: 0, removed: 0, net: 0 }];
  edits.forEach((edit, i) => {
    const added = edit.binary ? 0 : edit.lineCounts?.added ?? edit.added.length;
    const removed = edit.binary ? 0 : edit.lineCounts?.removed ?? edit.removed.length;
    fileTotals.set(edit.file, (fileTotals.get(edit.file) ?? 0) + added + removed);
    const prev = points[i];
    points.push({ at: edit.at, added: prev.added + added, removed: prev.removed + removed, net: prev.net + added - removed });
    if (i <= active) {
      const row = files.get(edit.file) ?? { added: 0, removed: 0, pieces: [] as number[] };
      row.added += added;
      row.removed += removed;
      row.pieces.push(i);
      files.set(edit.file, row);
    }
  });
  const current = edits[active];
  const total = points[active + 1];
  const end = points[points.length - 1];
  const duration = Math.max(1, end.at, Number.isFinite(durationSeconds) ? durationSeconds! : 0);
  const top = Math.max(end.added, end.removed, 1);
  const bottom = points.reduce((min, p) => Math.min(min, p.net), 0);
  const unit = 10 ** Math.floor(Math.log10((top - bottom) / 4));
  const rawStep = (top - bottom) / 4 / unit;
  const step = Math.max(1, ([1,2,5,10].find(value => value >= rawStep) ?? 10) * unit);
  const min = Math.floor(bottom / step) * step;
  const divisions = Math.max(4, Math.ceil((top - min) / step));
  const compact = (n:number) => n >= 1000 ? (n/1000).toFixed(1)+"k" : n;
  const show = current && (pinned || preview !== undefined);
  const maxFile = Math.max(1, ...fileTotals.values());
  const x = (time: number) => time / duration * 100;
  const y = (count: number) => 100 - (count - min) / (divisions * step) * 100;
  const moving = !reduced && playing !== false && preview === undefined && (playing || autoPlay);
  const chartMotion = moving && "motion-safe:transition-[left,top,clip-path] motion-safe:duration-[420ms] motion-safe:ease-linear";
  const waiting = text("等待首次编辑…", "Waiting for the first edit…");
  const colors = { added: "text-fg-green-500", removed: "text-fg-red", net: "text-fg-grey-500" };
  const series = ["added", "removed", "net"] as const;
  function path(kind: typeof series[number]) {
    // A short ease-in/out ramp after each flat section keeps isolated edits distinct.
    let d = "M0 " + y(0);
    for (let i = 1; i < points.length; i++) {
      const prev = points[i-1];
      const next = points[i];
      const to = x(next.at);
      const width = Math.min(3, to - x(prev.at));
      const mid = to - width / 2;
      d += " H" + (to-width) + " C" + mid + " " + y(prev[kind]) + " " + mid + " " + y(next[kind]) + " " + to + " " + y(next[kind]);
    }
    return d;
  }
  const nearest = (element: HTMLElement, clientX: number) => {
    const box = element.getBoundingClientRect();
    const time = (clientX - box.left) / box.width * duration;
    return edits.reduce((best, edit, i) => Math.abs(edit.at - time) <= Math.abs(edits[best].at - time) ? i : best, 0);
  };
  return <section className={cn("@container relative w-full rounded-[10px] bg-background text-xs leading-4 text-fg-grey-600 shadow-xs ring-1 ring-fg-grey-200",className)}>
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-4 pt-3.5">
      <div aria-hidden className="grid size-4 shrink-0 grid-cols-3 place-items-center text-fg-black">
        {Array.from({length:9},(_,i) => <i key={i} className={cn("size-[3px] rounded-[0.5px] bg-current",i%2 === 1 && "invisible",running && !reduced && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}} />)}
      </div>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-[13px] font-medium leading-[18px] text-fg-black", labelTracking(title ?? text("编辑时间线","Diff timeline")))}>{title ?? text("编辑时间线","Diff timeline")}</p>
        <p role="status" className="truncate">{!current ? waiting : active === last && !show ?
          text("已完成 · "+edits.length+" 次编辑，耗时 ","Done · "+edits.length+" edits in ")+clock(end.at) :
          <span key={active} className={cn(moving && "motion-safe:animate-[forge-ledger-fade_400ms_ease]")}>{running ? text("正在编辑 ","Editing ") : text("已编辑 ","Edited ")}<span className="hidden @[440px]:inline">{current.file.slice(0,current.file.lastIndexOf("/")+1)}</span><span className="text-fg-black">{current.file.split("/").pop()}</span></span>}</p>
      </div>
      <div className="flex w-full items-center gap-1.5 tabular-nums @[440px]:w-auto">
        <span className="rounded-[5px] bg-fg-green-500/10 px-1.5 py-0.5 font-medium text-fg-green-700">+{compact(total.added)}</span>
        <span className="rounded-[5px] bg-fg-red/10 px-1.5 py-0.5 font-medium text-fg-red">−{compact(total.removed)}</span>
        {files.size} {text("个文件", files.size === 1 ? "file" : "files")}
      </div>
    </div>
    <div className="relative mb-0.5 h-[208px] pt-[22px] pr-4 pl-10">
      <div aria-hidden="true" className="absolute top-[22px] left-0 flex h-[156px] w-8 flex-col justify-between text-right text-[11px] leading-none tabular-nums text-fg-grey-600">
        {Array.from({length:divisions+1},(_,i) => <span key={i} className="relative h-0"><span className="absolute right-0 -translate-y-1/2">{compact(min+(divisions-i)*step)}</span></span>)}
      </div>
    <div tabIndex={0} role="slider" aria-label={text("回放编辑", "Scrub edits")} aria-valuemin={active < 0 ? 0 : 1} aria-valuemax={edits.length}
      aria-valuenow={active + 1} aria-valuetext={current ? clock(current.at) + " · " + current.file : waiting}
      onPointerDown={event => {
        if ((event.target as Element).closest("pre")) return;
        if (event.pointerType === "mouse" || !event.isPrimary) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        seek(nearest(event.currentTarget, event.clientX));
      }}
      onPointerMove={event => {
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) seek(nearest(event.currentTarget, event.clientX));
      }}
      onBlur={() => pin(false)}
      onFocus={() => { if (current && !running) pin(true); }}
      onMouseMove={event => setPreview(nearest(event.currentTarget, event.clientX))}
      onMouseLeave={() => setPreview(undefined)}
      onClick={event => seek(nearest(event.currentTarget, event.clientX))}
      onKeyDown={event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        switch (event.key) {
          case "Escape": pin(false); setPreview(undefined); event.stopPropagation(); break;
          case "Home": seek(0); break;
          case "End": seek(last); break;
          case "ArrowUp": case "ArrowRight": seek(active + 1); break;
          case "ArrowDown": case "ArrowLeft": seek(active - 1); break;
          default: return;
        }
        event.preventDefault();
      }}
      className="relative h-[156px] touch-pan-y cursor-crosshair rounded outline-accent focus-visible:outline-2">
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {Array.from({length:divisions+1},(_,i) => <line key={i} x1="0" x2="100" y1={100*i/divisions} y2={100*i/divisions} stroke="currentColor" className={i===divisions ? "text-fg-grey-400" : "text-fg-grey-200"} strokeDasharray={i===divisions ? undefined : "2 4"} vectorEffect="non-scaling-stroke" />)}
      </svg>
      <svg aria-hidden="true" className={cn("absolute inset-0 h-full w-full",chartMotion)} style={{clipPath:"inset(-2px "+(100-x(total.at))+"% -2px 0)"}} viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>{series.slice(0, 2).map(kind =>
          <linearGradient key={kind} className={colors[kind]} id={gradient+kind} x2="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".16"/>
            <stop offset="1" stopColor="currentColor" stopOpacity="0"/>
          </linearGradient>)}</defs>
        {series.map(kind => {
          const d = path(kind);
          return <g key={kind} className={colors[kind]}>
            {kind !== "net" && <path d={d+" V"+y(0)+" H0 Z"} fill={"url(#"+gradient+kind+")"} />}
            <path d={d} fill="none" stroke="currentColor" strokeWidth={kind==="net"?1:1.6} strokeDasharray={kind==="net"?"3 3":undefined} vectorEffect="non-scaling-stroke" />
          </g>;
        })}
      </svg>
      {marked && files.get(marked)?.pieces.map(i => <span key={i} aria-hidden="true" className="absolute inset-y-0 border-l border-dashed border-fg-grey-500" style={{left:x(edits[i].at)+"%"}}/>)}
      {current && (running || show) && <span className={cn("absolute inset-y-0 border-l border-dashed border-fg-grey-400", chartMotion)} style={{ left: x(total.at)+"%" }} />}
      {series.map(kind => <span key={kind} aria-hidden className={cn("absolute size-1.5 -translate-1/2 rounded-full bg-current ring-1 ring-background",chartMotion,colors[kind],kind==="net" && current && "size-1")}
        style={{ left: x(total.at)+"%", top:y(total[kind])+"%" }}>
        {running && !reduced && kind!=="net" && <i className="absolute -inset-1 rounded-full bg-current opacity-35 motion-safe:animate-[forge-burst_1600ms_ease-out_infinite]"/>}
      </span>)}
      {show && <div role="status" className={cn("pointer-events-none absolute -top-2.5 z-10 w-[236px] max-w-full rounded-lg bg-background p-2.5 shadow-lg ring-1 ring-fg-grey-200 wrap-anywhere", !reduced && "motion-safe:animate-[forge-ledger-fade_140ms_ease] motion-safe:transition-[left] motion-safe:duration-[90ms]")}
        style={{left:"clamp(0px, "+x(current.at)+"% - 118px, max(0px, 100% - 236px))"}}>
        <p className="font-medium leading-[18px] text-fg-black">{clock(current.at)} · {current.file}</p>
        <p className="mt-0.5 mb-1 leading-[18px]">{current.binary ? text("二进制文件","Binary file") : "+"+(total.added-points[active].added)+" −"+(total.removed-points[active].removed)}</p>
        {!current.binary && <pre className={cn("max-h-24 overflow-auto whitespace-pre-wrap", pinned && "pointer-events-auto")} onMouseMove={event=>event.stopPropagation()} onClick={event=>event.stopPropagation()}>{current.removed.map((line, i) => <span className="block text-fg-red" key={i}>− {line}</span>)}
          {current.added.map((line, i) => <span className="block text-fg-green-700" key={i}>+ {line}</span>)}</pre>}
      </div>}
    </div>
      <div className="mt-2 flex justify-between text-[11px] tabular-nums">
        {[0,0.25,0.5,0.75,1].map(fraction => <span key={fraction}>{clock(duration*fraction)}</span>)}
      </div>
    </div>
    <ul className="mx-2 overflow-y-auto" style={{height:30*(Number.isFinite(maxRows) ? Math.max(1,Math.floor(maxRows)) : 7)}}>
      {Array.from(files, ([name,counts]) => <li key={name} onMouseEnter={() => mark(name)} onMouseLeave={() => mark(undefined)}
        className={cn(moving && "motion-safe:animate-[forge-fade-up_520ms_cubic-bezier(.22,1,.36,1)]")}>
        <button type="button" onFocus={()=>mark(name)} onBlur={()=>mark(undefined)} onClick={()=>seek(counts.pieces[counts.pieces.length-1])}
          className={cn("grid h-[30px] w-full cursor-pointer grid-cols-[minmax(0,1fr)_26%_auto] items-center gap-2 rounded-[7px] px-2 text-left hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent @[440px]:grid-cols-[minmax(0,1fr)_43.3%_minmax(58px,max-content)]", !reduced && "motion-safe:transition-colors motion-safe:duration-200", current?.file === name && (running || show) && "bg-fg-grey-50")}>
          <span className="flex min-w-0 items-center gap-2.5 text-[12.5px] leading-[18px]" title={name}>
            <FileTextBoldDuotone size={14} className={cn("shrink-0", edits[counts.pieces[0]].binary ? "text-fg-violet-500" : "text-fg-blue-500")} />
            <span className="truncate text-fg-black"><span className="hidden text-fg-grey-600 @[440px]:inline">{name.slice(0,name.lastIndexOf("/")+1)}</span>{name.split("/").pop()}</span>
          </span>
          <span aria-hidden className="flex h-1.5 overflow-hidden rounded-sm">
            {edits[counts.pieces[0]].binary && <span className="size-1.5 shrink-0 rounded-sm bg-fg-grey-500" />}
            <span className={cn("flex h-full origin-left overflow-hidden rounded-sm",moving && "motion-safe:animate-[forge-meter-fill_700ms_cubic-bezier(.22,1,.36,1)] motion-safe:transition-[width] motion-safe:duration-[600ms]")} style={{width:(counts.added+counts.removed)/maxFile*100+"%"}}>
            {counts.pieces.map(i => {
              const plus = points[i+1].added - points[i].added;
              const minus = points[i+1].removed - points[i].removed;
              return <span key={i} className={cn("flex h-full border-r border-background",moving && "motion-safe:animate-[forge-ledger-fade_600ms_cubic-bezier(.22,1,.36,1)]")} style={{flex:plus+minus}}>
                <span className="bg-fg-green-400" style={{flex:plus}}/>
                <span className="bg-fg-red/75" style={{flex:minus}}/>
              </span>;
            })}
            </span>
          </span>
          <span className={cn("text-right font-medium tabular-nums",edits[counts.pieces[0]].binary && labelTracking(text("二进制","binary")))}>{edits[counts.pieces[0]].binary ? text("二进制","binary") : <><span className="text-fg-green-700">+{compact(counts.added)}</span> <span className={counts.removed ? "text-fg-red" : undefined}>−{compact(counts.removed)}</span></>}</span>
        </button>
      </li>)}
    </ul>
    <div className="mt-2 flex min-h-9 flex-wrap items-center gap-x-2 px-4 pt-0.5 pb-2 @[440px]:gap-x-4">
      <span className={cn("flex items-center gap-1.5", labelTracking(text("新增","Added")))}><i className="h-0.5 w-3 bg-fg-green-500"/>{text("新增","Added")}</span>
      <span className={cn("flex items-center gap-1.5", labelTracking(text("删除","Removed")))}><i className="h-0.5 w-3 bg-fg-red"/>{text("删除","Removed")}</span>
      <span className={cn("flex items-center gap-1.5", labelTracking(text("净增","Net")))}><i className="h-px w-3 bg-fg-grey-500"/>{text("净增","Net")} <span className="font-medium tracking-normal text-fg-black">{total.net>=0 ? "+" : ""}{total.net}</span></span>
      {(last>0 || cursor < 0) && <button type="button" className={cn("ml-auto cursor-pointer rounded-md px-1 py-1 text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-accent",locale === "zh" && "tracking-[.04em]",!reduced && "motion-safe:transition-colors motion-safe:duration-200")} onClick={() => {
        if (cursor === last) setPosition(-1);
        pin(false); setPreview(undefined); setPlaying(!running);
      }}>{running ? text("暂停","Pause") : cursor === last ? text("重播","Replay") : text("播放","Play")}</button>}
    </div>
  </section>;
}

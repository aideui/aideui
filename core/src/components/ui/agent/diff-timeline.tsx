"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AgentCard, rowAction } from "../../../internal/agent-kit";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type TimelineEdit = {
  file: string;
  /** Elapsed seconds since the run started, in chronological order. */
  at: number;
  /** Each entry represents one line, without a diff prefix. */
  added: string[];
  removed: string[];
};

export type DiffTimelineProps = {
  edits: TimelineEdit[];
  title?: ReactNode;
  autoPlay?: boolean;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

export function DiffTimeline({ edits, title, autoPlay = false, motion, locale = "zh", className }: DiffTimelineProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const [position, setPosition] = useState<number>();
  const [preview, setPreview] = useState<number>();
  const [playing, setPlaying] = useState<boolean>();
  const last = edits.length - 1;
  const cursor = Math.min(position ?? (autoPlay && !reduced ? 0 : last), last);
  const active = Math.min(preview ?? cursor, last);
  const running = (playing ?? (autoPlay && !reduced)) && cursor < last;
  useEffect(() => {
    if (!running || preview !== undefined) return;
    const timer = setTimeout(() => setPosition(cursor + 1), 1250);
    return () => clearTimeout(timer);
  }, [running, preview, cursor]);
  if (!edits.length) return <p>{text("暂无编辑记录", "No edits yet")}</p>;
  if (edits.some((edit, i) => !edit.file || !Number.isFinite(edit.at) || edit.at < (edits[i - 1]?.at ?? 0))) {
    return <p role="alert">{text("请检查文件名和编辑时间顺序", "Check file names and edit order")}</p>;
  }
  function seek(index: number) {
    setPlaying(false);
    setPreview(undefined);
    setPosition(Math.max(0, Math.min(index, last)));
  }

  const files = new Map<string, { added: number; removed: number }>();
  const points = [{ at: 0, added: 0, removed: 0 }];
  edits.forEach((edit, i) => {
    const added = edit.added.length;
    const removed = edit.removed.length;
    points.push({ at: edit.at, added: points[i].added + added, removed: points[i].removed + removed });
    if (i <= active) {
      const prev = files.get(edit.file);
      files.set(edit.file, { added: (prev?.added ?? 0) + added, removed: (prev?.removed ?? 0) + removed });
    }
  });
  const current = edits[active];
  const total = points[active + 1];
  const end = points[points.length - 1];
  const duration = Math.max(1, end.at);
  const max = Math.max(end.added, end.removed, 1);
  const maxFile = Math.max(1, ...Array.from(files.values(), file => file.added + file.removed));
  const x = (time: number) => time / duration * 100;
  const y = (count: number) => 100 - count / max * 94;
  const nearest = (element: HTMLElement, clientX: number) => {
    const box = element.getBoundingClientRect();
    const time = (clientX - box.left) / box.width * duration;
    return edits.reduce((best, edit, i) => Math.abs(edit.at - time) <= Math.abs(edits[best].at - time) ? i : best, 0);
  };
  return <AgentCard className={cn("w-full", className)} title={title ?? text("编辑时间线", "Diff timeline")}
    subtitle={<span className="wrap-anywhere">{current.file}</span>} action={last > 0 && <button type="button" className={rowAction} onClick={() => {
      if (cursor === last) setPosition(0);
      setPlaying(!running);
    }}>{running ? text("暂停", "Pause") : cursor === last ? text("重播", "Replay") : text("播放", "Play")}</button>}>
    <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums text-fg-grey-700">
      <span className="font-medium text-fg-green-500">+{total.added}</span>
      <span className="font-medium text-fg-red">−{total.removed}</span>
      <span>{files.size} {text("个文件", "files")}</span>
      <span className="ml-auto">{active + 1} / {edits.length}</span>
    </div>
    <div tabIndex={0} role="slider" aria-label={text("回放编辑", "Scrub edits")} aria-valuemin={1} aria-valuemax={edits.length}
      aria-valuenow={active + 1} aria-valuetext={clock(current.at) + " · " + current.file}
      onMouseMove={event => setPreview(nearest(event.currentTarget, event.clientX))}
      onMouseLeave={() => setPreview(undefined)}
      onClick={event => seek(nearest(event.currentTarget, event.clientX))}
      onKeyDown={event => {
        if (event.altKey || event.metaKey || event.ctrlKey) return;
        switch (event.key) {
          case "Home": seek(0); break;
          case "End": seek(last); break;
          case "ArrowUp": case "ArrowRight": seek(active + 1); break;
          case "ArrowDown": case "ArrowLeft": seek(active - 1); break;
          default: return;
        }
        event.preventDefault();
      }}
      className="relative mt-3 h-32 cursor-crosshair rounded outline-accent focus-visible:outline-2">
      <svg aria-hidden="true" className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {[0, 25, 50, 75, 100].map(h => <line key={h} x1="0" x2="100" y1={h} y2={h} stroke="currentColor" className="text-fg-grey-200" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
        {(["added", "removed"] as const).map(kind => {
          const path = points.map(point => x(point.at) + "," + y(point[kind]));
          return <g key={kind} className={kind === "added" ? "text-fg-green-500" : "text-fg-red"} fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points={path.join(" ")} opacity=".16" vectorEffect="non-scaling-stroke" />
            <polyline points={path.slice(0, active + 2).join(" ")} vectorEffect="non-scaling-stroke" />
          </g>;
        })}
      </svg>
      <span className="absolute inset-y-0 border-l border-dashed border-fg-grey-500" style={{ left: x(current.at) + "%" }} />
      {(["added", "removed"] as const).map(kind => <span key={kind} className={cn("absolute size-2 -translate-1/2 rounded-full", kind === "added" ? "bg-fg-green-500" : "bg-fg-red")}
        style={{ left: x(current.at) + "%", top: y(total[kind]) + "%" }} />)}
    </div>
    <div className="my-3 flex justify-between text-xs tabular-nums text-fg-grey-500">
      {[0, 0.25, 0.5, 0.75, 1].map(fraction => <span key={fraction}>{clock(duration * fraction)}</span>)}
    </div>
    <ul className="grid gap-2 text-xs">
      {Array.from(files, ([name, counts]) => <li key={name} className="grid grid-cols-[minmax(0,1fr)_30%_auto] items-center gap-2">
        <span className={cn("truncate", current.file === name ? "font-medium text-fg-black" : "text-fg-grey-700")} title={name}>{name}</span>
        <span className="flex h-1.5 overflow-hidden rounded bg-fg-grey-100">
          <span className="bg-fg-green-500" style={{ width: counts.added / maxFile * 100 + "%" }} />
          <span className="bg-fg-red" style={{ width: counts.removed / maxFile * 100 + "%" }} />
        </span>
        <span className="tabular-nums text-fg-grey-700">+{counts.added} −{counts.removed}</span>
      </li>)}
    </ul>
    <div className="mt-4 rounded-lg bg-fg-grey-50 p-3 text-xs leading-5 wrap-anywhere">
      <p className="mb-1 font-medium text-fg-black">{clock(current.at)} · {current.file}</p>
      <pre className="max-h-40 overflow-auto whitespace-pre-wrap">{current.removed.map((line, i) => <span className="block text-fg-red" key={i}>− {line}</span>)}
        {current.added.map((line, i) => <span className="block text-fg-green-500" key={i}>+ {line}</span>)}</pre>
    </div>
  </AgentCard>;
}

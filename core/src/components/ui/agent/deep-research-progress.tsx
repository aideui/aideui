"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { AgentCard, Spinner, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ResearchSource = { id: string; title: string; domain?: string; sectionId: string };
export type ResearchSection = { id: string; title: string; summary?: string };
export type DeepResearchProgressProps = {
  sources: ResearchSource[];
  sections: ResearchSection[];
  /** Number of sources already processed, in reading order. */
  completed: number;
  stopped?: boolean;
  onStop?: () => void;
  title?: string;
  locale?: AgentLocale;
  className?: string;
};

/** Show how reading a source advances its destination chapter. */
export function DeepResearchProgress({ sources, sections, completed, stopped, onStop, title, locale = "zh", className }: DeepResearchProgressProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const count = Math.min(sources.length, Math.max(0, Math.floor(completed)));
  const current = stopped ? undefined : sources[count];
  const grid = useRef<HTMLDivElement>(null);
  const from = useRef<HTMLLIElement>(null);
  const to = useRef<HTMLLIElement>(null);
  const [line, setLine] = useState("");
  useLayoutEffect(() => {
    const host = grid.current, start = from.current, end = to.current;
    if (!host || !start || !end) { setLine(""); return; }
    function draw() {
      const box = host!.getBoundingClientRect(), a = start!.getBoundingClientRect(), b = end!.getBoundingClientRect();
      const x = a.right - box.left, y = a.top - box.top + a.height / 2;
      const u = b.left - box.left, v = b.top - box.top + b.height / 2;
      const mid = (x + u) / 2;
      setLine(`M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}`);
    }
    draw();
    const observer = new ResizeObserver(draw);
    host.querySelectorAll("li,ol").forEach(node => observer.observe(node));
    observer.observe(host);
    return () => observer.disconnect();
  }, [current, sections, sources]);
  const done = count === sources.length;
  return <AgentCard className={cn("w-full", className)} title={title ?? t("深度调研", "Deep research")}
    subtitle={<span role="status">{stopped && !done ? t("已停止", "Stopped") : done ? t("已完成", "Complete") : t("正在阅读", "Reading")} · {count}/{sources.length}</span>}
    action={current && onStop && <button type="button" className={rowAction} onClick={onStop}>{t("停止", "Stop")}</button>}>
    <div ref={grid} className="relative grid grid-cols-[minmax(0,4fr)_minmax(0,5fr)] gap-6 text-xs leading-5 [overflow-wrap:anywhere]">
      {line && current && <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full text-accent">
        <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray="0 9999" />
      </svg>}
      <div><p className="mb-2 text-fg-grey-700">{t("资料来源", "Sources")}</p>
        <ol className="space-y-1">{sources.map((source, index) =>
          <li key={source.id} ref={source === current ? from : undefined} aria-current={source === current ? "step" : undefined}
            className={cn("flex items-start gap-1.5 rounded-lg p-1.5", source === current ? "bg-accent-soft" : index < count ? "text-fg-black" : "text-fg-grey-700")}>
            <span className="shrink-0 text-fg-grey-700">{index < count ? "✓" : index + 1}</span>
            <span>{source.title}{source.domain && <span className="block text-2xs text-fg-grey-700">{source.domain}</span>}</span>
          </li>)}</ol>
      </div>
      <div><p className="mb-2 text-fg-grey-700">{t("报告章节", "Report")}</p>
        <ol className="space-y-2">{sections.map((section, i) => {
          const assigned = sources.filter(source => source.sectionId === section.id);
          const read = sources.slice(0, count).filter(source => source.sectionId === section.id);
          const writing = current?.sectionId === section.id;
          const ready = assigned.length > 0 && assigned.length === read.length;
          return <li key={section.id} ref={writing ? to : undefined} aria-current={writing ? "step" : undefined}
            className={cn("rounded-xl border p-2", writing ? "border-accent bg-accent-soft" : "border-fg-grey-200")}>
            <div className="font-medium">{i + 1}. {section.title}</div>
            <div className="mt-1 flex flex-wrap items-center gap-1 text-fg-grey-700">
              {writing && <Spinner />}{ready ? section.summary || t("已完成", "Complete") : writing ? t("撰写中", "Writing") : t("等待资料", "Waiting")}
            </div>
            {read.length > 0 && <p className="text-2xs text-fg-grey-700">{t("来源", "Sources")} {read.map(source => sources.indexOf(source) + 1).join(" · ")}</p>}
          </li>;
        })}</ol>
      </div>
    </div>
  </AgentCard>;
}

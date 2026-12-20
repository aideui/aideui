"use client";

import { useState, type ReactNode } from "react";
import { AgentCard, SoftBadge } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type RoadmapTask = {
  id: string;
  label: string;
  /** Inclusive calendar dates, YYYY-MM-DD. */
  start: string;
  due: string;
  /** Expected completion, including any delay beyond the planned end. */
  forecast?: string;
  /** Percentage completed, 0–100. */
  progress: number;
  waitingFor?: string;
  /** IDs of earlier rows. */
  dependsOn?: string[];
  milestones?: string[];
};

export type AgentRoadmapProps = {
  tasks: RoadmapTask[];
  /** Reference date in YYYY-MM-DD format. */
  today: string;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

const dayMs = 86400000;
const rowHeight = 64;

function day(value: string) {
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value ? date.valueOf() / dayMs : NaN;
}

export function AgentRoadmap({ tasks, today, title, locale = "zh", className }: AgentRoadmapProps) {
  const [selected, setSelected] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const now = day(today);
  const indices = new Map(tasks.map((task, index) => [task.id, index]));
  const rows = tasks.map((task, index) => {
    const start = day(task.start);
    const due = day(task.due);
    const finish = day(task.forecast ?? task.due);
    const end = Math.max(due, finish);
    const milestones = [...new Set(task.milestones ?? [])].map(day);
    const parents = (task.dependsOn ?? []).map(id => indices.get(id) ?? -1);
    const invalid = !task.id || !Number.isFinite(start + end) || due < start || finish < start ||
      !Number.isFinite(task.progress) || task.progress < 0 || task.progress > 100 ||
      milestones.some(d => !Number.isFinite(d) || d < start || d > end) ||
      parents.some(i => i < 0 || i >= index) || new Set(parents).size !== parents.length;
    return { ...task, index, start, due, finish, end, milestones, parents, invalid };
  });
  if (!rows.length) return <p>{text("暂无排期", "No tasks scheduled")}</p>;
  if (!Number.isFinite(now) || rows.some(row => row.invalid) || indices.size !== rows.length) {
    return <p role="alert">{text("请检查任务编号、日期、进度及依赖顺序", "Check IDs, dates, progress and dependency order")}</p>;
  }

  const first = Math.min(...rows.map(row => row.start));
  const last = Math.max(...rows.map(row => row.end));
  const days = last - first + 1;
  const step = Math.max(1, Math.ceil(days / 112)) * 7;
  const ticks = Array.from({ length: Math.ceil(days / step) }, (_, i) => first + i * step);
  const position = (d: number) => (d - first) * 100 / days;
  const dateLabel = (d: number) => {
    const date = new Date(d * dayMs);
    return (date.getUTCMonth() + 1) + "/" + date.getUTCDate();
  };
  const active = rows.find(row => row.id === selected) ?? rows.find(row => row.waitingFor) ?? rows[0];
  function reveal(button: HTMLElement, row: typeof rows[number]) {
    setSelected(row.id);
    const viewport = button.closest<HTMLElement>('[role="region"]');
    if (viewport && viewport.scrollWidth > viewport.clientWidth) {
      viewport.scrollLeft = button.clientWidth * position(row.start) / 100;
    }
  }
  const related = (list: typeof rows) => list.map(row => row.label).join(" / ") || text("无", "None");
  return (
    <AgentCard className={cn("w-full min-w-0", className)} title={title ?? text("智能体路线图", "Agent roadmap")}
      subtitle={new Date(first * dayMs).toISOString().slice(0, 10) + " – " + new Date(last * dayMs).toISOString().slice(0, 10)}>
      <div className="overflow-x-auto pb-2 text-xs text-fg-grey-700" role="region" aria-label={text("任务排期", "Task calendar")}>
        <div className="relative mx-4" style={{ minWidth: Math.max(500, ticks.length * 41) }}>
          <div aria-hidden="true" className="relative h-14">
            {ticks.map(d => <span key={d} className="absolute top-1 -translate-x-1/2 tabular-nums" style={{ left: position(d) + "%" }}>{dateLabel(d)}</span>)}
          </div>
          {ticks.map(d => <span aria-hidden="true" key={d} className="absolute top-7 bottom-0 border-l border-dashed border-fg-grey-200" style={{ left: position(d) + "%" }} />)}
          {now >= first && now <= last && <div className="pointer-events-none absolute top-7 bottom-0 border-l border-accent" style={{ left: position(now + 0.5) + "%" }}>
            <span className="absolute -translate-x-1/2 whitespace-nowrap rounded bg-accent px-1 text-white">{dateLabel(now)}</span>
          </div>}
          <svg aria-hidden="true" className="pointer-events-none absolute top-14 left-0 w-full" height={rows.length * rowHeight}
            viewBox={`0 0 100 ${rows.length * rowHeight}`} preserveAspectRatio="none">
            {rows.flatMap(row => row.parents.map(i => {
              const source = rows[i];
              const x = position(source.finish + 1);
              const y = i * rowHeight + 38;
              const target = position(row.start);
              const bottom = row.index * rowHeight + 38;
              const turn = target > x ? (x + target) / 2 : Math.min(100, x + 1);
              return <path key={i + "-" + row.index} d={`M ${x} ${y} H ${turn} V ${bottom} H ${target}`}
                fill="none" vectorEffect="non-scaling-stroke" stroke="currentColor"
                className={row === active || source === active ? "text-accent" : "text-fg-grey-300"} />;
            }))}
          </svg>
          {rows.map(row => {
            const left = position(row.start);
            const width = position(row.due + 1) - left;
            const delay = row.end - row.due;
            return (
              <button type="button" key={row.id} aria-pressed={active === row}
                onMouseEnter={() => setSelected(row.id)} onClick={() => setSelected(row.id)}
                onFocus={event => {
                  if (event.currentTarget.matches(":focus-visible")) reveal(event.currentTarget, row);
                  else setSelected(row.id);
                }}
                onKeyDown={event => {
                  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
                  event.preventDefault();
                  const down = event.key === "ArrowDown";
                  const next = rows[row.index + (down ? 1 : -1)];
                  const button = down ? event.currentTarget.nextElementSibling : event.currentTarget.previousElementSibling;
                  if (next && button instanceof HTMLElement) {
                    button.focus({ preventScroll: true });
                    reveal(button, next);
                  }
                }}
                className="relative block w-full rounded text-left outline-accent focus-visible:outline-2" style={{ height: rowHeight }}>
                <span className="absolute top-0 flex max-w-[48%] items-center gap-1 rounded bg-background pr-1" style={{ left: `min(${left}%, 100% - 11rem)` }}>
                  <span className="truncate font-medium text-fg-black">{row.label}</span>
                  <span className="tabular-nums">{row.progress}%</span>
                  {delay > 0 && <SoftBadge tone="red">+{delay}{text(" 天", "d")}</SoftBadge>}
                  {row.waitingFor && <SoftBadge tone="yellow">{text("等你确认", "Waiting")}</SoftBadge>}
                </span>
                <span className={cn("absolute top-7 h-5 overflow-hidden rounded border bg-fg-grey-50", active === row ? "border-accent" : "border-fg-grey-300")}
                  style={{ left: left + "%", width: width + "%" }}>
                  {row.progress > 0 && <span className="block h-full border-r border-accent bg-accent/20 text-accent/25"
                    style={{ width: row.progress + "%", backgroundImage: "repeating-linear-gradient(135deg, currentColor 0 1px, transparent 1px 5px)" }} />}
                </span>
                {delay > 0 && <span className="absolute top-7 h-5 rounded-r border border-dashed border-fg-red bg-fg-red-50"
                  style={{ left: left + width + "%", width: delay * 100 / days + "%" }} />}
                {row.milestones.map(d => <span key={d} className="absolute top-[34px] size-2 -translate-x-1/2 rotate-45 border border-accent bg-background" style={{ left: position(d + 0.5) + "%" }} />)}
              </button>
            );
          })}
        </div>
      </div>
      <div aria-live="polite" className="mt-2 border-t border-fg-grey-200 pt-3 text-xs leading-5 wrap-anywhere text-fg-grey-700">
        <p className="font-medium text-fg-black">{active.label} · {active.progress}% · {dateLabel(active.start)} – {dateLabel(active.due)}</p>
        {active.finish !== active.due && <p className={active.finish > active.due ? "text-fg-red" : undefined}>{text("预计完成", "Forecast")} {dateLabel(active.finish)}</p>}
        {active.waitingFor && <p>{text("等你确认", "Waiting for")} · {active.waitingFor}</p>}
        {active.milestones.length > 0 && <p>{text("里程碑", "Milestones")} · {active.milestones.map(dateLabel).join("、")}</p>}
        <p>{text("前置任务", "Depends on")} · {related(active.parents.map(i => rows[i]))}</p>
        <p>{text("后续任务", "Required by")} · {related(rows.filter(row => row.parents.includes(active.index)))}</p>
      </div>
    </AgentCard>
  );
}

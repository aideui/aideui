"use client";

import { Fragment, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AgentCard, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type ScheduledTask = {
  id: string;
  label: string;
  detail?: string;
  /** Positive integer usage points. Each five-hour session holds 100 points. */
  usage: number;
};

export type RunAllocation = {
  taskId: string;
  usage: number;
  /** Zero-based session in day order. -1 denotes the backlog. */
  session: number;
};

export type ScheduledRunsProps = {
  days: string[];
  /** Starting hours in local time, in ascending order. */
  hours?: number[];
  tasks: ScheduledTask[];
  /** Initial placement. Remount with a new key for a different task set. */
  initial?: RunAllocation[];
  onChange?: (schedule: RunAllocation[]) => void;
  title?: ReactNode;
  locale?: AgentLocale;
  className?: string;
};

function allocate(tasks: ScheduledTask[], capacity: number) {
  const result: RunAllocation[] = [];
  const available = Array<number>(capacity).fill(100);
  // Keep small tasks together when possible. A large task can span sessions.
  for (const task of tasks) {
    let left = task.usage;
    const fit = available.findIndex(space => space >= left);
    for (let i = Math.max(0, fit); i < capacity && left; i++) {
      const usage = Math.min(available[i], left);
      if (!usage) continue;
      result.push({ taskId: task.id, session: i, usage });
      available[i] -= usage;
      left -= usage;
    }
    if (left) result.push({ taskId: task.id, session: -1, usage: left });
  }
  return result;
}

export function ScheduledRuns({ days, hours = [7, 12, 17], tasks, initial, onChange, title, locale = "zh", className }: ScheduledRunsProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [schedule, setSchedule] = useState<RunAllocation[]>(() => initial ?? tasks.map(task => ({ taskId: task.id, usage: task.usage, session: -1 })));
  const [held, setHeld] = useState<number>();
  const [target, setTarget] = useState(-1);
  const [expanded, setExpanded] = useState<number>();
  const [message, setMessage] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const pendingFocus = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const index = pendingFocus.current;
    if (index === undefined) return;
    pendingFocus.current = undefined;
    board.current?.querySelector<HTMLButtonElement>(`[data-part="${index}"]`)?.focus();
  }, [schedule]);
  const count = days.length * hours.length;
  const names = new Map(tasks.map(task => [task.id, task]));
  const used = Array<number>(count).fill(0);
  const totals = new Map<string, number>();
  for (const part of schedule) {
    if (part.session >= 0 && part.session < count) used[part.session] += part.usage;
    totals.set(part.taskId, (totals.get(part.taskId) ?? 0) + part.usage);
  }
  if (!count || hours.some((hour, i) => !Number.isInteger(hour) || hour < 0 || hour > 19 || (i > 0 && hour < hours[i - 1] + 5)) ||
    names.size !== tasks.length || tasks.some(task => !Number.isSafeInteger(task.usage) || task.usage < 1 || totals.get(task.id) !== task.usage) ||
    schedule.some(part => !names.has(part.taskId) || !Number.isInteger(part.session) || part.session < -1 || part.session >= count ||
      !Number.isInteger(part.usage) || part.usage < 1) || used.some(value => value > 100)) {
    return <p role="alert">{text("请检查任务用量和时段分配", "Check task usage and session allocations")}</p>;
  }
  const label = (slot: number) => slot < 0 ? text("待排期", "Backlog") :
    days[Math.floor(slot / hours.length)] + " " + String(hours[slot % hours.length]).padStart(2, "0") + ":00";
  function commit(next: RunAllocation[], notice: string) {
    setSchedule(next);
    setMessage(notice);
    setHeld(undefined);
    onChange?.(next);
  }
  function drop(slot: number, index = held) {
    if (index === undefined) return;
    const part = schedule[index];
    if (part.session === slot) { setHeld(undefined); setMessage(""); return; }
    if (slot >= 0 && used[slot] + part.usage > 100) {
      setMessage(text("时段额度不足，请换一个时段或自动排期", "Not enough capacity. Choose another session or use Auto."));
      setHeld(undefined);
      return;
    }
    pendingFocus.current = index;
    commit(schedule.map((entry, i) => i === index ? { ...entry, session: slot } : entry), text("已移动到 ", "Moved to ") + label(slot));
  }
  function grab(i: number) {
    setHeld(i);
    setTarget(schedule[i].session);
    setMessage("");
  }
  function key(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing) return;
    const arrows: Record<string, number> = { ArrowLeft: -hours.length, ArrowRight: hours.length, ArrowUp: -1, ArrowDown: 1 };
    if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (event.key === "Enter") setExpanded(expanded === i ? undefined : i);
      else if (held === i) drop(target);
      else grab(i);
    } else if (held === i && event.key === "Escape") {
      event.preventDefault();
      setHeld(undefined);
    } else if (held === i && Object.hasOwn(arrows, event.key)) {
      event.preventDefault();
      const slot = Math.max(-1, Math.min(count - 1, target < 0 && arrows[event.key] > 0 ? 0 : target + arrows[event.key]));
      setTarget(slot);
      board.current?.querySelector(`[data-slot="${slot}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  function cell(slot: number) {
    const selected = held !== undefined && target === slot;
    const full = selected && slot >= 0 && schedule[held].session !== slot && used[slot] + schedule[held].usage > 100;
    return <div key={slot} data-slot={slot} className={cn("flex min-h-28 flex-col gap-1.5 rounded-lg bg-fg-grey-50 p-2",
      selected && "outline outline-2 outline-offset-[-2px]", selected && (full ? "outline-fg-red" : "outline-accent"))}
      onDragOver={event => { if (held !== undefined) { event.preventDefault(); setTarget(slot); } }}
      onDrop={event => { event.preventDefault(); drop(slot); }}>
      {slot >= 0 && <div className="flex items-center gap-2 tabular-nums text-fg-grey-700">
        {label(slot).slice(-5)}
        <span className="h-1 flex-1 overflow-hidden rounded bg-fg-grey-200"><span className="block h-full bg-accent" style={{ width: used[slot] + "%" }} /></span>
        {used[slot]}%
      </div>}
      {schedule.map((part, i) => {
        if (part.session !== slot) return null;
        const task = names.get(part.taskId)!;
        const pieces = schedule.filter(entry => entry.taskId === task.id);
        return <Fragment key={i}><button type="button" data-part={i} draggable aria-pressed={held === i} aria-expanded={expanded === i}
          onDragStart={event => { event.dataTransfer.setData("text/plain", task.id); grab(i); }}
          onDragEnd={() => setHeld(undefined)} onKeyDown={event => key(event, i)}
          onClick={() => setExpanded(expanded === i ? undefined : i)}
          className={cn("cursor-grab rounded-md border bg-background p-2 text-left wrap-anywhere", held === i ? "border-accent" : "border-fg-grey-200")}>
          <span className="flex items-start justify-between gap-1 font-medium text-fg-black">{task.label}<span className="text-fg-grey-700">{part.usage}%</span></span>
          {pieces.length > 1 && <span>{pieces.indexOf(part) + 1} / {pieces.length}</span>}
          {expanded === i && <span className="mt-1 block text-fg-grey-700">{task.detail} · {label(slot)} · {task.usage}%</span>}
        </button>
          {expanded === i && held === undefined && <label className="flex flex-col gap-1">
            {text("移动到", "Move to")}
            <select className="min-w-0 rounded border border-fg-grey-200 bg-background p-1 text-fg-black" value={slot}
              onChange={event => drop(Number(event.target.value), i)}>
              {Array.from({ length: count + 1 }, (_, n) => n - 1).map(destination =>
                <option key={destination} value={destination} disabled={destination >= 0 && destination !== slot && used[destination] + part.usage > 100}>
                  {label(destination)}
                </option>)}
            </select>
          </label>}
        </Fragment>;
      })}
      {held !== undefined && <button type="button" className={rowAction} onClick={() => drop(slot)}>{text("放到这里", "Drop here")}</button>}
    </div>;
  }
  return <AgentCard title={title ?? text("本周排期", "This week")} className={cn("w-full", className)}
    subtitle={text("每个时段 5 小时，额度 100%", "5 hours and 100% capacity per session")}
    action={<button type="button" className={rowAction} onClick={() => {
      const next = allocate(tasks, count);
      setExpanded(undefined);
      commit(next, next.some(part => part.session < 0) ? text("剩余任务保留在待排期区", "Overflow kept in backlog") : text("已自动排期", "Auto scheduled"));
    }}>{text("自动排期", "Auto")}</button>}>
    <p role="status" className="mb-3 text-xs leading-5 text-fg-grey-700">{held !== undefined ? text("目标时段 · ", "Target · ") + label(target) :
      message || text("空格拿起或放下，方向键换时段，回车查看详情，Esc 取消。", "Space to pick up or drop, arrows to move, Enter for details, Esc to cancel.")}</p>
    <div ref={board} className="flex gap-2 overflow-x-auto pb-2 text-xs text-fg-grey-700">
      <div className="flex w-40 shrink-0 flex-col gap-2"><strong>{label(-1)}</strong>{cell(-1)}</div>
      <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(10rem, 1fr))` }}>
        {days.map((day, i) => <strong key={i}>{day}</strong>)}
        {hours.flatMap((_, j) => days.map((_, i) => cell(i * hours.length + j)))}
      </div>
    </div>
  </AgentCard>;
}

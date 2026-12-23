"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { Fragment, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CodeLinear, DocumentTextLinear, StarsLinear, WidgetLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ScheduledTask = {
  id: string;
  label: string;
  detail?: string;
  /** Agent name used to filter the board. */
  agent?: string;
  /** Short metadata such as a file or issue count. */
  stats?: string;
  icon?: ReactNode;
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
  /** Zero-based session starting at the current time marker. */
  currentSession?: number;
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

export function ScheduledRuns({ days, hours = [7, 12, 17], tasks, initial, onChange, title, currentSession, locale = "zh", className }: ScheduledRunsProps) {
  const reduced = useReducedMotion();
  const boardId = useId();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [schedule, setSchedule] = useState<RunAllocation[]>(() => initial ?? tasks.map(task => ({ taskId: task.id, usage: task.usage, session: -1 })));
  const [filter, setFilter] = useState<string>();
  const [manual, setManual] = useState<RunAllocation[]>();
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
  const first = currentSession !== undefined && Number.isInteger(currentSession) && currentSession >= 0 && currentSession < count ? currentSession : 0;
  const past = (slot: number) => slot >= 0 && slot < first;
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
    if (past(slot) || past(part.session)) {
      setHeld(undefined);
      setMessage(text("已结束的时段不可调整", "Past sessions cannot be changed"));
      return;
    }
    if (part.session === slot) { setHeld(undefined); setMessage(""); return; }
    if (slot >= 0 && used[slot] + part.usage > 100) {
      setMessage(text("时段额度不足，请换一个时段或自动排期", "Not enough capacity. Choose another session or use Auto."));
      setHeld(undefined);
      return;
    }
    setManual(undefined);
    pendingFocus.current = index;
    commit(schedule.map((entry, i) => i === index ? { ...entry, session: slot } : entry), text("已移动到 ", "Moved to ") + label(slot));
  }
  function grab(i: number) {
    if (past(schedule[i].session)) {
      setMessage(text("已结束的时段不可调整", "Past sessions cannot be changed"));
      return;
    }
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
    } else if (event.key === "Escape") {
      event.preventDefault();
      if (held === undefined) setExpanded(undefined);
      setHeld(undefined);
      setMessage("");
    } else if (held === i && Object.hasOwn(arrows, event.key)) {
      event.preventDefault();
      const next = target < 0 && arrows[event.key] > 0 ? first : target + arrows[event.key];
      const slot = next < first ? -1 : Math.min(count - 1, next);
      setTarget(slot);
      board.current?.querySelector(`[data-slot="${slot}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }
  const agents = [...new Set(tasks.flatMap(task => task.agent ? [task.agent] : []))];
  const visible = (task: ScheduledTask) => !filter || task.agent === filter;
  const backlog = schedule.filter(part => part.session < 0 && visible(names.get(part.taskId)!)).length;
  const hour = (h: number) => String(h).padStart(2, "0") + ":00";
  const heading = title ?? text("本周排期", "This week");
  const modeClass = cn("flex cursor-pointer items-center gap-1 rounded-md px-2.5 text-[13px] font-medium hover:text-fg-black aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:shadow-sm motion-safe:transition-colors", locale === "zh" && "tracking-[0.04em]");
  function autoSchedule() {
    const fixed = schedule.filter(part => past(part.session));
    const remaining = tasks.map(task => ({
      ...task, usage: task.usage - fixed.reduce((sum, part) => sum + (task.id === part.taskId ? part.usage : 0), 0),
    }));
    const planned = allocate(remaining, count - first).map(part => part.session < 0 ? part : { ...part, session: part.session + first });
    const next = [...fixed, ...planned];
    setManual(manual ?? schedule);
    setFilter(undefined);
    setExpanded(undefined);
    commit(next, next.some(part => part.session < 0) ? text("剩余任务保留在待排期区", "Overflow kept in backlog") : text("已自动排期", "Auto scheduled"));
  }
  function cell(slot: number) {
    const selected = held !== undefined && target === slot;
    const full = selected && slot >= 0 && schedule[held].session !== slot && used[slot] + schedule[held].usage > 100;
    return <div key={slot} data-slot={slot} role="group" aria-label={label(slot)} className={cn(
      "relative flex min-w-0 flex-col rounded-[10px] bg-fg-grey-50 p-1 motion-safe:transition-colors motion-safe:duration-[160ms]",
      slot < 0 ? "min-h-[510px] gap-1 rounded-[14px]" : "min-h-[156px] gap-1 pb-5 ring-1 ring-inset ring-fg-grey-200",
      selected && "outline-2 -outline-offset-2", selected && (full || past(slot) ? "outline-fg-red" : "outline-foreground"))}
      onDragOver={event => { if (held !== undefined) { event.preventDefault(); setTarget(slot); } }}
      onDrop={event => { event.preventDefault(); drop(slot); }}>
      {slot < 0 ? <div className="flex h-[30px] items-center justify-between pr-1.5 pl-2 font-medium">
        <span className={labelTracking(label(-1))}>{label(-1)}</span><span className="min-w-5 rounded-md bg-fg-grey-100 px-[5px] text-center tabular-nums">{backlog}</span>
      </div> : <>
        {currentSession === slot && <span aria-hidden className="pointer-events-none absolute inset-x-0 -top-[3px] z-10 h-[1.5px] bg-fg-red before:absolute before:-top-[3px] before:size-2 before:rounded-full before:bg-fg-red" />}
        <span role="meter" aria-label={label(slot)} aria-valuenow={used[slot]} aria-valuemin={0} aria-valuemax={100}
          title={label(slot) + " · " + used[slot] + "%"} className="absolute inset-x-2 bottom-[9px] h-1 overflow-hidden rounded bg-fg-grey-200">
          <span className="block h-full bg-fg-grey-500 motion-safe:transition-[width] motion-safe:duration-[520ms]" style={{ width: used[slot] + "%" }} />
        </span>
      </>}
      {slot < 0 && !backlog && <p className="m-auto">{text(filter ? "当前筛选下无待排任务" : "已全部排期", filter ? "No matching tasks" : "Everything’s scheduled")}</p>}
      {schedule.map((part, i) => {
        if (part.session !== slot) return null;
        const task = names.get(part.taskId)!;
        if (!visible(task)) return null;
        const pieces = schedule.filter(entry => entry.taskId === task.id);
        const detail = [task.agent, task.detail].filter(Boolean).join(" · ");
        const open = expanded === i;
        const piece = pieces.indexOf(part);
        return <Fragment key={i}><motion.div className="min-w-0"
          layoutId={reduced ? undefined : JSON.stringify([boardId, task.id, piece])}
          transition={{ layout: { duration: manual ? 0.64 : 0.42, ease: [0.32, 0.72, 0.24, 1] } }}>
          <button type="button" data-part={i} draggable={!past(slot)} aria-pressed={held === i} aria-expanded={open}
          aria-describedby={boardId + (past(slot) ? "-past" : "-help")}
          title={[task.label, detail, task.stats, label(slot), part.usage + "%"].filter(Boolean).join(" · ")}
          onDragStart={event => { event.dataTransfer.setData("text/plain", task.id); grab(i); }}
          onDragEnd={() => setHeld(undefined)} onKeyDown={event => key(event, i)}
          onClick={() => setExpanded(open ? undefined : i)}
          className={cn("flex min-h-16 w-full flex-col justify-center gap-0.5 rounded-[7px] bg-background py-[3px] pr-2 pl-1.5 text-left wrap-anywhere shadow-xs ring-1 ring-inset hover:ring-fg-grey-500 focus-visible:outline-2 motion-safe:transition-[opacity,box-shadow] motion-safe:duration-[160ms]",
            past(slot) ? "cursor-pointer opacity-60 hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100" : "cursor-grab active:cursor-grabbing",
            held === i ? "ring-foreground" : "ring-fg-grey-200")}>
          <span className="flex w-full items-center gap-1.5">
            <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-[5px] text-fg-black ring-1 ring-inset ring-fg-grey-200">{task.icon ?? <DocumentTextLinear size={14} />}</span>
            <span className={cn("flex-1 font-medium text-fg-black", labelTracking(task.label), !open && "truncate")}>{task.label}</span>
            {pieces.length > 1 && <span>{piece + 1}/{pieces.length}</span>}
          </span>
          {detail && <span className={cn("w-full pl-6", !open && "truncate")}>{detail}</span>}
          <span className="flex w-full items-center justify-between gap-1 pl-6 tabular-nums">
            <span className={cn(!open && "truncate")}>{task.stats ?? label(slot)}</span>
            <span className="shrink-0 rounded bg-fg-grey-100 px-[5px] text-fg-black">{part.usage}%</span>
          </span>
          {open && <span className="pl-6">{label(slot)} · {text("总用量", "Total")} {task.usage}%</span>}
        </button></motion.div>
          {open && !past(slot) && held === undefined && <label className="flex flex-col gap-1">
            {text("移动到", "Move to")}
            <select className="min-w-0 rounded border border-fg-grey-200 bg-background p-1 text-fg-black" value={slot}
              onChange={event => drop(Number(event.target.value), i)}>
              {Array.from({ length: count + 1 }, (_, n) => n - 1).map(destination =>
                <option key={destination} value={destination} disabled={past(destination) || (destination >= 0 && destination !== slot && used[destination] + part.usage > 100)}>
                  {label(destination)}
                </option>)}
            </select>
          </label>}
        </Fragment>;
      })}
      {held !== undefined && !past(slot) && <button type="button" className={cn("cursor-pointer rounded border border-dashed border-fg-grey-300 bg-background", slot < 0 ? "py-1.5" : "absolute inset-x-1 bottom-0 h-5")} onClick={() => drop(slot)}>{text("放到这里", "Drop here")}</button>}
    </div>;
  }
  return <div className={cn("w-full min-w-0 max-w-[804px] text-[13px] leading-5 text-fg-grey-700", className)}>
    <p hidden id={boardId + "-help"}>{text("回车查看详情，空格拿起或放下，方向键换时段，Esc 取消。", "Enter for details, Space to grab or drop, arrows to move, Esc to cancel.")}</p>
    <p hidden id={boardId + "-past"}>{text("回车查看详情，已结束的时段不可调整。", "Enter for details. Past sessions cannot be changed.")}</p>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-baseline gap-2">
        <strong className={cn("text-[15px] leading-6 font-medium text-fg-black", labelTracking(heading))}>{heading}</strong>
        <span className="text-xs leading-[18px]">{text("每时段 5 小时", "5-hour sessions")}</span>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {!!agents.length && <div role="group" aria-label={text("按智能体筛选", "Filter by agent")} className="flex flex-wrap pl-[9px]">
          {agents.map((agent, i) => {
            const Icon = [StarsLinear, CodeLinear, WidgetLinear][i % 3];
            return <button key={agent} type="button" aria-label={agent} aria-pressed={filter === agent} title={agent}
              style={{ zIndex: agents.length - i }} className="group -ml-[9px] flex h-[26px] cursor-pointer items-center rounded-[7px] bg-background px-[5px] ring-1 ring-inset ring-fg-grey-200 hover:z-10! hover:bg-fg-grey-100 focus-visible:z-10! aria-pressed:z-10! aria-pressed:bg-foreground aria-pressed:text-background motion-safe:transition-colors"
              onClick={() => { setFilter(filter === agent ? undefined : agent); setHeld(undefined); setExpanded(undefined); setMessage(""); }}>
              <Icon size={16} />
              <span className="max-w-0 truncate group-hover:max-w-32 group-hover:pl-1 group-focus-visible:max-w-32 group-focus-visible:pl-1 group-aria-pressed:max-w-32 group-aria-pressed:pl-1 motion-safe:transition-[max-width,padding] motion-safe:duration-[380ms]">{agent}</span>
            </button>;
          })}
        </div>}
        <span className="text-xs leading-[18px]">{tasks.filter(visible).length}{text(" 个任务", " tasks")}</span>
        <div role="group" aria-label={text("排期模式", "Scheduling")} className="flex h-7 rounded-lg bg-fg-grey-100 p-0.5">
          <button type="button" className={modeClass} aria-pressed={!!manual} onClick={autoSchedule}><StarsLinear size={14} />{text("自动排期", "Auto")}</button>
          <button type="button" className={modeClass} aria-pressed={!manual} onClick={() => {
            if (!manual) return;
            setExpanded(undefined);
            setManual(undefined);
            commit(manual, text("已恢复手动排期", "Manual schedule restored"));
          }}>{text("手动", "Manual")}</button>
        </div>
      </div>
    </div>
    <p role="status" className={held !== undefined || message ? "mb-2" : "sr-only"}>{held !== undefined ? text("目标时段 · ", "Target · ") + label(target) :
      message || text("空格拿起或放下，方向键换时段，回车查看详情，Esc 取消。", "Space to pick up or drop, arrows to move, Enter for details, Esc to cancel.")}</p>
    <div ref={board} className="flex items-start gap-3 overflow-x-auto text-xs leading-[18px]">
      <div className="min-w-0 basis-[clamp(160px,28%,220px)] shrink-0">{cell(-1)}</div>
      <div className="grid flex-1 gap-1" style={{ gridTemplateColumns: `34px repeat(${days.length}, minmax(160px, 1fr))` }}>
        <span />
        {days.map((day, i) => <strong className="my-0.5 flex h-[26px] items-center rounded-lg bg-fg-grey-50 px-2 font-medium ring-1 ring-inset ring-fg-grey-200" key={i}>{day}</strong>)}
        {hours.map((h, j) => <Fragment key={h}>
          <span className="pt-1.5 tabular-nums">{hour(h)}</span>
          {days.map((_, i) => cell(i * hours.length + j))}
        </Fragment>)}
      </div>
    </div>
  </div>;
}

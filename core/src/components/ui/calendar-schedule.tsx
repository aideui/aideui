"use client";

import { useRef, useState } from "react";
import { cn } from "../../lib/utils";
import { Avatar } from "./avatar";
import { DAY_NAMES_UPPER, formatHour, isSameDay } from "./calendar-utils";
import type { CalendarEvent } from "./full-calendar";

const tones = {
  blue: "bg-fg-blue-50 text-fg-blue-900 border-fg-blue-400",
  purple: "bg-fg-violet-50 text-fg-violet-900 border-fg-violet-400",
  green: "bg-fg-green-50 text-fg-green-900 border-fg-green-500",
  red: "bg-fg-red-50 text-fg-red-900 border-fg-red-400",
  cyan: "bg-fg-cyan-50 text-fg-cyan-900 border-fg-cyan-500",
  orange: "bg-fg-yellow-50 text-fg-yellow-900 border-fg-yellow-600",
  yellow: "bg-fg-yellow-50 text-fg-yellow-900 border-fg-yellow-500",
  black: "bg-fg-grey-100 text-fg-black border-fg-grey-500",
};

const clock = (minutes: number) => [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, "0")).join(":");
function slot(event: CalendarEvent) {
  const hour = event.hour;
  if (hour == null || !(hour >= 0 && hour < 24)) return null;
  const start = Math.floor(hour) * 60 + Math.min(59, Math.max(0, Math.floor(event.minute ?? 0) || 0));
  const end = Math.min(1440, start + Math.max(1, Math.round(event.durationMinutes ?? 60) || 1));
  return { event, start, end, column: 0, columns: 1 };
}

// Only overlapping events share width. A later group gets the whole column again.
function layout(events: CalendarEvent[]) {
  const slots = events.map(slot).filter(s => s !== null).sort((a,b) => a.start - b.start);
  let group: typeof slots = [];
  let ends: number[] = [];
  for (const item of slots) {
    if (ends.every(end => end <= item.start)) { group = []; ends = []; }
    const free = ends.findIndex(end => end <= item.start);
    item.column = free < 0 ? ends.length : free;
    ends[item.column] = Math.max(item.start + 16, item.end);
    group.push(item);
    for (const other of group) other.columns = ends.length;
  }
  return slots;
}

function Attendees({ event }: { event: CalendarEvent }) {
  const people = event.attendees ?? (event.avatar ? [{ name: "", src: event.avatar }] : []);
  if (!people.length) return null;
  return <div className="flex min-w-0 items-center -space-x-2 [&>img]:size-5 [&>div]:size-5">
    {people.slice(0, 3).map((p,i) => <Avatar key={i} size="xs" src={p.src} alt={p.name} />)}
    {people.length > 3 && <span className="relative inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-background px-0.5 text-[11px] font-medium tabular-nums ring-1 ring-current/15">+{people.length - 3}</span>}
  </div>;
}

function Join({ event, onLeave }: { event: CalendarEvent; onLeave?: () => void }) {
  if (event.onJoin) return <button type="button" aria-label={"加入会议 · " + event.label}
    className="font-medium underline underline-offset-2" onClick={() => { onLeave?.(); event.onJoin?.(); }}>加入会议</button>;
  const url = event.joinUrl;
  if (!url || !/^(https?:\/\/|\/(?!\/)|#)/i.test(url)) return null;
  return <a href={url} aria-label={"加入会议 · " + event.label} className="inline-block font-medium underline underline-offset-2">加入会议</a>;
}

export function CalendarSchedule({ days, now }: {
  days: { date: Date; events: CalendarEvent[] }[];
  now: Date | null;
}) {
  const [selected, select] = useState<number>();
  const panel = useRef<HTMLDialogElement>(null);
  const day = selected == null ? undefined : days[selected];
  function openDay(index: number) {
    select(index);
    if (!panel.current?.open) panel.current?.showModal();
  }
  function closeDay() {
    select(undefined);
    panel.current?.close();
  }
  const columns = days.map(({date, events}) => ({
    date, timed: layout(events), allDay: events.filter(e => !slot(e)), current: !!now && isSameDay(date, now),
  }));
  const currentHour = now && columns.some(c => c.current) ? now.getHours() : 12;
  const timed = columns.flatMap(c => c.timed);
  const first = Math.min(9, currentHour, ...timed.map(s => Math.floor(s.start / 60)));
  const last = Math.max(14, currentHour + 1, ...timed.map(s => Math.ceil(s.end / 60)));
  const hours = Array.from({ length: last - first }, (_, i) => first + i);
  const grid = { gridTemplateColumns: "48px repeat(" + days.length + ",minmax(0,1fr))" };
  const pixels = 2;
  const row = pixels * 60;
  return <>
    <div className="max-h-[530px] overflow-auto scroll-pl-12 scroll-pt-9 text-xs text-fg-black" tabIndex={0} aria-label="日程时间轴"
      onFocusCapture={({ currentTarget, target }) => {
        // Native focus scrolling can leave part of a day behind the pinned hour column.
        if (target === currentTarget || !target.matches(":focus-visible") || currentTarget.scrollWidth <= currentTarget.clientWidth) return;
        const viewport = currentTarget.getBoundingClientRect();
        const item = target.getBoundingClientRect();
        const left = viewport.left + 48;
        const right = viewport.left + currentTarget.clientWidth;
        if (item.right > right) currentTarget.scrollLeft += item.right - right;
        else if (item.left < left) currentTarget.scrollLeft -= left - item.left;
      }}>
      <div style={{ minWidth: days.length > 1 ? 664 : 0 }}>
        <div className="sticky top-0 z-20 grid border-b border-fg-grey-200 bg-background" style={grid}>
          <span className="sticky left-0 bg-background" />
          {columns.map((c,i) => <button key={i} type="button" onClick={() => openDay(i)}
            className={cn("px-0.5 py-2 hover:bg-fg-grey-50", c.current && "font-bold text-fg-blue-800")}>
            {c.date.getDate()} 日 · {DAY_NAMES_UPPER[c.date.getDay()]}
          </button>)}
        </div>
        {columns.some(c => c.allDay.length > 0) && <div className="grid border-b border-fg-grey-100" style={grid}>
          <span className="sticky left-0 z-10 bg-background p-2 text-fg-grey-800">全天</span>
          {columns.map((c,i) => <div key={i} className="space-y-1 p-1">
            {c.allDay.map((event,j) => <button key={j} type="button" onClick={() => openDay(i)}
              className="block w-full truncate rounded bg-fg-grey-100 p-1">{event.label}</button>)}
          </div>)}
        </div>}
        <div className="grid" style={grid}>
          <div className="sticky left-0 z-10 bg-background">
            {hours.map(h => <div key={h} style={{ height: row }} className="pt-1 text-center text-fg-grey-800">{formatHour(h)}</div>)}
          </div>
          {columns.map((c,i) => <div key={i} className="relative border-l border-fg-grey-100">
            {hours.map(h => <div key={h} className="border-b border-fg-grey-100" style={{ height: row }} />)}
            {c.timed.map(({event,start,end,column,columns: count},j) => {
              const span = end - start;
              const range = clock(start) + "–" + clock(end);
              return <div key={j} style={{ top: (start - first * 60) * pixels, height: Math.max(16, span) * pixels - 2,
                left: column * 100 / count + "%", width: 100 / count + "%" }}
                className={cn("absolute flex flex-col gap-1 overflow-hidden rounded-md border-l-2 px-1 py-1.5", tones[event.color])}>
                <button type="button" title={event.label + " " + range} onClick={() => openDay(i)}
                  className="shrink-0 truncate text-left font-medium after:absolute after:inset-0">{event.label}</button>
                {span >= 25 && <span className="truncate text-[11px]">{range}</span>}
                {span >= 52 && <Attendees event={event} />}
                {span >= 40 && count === 1 && <div className="relative mt-auto self-start"><Join event={event} /></div>}
              </div>;
            })}
            {c.current && now && <div aria-label={"当前时间 " + clock(now.getHours() * 60 + now.getMinutes())}
              style={{ top: ((now.getHours() - first) * 60 + now.getMinutes()) * pixels }}
              className="pointer-events-none absolute inset-x-0 border-t border-fg-red before:absolute before:-top-1 before:size-2 before:rounded-full before:bg-fg-red" />}
          </div>)}
        </div>
      </div>
    </div>
    <dialog className="fixed inset-y-0 right-0 left-auto m-0 h-full max-h-full w-80 max-w-full overflow-y-auto bg-background p-5 text-sm text-fg-black backdrop:bg-black/20"
      aria-label="当日日程" ref={panel} onClose={e => { if (!e.currentTarget.open) select(undefined); }}>
      {day && <>
        <header className="mb-5 flex items-center justify-between">
          <strong>{day.date.getMonth()+1} 月 {day.date.getDate()} 日 · {day.events.length} 项</strong>
          <button type="button" className="rounded-lg bg-fg-grey-100 px-3 py-2" onClick={closeDay}>关闭</button>
        </header>
        {!day.events.length && <p>暂无日程</p>}
        {day.events.slice().sort((a,b) => (slot(a)?.start ?? -1) - (slot(b)?.start ?? -1)).map((event,i) => {
          const time = slot(event);
          return <article key={i} className="space-y-2 border-b border-fg-grey-200 py-4 wrap-anywhere">
            <h3 className="font-semibold">{event.label}</h3>
            <p>{time ? clock(time.start) + "–" + clock(time.end) : "全天"}</p>
            <Attendees event={event} />
            {event.attendees && <p>{event.attendees.map(p => p.name).join("、")}</p>}
            <Join event={event} onLeave={closeDay} />
          </article>;
        })}
      </>}
    </dialog>
  </>;
}

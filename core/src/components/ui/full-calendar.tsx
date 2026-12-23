"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { cn } from "../../lib/utils";
import { AltArrowLeftLinear, AltArrowRightLinear, AltArrowDownLinear, PenLinear, MenuDotsBold, CloseCircleLinear } from "../../icons";
import { accentColors, type AccentColor } from "./accent-utils";
import { EventTag, type EventTagColor } from "./event-tag";
import { CalendarSchedule } from "./calendar-schedule";
import { CalendarDayCell } from "./calendar-day-cell";
import { MONTH_NAMES, DAY_NAMES_UPPER, getDaysInMonth, getFirstDayOfMonth, formatHour } from "./calendar-utils";

// ============================================================
// FullCalendar — Figma "Calendar" (node 6377:1696)
//
// Defaults to the compact grid. Schedule mode uses a minute-based timeline.

const BASE_FIRST_HOUR = 6;
const BASE_LAST_HOUR = 14;

const subscribeToHydration = () => () => undefined;
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

export type CalendarView = "month" | "week" | "day";
type ScheduleView = CalendarView | "year";
type ViewOptions =
  | { enableYearView?: false; view?: CalendarView; onViewChange?: (view: CalendarView) => void }
  | { enableYearView: true; view?: ScheduleView; onViewChange?: (view: ScheduleView) => void }
  | { enableYearView?: undefined; view?: ScheduleView; onViewChange?: undefined };

export interface CalendarEvent {
  day: number;
  /** Full year. Defaults to the calendar's source year (`year` prop or the initial year). */
  year?: number;
  /** Zero-based month, same as FullCalendar `month`. Defaults to the source month. */
  month?: number;
  label: string;
  color: EventTagColor;
  avatar?: string;
  /** Local hour 0–23. Omit for an all-day event. */
  hour?: number;
  minute?: number;
  /** Duration within the local day. Defaults to 60. */
  durationMinutes?: number;
  attendees?: { name: string; src?: string }[];
  joinUrl?: string;
  onJoin?: () => void;
}

interface DayBucket {
  all: CalendarEvent[];
  allDay: CalendarEvent[];
  byHour: Map<number, CalendarEvent[]>;
}

const NO_EVENTS: CalendarEvent[] = [];
const EMPTY_BUCKET: DayBucket = { all: [], allDay: [], byHour: new Map() };

const dateKey = (year: number, month: number, day: number) => `${year}-${month}-${day}`;

function eventHour(event: CalendarEvent): number | null {
  const { hour } = event;
  if (typeof hour !== "number" || !Number.isFinite(hour) || hour < 0 || hour >= 24) return null;
  return Math.floor(hour);
}

function indexEvents(events: CalendarEvent[], sourceYear: number, sourceMonth: number) {
  const index = new Map<string, DayBucket>();
  for (const event of events) {
    const year = event.year ?? sourceYear;
    const month = event.month ?? sourceMonth;
    if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) continue;
    if (!Number.isInteger(event.day) || event.day < 1 || event.day > getDaysInMonth(year, month)) continue;
    const key = dateKey(year, month, event.day);
    let bucket = index.get(key);
    if (!bucket) {
      bucket = { all: [], allDay: [], byHour: new Map() };
      index.set(key, bucket);
    }
    bucket.all.push(event);
    const hour = eventHour(event);
    if (hour === null) bucket.allDay.push(event);
    else {
      const hourEvents = bucket.byHour.get(hour);
      if (hourEvents) hourEvents.push(event);
      else bucket.byHour.set(hour, [event]);
    }
  }
  return index;
}

function visibleHours(buckets: DayBucket[]) {
  let first = BASE_FIRST_HOUR;
  let last = BASE_LAST_HOUR;
  for (const bucket of buckets) {
    for (const hour of bucket.byHour.keys()) {
      if (hour < first) first = hour;
      if (hour > last) last = hour;
    }
  }
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}

function formatWeekTitle(start: Date, end: Date) {
  const startText = `${start.getFullYear()}/${start.getMonth() + 1}/${start.getDate()}`;
  if (start.getFullYear() !== end.getFullYear()) {
    return `${startText}–${end.getFullYear()}/${end.getMonth() + 1}/${end.getDate()}`;
  }
  if (start.getMonth() !== end.getMonth()) {
    return `${startText}–${end.getMonth() + 1}/${end.getDate()}`;
  }
  return `${start.getDate()}-${end.getDate()} ${MONTH_NAMES[start.getMonth()]} ${start.getFullYear()}`;
}

function normalizeMonth(year: number, month: number) {
  if (Number.isInteger(month) && month >= 0 && month <= 11) return { year, month };
  const normalized = new Date(year, Math.trunc(month) || 0, 1);
  return { year: normalized.getFullYear(), month: normalized.getMonth() };
}

const barBg: Record<EventTagColor, string> = {
  black: "bg-fg-black",
  purple: "bg-fg-violet",
  blue: "bg-fg-blue",
  green: "bg-fg-green-500",
  red: "bg-fg-red",
  yellow: "bg-fg-yellow",
  cyan: "bg-fg-cyan-500",
  orange: "bg-fg-red",
};

export function FullCalendar({
  view = "month",
  color = "blue",
  year: yearProp,
  month: monthProp,
  day: dayProp,
  events = NO_EVENTS,
  schedule = false,
  weekStartsOn = 0,
  now,
  detailPanel,
  onCloseDetail,
  onViewChange,
  enableYearView,
  onEdit,
  onMore,
  className,
}: ViewOptions & {
  color?: AccentColor;
  /** Shown until the user moves the calendar. */
  year?: number;
  month?: number;
  day?: number;
  events?: CalendarEvent[];
  schedule?: boolean;
  /** First weekday for week, month and year views. Sunday (0) by default. */
  weekStartsOn?: 0 | 1;
  /** Override the local clock for demonstrations and replay. */
  now?: Date;
  /** Floating detail overlay. Pass ReactNode to show, omit to hide. */
  detailPanel?: ReactNode;
  onCloseDetail?: () => void;
  onEdit?: () => void;
  onMore?: () => void;
  className?: string;
}) {
  const accent = accentColors[color];
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!schedule || now) return;
    const timer = setInterval(() => refresh(v => v + 1), 60000);
    return () => clearInterval(timer);
  }, [schedule, now]);
  const today = now ?? (hydrated ? new Date() : null);
  // Implicit defaults stay on the first client date so a page left open across midnight keeps its month.
  const [initialToday] = useState(() => new Date());
  const defaultDate = now ?? (hydrated ? initialToday : null);
  const [cursor, setCursor] = useState<{ year: number; month: number; day: number } | null>(null);
  const [localView, setLocalView] = useState<ScheduleView | null>(null);
  const currentView = onViewChange ? view : localView ?? view;
  const { year: sourceYear, month: sourceMonth } = normalizeMonth(
    yearProp ?? defaultDate?.getFullYear() ?? 2024,
    monthProp ?? defaultDate?.getMonth() ?? 0,
  );
  const yr = cursor?.year ?? sourceYear;
  const mo = cursor?.month ?? sourceMonth;
  const daysInMonth = getDaysInMonth(yr, mo);
  const requestedDay = cursor?.day ?? dayProp ?? defaultDate?.getDate() ?? 1;
  const dy = Math.min(Math.max(Math.trunc(requestedDay) || 1, 1), daysInMonth);

  const eventIndex = useMemo(
    () => indexEvents(events, sourceYear, sourceMonth),
    [events, sourceYear, sourceMonth],
  );
  const bucketFor = (year: number, month: number, day: number) =>
    eventIndex.get(dateKey(year, month, day)) ?? EMPTY_BUCKET;

  const weekdayColumn = (weekday: number) => (weekday - weekStartsOn + 7) % 7;
  const dayNames = [...DAY_NAMES_UPPER.slice(weekStartsOn), ...DAY_NAMES_UPPER.slice(0, weekStartsOn)];
  const firstDay = weekdayColumn(getFirstDayOfMonth(yr, mo));
  const prevMonthDays = getDaysInMonth(yr, mo === 0 ? 11 : mo - 1);
  const isTodayCell = (d: number) =>
    today !== null
    && d === today.getDate()
    && mo === today.getMonth()
    && yr === today.getFullYear();

  const shiftDays = (delta: number) => {
    const nextDate = new Date(yr, mo, dy);
    nextDate.setDate(nextDate.getDate() + delta);
    setCursor({ year: nextDate.getFullYear(), month: nextDate.getMonth(), day: nextDate.getDate() });
  };
  const shiftMonth = (delta: number) => {
    const nextDate = new Date(yr, mo + delta, 1);
    const dim = getDaysInMonth(nextDate.getFullYear(), nextDate.getMonth());
    setCursor({ year: nextDate.getFullYear(), month: nextDate.getMonth(), day: Math.min(dy, dim) });
  };
  const showYear = enableYearView ?? !onViewChange;
  const changeView = (value: ScheduleView) => {
    if (value === "year" && !showYear) return;
    if (!onViewChange) setLocalView(value);
    else if (enableYearView) onViewChange(value);
    else if (value !== "year") onViewChange(value);
  };
  const prev = () => currentView === "year" ? shiftMonth(-12) : currentView === "week" ? shiftDays(-7) : currentView === "day" ? shiftDays(-1) : shiftMonth(-1);
  const next = () => currentView === "year" ? shiftMonth(12) : currentView === "week" ? shiftDays(7) : currentView === "day" ? shiftDays(1) : shiftMonth(1);
  const goToday = () => {
    const localToday = now ?? new Date();
    setCursor({ year: localToday.getFullYear(), month: localToday.getMonth(), day: localToday.getDate() });
  };
  const navUnit = currentView === "year" ? "年" : currentView === "week" ? "周" : currentView === "day" ? "天" : "个月";

  // Week range
  const viewDate = new Date(yr, mo, dy);
  const ws = new Date(viewDate); ws.setDate(viewDate.getDate() - weekdayColumn(viewDate.getDay()));
  const weekDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(ws); d.setDate(ws.getDate() + i); return d; });
  const timeBuckets = currentView === "week"
    ? weekDays.map((d) => bucketFor(d.getFullYear(), d.getMonth(), d.getDate()))
    : currentView === "day" ? [bucketFor(yr, mo, dy)] : [];
  const hours = visibleHours(timeBuckets);
  const hasAllDay = timeBuckets.some((bucket) => bucket.allDay.length > 0);

  // Month grid (42 cells)
  const cells: { day: number; cur: boolean }[] = [];
  for (let i = firstDay - 1; i >= 0; i--) cells.push({ day: prevMonthDays - i, cur: false });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, cur: true });
  while (cells.length < 42) cells.push({ day: cells.length - firstDay - daysInMonth + 1, cur: false });

  const titleText = currentView === "year" ? yr + "年" : currentView === "month"
    ? `${MONTH_NAMES[mo]} ${yr}`
    : currentView === "week"
      ? formatWeekTitle(weekDays[0], weekDays[6])
      : `${dy} ${MONTH_NAMES[mo]} ${yr}`;

  return (
    <div className={cn("bg-background rounded-card outline outline-1 outline-offset-[-1px] outline-fg-grey-200 overflow-hidden relative", className)}>

      {/* ── Top bar ── */}
      <div className="px-4 py-3 border-b border-fg-grey-200 flex flex-wrap items-center gap-3">
        <button type="button" onClick={goToday} className="px-3 py-1.5 rounded-lg outline outline-1 outline-offset-[-1px] outline-fg-grey-200 text-xs font-medium text-fg-grey-700 hover:bg-fg-grey-100 cursor-pointer shrink-0">今天</button>
        <div className={schedule ? "flex min-w-0 max-w-full items-center gap-1" : "flex items-center gap-2"}>
          <button type="button" aria-label={`上一${navUnit}`} onClick={prev} className="p-1 rounded-full outline outline-1 outline-offset-[-1px] outline-fg-grey-200 hover:bg-fg-grey-100 cursor-pointer text-fg-grey-700"><AltArrowLeftLinear size={14} /></button>
          <span role="status" className={cn("text-fg-black text-sm font-medium leading-5 tracking-fg whitespace-nowrap text-center", !schedule && "min-w-28 shrink-0")}>{titleText}</span>
          <button type="button" aria-label={`下一${navUnit}`} onClick={next} className="p-1 rounded-full outline outline-1 outline-offset-[-1px] outline-fg-grey-200 hover:bg-fg-grey-100 cursor-pointer text-fg-grey-700"><AltArrowRightLinear size={14} /></button>
        </div>
        <div className="flex-1" />
        <label className="relative inline-flex items-center">
          <span className="sr-only">日历视图</span>
          <select
            aria-label="日历视图"
            value={currentView}
            onChange={event => changeView(event.target.value as ScheduleView)}
            className="appearance-none rounded-lg bg-background py-1.5 pl-3 pr-7 text-xs font-medium text-fg-grey-900 outline outline-1 outline-offset-[-1px] outline-fg-grey-200"
          >
            {showYear && <option value="year">年</option>}
            <option value="month">月</option>
            <option value="week">周</option>
            <option value="day">日</option>
          </select>
          <span className="pointer-events-none absolute right-2 text-fg-grey-700"><AltArrowDownLinear size={12} /></span>
        </label>
      </div>

      {currentView === "year" && <div className="grid max-h-[530px] gap-3 overflow-y-auto p-3" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,172px),1fr))" }}>
        {MONTH_NAMES.map((name, month) => <button key={name} type="button" aria-label={yr + "年" + name}
          onClick={() => { setCursor({ year: yr, month, day: Math.min(dy, getDaysInMonth(yr, month)) }); changeView("month"); }}
          className="rounded-xl border border-fg-grey-200 p-2 text-xs text-fg-black hover:bg-fg-grey-50">
          <strong>{name}</strong>
          <span className="mt-2 grid grid-cols-7 gap-y-1">
            {dayNames.map(d => <span key={d} className="text-fg-grey-800">{d.slice(-1)}</span>)}
            {Array.from({ length: getDaysInMonth(yr, month) }, (_, i) => <span key={i}
              style={i === 0 ? { gridColumnStart: weekdayColumn(getFirstDayOfMonth(yr, month)) + 1 } : undefined}
              className={cn("rounded", bucketFor(yr, month, i+1).all.length > 0 && "bg-fg-blue-50 font-bold text-fg-blue-800")}>{i+1}</span>)}
          </span>
        </button>)}
      </div>}

      {schedule && (currentView === "week" || currentView === "day") && <CalendarSchedule
        key={currentView + dateKey(yr, mo, dy)} now={today}
        days={timeBuckets.map((bucket, i) => ({ date: currentView === "week" ? weekDays[i] : viewDate, events: bucket.all }))} />}

      {/* ── Month View — uses CalendarDayCell ── */}
      {currentView === "month" && (
        <div className={schedule ? "max-h-[530px] overflow-auto" : "contents"}>
        <div className={cn("grid grid-cols-7", schedule && "min-w-[560px]")}>
          {dayNames.map((d) => (
            <div key={d} className="px-2 py-2 border-b border-fg-grey-200 text-center">
              <span className="text-[10px] font-medium text-fg-grey-700 uppercase tracking-fg">{d}</span>
            </div>
          ))}
          {cells.map((c, i) => {
            const evs = c.cur ? bucketFor(yr, mo, c.day).all.map((e) => ({ label: e.label, color: e.color, avatar: e.avatar })) : [];
            const tod = c.cur && isTodayCell(c.day);
            return (
              <CalendarDayCell
                key={i}
                day={c.day}
                onDayClick={schedule && c.cur ? () => { setCursor({ year: yr, month: mo, day: c.day }); changeView("day"); } : undefined}
                isToday={tod}
                isOtherMonth={!c.cur}
                events={evs}
                maxVisible={2}
                moreAvatar={evs[0]?.avatar}
                className="min-h-20 min-w-0 rounded-none border-0 border-b border-r border-fg-grey-100"
              />
            );
          })}
        </div>
        </div>
      )}

      {/* ── Week View — uses CalendarWeekRow for time rows ── */}
      {!schedule && currentView === "week" && (
        <div className="flex flex-col">
          {/* Day column headers */}
          <div className="grid grid-cols-[56px_repeat(7,1fr)] border-b border-fg-grey-200">
            <div />
            {weekDays.map((d, i) => {
              const isT = today !== null && d.toDateString() === today.toDateString();
              return (
                <div key={i} className="px-1 py-2 text-center border-l border-fg-grey-100">
                  <span className={cn("text-sm font-medium", isT ? accent.text : "text-fg-black")}>{d.getDate()}</span>
                  <br />
                  <span className={cn("text-[10px] uppercase", isT ? accent.text : "text-fg-grey-500")}>{dayNames[i]}</span>
                </div>
              );
            })}
          </div>
          {hasAllDay && (
            <div className="grid grid-cols-[56px_repeat(7,1fr)] min-h-11 border-b border-fg-grey-100">
              <div className="px-1 py-1 text-right text-[10px] text-fg-grey-700 font-medium">全天</div>
              {timeBuckets.map((bucket, di) => (
                <div key={di} className="border-l border-fg-grey-100 px-0.5 py-0.5 flex flex-col gap-0.5">
                  {bucket.allDay.map((ev, j) => (
                    <EventTag key={j} label={ev.label} color={ev.color} avatar={ev.avatar} size="sm" variant="solid" />
                  ))}
                </div>
              ))}
            </div>
          )}
          {/* Time rows — 7-column grid, events placed by exact local date + hour */}
          {hours.map((h) => (
            <div key={h} className="grid grid-cols-[56px_repeat(7,1fr)] min-h-11 border-b border-fg-grey-100">
              <div className="px-1 py-1 text-right text-[10px] text-fg-grey-700 font-medium">{formatHour(h)}</div>
              {timeBuckets.map((bucket, di) => {
                const cellEvs = bucket.byHour.get(h) ?? [];
                return (
                  <div key={di} className="border-l border-fg-grey-100 px-0.5 py-0.5 flex flex-col gap-0.5">
                    {cellEvs.map((ev, j) => (
                      <EventTag key={j} label={ev.label} color={ev.color} avatar={ev.avatar} size="sm" variant="solid" />
                    ))}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* ── Day View ── */}
      {!schedule && currentView === "day" && (
        <div>
          {[
            ...(hasAllDay ? [{ key: "all-day", label: "全天", items: timeBuckets[0].allDay }] : []),
            ...hours.map((h) => ({ key: String(h), label: formatHour(h), items: timeBuckets[0].byHour.get(h) ?? [] })),
          ].map((row) => (
            <div key={row.key} className="flex min-h-11 border-b border-fg-grey-100">
              <div className="w-14 px-1 py-1 text-right text-[10px] text-fg-grey-700 font-medium shrink-0">{row.label}</div>
              <div className="flex-1 border-l border-fg-grey-100 flex flex-col gap-1 py-0.5">
                {row.items.map((ev, j) => (
                  <div key={j} className={cn("h-7 rounded-lg flex items-center px-3 gap-2", barBg[ev.color])}>
                    {ev.avatar && <img src={ev.avatar} alt="" className="w-4 h-4 rounded-full border border-white/50 object-cover" />}
                    <span className={cn("text-xs font-medium truncate", ev.color === "yellow" ? "text-fg-black" : "text-white")}>{ev.label}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Detail floating overlay ── */}
      {detailPanel && (
        <div className="absolute right-4 top-14 w-72 max-w-[calc(100%-2rem)] bg-background rounded-2xl shadow-[0px_4px_30px_0px_rgba(77,84,100,0.12)] outline outline-1 outline-offset-[-1px] outline-fg-grey-200 overflow-y-auto max-h-[calc(100%-70px)] z-30">
          <div className="flex items-center justify-end gap-1 px-4 pt-3">
            {onEdit && <button type="button" aria-label="编辑日程" onClick={onEdit} className="w-5 h-5 flex items-center justify-center text-fg-grey-700 hover:text-fg-black cursor-pointer"><PenLinear size={14} /></button>}
            {onMore && <button type="button" aria-label="更多操作" onClick={onMore} className="w-5 h-5 flex items-center justify-center text-fg-grey-700 hover:text-fg-black cursor-pointer"><MenuDotsBold size={14} /></button>}
            {onCloseDetail && <button type="button" aria-label="关闭详情" onClick={onCloseDetail} className="w-5 h-5 flex items-center justify-center text-fg-grey-700 hover:text-fg-black cursor-pointer"><CloseCircleLinear size={14} /></button>}
          </div>
          {detailPanel}
        </div>
      )}
    </div>
  );
}

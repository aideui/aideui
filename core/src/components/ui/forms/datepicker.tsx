"use client";

import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { useCallback, useState, useRef, useEffect, useId, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useInheritedDisabled } from "../../../internal/disabled-scope";
import { formatAgentDate, parseAgentDate, useAgentControl } from "../../../lib/agent-control";
import { cn } from "../../../lib/utils";
import {
  CalendarLinear,
  AltArrowLeftLinear,
  AltArrowRightLinear,
  AltArrowDownLinear,
  CheckCircleLinear,
} from "../../../icons";
import { comparisonDates, periodPresets, PeriodActions, type PeriodComparison } from "./period-controls";
import { formAccents, type FormAccentColor } from "./form-utils";

const rangeStyles: Record<FormAccentColor, { bg: string; text: string }> = {
  purple: { bg: "bg-fg-violet-100", text: "text-fg-violet" },
  blue: { bg: "bg-fg-blue-100", text: "text-fg-blue" },
  black: { bg: "bg-fg-grey-200", text: "text-fg-black" },
};

export type DatepickerState = "idle" | "focus" | "filled" | "disabled" | "error";
export type DatepickerShape = "rounded" | "pill";
export type DatepickerColor = FormAccentColor;
export type DatepickerMode = "single" | "range";

const DAYS = ["日", "一", "二", "三", "四", "五", "六"];
const MONTHS = [
  "1月", "2月", "3月", "4月", "5月", "6月",
  "7月", "8月", "9月", "10月", "11月", "12月",
];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

function isSameDay(a: Date, b: Date) {
  return a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
}

function toDateNum(d: Date) {
  return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
}

function formatDate(d: Date, locale: "zh" | "en" = "zh") {
  return new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", { year: "numeric", month: "short", day: "numeric" }).format(d);
}

export function Datepicker({
  value,
  rangeStart,
  rangeEnd,
  locale = "zh",
  placeholder = locale === "zh" ? "选择日期" : "Select date",
  confirmSelection: requireConfirmation = false,
  disabledDate,
  weekStartsOn = locale === "zh" ? 1 : 0,
  periodComparison,
  onComparisonChange,
  rangeLabels,
  inline = false,
  calendarOnly = false,
  minDate,
  maxDate,
  state: ownState = "idle",
  shape = "rounded",
  color = "blue",
  mode = "single",
  label,
  onChange,
  onRangeChange,
  className,
}: {
  value?: Date;
  locale?: "zh" | "en";
  /** Keep the range in a draft until the user applies it. */
  confirmSelection?: boolean;
  /** Disable individual dates in addition to the inclusive bounds. */
  disabledDate?: (date: Date) => boolean;
  weekStartsOn?: 0 | 1;
  /** Enable two months, presets and an explicit Apply step for ranges. */
  periodComparison?: PeriodComparison;
  onComparisonChange?: (mode: PeriodComparison, dates: { start: Date; end: Date } | null) => void;
  /** Optional separate start/end triggers. */
  rangeLabels?: [string, string];
  inline?: boolean;
  /** Render only the calendar panel (no field), to embed it in your own layout. */
  calendarOnly?: boolean;
  minDate?: Date;
  maxDate?: Date;
  rangeStart?: Date;
  rangeEnd?: Date;
  placeholder?: string;
  state?: DatepickerState;
  shape?: DatepickerShape;
  color?: DatepickerColor;
  mode?: DatepickerMode;
  label?: string;
  onChange?: (date: Date) => void;
  onRangeChange?: (start: Date, end: Date | null) => void;
  className?: string;
}) {
  const periods = mode === "range" && periodComparison !== undefined;
  const confirmSelection = requireConfirmation || periods;
  const [comparison, setComparison] = useState<PeriodComparison>(periodComparison ?? "off");
  const [lastComparison, setLastComparison] = useState(periodComparison);
  if (periodComparison !== lastComparison) {
    setLastComparison(periodComparison);
    setComparison(periodComparison ?? "off");
  }
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"calendar" | "months" | "years">("calendar");
  const initDate = value ?? rangeStart ?? new Date();
  const [viewYear, setViewYear] = useState(initDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initDate.getMonth());
  const [pickingEnd, setPickingEnd] = useState(false);
  const [draft, setDraft] = useState<{ start?: Date; end?: Date }>({ start: rangeStart, end: rangeEnd });
  const externalKey = `${value?.getTime() ?? ""}/${rangeStart?.getTime() ?? ""}/${rangeEnd?.getTime() ?? ""}`;
  const [syncedKey, setSyncedKey] = useState(externalKey);
  const [expectedRangeKey, setExpectedRangeKey] = useState<string | null>(null);
  const [hoverDate, setHoverDate] = useState<Date | undefined>();
  const [focusedDate, setFocusedDate] = useState(initDate);
  const focusRequested = useRef(false);
  if (syncedKey !== externalKey) {
    setSyncedKey(externalKey);
    setExpectedRangeKey(null);
    setDraft({ start: rangeStart, end: rangeEnd });
    // Echoing our own range callback must preserve the next endpoint and focus.
    // A different value is an external reset and starts a new selection.
    if (externalKey !== expectedRangeKey) {
      setPickingEnd(false);
      setHoverDate(undefined);
      const next = value ?? rangeStart;
      if (next) { setViewYear(next.getFullYear()); setViewMonth(next.getMonth()); setFocusedDate(next); }
    }
  }
  const pickedStart = confirmSelection ? draft.start : rangeStart;
  const pickedEnd = confirmSelection ? draft.end : rangeEnd;
  const visible = inline || open;
  const days = locale === "en" ? ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] : DAYS;
  const months = locale === "en" ? Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat("en", { month: "long" }).format(new Date(2026, i, 1))) : MONTHS;
  const blocked = (date: Date) => Boolean(minDate && toDateNum(date) < toDateNum(minDate) || maxDate && toDateNum(date) > toDateNum(maxDate) || disabledDate?.(date));
  const triggerRef = useRef<HTMLButtonElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const closePopup = useCallback(() => { setOpen(false); setPickingEnd(false); setView("calendar"); }, []);
  const triggerId = useId();
  const dialogId = useId();
  const accent = formAccents[color];
  const range = rangeStyles[color];

  const isDisabled = useInheritedDisabled(ownState === "disabled");
  // Disabling closes an open calendar for good; enabling again leaves it closed.
  if (isDisabled && open) { setOpen(false); setPickingEnd(false); setView("calendar"); }
  const state: DatepickerState = isDisabled ? "disabled" : ownState;
  const isError = state === "error";
  // Dates the calendar would grey out are refused, so the agent cannot pick what the user could not.
  const agentDay = (text: unknown) => {
    const date = parseAgentDate(String(text ?? ""), "YYYY-MM-DD");
    return date && !blocked(date) ? date : null;
  };
  useAgentControl(calendarOnly ? panelRef : anchorRef, {
    kind: mode === "range" ? "daterange" : "date",
    format: "YYYY-MM-DD",
    label: label ?? placeholder,
    value: mode === "range" ? (rangeStart ? [formatAgentDate(rangeStart, "YYYY-MM-DD")!, formatAgentDate(rangeEnd, "YYYY-MM-DD") ?? ""] : null) : formatAgentDate(value, "YYYY-MM-DD"),
    min: formatAgentDate(minDate, "YYYY-MM-DD") ?? undefined,
    max: formatAgentDate(maxDate, "YYYY-MM-DD") ?? undefined,
    disabled: isDisabled,
    clearable: false,
    set: (next) => {
      if (mode === "single") {
        const date = agentDay(Array.isArray(next) ? next[0] : next);
        if (date) onChange?.(date);
        return;
      }
      const [startText, endText] = Array.isArray(next) ? next : String(next).split(/\s*(?:~|至|到|—|,)\s*/);
      const start = agentDay(startText);
      const end = agentDay(endText);
      if (start && end && start <= end) onRangeChange?.(start, end);
    },
  });
  const isFocus = state === "focus" || open;
  const hasValue = mode === "single" ? !!value : !!(rangeStart && rangeEnd);
  const isFilled = state === "filled" || (hasValue && !open);
  const shapeClass = shape === "pill" ? "rounded-full" : "rounded-xl";


  useEffect(() => {
    if (!focusRequested.current) return;
    focusRequested.current = false;
    (panelRef.current ?? ref.current)?.querySelector<HTMLButtonElement>(`[data-date="${toDateNum(focusedDate)}"]`)?.focus();
  }, [focusedDate, viewMonth, viewYear]);
  function toggleOpen() {
    if (!open) {
      setView("calendar");
      setComparison(periodComparison ?? "off");
      const date = value ?? rangeStart ?? minDate ?? new Date();
      setViewYear(date.getFullYear());
      setViewMonth(date.getMonth());
      setFocusedDate(date);
      setDraft({ start: rangeStart, end: rangeEnd });
      setPickingEnd(false);
      setHoverDate(undefined);
    }
    setOpen(!open);
  }
  function dayKey(event: ReactKeyboardEvent<HTMLButtonElement>, date: Date) {
    const offset = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key];
    if (offset === undefined && !["Home", "End", "PageUp", "PageDown"].includes(event.key)) return;
    event.preventDefault();
    const next = new Date(date);
    if (offset !== undefined) next.setDate(next.getDate() + offset);
    else if (event.key === "Home") next.setDate(1);
    else if (event.key === "End") next.setDate(getDaysInMonth(next.getFullYear(), next.getMonth()));
    else { const day = next.getDate(); next.setDate(1); next.setMonth(next.getMonth() + (event.key === "PageDown" ? 1 : -1)); next.setDate(Math.min(day, getDaysInMonth(next.getFullYear(), next.getMonth()))); }
    const direction = event.key === "Home" ? 1 : event.key === "End" ? -1 : next < date ? -1 : 1;
    // Skip excluded days without trapping the keyboard on either side of a weekend.
    for (let i = 0; i < 366 && blocked(next); i++) {
      if ((direction < 0 && minDate && toDateNum(next) < toDateNum(minDate)) ||
          (direction > 0 && maxDate && toDateNum(next) > toDateNum(maxDate))) return;
      next.setDate(next.getDate() + direction);
    }
    if (blocked(next)) return;
    const delta = (next.getFullYear() - viewYear) * 12 + next.getMonth() - viewMonth;
    if (delta < 0 || delta > (periods ? 1 : 0)) {
      const first = new Date(next.getFullYear(), next.getMonth() - (periods && delta > 1 ? 1 : 0), 1);
      setViewYear(first.getFullYear());
      setViewMonth(first.getMonth());
    }
    setFocusedDate(next);
    focusRequested.current = true;
    if (pickingEnd) setHoverDate(next);
  }

  const wrapperClass = cn(
    "flex items-center gap-1 px-4 py-3 outline outline-1 outline-offset-[-1px] transition-all cursor-pointer",
    shapeClass,
    isError && "bg-fg-red-100 outline-fg-red",
    isDisabled && "bg-fg-grey-200 outline-fg-grey-200 cursor-not-allowed",
    isFocus && !isError && !isDisabled && `bg-transparent ${accent.outline}`,
    isFilled && !isFocus && !isError && !isDisabled && "bg-background outline-fg-grey-200",
    !isError && !isDisabled && !isFocus && !isFilled && "bg-background outline-fg-grey-200",
    className,
  );

  const today = new Date();
  function prevMonth() {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  }

  function handleDayClick(date: Date) {
    if (isDisabled || blocked(date)) return;
    setFocusedDate(date); setHoverDate(undefined);
    if (mode === "single") { onChange?.(date); if (!inline) { setOpen(false); triggerRef.current?.focus(); } return; }
    if (!pickingEnd || !pickedStart) {
      if (confirmSelection) setDraft({ start: date }); else {
        setExpectedRangeKey(`${value?.getTime() ?? ""}/${date.getTime()}/`);
        onRangeChange?.(date, null);
      }
      setPickingEnd(true);
    } else {
      const [start, end] = toDateNum(date) >= toDateNum(pickedStart) ? [pickedStart, date] : [date, pickedStart];
      if (confirmSelection) setDraft({ start, end }); else {
        setExpectedRangeKey(`${value?.getTime() ?? ""}/${start.getTime()}/${end.getTime()}`);
        onRangeChange?.(start, end);
      }
      setPickingEnd(false);
      if (!confirmSelection && !inline) { setOpen(false); triggerRef.current?.focus(); }
    }
  }

  // Display text
  let displayText = placeholder;
  if (mode === "single" && value) {
    displayText = formatDate(value, locale);
  } else if (mode === "range" && rangeStart) {
    displayText = rangeEnd
      ? `${formatDate(rangeStart, locale)} — ${formatDate(rangeEnd, locale)}`
      : `${formatDate(rangeStart, locale)} — ...`;
  }

  function renderMonth(viewYear: number, viewMonth: number) {
    const daysInMonth = getDaysInMonth(viewYear, viewMonth);
    const focusInMonth = focusedDate.getMonth() === viewMonth && focusedDate.getFullYear() === viewYear && !blocked(focusedDate);
    const tabDay = focusInMonth ? focusedDate.getDate() : Array.from({ length: daysInMonth }, (_, index) => index + 1).find(day => !blocked(new Date(viewYear, viewMonth, day)));
    const firstDay = (getFirstDayOfMonth(viewYear, viewMonth) + 7 - weekStartsOn) % 7;

    // Build column-based calendar
    const totalSlots = firstDay + daysInMonth;
    const rows = Math.ceil(totalSlots / 7);
    const columns: (number | null)[][] = Array.from({ length: 7 }, () => []);
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 7; col++) {
        const index = row * 7 + col;
        const day = index - firstDay + 1;
        columns[col].push(day >= 1 && day <= daysInMonth ? day : null);
      }
    }

    function getDayState(day: number) {
      const date = new Date(viewYear, viewMonth, day);
      const num = toDateNum(date);

      const isSelectedSingle = mode === "single" && value && isSameDay(date, value);
      const previewEnd = pickedEnd ?? (pickingEnd ? hoverDate : undefined);
      const low = pickedStart && previewEnd ? Math.min(toDateNum(pickedStart), toDateNum(previewEnd)) : undefined;
      const high = pickedStart && previewEnd ? Math.max(toDateNum(pickedStart), toDateNum(previewEnd)) : undefined;
      const isRangeStart = mode === "range" && pickedStart && isSameDay(date, pickedStart);
      const isRangeEnd = mode === "range" && previewEnd && isSameDay(date, previewEnd);
      const isInRange = mode === "range" && low !== undefined && high !== undefined && num > low && num < high;
      const isToday = isSameDay(date, today) && !isSelectedSingle && !isRangeStart && !isRangeEnd;

      return { isSelectedSingle, isRangeStart, isRangeEnd, isInRange, isToday };
    }
    return (
      <div className={cn("flex justify-between", periods ? "p-2" : "p-4")} onPointerLeave={() => setHoverDate(undefined)}>
        {columns.map((col, colIndex) => (
          <div key={colIndex} className={cn("flex flex-col", periods ? "flex-1 items-center gap-1" : "gap-4")}>
            <div className="w-8 h-8 p-0.5 rounded-lg flex flex-col justify-center items-center">
              <span className="text-fg-grey-700 text-sm font-medium leading-5 tracking-fg">{days[(colIndex + weekStartsOn) % 7]}</span>
            </div>

            {col.map((day, rowIndex) => {
              if (day === null) {
                return <div key={`empty-${rowIndex}`} className="w-8 h-8 p-0.5 opacity-0"><span className="text-sm">&nbsp;</span></div>;
              }

              const { isSelectedSingle, isRangeStart, isRangeEnd, isInRange, isToday } = getDayState(day);
              const isEndpoint = isSelectedSingle || isRangeStart || isRangeEnd;

              return (
                <button
                  key={day}
                  type="button"
                  aria-label={formatDate(new Date(viewYear, viewMonth, day), locale)}
                  data-date={toDateNum(new Date(viewYear, viewMonth, day))}
                  tabIndex={day === tabDay ? 0 : -1}
                  disabled={isDisabled || blocked(new Date(viewYear, viewMonth, day))}
                  onKeyDown={event => dayKey(event, new Date(viewYear, viewMonth, day))}
                  onPointerEnter={() => pickingEnd && setHoverDate(new Date(viewYear, viewMonth, day))}
                  aria-current={isSameDay(today, new Date(viewYear, viewMonth, day)) ? "date" : undefined}
                  data-in-range={isInRange || undefined}
                  aria-pressed={!!isEndpoint}
                  onClick={() => handleDayClick(new Date(viewYear, viewMonth, day))}
                  className={cn(
                    "w-8 h-8 p-0.5 flex flex-col justify-center items-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed",
                    periods && "w-full",
                    isEndpoint && (color === "black" ? "bg-fg-black-500" : accent.bg),
                    isEndpoint && (periods ? "rounded-md" : "rounded-full"),
                    isInRange && range.bg,
                    isInRange && !periods && "rounded-full",
                    isToday && `rounded-lg outline outline-1 ${accent.outline}`,
                    !isEndpoint && !isInRange && !isToday && "rounded-lg hover:bg-fg-grey-100",
                  )}
                >
                  <span
                    className={cn(
                      "text-sm font-medium leading-5 tracking-fg",
                      isEndpoint && (color === "black" ? "text-background" : "text-white"),
                      isInRange && (periods ? "text-fg-black" : range.text),
                      isToday && !isInRange && accent.text,
                      !isEndpoint && !isInRange && !isToday && "text-fg-grey-700",
                    )}
                  >
                    {day}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }

  const second = new Date(viewYear, viewMonth + 1, 1);
  const en = locale === "en";
  function cancelPeriod() {
    setDraft({ start: rangeStart, end: rangeEnd });
    setComparison(periodComparison ?? "off");
    closePopup();
    triggerRef.current?.focus();
  }
  const monthLabel = (date: Date) => new Intl.DateTimeFormat(en ? "en-US" : "zh-CN", { month: "long", year: "numeric" }).format(date);
  const panelBody = periods ? (
    <div className="@container text-fg-black">
      <div className="flex flex-col @[620px]:flex-row">
        <div className="flex flex-wrap gap-1 border-fg-grey-200 p-2 @[620px]:w-32 @[620px]:flex-col @[620px]:border-r">
          {periodPresets(today, en).map(({label, start, end}) => (
            <button key={label} type="button" disabled={isDisabled || blocked(start) || blocked(end)}
              aria-pressed={Boolean(draft.start && draft.end && isSameDay(start, draft.start) && isSameDay(end, draft.end))}
              className="cursor-pointer rounded-md px-2 py-1 text-left text-xs hover:bg-fg-grey-100 aria-pressed:bg-fg-grey-200 disabled:opacity-40"
              onClick={() => {
                setDraft({ start, end });
                setViewMonth(start.getMonth());
                setViewYear(start.getFullYear());
                setFocusedDate(start);
                setPickingEnd(false);
                setHoverDate(undefined);
              }}>{label}</button>
          ))}
          <button type="button" disabled={isDisabled} onClick={() => {
            setDraft({}); setPickingEnd(false); setHoverDate(undefined);
            panelRef.current?.querySelector<HTMLButtonElement>('button[data-date][tabindex="0"]')?.focus();
          }} className="cursor-pointer rounded-md px-2 py-1 text-left text-xs hover:bg-fg-grey-100">{en ? "Custom" : "自定义"}</button>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2 px-2 pt-2 text-sm">
            <button type="button" disabled={isDisabled} aria-label={en ? "Previous month" : "上个月"} onClick={prevMonth} className="cursor-pointer rounded-full p-2 hover:bg-fg-grey-100"><AltArrowLeftLinear size={16} /></button>
            <span aria-live="polite">{monthLabel(new Date(viewYear, viewMonth, 1))}</span>
            <span className="hidden @[620px]:block">{monthLabel(second)}</span>
            <button type="button" disabled={isDisabled} aria-label={en ? "Next month" : "下个月"} onClick={nextMonth} className="cursor-pointer rounded-full p-2 hover:bg-fg-grey-100"><AltArrowRightLinear size={16} /></button>
          </div>
          <div className="grid @[620px]:grid-cols-2">
            {renderMonth(viewYear, viewMonth)}
            <div>
              <div className="text-center text-sm @[620px]:hidden">{monthLabel(second)}</div>
              {renderMonth(second.getFullYear(), second.getMonth())}
            </div>
          </div>
        </div>
      </div>
      <PeriodActions en={en} start={draft.start} end={draft.end} comparison={comparison}
        disabled={isDisabled || Boolean(draft.start && blocked(draft.start) || draft.end && blocked(draft.end))}
        onCompare={setComparison} onCancel={cancelPeriod} onApply={() => {
          if (!draft.start || !draft.end || blocked(draft.start) || blocked(draft.end)) return;
          onRangeChange?.(draft.start, draft.end);
          onComparisonChange?.(comparison, comparisonDates(draft.start, draft.end, comparison));
          closePopup();
          triggerRef.current?.focus();
        }} />
    </div>
  ) : (
    <>
            {/* Header */}
            <div className="flex items-center gap-2 border-b border-fg-grey-200 p-4">
              <button type="button" aria-label={locale === "zh" ? "上个月" : "Previous month"} disabled={isDisabled} onClick={prevMonth} className="p-2.5 rounded-full disabled:cursor-not-allowed disabled:opacity-40 outline outline-1 outline-offset-[-1px] outline-fg-grey-200 cursor-pointer hover:bg-fg-grey-100 transition-colors">
                <AltArrowLeftLinear size={16} />
              </button>

              <button
                type="button"
                disabled={isDisabled}
                onClick={() => setView(view === "months" ? "calendar" : "months")}
                className={cn(
                  "flex-1 h-10 px-3 py-2.5 bg-background rounded-lg flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                  view === "months" && `outline outline-1 outline-offset-[-1px] ${accent.outline}`,
                )}
              >
                <span className="flex-1 text-sm font-medium text-fg-black leading-5 tracking-fg">{months[viewMonth]}</span>
                <span className="text-fg-grey-700"><AltArrowDownLinear size={16} /></span>
              </button>

              <button
                type="button"
                disabled={isDisabled}
                onClick={() => setView(view === "years" ? "calendar" : "years")}
                className={cn(
                  "w-24 h-10 px-3 py-2.5 bg-background rounded-lg flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                  view === "years" && `outline outline-1 outline-offset-[-1px] ${accent.outline}`,
                )}
              >
                <span className="flex-1 text-sm font-medium text-fg-black leading-5 tracking-fg">{viewYear}</span>
                <span className="text-fg-grey-700"><AltArrowDownLinear size={16} /></span>
              </button>

              <button type="button" aria-label={locale === "zh" ? "下个月" : "Next month"} disabled={isDisabled} onClick={nextMonth} className="p-2.5 rounded-full disabled:cursor-not-allowed disabled:opacity-40 outline outline-1 outline-offset-[-1px] outline-fg-grey-200 cursor-pointer hover:bg-fg-grey-100 transition-colors">
                <AltArrowRightLinear size={16} />
              </button>
            </div>

            {/* Months list view */}
            {view === "months" && (
              <div className="self-stretch flex-1 flex flex-col overflow-y-auto max-h-64">
                {months.map((m, i) => {
                  const isSelected = i === viewMonth;
                  return (
                    <button
                      type="button"
                      key={i}
                      disabled={isDisabled}
                      onClick={() => { setViewMonth(i); setView("calendar"); }}
                      className="h-11 px-4 py-3 flex items-center gap-2 cursor-pointer hover:bg-fg-grey-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className={cn(
                        "text-sm leading-5 tracking-fg",
                        isSelected ? `font-semibold ${accent.text}` : "font-medium text-fg-grey-700",
                      )}>
                        {m}
                      </span>
                      {isSelected && <CheckCircleLinear size={16} className={accent.text} />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Years list view */}
            {view === "years" && (
              <div className="self-stretch flex-1 flex flex-col overflow-y-auto max-h-64">
                {Array.from({ length: 12 }, (_, i) => viewYear - 5 + i).map((y) => {
                  const isSelected = y === viewYear;
                  return (
                    <button
                      type="button"
                      key={y}
                      disabled={isDisabled}
                      onClick={() => { setViewYear(y); setView("calendar"); }}
                      className="h-11 px-4 py-3 flex items-center gap-2 cursor-pointer hover:bg-fg-grey-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <span className={cn(
                        "text-sm leading-5 tracking-fg",
                        isSelected ? `font-semibold ${accent.text}` : "font-medium text-fg-grey-700",
                      )}>
                        {y}
                      </span>
                      {isSelected && <CheckCircleLinear size={16} className={accent.text} />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Calendar body */}
            {view === "calendar" && (
              <>
                {renderMonth(viewYear, viewMonth)}
                {mode === "range" && confirmSelection && <div className="flex items-center justify-between gap-3 border-t border-fg-grey-200 px-4 py-3">
                  <span className="text-xs text-fg-grey-700" aria-live="polite">{draft.start && draft.end ? `${Math.round((Date.UTC(draft.end.getFullYear(), draft.end.getMonth(), draft.end.getDate()) - Date.UTC(draft.start.getFullYear(), draft.start.getMonth(), draft.start.getDate())) / 86400000)} ${locale === "zh" ? "晚" : "nights"}` : locale === "zh" ? "请选择日期区间" : "Choose a date range"}</span>
                  <button type="button" disabled={isDisabled || !draft.start || !draft.end} onClick={() => { if (!isDisabled && draft.start && draft.end) { onRangeChange?.(draft.start, draft.end); if (!inline) { setOpen(false); triggerRef.current?.focus(); } } }} className={cn("rounded-full px-4 py-2 text-sm font-medium text-white disabled:opacity-40", accent.bg)}>{locale === "zh" ? "应用" : "Apply"}</button>
                </div>}
                {/* Range hint */}
                {mode === "range" && pickingEnd && (
                  <div className="px-4 pb-3 text-center">
                    <span className={cn("text-xs font-medium tracking-fg", range.text)}>
                      {locale === "zh" ? "选择结束日期" : "Choose an end date"}
                    </span>
                  </div>
                )}
              </>
            )}
          </>
  );

  if (calendarOnly) {
    return <div ref={panelRef} role="group" aria-label={label ?? placeholder} className={cn(periods ? "w-[720px]" : "w-80", "max-w-full", className)}>{panelBody}</div>;
  }

  return (
    <div className="flex flex-col" ref={ref}>
      {label && (
        <label htmlFor={triggerId} className="text-sm font-medium text-fg-black mb-1">{label}</label>
      )}
      <div className="relative" ref={anchorRef}>
        {mode === "range" && rangeLabels ? <div className="grid grid-cols-2 gap-2">{rangeLabels.map((text, i) => <button key={text} ref={i === 0 ? triggerRef : undefined} id={i === 0 ? triggerId : undefined} type="button" disabled={isDisabled} aria-expanded={visible && !isDisabled} aria-controls={dialogId} onClick={() => { if (!inline && !open) { setDraft({ start: rangeStart, end: rangeEnd }); setComparison(periodComparison ?? "off"); setOpen(true); } setPickingEnd(i === 1 && Boolean(pickedStart)); }} className={cn(wrapperClass, "flex-col items-start")}><span className="text-xs text-fg-grey-700">{text}</span><span className="text-sm">{(i === 0 ? pickedStart : pickedEnd) ? formatDate((i === 0 ? pickedStart : pickedEnd)!, locale) : placeholder}</span></button>)}</div> : <button
          ref={triggerRef}
          id={triggerId}
          type="button"
          disabled={isDisabled}
          aria-haspopup="dialog"
          aria-expanded={open && !isDisabled}
          aria-controls={dialogId}
          className={cn(wrapperClass, "text-left")}
          onClick={toggleOpen}
        >
          <span
            className={cn(
              "flex-1 text-sm font-normal leading-5",
              isError && "text-fg-red",
              isDisabled && "text-fg-grey-700",
              !hasValue && !isError && "text-fg-grey-700",
              hasValue && !isError && !isDisabled && "text-fg-black",
            )}
          >
            {displayText}
          </span>
          <span className="text-fg-grey-700"><CalendarLinear size={20} /></span>
        </button>}

        {inline && !isDisabled && (
          <div ref={panelRef} id={dialogId} role="dialog" aria-label={label ?? placeholder} className={cn("mt-2 max-w-full bg-background rounded-[20px] outline outline-1 outline-offset-[-1px] outline-fg-grey-200", periods ? "w-[720px]" : "w-96")}>
            {panelBody}
          </div>
        )}
        {!inline && (
          <PopoverPrimitive.Root
            open={open && !isDisabled}
            modal={false}
            onOpenChange={(next, details) => {
              if (next) return;
              // The triggers toggle the calendar themselves; a press on them is not an outside press.
              if (details.reason === "outside-press" && anchorRef.current?.contains(details.event.target as Node)) { details.cancel(); return; }
              closePopup();
            }}
          >
            <PopoverPrimitive.Portal>
              <PopoverPrimitive.Positioner anchor={anchorRef} side="bottom" align="start" sideOffset={8} collisionPadding={8} className="z-50">
                <PopoverPrimitive.Popup
                  ref={panelRef}
                  id={dialogId}
                  aria-label={label ?? placeholder}
                  initialFocus={() => panelRef.current?.querySelector<HTMLButtonElement>('button[data-date][tabindex="0"]') ?? true}
                  finalFocus={triggerRef}
                  data-motion="auto"
                  className={cn("forge-popup max-h-(--available-height) overflow-y-auto max-w-[min(var(--available-width),calc(100vw-2rem))] bg-background rounded-[20px] outline outline-1 outline-offset-[-1px] outline-fg-grey-200 shadow-sm", periods ? "w-[720px]" : "w-96")}
                >
                  {panelBody}
                </PopoverPrimitive.Popup>
              </PopoverPrimitive.Positioner>
            </PopoverPrimitive.Portal>
          </PopoverPrimitive.Root>
        )}
      </div>
    </div>
  );
}

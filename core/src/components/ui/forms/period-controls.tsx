import { cn } from "../../../lib/utils";

export type PeriodComparison = "off" | "previous" | "year";

export function shiftDay(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function lastYear(date: Date) {
  const year = date.getFullYear() - 1;
  const month = date.getMonth();
  return new Date(year, month, Math.min(date.getDate(), new Date(year, month + 1, 0).getDate()));
}

const serial = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
export const periodDays = (start: Date, end: Date) => serial(end) - serial(start) + 1;

export function comparisonDates(start: Date, end: Date, mode: PeriodComparison) {
  if (mode === "off") return null;
  if (mode === "year") return { start: lastYear(start), end: lastYear(end) };
  return { start: shiftDay(start, -periodDays(start, end)), end: shiftDay(start, -1) };
}

export function periodPresets(now: Date, en: boolean) {
  const today = shiftDay(now, 0);
  const year = today.getFullYear(), month = today.getMonth();
  const yesterday = shiftDay(today, -1);
  return [
    { label: en ? "Today" : "今天", start: today, end: today },
    { label: en ? "Yesterday" : "昨天", start: yesterday, end: yesterday },
    ...[7, 30, 60].map(days => ({ label: en ? "Last " + days + " days" : "近 " + days + " 天", start: shiftDay(today, 1 - days), end: today })),
    { label: en ? "This month" : "本月", start: new Date(year, month, 1), end: today },
    { label: en ? "Last month" : "上月", start: new Date(year, month - 1, 1), end: new Date(year, month, 0) },
    { label: en ? "This quarter" : "本季度", start: new Date(year, month - month % 3, 1), end: today },
    { label: en ? "Year to date" : "年初至今", start: new Date(year, 0, 1), end: today },
  ];
}

export function PeriodActions({ en, start, end, comparison, disabled, onCompare, onCancel, onApply }: {
  en: boolean;
  start?: Date;
  end?: Date;
  comparison: PeriodComparison;
  disabled: boolean;
  onCompare: (value: PeriodComparison) => void;
  onCancel: () => void;
  onApply: () => void;
}) {
  const formatter = new Intl.DateTimeFormat(en ? "en-US" : "zh-CN", { year: "numeric", month: "short", day: "numeric" });
  const span = (a: Date, b: Date) => formatter.format(a) + " – " + formatter.format(b);
  const other = start && end && comparisonDates(start, end, comparison);
  return <div className="space-y-2 border-t border-fg-grey-200 p-3 text-xs text-fg-black">
    <div aria-live="polite" className="flex flex-wrap gap-x-3 gap-y-1">
      <strong className="font-medium">{start && end ? span(start, end) + " · " + periodDays(start, end) + (en ? " days" : " 天") : en ? "Choose an end date" : "请选择结束日期"}</strong>
      {other && <span className="text-fg-grey-800">{en ? "Compare " : "对比 "}{span(other.start, other.end)}</span>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div role="group" aria-label={en ? "Compare" : "对比"} className="flex flex-wrap items-center gap-1">
        {en ? "Compare" : "对比"}
        {(["off", "previous", "year"] as const).map((key, i) =>
          <button type="button" key={key} aria-pressed={comparison === key} disabled={disabled}
            onClick={() => onCompare(key)} className={cn("cursor-pointer rounded-md px-2 py-1.5 hover:bg-fg-grey-100", comparison === key && "bg-fg-grey-200")}>
            {(en ? ["Off", "Previous period", "Previous year"] : ["关闭", "上一周期", "去年同期"])[i]}
          </button>)}
      </div>
      <div className="ml-auto flex gap-1">
        <button type="button" className="cursor-pointer rounded-lg px-3 py-2 hover:bg-fg-grey-100" onClick={onCancel}>{en ? "Cancel" : "取消"}</button>
        <button type="button" disabled={disabled || !start || !end} className="cursor-pointer rounded-lg bg-fg-black-500 px-3 py-2 text-background disabled:opacity-40" onClick={onApply}>{en ? "Apply" : "应用"}</button>
      </div>
    </div>
  </div>;
}

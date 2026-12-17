"use client";

import { ToolbarSelectDropdown } from "@aideui/core";
import { parseProtaskDate } from "../_shared/protask-actions";

const monthLabel = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" });

// Use the local calendar year and month, including for ISO inputs west of UTC.
function monthKey(text: string) {
  const date = parseProtaskDate(text);
  return date ? date.getFullYear() * 12 + date.getMonth() : null;
}

export function matchesMonth(text: string, month: string) {
  return !month || monthKey(text) === Number(month);
}

export function FinanceDateFilter({
  label,
  dates,
  value,
  onChange,
}: {
  label: string;
  dates: readonly string[];
  value: string;
  onChange: (month: string) => void;
}) {
  const months = [...new Set(dates.map(monthKey).filter(key => key !== null))].sort((a, b) => b - a);
  // A deleted or edited row can leave an active month with no matching items.
  if (value && !months.includes(Number(value))) months.push(Number(value));
  return (
    <ToolbarSelectDropdown
      ariaLabel={label}
      value={value}
      options={[
        { label: "All dates", value: "" },
        ...months.map(key => ({
          label: monthLabel.format(new Date(Math.floor(key / 12), key % 12, 1)),
          value: String(key),
        })),
      ]}
      onChange={onChange}
    />
  );
}

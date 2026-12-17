"use client";

import { useState } from "react";
import { useLocalList } from "../../_shared/use-local-list";
import {
  ButtonGroup, FilterGroup, FilterPanel, Toolbar, ToolbarFilterButton,
  ToolbarSelectDropdown, ToolbarShowSelect,
} from "@aideui/core";

type ShopRow = { id: string; status: string };
type ShopFields<T> = {
  /** Local calendar date in YYYY-MM-DD order. */
  day: (row: T) => string;
  amount: (row: T) => number;
  sort: Record<string, (row: T) => string | number>;
};
type Range = { min: string; max: string };
const unlimited = { min: "", max: "" };
const pageSizes = [5, 10, 25, 50, 100].map(size => ({ label: String(size), value: String(size) }));

function PriceFilter({ value, onApply, close }: {
  value: Range;
  onApply: (range: Range) => void;
  close: () => void;
}) {
  const [draft, setDraft] = useState(value);
  const [error, setError] = useState("");
  function apply() {
    const min = draft.min.trim();
    const max = draft.max.trim();
    if ([min, max].some(v => v && (!Number.isFinite(Number(v)) || !/^\d+(\.\d{1,2})?$/.test(v)))) {
      setError("Enter a non-negative price with up to two decimal places.");
    } else if (min && max && Number(min) > Number(max)) {
      setError("Min cannot exceed Max.");
    } else {
      onApply({ min, max });
      close();
    }
  }
  return (
    <FilterPanel title="Price range" resetLabel="Reset" cancelLabel="Cancel" applyLabel="Apply"
      onReset={() => { setDraft(unlimited); setError(""); }} onCancel={close} onApply={apply}>
      <FilterGroup title="USD" content={{
        type: "range", minLabel: "Min", maxLabel: "Max", minPlaceholder: "No minimum", maxPlaceholder: "No maximum",
        minValue: draft.min, maxValue: draft.max,
        onMinChange: min => { setDraft({ ...draft, min }); setError(""); },
        onMaxChange: max => { setDraft({ ...draft, max }); setError(""); },
      }} />
      {error && <p role="alert" className="max-w-60 text-sm text-fg-red">{error}</p>}
    </FilterPanel>
  );
}

// Demo lists own their complete dataset. Server-paged tables should pass their page straight to DataTable.
export function useShopList<T extends ShopRow>(items: T[], tabs: { label: string; value: string }[], fields: ShopFields<T>) {
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState("");
  const [range, setRange] = useState(unlimited);
  const { table, filtered, selectedItems, size, setSize, resetFilters, clearSelection } = useLocalList(items, {
    sortBy: fields.sort,
    filter: row => (!status || row.status === status) && (!month || fields.day(row).startsWith(month)) &&
      (!range.min || fields.amount(row) >= Number(range.min)) && (!range.max || fields.amount(row) <= Number(range.max)),
  });
  function changeFilter(update: () => void) {
    update();
    resetFilters();
  }

  const months = [...new Set(items.map(row => fields.day(row).slice(0, 7)))].sort().reverse();
  // A deletion can remove the last entry in the selected month. Keep it visible and clearable.
  if (month && !months.includes(month)) months.unshift(month);
  const compactTabs = tabs.map(tab => ({
    ...tab,
    label: `${tab.label} (${tab.value ? items.filter(row => row.status === tab.value).length : items.length})`,
  }));
  const toolbar = (
    <Toolbar className="@container flex-row flex-wrap items-start max-sm:justify-start"
      left={<div className="min-w-0">
        <div className="hidden @xl:block">
          <ButtonGroup ariaLabel="Status" items={tabs} activeIndex={tabs.findIndex(t => t.value === status)}
            shape="pill" onChange={i => { if (status !== tabs[i].value) changeFilter(() => setStatus(tabs[i].value)); }} />
        </div>
        <ToolbarSelectDropdown className="@xl:hidden" value={status} options={compactTabs} onChange={v => changeFilter(() => setStatus(v))} />
      </div>}
      right={<div className="contents flex-wrap items-center gap-3 @xl:flex">
        <ToolbarSelectDropdown value={month} options={[{ label: "All months", value: "" }, ...months.map(value => ({ label: value, value }))]}
          onChange={v => changeFilter(() => setMonth(v))} />
        <ToolbarFilterButton className="max-w-full [&_span]:truncate" label={range.min || range.max ? `$${range.min || 0} – ${range.max ? "$" + range.max : "∞"}` : "Price"}
          panel={close => <PriceFilter value={range} close={close} onApply={v => changeFilter(() => setRange(v))} />} />
        <ToolbarShowSelect locale="en" value={String(size)} options={pageSizes} onChange={v => setSize(Number(v))} />
      </div>} />
  );
  return { table, toolbar, filtered, selectedItems, clearSelection };
}

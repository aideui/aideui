"use client";

import { useState, type Key } from "react";
import { useLocalPage as useCorePage, type DataTableProps } from "@aideui/core";

const byId = (row: { id: string }) => row.id;
const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const validSize = (size: number) => Number.isSafeInteger(size) && size > 0;

type LocalListOptions<T> = {
  initialSize?: number;
  filter?: (row: T) => boolean;
  sortBy: Record<string, (row: T) => string | number>;
};

/** For complete, local datasets only. A server-paged DataTable already has its visible rows. */
export function useLocalPage<T>(items: readonly T[], pageSize: number) {
  const { firstRow, lastRow, ...page } = useCorePage(items, pageSize);
  return {
    ...page, showPagination: true,
    paginationLabel: `Showing ${firstRow}-${lastRow} from ${items.length}`,
  };
}

/** Keep record identities across sorting and paging. Call resetFilters when changing the query. */
export function useLocalList<T extends { id: string }>(items: T[], options: LocalListOptions<T>) {
  const { filter, sortBy, initialSize = 10 } = options;
  const [size, setPageSize] = useState(validSize(initialSize) ? initialSize : 10);
  const [sort, setSort] = useState<{ key: string; direction: "asc" | "desc" }>();
  const [selected, setSelected] = useState<Set<Key>>(() => new Set());
  const filtered = filter ? items.filter(filter) : items.slice();
  if (sort && Object.hasOwn(sortBy, sort.key)) {
    const read = sortBy[sort.key];
    const direction = sort.direction === "asc" ? 1 : -1;
    filtered.sort((a, b) => {
      const x = read(a), y = read(b);
      return direction * (typeof x === "number" && typeof y === "number" ? x - y : collator.compare(String(x), String(y)));
    });
  }
  const page = useLocalPage(filtered, size);
  // Selection is stored by ID; only rows that still exist and match the filter count, in display order.
  const selectedItems = selected.size ? filtered.filter(row => selected.has(row.id)) : [];
  const selectedRowKeys = selectedItems.length === selected.size ? selected : new Set<Key>(selectedItems.map(byId));
  // Keep matching IDs on query changes but never revive a hidden or deleted selection.
  if (selectedRowKeys !== selected) setSelected(selectedRowKeys);
  const table = {
    ...page,
    getRowKey: byId,
    showCheckbox: true,
    selectedRowKeys,
    onSelectedRowKeysChange: setSelected,
    sortColumnKey: sort?.key,
    sortDirection: sort?.direction,
    onSort(key) {
      if (!Object.hasOwn(sortBy, key)) return;
      setSort(prev => ({ key, direction: prev?.key === key && prev.direction === "asc" ? "desc" : "asc" }));
      page.onPageChange(1);
    },
    emptyState: "No results. Try another filter.",
  } satisfies Omit<DataTableProps<T>, "columns">;

  function clearSelection() { setSelected(new Set()); }
  function resetFilters() {
    page.onPageChange(1);
    clearSelection();
  }
  function setSize(next: number) {
    if (!validSize(next)) return;
    setPageSize(next);
    page.onPageChange(1);
  }
  return { table, filtered, selectedItems, size, setSize, resetFilters, clearSelection };
}

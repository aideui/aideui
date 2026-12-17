"use client";

import { createContext, Fragment, useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Key, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { AltArrowDownLinear, AltArrowRightLinear, ListCheckLinear } from "../icons";
import { cn } from "../lib/utils";
import { useAgentControl } from "../lib/agent-control";
import { Checkbox } from "../components/ui/checkbox";
import { DropdownMenu } from "../components/ui/dropdown-menu";
import { ToolbarSelectDropdown } from "../components/ui/toolbar";
import type { DataTableProps } from "../components/ui/data-table";
import {
  TableColumnAlignContext,
  columnAlignDataAttrs,
  getDefaultTableMinWidth,
  isTableIdentityColumn,
  resolveTableColumnAlign,
  tableColumnClass,
  tableColumnStyle,
  type ColumnDef,
  type TableCellEdit,
} from "./table-columns";
import {
  clampPageRequest,
  getTableVirtualWindow,
  isPageSize,
  normalizeCurrentPage,
  normalizePageSizeOptions,
  normalizeTotalPages,
  pagingLabels,
  type PagingLocale,
} from "./table-state";

// The table body shared by DataTable and FullWidthTable, plus their header and footer parts.

const tableText = {
  zh: {
    table: "表格",
    selectAll: "选择全部行",
    selectRow: (label: string) => `选择第 ${label} 行`,
    expandColumn: "展开",
    expandDetails: "展开详情",
    collapseDetails: "收起详情",
    expandChildren: "展开子行",
    collapseChildren: "收起子行",
    sortBy: (column: ReactNode) => `按${column}排序`,
    resizeColumn: (column: string) => `调整${column}列宽`,
    actions: { mail: "发送邮件", phone: "拨打电话", chat: "聊天", eye: "查看", pen: "编辑", trash: "删除", more: "更多操作" },
    edit: "编辑",
    clickToEdit: "点击编辑",
    saveFailed: "保存失败",
    loading: "加载中",
    columnSettings: "列设置",
    visibleColumns: "显示的列",
    bulkActions: "批量操作",
    selectedCount: (count: number) => `已选择 ${count} 项`,
    clearSelection: "取消选择",
  },
  en: {
    table: "Table",
    selectAll: "Select all rows",
    selectRow: (label: string) => `Select row ${label}`,
    expandColumn: "Expand",
    expandDetails: "Expand details",
    collapseDetails: "Collapse details",
    expandChildren: "Expand child rows",
    collapseChildren: "Collapse child rows",
    sortBy: (column: ReactNode) => `Sort by ${column}`,
    resizeColumn: (column: string) => `Resize ${column} column`,
    actions: { mail: "Email", phone: "Call", chat: "Chat", eye: "View", pen: "Edit", trash: "Delete", more: "More actions" },
    edit: "Edit",
    clickToEdit: "Click to edit",
    saveFailed: "Save failed",
    loading: "Loading",
    columnSettings: "Column settings",
    visibleColumns: "Visible columns",
    bulkActions: "Bulk actions",
    selectedCount: (count: number) => `${count} selected`,
    clearSelection: "Clear selection",
  },
} as const;

type TableText = (typeof tableText)[PagingLocale];

export const TableActionLabels = createContext<TableText["actions"]>(tableText.zh.actions);

export function tableLabels(locale: PagingLocale = "zh"): TableText {
  return locale === "en" ? tableText.en : tableText.zh;
}

export type TableGridProps<T> = Pick<
  DataTableProps<T>,
  | "columns"
  | "rows"
  | "showCheckbox"
  | "checkboxColor"
  | "selectedRowKeys"
  | "selectedRows"
  | "onSelectedRowKeysChange"
  | "onSelectRow"
  | "onSelectAll"
  | "onSort"
  | "sortColumnKey"
  | "sortDirection"
  | "getRowKey"
  | "emptyState"
  | "tableMinWidth"
  | "loading"
  | "maxHeight"
  | "expandable"
  | "getRowChildren"
  | "expandedRowKeys"
  | "defaultExpandedRowKeys"
  | "onExpandedRowKeysChange"
  | "hiddenColumnKeys"
  | "virtualized"
> & {
  /** Registers the whole table (rooted at `root`, which also holds the pager) with the page's agent bridge. */
  agent?: { root: RefObject<HTMLElement | null>; page?: { current: number; total: number; onPageChange?: (page: number) => void } };
  locale?: PagingLocale;
};

type FlatRow<T> = { row: T; rowIndex: number; key: Key; depth: number; hasChildren: boolean; label: string };

const pinnedCellClass = "sticky z-[1] bg-background";

function EditableCell<T>({ row, edit, text, children }: { row: T; edit: TableCellEdit<T>; text: TableText; children: ReactNode }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const restoreFocus = useRef(false);
  const cellRef = useCallback((cell: HTMLDivElement | null) => {
    if (!cell || !restoreFocus.current) return;
    restoreFocus.current = false;
    if (cell.ownerDocument.activeElement === cell.ownerDocument.body) cell.focus();
  }, []);
  // Lock immediately: onSave may itself move focus and fire blur before React commits.
  const editing = useRef(false);
  const start = () => { editing.current = true; setDraft(String(edit.value(row))); setError(null); };
  const finish = (keyboardTarget?: HTMLInputElement) => {
    // Never steal focus from a Tab/click destination, even after a late save.
    restoreFocus.current = !!keyboardTarget && keyboardTarget.ownerDocument.activeElement === keyboardTarget;
    editing.current = false;
    setDraft(null);
    setError(null);
  };
  const save = async (keyboardTarget?: HTMLInputElement) => {
    if (draft === null || saving || !editing.current) return;
    if (draft === String(edit.value(row))) { finish(keyboardTarget); return; }
    const problem = edit.validate?.(draft, row);
    if (problem) { setError(problem); return; }
    try {
      editing.current = false;
      setSaving(true);
      await edit.onSave(row, draft);
      finish(keyboardTarget);
    } catch (reason) {
      editing.current = true;
      setError(reason instanceof Error ? reason.message : text.saveFailed);
    } finally {
      setSaving(false);
    }
  };
  if (draft !== null) {
    return (
      <div className="flex min-w-0 flex-col gap-1">
        <input
          autoFocus
          type={edit.type === "number" ? "number" : "text"}
          value={draft}
          readOnly={saving}
          aria-busy={saving || undefined}
          aria-invalid={error ? true : undefined}
          onChange={(event) => { setDraft(event.target.value); setError(null); }}
          onBlur={() => { void save(); }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") { event.preventDefault(); void save(event.currentTarget); }
            else if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); if (editing.current) finish(event.currentTarget); }
          }}
          className={cn(
            "h-9 w-full min-w-24 rounded-lg bg-background px-2.5 text-sm tracking-fg text-fg-black outline outline-1 outline-offset-[-1px] focus:outline-2",
            error ? "outline-fg-red" : "outline-fg-grey-300 focus:outline-focus",
            edit.type === "number" && "text-right tabular-nums",
          )}
        />
        {error && <span role="alert" className="text-xs font-medium leading-4 text-fg-red">{error}</span>}
      </div>
    );
  }
  return (
    <div
      ref={cellRef}
      role="button"
      tabIndex={0}
      aria-label={text.edit}
      title={text.clickToEdit}
      onClick={start}
      onKeyDown={(event) => { if (event.key === "Enter" || event.key === " " || event.key === "F2") { event.preventDefault(); start(); } }}
      className="-mx-2 -my-1 cursor-text rounded-lg px-2 py-1 outline-none motion-safe:transition-colors hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-focus"
    >
      {children}
    </div>
  );
}

export function TableGrid<T>({
  columns: allColumns,
  rows,
  showCheckbox = false,
  checkboxColor = "black",
  selectedRowKeys,
  selectedRows,
  onSelectedRowKeysChange,
  onSelectRow,
  onSelectAll,
  onSort,
  sortColumnKey,
  sortDirection,
  getRowKey,
  emptyState,
  tableMinWidth,
  loading = false,
  maxHeight,
  expandable,
  getRowChildren,
  expandedRowKeys,
  defaultExpandedRowKeys,
  onExpandedRowKeysChange,
  hiddenColumnKeys,
  virtualized,
  agent,
  locale = "zh",
}: TableGridProps<T>) {
  const text = tableLabels(locale);
  const pageTotal = agent?.page ? normalizeTotalPages(agent.page.total) : 0;
  const pageCurrent = agent?.page ? normalizeCurrentPage(agent.page.current, pageTotal) : 1;
  const onAgentPageChange = pageTotal > 0 ? agent?.page?.onPageChange : undefined;
  const columns = hiddenColumnKeys?.size ? allColumns.filter((column) => !hiddenColumnKeys.has(column.key)) : allColumns;
  const [ownExpanded, setOwnExpanded] = useState<Set<Key>>(() => new Set(defaultExpandedRowKeys ?? []));
  const expanded = expandedRowKeys ?? ownExpanded;
  const toggleExpanded = (key: Key) => {
    const next = new Set(expanded);
    if (next.has(key)) next.delete(key); else next.add(key);
    if (expandedRowKeys === undefined) setOwnExpanded(next);
    onExpandedRowKeysChange?.(next);
  };
  const [widths, setWidths] = useState<Record<string, number>>({});
  const tableRef = useRef<HTMLTableElement>(null);
  const headerCell = (key: string) => [...(tableRef.current?.querySelectorAll<HTMLTableCellElement>("thead th[data-col-key]") ?? [])].find((cell) => cell.dataset.colKey === key);
  const [pinOffsets, setPinOffsets] = useState<Record<string, number>>({});
  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(0);

  // Flattening depends only on these inputs; memoized so a virtualized body's scroll re-renders do not
  // walk every row again. `expanded` only matters for tree rows.
  const expandedForFlat = getRowChildren ? expanded : null;
  const flat = useMemo(() => {
    const list: FlatRow<T>[] = [];
    const getKey = (row: T, rowIndex: number) => getRowKey?.(row, rowIndex) ?? rowIndex;
    // Child rows are keyed by getRowKey (use a row id, not the index) or by their path under the parent.
    // `rowIndex` is the position within the parent; `label` is the human path, e.g. "2" or "2.1".
    const walk = (items: T[], depth: number, path: string, labelPath: string) => {
      items.forEach((row, index) => {
        const label = labelPath ? `${labelPath}.${index + 1}` : String(index + 1);
        const key = depth === 0 ? getKey(row, index) : getRowKey ? getRowKey(row, index) : `${path}.${index}`;
        const children = getRowChildren?.(row);
        list.push({ row, rowIndex: index, key, depth, hasChildren: Boolean(children?.length), label });
        if (children?.length && expandedForFlat?.has(key)) walk(children, depth + 1, String(key), label);
      });
    };
    walk(rows, 0, "", "");
    return list;
  }, [rows, getRowKey, getRowChildren, expandedForFlat]);
  const flatKeys = useMemo(() => showCheckbox ? new Set<Key>(flat.map(item => item.key)) : null, [showCheckbox, flat]);
  // Index-based selection (selectedRows / onSelectRow) only addresses top-level rows.
  const indexMode = selectedRowKeys == null;
  const selectable = useMemo(() => (indexMode ? flat.filter((item) => item.depth === 0) : flat), [flat, indexMode]);
  // Selected keys that are not in the current rows (other pages): kept through select-all and agent selects.
  const offPageKeys = useMemo(() => (selectedRowKeys && flatKeys ? [...selectedRowKeys].filter(key => !flatKeys.has(key)) : []), [selectedRowKeys, flatKeys]);
  const selectableKeys = useMemo(() => showCheckbox ? selectable.map(item => String(item.key)) : undefined, [showCheckbox, selectable]);
  const canSort = (col: ColumnDef<T>) => Boolean(col.sortable && onSort);

  const isKeySelected = useCallback((item: FlatRow<T>) =>
    selectedRowKeys?.has(item.key) ?? (item.depth === 0 && selectedRows?.has(item.rowIndex)) ?? false,
  [selectedRowKeys, selectedRows]);
  // Scrolling only changes the window. Recompute selection when rows or selection change.
  const selectedKeys = useMemo(() => showCheckbox
    ? selectable.filter(isKeySelected).map(item => String(item.key)).concat(offPageKeys.map(String))
    : undefined, [showCheckbox, selectable, isKeySelected, offPageKeys]);
  const selectedCount = selectedKeys ? selectedKeys.length - offPageKeys.length : 0;
  const allSelected = selectable.length > 0 && selectedCount === selectable.length;
  const someSelected = !allSelected && selectedCount > 0;
  const updateKeySelection = (checked: boolean, items: FlatRow<T>[]) => {
    if (selectedRowKeys == null) return;
    const next = new Set(selectedRowKeys);
    for (const item of items) { if (checked) next.add(item.key); else next.delete(item.key); }
    onSelectedRowKeysChange?.(next);
  };

  const columnLabel = (col: (typeof columns)[number]) => (typeof col.header === "string" && col.header ? col.header : col.key);
  const fallbackRoot = useRef<HTMLElement | null>(null);
  useAgentControl(agent?.root ?? fallbackRoot, {
    kind: "table",
    // Only columns the table can actually sort (sortable and an onSort handler) are reported as sortable.
    columns: columns.map((col) => ({ key: col.key, label: columnLabel(col), sortable: canSort(col) || undefined })),
    rowCount: flat.length,
    selected: selectedKeys,
    sort: sortColumnKey ? { column: sortColumnKey, direction: sortDirection } : undefined,
    page: agent?.page && { current: pageCurrent, total: pageTotal },
    loading: loading || undefined,
    // Includes rows a virtualized body has not mounted, and leaves out child rows in index mode.
    selectable: selectableKeys,
    select: showCheckbox && (indexMode ? onSelectRow : onSelectedRowKeysChange) ? (keys) => {
      const wanted = new Set(keys);
      if (!indexMode) {
        onSelectedRowKeysChange?.(new Set([...offPageKeys, ...flat.filter((item) => wanted.has(String(item.key))).map((item) => item.key)]));
        return;
      }
      for (const item of selectable) {
        const want = wanted.has(String(item.key));
        if (want !== isKeySelected(item)) onSelectRow?.(item.rowIndex, want);
      }
    } : undefined,
    sortBy: onSort && columns.some(canSort) ? (column) => { if (columns.some((col) => col.key === column && col.sortable)) onSort(column); } : undefined,
    goToPage: onAgentPageChange && ((page) => {
      const target = clampPageRequest(page, pageTotal);
      if (target !== undefined) onAgentPageChange(target);
    }),
  }, Boolean(agent));

  const hasExpandColumn = Boolean(expandable) && !getRowChildren;
  const leadingCells = (showCheckbox ? 1 : 0) + (hasExpandColumn ? 1 : 0);
  const anyLeftPin = columns.some((column) => column.pinned === "left");

  // Sticky offsets depend on real cell widths: measure after layout and whenever a header cell resizes.
  const [layoutTick, setLayoutTick] = useState(0);
  useLayoutEffect(() => {
    const head = tableRef.current?.querySelector("thead tr");
    if (!head || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setLayoutTick((tick) => tick + 1));
    for (const cell of head.children) observer.observe(cell);
    return () => observer.disconnect();
  }, [columns, showCheckbox, hasExpandColumn]);
  useLayoutEffect(() => {
    const next: Record<string, number> = {};
    let left = 0;
    for (const key of ["__select", "__expand", ...columns.filter((column) => column.pinned === "left").map((column) => column.key)]) {
      const cell = headerCell(key);
      if (!cell) continue;
      next[key] = left;
      left += cell.offsetWidth;
    }
    let right = 0;
    for (const column of [...columns].reverse().filter((item) => item.pinned === "right")) {
      const cell = headerCell(column.key);
      if (!cell) continue;
      next[`right:${column.key}`] = right;
      right += cell.offsetWidth;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- offsets come from measured layout
    setPinOffsets((current) => JSON.stringify(current) === JSON.stringify(next) ? current : next);
  }, [columns, widths, showCheckbox, hasExpandColumn, rows.length, layoutTick]);

  const virtual = Boolean(virtualized) && maxHeight !== undefined && !expandable && !getRowChildren;
  const rowHeight = virtualized?.rowHeight ?? 0;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !virtual) return;
    const update = () => setViewport(element.clientHeight);
    update();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(element);
    return () => observer?.disconnect();
  }, [virtual]);

  // When the row count changes the browser may clamp scrollTop (e.g. rows emptied) without a scroll
  // event reaching us first. Re-read it so a later refill starts where the scrollbar really is.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || !virtual) return;
    const actual = element.scrollTop;
    setScrollTop((current) => (current === actual ? current : actual));
  }, [virtual, flat.length]);

  const onVirtualScroll = (top: number) => {
    // Only the first visible row matters; skip re-renders while scrolling within one row.
    setScrollTop((current) => (rowHeight > 0 && Math.floor(current / rowHeight) === Math.floor(top / rowHeight) ? current : top));
  };

  const { start: startIndex, end: endIndex } = virtual
    ? getTableVirtualWindow({
        count: flat.length,
        rowHeight,
        scrollTop,
        viewportHeight: viewport || (typeof maxHeight === "number" ? maxHeight : 600),
        overscan: virtualized?.overscan ?? 6,
      })
    : { start: 0, end: flat.length };
  const visible = virtual ? flat.slice(startIndex, endIndex) : flat;

  const pinStyle = (key: string, pinned?: "left" | "right"): CSSProperties | undefined => {
    if (pinned === "left" || ((key === "__select" || key === "__expand") && anyLeftPin)) return { position: "sticky", left: pinOffsets[key] ?? 0 };
    if (pinned === "right") return { position: "sticky", right: pinOffsets[`right:${key}`] ?? 0 };
    return undefined;
  };
  const pinClass = (key: string, pinned?: "left" | "right") => {
    const isPinned = pinned || ((key === "__select" || key === "__expand") && anyLeftPin);
    if (!isPinned) return undefined;
    const lastLeft = pinned === "left" && columns.filter((column) => column.pinned === "left").at(-1)?.key === key;
    const firstRight = pinned === "right" && columns.find((column) => column.pinned === "right")?.key === key;
    return cn(pinnedCellClass, lastLeft && "forge-table-pin-left", firstRight && "forge-table-pin-right");
  };

  const columnWidthStyle = (column: ColumnDef<T>): CSSProperties | undefined => {
    const width = widths[column.key];
    return width ? { width, minWidth: width, maxWidth: width } : undefined;
  };

  const startResize = (event: ReactPointerEvent<HTMLSpanElement>, column: ColumnDef<T>) => {
    event.preventDefault();
    const cell = headerCell(column.key);
    if (!cell) return;
    const startX = event.clientX;
    const startWidth = cell.offsetWidth;
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const move = (moveEvent: PointerEvent) => setWidths((current) => ({ ...current, [column.key]: Math.max(64, Math.round(startWidth + moveEvent.clientX - startX)) }));
    const end = () => { handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", end); handle.removeEventListener("pointercancel", end); };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", end);
    handle.addEventListener("pointercancel", end);
  };

  const colSpan = columns.length + leadingCells;

  const grid = (
    <div className="relative self-stretch" aria-busy={loading || undefined}>
      <div
        ref={scrollRef}
        data-forge-table-scroll
        className={cn("fg-scrollbar-thin self-stretch overflow-x-auto", maxHeight !== undefined && "overflow-y-auto")}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        onScroll={virtual ? (event) => onVirtualScroll(event.currentTarget.scrollTop) : undefined}
      >
        <table
          ref={tableRef}
          data-forge-table-content
          className="w-full border-collapse"
          style={{
            minWidth: tableMinWidth ?? getDefaultTableMinWidth(columns, showCheckbox) + (hasExpandColumn ? 48 : 0),
          }}
        >
          <thead className={cn(maxHeight !== undefined && "sticky -top-px z-[2]")}>
            <tr className="border-t border-b border-fg-grey-200">
              {showCheckbox && (
                <th data-col-key="__select" data-agent-covered className={cn("w-14 px-6 py-4 bg-background text-left", pinClass("__select"))} style={pinStyle("__select")}>
                  <Checkbox
                    aria-label={text.selectAll}
                    checked={allSelected}
                    indeterminate={someSelected}
                    color={checkboxColor}
                    onChange={(checked) => {
                      updateKeySelection(checked, selectable);
                      if (selectedRowKeys == null) onSelectAll?.(checked);
                    }}
                  />
                </th>
              )}
              {hasExpandColumn && <th data-col-key="__expand" aria-label={text.expandColumn} className={cn("w-12 bg-background", pinClass("__expand"))} style={pinStyle("__expand")} />}
              {columns.map((col, colIndex) => {
                const align = resolveTableColumnAlign(col);
                // Without onSort there is nothing to call: no button. The active sort column still shows
                // its direction as a plain indicator (aria-sort carries it for assistive tech).
                const sortable = canSort(col);
                const active = col.sortable && sortColumnKey === col.key;
                const indicator = (sortable || active) && (
                  <span
                    aria-hidden
                    data-forge-table-sort-indicator={!sortable ? "" : undefined}
                    className={cn(
                      "flex size-4 shrink-0 items-center justify-center rounded-full motion-safe:transition-transform",
                      active ? "bg-accent text-accent-foreground" : "text-fg-grey-700",
                      active && sortDirection === "asc" && "rotate-180",
                    )}
                  >
                    <AltArrowDownLinear size={12} />
                  </span>
                );
                const header = (
                  <>
                    {align === "right" && indicator}
                    <span className="min-w-0">{col.header}</span>
                    {align === "left" && indicator}
                  </>
                );
                const headerClass = cn("flex w-full min-w-0 items-center gap-1.5", align === "right" && "justify-end");
                return (
                  <th
                    key={col.key}
                    data-col-key={col.key}
                    data-forge-table-identity={isTableIdentityColumn(col, colIndex) ? "" : undefined}
                    data-pinned={col.pinned}
                    {...columnAlignDataAttrs(col)}
                    aria-sort={
                      active
                        ? sortDirection === "asc"
                          ? "ascending"
                          : sortDirection === "desc"
                            ? "descending"
                            : "none"
                        : undefined
                    }
                    className={cn(tableColumnClass(col, colIndex, "header"), "relative", pinClass(col.key, col.pinned))}
                    style={{ ...tableColumnStyle(col, colIndex), ...columnWidthStyle(col), ...pinStyle(col.key, col.pinned) }}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        data-agent-covered
                        aria-label={text.sortBy(col.header || col.key)}
                        onClick={() => onSort?.(col.key)}
                        className={cn(headerClass, "min-h-8 -my-1.5 cursor-pointer rounded-md hover:text-text-primary focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2")}
                      >
                        {header}
                      </button>
                    ) : <div className={headerClass}>{header}</div>}
                    {col.resizable && (
                      <span
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={text.resizeColumn(typeof col.header === "string" ? col.header : col.key)}
                        tabIndex={0}
                        onPointerDown={(event) => startResize(event, col)}
                        onDoubleClick={() => setWidths((current) => { const next = { ...current }; delete next[col.key]; return next; })}
                        onKeyDown={(event) => {
                          const delta = event.key === "ArrowRight" ? 16 : event.key === "ArrowLeft" ? -16 : 0;
                          if (!delta) return;
                          event.preventDefault();
                          const current = widths[col.key] ?? headerCell(col.key)?.offsetWidth ?? 128;
                          setWidths((all) => ({ ...all, [col.key]: Math.max(64, current + delta) }));
                        }}
                        className="absolute right-0 top-2 bottom-2 w-2 cursor-col-resize touch-none border-r-2 border-transparent outline-none hover:border-fg-blue-300 focus-visible:border-fg-blue"
                      />
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {virtual && startIndex > 0 && <tr aria-hidden data-forge-table-spacer="before" style={{ height: startIndex * rowHeight }} />}
            {visible.map((item) => {
              const { row, rowIndex, key, depth } = item;
              const canExpand = hasExpandColumn && (expandable!.rowExpandable?.(row) ?? true);
              const isExpanded = expanded.has(key);
              const selected = isKeySelected(item);
              return (
                <Fragment key={key}>
                  <tr
                    data-row-key={String(key)}
                    data-selected={selected || undefined}
                    data-depth={depth || undefined}
                    className="border-b border-fg-grey-200 bg-background"
                    style={virtual ? { height: rowHeight } : undefined}
                  >
                    {showCheckbox && (
                      <td data-agent-covered className={cn("w-14 px-6 py-4", pinClass("__select"))} style={pinStyle("__select")}>
                        {(!indexMode || depth === 0) && <Checkbox
                          aria-label={text.selectRow(item.label)}
                          checked={selected}
                          color={checkboxColor}
                          onChange={(checked) => {
                            updateKeySelection(checked, [item]);
                            if (selectedRowKeys == null) onSelectRow?.(rowIndex, checked);
                          }}
                        />}
                      </td>
                    )}
                    {hasExpandColumn && (
                      <td className={cn("w-12 px-3", pinClass("__expand"))} style={pinStyle("__expand")}>
                        {canExpand && (
                          <button type="button" aria-expanded={isExpanded} aria-label={isExpanded ? text.collapseDetails : text.expandDetails} onClick={() => toggleExpanded(key)}
                            className="flex size-7 items-center justify-center rounded-lg text-fg-grey-700 hover:bg-fg-grey-100 cursor-pointer">
                            <AltArrowRightLinear size={14} className={cn("motion-safe:transition-transform", isExpanded && "rotate-90")} />
                          </button>
                        )}
                      </td>
                    )}
                    {columns.map((col, colIndex) => {
                      const content = col.edit ? <EditableCell row={row} edit={col.edit} text={text}>{col.render(row, rowIndex)}</EditableCell> : col.render(row, rowIndex);
                      const treeCell = getRowChildren && colIndex === 0;
                      return (
                        <td
                          key={col.key}
                          data-col-key={col.key}
                          data-forge-table-identity={isTableIdentityColumn(col, colIndex) ? "" : undefined}
                          data-pinned={col.pinned}
                          {...columnAlignDataAttrs(col)}
                          className={cn(tableColumnClass(col, colIndex, "body"), pinClass(col.key, col.pinned))}
                          style={{ ...tableColumnStyle(col, colIndex), ...columnWidthStyle(col), ...pinStyle(col.key, col.pinned) }}
                        >
                          <TableColumnAlignContext.Provider
                            value={{ align: resolveTableColumnAlign(col), columnKey: col.key }}
                          >
                            {treeCell ? (
                              <div className="flex min-w-0 items-center gap-1" style={{ paddingLeft: depth * 20 }}>
                                {item.hasChildren ? (
                                  <button type="button" aria-expanded={isExpanded} aria-label={isExpanded ? text.collapseChildren : text.expandChildren} onClick={() => toggleExpanded(key)}
                                    className="-ml-1 flex size-6 shrink-0 items-center justify-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 cursor-pointer">
                                    <AltArrowRightLinear size={14} className={cn("motion-safe:transition-transform", isExpanded && "rotate-90")} />
                                  </button>
                                ) : <span aria-hidden className="w-6 shrink-0" />}
                                <div className="min-w-0 flex-1">{content}</div>
                              </div>
                            ) : content}
                          </TableColumnAlignContext.Provider>
                        </td>
                      );
                    })}
                  </tr>
                  {hasExpandColumn && canExpand && isExpanded && (
                    <tr data-forge-table-expanded className="border-b border-fg-grey-200 bg-fg-grey-50">
                      <td colSpan={colSpan} className="px-6 py-4">{expandable!.render(row, rowIndex)}</td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {virtual && endIndex < flat.length && <tr aria-hidden data-forge-table-spacer="after" style={{ height: (flat.length - endIndex) * rowHeight }} />}
            {rows.length === 0 && loading && Array.from({ length: 5 }, (_, index) => (
              <tr key={`skeleton-${index}`} aria-hidden className="border-b border-fg-grey-200 bg-background">
                {Array.from({ length: colSpan }, (_, cell) => (
                  <td key={cell} className="px-5 py-4"><span className="forge-skeleton block h-4 rounded-md bg-fg-grey-100" style={{ width: cell === 0 && showCheckbox ? 20 : `${60 + ((index * 7 + cell * 13) % 35)}%` }} /></td>
                ))}
              </tr>
            ))}
            {rows.length === 0 && !loading && (
              <tr className="border-b border-fg-grey-200 bg-background">
                <td
                  colSpan={colSpan}
                  className="px-5 py-10 text-center text-sm text-fg-grey-700"
                >
                  {emptyState === undefined ? pagingLabels(locale).noData : emptyState}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {loading && rows.length > 0 && (
        <div className="absolute inset-0 z-[3] flex items-center justify-center bg-background/60">
          <span role="status" className="inline-flex items-center gap-2 text-sm text-fg-grey-700">
            <span aria-hidden className="forge-spinner inline-block size-6 rounded-full border-[2.5px] border-fg-grey-200 border-t-accent" />
            {text.loading}
          </span>
        </div>
      )}
    </div>
  );
  return <TableActionLabels.Provider value={text.actions}>{grid}</TableActionLabels.Provider>;
}

export function ColumnSettingsButton<T>({ columns, hidden, onChange, locale = "zh" }: { columns: ColumnDef<T>[]; hidden: ReadonlySet<string>; onChange: (keys: Set<string>) => void; locale?: PagingLocale }) {
  const text = tableLabels(locale);
  const hideable = columns.filter((column) => column.hideable !== false);
  const visibleCount = columns.filter((column) => !hidden.has(column.key)).length;
  return (
    <DropdownMenu
      align="end"
      trigger={<button type="button" aria-label={text.columnSettings} title={text.columnSettings} className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-fg-grey-700 outline outline-1 outline-offset-[-1px] outline-fg-grey-200 hover:bg-fg-grey-100"><ListCheckLinear size={18} /></button>}
      items={[{ type: "group", label: text.visibleColumns, items: hideable.map((column) => ({
        type: "checkbox" as const,
        label: typeof column.header === "string" && column.header ? column.header : column.key,
        checked: !hidden.has(column.key),
        // Keep at least one column on screen.
        disabled: !hidden.has(column.key) && visibleCount <= 1,
        onCheckedChange: (checked: boolean) => {
          const next = new Set(hidden);
          if (checked) next.delete(column.key); else next.add(column.key);
          onChange(next);
        },
      })) }]}
    />
  );
}

export function useHiddenColumns(hiddenColumnKeys: ReadonlySet<string> | undefined, onChange: ((keys: Set<string>) => void) | undefined) {
  const [own, setOwn] = useState<Set<string>>(() => new Set());
  const hidden = hiddenColumnKeys ?? own;
  const set = (next: Set<string>) => { if (hiddenColumnKeys === undefined) setOwn(next); onChange?.(next); };
  return [hidden, set] as const;
}

export function BulkActionBar({ count, onClear, children, locale = "zh" }: { count: number; onClear: () => void; children: ReactNode; locale?: PagingLocale }) {
  const text = tableLabels(locale);
  return (
    <div role="region" aria-label={text.bulkActions} className="self-stretch flex flex-wrap items-center gap-3 border-t border-fg-grey-200 bg-fg-blue-50 px-5 py-2.5">
      <span className="text-sm font-medium tracking-fg text-fg-black">{text.selectedCount(count)}</span>
      <div className="flex flex-1 flex-wrap items-center gap-2">{children}</div>
      <button type="button" onClick={onClear} className="text-sm font-medium tracking-fg text-fg-blue cursor-pointer hover:underline">{text.clearSelection}</button>
    </div>
  );
}

export function PageSizeAndJumper({ pageSize, pageSizeOptions, onPageSizeChange, showQuickJumper, totalPages, onPageChange, locale = "zh" }: {
  pageSize?: number; pageSizeOptions?: number[]; onPageSizeChange?: (size: number) => void;
  showQuickJumper?: boolean; totalPages: number; onPageChange?: (page: number) => void; locale?: PagingLocale;
}) {
  const [jump, setJump] = useState("");
  const text = pagingLabels(locale);
  const total = normalizeTotalPages(totalPages);
  // Keep the current size selectable/visible even when the caller's options leave it out.
  const sizeOptions = normalizePageSizeOptions(pageSizeOptions, pageSize);
  const showSize = sizeOptions.length > 0 && Boolean(onPageSizeChange);
  const showJumper = Boolean(showQuickJumper) && total > 0;
  if (!showSize && !showJumper) return null;
  const currentSize = isPageSize(pageSize) ? Math.floor(pageSize) : sizeOptions[0];
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm tracking-fg text-fg-grey-700">
      {showSize ? (
        <span className="inline-flex items-center gap-2">
          {text.rowsPerPage}
          <ToolbarSelectDropdown
            value={String(currentSize)}
            ariaLabel={text.rowsPerPageValue(currentSize)}
            options={sizeOptions.map((size) => ({ label: text.pageSizeOption(size), value: String(size) }))}
            onChange={(value) => {
              const size = Number(value);
              if (isPageSize(size) && size !== currentSize) onPageSizeChange?.(size);
            }}
          />
        </span>
      ) : null}
      {showJumper && (
        <label className="inline-flex items-center gap-2">
          {text.goToPrefix}
          <input
            inputMode="numeric"
            aria-label={text.goToPage}
            value={jump}
            disabled={!onPageChange}
            onChange={(event) => setJump(event.target.value.replace(/\D/g, ""))}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing || !jump) return;
              event.preventDefault();
              const page = clampPageRequest(Number(jump), total);
              if (page !== undefined) onPageChange?.(page);
              setJump("");
            }}
            className="h-10 w-16 rounded-full bg-background px-3 text-center text-sm text-fg-black outline outline-1 outline-offset-[-1px] outline-fg-grey-200 focus:outline-2 focus:outline-focus disabled:cursor-not-allowed disabled:opacity-40"
          />
          {text.goToSuffix}
        </label>
      )}
    </div>
  );
}


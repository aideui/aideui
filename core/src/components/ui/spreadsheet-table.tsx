"use client";

import { useRef, useState, type Key, type ReactNode } from "react";
import { DataTable } from "./data-table";
import { cn } from "../../lib/utils";

type Point = { row: number; col: number };
type Row = { id: number; values: string[] };
type Sheet = {
  rows: Row[];
  sort?: { col: number; direction: "asc" | "desc" };
};

export type SpreadsheetTableProps = {
  title: string;
  /** Keep the column order fixed for this sheet. */
  headers: readonly string[];
  /** Initial text values, one array per row. Remount to replace the dataset. */
  defaultRows: readonly (readonly string[])[];
  onChange?: (rows: string[][]) => void;
  renderCell?: (value: string, column: number) => ReactNode;
  locale?: "zh" | "en";
};

export function SpreadsheetTable({ title, headers, defaultRows, onChange, renderCell, locale = "zh" }: SpreadsheetTableProps) {
  const en = locale === "en";
  const root = useRef<HTMLDivElement>(null);
  const nextId = useRef(defaultRows.length);
  const [sheet, setSheet] = useState<Sheet>(() => ({
    rows: defaultRows.map((values, id) => ({ id, values: headers.map((_, i) => values[i] ?? "") })),
  }));
  const [past, setPast] = useState<Sheet[]>([]);
  const [future, setFuture] = useState<Sheet[]>([]);
  const [checked, setChecked] = useState<Set<Key>>(new Set());
  const [anchor, setAnchor] = useState<Point>({ row: 0, col: 0 });
  const [cursor, setCursor] = useState(anchor);
  const [editing, setEditing] = useState(false);
  const editingRef = useRef(false);
  const top = Math.min(anchor.row, cursor.row), bottom = Math.max(anchor.row, cursor.row);
  const left = Math.min(anchor.col, cursor.col), right = Math.max(anchor.col, cursor.col);
  const { rows, sort } = sheet;
  const select = (point: Point, extend = false) => {
    if (!extend) setAnchor(point);
    setCursor(point);
  };
  const focusCell = ({row, col}: Point) => {
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-sheet-cell="${row}-${col}"]`)?.focus());
  };
  function apply(next: Sheet) {
    setSheet(next);
    onChange?.(next.rows.map(row => [...row.values]));
  }
  function commit(next: Sheet) {
    setPast([...past.slice(-49), sheet]);
    setFuture([]);
    apply(next);
  }
  function history(redo: boolean) {
    const stack = redo ? future : past;
    const next = stack.at(-1);
    if (!next) return;
    setPast(redo ? [...past, sheet] : past.slice(0, -1));
    setFuture(redo ? future.slice(0, -1) : [...future, sheet]);
    select({ ...cursor, row: Math.max(0, Math.min(cursor.row, next.rows.length - 1)) });
    apply(next);
  }
  function blank() {
    return { id: nextId.current++, values: headers.map(() => "") };
  }
  function write(start: Point, cells: string[][]) {
    const next = rows.slice();
    let changed = false;
    cells.forEach((line, offset) => {
      const index = start.row + offset;
      const row = next[index] ?? blank();
      const values = row.values.slice();
      line.slice(0, headers.length - start.col).forEach((value, col) => {
        values[start.col + col] = value;
      });
      if (!next[index] || values.some((value, i) => value !== row.values[i])) {
        changed = true;
        next[index] = { ...row, values };
      }
    });
    if (changed) commit({ rows: next });
  }
  function edit(point: Point) {
    editingRef.current = true;
    select(point);
    setEditing(true);
  }
  function finish(point: Point, value?: string) {
    if (!editingRef.current) return;
    editingRef.current = false;
    if (value !== undefined) write(point, [[value]]);
    setEditing(false);
  }
  const action = "cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-fg-black hover:bg-fg-grey-100 disabled:cursor-default disabled:text-fg-grey-500";
  return <div ref={root} className="w-full min-w-0"
    onKeyDown={event => {
      if (event.target instanceof HTMLInputElement && event.target.type === "text") return;
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      history(key === "y" || event.shiftKey);
    }}>
    <DataTable<Row> title={title} rows={rows} getRowKey={row => row.id} locale={locale}
      showCheckbox selectedRowKeys={checked} onSelectedRowKeysChange={setChecked}
      headerActions={<div className="flex gap-1">
        <button type="button" className={action} disabled={!past.length} onClick={() => history(false)}>{en ? "Undo" : "撤销"}</button>
        <button type="button" className={action} disabled={!future.length} onClick={() => history(true)}>{en ? "Redo" : "重做"}</button>
      </div>}
      sortColumnKey={sort && String(sort.col)} sortDirection={sort?.direction}
      onSort={key => {
        const col = Number(key);
        const direction = sort?.col === col && sort.direction === "asc" ? "desc" : "asc";
        const sorted = [...rows].sort((a, b) => a.values[col].localeCompare(b.values[col], locale, { numeric: true }) * (direction === "asc" ? 1 : -1));
        commit({ rows: sorted, sort: { col, direction } });
        select({ ...cursor, row: Math.max(0, sorted.indexOf(rows[cursor.row])) });
      }}
      columns={headers.map((header, col) => ({
        key: String(col), header, sortable: true, minWidth: 144,
        render: (item: Row, row: number) => {
          const point = { row, col };
          const active = cursor.row === row && cursor.col === col;
          const selected = top <= row && row <= bottom && left <= col && col <= right;
          const value = item.values[col];
          const label = header + " · " + (row + 1);
          if (active && editing) return <input autoFocus type="text" aria-label={label} defaultValue={value}
            className="w-full min-w-0 rounded bg-background px-2 py-1 text-sm text-fg-black outline-2 outline-fg-blue"
            onFocus={event => event.currentTarget.select()}
            onKeyDown={event => {
              if (event.nativeEvent.isComposing || !["Enter", "Escape"].includes(event.key)) return;
              event.preventDefault();
              finish(point, event.key === "Enter" ? event.currentTarget.value : undefined);
              focusCell(point);
            }}
            onBlur={event => finish(point, event.currentTarget.value)} />;
          return <button type="button" data-sheet-cell={row + "-" + col} tabIndex={active ? 0 : -1}
            aria-label={label + " · " + value} aria-pressed={selected}
            className={cn("block w-full min-w-0 cursor-cell truncate rounded px-2 py-1.5 text-left text-sm text-fg-black select-none focus-visible:outline-2 focus-visible:outline-fg-blue",
              selected && "bg-fg-blue/10", active && "outline outline-fg-blue")}
            onMouseDown={event => {
              if (event.button !== 0) return;
              const input = root.current?.querySelector<HTMLInputElement>('input[type="text"]');
              if (input) finish(cursor, input.value);
              select(point, event.shiftKey);
            }}
            onMouseEnter={event => { if (event.buttons === 1) select(point, true); }}
            onClick={event => { if (event.detail === 0) select(point, event.shiftKey); }}
            onDoubleClick={() => edit(point)}
            onKeyDown={event => {
              const { key } = event;
              if (key === "Enter" || key === "F2") {
                event.preventDefault();
                edit(cursor);
              } else if (key === "Escape") select(cursor);
              else if (key === "Delete" || key === "Backspace") {
                event.preventDefault();
                write({ row: top, col: left }, Array.from({length: bottom - top + 1}, () => Array(right - left + 1).fill("")));
              } else if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(key)) {
                event.preventDefault();
                const next = {
                  row: Math.max(0, Math.min(rows.length - 1, cursor.row + Number(key === "ArrowDown") - Number(key === "ArrowUp"))),
                  col: Math.max(0, Math.min(headers.length - 1, cursor.col + Number(key === "ArrowRight") - Number(key === "ArrowLeft"))),
                };
                select(next, event.shiftKey);
                focusCell(next);
              }
            }}
            onCopy={event => {
              event.preventDefault();
              event.clipboardData.setData("text/plain", rows.slice(top, bottom + 1).map(r => r.values.slice(left, right + 1).join("\t")).join("\n"));
            }}
            onPaste={event => {
              const text = event.clipboardData.getData("text/plain");
              if (!text) return;
              event.preventDefault();
              const cells = text.replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n").map(line => line.split("\t"));
              write({ row: top, col: left }, cells);
              const end = { row: top + cells.length - 1, col: Math.min(headers.length - 1, left + cells.reduce((width, line) => Math.max(width, line.length), 1) - 1) };
              setAnchor({ row: top, col: left });
              setCursor(end);
              focusCell(end);
            }}>{value ? renderCell?.(value, col) ?? value : "—"}</button>;
        },
      }))}
      footerLeft={<button type="button" className={action} onClick={() => {
        const point = { row: rows.length, col: 0 };
        commit({ rows: [...rows, blank()] });
        select(point);
        focusCell(point);
      }}>{en ? "+ Add row" : "＋ 添加行"}</button>}
      footerRight={<span className="text-xs text-fg-grey-800">{en ? "Double-click to edit" : "双击编辑"}</span>}
    />
  </div>;
}

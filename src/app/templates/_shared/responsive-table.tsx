"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Button, ButtonGroup, DataTable, DropdownMenu, IconButton, Toolbar, cn,
  type ColumnDef, type DataTableProps, type DropdownMenuActionEntry,
} from "@aideui/core";
import { AltArrowDownLinear, AltArrowUpLinear, MenuDotsBold } from "@aideui/core/icons";
import { downloadCsv } from "./download-csv";
import { useTemplateMobile } from "./use-template-mobile";

export type RecordSummary = {
  title: string;
  subtitle: string;
  value?: string;
  meta?: string;
  href: string;
  ariaLabel: string;
  actions: DropdownMenuActionEntry[];
};

function SummaryRow({ record, status }: { record: RecordSummary; status: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 whitespace-normal tracking-fg wrap-anywhere">
      <div className="flex items-start justify-between gap-2">
        <Link href={record.href} aria-label={record.ariaLabel}
          className="flex min-w-0 flex-col gap-0.5 rounded-md focus-visible:outline-2 focus-visible:outline-fg-blue">
          <span className="text-sm font-semibold leading-5 text-fg-black hover:underline">{record.title}</span>
          <span className="text-xs leading-4.5 text-fg-grey-700">{record.subtitle}</span>
          {record.meta && <span className="text-xs leading-4.5 text-fg-grey-700">{record.meta}</span>}
        </Link>
        <DropdownMenu align="end" items={record.actions} trigger={
          <IconButton size="md" variant="ghost" color="grey" aria-label={`Actions for ${record.title}, ${record.subtitle}`}>
            <MenuDotsBold size={18} />
          </IconButton>
        } />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 [&>div]:min-h-0">
        {record.value && <span className="text-sm font-semibold tabular-nums text-fg-black">{record.value}</span>}
        {status}
      </div>
    </div>
  );
}

type ResponsiveTableProps<T> = DataTableProps<T> & {
  label: string;
  exportName: string;
  selectedItems: T[];
  summary: (row: T) => RecordSummary;
};

/** Keep one grid and its controlled list state as the available space changes. */
export function ResponsiveTable<T extends { id: string }>({
  columns, label, exportName, selectedItems, summary, className, tableMinWidth, maxHeight, ...table
}: ResponsiveTableProps<T>) {
  const container = useRef<HTMLDivElement>(null);
  const phone = useTemplateMobile();
  const [measuredNarrow, setMeasuredNarrow] = useState<boolean>();
  const [fullTable, setFullTable] = useState(false);
  // A tablet with the navigation open can have less space than a phone in landscape.
  useLayoutEffect(() => {
    const element = container.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setMeasuredNarrow(entry.contentRect.width < 720));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const narrow = measuredNarrow ?? phone;
  const compact = narrow && !fullTable;
  const status = columns.find(column => column.key === "status");
  const compactColumns: ColumnDef<T>[] = [{
    key: "summary", header: label, width: "w-auto",
    render: (row, index) => <SummaryRow record={summary(row)} status={status?.render(row, index)} />,
  }];
  const sortable = columns.filter(column => column.sortable);
  const active = sortable.find(column => column.key === table.sortColumnKey);
  const ascending = active && table.sortDirection === "asc";
  const { onSort, onSelectedRowKeysChange } = table;

  return (
    <div ref={container} className="flex w-full min-w-0 flex-col gap-3">
      {narrow && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ButtonGroup items={[{ label: "List" }, { label: "Table" }]} ariaLabel={`${label} view`}
            shape="pill" activeIndex={fullTable ? 1 : 0} onChange={index => setFullTable(index === 1)} />
          {onSort && sortable.length > 0 && (
            <DropdownMenu align="end" trigger={
              <Button color="grey" variant="tertiary"
                aria-label={active ? `Sort by ${active.header}, ${ascending ? "ascending" : "descending"}` : "Sort by"}
                iconRight={ascending ? <AltArrowUpLinear size={16} /> : <AltArrowDownLinear size={16} />}>
                {active?.header ?? "Sort by"}
              </Button>
            } items={sortable.map(column => ({
              key: column.key, label: column.header,
              description: active === column && ascending ? "Sort descending" : "Sort ascending",
              onSelect: () => onSort(column.key),
            }))} />
          )}
        </div>
      )}
      {onSelectedRowKeysChange && selectedItems.length > 0 && (
        <Toolbar locale="en" selection={{
          count: selectedItems.length,
          clearLabel: "Clear",
          onClear: () => onSelectedRowKeysChange(new Set()),
          actions: (
            <Button size="sm"
              onClick={() => downloadCsv(`${exportName}-selected.csv`, selectedItems)}>
              Export selected
            </Button>
          ),
        }} />
      )}
      <DataTable locale="en" {...table}
        columns={compact ? compactColumns : columns}
        tableMinWidth={compact ? 0 : tableMinWidth}
        maxHeight={narrow ? undefined : maxHeight}
        className={cn(className, compact && "[&_table]:table-fixed [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-3 [&_tr>:first-child]:w-10 [&_tr>:first-child]:pr-0")}
      />
    </div>
  );
}

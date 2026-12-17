"use client";

import { Suspense, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AddCircleLinear,
  CloudDownloadLinear,
  EyeLinear,
  MagniferLinear,
  PenLinear,
  TrashBinTrashLinear,
} from "@aideui/core/icons";
import {
  Button,
  ConfirmationDialog,
  EmptyState,
  IconButton,
  Toolbar,
  ToolbarActions,
  ToolbarSearchInput,
  ToolbarSelectDropdown,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { downloadCsv } from "../_shared/download-csv";
import { useLocalList } from "../_shared/use-local-list";
import { ResponsiveTable, type RecordSummary } from "../_shared/responsive-table";
import { CrmPageHeader, CrmTemplateShell } from "./_chrome";
import type { CrmKind } from "./_records";
import { crmListHref, crmDetailHref, crmEditHref } from "./_routes";

type RecordRow = { id: string; status: string };

const pageSizes = [5, 10, 25, 50].map((size) => ({ label: String(size), value: String(size) }));

/** Parses "$2,121.00" style amounts; unknown text counts as 0. */
export function parseAmount(value: string) {
  const amount = Number(value.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(amount) ? amount : 0;
}

export const formatAmount = (value: number) =>
  value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

export const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

export interface CrmRecordListProps<T extends RecordRow> {
  kind: CrmKind;
  /** Page title and breadcrumb label, e.g. "Customer". */
  title: string;
  /** Lowercase singular/plural nouns used in labels, e.g. ["customer", "customers"]. */
  noun: [singular: string, plural: string];
  rows: T[];
  remove: (id: string) => void;
  /** Domain columns; the actions column is appended here. */
  columns: ColumnDef<T>[];
  statuses: readonly T["status"][];
  /** Name that tells records apart in aria-labels and the delete dialog. */
  label: (row: T) => string;
  /** Narrow-screen card text; link, aria-label and actions are added by the list. */
  compact: (row: T) => Pick<RecordSummary, "title" | "subtitle" | "value" | "meta">;
  /** Text matched by the search box. */
  searchText: (row: T) => string[];
  sortBy: Record<string, (row: T) => string | number>;
  tableMinWidth: number;
  /** Optional summary cards, computed by the page from real rows. */
  summary?: ReactNode;
}

export function CrmRecordList<T extends RecordRow>(props: CrmRecordListProps<T>) {
  return (
    <Suspense fallback={null}>
      <CrmRecordListContent {...props} />
    </Suspense>
  );
}

function CrmRecordListContent<T extends RecordRow>({
  kind,
  title,
  noun: [singular, plural],
  rows,
  remove,
  columns,
  statuses,
  label,
  compact,
  searchText,
  sortBy,
  tableMinWidth,
  summary,
}: CrmRecordListProps<T>) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialStatus = searchParams.get("status") ?? "";
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [status, setStatus] = useState<string>((statuses as readonly string[]).includes(initialStatus) ? initialStatus : "");
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null);
  // Query string whose legacy dialog was already answered; stops it reopening on the next row before the URL updates.
  const [handledQuery, setHandledQuery] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();
  const { table, filtered, size, setSize, resetFilters, clearSelection, selectedItems } = useLocalList(rows, {
    sortBy,
    filter: (row: T) =>
      (!status || row.status === status) &&
      (!needle || searchText(row).some((text) => text.toLowerCase().includes(needle))),
    initialSize: 10,
  });

  // Legacy preview links: ?dialog=edit… goes to the canonical edit form, ?dialog=delete… asks for confirmation.
  const currentQuery = searchParams.toString();
  const dialog = handledQuery === currentQuery ? null : searchParams.get("dialog");
  const ids = searchParams.getAll("id");
  const legacyEdit = dialog?.startsWith("edit") ?? false;
  const legacyDelete = dialog?.startsWith("delete") ?? false;
  // Only an id-less preview link falls back to the first row; an explicit id never resolves to someone else.
  const previewId = ids.length > 1 ? undefined : ids[0] ?? rows[0]?.id;

  useEffect(() => {
    if (legacyEdit) router.replace(previewId ? crmEditHref(kind, previewId) : crmListHref(kind));
  }, [legacyEdit, previewId, kind, router]);

  const urlDeleteTarget = legacyDelete ? rows.find((row) => row.id === previewId) ?? null : null;
  const target = deleteTarget ?? urlDeleteTarget;

  const closeDelete = () => {
    setDeleteTarget(null);
    if (searchParams.get("dialog")) {
      setHandledQuery(currentQuery);
      router.replace(crmListHref(kind));
    }
  };
  const confirmDelete = () => {
    if (target) remove(target.id);
    clearSelection();
    closeDelete();
  };

  const hasFilters = Boolean(needle || status);
  const clearFilters = () => {
    setQuery("");
    setStatus("");
    resetFilters();
  };
  const addNew = () => router.push(`${crmListHref(kind)}/new`);

  const statusOptions = [
    { label: `All status (${rows.length})`, value: "" },
    ...statuses.map((value) => ({ label: `${value} (${rows.filter((row) => row.status === value).length})`, value })),
  ];

  const [primary, ...rest] = columns;
  // Shared by the desktop action buttons and the narrow-screen "more" menu.
  const viewRecord = (row: T) => router.push(crmDetailHref(kind, row.id));
  const editRecord = (row: T) => router.push(crmEditHref(kind, row.id));
  const recordSummary = (row: T): RecordSummary => ({
    ...compact(row),
    href: crmDetailHref(kind, row.id),
    ariaLabel: `Open ${label(row)}`,
    actions: [
      { label: "View", onSelect: () => viewRecord(row) },
      { label: "Edit", onSelect: () => editRecord(row) },
      { label: "Delete", onSelect: () => setDeleteTarget(row), danger: true },
    ],
  });
  const recordLink = (row: T, content: ReactNode) => (
    <Link
      href={crmDetailHref(kind, row.id)}
      aria-label={`Open ${label(row)}`}
      className="block min-w-0 max-w-full rounded-md hover:underline focus-visible:outline-2 focus-visible:outline-fg-blue"
    >
      {content}
    </Link>
  );
  const allColumns: ColumnDef<T>[] = [
    { ...primary, render: (row, index) => recordLink(row, primary.render(row, index)) },
    ...rest,
    {
      key: "actions",
      header: "",
      width: "w-[120px]",
      render: (row) => {
        const name = label(row);
        return (
          <div className="flex h-10 items-center justify-center gap-1">
            <IconButton variant="ghost" shape="square" size="sm" aria-label={`View ${name}`} title={`View ${name}`} onClick={() => viewRecord(row)}>
              <EyeLinear size={16} />
            </IconButton>
            <IconButton variant="ghost" shape="square" size="sm" aria-label={`Edit ${name}`} title={`Edit ${name}`} onClick={() => editRecord(row)}>
              <PenLinear size={16} />
            </IconButton>
            <IconButton variant="ghost" shape="square" size="sm" aria-label={`Delete ${name}`} title={`Delete ${name}`} onClick={() => setDeleteTarget(row)}>
              <TrashBinTrashLinear size={16} />
            </IconButton>
          </div>
        );
      },
    },
  ];

  const targetName = target ? label(target) : "";

  return (
    <CrmTemplateShell>
      <div className="@container/crm-metrics flex min-w-0 flex-col gap-3 lg:gap-5">
        <CrmPageHeader
          variant="collection"
          title={title}
          current={title}
          secondaryAction={{
            label: "Export",
            icon: <CloudDownloadLinear size={18} />,
            disabled: filtered.length === 0,
            ariaLabel: `Export ${filtered.length} ${filtered.length === 1 ? singular : plural} as CSV`,
            onClick: () => downloadCsv(`crm-${kind}.csv`, filtered),
          }}
          primaryAction={{ label: "Add New", icon: <AddCircleLinear size={18} />, onClick: addNew }}
        />
        {summary ? (
          // The named container also compacts CrmMetricCard when three full cards do not fit.
          <section
            aria-label={`${title} summary`}
            className="fg-scrollbar-thin -mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-1 [&>*]:w-[min(214px,85%)] [&>*]:shrink-0 [&>*]:snap-start @4xl/crm-metrics:mx-0 @4xl/crm-metrics:grid @4xl/crm-metrics:grid-cols-3 @4xl/crm-metrics:gap-5 @4xl/crm-metrics:overflow-visible @4xl/crm-metrics:p-0 @4xl/crm-metrics:[&>*]:w-auto"
          >
            {summary}
          </section>
        ) : null}
        <div className="h-px w-full bg-fg-grey-200" />
        <Toolbar
          className="flex-col gap-3 sm:max-lg:flex-col lg:flex-row lg:items-center"
          left={
            <ToolbarSearchInput
              placeholder="Search…"
              ariaLabel={`Search ${plural}`}
              value={query}
              onChange={(next) => {
                setQuery(next);
                resetFilters();
              }}
            />
          }
          right={
            <ToolbarActions className="items-center sm:max-lg:flex-wrap sm:max-lg:justify-start">
              <div role="group" aria-label="Filter by status" className="min-w-0 max-w-full">
                <ToolbarSelectDropdown
                  value={status}
                  options={statusOptions}
                  onChange={(next) => {
                    setStatus(next);
                    resetFilters();
                  }}
                />
              </div>
              <div role="group" aria-label="Rows per page" className="flex items-center gap-2">
                <span className="text-sm font-medium leading-5 tracking-fg text-fg-grey-700">Show</span>
                <ToolbarSelectDropdown fixedWidth value={String(size)} options={pageSizes} onChange={(next) => setSize(Number(next))} />
              </div>
            </ToolbarActions>
          }
        />
        {filtered.length ? (
          <ResponsiveTable<T>
            columns={allColumns}
            {...table}
            tableMinWidth={tableMinWidth}
            maxHeight={table.rows.length > 10 ? "min(640px, 70vh)" : undefined}
            label={title}
            exportName={`crm-${kind}`}
            selectedItems={selectedItems}
            summary={recordSummary}
          />
        ) : (
          <EmptyState
            size="compact"
            icon={<MagniferLinear size={24} />}
            title={hasFilters ? `No ${plural} match these filters` : `No ${plural} yet`}
            description={hasFilters ? "Try another search term or status." : `Add a ${singular} to see it here.`}
            action={
              hasFilters ? (
                <Button color="grey" variant="tertiary" onClick={clearFilters}>Clear filters</Button>
              ) : (
                <Button color="blue" variant="primary" iconLeft={<AddCircleLinear size={18} />} onClick={addNew}>Add New</Button>
              )
            }
          />
        )}
        <ConfirmationDialog
          open={target !== null}
          onOpenChange={(open) => {
            if (!open) closeDelete();
          }}
          color="red"
          icon={<TrashBinTrashLinear size={24} />}
          title={`Delete ${singular}?`}
          description={`Do you want to delete ${targetName}? This action can't be undone.`}
          confirmLabel="Delete"
          cancelLabel="Cancel"
          className="[overflow-wrap:anywhere]"
          onConfirm={confirmDelete}
        />
      </div>
    </CrmTemplateShell>
  );
}

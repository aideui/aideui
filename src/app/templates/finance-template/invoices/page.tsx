"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear, CloudDownloadLinear } from "@aideui/core/icons";
import {
  Button,
  CellActions,
  CellImageText,
  CellText,
  DataTable,
  IconButton,
  StatusBadge,
  Toolbar,
  ToolbarActions,
  ToolbarSearchInput,
  ToolbarSelectDropdown,
  ToolbarShowSelect,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { downloadCsv } from "../../_shared/download-csv";
import { useLocalList } from "../../_shared/use-local-list";
import { FinancePageHeader, FinanceTemplateShell, financeStatusColor } from "../_chrome";
import { FinanceDateFilter, matchesMonth } from "../_date-filter";
import { toInvoiceRow, type Invoice } from "../_data";
import { InvoiceDeleteConfirmDialog } from "./_invoice-dialogs";
import { deleteInvoiceRecord, downloadInvoice, getInvoiceRecord, useInvoiceRecords } from "./_invoice-store";

const pageSizeOptions = [3, 5, 10].map((size) => ({ label: String(size), value: String(size) }));
const statusOptions = [
  { label: "All status", value: "" },
  ...(["Paid", "Pending", "Overdue", "Draft"] as const).map((status) => ({ label: status, value: status })),
];
const dateValue = (text: string) => {
  const time = Date.parse(text);
  return Number.isNaN(time) ? 0 : time;
};
const amountValue = (text: string) => Number(text.replace(/[^0-9.-]/g, "")) || 0;

export default function FinanceInvoicesPage() {
  return (
    <Suspense fallback={null}>
      <FinanceInvoicesContent />
    </Suspense>
  );
}

function FinanceInvoicesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invoices = useInvoiceRecords().map(toInvoiceRow);
  const [targetId, setTargetId] = useState<string | null>(null);
  const dialog = searchParams.get("dialog");
  const fromLink = (dialog === "delete" || dialog === "invoice-delete") && searchParams.getAll("id").length === 1
    ? searchParams.get("id") : null;
  const deleteTarget = invoices.find(row => row.id === (targetId ?? fromLink));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState("");
  const needle = query.trim().toLowerCase();
  const { table, selectedItems, size, setSize, resetFilters, clearSelection } = useLocalList(invoices, {
    initialSize: 5,
    filter: (row) =>
      matchesMonth(row.invoiceDate, month) &&
      (!status || row.status === status) &&
      (!needle || [row.invoiceNumber, row.billTo, row.email, row.amount].some((text) => text.toLowerCase().includes(needle))),
    sortBy: {
      billTo: (row) => row.billTo,
      amount: (row) => amountValue(row.amount),
      invoiceDate: (row) => dateValue(row.invoiceDate),
      dueDate: (row) => dateValue(row.dueDate),
    },
  });
  const closeDialog = () => {
    setTargetId(null);
    if (dialog) router.replace("/templates/finance-template/invoices");
  };
  const confirmDelete = () => {
    if (deleteTarget) deleteInvoiceRecord(deleteTarget.id);
    closeDialog();
  };
  const download = (id: string) => {
    const record = getInvoiceRecord(id);
    if (record) downloadInvoice(record);
  };
  const columns: ColumnDef<Invoice>[] = [
    { key: "invoiceNumber", header: "ID", width: "w-[150px]", render: (row) => <CellText>{row.invoiceNumber}</CellText> },
    {
      key: "billTo",
      header: "Bill To",
      sortable: true,
      flex: true,
      render: (row) => <CellImageText src={row.avatar} title={row.billTo} subtitle={row.email} rounded="full" />,
    },
    { key: "amount", header: "Amount", sortable: true, width: "w-[150px]", render: (row) => <CellText>{row.amount}</CellText> },
    { key: "invoiceDate", header: "Inv Date", sortable: true, width: "w-[160px]", render: (row) => <CellText>{row.invoiceDate}</CellText> },
    { key: "dueDate", header: "Due Date", sortable: true, width: "w-[160px]", render: (row) => <CellText>{row.dueDate}</CellText> },
    { key: "status", header: "Status", width: "w-[130px]", render: (row) => <StatusBadge label={row.status} color={financeStatusColor[row.status]} /> },
    {
      key: "actions",
      header: "",
      width: "w-[120px]",
      render: (row) => (
        <div className="flex h-10 items-center justify-center gap-2">
          <IconButton type="button" color="grey" variant="ghost" size="sm" shape="square" aria-label={`Download invoice for ${row.billTo}`} onClick={() => download(row.id)}>
            <CloudDownloadLinear size={16} />
          </IconButton>
          <CellActions
            actions={["eye", "trash"]}
            showKebab={false}
            onAction={(action) => {
              if (action === "eye") router.push(`/templates/finance-template/invoices/${row.id}`);
              if (action === "trash") setTargetId(row.id);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-5">
        <FinancePageHeader
          variant="collection"
          title="Invoice"
          current="Invoice"
          primaryAction={{ label: "Add Invoice", icon: <AddCircleLinear size={18} />, onClick: () => router.push("/templates/finance-template/invoices/new") }}
        />
        <Toolbar
          className="gap-4 sm:max-lg:flex-col sm:max-lg:items-stretch lg:items-center"
          locale="en"
          left={
            <ToolbarSearchInput
              placeholder="Search. . ."
              ariaLabel="Search invoices"
              value={query}
              onChange={(next) => {
                setQuery(next);
                resetFilters();
              }}
            />
          }
          right={
            <ToolbarActions>
              <FinanceDateFilter label="Invoice date" dates={invoices.map((row) => row.invoiceDate)} value={month} onChange={(next) => { setMonth(next); resetFilters(); }} />
              <ToolbarSelectDropdown
                value={status}
                options={statusOptions}
                onChange={(next) => {
                  setStatus(next);
                  resetFilters();
                }}
              />
              <ToolbarShowSelect locale="en" value={String(size)} options={pageSizeOptions} onChange={(next) => setSize(Number(next))} />
            </ToolbarActions>
          }
          selection={{
            count: selectedItems.length,
            onClear: clearSelection,
            actions: (
              <Button color="blue" variant="tertiary" size="sm" onClick={() => downloadCsv("finance-invoices-selected.csv", selectedItems)}>
                Export selected
              </Button>
            ),
          }}
        />
        <DataTable<Invoice> locale="en" columns={columns} {...table} color="blue" checkboxColor="blue" />
        <InvoiceDeleteConfirmDialog
          open={!!deleteTarget}
          title="Delete Invoice?"
          description={deleteTarget ? `Do you want to delete invoice ${deleteTarget.invoiceNumber} for ${deleteTarget.billTo}? This action can't be undone` : "Do you want to delete this invoice? This action can't be undone"}
          onCancel={closeDialog}
          onConfirm={confirmDelete}
        />
      </div>
    </FinanceTemplateShell>
  );
}

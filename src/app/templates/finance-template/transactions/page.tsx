"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear, CloudDownloadLinear } from "@aideui/core/icons";
import {
  CellActions,
  CellTextSubtitle,
  DataTable,
  StatusBadge,
  ToolbarActions,
  ToolbarSelectDropdown,
  ToolbarShowSelect,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { downloadCsv } from "../../_shared/download-csv";
import {
  ProtaskDeleteDialog,
  ProtaskEditDialog,
  ProtaskFormDialog,
  ProtaskSaveChangesDialog,
  ProtaskViewDialog,
} from "../../_shared/protask-actions";
import { useLocalList } from "../../_shared/use-local-list";
import { FinanceBudgetPanel, FinanceExpenseGauge, FinanceSurface, FinanceTransactionCell } from "@/blocks/finance-workspace/finance-workspace";
import { FinancePageHeader, FinanceTemplateShell, transactionStatusColor } from "../_chrome";
import { FinanceDateFilter, matchesMonth } from "../_date-filter";
import { transactions, type Transaction } from "../_data";

function transactionAccent(row: Transaction): "purple" | "green" | "blue" | "yellow" | "red" | "cyan" {
  if (row.category === "Housing" || row.category === "Transfer") return "blue";
  if (row.category === "Food" || row.category === "Shopping") return "purple";
  if (row.category === "Received") return "red";
  if (row.category === "Transportation") return "green";
  if (row.category === "Savings") return "cyan";
  return "yellow";
}

const pageSizeOptions = [3, 5, 10].map((size) => ({ label: String(size), value: String(size) }));
const statusOptions = [
  { label: "All status", value: "" },
  ...(["Success", "Pending", "Canceled"] as const).map((status) => ({ label: status, value: status })),
];
const dateValue = (text: string) => {
  const time = Date.parse(text);
  return Number.isNaN(time) ? 0 : time;
};
const amountValue = (text: string) => Number(text.replace(/[^0-9.-]/g, "")) || 0;

const transactionStatuses = ["Success", "Pending", "Canceled"] as const;
const amountPattern = /^([+-])?\s*\$?\s*(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/;

type TransactionDraft = Pick<Transaction, "name" | "business" | "amount" | "status">;

function parseTransactionValues(values: string[]): { error?: string; draft?: TransactionDraft } {
  const [name = "", business = "", amountText = "", statusText = ""] = values.map((value) => value.trim());
  if (!name) return { error: "Name is required." };
  if (!business) return { error: "Business is required." };
  const match = amountPattern.exec(amountText);
  const magnitude = match ? Number(match[2].replace(/,/g, "") + (match[4] ?? "")) : NaN;
  if (!match || !Number.isSafeInteger(Math.round(magnitude * 100)) || magnitude <= 0) return { error: "Enter a valid amount greater than zero, e.g. -$25.00." };
  const status = statusText ? transactionStatuses.find((option) => option.toLowerCase() === statusText.toLowerCase()) : "Pending";
  if (!status) return { error: "Status must be Success, Pending or Canceled." };
  const formatted = magnitude.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { draft: { name, business, amount: `${match[1] ?? "-"}$${formatted}`, status } };
}

const formatDemoDate = (now: Date) => ({
  date: now.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }),
  time: now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
});

export default function FinanceTransactionsPage() {
  return (
    <Suspense fallback={null}>
      <FinanceTransactionsContent />
    </Suspense>
  );
}

function FinanceTransactionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<Transaction[]>(transactions);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [pendingEdit, setPendingEdit] = useState<{ id: string; draft: TransactionDraft } | null>(null);
  const [addOpenLocal, setAddOpenLocal] = useState(false);
  const [addDismissed, setAddDismissed] = useState(false);
  const nextId = useRef(0);
  const dialog = searchParams.get("dialog");
  const addOpen = addOpenLocal || (!addDismissed && (dialog === "add-payment" || dialog === "add"));
  const viewTarget = items.find((row) => row.id === viewId);
  const deleteTarget = items.find((row) => row.id === deleteId);
  const editTarget = items.find((row) => row.id === editId);
  const pendingTarget = pendingEdit ? items.find((row) => row.id === pendingEdit.id) : undefined;
  const [status, setStatus] = useState("");
  const [month, setMonth] = useState("");
  const { table, filtered, size, setSize, resetFilters, clearSelection } = useLocalList(items, {
    initialSize: 5,
    filter: (row) => matchesMonth(row.date, month) && (!status || row.status === status),
    sortBy: {
      name: (row) => row.name,
      amount: (row) => amountValue(row.amount),
      date: (row) => dateValue(`${row.date} ${row.time}`),
    },
  });
  const closeDialog = () => {
    setViewId(null);
    setDeleteId(null);
    setEditId(null);
    setPendingEdit(null);
    setAddOpenLocal(false);
    setAddDismissed(true);
    if (dialog) router.replace("/templates/finance-template/transactions");
  };
  const addPayment = (values: string[]) => {
    const { draft } = parseTransactionValues(values);
    if (!draft) return;
    nextId.current += 1;
    const record: Transaction = {
      id: `TRX-LOCAL-${nextId.current}`,
      category: "Payment",
      iconUrl: transactions[0]?.iconUrl ?? "",
      ...formatDemoDate(new Date()),
      ...draft,
    };
    setItems((current) => [record, ...current]);
    setStatus("");
    setMonth("");
    resetFilters();
    closeDialog();
  };
  const stageEdit = (values: string[]) => {
    const { draft } = parseTransactionValues(values);
    if (!draft || !editTarget) return;
    setPendingEdit({ id: editTarget.id, draft });
    setEditId(null);
  };
  const saveEdit = () => {
    if (!pendingEdit) return;
    const { id, draft } = pendingEdit;
    setItems((current) => current.map((row) => (row.id === id ? { ...row, ...draft } : row)));
    clearSelection();
    closeDialog();
  };
  const deleteTransaction = () => {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setItems((current) => current.filter((row) => row.id !== id));
    clearSelection();
    closeDialog();
  };
  const columns: ColumnDef<Transaction>[] = [
    { key: "name", header: "Name/Business", sortable: true, flex: true, render: (row) => <FinanceTransactionCell title={row.name} subtitle={row.business} color={transactionAccent(row)} /> },
    { key: "amount", header: "Amount", sortable: true, width: "w-[170px]", render: (row) => <span className={row.amount.startsWith("+") ? "text-sm font-medium leading-5 text-fg-green-500" : "text-sm font-medium leading-5 text-fg-black"}>{row.amount}</span> },
    { key: "date", header: "Date & Time", sortable: true, width: "w-[180px]", render: (row) => <CellTextSubtitle title={row.date} subtitle={row.time} /> },
    { key: "status", header: "Status", width: "w-[140px]", render: (row) => <StatusBadge label={row.status} color={transactionStatusColor[row.status]} /> },
    {
      key: "actions",
      header: "",
      width: "w-[100px]",
      render: (row) => (
        <CellActions
          actions={["eye", "pen", "trash"]} showKebab={false}
          onAction={(action) => {
            if (action === "eye") setViewId(row.id);
            if (action === "pen") setEditId(row.id);
            if (action === "trash") setDeleteId(row.id);
          }}
        />
      ),
    },
  ];

  return (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-5">
        <FinancePageHeader
          variant="collection"
          title="Transactions"
          current="Transactions"
          secondaryAction={{
            label: "Download Report",
            icon: <CloudDownloadLinear size={18} />,
            disabled: filtered.length === 0,
            ariaLabel: `Download ${filtered.length} transactions as CSV`,
            onClick: () => downloadCsv("finance-transactions.csv", filtered),
          }}
          primaryAction={{
            label: "Add Payment",
            icon: <AddCircleLinear size={18} />,
            onClick: () => {
              setAddDismissed(false);
              setAddOpenLocal(true);
            },
          }}
        />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5">
            <FinanceSurface title="All Expenses">
              <FinanceExpenseGauge />
            </FinanceSurface>
            <FinanceBudgetPanel />
          </aside>

          <DataTable<Transaction>
            title="Transaction"
            subtitle={`All your transactions · ${filtered.length === items.length ? items.length : `${filtered.length} of ${items.length}`}`}
            headerActions={
              <ToolbarActions>
                <FinanceDateFilter label="Transaction date" dates={items.map((row) => row.date)} value={month} onChange={(next) => { setMonth(next); resetFilters(); }} />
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
            locale="en"
            columns={columns}
            {...table}
            showCheckbox={false}
            color="blue"
          />
        </div>
        <ProtaskDeleteDialog
          open={!!deleteTarget}
          title="Delete Transaction?"
          description={`Delete the transaction “${deleteTarget?.name}” from this demo?`}
          onClose={closeDialog}
          onConfirm={deleteTransaction}
        />
        <ProtaskViewDialog
          open={!!viewTarget}
          title="Transaction Details"
          fields={[
            { label: "Name", value: viewTarget?.name ?? "" },
            { label: "Business", value: viewTarget?.business ?? "" },
            { label: "Category", value: viewTarget?.category ?? "" },
            { label: "Amount", value: viewTarget?.amount ?? "" },
            { label: "Date", value: viewTarget?.date ?? "" },
            { label: "Status", value: viewTarget?.status ?? "" },
          ]}
          onClose={closeDialog}
        />
        <ProtaskEditDialog
          open={!!editTarget}
          title="Edit Transaction"
          description="Adjust transaction fields before saving changes."
          fields={[
            { label: "Name", value: editTarget?.name ?? "" },
            { label: "Business", value: editTarget?.business ?? "" },
            { label: "Amount", value: editTarget?.amount ?? "" },
            { label: "Status", value: editTarget?.status ?? "" },
          ]}
          validate={(values) => parseTransactionValues(values).error}
          onClose={closeDialog}
          onConfirm={stageEdit}
        />
        <ProtaskFormDialog
          open={addOpen}
          title="Add Payment (local demo only)"
          submitLabel="Add Payment"
          fields={[
            { label: "Name", placeholder: "e.g. Electricity Bill" },
            { label: "Business", placeholder: "e.g. Utilities" },
            { label: "Amount", placeholder: "e.g. -$25.00" },
            { label: "Status", placeholder: "Pending", optional: true },
          ]}
          validate={(values) => parseTransactionValues(values).error}
          onClose={closeDialog}
          onConfirm={addPayment}
        />
        <ProtaskSaveChangesDialog open={!!pendingTarget} onClose={closeDialog} onConfirm={saveEdit} />
      </div>
    </FinanceTemplateShell>
  );
}

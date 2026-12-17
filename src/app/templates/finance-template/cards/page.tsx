"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear, CloudDownloadLinear } from "@aideui/core/icons";
import {
  Button,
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
import { FieldLine, FinanceBudgetPanel, FinanceSurface, FinanceTransactionCell, VisualCard } from "@/blocks/finance-workspace/finance-workspace";
import { FinancePageHeader, FinanceTemplateShell, transactionStatusColor } from "../_chrome";
import { FinanceDateFilter, matchesMonth } from "../_date-filter";
import { cards, transactions, type FinanceCard, type Transaction } from "../_data";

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
const cardThemes: FinanceCard["theme"][] = ["purple", "blue", "yellow", "dark"];

type TransactionDraft = Pick<Transaction, "name" | "business" | "amount" | "status">;
type CardDraft = Pick<FinanceCard, "name" | "type" | "last4">;

function parseTransactionValues(values: string[]): { error?: string; draft?: TransactionDraft } {
  const [name = "", business = "", amountText = "", statusText = ""] = values.map((value) => value.trim());
  if (!name) return { error: "Name is required." };
  if (!business) return { error: "Business is required." };
  const match = amountPattern.exec(amountText);
  const magnitude = match ? Number(match[2].replace(/,/g, "") + (match[4] ?? "")) : NaN;
  if (!match || !Number.isSafeInteger(Math.round(magnitude * 100)) || magnitude <= 0) return { error: "Enter a valid amount greater than zero, e.g. -$25.00." };
  const status = transactionStatuses.find((option) => option.toLowerCase() === statusText.toLowerCase());
  if (!status) return { error: "Status must be Success, Pending or Canceled." };
  const formatted = magnitude.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return { draft: { name, business, amount: `${match[1] ?? "-"}$${formatted}`, status } };
}

function parseCardValues(values: string[]): { error?: string; draft?: CardDraft } {
  const [name = "", type = "", last4 = ""] = values.map((value) => value.trim());
  if (!name) return { error: "Card holder is required." };
  if (!type) return { error: "Card type is required." };
  if (!/^\d{4}$/.test(last4)) return { error: "Enter exactly the last 4 digits only. Full card numbers are not accepted." };
  return { draft: { name, type, last4 } };
}

export default function FinanceCardsPage() {
  return (
    <Suspense fallback={null}>
      <FinanceCardsContent />
    </Suspense>
  );
}

function FinanceCardsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [cardItems, setCardItems] = useState<FinanceCard[]>(cards);
  const cardIds = searchParams.getAll("card");
  const [selectedCardId, setSelectedCardId] = useState<string | null>(() => cardIds.length > 1 ? null : cardIds[0] ?? cards[0]?.id ?? null);
  const [items, setItems] = useState<Transaction[]>(transactions);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [pendingEdit, setPendingEdit] = useState<{ id: string; draft: TransactionDraft } | null>(null);
  const [cardDialog, setCardDialog] = useState<"add" | "edit" | "delete" | null>(null);
  const [pendingCardEdit, setPendingCardEdit] = useState<{ id: string; draft: CardDraft } | null>(null);
  const [queryDismissed, setQueryDismissed] = useState(false);
  const nextCardId = useRef(0);
  const dialog = searchParams.get("dialog");
  const view = searchParams.get("view");
  const activeCard = cardItems.find((card) => card.id === selectedCardId);
  const queryCardDialog =
    queryDismissed ? null
    : dialog === "card-add-card" || dialog === "card-add-card-filled" ? "add"
    : cardIds.length !== 1 || cardIds[0] !== activeCard?.id ? null
    : dialog === "card-edit-card" || dialog === "edit-card" ? "edit"
    : dialog === "card-delete" || dialog === "delete-card" ? "delete"
    : null;
  const activeCardDialog = cardDialog ?? queryCardDialog;
  const viewTarget = items.find((row) => row.id === viewId);
  const deleteTarget = items.find((row) => row.id === deleteId);
  const editTarget = items.find((row) => row.id === editId);
  const pendingTarget = pendingEdit ? items.find((row) => row.id === pendingEdit.id) : undefined;
  const pendingCard = pendingCardEdit ? cardItems.find((card) => card.id === pendingCardEdit.id) : undefined;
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
  const closeState = () => {
    setViewId(null);
    setDeleteId(null);
    setEditId(null);
    setPendingEdit(null);
    setCardDialog(null);
    setPendingCardEdit(null);
    setQueryDismissed(true);
    if (dialog || view) router.replace("/templates/finance-template/cards");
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
    closeState();
  };
  const deleteTransaction = () => {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setItems((current) => current.filter((row) => row.id !== id));
    clearSelection();
    closeState();
  };
  const addCard = (values: string[]) => {
    const { draft } = parseCardValues(values);
    if (!draft) return;
    nextCardId.current += 1;
    const record: FinanceCard = {
      id: `card-local-${nextCardId.current}`,
      ...draft,
      balance: "$0.00",
      limit: "Not set",
      status: "Active",
      theme: cardThemes[cardItems.length % cardThemes.length],
    };
    setCardItems((current) => [...current, record]);
    setSelectedCardId(record.id);
    closeState();
  };
  const stageCardEdit = (values: string[]) => {
    const { draft } = parseCardValues(values);
    if (!draft || !activeCard) return;
    setPendingCardEdit({ id: activeCard.id, draft });
    setCardDialog(null);
    setQueryDismissed(true);
  };
  const saveCardEdit = () => {
    if (!pendingCardEdit) return;
    const { id, draft } = pendingCardEdit;
    setCardItems((current) => current.map((card) => (card.id === id ? { ...card, ...draft } : card)));
    closeState();
  };
  const deleteCard = () => {
    if (!activeCard) return;
    const index = cardItems.findIndex((card) => card.id === activeCard.id);
    const remaining = cardItems.filter((card) => card.id !== activeCard.id);
    setCardItems(remaining);
    setSelectedCardId(remaining[Math.min(index, remaining.length - 1)]?.id ?? null);
    closeState();
  };
  const openCardDialog = (next: "add" | "edit" | "delete") => {
    setQueryDismissed(true);
    setCardDialog(next);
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
          title="Card"
          current="Card"
          secondaryAction={{
            label: "Download Report",
            icon: <CloudDownloadLinear size={18} />,
            disabled: filtered.length === 0,
            ariaLabel: `Download ${filtered.length} transactions as CSV`,
            onClick: () => downloadCsv("finance-card-transactions.csv", filtered),
          }}
        />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="flex flex-col gap-5">
            <FinanceSurface
              title="Card"
              eyebrow={`All Your Cards · ${cardItems.length}`}
            >
              <div className="flex max-h-[620px] flex-col gap-4 overflow-y-auto">
                {!activeCard && cardItems.length > 0 && <p role="status" className="text-sm text-fg-grey-700">Card unavailable. Select a card below.</p>}
                {cardItems.length === 0 && <p className="text-sm text-fg-grey-500">No cards yet. Add a card to get started.</p>}
                {cardItems.map((card) => (
                  <Button
                    variant="unstyled"
                    key={card.id}
                    type="button"
                    aria-pressed={card.id === selectedCardId}
                    aria-label={`Select card ending ${card.last4}`}
                    onClick={() => setSelectedCardId(card.id)}
                    className={`rounded-[20px] text-left outline-none focus-visible:ring-2 focus-visible:ring-fg-blue-500 ${card.id === selectedCardId ? "ring-2 ring-fg-blue-500 ring-offset-2" : ""}`}
                  >
                    <VisualCard {...card} />
                  </Button>
                ))}
                <Button color="grey" variant="tertiary" iconLeft={<AddCircleLinear size={16} />} onClick={() => openCardDialog("add")}>Add New Card</Button>
              </div>
            </FinanceSurface>
            {activeCard && (
              <FinanceSurface title="Card Details" eyebrow={view === "card-details-ver-3" ? "Spending limits" : "Card information"}>
                <FieldLine label="Name" value={activeCard.name} />
                <FieldLine label="Type" value={activeCard.type} />
                <FieldLine label="Number" value={`**** **** **** ${activeCard.last4}`} />
                <FieldLine label="Balance" value={activeCard.balance} />
                <Button color="blue" className="mt-5 w-full" onClick={() => openCardDialog("edit")}>Edit Card</Button>
                <Button color="red" variant="tertiary" className="mt-3 w-full" onClick={() => openCardDialog("delete")}>Delete Card</Button>
              </FinanceSurface>
            )}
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
          onClose={closeState}
        />
        <ProtaskDeleteDialog
          open={!!deleteTarget}
          title="Delete Transaction?"
          description={`Delete the transaction “${deleteTarget?.name}” from this demo?`}
          onClose={closeState}
          onConfirm={deleteTransaction}
        />
        <ProtaskDeleteDialog
          open={activeCardDialog === "delete" && !!activeCard}
          title="Delete Card?"
          description={`Delete the card ending in ${activeCard?.last4} from this demo?`}
          onClose={closeState}
          onConfirm={deleteCard}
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
          onClose={closeState}
          onConfirm={stageEdit}
        />
        <ProtaskEditDialog
          open={activeCardDialog === "edit" && !!activeCard}
          title="Edit Card"
          description="Update card holder, type and the last 4 digits shown on the card."
          fields={[
            { label: "Card Holder", value: activeCard?.name ?? "" },
            { label: "Card Type", value: activeCard?.type ?? "" },
            { label: "Last 4 Digits", value: activeCard?.last4 ?? "" },
          ]}
          validate={(values) => parseCardValues(values).error}
          onClose={closeState}
          onConfirm={stageCardEdit}
        />
        <ProtaskFormDialog
          open={activeCardDialog === "add"}
          title="Add Card"
          submitLabel="Add Card"
          fields={[
            { label: "Card Holder", placeholder: "Name on card" },
            { label: "Card Type", placeholder: "e.g. Visa Platinum" },
            { label: "Last 4 Digits", placeholder: "1234" },
          ]}
          validate={(values) => parseCardValues(values).error}
          onClose={closeState}
          onConfirm={addCard}
        />
        <ProtaskSaveChangesDialog open={!!pendingTarget} onClose={closeState} onConfirm={saveEdit} />
        <ProtaskSaveChangesDialog open={!!pendingCard} onClose={closeState} onConfirm={saveCardEdit} />
      </div>
    </FinanceTemplateShell>
  );
}

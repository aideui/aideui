"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear } from "@aideui/core/icons";
import {
  Button,
  CellActions,
  CellText,
  DataTable,
  Toolbar,
  ToolbarActions,
  ToolbarSearchInput,
  ToolbarSelectDropdown,
  ToolbarShowSelect,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { downloadCsv } from "../../_shared/download-csv";
import {
  parseProtaskDate,
  ProtaskDeleteDialog,
  ProtaskEditDialog,
  ProtaskFormDialog,
  ProtaskSaveChangesDialog,
} from "../../_shared/protask-actions";
import { useLocalList } from "../../_shared/use-local-list";
import { FieldLine, FinanceGoalCell, FinanceSurface, WalletProgressLine } from "@/blocks/finance-workspace/finance-workspace";
import { FinancePageHeader, FinanceTemplateShell } from "../_chrome";
import { FinanceDateFilter, matchesMonth } from "../_date-filter";
import { walletBalance, wallets, type Wallet } from "../_data";

const pageSizeOptions = [3, 5, 10].map((size) => ({ label: String(size), value: String(size) }));
const progressOptions = [
  { label: "All goals", value: "" },
  { label: "In progress", value: "in-progress" },
  { label: "Completed", value: "completed" },
];
const dateValue = (text: string) => {
  const time = Date.parse(text);
  return Number.isNaN(time) ? 0 : time;
};
const amountValue = (text: string) => Number(text.replace(/[^0-9.-]/g, "")) || 0;
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const walletColors: Wallet["color"][] = ["blue", "purple", "green", "yellow", "red", "cyan"];
const formatDate = (date: Date) => `${String(date.getDate()).padStart(2, "0")} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
const formatMoney = (amount: number) => `$${amount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const walletsPath = "/templates/finance-template/wallets";
const moneyPattern = /^\$?(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/;
const progressPattern = /^(\d{1,3}(?:\.\d+)?)\s*%?$/;

type WalletValues = Pick<Wallet, "name" | "target" | "dueDate" | "progress">;

function parseWalletValues(values: string[], withProgress: boolean): { error: string } | { data: WalletValues } {
  const [name = "", target = "", dueDate = "", rawProgress = "0"] = values.map((value) => value.trim());
  if (!name) return { error: "Goal name is required." };
  if (name.length > 60) return { error: "Goal name must be 60 characters or fewer." };
  if (!moneyPattern.test(target) || !Number.isSafeInteger(Math.round(amountValue(target) * 100)) || amountValue(target) <= 0) {
    return { error: "Target must be an amount greater than 0, for example $1,200.00." };
  }
  const due = parseProtaskDate(dueDate);
  if (!due) return { error: "Due date must be a valid date, for example 24 Jan 2025." };
  let progress = 0;
  if (withProgress) {
    const match = progressPattern.exec(rawProgress);
    progress = match ? Number(match[1]) : Number.NaN;
    if (Number.isNaN(progress) || progress < 0 || progress > 100) return { error: "Progress must be between 0% and 100%." };
  }
  return { data: { name, target: formatMoney(amountValue(target)), dueDate: formatDate(due), progress } };
}

function walletError(values: string[], withProgress: boolean) {
  const result = parseWalletValues(values, withProgress);
  return "error" in result ? result.error : undefined;
}

export default function FinanceWalletsPage() {
  return (
    <Suspense fallback={null}>
      <FinanceWalletsContent />
    </Suspense>
  );
}

function FinanceWalletsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<Wallet[]>(wallets);
  const nextWalletNumber = useRef(1);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [pendingSave, setPendingSave] = useState<{ id: string; values: WalletValues } | null>(null);
  const dialog = searchParams.get("dialog");
  const view = searchParams.get("view");
  const walletIds = searchParams.getAll("wallet");
  const walletId = walletIds.length === 1 ? walletIds[0] : null;
  const queryTarget = items.find((wallet) => wallet.id === walletId);
  const deleteTarget = items.find((wallet) => wallet.id === (deleteId ?? (dialog === "delete" || dialog === "wallet-delete" ? walletId : null)));
  const editTarget = items.find((wallet) => wallet.id === (editId ?? (dialog === "edit" || dialog === "wallet-edit" ? walletId : null)));
  const [query, setQuery] = useState("");
  const [progress, setProgress] = useState("");
  const [month, setMonth] = useState("");
  const needle = query.trim().toLowerCase();
  const { table, selectedItems, size, setSize, resetFilters, clearSelection } = useLocalList(items, {
    initialSize: 5,
    filter: (row) =>
      matchesMonth(row.dueDate, month) &&
      (!progress || (progress === "completed") === (row.progress >= 100)) &&
      (!needle || [row.name, row.target, row.dueDate, row.created].some((text) => text.toLowerCase().includes(needle))),
    sortBy: {
      name: (row) => row.name,
      target: (row) => amountValue(row.target),
      dueDate: (row) => dateValue(row.dueDate),
      created: (row) => dateValue(row.created),
    },
  });
  const closeState = () => {
    setDeleteId(null);
    setEditId(null);
    setAddOpen(false);
    setPendingSave(null);
    if (dialog || view) router.replace(walletsPath);
  };
  const addWallet = (values: string[]) => {
    const result = parseWalletValues(values, false);
    if ("error" in result) return;
    const number = nextWalletNumber.current++;
    const today = formatDate(new Date());
    setItems((current) => [
      { id: `wallet-new-${number}`, ...result.data, date: today, created: today, balance: "$0.00", color: walletColors[(current.length + number) % walletColors.length] },
      ...current,
    ]);
    setQuery("");
    setProgress("");
    setMonth("");
    resetFilters();
    closeState();
  };
  const requestSave = (values: string[]) => {
    if (!editTarget) return closeState();
    const result = parseWalletValues(values, true);
    if ("error" in result) return;
    setPendingSave({ id: editTarget.id, values: result.data });
    setEditId(null);
    if (dialog) router.replace(walletsPath);
  };
  const confirmSave = () => {
    if (pendingSave) {
      const { id, values } = pendingSave;
      setItems((current) =>
        current.map((wallet) =>
          wallet.id === id ? { ...wallet, ...values, balance: walletBalance(values.target, values.progress) } : wallet,
        ),
      );
      clearSelection();
    }
    closeState();
  };
  const confirmDelete = () => {
    if (deleteTarget) {
      setItems((current) => current.filter((wallet) => wallet.id !== deleteTarget.id));
      clearSelection();
    }
    closeState();
  };
  const columns: ColumnDef<Wallet>[] = [
    {
      key: "name",
      header: "Goals",
      sortable: true,
      flex: true,
      render: (row) => <FinanceGoalCell title={row.name} color={row.color} />,
    },
    {
      key: "target",
      header: "Target",
      sortable: true,
      width: "w-[160px]",
      render: (row) => <CellText>{row.target}</CellText>,
    },
    {
      key: "progress",
      header: "Progress",
      width: "w-[260px]",
      render: (row) => <WalletProgressLine value={row.progress} color={row.color} />,
    },
    {
      key: "dueDate",
      header: "Due Date",
      sortable: true,
      width: "w-[160px]",
      render: (row) => <CellText>{row.dueDate}</CellText>,
    },
    {
      key: "created",
      header: "Created",
      sortable: true,
      width: "w-[160px]",
      render: (row) => <CellText>{row.created}</CellText>,
    },
    {
      key: "actions",
      header: "",
      width: "w-[120px]",
      render: (row) => (
        <CellActions
          actions={["eye", "pen", "trash"]} showKebab={false}
          onAction={(action) => {
            if (action === "eye") router.push(`${walletsPath}?view=details&wallet=${row.id}`);
            if (action === "pen") setEditId(row.id);
            if (action === "trash") setDeleteId(row.id);
          }}
        />
      ),
    },
  ];
  const showDetails = view?.startsWith("details") && queryTarget;

  return (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-6">
        <FinancePageHeader
          variant="collection"
          title="Wallet"
          current="Wallet"
          primaryAction={{ label: "Add Wallet", icon: <AddCircleLinear size={18} />, onClick: () => setAddOpen(true) }}
        />
        {walletIds.length > 0 && !queryTarget && (
          <p role="status" className="text-sm text-fg-grey-700">Wallet unavailable. Choose a wallet from the list.</p>
        )}
        <Toolbar
          className="flex-col gap-4 lg:flex-row lg:items-center"
          locale="en"
          left={
            <ToolbarSearchInput
              placeholder="Search. . ."
              ariaLabel="Search wallets"
              value={query}
              onChange={(next) => {
                setQuery(next);
                resetFilters();
              }}
            />
          }
          right={
            <ToolbarActions>
              <FinanceDateFilter label="Due date" dates={items.map((row) => row.dueDate)} value={month} onChange={(next) => { setMonth(next); resetFilters(); }} />
              <ToolbarSelectDropdown
                value={progress}
                options={progressOptions}
                onChange={(next) => {
                  setProgress(next);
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
              <Button color="blue" variant="tertiary" size="sm" onClick={() => downloadCsv("finance-wallets-selected.csv", selectedItems)}>
                Export selected
              </Button>
            ),
          }}
        />
        <div className={showDetails ? "grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]" : ""}>
          <DataTable<Wallet>
            locale="en"
            columns={columns}
            {...table}
            color="blue"
            checkboxColor="blue"
          />
          {showDetails && (
            <FinanceSurface title="Wallet Details" eyebrow={view === "details-ver-2" ? "Goal analytics" : "Goal progress"}>
              <FieldLine label="Goal" value={queryTarget.name} />
              <FieldLine label="Target" value={queryTarget.target} />
              <FieldLine label="Progress" value={`${queryTarget.progress}%`} />
              <FieldLine label="Due Date" value={queryTarget.dueDate} />
              <Button color="blue" className="mt-5 w-full" onClick={() => setEditId(queryTarget.id)}>Edit Wallet</Button>
              <Button color="red" variant="tertiary" className="mt-3 w-full" onClick={() => setDeleteId(queryTarget.id)}>Delete Wallet</Button>
            </FinanceSurface>
          )}
        </div>
        <ProtaskDeleteDialog
          open={!!deleteTarget}
          title="Delete Wallet?"
          description={`Delete the wallet “${deleteTarget?.name}” from this demo?`}
          onClose={closeState}
          onConfirm={confirmDelete}
        />
        <ProtaskEditDialog
          open={!!editTarget}
          title="Edit Wallet"
          description="Update wallet goal details before saving changes."
          fields={[
            { label: "Goal", value: editTarget?.name ?? "" },
            { label: "Target", value: editTarget?.target ?? "" },
            { label: "Due Date", value: editTarget?.dueDate ?? "" },
            { label: "Progress", value: `${editTarget?.progress ?? 0}%` },
          ]}
          validate={(values) => walletError(values, true)}
          onClose={closeState}
          onConfirm={requestSave}
        />
        <ProtaskFormDialog
          open={addOpen || dialog === "add-wallet" || dialog === "wallet-add-new" || dialog === "wallet-add-new-filled"}
          title="Add New Wallet"
          submitLabel="Add Wallet"
          fields={[
            { label: "Goal Name", value: dialog?.includes("filled") ? "New Macbook" : "" },
            { label: "Target", value: dialog?.includes("filled") ? "$4,200" : "" },
            { label: "Due Date", value: dialog?.includes("filled") ? "24 Jan 2025" : "", placeholder: "24 Jan 2025" },
          ]}
          validate={(values) => walletError(values, false)}
          onClose={closeState}
          onConfirm={addWallet}
        />
        <ProtaskSaveChangesDialog
          open={!!pendingSave || dialog === "wallet-edit-confirmation" || dialog === "edit-confirmation"}
          onClose={closeState}
          onConfirm={confirmSave}
        />
      </div>
    </FinanceTemplateShell>
  );
}

"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear } from "@aideui/core/icons";
import { Button, CellActions, CellText, DataTable, StatusBadge, Toolbar, ToolbarActions, ToolbarSearchInput, ToolbarSelectDropdown, ToolbarShowSelect } from "@aideui/core";
import type { ColumnDef, StatusBadgeColor } from "@aideui/core";
import { downloadCsv } from "../../_shared/download-csv";
import { parseProtaskDate, ProtaskDeleteDialog, ProtaskEditDialog, ProtaskFormDialog, ProtaskViewDialog } from "../../_shared/protask-actions";
import { useLocalList } from "../../_shared/use-local-list";
import { MicellaneousPageHeader, MicellaneousTemplateShell } from "../_chrome";
import { actions, type ActionRow } from "../_data";

const priorityColor: Record<ActionRow["priority"], StatusBadgeColor> = {
  High: "red",
  Medium: "yellow",
  Low: "grey",
};

const statusColor: Record<ActionRow["status"], StatusBadgeColor> = {
  Open: "blue",
  "In Review": "yellow",
  Done: "green",
  Blocked: "red",
};

const pageSizeOptions = [3, 5, 10].map((size) => ({ label: String(size), value: String(size) }));
const statusOptions = [
  { label: "All status", value: "" },
  ...(Object.keys(statusColor) as ActionRow["status"][]).map((status) => ({ label: status, value: status })),
];
const dateValue = (text: string) => {
  const time = Date.parse(text);
  return Number.isNaN(time) ? 0 : time;
};
const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const formatDate = (date: Date) => `${String(date.getDate()).padStart(2, "0")} ${monthNames[date.getMonth()]} ${date.getFullYear()}`;
const priorities = Object.keys(priorityColor) as ActionRow["priority"][];
const statuses = Object.keys(statusColor) as ActionRow["status"][];
const actionsPath = "/templates/micellaneous-template/actions";
const matchOption = <T extends string>(options: T[], raw: string) => options.find((option) => option.toLowerCase() === raw.toLowerCase());

type ActionValues = Omit<ActionRow, "id">;

function parseActionValues(title: string, owner: string, due: string, status: string, priority: string): { error: string } | { data: ActionValues } {
  const task = title.trim();
  const person = owner.trim();
  if (!task) return { error: "Task is required." };
  if (task.length > 100) return { error: "Task must be 100 characters or fewer." };
  if (!person) return { error: "Owner is required." };
  const time = parseProtaskDate(due.trim());
  if (!time) return { error: "Due date must be a valid date, for example 24 Jan 2026." };
  const matchedStatus = status.trim() ? matchOption(statuses, status.trim()) : "Open";
  if (!matchedStatus) return { error: `Status must be one of: ${statuses.join(", ")}.` };
  const matchedPriority = priority.trim() ? matchOption(priorities, priority.trim()) : "Medium";
  if (!matchedPriority) return { error: `Priority must be one of: ${priorities.join(", ")}.` };
  return { data: { title: task, owner: person, due: formatDate(time), status: matchedStatus, priority: matchedPriority } };
}

function actionError(result: ReturnType<typeof parseActionValues>) {
  return "error" in result ? result.error : undefined;
}

export default function MicellaneousActionsPage() {
  return (
    <Suspense fallback={null}>
      <MicellaneousActionsContent />
    </Suspense>
  );
}

function MicellaneousActionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [items, setItems] = useState<ActionRow[]>(actions);
  const nextActionNumber = useRef(Math.max(0, ...actions.map((row) => Number(row.id.replace(/\D/g, "")) || 0)) + 1);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const dialog = searchParams.get("dialog");
  const actionIds = searchParams.getAll("action");
  const actionId = actionIds.length === 1 ? actionIds[0] : null;
  const findTarget = (id: string | null, dialogNames: string[]) =>
    items.find((row) => row.id === (id ?? (dialog && dialogNames.includes(dialog) ? actionId : null)));
  const viewTarget = findTarget(viewId, ["view", "view-action"]);
  const deleteTarget = findTarget(deleteId, ["delete", "delete-action"]);
  const editTarget = findTarget(editId, ["edit", "edit-action"]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const needle = query.trim().toLowerCase();
  const { table, selectedItems, size, setSize, resetFilters, clearSelection } = useLocalList(items, {
    initialSize: 5,
    filter: (row) =>
      (!status || row.status === status) &&
      (!needle || [row.id, row.title, row.owner, row.priority].some((text) => text.toLowerCase().includes(needle))),
    sortBy: {
      id: (row) => row.id,
      due: (row) => dateValue(row.due),
    },
  });
  const closeDialog = () => {
    setViewId(null);
    setDeleteId(null);
    setEditId(null);
    setAddOpen(false);
    if (dialog) router.replace(actionsPath);
  };
  const addAction = ([title = "", owner = "", due = "", priority = "", statusValue = ""]: string[]) => {
    const result = parseActionValues(title, owner, due, statusValue, priority);
    if ("error" in result) return;
    const id = `ACT-${nextActionNumber.current++}`;
    setItems((current) => [{ id, ...result.data }, ...current]);
    setQuery("");
    setStatus("");
    resetFilters();
    closeDialog();
  };
  const saveAction = ([title = "", owner = "", due = "", statusValue = ""]: string[]) => {
    if (!editTarget) return closeDialog();
    const result = parseActionValues(title, owner, due, statusValue, editTarget.priority);
    if ("error" in result) return;
    setItems((current) => current.map((row) => (row.id === editTarget.id ? { ...row, ...result.data } : row)));
    clearSelection();
    closeDialog();
  };
  const confirmDelete = () => {
    if (deleteTarget) {
      setItems((current) => current.filter((row) => row.id !== deleteTarget.id));
      clearSelection();
    }
    closeDialog();
  };

  const columns: ColumnDef<ActionRow>[] = [
    { key: "id", header: "ID", sortable: true, width: "w-[130px]", render: (row) => <CellText>{row.id}</CellText> },
    { key: "title", header: "Task", flex: true, render: (row) => <CellText>{row.title}</CellText> },
    { key: "owner", header: "Owner", width: "w-[180px]", render: (row) => <CellText>{row.owner}</CellText> },
    { key: "due", header: "Due Date", sortable: true, width: "w-[160px]", render: (row) => <CellText>{row.due}</CellText> },
    { key: "priority", header: "Priority", width: "w-[130px]", render: (row) => <StatusBadge label={row.priority} color={priorityColor[row.priority]} /> },
    { key: "status", header: "Status", width: "w-[140px]", render: (row) => <StatusBadge label={row.status} color={statusColor[row.status]} /> },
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
    <MicellaneousTemplateShell>
      <div className="flex flex-col gap-6">
        <MicellaneousPageHeader
          variant="collection"
          title="Table Action"
          current="Table Action"
          primaryAction={{ label: "Add Action", icon: <AddCircleLinear size={18} />, onClick: () => setAddOpen(true) }}
        />
        <Toolbar
          className="flex-col gap-4 lg:flex-row lg:items-center"
          locale="en"
          left={
            <ToolbarSearchInput
              placeholder="Search actions..."
              ariaLabel="Search actions"
              value={query}
              onChange={(next) => {
                setQuery(next);
                resetFilters();
              }}
            />
          }
          right={
            <ToolbarActions>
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
              <Button color="blue" variant="tertiary" size="sm" onClick={() => downloadCsv("actions-selected.csv", selectedItems)}>
                Export selected
              </Button>
            ),
          }}
        />
        <DataTable<ActionRow> locale="en" title="Action Board" subtitle="Table and row action pattern" columns={columns} {...table} />
        <ProtaskDeleteDialog
          open={!!deleteTarget}
          title="Delete Action?"
          description={`Delete “${deleteTarget?.title}” from this demo?`}
          onClose={closeDialog}
          onConfirm={confirmDelete}
        />
        <ProtaskViewDialog
          open={!!viewTarget}
          title="Action Details"
          fields={[
            { label: "ID", value: viewTarget?.id ?? "" },
            { label: "Task", value: viewTarget?.title ?? "" },
            { label: "Owner", value: viewTarget?.owner ?? "" },
            { label: "Due Date", value: viewTarget?.due ?? "" },
            { label: "Priority", value: viewTarget?.priority ?? "" },
            { label: "Status", value: viewTarget?.status ?? "" },
          ]}
          onClose={closeDialog}
        />
        <ProtaskEditDialog
          open={!!editTarget}
          title="Edit Action"
          description="Update the row action fields before saving."
          fields={[
            { label: "Task", value: editTarget?.title ?? "" },
            { label: "Owner", value: editTarget?.owner ?? "" },
            { label: "Due Date", value: editTarget?.due ?? "" },
            { label: "Status", value: editTarget?.status ?? "" },
          ]}
          validate={([title = "", owner = "", due = "", statusValue = ""]) => actionError(parseActionValues(title, owner, due, statusValue, ""))}
          onClose={closeDialog}
          onConfirm={saveAction}
        />
        <ProtaskFormDialog
          open={addOpen || dialog === "add" || dialog === "add-action"}
          title="Add Action"
          submitLabel="Add Action"
          fields={[
            { label: "Task", value: "" },
            { label: "Owner", value: "" },
            { label: "Due Date", value: "", placeholder: "24 Jan 2026" },
            { label: "Priority", value: "", placeholder: "High, Medium or Low (default Medium)", optional: true },
            { label: "Status", value: "", placeholder: "Open, In Review, Done or Blocked (default Open)", optional: true },
          ]}
          validate={([title = "", owner = "", due = "", priority = "", statusValue = ""]) => actionError(parseActionValues(title, owner, due, statusValue, priority))}
          onClose={closeDialog}
          onConfirm={addAction}
        />
      </div>
    </MicellaneousTemplateShell>
  );
}

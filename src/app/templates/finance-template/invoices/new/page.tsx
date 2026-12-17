"use client";

import { Panel } from "@aideui/core";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AddCircleLinear } from "@aideui/core/icons";
import { Button, CellActions, CellText, DataTable, SelectOption, TextField } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { Modal } from "../../../_shared/modal";
import { FieldLine, FinanceSurface } from "@/blocks/finance-workspace/finance-workspace";
import { FinancePageHeader, FinanceTemplateShell } from "../../_chrome";
import {
  computeInvoiceTotals,
  formatCents,
  invoiceCustomerById,
  invoiceCustomers,
  isValidIsoDate,
  parseCents,
  type FinanceStatus,
  type InvoiceRecord,
  type InvoiceTotals,
} from "../../_data";
import { InvoiceDeleteConfirmDialog, InvoiceSaveConfirmDialog, InvoiceUnavailable } from "../_invoice-dialogs";
import { createInvoiceId, getInvoiceRecord, saveInvoiceRecord } from "../_invoice-store";

const listHref = "/templates/finance-template/invoices";
const formHref = `${listHref}/new`;
const statusOptions: FinanceStatus[] = ["Draft", "Pending", "Paid", "Overdue"];

type DraftLineItem = { id: string; description: string; rate: string; quantity: string };

type InvoiceDraft = {
  customerId: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  status: FinanceStatus;
  taxRate: string;
  discount: string;
  lineItems: DraftLineItem[];
};

type DraftErrors = Partial<Record<"customerId" | "invoiceNumber" | "invoiceDate" | "dueDate" | "taxRate" | "discount" | "lineItems" | "form", string>>;

const centsToInput = (cents: number) => (cents / 100).toFixed(2);

function draftFromRecord(record: InvoiceRecord): InvoiceDraft {
  return {
    customerId: record.customerId,
    invoiceNumber: record.invoiceNumber,
    invoiceDate: record.invoiceDate,
    dueDate: record.dueDate,
    status: record.status,
    taxRate: centsToInput(record.taxRateBasisPoints),
    discount: centsToInput(record.discountCents),
    lineItems: record.lineItems.map((item) => ({ id: item.id, description: item.description, rate: centsToInput(item.unitPriceCents), quantity: String(item.quantity) })),
  };
}

const emptyDraft = (): InvoiceDraft => ({ customerId: "", invoiceNumber: "", invoiceDate: "", dueDate: "", status: "Draft", taxRate: "0.00", discount: "0.00", lineItems: [] });

// Demo "filled" preview for a brand-new invoice; never bound to an existing invoice id.
const filledCreateDraft = (): InvoiceDraft => ({
  customerId: "lisa",
  invoiceNumber: "INV302022",
  invoiceDate: "2025-01-24",
  dueDate: "2025-01-31",
  status: "Draft",
  taxRate: "10.00",
  discount: "0.00",
  lineItems: [
    { id: "draft-1", description: "Design system setup", rate: "600.00", quantity: "2" },
    { id: "draft-2", description: "Dashboard implementation", rate: "450.00", quantity: "2" },
    { id: "draft-3", description: "QA and handoff", rate: "220.00", quantity: "1" },
  ],
});

function parseQuantity(value: string): number | null {
  return /^\d+$/.test(value.trim()) && Number(value) > 0 && Number.isSafeInteger(Number(value)) ? Number(value) : null;
}

/** Converts a draft into a record (or field errors). Tax rate uses the same 2-decimal parser: "8.25" % → 825 bps. */
function buildRecord(draft: InvoiceDraft, id: string): { record?: InvoiceRecord; totals?: InvoiceTotals; errors: DraftErrors } {
  const errors: DraftErrors = {};
  if (!invoiceCustomerById(draft.customerId)) errors.customerId = "Select a customer";
  if (!draft.invoiceNumber.trim()) errors.invoiceNumber = "Invoice ID is required";
  if (!isValidIsoDate(draft.invoiceDate)) errors.invoiceDate = "Enter a valid date";
  if (!isValidIsoDate(draft.dueDate)) errors.dueDate = "Enter a valid date";
  else if (!errors.invoiceDate && draft.dueDate < draft.invoiceDate) errors.dueDate = "Due date can't be before invoice date";
  const taxRateBasisPoints = parseCents(draft.taxRate);
  if (taxRateBasisPoints === null || taxRateBasisPoints > 10000) errors.taxRate = "Enter a rate between 0 and 100";
  const discountCents = parseCents(draft.discount);
  if (discountCents === null) errors.discount = "Enter a valid amount";
  const lineItems = draft.lineItems.map((item) => ({ id: item.id, description: item.description.trim(), unitPriceCents: parseCents(item.rate), quantity: parseQuantity(item.quantity) }));
  if (lineItems.length === 0) errors.lineItems = "Add at least one line item";
  else if (lineItems.some((item) => !item.description || item.unitPriceCents === null || item.quantity === null)) errors.lineItems = "Fix the invalid line items";
  if (Object.keys(errors).length > 0) return { errors };
  const record: InvoiceRecord = {
    id,
    invoiceNumber: draft.invoiceNumber.trim(),
    customerId: draft.customerId,
    invoiceDate: draft.invoiceDate,
    dueDate: draft.dueDate,
    status: draft.status,
    taxRateBasisPoints: taxRateBasisPoints!,
    discountCents: discountCents!,
    lineItems: lineItems.map((item) => ({ id: item.id, description: item.description, unitPriceCents: item.unitPriceCents!, quantity: item.quantity! })),
  };
  try {
    const totals = computeInvoiceTotals(record);
    if (totals.totalCents < 0) return { errors: { discount: "Discount can't exceed subtotal plus tax" } };
    return { record, totals, errors };
  } catch {
    return { errors: { form: "Amounts are too large" } };
  }
}

function previewTotals(draft: InvoiceDraft): InvoiceTotals | null {
  const lineItems = draft.lineItems.flatMap((item) => {
    const unitPriceCents = parseCents(item.rate);
    const quantity = parseQuantity(item.quantity);
    return unitPriceCents === null || quantity === null ? [] : [{ id: item.id, description: item.description, unitPriceCents, quantity }];
  });
  try {
    return computeInvoiceTotals({ lineItems, taxRateBasisPoints: parseCents(draft.taxRate) ?? 0, discountCents: parseCents(draft.discount) ?? 0 });
  } catch {
    return null;
  }
}

export default function FinanceInvoiceFormPage() {
  return (
    <Suspense fallback={null}>
      <FinanceInvoiceFormRoute />
    </Suspense>
  );
}

function FinanceInvoiceFormRoute() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mode = searchParams.get("mode") ?? searchParams.get("state") ?? "empty";
  const dialog = searchParams.get("dialog");
  const ids = searchParams.getAll("id");
  const isEdit = mode === "edit" || dialog === "edit-invoice";
  const showConfirmPreview = dialog === "edit-invoice-confirmation" || mode === "confirmation";
  const back = () => router.push(listHref);

  const unavailable = (title: string, description: string) => (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-6">
        <FinancePageHeader variant="detail" title={isEdit ? "Edit Invoice" : "Add Invoice"} current={isEdit ? "Edit Invoice" : "Add Invoice"} />
        <InvoiceUnavailable title={title} description={description} onBack={back} />
      </div>
    </FinanceTemplateShell>
  );

  if (isEdit) {
    if (ids.length !== 1 || !ids[0] || (searchParams.has("mode") && mode !== "edit")) {
      return unavailable("Invalid edit link", "Open an invoice from the list and choose Edit Invoice.");
    }
    const record = getInvoiceRecord(ids[0]);
    if (!record) return unavailable("Invoice not found", "This invoice doesn't exist or has been deleted.");
    return <InvoiceForm key={`edit:${record.id}`} editId={record.id} initialDraft={draftFromRecord(record)} openConfirmInitially={showConfirmPreview} />;
  }
  if (ids.length > 0) return unavailable("Invalid invoice link", "Invoice IDs can only be used with mode=edit.");
  const isFilled = mode === "filled" || dialog === "add-invoice-filled";
  return <InvoiceForm key={`create:${isFilled}`} initialDraft={isFilled ? filledCreateDraft() : emptyDraft()} openConfirmInitially={showConfirmPreview} />;
}

function InvoiceForm({ editId, initialDraft, openConfirmInitially }: { editId?: string; initialDraft: InvoiceDraft; openConfirmInitially: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initialDraft);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [confirmOpen, setConfirmOpen] = useState(openConfirmInitially);
  const [pendingStatus, setPendingStatus] = useState<FinanceStatus | null>(null);
  const [lineEditor, setLineEditor] = useState<DraftLineItem | null>(null);
  const [lineEditorErrors, setLineEditorErrors] = useState<Partial<Record<"description" | "rate" | "quantity", string>>>({});
  const [lineDeleteTarget, setLineDeleteTarget] = useState<DraftLineItem | null>(null);
  const [lineSequence, setLineSequence] = useState(1);
  const totals = previewTotals(draft);
  const title = editId ? "Edit Invoice" : "Add Invoice";

  const update = <Key extends keyof InvoiceDraft>(key: Key, value: InvoiceDraft[Key]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));
  };

  const cancel = () => router.push(editId ? `${listHref}/${encodeURIComponent(editId)}` : listHref);

  const requestSave = (status: FinanceStatus | null) => {
    const result = buildRecord(status ? { ...draft, status } : draft, editId ?? "pending");
    setErrors(result.errors);
    if (!result.record) return;
    setPendingStatus(status);
    setConfirmOpen(true);
  };

  const closeConfirm = () => {
    setConfirmOpen(false);
    setPendingStatus(null);
    if (openConfirmInitially) router.replace(editId ? `${formHref}?mode=edit&id=${encodeURIComponent(editId)}` : formHref);
  };

  const confirmSave = () => {
    const finalDraft = pendingStatus ? { ...draft, status: pendingStatus } : draft;
    const id = editId ?? createInvoiceId(finalDraft.invoiceNumber);
    const result = buildRecord(finalDraft, id);
    setConfirmOpen(false);
    setPendingStatus(null);
    setErrors(result.errors);
    if (!result.record) return;
    if (!saveInvoiceRecord(result.record, editId ? "update" : "create")) {
      setErrors({ form: editId ? "This invoice was deleted and can't be saved." : "The invoice couldn't be created." });
      return;
    }
    router.push(`${listHref}/${encodeURIComponent(id)}`);
  };

  const openNewLine = () => {
    setLineEditorErrors({});
    setLineEditor({ id: "", description: "", rate: "", quantity: "1" });
  };

  const saveLine = () => {
    if (!lineEditor) return;
    const nextErrors: typeof lineEditorErrors = {};
    if (!lineEditor.description.trim()) nextErrors.description = "Description is required";
    if (parseCents(lineEditor.rate) === null) nextErrors.rate = "Enter a valid amount";
    if (parseQuantity(lineEditor.quantity) === null) nextErrors.quantity = "Enter a whole number above 0";
    setLineEditorErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    const item = { ...lineEditor, description: lineEditor.description.trim() };
    if (item.id) {
      update("lineItems", draft.lineItems.map((existing) => (existing.id === item.id ? item : existing)));
    } else {
      update("lineItems", [...draft.lineItems, { ...item, id: `line-${Date.now().toString(36)}-${lineSequence}` }]);
      setLineSequence((value) => value + 1);
    }
    setLineEditor(null);
  };

  const confirmLineDelete = () => {
    if (lineDeleteTarget) update("lineItems", draft.lineItems.filter((item) => item.id !== lineDeleteTarget.id));
    setLineDeleteTarget(null);
  };

  const columns: ColumnDef<DraftLineItem>[] = [
    { key: "description", header: "Item", flex: true, render: (row) => <CellText>{row.description}</CellText> },
    { key: "rate", header: "Rate", width: "w-[130px]", render: (row) => <CellText>{formatCents(parseCents(row.rate) ?? 0)}</CellText> },
    { key: "quantity", header: "Qty", width: "w-[100px]", render: (row) => <CellText>{row.quantity}</CellText> },
    {
      key: "total",
      header: "Total",
      width: "w-[130px]",
      render: (row) => <CellText>{formatCents((parseCents(row.rate) ?? 0) * (parseQuantity(row.quantity) ?? 0))}</CellText>,
    },
    {
      key: "actions",
      header: "",
      width: "w-[100px]",
      render: (row) => (
        <CellActions
          actions={["pen", "trash"]}
          showKebab={false}
          onAction={(action) => {
            if (action === "pen") {
              setLineEditorErrors({});
              setLineEditor({ ...row });
            }
            if (action === "trash") setLineDeleteTarget(row);
          }}
        />
      ),
    },
  ];

  return (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-6">
        <FinancePageHeader
          variant="action"
          title={title}
          current={title}
          secondaryAction={{ label: "Cancel", onClick: cancel }}
          primaryAction={{ label: "Save Invoice", onClick: () => requestSave(null) }}
        />
        {errors.form ? <p role="alert" className="text-sm font-medium text-fg-red">{errors.form}</p> : null}
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
          <FinanceSurface title="Invoice Fields" eyebrow="Bill-to, dates and line items" className="min-w-0">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <SelectOption
                label="Customer"
                placeholder="Select customer"
                value={draft.customerId}
                width="100%"
                errorMessage={errors.customerId}
                options={invoiceCustomers.map((customer) => ({ value: customer.id, label: customer.name, description: customer.email }))}
                onChange={(value) => update("customerId", String(value))}
              />
              <TextField color="blue" locale="en" label="Invoice ID" placeholder="INV302022" value={draft.invoiceNumber} errorMessage={errors.invoiceNumber} onChange={(value) => update("invoiceNumber", value)} />
              <TextField color="blue" locale="en" type="date" label="Invoice Date" value={draft.invoiceDate} errorMessage={errors.invoiceDate} onChange={(value) => update("invoiceDate", value)} />
              <TextField color="blue" locale="en" type="date" label="Due Date" value={draft.dueDate} errorMessage={errors.dueDate} onChange={(value) => update("dueDate", value)} />
              <SelectOption
                label="Status"
                value={draft.status}
                width="100%"
                options={statusOptions.map((status) => ({ value: status, label: status }))}
                onChange={(value) => {
                  const next = statusOptions.find((status) => status === String(value));
                  if (next) update("status", next);
                }}
              />
              <div className="grid grid-cols-2 gap-5">
                <TextField color="blue" locale="en" inputMode="decimal" label="Tax Rate (%)" value={draft.taxRate} errorMessage={errors.taxRate} onChange={(value) => update("taxRate", value)} />
                <TextField color="blue" locale="en" inputMode="decimal" label="Discount ($)" value={draft.discount} errorMessage={errors.discount} onChange={(value) => update("discount", value)} />
              </div>
            </div>
            <div className="mt-6">
              <DataTable<DraftLineItem> locale="en" title="Line Items" columns={columns} rows={draft.lineItems} color="blue" />
              {errors.lineItems ? <p role="alert" className="mt-2 text-sm font-medium text-fg-red">{errors.lineItems}</p> : null}
            </div>
            <Button color="grey" variant="tertiary" iconLeft={<AddCircleLinear size={18} />} className="mt-5" onClick={openNewLine}>Add Line Item</Button>
          </FinanceSurface>
          <FinanceSurface title="Summary" eyebrow="Invoice total">
            <div className="space-y-4">
              <FieldLine label="Subtotal" value={totals ? formatCents(totals.subtotalCents) : "—"} />
              <FieldLine label="Tax" value={totals ? formatCents(totals.taxCents) : "—"} />
              <FieldLine label="Discount" value={totals ? formatCents(-totals.discountCents) : "—"} />
              <Panel variant="custom" className="rounded-[20px] bg-fg-blue-50 p-5">
                <p className="text-sm font-medium text-fg-blue">Total</p>
                <p className="mt-1 text-2xl font-semibold text-fg-blue">{totals ? formatCents(totals.totalCents) : "—"}</p>
              </Panel>
              <Button color="blue" className="w-full" onClick={() => requestSave("Pending")}>Send Invoice</Button>
            </div>
          </FinanceSurface>
        </div>
        <Modal open={!!lineEditor} onClose={() => setLineEditor(null)} title={lineEditor?.id ? "Edit Line Item" : "Add Line Item"} width="w-[560px]">
          {lineEditor ? (
            <>
              <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <TextField color="blue" locale="en" label="Description" value={lineEditor.description} errorMessage={lineEditorErrors.description} onChange={(value) => setLineEditor({ ...lineEditor, description: value })} />
                </div>
                <TextField color="blue" locale="en" inputMode="decimal" label="Rate ($)" placeholder="0.00" value={lineEditor.rate} errorMessage={lineEditorErrors.rate} onChange={(value) => setLineEditor({ ...lineEditor, rate: value })} />
                <TextField color="blue" locale="en" inputMode="numeric" label="Qty" value={lineEditor.quantity} errorMessage={lineEditorErrors.quantity} onChange={(value) => setLineEditor({ ...lineEditor, quantity: value })} />
              </div>
              <div className="flex justify-end gap-3 border-t border-fg-grey-200 p-6">
                <Button color="grey" variant="tertiary" onClick={() => setLineEditor(null)}>Cancel</Button>
                <Button color="blue" onClick={saveLine}>{lineEditor.id ? "Save Line Item" : "Add Line Item"}</Button>
              </div>
            </>
          ) : null}
        </Modal>
        <InvoiceDeleteConfirmDialog
          open={!!lineDeleteTarget}
          title="Delete Line Item?"
          description="Do you want to delete this invoice line item? This action can't be undone"
          onCancel={() => setLineDeleteTarget(null)}
          onConfirm={confirmLineDelete}
        />
        <InvoiceSaveConfirmDialog open={confirmOpen} onCancel={closeConfirm} onConfirm={confirmSave} />
      </div>
    </FinanceTemplateShell>
  );
}

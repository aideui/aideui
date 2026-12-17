"use client";

import { useSyncExternalStore } from "react";
import {
  computeInvoiceTotals,
  formatCents,
  formatInvoiceDate,
  invoiceCustomerById,
  isValidIsoDate,
  seedInvoiceRecords,
  type InvoiceRecord,
} from "../_data";

// Demo session = the lifetime of this client module: survives Next client navigations, resets on full reload.
let records: InvoiceRecord[] = seedInvoiceRecords.map(cloneInvoiceRecord);
const listeners = new Set<() => void>();
const serverSnapshot = records;

function cloneInvoiceRecord(record: InvoiceRecord): InvoiceRecord {
  return { ...record, lineItems: record.lineItems.map((item) => ({ ...item })) };
}

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useInvoiceRecords(): InvoiceRecord[] {
  return useSyncExternalStore(subscribe, () => records, () => serverSnapshot);
}

export function useInvoiceRecord(id: string | null | undefined): InvoiceRecord | undefined {
  const all = useInvoiceRecords();
  return id ? all.find((record) => record.id === id) : undefined;
}

export function getInvoiceRecord(id: string): InvoiceRecord | undefined {
  const record = records.find((item) => item.id === id);
  return record ? cloneInvoiceRecord(record) : undefined;
}

export function createInvoiceId(invoiceNumber: string): string {
  const base = `${invoiceNumber.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") || "invoice"}-${Date.now().toString(36)}`;
  let id = base;
  for (let suffix = 2; records.some((record) => record.id === id); suffix += 1) id = `${base}-${suffix}`;
  return id;
}

function isStorableInvoiceRecord(record: InvoiceRecord): boolean {
  const isCents = (value: number) => Number.isSafeInteger(value) && value >= 0;
  if (!record.id.trim() || !record.invoiceNumber.trim() || !record.lineItems.length) return false;
  if (!invoiceCustomerById(record.customerId)) return false;
  if (!isValidIsoDate(record.invoiceDate) || !isValidIsoDate(record.dueDate) || record.dueDate < record.invoiceDate) return false;
  if (new Set(record.lineItems.map((item) => item.id)).size !== record.lineItems.length) return false;
  if (!["Paid", "Pending", "Overdue", "Draft"].includes(record.status)) return false;
  if (!Number.isSafeInteger(record.taxRateBasisPoints) || record.taxRateBasisPoints < 0 || record.taxRateBasisPoints > 10000) return false;
  if (!isCents(record.discountCents)) return false;
  if (!record.lineItems.every((item) => item.id.trim() && item.description.trim() && isCents(item.unitPriceCents) && Number.isSafeInteger(item.quantity) && item.quantity > 0)) return false;
  try {
    return computeInvoiceTotals(record).totalCents >= 0;
  } catch {
    return false;
  }
}

/** Inserts or replaces by stable id. Returns false when updating an id that no longer exists. */
export function saveInvoiceRecord(record: InvoiceRecord, mode: "create" | "update"): boolean {
  const exists = records.some((item) => item.id === record.id);
  if (mode === "update" && !exists) return false;
  if (mode === "create" && exists) return false;
  if (!isStorableInvoiceRecord(record)) return false;
  const next = cloneInvoiceRecord(record);
  records = mode === "create" ? [next, ...records] : records.map((item) => (item.id === record.id ? next : item));
  emit();
  return true;
}

export function deleteInvoiceRecord(id: string): boolean {
  if (!records.some((record) => record.id === id)) return false;
  records = records.filter((record) => record.id !== id);
  emit();
  return true;
}

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function csvTextCell(value: string): string {
  return /^\s*[=+\-@]/.test(value) ? `'${value}` : value;
}

export function invoiceCsv(record: InvoiceRecord): string {
  const customer = invoiceCustomerById(record.customerId);
  const totals = computeInvoiceTotals(record);
  const rows: string[][] = [
    ["Invoice Number", csvTextCell(record.invoiceNumber)],
    ["Bill To", customer?.name ?? ""],
    ["Email", customer?.email ?? ""],
    ["Invoice Date", formatInvoiceDate(record.invoiceDate)],
    ["Due Date", formatInvoiceDate(record.dueDate)],
    ["Status", record.status],
    [],
    ["Description", "Rate", "Qty", "Total"],
    ...record.lineItems.map((item) => [csvTextCell(item.description), formatCents(item.unitPriceCents), String(item.quantity), formatCents(item.unitPriceCents * item.quantity)]),
    [],
    ["Subtotal", formatCents(totals.subtotalCents)],
    [`Tax (${record.taxRateBasisPoints / 100}%)`, formatCents(totals.taxCents)],
    ["Discount", formatCents(-totals.discountCents)],
    ["Total", formatCents(totals.totalCents)],
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

export function downloadInvoice(record: InvoiceRecord) {
  const url = URL.createObjectURL(new Blob([invoiceCsv(record)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${record.invoiceNumber}-${record.id}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

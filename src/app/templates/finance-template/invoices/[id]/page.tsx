"use client";

import { Panel } from "@aideui/core";
import { useParams, useRouter } from "next/navigation";
import { CloudDownloadLinear, Pen2Linear } from "@aideui/core/icons";
import { Avatar, Button, CellText, DataTable, StatusBadge } from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { FieldLine, FinanceSurface } from "@/blocks/finance-workspace/finance-workspace";
import { FinancePageHeader, FinanceTemplateShell, financeStatusColor } from "../../_chrome";
import {
  computeInvoiceTotals,
  formatCents,
  formatInvoiceDate,
  invoiceCustomerById,
  invoiceTermDays,
  type InvoiceLineItem,
} from "../../_data";
import { InvoiceUnavailable } from "../_invoice-dialogs";
import { downloadInvoice, useInvoiceRecord } from "../_invoice-store";

const listHref = "/templates/finance-template/invoices";

export default function FinanceInvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const invoiceId = typeof params.id === "string" ? params.id : "";
  const invoice = useInvoiceRecord(invoiceId);
  const customer = invoice ? invoiceCustomerById(invoice.customerId) : undefined;
  const columns: ColumnDef<InvoiceLineItem>[] = [
    { key: "description", header: "Description", flex: true, render: (row) => <CellText>{row.description}</CellText> },
    { key: "unitPriceCents", header: "Rate", width: "w-[140px]", render: (row) => <CellText>{formatCents(row.unitPriceCents)}</CellText> },
    { key: "quantity", header: "Qty", width: "w-[110px]", render: (row) => <CellText>{String(row.quantity)}</CellText> },
    { key: "total", header: "Total", width: "w-[150px]", render: (row) => <CellText>{formatCents(row.unitPriceCents * row.quantity)}</CellText> },
  ];

  if (!invoice || !customer) {
    return (
      <FinanceTemplateShell>
        <div className="flex flex-col gap-5">
          <FinancePageHeader variant="detail" title="Invoice Details" current="Invoice Details" />
          <InvoiceUnavailable
            title="Invoice not found"
            description="This invoice doesn't exist or has been deleted."
            onBack={() => router.push(listHref)}
          />
        </div>
      </FinanceTemplateShell>
    );
  }

  const totals = computeInvoiceTotals(invoice);
  const termDays = invoiceTermDays(invoice);

  return (
    <FinanceTemplateShell>
      <div className="flex flex-col gap-5">
        <FinancePageHeader
          variant="detail"
          title="Invoice Details"
          current="Invoice Details"
          secondaryAction={{ label: "Download", icon: <CloudDownloadLinear size={18} />, onClick: () => downloadInvoice(invoice) }}
          primaryAction={{
            label: "Edit Invoice",
            icon: <Pen2Linear size={18} />,
            onClick: () => router.push(`${listHref}/new?mode=edit&id=${encodeURIComponent(invoice.id)}`),
          }}
        />
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
          <FinanceSurface className="min-w-0">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col justify-between gap-5 border-b border-fg-grey-200 pb-6 lg:flex-row lg:items-start">
                <div>
                  <p className="text-sm font-medium text-fg-grey-500">Invoice Number</p>
                  <h2 className="mt-2 text-2xl font-semibold tracking-fg text-fg-black">{invoice.invoiceNumber}</h2>
                </div>
                <StatusBadge label={invoice.status} color={financeStatusColor[invoice.status]} />
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <Panel variant="custom" className="rounded-[20px] border border-fg-grey-200 p-5">
                  <p className="text-xs font-medium uppercase tracking-fg text-fg-grey-500">Bill To</p>
                  <div className="mt-4 flex items-center gap-3">
                    <Avatar src={customer.avatar} size="md" />
                    <div>
                      <p className="text-sm font-medium text-fg-black">{customer.name}</p>
                      <p className="text-xs font-medium text-fg-grey-500">{customer.email}</p>
                    </div>
                  </div>
                </Panel>
                <Panel variant="custom" className="rounded-[20px] border border-fg-grey-200 p-5">
                  <p className="text-xs font-medium uppercase tracking-fg text-fg-grey-500">Pay From</p>
                  <p className="mt-4 text-sm font-medium text-fg-black">Sugab&apos;s Team</p>
                  <p className="mt-1 text-xs font-medium text-fg-grey-500">finance@aideui.example</p>
                </Panel>
              </div>
              <DataTable<InvoiceLineItem> columns={columns} rows={invoice.lineItems} color="blue" />
              <Panel variant="custom" className="ml-auto w-full max-w-[320px] rounded-[20px] bg-fg-grey-50 p-5">
                <FieldLine label="Subtotal" value={formatCents(totals.subtotalCents)} />
                <FieldLine label={`Tax (${invoice.taxRateBasisPoints / 100}%)`} value={formatCents(totals.taxCents)} />
                <FieldLine label="Discount" value={formatCents(-totals.discountCents)} />
                <div className="flex items-center justify-between pt-4">
                  <span className="text-sm font-medium text-fg-black">Total</span>
                  <span className="text-2xl font-semibold text-fg-black">{formatCents(totals.totalCents)}</span>
                </div>
              </Panel>
            </div>
          </FinanceSurface>
          <FinanceSurface title="Invoice Summary" eyebrow="Payment schedule">
            <FieldLine label="Invoice Date" value={formatInvoiceDate(invoice.invoiceDate)} />
            <FieldLine label="Due Date" value={formatInvoiceDate(invoice.dueDate)} />
            <FieldLine label="Amount" value={formatCents(totals.totalCents)} />
            <FieldLine label="Terms" value={termDays === 0 ? "Due on receipt" : `Net ${termDays}`} />
            <div className="mt-5">
              <Button color="blue" className="w-full" onClick={() => router.push(listHref)}>Back to Invoices</Button>
            </div>
          </FinanceSurface>
        </div>
      </div>
    </FinanceTemplateShell>
  );
}

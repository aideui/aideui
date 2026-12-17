"use client";

import { notFound, useParams, useRouter } from "next/navigation";
import { Breadcrumbs, Button, CellText, DataTable, IconButton, Panel, type ColumnDef } from "@aideui/core";
import { ArrowLeftLinear, PrinterLinear } from "@aideui/core/icons";
import {
  NOT_PROVIDED,
  findOrderByRouteId,
  formatMoney,
  invoiceIdFor,
  orderHref,
  orderLines,
  orderSummaryLines,
  statusLabel,
  type OrderLine,
} from "../../_orders";
import { useShopRecords } from "../../../_shop-records";

const columns: ColumnDef<OrderLine>[] = [
  { key: "name", header: "Product", render: row => <CellText>{row.name}</CellText> },
  { key: "price", header: "Price", valueKind: "number", render: row => <CellText>{row.priceLine}</CellText> },
  { key: "total", header: "Total", valueKind: "number", render: row => <CellText>{row.total}</CellText> },
];

export default function OrderInvoicePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { orderList } = useShopRecords();
  const order = findOrderByRouteId(id, orderList);
  if (!order) notFound();

  const invoiceId = invoiceIdFor(order);
  const backHref = orderHref(order);
  const invoiceMeta = [
    { label: "Invoice ID", value: invoiceId },
    { label: "Order ID", value: order.id },
    { label: "Date", value: order.date },
    { label: "Payment", value: order.payment },
    { label: "Status", value: statusLabel(order.status) },
  ];

  return (
    <>
      <style>{`
        @media print {
          [data-forge-app-layout]:has([data-order-invoice]) > :not([data-forge-app-content]),
          [data-forge-app-content]:has([data-order-invoice]) > div > :not(:has([data-order-invoice])) {
            display: none;
          }
          [data-forge-app-layout]:has([data-order-invoice]),
          [data-forge-app-layout] div:has([data-order-invoice]) {
            display: block;
            min-height: 0;
            padding: 0;
            overflow: visible;
            outline: none;
          }
        }
      `}</style>
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-3">
            <IconButton
              aria-label={`Back to order ${order.id}`}
              variant="tertiary"
              color="blue"
              shape="circle"
              onClick={() => router.push(backHref)}
            >
              <ArrowLeftLinear size={16} />
            </IconButton>
            <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">{invoiceId}</h1>
          </div>
          <Breadcrumbs
            ariaLabel="Breadcrumbs"
            className="flex-wrap"
            items={[
              { label: "Orders", href: "/templates/ecommerce/orders" },
              { label: order.id, href: backHref },
              { label: "Invoice" },
            ]}
          />
        </div>
        <Button iconLeft={<PrinterLinear size={18} />} onClick={() => window.print()}>
          Print / Save as PDF
        </Button>
      </div>

      <Panel
        as="article"
        data-order-invoice
        variant="custom"
        className="min-w-0 rounded-card outline outline-1 outline-fg-grey-200 bg-background print:outline-none"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 px-4 pt-6 sm:px-8 sm:pt-8 print:px-0 print:pt-0">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="grid size-9 place-items-center rounded-lg bg-fg-blue text-white font-medium text-sm print:hidden">Z</span>
              <span className="text-2xl font-semibold text-fg-black">Zello</span>
            </div>
            <div className="text-sm text-fg-grey-700">
              <p>4350 Whitetail Lane, Dallas, Texas, 75202 USA</p>
              <p>+1 (469) 227 9044</p>
            </div>
          </div>
          <h2 className="text-2xl font-semibold text-fg-black">Invoice</h2>
        </div>

        <div className="flex min-w-0 flex-col gap-6 px-4 py-6 sm:gap-8 sm:p-8 print:px-0">
          <div className="grid gap-5 text-sm font-medium sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-3">
            <div className="min-w-0 flex flex-col gap-1.5">
              <p className="text-fg-grey-700">Bill to</p>
              <p className="text-fg-black">{order.customer}</p>
              <p className="text-fg-black break-all">{order.email}</p>
            </div>
            <div className="min-w-0 flex flex-col gap-1.5">
              <p className="text-fg-grey-700">Ship to</p>
              <p className="text-fg-black">{order.customer}</p>
              <p className="text-fg-black whitespace-pre-line break-words">{order.shippingAddress ?? NOT_PROVIDED}</p>
            </div>
            <dl className="flex flex-col gap-2 sm:col-span-2 xl:col-span-1 print:col-span-1">
              {invoiceMeta.map(row => (
                <div key={row.label} className="flex justify-between gap-2">
                  <dt className="text-fg-grey-700">{row.label}</dt>
                  <dd className="text-right text-fg-black">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <DataTable
            className="min-w-0"
            title="Items"
            columns={columns}
            rows={orderLines(order)}
            getRowKey={row => row.key}
            tableMinWidth={420}
          />

          <dl className="flex w-full max-w-sm flex-col gap-4 self-end print:break-inside-avoid">
            {orderSummaryLines(order).map(row => (
              <div key={row.label} className="flex justify-between gap-2 text-sm">
                <dt className="text-fg-grey-700 font-medium">{row.label}</dt>
                <dd className="font-semibold text-fg-black">{row.value}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-2 border-t border-fg-grey-200 pt-4 text-base font-semibold text-fg-black">
              <dt>Total</dt>
              <dd>{formatMoney(order.total)}</dd>
            </div>
          </dl>
        </div>

        <p className="border-t border-fg-grey-200 p-6 text-center text-sm text-fg-grey-700">
          For invoice inquiries, contact Martha at +1 (469) 227 9044.
        </p>
      </Panel>
    </>
  );
}

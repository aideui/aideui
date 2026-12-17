"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  StatCard,
  CellNumber,
  CellImageText,
  CellMuted,
  CellTextSubtitle,
  StatusBadge,
  Button,
  IconButton,
  Breadcrumbs,
  ConfirmationDialog,
} from "@aideui/core";
import { useShopList } from "../_shop-list";
import { useShopRecords } from "../_shop-records";

import type { ColumnDef, StatusBadgeColor } from "@aideui/core";
import {
  DownloadMinimalisticLinear,
  TrashBinTrashLinear,
} from "@aideui/core/icons";
import { PlusIcon } from "@aideui/core";
import { downloadCsv } from "../../../_shared/download-csv";
import { ResponsiveTable } from "../../../_shared/responsive-table";
import { formatMoney, orderHref, statusLabel, type OrderItem } from "./_orders";

const filterTabs = [
  { label: "All Orders", value: "" },
  { label: "Processing", value: "processing" },
  { label: "Shipped", value: "shipped" },
  { label: "Delivered", value: "delivered" },
  { label: "Canceled", value: "canceled" },
];

const statusColorMap: Record<OrderItem["status"], StatusBadgeColor> = {
  processing: "yellow",
  shipped: "cyan",
  delivered: "green",
  canceled: "red",
};

export default function OrdersPage() {
  const router = useRouter();
  const { orderList, setOrderList } = useShopRecords();
  const [deleteTarget, setDeleteTarget] = useState<OrderItem | null>(null);
  const { table, toolbar, filtered, clearSelection, selectedItems } = useShopList(orderList, filterTabs, {
    day: row => row.date,
    amount: row => row.total,
    sort: { product: row => row.product, date: row => row.date, status: row => row.status, total: row => row.total },
  });

  const columns: ColumnDef<OrderItem>[] = useMemo(
    () => [
      {
        key: "id",
        header: "ID",
        minWidth: 120,
        render: (row) => (
          <Link
            href={orderHref(row)}
            className="text-sm font-medium text-fg-black hover:text-fg-blue no-underline"
          >
            {row.id}
          </Link>
        ),
      },
      {
        key: "product",
        header: "Product",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <CellImageText src={row.imageUrl} title={row.product} />
        ),
      },
      {
        key: "date",
        header: "Date",
        sortable: true,
        minWidth: 140,
        render: (row) => <CellMuted>{row.date}</CellMuted>,
      },
      {
        key: "customer",
        header: "Customer",
        minWidth: 186,
        render: (row) => (
          <CellTextSubtitle title={row.customer} subtitle={row.email} />
        ),
      },
      {
        key: "total",
        header: "Total",
        sortable: true,
        valueKind: "number",
        minWidth: 110,
        render: (row) => <CellNumber value={`$${row.total.toFixed(2)}`} />,
      },
      {
        key: "payment",
        header: "Payment",
        minWidth: 120,
        render: (row) => <CellMuted>{row.payment}</CellMuted>,
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        minWidth: 120,
        render: (row) => (
          <StatusBadge
            label={statusLabel(row.status)}
            color={statusColorMap[row.status]}
          />
        ),
      },
      {
        key: "actions",
        header: "",
        minWidth: 60,
        render: (row) => (
          <IconButton
            variant="ghost"
            shape="square"
            size="sm"
            aria-label={`Delete order ${row.id}`}
            onClick={() => setDeleteTarget(row)}
          >
            <TrashBinTrashLinear size={16} />
          </IconButton>
        ),
      },
    ],
    []
  );

  const summary = useCallback(
    (row: OrderItem) => {
      const href = orderHref(row);
      return {
        title: row.product,
        href,
        subtitle: `${row.id} · ${row.customer}`,
        value: formatMoney(row.total),
        meta: `${row.date} · ${row.payment}`,
        ariaLabel: `Order ${row.id}, ${row.product}, ${row.customer}`,
        actions: [
          { label: "View details", onSelect: () => router.push(href) },
          { label: "View invoice", onSelect: () => router.push(`${href}/invoice`) },
          { label: "Delete", danger: true, onSelect: () => setDeleteTarget(row) },
        ],
      };
    },
    [router]
  );

  return (
    <>
      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={open => { if (!open) setDeleteTarget(null); }}
        title={deleteTarget ? `Delete order ${deleteTarget.id}?` : "Delete order?"}
        description="This action can't be undone."
        color="red"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (!deleteTarget) return;
          setOrderList(items => items.filter(item => item.id !== deleteTarget.id));
          clearSelection();
          setDeleteTarget(null);
        }}
      />

      {/* Page Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Orders</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Orders" },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button disabled={!filtered.length} variant="tertiary" iconLeft={<DownloadMinimalisticLinear size={16} />} onClick={() => downloadCsv("orders.csv", filtered)}>
            Export
          </Button>
          <Button iconLeft={<PlusIcon size={16} />} onClick={() => router.push("/templates/ecommerce/orders/new")}>
            Add New
          </Button>
        </div>
      </div>

      <div className="hidden grid-cols-5 gap-3 lg:grid">
        {filterTabs.map(tab => (
          <StatCard key={tab.value} title={tab.label} width="full" density="compact"
            value={tab.value ? orderList.filter(row => row.status === tab.value).length : orderList.length} />
        ))}
      </div>

      {toolbar}
      <ResponsiveTable<OrderItem>
        columns={columns}
        {...table}
        label="Orders"
        exportName="orders"
        selectedItems={selectedItems}
        summary={summary}
      />
    </>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Button,
  CellImageText,
  CellText,
  CellTextSubtitle,
  ConfirmationDialog,
  IconButton,
  StatusBadge,
  ToolbarFilterButton,
} from "@aideui/core";
import type { ColumnDef, StatusBadgeColor } from "@aideui/core";
import { AltArrowRightLinear, EyeLinear, TrashBinMinimalisticLinear } from "@aideui/core/icons";

import { StatusFilter } from "./status-filter";
import { PagedDataTable } from "../../../_shared/paged-data-table";
import { orders as initialOrders, type OrderRow } from "./mock-data";
import { RecordDetailsModal } from "./record-details-modal";

type OrderStatus = OrderRow["status"];

const orderStatusColor: Record<OrderStatus, StatusBadgeColor> = {
  Processing: "yellow",
  Canceled: "red",
  Shipped: "blue",
  Success: "green",
  Delivered: "green",
};

const ORDERS_HREF = "/templates/ecommerce/orders";
export const NEW_ORDER_HREF = "/templates/ecommerce/orders/new";

export function RecentOrdersPanel({ accent }: {
  accent: "blue" | "black";
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialOrders);
  const [statuses, setStatuses] = useState<OrderStatus[]>([]);
  const [viewingId, setViewingId] = useState<string>();
  const [deletingId, setDeletingId] = useState<string>();

  const availableStatuses = useMemo(
    () => (Object.keys(orderStatusColor) as OrderStatus[]).filter((status) => initialOrders.some((order) => order.status === status)),
    [],
  );
  const visibleRows = statuses.length === 0 ? rows : rows.filter((row) => statuses.includes(row.status));
  const viewing = rows.find((row) => row.id === viewingId);
  const deleting = rows.find((row) => row.id === deletingId);

  const columns: ColumnDef<OrderRow>[] = [
    {
      key: "product",
      header: "Product",
      sortable: true,
      flex: true,
      render: (row) => <CellImageText src={row.productImg} title={row.product} subtitle={row.productSubtitle ?? ""} />,
    },
    {
      key: "customer",
      header: "Customer",
      width: "w-[200px]",
      render: (row) => <CellTextSubtitle title={row.customer} subtitle={row.customerEmail} />,
    },
    { key: "total", header: "Total", sortable: true, width: "w-[120px]", render: (row) => <CellText>{row.total}</CellText> },
    {
      key: "status",
      header: "Status",
      sortable: true,
      width: "w-[140px]",
      render: (row) => <StatusBadge label={row.status} color={orderStatusColor[row.status]} />,
    },
    {
      key: "actions",
      header: "",
      width: "w-[80px]",
      render: (row) => (
        <div className="flex items-center gap-2">
          <IconButton variant="ghost" shape="square" size="sm" aria-label={`View order ${row.invoice ?? row.id}`} onClick={() => setViewingId(row.id)}>
            <EyeLinear size={14} />
          </IconButton>
          <IconButton variant="ghost" shape="square" size="sm" aria-label={`Delete order ${row.invoice ?? row.id}`} onClick={() => setDeletingId(row.id)}>
            <TrashBinMinimalisticLinear size={14} />
          </IconButton>
        </div>
      ),
    },
  ];

  function confirmDelete() {
    if (!deletingId) return;
    setRows((current) => current.filter((row) => row.id !== deletingId));
    if (viewingId === deletingId) setViewingId(undefined);
    setDeletingId(undefined);
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-fg-black">Recent Orders</h3>
          <p className="text-sm text-fg-grey-500">
            {statuses.length ? `${visibleRows.length} of ${rows.length} orders` : `${rows.length} recent orders`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ToolbarFilterButton
            label={statuses.length ? `Filters (${statuses.length})` : "Filters"}
            panel={(close) => <StatusFilter statuses={availableStatuses} value={statuses} onApply={setStatuses} close={close} />}
          />
          <Button color={accent} size="sm" iconRight={<AltArrowRightLinear size={14} />} className="rounded-full" onClick={() => router.push(ORDERS_HREF)}>
            See More
          </Button>
        </div>
      </div>
      <PagedDataTable<OrderRow>
        key={statuses.join("|")}
        columns={columns}
        rows={visibleRows}
        emptyState={statuses.length ? "No orders match this status." : "No orders yet."}
      />
      <RecordDetailsModal
        open={Boolean(viewing)}
        onClose={() => setViewingId(undefined)}
        title={viewing ? `Order ${viewing.invoice ?? viewing.id}` : "Order"}
        details={viewing ? [
          { label: "Invoice", value: viewing.invoice ?? "—" },
          { label: "Product", value: viewing.productSubtitle ? `${viewing.product} (${viewing.productSubtitle})` : viewing.product },
          { label: "Date", value: viewing.date ?? "—" },
          { label: "Customer", value: viewing.customer },
          { label: "Email", value: viewing.customerEmail },
          { label: "Total", value: viewing.total },
          { label: "Payment", value: viewing.payment ?? "—" },
          { label: "Status", value: <StatusBadge label={viewing.status} color={orderStatusColor[viewing.status]} /> },
        ] : []}
      />
      <ConfirmationDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => { if (!next) setDeletingId(undefined); }}
        title="Delete order?"
        description={deleting ? `Delete order ${deleting.invoice ?? deleting.id}? This removes it from this demo and can't be undone.` : ""}
        color="red"
        icon={<TrashBinMinimalisticLinear size={32} color="var(--fg-red-600)" />}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onCancel={() => setDeletingId(undefined)}
        onConfirm={confirmDelete}
      />
    </>
  );
}

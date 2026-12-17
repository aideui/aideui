"use client";

import { useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DownloadMinimalisticLinear,
  PenLinear,
  TrashBinMinimalisticLinear,
} from "@aideui/core/icons";
import { PlusIcon } from "@aideui/core";
import {
  Breadcrumbs,
  Button,
  IconButton,
  StatusBadge,
  CellText,
  CellNumber,
  CellImageText,
  CellTextSubtitle,
  CellMuted,
  ConfirmationDialog,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { useShopList } from "../_shop-list";
import { useShopRecords } from "../_shop-records";
import { downloadCsv } from "../../../_shared/download-csv";
import { ResponsiveTable } from "../../../_shared/responsive-table";

import { statusMap, type ProductInventoryItem } from "./_inventory";

const filterTabs = [
  { label: "All Products", value: "" },
  { label: "Published", value: "published" },
  { label: "Low Stock", value: "low-stock" },
  { label: "Sold Out", value: "sold-out" },
  { label: "Draft", value: "draft" },
];

export default function ProductsPage() {
  const router = useRouter();
  const { productList, setProductList } = useShopRecords();
  const [deleteTarget, setDeleteTarget] = useState<ProductInventoryItem | null>(null);
  const { table, toolbar, filtered, clearSelection, selectedItems } = useShopList(productList, filterTabs, {
    day: row => row.addedDate,
    amount: row => row.price,
    sort: {
      sku: row => row.sku, product: row => row.name, category: row => row.category,
      stock: row => row.stock, price: row => row.price, status: row => statusMap[row.status].label,
      added: row => row.addedDate + " " + row.addedTime,
    },
  });

  const columns: ColumnDef<ProductInventoryItem>[] = useMemo(
    () => [
      {
        key: "sku",
        header: "SKU",
        sortable: true,
        width: "w-24",
        render: (row) => <CellText>{row.sku}</CellText>,
      },
      {
        key: "product",
        header: "Product",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <Link href={`/templates/ecommerce/products/${row.id}`} className="block">
            <CellImageText src={row.imageUrl} title={row.name} subtitle={row.variants} />
          </Link>
        ),
      },
      {
        key: "category",
        header: "Category",
        sortable: true,
        width: "w-28",
        render: (row) => <CellMuted>{row.category || "Unassigned"}</CellMuted>,
      },
      {
        key: "stock",
        header: "Stock",
        valueKind: "number",
        sortable: true,
        width: "w-20",
        render: (row) => <CellNumber value={String(row.stock)} />,
      },
      {
        key: "price",
        header: "Price",
        valueKind: "number",
        sortable: true,
        width: "w-24",
        render: (row) => <CellNumber value={`$${row.price.toFixed(2)}`} />,
      },
      {
        key: "status",
        header: "Status",
        sortable: true,
        width: "w-28",
        render: (row) => {
          const meta = statusMap[row.status];
          return <StatusBadge label={meta.label} color={meta.color} />;
        },
      },
      {
        key: "added",
        header: "Added",
        sortable: true,
        width: "w-28",
        render: (row) => <CellTextSubtitle title={row.addedDate} subtitle={row.addedTime} />,
      },
      {
        key: "actions",
        header: "",
        width: "w-16",
        render: (row) => (
          <div className="flex items-center gap-2">
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Edit product ${row.name}`}
              onClick={() => router.push(`/templates/ecommerce/products/${row.id}/edit`)}
            >
              <PenLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Delete product ${row.name}`}
              onClick={() => setDeleteTarget(row)}
            >
              <TrashBinMinimalisticLinear size={16} />
            </IconButton>
          </div>
        ),
      },
    ],
    [router]
  );

  const summary = useCallback(
    (row: ProductInventoryItem) => {
      const href = `/templates/ecommerce/products/${row.id}`;
      return {
        title: row.name,
        href,
        subtitle: `SKU ${row.sku} · ${row.category || "Unassigned"}`,
        value: `$${row.price.toFixed(2)}`,
        meta: `${row.stock} in stock · ${row.variants}`,
        ariaLabel: `Product ${row.name}, SKU ${row.sku}`,
        actions: [
          { label: "View", onSelect: () => router.push(href) },
          { label: "Edit", onSelect: () => router.push(`${href}/edit`) },
          { label: "Delete", danger: true, onSelect: () => setDeleteTarget(row) },
        ],
      };
    },
    [router]
  );

  return (
    <div className="flex flex-col gap-6">
      <ConfirmationDialog
        open={deleteTarget !== null}
        onOpenChange={open => { if (!open) setDeleteTarget(null); }}
        title={deleteTarget ? `Delete product ${deleteTarget.name}?` : "Delete product?"}
        description="This action can't be undone."
        color="red"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (!deleteTarget) return;
          setProductList(items => items.filter(item => item.id !== deleteTarget.id));
          clearSelection();
          setDeleteTarget(null);
        }}
      />

      {/* Page Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Product</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Product" },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button disabled={!filtered.length} variant="tertiary" iconLeft={<DownloadMinimalisticLinear size={16} />} onClick={() => downloadCsv("products.csv", filtered)}>
            Export
          </Button>
          <Button iconLeft={<PlusIcon size={16} />} onClick={() => router.push("/templates/ecommerce/products/new")}>
            Add New
          </Button>
        </div>
      </div>

      {toolbar}
      <ResponsiveTable<ProductInventoryItem>
        columns={columns}
        {...table}
        label="Products"
        exportName="products"
        selectedItems={selectedItems}
        summary={summary}
      />
    </div>
  );
}

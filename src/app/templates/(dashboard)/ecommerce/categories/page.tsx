"use client";

import { useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  DownloadMinimalisticLinear,
  PenLinear,
  TrashBinMinimalisticLinear,
} from "@aideui/core/icons";
import {
  Breadcrumbs,
  Button,
  IconButton,
  CellText,
  CellImageText,
  CellMuted,
  ConfirmationDialog,
  PlusIcon,
} from "@aideui/core";
import type { ColumnDef } from "@aideui/core";
import { downloadCsv } from "../../../_shared/download-csv";
import { ResponsiveTable } from "../../../_shared/responsive-table";
import { useLocalList } from "../../../_shared/use-local-list";

import { categoryKey, useShopRecords, type CategoryItem } from "../_shop-records";

const monthIndex: Record<string, number> = {
  Jan: 1, Feb: 2, Mar: 3, Apr: 4, May: 5, Jun: 6, Jul: 7, Aug: 8, Sep: 9, Oct: 10, Nov: 11, Dec: 12,
};

// "29 Dec 2022" -> 20221229, so added dates sort chronologically.
function dayValue(text: string) {
  const [day, month, year] = text.split(" ");
  return Number(year) * 10000 + (monthIndex[month] ?? 0) * 100 + Number(day);
}

const countValue = (text: string) => Number(text.replace(/,/g, "")) || 0;
const categoryHref = (row: CategoryItem) => `/templates/ecommerce/categories/${row.id}`;

export default function CategoriesPage() {
  const router = useRouter();
  const { categoryList, setCategoryList, setProductList } = useShopRecords();
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CategoryItem | null>(null);
  const { table, filtered, selectedItems, size, setSize } = useLocalList(categoryList, {
    initialSize: 5,
    sortBy: {
      category: (row) => row.name,
      sales: (row) => countValue(row.sales),
      stock: (row) => countValue(row.stock),
      added: (row) => dayValue(row.added),
    },
  });

  // Selection is keyed by record ID, so removing one row leaves the other selected rows intact.
  const handleDeleteCategory = useCallback((category: CategoryItem) => {
    const key = categoryKey(category.name);
    setCategoryList(prev => prev.filter(item => item.id !== category.id));
    // A later category with the same name must not inherit these products.
    setProductList(prev => prev.map(item => categoryKey(item.category) === key ? { ...item, category: "" } : item));
  }, [setCategoryList, setProductList]);

  const handleOpenDeleteModal = useCallback((record: CategoryItem) => {
    setDeleteTarget(record);
    setIsDeleteModalOpen(true);
  }, []);

  const handleCloseDeleteModal = useCallback(() => {
    setIsDeleteModalOpen(false);
    setDeleteTarget(null);
  }, []);

  const columns: ColumnDef<CategoryItem>[] = useMemo(
    () => [
      {
        key: "category",
        header: "Category",
        sortable: true,
        width: "w-60",
        render: (row) => (
          <div
            className="cursor-pointer"
            onClick={() => router.push(categoryHref(row))}
          >
            <CellImageText src={row.imageUrl} title={row.name} subtitle={row.description} />
          </div>
        ),
      },
      {
        key: "sales",
        header: "Sales",
        sortable: true,
        width: "w-[180px]",
        render: (row) => <CellText>{row.sales}</CellText>,
      },
      {
        key: "stock",
        header: "Stock",
        sortable: true,
        width: "w-[180px]",
        render: (row) => <CellText>{row.stock}</CellText>,
      },
      {
        key: "added",
        header: "Added",
        sortable: true,
        width: "w-[180px]",
        render: (row) => <CellMuted>{row.added}</CellMuted>,
      },
      {
        key: "actions",
        header: "",
        width: "w-[88px]",
        render: (row) => (
          <div className="flex items-center gap-3">
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Edit ${row.name}`}
              onClick={() => router.push(`${categoryHref(row)}/edit`)}
            >
              <PenLinear size={16} />
            </IconButton>
            <IconButton
              variant="ghost"
              shape="square"
              size="sm"
              aria-label={`Delete ${row.name}`}
              onClick={() => handleOpenDeleteModal(row)}
            >
              <TrashBinMinimalisticLinear size={16} />
            </IconButton>
          </div>
        ),
      },
    ],
    [router, handleOpenDeleteModal]
  );

  const summary = useCallback(
    (row: CategoryItem) => {
      const href = categoryHref(row);
      return {
        title: row.name,
        subtitle: row.description,
        value: `${row.sales} sales`,
        meta: `Stock ${row.stock} · Added ${row.added}`,
        href,
        ariaLabel: `Category ${row.name}`,
        actions: [
          { label: "Edit", onSelect: () => router.push(`${href}/edit`) },
          { label: "Delete", danger: true, onSelect: () => handleOpenDeleteModal(row) },
        ],
      };
    },
    [router, handleOpenDeleteModal]
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Delete confirmation dialog overlay */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <ConfirmationDialog
            title={deleteTarget ? `Delete ${deleteTarget.name}?` : "Delete Category?"}
            description={
              deleteTarget
                ? `Delete "${deleteTarget.name}"? Its products will remain in inventory without a category.`
                : "Do you want to delete this category? This action can't be undone"
            }
            confirmLabel="Delete"
            cancelLabel="Cancel"
            color="red"
            onConfirm={() => {
              if (deleteTarget) {
                handleDeleteCategory(deleteTarget);
              }
              handleCloseDeleteModal();
            }}
            onCancel={handleCloseDeleteModal}
          />
        </div>
      )}

      {/* Page Header */}
      <div className="flex items-start justify-between max-sm:flex-col max-sm:items-stretch max-sm:gap-3 max-sm:[&>div]:min-w-0 max-sm:[&>div]:max-w-full max-sm:[&>div]:flex-wrap">
        <div className="flex flex-col gap-1">
          <h1 className="min-w-0 wrap-anywhere text-display-l font-semibold text-fg-black leading-9 tracking-fg">Categories</h1>
          <Breadcrumbs
            items={[
              { label: "Dashboard", href: "/templates/ecommerce" },
              { label: "Categories" },
            ]}
          />
        </div>
        <div className="flex items-center gap-3">
          <Button disabled={!filtered.length} variant="tertiary" iconLeft={<DownloadMinimalisticLinear size={16} />} onClick={() => downloadCsv("categories.csv", filtered)}>
            Export all
          </Button>
          <Button iconLeft={<PlusIcon size={16} />} onClick={() => router.push("/templates/ecommerce/categories/new")}>
            Add New
          </Button>
        </div>
      </div>

      {/* Data Table */}
      <ResponsiveTable<CategoryItem>
        columns={columns}
        {...table}
        label="Categories"
        exportName="categories"
        selectedItems={selectedItems}
        pageSize={size}
        pageSizeOptions={[5, 10, 25]}
        onPageSizeChange={setSize}
        summary={summary}
      />
    </div>
  );
}

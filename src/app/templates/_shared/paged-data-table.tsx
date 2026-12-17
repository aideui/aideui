"use client";

import { useLocalPage } from "./use-local-list";
import { DataTable, type DataTableProps } from "@aideui/core";

type PagedDataTableProps<T> = Omit<DataTableProps<T>, "showPagination" | "currentPage" | "totalPages" | "onPageChange" | "paginationLabel"> & {
  pageSize?: number;
};

// Demo tables page through the rows they actually have instead of showing fixed page numbers.
export function PagedDataTable<T extends { id: string }>({ rows, pageSize = 5, locale = "en", ...props }: PagedDataTableProps<T>) {
  const page = useLocalPage(rows, pageSize);
  return <DataTable<T> getRowKey={(row) => row.id} {...props} {...page} locale={locale} />;
}

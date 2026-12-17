"use client";

import { useState } from "react";

/**
 * Page a complete, already filtered and sorted local dataset. Do not pass server-paged rows.
 * Page numbers and visible range are one-based (0–0 for an empty range).
 * Invalid sizes fall back to 10. Changing size resets the page. Reset filters with onPageChange(1).
 */
export function useLocalPage<T>(items: readonly T[], pageSize: number) {
  const size = Number.isSafeInteger(pageSize) && pageSize > 0 ? pageSize : 10;
  const [position, setPosition] = useState({ page: 1, size });
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const currentPage = position.size === size ? Math.min(position.page, totalPages) : 1;
  // Persist the clamp so growing a previously shortened list cannot revive an old page.
  if (position.page !== currentPage || position.size !== size) setPosition({ page: currentPage, size });
  const offset = (currentPage - 1) * size;
  const rows = items.slice(offset, offset + size);

  return {
    rows, currentPage, totalPages,
    firstRow: rows.length ? offset + 1 : 0,
    lastRow: offset + rows.length,
    onPageChange(next: number) {
      if (Number.isSafeInteger(next)) setPosition({ page: Math.min(totalPages, Math.max(1, next)), size });
    },
  };
}

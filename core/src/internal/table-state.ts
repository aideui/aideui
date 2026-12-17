// Pure, framework-independent table state: virtual row window plus page math and labels shared by
// Pagination, DataTable/FullWidthTable and ToolbarShowSelect. Pagination stays controlled: these
// helpers never slice rows, they only describe the pager.

export type TableVirtualWindow = { start: number; end: number };

/**
 * Rows [start, end) to mount. The window is clamped by index, so a stale or out-of-range scrollTop
 * (rows shrank, data was replaced, the browser clamped the scroll without an event yet) still yields
 * the last full screen of rows instead of an empty slice behind a huge spacer.
 */
export function getTableVirtualWindow({
  count,
  rowHeight,
  scrollTop,
  viewportHeight,
  overscan,
}: {
  count: number;
  rowHeight: number;
  scrollTop: number;
  viewportHeight: number;
  overscan: number;
}): TableVirtualWindow {
  if (count <= 0) return { start: 0, end: 0 };
  // A row height we cannot divide by: render everything rather than guess.
  if (!Number.isFinite(rowHeight) || rowHeight <= 0) return { start: 0, end: count };
  const extra = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 0;
  const screenRows = Math.max(1, Math.ceil((Number.isFinite(viewportHeight) && viewportHeight > 0 ? viewportHeight : rowHeight) / rowHeight));
  const top = Number.isFinite(scrollTop) ? Math.max(0, scrollTop) : 0;
  const first = Math.min(Math.floor(top / rowHeight), Math.max(0, count - screenRows));
  return {
    start: Math.max(0, first - extra),
    // +1 covers a partially scrolled top row pushing one more row into view.
    end: Math.min(count, first + screenRows + 1 + extra),
  };
}

export type PagingLocale = "zh" | "en";

export type PageItem = number | "...";

const maxVisiblePages = 5;

/** Whole number of pages, never negative. Non-finite input means no pages. */
export function normalizeTotalPages(totalPages: number): number {
  return Number.isFinite(totalPages) && totalPages > 0 ? Math.min(Math.floor(totalPages), Number.MAX_SAFE_INTEGER) : 0;
}

/** Current page clamped into 1..totalPages (1 when there are no pages). */
export function normalizeCurrentPage(currentPage: number, totalPages: number): number {
  const total = normalizeTotalPages(totalPages);
  const page = Number.isFinite(currentPage) ? Math.floor(currentPage) : 1;
  return Math.min(Math.max(1, total), Math.max(1, page));
}

/** Target page for a requested jump, or undefined when there is nowhere valid to go. */
export function clampPageRequest(page: number, totalPages: number): number | undefined {
  const total = normalizeTotalPages(totalPages);
  if (total < 1 || !Number.isFinite(page)) return undefined;
  return Math.min(total, Math.max(1, Math.round(page)));
}

/** Table window: first and last page always shown, current page centered between them. */
export function getCenteredPageWindow(totalPages: number, currentPage: number): PageItem[] {
  const total = normalizeTotalPages(totalPages);
  const current = normalizeCurrentPage(currentPage, total);
  if (total <= maxVisiblePages) return Array.from({ length: total }, (_, index) => index + 1);
  const pages: PageItem[] = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let page = start; page <= end; page++) pages.push(page);
  if (current < total - 2) pages.push("...");
  pages.push(total);
  return pages;
}

/** Standalone window: starts at the current page and runs forward; ellipsis on either side as needed. */
export function getForwardPageWindow(totalPages: number, currentPage: number, visible = maxVisiblePages): PageItem[] {
  const total = normalizeTotalPages(totalPages);
  if (total < 1) return [];
  const current = normalizeCurrentPage(currentPage, total);
  const count = Number.isFinite(visible) ? Math.min(maxVisiblePages, Math.max(1, Math.floor(visible))) : maxVisiblePages;
  // Compare against the remaining pages so the sum never leaves the safe-integer range.
  const shown = Math.min(count, total - current + 1);
  const pages: PageItem[] = [];
  if (current > 1) pages.push("...");
  for (let offset = 0; offset < shown; offset++) pages.push(current + offset);
  if (current + shown - 1 < total) pages.push("...");
  return pages;
}

export function isPageSize(size: unknown): size is number {
  return typeof size === "number" && Number.isFinite(size) && size >= 1;
}

/** Positive whole page sizes, deduplicated in the supplied order; a missing current size is added and the list sorted. */
export function normalizePageSizeOptions(options: readonly number[] | undefined, current?: number): number[] {
  const sizes = new Set((options ?? []).filter(isPageSize).map(Math.floor));
  if (!sizes.size || current === undefined || !isPageSize(current) || sizes.has(Math.floor(current))) return [...sizes];
  sizes.add(Math.floor(current));
  return [...sizes].sort((a, b) => a - b);
}

const labels = {
  zh: {
    navigation: "分页",
    previousPage: "上一页",
    nextPage: "下一页",
    page: (page: number) => `第 ${page} 页`,
    show: "显示",
    showValue: (value: string) => `显示 ${value}`,
    rowsPerPage: "每页",
    rowsPerPageValue: (size: number) => `每页 ${size} 条`,
    pageSizeOption: (size: number) => `${size} 条`,
    goToPrefix: "跳至",
    goToSuffix: "页",
    goToPage: "跳转到页码",
    noData: "暂无数据",
  },
  en: {
    navigation: "Pagination",
    previousPage: "Previous page",
    nextPage: "Next page",
    page: (page: number) => `Page ${page}`,
    show: "Show",
    showValue: (value: string) => `Show ${value}`,
    rowsPerPage: "Rows per page",
    rowsPerPageValue: (size: number) => `Rows per page: ${size}`,
    pageSizeOption: (size: number) => String(size),
    goToPrefix: "Go to",
    goToSuffix: "",
    goToPage: "Go to page",
    noData: "No data",
  },
} as const;

export function pagingLabels(locale: PagingLocale = "zh") {
  return locale === "en" ? labels.en : labels.zh;
}

export function getPagingSummary({
  currentPage,
  pageSize,
  rowCount,
  totalRows,
  locale = "zh",
}: {
  currentPage: number;
  pageSize: number;
  rowCount: number;
  totalRows?: number;
  locale?: PagingLocale;
}): string {
  const en = locale === "en";
  const total = totalRows !== undefined && Number.isFinite(totalRows) ? Math.max(0, Math.floor(totalRows)) : undefined;
  const count = Number.isFinite(rowCount) ? Math.max(0, Math.floor(rowCount)) : 0;
  if (count <= 0) {
    if (total === undefined) return pagingLabels(locale).noData;
    return en ? `Showing 0 of ${total}` : `显示 0，共 ${total} 条`;
  }
  const size = isPageSize(pageSize) ? Math.floor(pageSize) : 10;
  const page = Number.isFinite(currentPage) ? Math.max(1, Math.floor(currentPage)) : 1;
  const start = (page - 1) * size + 1;
  const end = start + count - 1;
  if (en) return total === undefined ? `Showing ${start}-${end}` : `Showing ${start}-${end} of ${total}`;
  return total === undefined ? `显示 ${start}-${end}` : `显示 ${start}-${end}，共 ${total} 条`;
}

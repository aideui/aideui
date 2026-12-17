import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act, useState, type Key, type ReactElement } from "react";
import { renderToString } from "react-dom/server";
import { DataTable, FullWidthTable, type ColumnDef, type FullWidthTableProps } from "../src/components/ui/data-table";
import { getForwardPageWindow, normalizePageSizeOptions, normalizeTotalPages } from "../src/internal/table-state";
import { Pagination } from "../src/components/ui/pagination";
import { ToolbarShowSelect } from "../src/components/ui/toolbar";
import { agentControls, type AgentTableControl } from "../src/lib/agent-control";
import { click, flush, press, setup, type as typeInto } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

type Item = { id: string; name: string };
const makeRows = (count: number, offset = 0): Item[] => Array.from({ length: count }, (_, index) => ({ id: String(offset + index), name: `Item ${offset + index}` }));
const columns: ColumnDef<Item>[] = [
  { key: "name", header: "Name", render: row => row.name },
  { key: "id", header: "ID", render: row => row.id },
];
const getRowKey = (row: Item) => row.id;

const labels = {
  en: {
    navigation: "Pagination", previous: "Previous page", next: "Next page", select: "Select all rows",
    page: (page: number) => `Page ${page}`, row: (row: number) => `Select row ${row}`,
    jump: "Go to page", empty: "No data", pageLabel: /^Page \d+$/,
  },
  zh: {
    navigation: "分页", previous: "上一页", next: "下一页", select: "选择全部行",
    page: (page: number) => `第 ${page} 页`, row: (row: number) => `选择第 ${row} 行`,
    jump: "跳转到页码", empty: "暂无数据", pageLabel: /^第 \d+ 页$/,
  },
} as const;
type Locale = keyof typeof labels;
const locales: Locale[] = ["en", "zh"];
const localeProps = (locale: Locale) => (locale === "en" ? { locale: "en" as const } : {});

const byLabel = (label: string) => document.querySelector<HTMLElement>(`[aria-label="${label}"]`);
const pageButtons = (locale: Locale) => [...document.querySelectorAll<HTMLButtonElement>("button[aria-label]")].filter(node => labels[locale].pageLabel.test(node.getAttribute("aria-label")!));
const currentPageLabel = () => document.querySelector('[aria-current="page"]')?.getAttribute("aria-label");
const tableControl = (selector: string) => agentControls().find(entry => entry.element === document.querySelector(selector))?.control as AgentTableControl | undefined;
const sorted = (values: readonly string[] | undefined) => [...(values ?? [])].sort();
const footerText = () => document.querySelector("[data-forge-full-width-table]")!.lastElementChild!.textContent ?? "";
const pageSizeTrigger = (locale: Locale, size: number) => [...document.querySelectorAll<HTMLElement>("button")].find(node =>
  locale === "en" ? node.getAttribute("aria-label")?.startsWith("Rows per page") : node.textContent?.trim() === `${size} 条`);
const chooseSize = async (size: number) => click([...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find(item => item.textContent?.includes(String(size)))!);

// Fails with a short message instead of letting node:assert dump a whole DOM node.
const need = (label: string): HTMLElement => {
  const node = byLabel(label);
  assert.ok(node, `missing control: ${label}`);
  return node;
};

type TableProps = Partial<FullWidthTableProps<Item>>;
const tables = [
  { name: "DataTable", selector: "[data-forge-data-table]", render: (props: TableProps) => <DataTable columns={columns} getRowKey={getRowKey} showPagination {...props} rows={props.rows ?? []} /> },
  { name: "FullWidthTable", selector: "[data-forge-full-width-table]", render: (props: TableProps) => <FullWidthTable columns={columns} getRowKey={getRowKey} {...props} rows={props.rows ?? []} /> },
];

for (const table of tables) {
  for (const locale of locales) {
    test(`${table.name} ${locale}: pager, selection, size and jump controls expose localized accessible names`, async () => {
      const env = setup(); const t = labels[locale];
      const pages: number[] = []; const sizes: number[] = [];
      const props = { ...localeProps(locale), rows: makeRows(10), showCheckbox: true, currentPage: 2, totalPages: 3, pageSize: 10, pageSizeOptions: [10, 25], onPageSizeChange: (size: number) => sizes.push(size), showQuickJumper: true, onPageChange: (page: number) => pages.push(page), selectedRowKeys: new Set<Key>(), onSelectedRowKeysChange: () => {} };
      try {
        await act(async () => env.root.render(table.render(props)));
        assert.ok(byLabel(t.navigation), "pager is a named region");
        assert.ok(byLabel(t.select));
        assert.ok(byLabel(t.row(1)));
        assert.equal((byLabel(t.previous) as HTMLButtonElement).disabled, false);
        assert.equal((byLabel(t.next) as HTMLButtonElement).disabled, false);
        assert.equal(currentPageLabel(), t.page(2));
        await click(need(t.page(3)));
        await click(need(t.previous));
        await click(need(t.next));
        assert.deepEqual(pages, [3, 1, 3]);

        const trigger = pageSizeTrigger(locale, 10);
        assert.ok(trigger, "page size trigger is present");
        await click(trigger);
        await chooseSize(25);
        assert.deepEqual(sizes, [25]);

        pages.length = 0;
        const input = need(t.jump) as HTMLInputElement;
        await typeInto(input, "99");
        await press(input, "Enter");
        assert.deepEqual(pages, [3], "jump clamps to the last page");
      } finally { await env.cleanup(); }
    });

    test(`${table.name} ${locale}: zero pages hide numbered pages, hide or disable the jump field, and disable both arrows`, async () => {
      const env = setup(); const t = labels[locale]; const pages: number[] = [];
      const props = { ...localeProps(locale), rows: [], currentPage: 1, totalPages: 0, pageSize: 10, showQuickJumper: true, onPageChange: (page: number) => pages.push(page) };
      try {
        await act(async () => env.root.render(table.render(props)));
        assert.equal(pageButtons(locale).length, 0);
        assert.equal((byLabel(t.previous) as HTMLButtonElement).disabled, true);
        assert.equal((byLabel(t.next) as HTMLButtonElement).disabled, true);
        const jump = byLabel(t.jump) as HTMLInputElement | null;
        assert.ok(!jump || jump.disabled, "jump field is hidden or disabled");
        assert.ok(document.body.textContent?.includes(t.empty));
        assert.equal(tableControl(table.selector)?.goToPage, undefined);
        await click(need(t.next));
        assert.deepEqual(pages, []);
      } finally { await env.cleanup(); }
    });

    test(`${table.name} ${locale}: out-of-range or invalid currentPage is normalized in the display and the agent readback`, async () => {
      const env = setup(); const t = labels[locale]; const pages: number[] = [];
      try {
        for (const [input, expected] of [[99, 3], [0, 1], [Number.NaN, 1]] as const) {
          await act(async () => env.root.render(table.render({ ...localeProps(locale), rows: makeRows(3), currentPage: input, totalPages: 3, onPageChange: (page: number) => pages.push(page) })));
          assert.equal(currentPageLabel(), t.page(expected), `currentPage ${input}`);
          assert.deepEqual(tableControl(table.selector)?.page, { current: expected, total: 3 });
          assert.equal((byLabel(t.next) as HTMLButtonElement).disabled, expected === 3);
          assert.equal((byLabel(t.previous) as HTMLButtonElement).disabled, expected === 1);
        }
      } finally { await env.cleanup(); }
    });

    test(`${table.name} ${locale}: without onPageChange nothing is emitted and the agent cannot change pages`, async () => {
      const env = setup(); const t = labels[locale];
      try {
        await act(async () => env.root.render(table.render({ ...localeProps(locale), rows: makeRows(3), currentPage: 2, totalPages: 3 })));
        assert.equal((byLabel(t.previous) as HTMLButtonElement).disabled, true);
        assert.equal((byLabel(t.next) as HTMLButtonElement).disabled, true);
        assert.equal((need(t.page(2)) as HTMLButtonElement).disabled, true);
        await click(need(t.page(3)));
        await click(need(t.next));
        assert.equal(currentPageLabel(), t.page(2));
        assert.equal(tableControl(table.selector)?.goToPage, undefined);
      } finally { await env.cleanup(); }
    });
  }
}

test("FullWidthTable: English summary and empty state; Chinese defaults stay", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FullWidthTable locale="en" columns={columns} rows={makeRows(2, 10)} getRowKey={getRowKey} pageSize={10} currentPage={2} totalPages={2} totalRows={12} />));
    assert.ok(footerText().includes("Showing 11-12 of 12"), footerText());
    await act(async () => env.root.render(<FullWidthTable columns={columns} rows={makeRows(2, 10)} getRowKey={getRowKey} pageSize={10} currentPage={2} totalPages={2} totalRows={12} />));
    assert.ok(footerText().includes("显示 11-12，共 12 条"), footerText());
  } finally { await env.cleanup(); }
});

test("FullWidthTable: the header rows-per-page selector is labelled in English", async () => {
  const env = setup(); const sizes: number[] = [];
  try {
    await act(async () => env.root.render(<FullWidthTable locale="en" title="Items" showRowCount columns={columns} rows={makeRows(10)} getRowKey={getRowKey} pageSize={10} totalPages={2} onRowCountChange={size => sizes.push(size)} />));
    const header = document.querySelector("[data-forge-full-width-table]")!.firstElementChild!.textContent ?? "";
    assert.ok(header.includes("Show"), header);
    assert.ok(!header.includes("显示"), header);
    const select = need("Rows per page");
    assert.ok(select instanceof document.defaultView!.HTMLSelectElement, "header selector is a native select");
    await act(async () => {
      select.value = "25";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    assert.deepEqual(sizes, [25]);
  } finally { await env.cleanup(); }
});

test("FullWidthTable: summary follows the clamped page only when totalPages is supplied", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FullWidthTable locale="en" columns={columns} rows={makeRows(2, 20)} getRowKey={getRowKey} pageSize={10} currentPage={99} totalPages={3} totalRows={22} />));
    assert.ok(footerText().includes("Showing 21-22 of 22"), footerText());
    await act(async () => env.root.render(<FullWidthTable locale="en" columns={columns} rows={makeRows(2, 20)} getRowKey={getRowKey} pageSize={10} currentPage={3} totalRows={22} />));
    assert.ok(footerText().includes("Showing 21-22 of 22"), footerText());
    await act(async () => env.root.render(<FullWidthTable locale="en" showPagination={false} columns={columns} rows={makeRows(2, 20)} getRowKey={getRowKey} pageSize={10} currentPage={3} totalPages={1} totalRows={22} />));
    assert.ok(footerText().includes("Showing 21-22 of 22"), footerText());
  } finally { await env.cleanup(); }
});

test("FullWidthTable: invalid first size option falls back to the first valid one", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FullWidthTable locale="en" columns={columns} rows={makeRows(5)} getRowKey={getRowKey} totalPages={2} pageSizeOptions={[0, 20, 50]} onPageSizeChange={() => {}} />));
    assert.ok(pageSizeTrigger("en", 20)?.getAttribute("aria-label")?.includes("20"), "footer selector shows the first valid option");
    assert.ok(footerText().includes("1-5"), footerText());
  } finally { await env.cleanup(); }
});

test("FullWidthTable: header size selector renders without a title and is disabled without callbacks", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FullWidthTable locale="en" showRowCount columns={columns} rows={makeRows(10)} getRowKey={getRowKey} pageSize={10} totalPages={2} />));
    const select = need("Rows per page");
    assert.ok(select instanceof document.defaultView!.HTMLSelectElement);
    assert.equal(select.disabled, true);
  } finally { await env.cleanup(); }
});

test("TableGrid: emptyState={null} stays deliberately empty, undefined shows the default", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<DataTable columns={columns} rows={[]} getRowKey={getRowKey} />));
    assert.ok((document.querySelector("tbody td")?.textContent ?? "").length > 0, "default empty text");
    await act(async () => env.root.render(<DataTable columns={columns} rows={[]} getRowKey={getRowKey} emptyState={null} />));
    assert.equal(document.querySelector("tbody td")?.textContent, "");
  } finally { await env.cleanup(); }
});

test("pagination helpers: huge, fractional and non-finite inputs stay bounded", () => {
  assert.equal(normalizeTotalPages(1e300), Number.MAX_SAFE_INTEGER);
  assert.equal(normalizeTotalPages(2.9), 2);
  assert.equal(normalizeTotalPages(Number.NaN), 0);
  assert.equal(normalizeTotalPages(Number.POSITIVE_INFINITY), 0);
  const edge = getForwardPageWindow(1e300, 1e300);
  assert.deepEqual(edge, ["...", Number.MAX_SAFE_INTEGER]);
  assert.equal(getForwardPageWindow(100, 1, 1e9).length, 6);
  assert.deepEqual(getForwardPageWindow(10, 2.7, Number.POSITIVE_INFINITY), ["...", 2, 3, 4, 5, 6, "..."]);
  assert.deepEqual(getForwardPageWindow(Number.NaN, 1), []);
});

test("normalizePageSizeOptions keeps the supplied order and only sorts when adding the current size", () => {
  assert.deepEqual(normalizePageSizeOptions([25, 10, 25, 0, Number.NaN, 10.5], 10), [25, 10]);
  assert.deepEqual(normalizePageSizeOptions([25, 10], 50), [10, 25, 50]);
  assert.deepEqual(normalizePageSizeOptions(undefined, 10), []);
});

test("ToolbarShowSelect: English label, Chinese default, and the same change callback", async () => {
  const env = setup(); const changes: string[] = [];
  const options = [{ label: "10", value: "10" }, { label: "25", value: "25" }];
  try {
    await act(async () => env.root.render(<ToolbarShowSelect value="10" options={options} onChange={value => changes.push(value)} />));
    assert.ok(document.body.textContent?.includes("显示"));
    await act(async () => env.root.render(<ToolbarShowSelect locale="en" value="10" options={options} onChange={value => changes.push(value)} />));
    assert.ok(document.body.textContent?.includes("Show"));
    assert.ok(!document.body.textContent?.includes("显示"));
    await click(need("Show 10"));
    await click([...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find(item => item.textContent === "25")!);
    assert.deepEqual(changes, ["25"]);
  } finally { await env.cleanup(); }
});

test("Pagination: zero pages and an overlarge currentPage normalize in both locales", () => {
  for (const locale of locales) {
    const t = labels[locale];
    const empty = new JSDOM(renderToString(<Pagination totalPages={0} currentPage={4} locale={locale} />)).window.document;
    assert.equal([...empty.querySelectorAll("button[aria-label]")].filter(node => t.pageLabel.test(node.getAttribute("aria-label")!)).length, 0);
    assert.equal(empty.querySelector<HTMLButtonElement>(`[aria-label="${t.previous}"]`)!.disabled, true);
    assert.equal(empty.querySelector<HTMLButtonElement>(`[aria-label="${t.next}"]`)!.disabled, true);
    const last = new JSDOM(renderToString(<Pagination totalPages={3} currentPage={99} locale={locale} />)).window.document;
    assert.equal(last.querySelector('[aria-current="page"]')?.getAttribute("aria-label"), t.page(3));
    assert.equal(last.querySelector<HTMLButtonElement>(`[aria-label="${t.next}"]`)!.disabled, true);
    assert.equal(last.querySelector(`[aria-label="${t.navigation}"]`)?.getAttribute("role"), "navigation");
  }
});

// The caller owns paging: "local" slices a full list, "server" swaps in the rows a request returned.
function PagedTable({ mode, render }: { mode: "local" | "server"; render: (props: TableProps) => ReactElement }): ReactElement {
  const all = makeRows(25);
  const [page, setPage] = useState(1);
  const [serverRows, setServerRows] = useState(all.slice(0, 10));
  const [selected, setSelected] = useState<Set<Key>>(new Set());
  const changePage = (next: number) => {
    setPage(next);
    if (mode === "server") setServerRows(all.slice((next - 1) * 10, next * 10));
  };
  const rows = mode === "local" ? all.slice((page - 1) * 10, page * 10) : serverRows;
  return render({ locale: "en", rows, showCheckbox: true, pageSize: 10, currentPage: page, totalPages: 3, totalRows: 25,
    onPageChange: changePage, selectedRowKeys: selected, onSelectedRowKeysChange: setSelected });
}

for (const table of tables) for (const mode of ["local", "server"] as const) {
  test(`${table.name} controlled ${mode} paging keeps stable-key selection across pages and agent updates`, async () => {
    const env = setup(); const selector = table.selector;
    const rowKeys = () => [...document.querySelectorAll<HTMLElement>("tbody tr[data-row-key]")].map(row => row.dataset.rowKey);
    try {
      await act(async () => env.root.render(<PagedTable mode={mode} render={table.render} />));
      assert.equal(rowKeys().length, 10);
      await click(byLabel("Select row 1")!);
      assert.deepEqual(tableControl(selector)?.selected, ["0"]);

      await click(byLabel("Page 2")!);
      assert.deepEqual(rowKeys()[0], "10");
      assert.equal(currentPageLabel(), "Page 2");
      assert.deepEqual(tableControl(selector)?.page, { current: 2, total: 3 });
      assert.deepEqual(tableControl(selector)?.selected, ["0"], "off-page selection survives the page change");

      await act(async () => tableControl(selector)!.select!(["10"]));
      await flush();
      assert.deepEqual(sorted(tableControl(selector)?.selected), ["0", "10"], "agent select keeps other pages' keys");

      await act(async () => tableControl(selector)!.goToPage!(99));
      await flush();
      assert.equal(currentPageLabel(), "Page 3");
      assert.equal(rowKeys().length, 5);
      if (table.name === "FullWidthTable") assert.ok(footerText().includes("Showing 21-25 of 25"), footerText());
      assert.deepEqual(sorted(tableControl(selector)?.selected), ["0", "10"]);

      await click(byLabel("Select all rows")!);
      assert.deepEqual(sorted(tableControl(selector)?.selected), ["0", "10", "20", "21", "22", "23", "24"]);
    } finally { await env.cleanup(); }
  });
}

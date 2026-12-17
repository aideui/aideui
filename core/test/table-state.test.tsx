import assert from "node:assert/strict";
import { act, type Key } from "react";
import { CellActions, DataTable, FullWidthTable, type ColumnDef } from "../src/components/ui/data-table";
import { agentControls, type AgentTableControl } from "../src/lib/agent-control";
import { getTableVirtualWindow } from "../src/internal/table-state";
import { click, flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

type Item = { id: string; name: string };
const makeRows = (count: number, offset = 0): Item[] => Array.from({ length: count }, (_, index) => ({ id: String(offset + index), name: `客户 ${offset + index}` }));
const columns: ColumnDef<Item>[] = [
  { key: "name", header: "客户", render: row => row.name, sortable: true },
  { key: "id", header: "编号", render: row => row.id },
];
const getRowKey = (row: Item) => row.id;
const button = (label: string) => [...document.querySelectorAll<HTMLElement>("button")].find(node => node.getAttribute("aria-label") === label || node.textContent?.trim() === label);
const footerText = () => document.querySelector("[data-forge-full-width-table]")!.lastElementChild!.textContent ?? "";
const renderedKeys = () => [...document.querySelectorAll<HTMLElement>("tbody tr[data-row-key]")].map(row => row.dataset.rowKey);
const spacers = () => [...document.querySelectorAll<HTMLElement>("tbody tr[aria-hidden]")].filter(row => !row.querySelector(".forge-skeleton"));
const tableControl = (selector: string) => agentControls().find(entry => entry.element === document.querySelector(selector))?.control as AgentTableControl | undefined;
const changeSelect = async (select: HTMLSelectElement, value: string) => {
  await act(async () => {
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await flush();
};

test("FullWidthTable: pageSize drives the summary even with the legacy currentRowCount default", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FullWidthTable columns={columns} rows={makeRows(20, 20)} getRowKey={getRowKey} pageSize={20} currentPage={2} totalPages={5} totalRows={100} />));
    assert.ok(footerText().includes("显示 21-40，共 100 条"), footerText());
    assert.ok(!footerText().includes("11-30"));
    // Both set explicitly: pageSize wins over the legacy alias.
    await act(async () => env.root.render(<FullWidthTable columns={columns} rows={makeRows(20, 20)} getRowKey={getRowKey} pageSize={20} currentRowCount={10} currentPage={2} totalPages={5} totalRows={100} />));
    assert.ok(footerText().includes("显示 21-40，共 100 条"), footerText());
    // Legacy-only callers keep working.
    await act(async () => env.root.render(<FullWidthTable columns={columns} rows={makeRows(25, 25)} getRowKey={getRowKey} currentRowCount={25} currentPage={2} totalPages={4} totalRows={100} />));
    assert.ok(footerText().includes("显示 26-50，共 100 条"), footerText());
    // Default stays 10 and no page size selector appears by default.
    await act(async () => env.root.render(<FullWidthTable title="客户" columns={columns} rows={makeRows(10, 10)} getRowKey={getRowKey} currentPage={2} totalPages={10} totalRows={100} />));
    assert.ok(footerText().includes("显示 11-20，共 100 条"), footerText());
    assert.equal(document.querySelector("select"), null);
    assert.equal(button("10 条"), undefined);
  } finally { await env.cleanup(); }
});

test("FullWidthTable: only one page size selector, and it reports to both handlers", async () => {
  const env = setup(); const sizes: number[] = []; const counts: number[] = [];
  const common = { title: "客户", columns, rows: makeRows(20, 20), getRowKey, currentPage: 2, totalPages: 5, totalRows: 100 };
  try {
    await act(async () => env.root.render(<FullWidthTable {...common} showRowCount pageSize={20} onRowCountChange={count => counts.push(count)} pageSizeOptions={[20, 50]} onPageSizeChange={size => sizes.push(size)} />));
    assert.equal(document.querySelector("select"), null, "legacy header selector hidden while the footer one is shown");
    await click(button("20 条")!);
    await click([...document.querySelectorAll<HTMLElement>('[role="menuitemradio"]')].find(item => item.textContent === "50 条")!);
    assert.deepEqual(sizes, [50]);
    assert.deepEqual(counts, [50]);

    // Legacy header selector alone shows the effective size, even when it is not among the legacy options.
    sizes.length = 0; counts.length = 0;
    await act(async () => env.root.render(<FullWidthTable {...common} showRowCount pageSize={20} onRowCountChange={count => counts.push(count)} onPageSizeChange={size => sizes.push(size)} />));
    const select = document.querySelector<HTMLSelectElement>("select")!;
    assert.ok(select, "header selector shown when no footer selector");
    assert.equal(select.value, "20");
    assert.equal(button("20 条"), undefined, "no footer selector");
    await changeSelect(select, "25");
    assert.deepEqual(counts, [25]);
    assert.deepEqual(sizes, [25]);

    // The same handler passed to both is called once.
    const shared: number[] = []; const record = (size: number) => shared.push(size);
    await act(async () => env.root.render(<FullWidthTable {...common} showRowCount pageSize={20} onRowCountChange={record} onPageSizeChange={record} />));
    await changeSelect(document.querySelector<HTMLSelectElement>("select")!, "50");
    assert.deepEqual(shared, [50]);
  } finally { await env.cleanup(); }
});

test("virtual window is clamped by index", () => {
  assert.deepEqual(getTableVirtualWindow({ count: 3, rowHeight: 53, scrollTop: 53000, viewportHeight: 400, overscan: 6 }), { start: 0, end: 3 });
  assert.deepEqual(getTableVirtualWindow({ count: 0, rowHeight: 53, scrollTop: 53000, viewportHeight: 400, overscan: 6 }), { start: 0, end: 0 });
  const deep = getTableVirtualWindow({ count: 10000, rowHeight: 53, scrollTop: 53000, viewportHeight: 400, overscan: 6 });
  assert.ok(deep.start <= 1000 && deep.end > 1007 && deep.end - deep.start < 40, JSON.stringify(deep));
  const end = getTableVirtualWindow({ count: 10000, rowHeight: 53, scrollTop: 1e9, viewportHeight: 400, overscan: 6 });
  assert.equal(end.end, 10000);
  assert.ok(end.end - end.start >= 8);
  assert.deepEqual(getTableVirtualWindow({ count: 5, rowHeight: 0, scrollTop: 10, viewportHeight: 400, overscan: 6 }), { start: 0, end: 5 });
});

test("DataTable virtualized: shrinking rows after a deep scroll still renders them without a stale spacer", async () => {
  const env = setup();
  const props = { columns, getRowKey, maxHeight: 400, virtualized: { rowHeight: 53 } };
  try {
    await act(async () => env.root.render(<DataTable {...props} rows={makeRows(10000)} />));
    const scroller = document.querySelector<HTMLElement>("[data-forge-table-scroll]")!;
    // A scroll position the DOM has not clamped (stale): the window must still be clamped by index.
    Object.defineProperty(scroller, "scrollTop", { configurable: true, writable: true, value: 53000 });
    await act(async () => { scroller.dispatchEvent(new Event("scroll")); });
    assert.ok(renderedKeys().includes("1000"), `row 1000 rendered: ${renderedKeys().slice(0, 3)}`);
    assert.ok(renderedKeys().length < 40, `windowed: ${renderedKeys().length}`);
    const before = spacers().reduce((sum, row) => sum + parseFloat(row.style.height), 0) + renderedKeys().length * 53;
    assert.equal(before, 10000 * 53, "spacers plus rows keep the full scroll height");

    await act(async () => env.root.render(<DataTable {...props} rows={makeRows(3)} />));
    assert.deepEqual(renderedKeys(), ["0", "1", "2"]);
    assert.equal(spacers().length, 0, "no placeholder rows left over");
  } finally { await env.cleanup(); }
});

test("DataTable virtualized: emptied then refilled data starts where the browser clamped the scroll", async () => {
  const env = setup();
  const props = { columns, getRowKey, maxHeight: 400, virtualized: { rowHeight: 53 } };
  try {
    await act(async () => env.root.render(<DataTable {...props} rows={makeRows(10000)} />));
    const scroller = document.querySelector<HTMLElement>("[data-forge-table-scroll]")!;
    // Emulate the browser: scrollTop never exceeds content height minus the viewport, and the clamp
    // happens silently when content shrinks (no scroll event).
    let stored = 0;
    const contentHeight = () => [...scroller.querySelectorAll<HTMLElement>("tbody tr")].reduce((sum, row) => sum + (parseFloat(row.style.height) || 0), 0);
    Object.defineProperty(scroller, "scrollTop", {
      configurable: true,
      get: () => (stored = Math.min(stored, Math.max(0, contentHeight() - 400))),
      set: (value: number) => { stored = value; },
    });
    scroller.scrollTop = 53000;
    await act(async () => { scroller.dispatchEvent(new Event("scroll")); });
    assert.ok(renderedKeys().includes("1000"));

    await act(async () => env.root.render(<DataTable {...props} rows={[]} />));
    assert.ok(document.querySelector("tbody")!.textContent?.includes("暂无数据"));
    assert.equal(spacers().length, 0);

    await act(async () => env.root.render(<DataTable {...props} rows={makeRows(10000, 0)} />));
    assert.equal(renderedKeys()[0], "0", `refill starts at the top: ${renderedKeys().slice(0, 3)}`);
    assert.equal(spacers().filter(row => row.dataset.forgeTableSpacer === "before").length, 0);
  } finally { await env.cleanup(); }
});

test("DataTable virtualized: tree rows ignore virtualization and keep cross-page key selection", async () => {
  const env = setup(); const changes: Set<Key>[] = [];
  type Node = Item & { children?: Node[] };
  const tree: Node[] = [{ id: "A", name: "父", children: [{ id: "A-1", name: "子" }] }, { id: "B", name: "乙" }];
  try {
    await act(async () => env.root.render(<DataTable<Node> columns={columns} rows={tree} getRowKey={getRowKey} getRowChildren={row => row.children} defaultExpandedRowKeys={["A"]}
      maxHeight={400} virtualized={{ rowHeight: 53 }} showCheckbox selectedRowKeys={new Set<Key>(["off-page"])} onSelectedRowKeysChange={keys => changes.push(keys)} />));
    assert.deepEqual(renderedKeys(), ["A", "A-1", "B"]);
    assert.equal(spacers().length, 0);
    await click(document.querySelector<HTMLElement>('[aria-label="选择全部行"]')!);
    assert.deepEqual([...changes.at(-1)!].sort(), ["A", "A-1", "B", "off-page"]);
    assert.deepEqual(tableControl("[data-forge-data-table]")?.selected, ["off-page"]);
  } finally { await env.cleanup(); }
});

test("TableGrid: sortable column without onSort has no sort button and is not reported as sortable", async () => {
  const env = setup(); const sorted: string[] = [];
  try {
    await act(async () => env.root.render(<DataTable columns={columns} rows={makeRows(3)} getRowKey={getRowKey} sortColumnKey="name" sortDirection="asc" />));
    assert.equal(button("按客户排序"), undefined);
    assert.equal(document.querySelectorAll("thead button").length, 0);
    assert.equal(document.querySelector('th[data-col-key="name"]')?.getAttribute("aria-sort"), "ascending", "current order is still described");
    assert.ok(document.querySelector('th[data-col-key="name"] [data-forge-table-sort-indicator][aria-hidden]'));
    let control = tableControl("[data-forge-data-table]")!;
    assert.ok(control.columns.every(column => !column.sortable), JSON.stringify(control.columns));
    assert.equal(control.sortBy, undefined);

    await act(async () => env.root.render(<DataTable columns={columns} rows={makeRows(3)} getRowKey={getRowKey} sortColumnKey="name" sortDirection="desc" onSort={key => sorted.push(key)} />));
    assert.equal(document.querySelector("[data-forge-table-sort-indicator]"), null);
    const sortButton = button("按客户排序")!;
    assert.equal(sortButton.closest("th")?.getAttribute("aria-sort"), "descending");
    assert.equal(sortButton.textContent, "客户", "the visible column label is part of the sort target");
    await click(sortButton);
    assert.deepEqual(sorted, ["name"]);
    control = tableControl("[data-forge-data-table]")!;
    assert.equal(control.columns.find(column => column.key === "name")?.sortable, true);
    assert.equal(control.columns.find(column => column.key === "id")?.sortable, undefined);
    control.sortBy?.("id");
    control.sortBy?.("name");
    assert.deepEqual(sorted, ["name", "name"], "agent can only sort sortable columns");
  } finally { await env.cleanup(); }
});

test("CellActions: accessible names follow the table language and preserve action callbacks", async () => {
  const env = setup();
  const events: string[] = [];
  const actions = <CellActions actions={["mail", "phone", "chat", "eye", "pen", "trash"]} onAction={key => events.push(key)} onKebab={() => events.push("more")} />;
  const props = { columns: [{ key: "actions", header: "", render: () => actions }], rows: makeRows(1), getRowKey, showCheckbox: false };
  const labels = () => [...document.querySelectorAll("td[data-col-key=actions] button")].map(node => node.getAttribute("aria-label"));
  try {
    await act(async () => env.root.render(<DataTable {...props} />));
    assert.deepEqual(labels(), ["发送邮件", "拨打电话", "聊天", "查看", "编辑", "删除", "更多操作"]);
    await click(button("编辑")!);
    await act(async () => env.root.render(<FullWidthTable {...props} locale="en" />));
    assert.deepEqual(labels(), ["Email", "Call", "Chat", "View", "Edit", "Delete", "More actions"]);
    await click(button("View")!);
    await click(button("More actions")!);
    assert.deepEqual(events, ["pen", "eye", "more"]);
  } finally { await env.cleanup(); }
});

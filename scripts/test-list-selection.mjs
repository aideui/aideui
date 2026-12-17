import assert from "node:assert/strict";
import { resolveObjectURL } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadTemplate(file, imports = {}) {
  const source = fs.readFileSync(path.join("src/app/templates", file), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const exports = {};
  new Function("exports", "require", compiled)(exports, name => Object.hasOwn(imports, name) ? imports[name] : require(name));
  return exports;
}

await import("../core/test/setup/dom-globals.cjs");
const { act, createElement } = await import("react");
const { createRoot } = await import("react-dom/client");
const list = loadTemplate("_shared/use-local-list.ts", { "@aideui/core": loadTemplate("../../../core/src/lib/use-local-page.ts") });
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

// Two "Lamp" rows share a name but not an ID.
const rows = [
  { id: "a", name: "Lamp", price: 30 }, { id: "b", name: "Desk", price: 10 }, { id: "c", name: "Lamp", price: 20 },
  { id: "d", name: "Chair", price: 40 }, { id: "e", name: "Bed", price: 50 },
];
const ids = items => items.map(row => row.id);

async function mount() {
  let result, props = { rows, filter: undefined };
  function Demo({ rows, filter }) {
    result = list.useLocalList(rows, { initialSize: 2, filter, sortBy: { name: r => r.name, price: r => r.price } });
    return null;
  }
  const root = createRoot(document.createElement("div"));
  const render = next => act(() => root.render(createElement(Demo, (props = { ...props, ...next }))));
  await render({});
  return {
    get: () => result, render,
    select: (...keys) => act(() => result.table.onSelectedRowKeysChange(new Set(keys))),
    run: fn => act(() => fn(result)),
    unmount: () => act(() => root.unmount()),
  };
}

test("same-name rows are selected by ID", async () => {
  const t = await mount();
  try {
    await t.select("c");
    await t.run(r => r.table.onSort("name"));
    assert.deepEqual(ids(t.get().selectedItems), ["c"]);
    await t.select("a", "c");
    assert.deepEqual(ids(t.get().selectedItems), ["a", "c"]);
  } finally { await t.unmount(); }
});

test("selection survives paging, page size and sorting, in filtered order", async () => {
  const t = await mount();
  try {
    await t.select("b");
    await t.run(r => r.table.onPageChange(3));
    assert.deepEqual(ids(t.get().table.rows), ["e"]);
    await t.select(...t.get().table.selectedRowKeys, "e");
    await t.run(r => r.table.onSort("price"));
    assert.deepEqual(ids(t.get().selectedItems), ["b", "e"]);
    await t.run(r => r.setSize(5));
    await t.run(r => r.table.onSort("price"));
    assert.deepEqual(ids(t.get().selectedItems), ["e", "b"]);
    assert.deepEqual(t.get().table.selectedRowKeys, new Set(["b", "e"]));
    assert.equal(t.get().filtered.length, 5);
  } finally { await t.unmount(); }
});

test("clearing never falls back to every row", async () => {
  const t = await mount();
  try {
    assert.deepEqual(t.get().selectedItems, []);
    await t.select("a", "d");
    await t.run(r => r.clearSelection());
    assert.deepEqual(t.get().selectedItems, []);
    await t.select("a");
    await t.run(r => r.table.onPageChange(2));
    await t.run(r => r.resetFilters());
    assert.deepEqual(t.get().selectedItems, []);
    assert.equal(t.get().table.selectedRowKeys.size, 0);
    assert.equal(t.get().table.currentPage, 1);
    assert.equal(t.get().filtered.length, 5);
  } finally { await t.unmount(); }
});

test("deleted rows leave the selection and the table keys", async () => {
  const t = await mount();
  try {
    await t.select("a", "d");
    await t.render({ rows: rows.filter(row => row.id !== "d") });
    assert.deepEqual(ids(t.get().selectedItems), ["a"]);
    assert.deepEqual(t.get().table.selectedRowKeys, new Set(["a"]));
    await t.run(r => r.table.onPageChange(2));
    assert.deepEqual(ids(t.get().selectedItems), ["a"]);
  } finally { await t.unmount(); }
});

test("only rows that pass the filter are selected or exposed to the table", async () => {
  const t = await mount();
  try {
    await t.select("a", "b", "c");
    await t.render({ filter: row => row.price >= 20 });
    assert.deepEqual(ids(t.get().filtered), ["a", "c", "d", "e"]);
    assert.deepEqual(ids(t.get().selectedItems), ["a", "c"]);
    assert.deepEqual(t.get().table.selectedRowKeys, new Set(["a", "c"]));
    // The table only reports keys it was given, so unchecking a row drops hidden IDs as well.
    await t.select(...[...t.get().table.selectedRowKeys].filter(key => key !== "c"));
    await t.render({ filter: undefined });
    assert.deepEqual(ids(t.get().selectedItems), ["a"]);
  } finally { await t.unmount(); }
});

test("page does not resurface after data shrinks, empties and grows", async () => {
  const t = await mount();
  try {
    await t.run(r => r.table.onPageChange(3));
    await t.render({ rows: rows.slice(0, 3) });
    assert.equal(t.get().table.currentPage, 2);
    await t.render({ rows });
    assert.equal(t.get().table.currentPage, 2);
    await t.render({ rows: [] });
    assert.equal(t.get().table.currentPage, 1);
    assert.equal(t.get().table.totalPages, 1);
    assert.equal(t.get().table.paginationLabel, "Showing 0-0 from 0");
    await t.render({ rows });
    assert.equal(t.get().table.currentPage, 1);
  } finally { await t.unmount(); }
});

test("changing page size resets to the first page", async () => {
  const t = await mount();
  try {
    await t.run(r => r.table.onPageChange(3));
    await t.run(r => r.setSize(5));
    assert.equal(t.get().table.currentPage, 1);
    await t.run(r => r.setSize(2));
    assert.equal(t.get().table.currentPage, 1);
  } finally { await t.unmount(); }
});

test("a removed row's ID re-added later is not checked again", async () => {
  const t = await mount();
  try {
    await t.select("a", "d");
    await t.render({ rows: rows.filter(row => row.id !== "d") });
    await t.render({ rows });
    assert.deepEqual(ids(t.get().selectedItems), ["a"]);
    assert.deepEqual(t.get().table.selectedRowKeys, new Set(["a"]));
  } finally { await t.unmount(); }
});

test("PagedDataTable defaults to English and keeps locale override", async () => {
  const seen = [];
  const { PagedDataTable } = loadTemplate("_shared/paged-data-table.tsx", {
    "./use-local-list": list,
    "@aideui/core": { DataTable: props => { seen.push(props.locale); return null; } },
  });
  const root = createRoot(document.createElement("div"));
  try {
    await act(() => root.render(createElement(PagedDataTable, { rows, columns: [] })));
    await act(() => root.render(createElement(PagedDataTable, { rows, columns: [], locale: "zh" })));
    assert.deepEqual(seen.slice(0, 1).concat(seen.at(-1)), ["en", "zh"]);
  } finally { await act(() => root.unmount()); }
});

test("useShopList passes selectedItems through", async () => {
  const controls = Object.fromEntries(["Toolbar", "ButtonGroup", "ToolbarSelectDropdown", "ToolbarFilterButton", "ToolbarShowSelect"].map(name => [name, name]));
  const shop = loadTemplate("(dashboard)/ecommerce/_shop-list.tsx", { "@aideui/core": controls, "../../_shared/use-local-list": list });
  const items = rows.map(row => ({ ...row, status: "open", day: "2023-01-01" }));
  let result;
  function Demo() {
    result = shop.useShopList(items, [{ label: "All", value: "" }], { amount: r => r.price, day: r => r.day, sort: {} });
    return null;
  }
  const root = createRoot(document.createElement("div"));
  try {
    await act(() => root.render(createElement(Demo)));
    await act(() => result.table.onSelectedRowKeysChange(new Set(["e", "b"])));
    assert.deepEqual(ids(result.selectedItems), ["b", "e"]);
  } finally { await act(() => root.unmount()); }
});

test("responsive list keeps paging, sorted selection and CSV export across view and width changes", async t => {
  let table, resize;
  const previousObserver = globalThis.ResizeObserver;
  const host = document.createElement("div");
  const root = createRoot(host);
  t.after(async () => {
    globalThis.ResizeObserver = previousObserver;
    await act(() => root.unmount());
  });
  globalThis.ResizeObserver = class {
    constructor(callback) { resize = width => act(() => callback([{ contentRect: { width } }])); }
    observe() {}
    disconnect() {}
  };

  // Capture the real CSV Blob before the anchor click returns and its URL is revoked.
  const downloads = [];
  t.mock.method(HTMLAnchorElement.prototype, "click", function () {
    downloads.push({ name: this.download, blob: resolveObjectURL(this.href) });
  });
  const { ResponsiveTable } = loadTemplate("_shared/responsive-table.tsx", {
    "./use-template-mobile": { useTemplateMobile: () => false },
    "./download-csv": loadTemplate("_shared/download-csv.ts"),
    "next/link": { default: "a" },
    "@aideui/core/icons": {},
    "@aideui/core": {
      cn: () => "",
      DataTable(props) { table = props; return null; },
      Button: ({ children, onClick, disabled }) => createElement("button", { onClick, disabled }, children),
      ButtonGroup: ({ items, onChange }) => items.map(({ label }, i) =>
        createElement("button", { key: label, onClick: () => onChange(i) }, label)),
      DropdownMenu: ({ items }) => items.map(({ key, label, onSelect }) =>
        createElement("button", { key, onClick: onSelect }, label)),
      // Expose actions even when the toolbar is hidden so an enabled export can't slip through.
      Toolbar: ({ selection }) => createElement("div", null, selection.actions,
        createElement("button", { onClick: selection.onClear }, selection.clearLabel)),
    },
  });
  const columns = [{ key: "price", header: "Price", sortable: true, render: row => row.price }];
  function Demo() {
    const { table, selectedItems } = list.useLocalList(rows, { initialSize: 2, sortBy: { price: row => row.price } });
    return createElement(ResponsiveTable, {
      ...table, columns, selectedItems, label: "Products", exportName: "products",
      summary: row => ({ title: row.name, subtitle: row.id, href: "/" + row.id, ariaLabel: row.name, actions: [] }),
    });
  }
  const button = label => [...host.querySelectorAll("button:enabled")].find(el => el.textContent === label);
  const click = label => act(() => button(label).click());
  function checkPageAndSelection() {
    assert.equal(table.currentPage, 2);
    assert.deepEqual(ids(table.rows), ["a", "d"]);
    assert.deepEqual(table.selectedRowKeys, new Set(["c", "a"]));
  }

  await act(() => root.render(createElement(Demo)));
  await resize(360);
  assert.equal(table.columns[0].key, "summary");
  assert.equal(button("Export selected"), undefined);
  await click("Price");
  assert.equal(table.sortColumnKey, "price");
  assert.deepEqual(ids(table.rows), ["b", "c"]);
  await act(() => table.onSelectedRowKeysChange(new Set(["c"])));
  await act(() => table.onPageChange(2));
  await act(() => table.onSelectedRowKeysChange(new Set([...table.selectedRowKeys, "a"])));
  await click("Table");
  assert.deepEqual(table.columns, columns);
  checkPageAndSelection();
  await resize(1024);
  assert.equal(button("List"), undefined);
  assert.deepEqual(table.columns, columns);
  checkPageAndSelection();
  await resize(360);
  checkPageAndSelection();
  await click("List");
  assert.equal(table.columns[0].key, "summary");
  checkPageAndSelection();
  await click("Export selected");
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].name, "products-selected.csv");
  assert.equal(await downloads[0].blob.text(), "id,name,price\nc,Lamp,20\na,Lamp,30");
  await click("Clear");
  assert.equal(table.selectedRowKeys.size, 0);
  assert.equal(button("Export selected"), undefined);
});

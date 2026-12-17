import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = path.resolve(".");
const shop = path.resolve("src/app/templates/(dashboard)/ecommerce");
const NOT_FOUND = "NEXT_NOT_FOUND";

await import("../core/test/setup/dom-globals.cjs");
window.matchMedia ??= query => ({
  matches: false, media: query, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
});
globalThis.matchMedia ??= window.matchMedia;
globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
window.HTMLElement.prototype.scrollIntoView ??= function () {};
const React = require("react");
const { act, createElement } = React;
const { createRoot } = require("react-dom/client");

// Boundary mocks: AideUI renders children plus primitive props, so record fields passed as titles/labels stay visible.
function uiComponent(name) {
  if (/^[a-z]/.test(name)) return (...classes) => classes.filter(Boolean).join(" ");
  return function UiMock(props) {
    const text = Object.entries(props ?? {})
      .filter(([key, value]) => key !== "children" && key !== "className" && (typeof value === "string" || typeof value === "number"))
      .map(([, value]) => String(value));
    const nodes = Object.entries(props ?? {}).filter(([key, value]) => key !== "children" && React.isValidElement(value)).map(([, node]) => node);
    return createElement("div", null, text.join(" "), ...nodes, props?.children);
  };
}
const uiModule = new Proxy({}, { get: (_, name) => typeof name === "string" ? uiComponent(name) : undefined });

// The real @aideui/core source, bundled once with React left external so pages and core share one React.
const realCore = await (async () => {
  const esbuild = require(path.join(root, "core/node_modules/esbuild"));
  const result = await esbuild.build({
    stdin: { contents: 'export { tableRows, controlOf } from "./agent/src/operator/page.ts"; export * as core from "./core/src/index.ts"; export * as icons from "./core/src/icons.tsx";', loader: "ts", resolveDir: root },
    absWorkingDir: root, bundle: true, write: false, format: "cjs", platform: "node", target: "es2022",
    jsx: "automatic", tsconfig: path.join(root, "core/tsconfig.json"), logLevel: "silent",
    define: { "process.env.NODE_ENV": '"test"' },
    external: ["react", "react/*", "react-dom", "react-dom/*"],
    loader: Object.fromEntries([".css", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".woff", ".woff2"].map(ext => [ext, "empty"])),
  });
  const bundle = { exports: {} };
  new Function("module", "exports", "require", result.outputFiles[0].text)(bundle, bundle.exports, require);
  return bundle.exports;
})();

const navigation = { params: {}, pushed: [] };
const nextNavigation = {
  useParams: () => navigation.params,
  useRouter: () => ({ push: href => navigation.pushed.push(href), replace: href => navigation.pushed.push(href), back() {}, refresh() {} }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/templates/ecommerce",
  notFound() { throw Object.assign(new Error(NOT_FOUND), { digest: NOT_FOUND }); },
  redirect(href) { navigation.pushed.push(href); throw new Error(NOT_FOUND); },
};

function resolveFile(base) {
  for (const candidate of [base, `${base}.tsx`, `${base}.ts`, path.join(base, "index.tsx"), path.join(base, "index.ts")]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  throw new Error(`Cannot resolve ${base}`);
}

function createLoader({ core } = {}) {
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const loaded = { exports: {} };
    cache.set(file, loaded);
    const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: {
      module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
    } }).outputText;
    new Function("exports", "require", "module", compiled)(loaded.exports, name => {
      if (name === "next/navigation") return nextNavigation;
      if (name === "next/link") return { __esModule: true, default: ({ href, children }) => createElement("a", { href: String(href) }, children) };
      if (name === "next/image") return { __esModule: true, default: () => null };
      if (name === "@aideui/core/icons" && core) return core.icons;
      if (name.startsWith("@aideui/core")) return core ? core.core : uiModule;
      if (name.startsWith("@/")) return load(resolveFile(path.resolve("src", name.slice(2))));
      if (name.startsWith(".")) return load(resolveFile(path.resolve(path.dirname(file), name)));
      return require(name);
    }, loaded);
    return loaded.exports;
  }
  return relative => load(resolveFile(path.join(shop, relative)));
}

const routes = {
  product: { list: "productList", setter: "setProductList", pages: ["products/[id]/page.tsx", "products/[id]/edit/page.tsx"] },
  order: { list: "orderList", setter: "setOrderList", pages: ["orders/[id]/page.tsx", "orders/[id]/invoice/page.tsx"] },
  customer: { list: "customerList", setter: "setCustomerList", pages: ["customers/[id]/page.tsx"] },
  seller: { list: "sellerList", setter: "setSellerList", pages: ["sellers/[id]/page.tsx"] },
  category: { list: "categoryList", setter: "setCategoryList", pages: ["categories/[id]/page.tsx", "categories/[id]/edit/page.tsx"] },
};

class Boundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    if (this.state.error.message !== NOT_FOUND) throw this.state.error;
    return createElement("p", null, NOT_FOUND);
  }
}

// One ShopRecordsProvider outlives route changes, as the ecommerce layout's provider does.
async function mount(load, page) {
  const { ShopRecordsProvider, useShopRecords } = load("_shop-records.tsx");
  const container = document.createElement("div");
  document.body.append(container);
  const reactRoot = createRoot(container, {
    onCaughtError(error) {
      if (error.message !== NOT_FOUND) throw error;
    },
  });
  const view = { records: null, container, page };
  function Probe() { view.records = useShopRecords(); return null; }
  view.show = id => {
    const Page = load(view.page).default;
    navigation.params = id === undefined ? {} : { id };
    return act(() => reactRoot.render(createElement(ShopRecordsProvider, null,
      createElement(Probe),
      createElement(Boundary, { key: `${view.page}:${id}` }, createElement(Page, { params: Promise.resolve({ id }) })))));
  };
  view.goto = (next, id) => {
    view.page = next;
    return view.show(id);
  };
  view.text = () => container.textContent;
  view.unmount = async () => {
    await act(() => reactRoot.unmount());
    container.remove();
    document.body.replaceChildren();
  };
  return view;
}

const label = record => String(record.name ?? record.storeName ?? record.title ?? record.id);
function routeIdFor(load, kind, record) {
  if (kind === "order") return load("orders/_orders.ts").orderSlug?.(record) ?? encodeURIComponent(record.id);
  return encodeURIComponent(String(record.id));
}
function assertShowsOnly(view, records, target) {
  const text = view.text();
  if (target) assert.ok(text.includes(label(target)), `expected ${label(target)}`);
  else assert.match(text, /NEXT_NOT_FOUND|does not exist|not found|could not be found/i);
  for (const other of records) {
    if (other === target || (target && label(target).includes(label(other)))) continue;
    assert.ok(!text.includes(label(other)) || label(other).length < 3, `unrelated record ${label(other)} rendered`);
  }
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

for (const [kind, route] of Object.entries(routes)) {
  for (const page of route.pages) {
    test(`${page} resolves records by ID and follows live deletion`, async () => {
      const load = createLoader();
      const view = await mount(load, page);
      try {
        await view.show("__missing__");
        const records = view.records[route.list];
        assert.ok(Array.isArray(records) && records.length > 1, `${route.list} needs at least two records`);
        assertShowsOnly(view, records, undefined);

        const target = records[1];
        await view.show(routeIdFor(load, kind, target));
        assertShowsOnly(view, records, target);

        if (!page.includes("/edit/") && ("name" in target || "storeName" in target)) {
          const field = "storeName" in target ? "storeName" : "name";
          await act(() => view.records[route.setter](list => list.map(row => row.id === target.id ? { ...row, [field]: "Renamed record" } : row)));
          assert.ok(view.text().includes("Renamed record"), "detail follows provider edits");
        }

        await act(() => view.records[route.setter](list => list.filter(row => row.id !== target.id)));
        assertShowsOnly(view, records, undefined);
        await view.show(routeIdFor(load, kind, records[0]));
        await view.show(routeIdFor(load, kind, target));
        assertShowsOnly(view, records, undefined);
      } finally {
        await view.unmount();
      }
    });
  }
}

for (const page of routes.order.pages) {
  test(`${page} never maps legacy "1" to another order after deletion`, async () => {
    const load = createLoader();
    const view = await mount(load, page);
    try {
      await view.show("1");
      const orders = view.records.orderList;
      assertShowsOnly(view, orders, orders[0]);
      await act(() => view.records.setOrderList(list => list.filter(order => order.id !== orders[0].id)));
      assertShowsOnly(view, orders, undefined);
    } finally {
      await view.unmount();
    }
  });
}

// ── Main list pages against the real ShopRecordsProvider and real @aideui/core ──

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));
async function click(element, context = "element") {
  assert.ok(element, `${context} exists`);
  await act(async () => {
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) {
      element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
    }
    element.click();
  });
  await flush();
}
async function typeInto(input, value) {
  assert.ok(input, "input exists");
  const prototype = input instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
  await act(async () => {
    Object.getOwnPropertyDescriptor(prototype, "value").set.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await flush();
}

const escapeRegExp = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rowKeys = scope => [...scope.querySelectorAll("tbody tr[data-row-key]")].map(row => row.dataset.rowKey);
const rowOf = (scope, key) => [...scope.querySelectorAll("tbody tr[data-row-key]")].find(row => row.dataset.rowKey === key) ?? null;
const rowCheckbox = (scope, key) => rowOf(scope, key)?.querySelector('[role="checkbox"]');
const checkedKeys = scope => rowKeys(scope).filter(key => rowCheckbox(scope, key)?.getAttribute("aria-checked") === "true");
const buttonNamed = (scope, pattern) => [...(scope?.querySelectorAll("button") ?? [])]
  .find(button => pattern.test((button.getAttribute("aria-label") ?? button.textContent).trim()));
const pager = scope => scope.querySelector('[role="navigation"][aria-label="Pagination"]');
const pageNumbers = scope => [...(pager(scope)?.querySelectorAll("button") ?? [])]
  .map(button => button.getAttribute("aria-label")?.match(/^Page (\d+)$/)?.[1]).filter(Boolean).map(Number);
const currentPage = scope => Number(pager(scope)?.querySelector('[aria-current="page"]')?.textContent.trim());

async function goToPage(scope, page) {
  await click(buttonNamed(pager(scope), new RegExp(`^Page ${page}$`)), `Page ${page} button`);
  assert.equal(currentPage(scope), page);
}
async function toggleRow(scope, key) {
  await click(rowCheckbox(scope, key), `checkbox for row ${key}`);
}
async function deleteRow(scope, key, title) {
  await click(buttonNamed(rowOf(scope, key), new RegExp(`^Delete ${escapeRegExp(title)}$`)), `delete button for ${title}`);
  await click(buttonNamed(document.body, /^Delete$/), "confirm delete");
}
async function choosePageSize(scope, size) {
  await click(buttonNamed(scope, /^Rows per page: \d+$/), "Rows per page control");
  const option = [...document.querySelectorAll('[role="menuitemradio"], [role="option"], [role="menuitem"]')]
    .find(item => item.textContent.trim() === String(size));
  await click(option, `page size option ${size}`);
}
// Visits every page and returns its rows and checked rows in display order.
async function walkPages(scope) {
  const rows = [], checked = [];
  for (const page of pageNumbers(scope)) {
    await goToPage(scope, page);
    rows.push(...rowKeys(scope));
    checked.push(...checkedKeys(scope));
  }
  return { rows, checked };
}

function parseCsv(text) {
  const records = [[]];
  let field = "", quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index];
    if (quoted) {
      if (char === '"' && text[index + 1] === '"') { field += '"'; index++; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ",") { records.at(-1).push(field); field = ""; }
    else if (char === "\n") { records.at(-1).push(field); field = ""; records.push([]); }
    else field += char;
  }
  records.at(-1).push(field);
  const [header, ...body] = records;
  return body.map(values => Object.fromEntries(header.map((key, column) => [key, values[column]])));
}
// Runs an action and returns the CSV files it hands to the browser.
async function captureDownloads(action) {
  const original = { create: URL.createObjectURL, revoke: URL.revokeObjectURL, click: window.HTMLAnchorElement.prototype.click };
  const blobs = new Map(), files = [];
  URL.createObjectURL = blob => { const url = `blob:test/${blobs.size}`; blobs.set(url, blob); return url; };
  URL.revokeObjectURL = () => {};
  window.HTMLAnchorElement.prototype.click = function () { files.push({ name: this.download, blob: blobs.get(this.getAttribute("href")) }); };
  try {
    await action();
  } finally {
    URL.createObjectURL = original.create;
    URL.revokeObjectURL = original.revoke;
    window.HTMLAnchorElement.prototype.click = original.click;
  }
  return Promise.all(files.map(async ({ name, blob }) => ({ name, rows: parseCsv((await blob.text()).replace(/^﻿/, "")) })));
}
async function exportIds(button, filename) {
  const files = await captureDownloads(() => click(button, `${filename} export button`));
  assert.deepEqual(files.map(file => file.name), [filename]);
  return files[0].rows.map(row => row.id);
}
const exportSelectedButton = scope => buttonNamed(scope, /^Export selected$/);
const exportAllButton = scope => buttonNamed(scope, /^Export all$/);

function fieldNamed(label) {
  const labelElement = [...document.querySelectorAll("label")].find(node => node.textContent.trim().replace(/\s*\*$/, "") === label);
  assert.ok(labelElement, `${label} field renders`);
  const linked = labelElement.htmlFor && document.getElementById(labelElement.htmlFor);
  if (linked) return linked;
  for (let node = labelElement; node; node = node.parentElement) {
    const input = node.querySelector("input:not([type=file]), textarea");
    if (input) return input;
  }
  assert.fail(`${label} field has an input`);
}

const listPages = [
  {
    name: "sellers", page: "sellers/page.tsx", detail: "sellers/[id]/page.tsx",
    list: "sellerList", setter: "setSellerList", title: row => row.storeName, sortColumn: "storeName",
    async create(view, title) {
      await click(buttonNamed(view.container, /^Add New$/), "Add New");
      await typeInto(fieldNamed("Store Name"), title);
      await typeInto(fieldNamed("Owner Name"), "Avery Quinn");
      await click(buttonNamed(document.body, /^Submit$/), "Submit");
    },
  },
  {
    name: "customers", page: "customers/page.tsx", detail: "customers/[id]/page.tsx",
    list: "customerList", setter: "setCustomerList", title: row => row.name, sortColumn: "name",
    async create(view, title) {
      await click(buttonNamed(view.container, /^Add New$/), "Add New");
      await typeInto(fieldNamed("Name"), title);
      await typeInto(fieldNamed("Email"), "zephyr@mail.com");
      await click(buttonNamed(document.body, /^Submit$/), "Submit");
    },
  },
  {
    name: "categories", page: "categories/page.tsx", detail: "categories/[id]/page.tsx",
    list: "categoryList", setter: "setCategoryList", title: row => row.name, sortColumn: "category",
    async create(view, title) {
      await click(buttonNamed(view.container, /^Add New$/), "Add New");
      assert.equal(navigation.pushed.at(-1), "/templates/ecommerce/categories/new");
      await view.goto("categories/new/page.tsx");
      await typeInto(fieldNamed("Category Name"), title);
      await click(buttonNamed(view.container, /^Save$/), "Save");
      await click(buttonNamed(document.body, /^Yes, Save$/), "Yes, Save");
      assert.equal(navigation.pushed.at(-1), "/templates/ecommerce/categories");
      await view.goto("categories/page.tsx");
    },
  },
];

async function mountList(spec) {
  navigation.pushed = [];
  const view = await mount(createLoader({ core: realCore }), spec.page);
  await view.show(undefined);
  return view;
}
const ids = records => records.map(record => record.id);
function assertSummary(view, from, to, total) {
  assert.ok(view.text().includes(`Showing ${from}-${to} from ${total}`), `summary reads Showing ${from}-${to} from ${total}`);
}

for (const spec of listPages) {
  test(`${spec.name} list pages the real ${spec.list} five rows at a time`, async () => {
    const view = await mountList(spec);
    try {
      const scope = view.container;
      const all = ids(view.records[spec.list]);
      assert.equal(all.length, 10, `${spec.list} seeds ten records`);
      assert.equal(scope.querySelector('thead [role="checkbox"]')?.getAttribute("aria-label"), "Select all rows", "English table locale");

      assert.deepEqual(rowKeys(scope), all.slice(0, 5));
      assert.deepEqual(pageNumbers(scope), [1, 2], "two pages for ten records");
      assert.equal(currentPage(scope), 1);
      assert.ok(buttonNamed(scope, /^Previous page$/).disabled);
      assertSummary(view, 1, 5, 10);

      await click(buttonNamed(scope, /^Next page$/), "Next page");
      assert.equal(currentPage(scope), 2);
      assert.deepEqual(rowKeys(scope), all.slice(5, 10));
      assert.ok(buttonNamed(scope, /^Next page$/).disabled, "the last page cannot advance");
      assertSummary(view, 6, 10, 10);

      await choosePageSize(scope, 10);
      assert.deepEqual(rowKeys(scope), all, "ten per page shows every record");
      assert.deepEqual(pageNumbers(scope), [1], "one page when the size covers the data");
      assert.equal(currentPage(scope), 1, "a size change returns to the first page");
      assertSummary(view, 1, 10, 10);

      await choosePageSize(scope, 5);
      await goToPage(scope, 2);
      await act(() => view.records[spec.setter](list => list.slice(0, 5)));
      assert.deepEqual(pageNumbers(scope), [1], "the page count shrinks with the data");
      assert.equal(currentPage(scope), 1, "a page that no longer exists clamps to the last one");
      assert.deepEqual(rowKeys(scope), all.slice(0, 5));
      assertSummary(view, 1, 5, 5);

      await act(() => view.records[spec.setter](() => []));
      assert.deepEqual(rowKeys(scope), []);
      assert.ok(exportAllButton(scope)?.disabled, "Export all is disabled for an empty list");
      assertSummary(view, 0, 0, 0);
    } finally {
      await view.unmount();
    }
  });

  test(`${spec.name} selection follows record IDs across pages and sorting`, async () => {
    const view = await mountList(spec);
    try {
      const scope = view.container;
      const all = ids(view.records[spec.list]);
      const [onFirst, onSecond] = [all[1], all[6]];
      assert.ok(!exportSelectedButton(scope) || exportSelectedButton(scope).disabled, "Export selected waits for a selection");

      await toggleRow(scope, onFirst);
      await goToPage(scope, 2);
      assert.deepEqual(checkedKeys(scope), [], "the check does not leak onto page 2 by index");
      await toggleRow(scope, onSecond);
      await goToPage(scope, 1);
      assert.deepEqual(checkedKeys(scope), [onFirst], "page 1 selection survives a page change");

      await goToPage(scope, 2);
      await click(scope.querySelector(`thead th[data-col-key="${spec.sortColumn}"] button`), `sort button for ${spec.sortColumn}`);
      assert.equal(currentPage(scope), 1, "sorting returns to the first page");
      assert.equal(scope.querySelector(`thead th[data-col-key="${spec.sortColumn}"]`).getAttribute("aria-sort"), "ascending");
      const sorted = await walkPages(scope);
      assert.deepEqual([...sorted.rows].sort(), [...all].sort(), "sorting reorders the same records");
      assert.notDeepEqual(sorted.rows, all, "sorting changes the order");
      assert.deepEqual([...sorted.checked].sort(), [onFirst, onSecond].sort(), "checks stay on the same records after sorting");

      assert.deepEqual(await exportIds(exportSelectedButton(scope), `${spec.name}-selected.csv`), sorted.checked,
        "Export selected writes exactly the selected records in display order");
      assert.deepEqual(await exportIds(exportAllButton(scope), `${spec.name}.csv`), sorted.rows,
        "Export all writes every record of the query, not only the visible page");

      await click(scope.querySelector('thead [role="checkbox"]'), "select all");
      const visible = rowKeys(scope);
      assert.deepEqual(checkedKeys(scope), visible, "the header checkbox checks the visible page");
      assert.deepEqual(await exportIds(exportSelectedButton(scope), `${spec.name}-selected.csv`),
        sorted.rows.filter(id => visible.includes(id) || id === onFirst || id === onSecond),
        "the header checkbox adds the visible page to the existing selection");

      await click(buttonNamed(scope, /^Clear$/), "Clear selection");
      assert.ok(!exportSelectedButton(scope) || exportSelectedButton(scope).disabled, "clearing removes the selection action");
      assert.deepEqual((await walkPages(scope)).checked, []);
    } finally {
      await view.unmount();
    }
  });

  test(`${spec.name} deletion never leaves a stale or shifted selection`, async () => {
    const view = await mountList(spec);
    try {
      const scope = view.container;
      const records = view.records[spec.list];
      const all = ids(records);
      const [first, kept, removed] = [records[0], all[2], records[4]];

      await toggleRow(scope, kept);
      await toggleRow(scope, removed.id);
      await deleteRow(scope, first.id, spec.title(first));
      assert.ok(!rowOf(scope, first.id), "the earlier record is deleted");
      assert.deepEqual(rowKeys(scope), all.slice(1, 6), "the next record moves up from page 2");
      assert.deepEqual(checkedKeys(scope), [kept, removed.id], "checks did not shift to the rows that took their index");
      assertSummary(view, 1, 5, 9);

      await deleteRow(scope, removed.id, spec.title(removed));
      assert.deepEqual(checkedKeys(scope), [kept]);
      assert.deepEqual(await exportIds(exportSelectedButton(scope), `${spec.name}-selected.csv`), [kept],
        "a deleted record is not exported as selected");

      await act(() => view.records[spec.setter](list => [removed, ...list]));
      assert.deepEqual(checkedKeys(scope), [kept], "re-adding a deleted ID does not restore its old check");

      await goToPage(scope, 2);
      await act(() => view.records[spec.setter](list => list.filter(row => row.id !== kept)));
      assert.ok(!exportSelectedButton(scope) || exportSelectedButton(scope).disabled, "deleting the last selected record off-page clears the action");
      assert.deepEqual((await walkPages(scope)).checked, []);
    } finally {
      await view.unmount();
    }
  });

  test(`${spec.name} keeps a created record after navigating away and back`, async () => {
    const view = await mountList(spec);
    try {
      const scope = view.container;
      let title = `Zephyr ${spec.name} record`;
      const before = ids(view.records[spec.list]);
      await spec.create(view, title);

      const created = view.records[spec.list].find(row => spec.title(row) === title);
      assert.ok(created, "the record is stored in ShopRecordsProvider");
      assert.ok(!before.includes(created.id), "the record gets a new ID");
      assert.deepEqual(rowKeys(scope), [created.id, ...before.slice(0, 4)], "the new record leads the first page");
      assert.deepEqual(pageNumbers(scope), [1, 2, 3], "eleven records need three pages");
      assertSummary(view, 1, 5, 11);

      await toggleRow(scope, created.id);
      await goToPage(scope, 3);
      assert.deepEqual(rowKeys(scope), [before[9]]);

      if (spec.name === "categories") {
        const edit = "categories/[id]/edit/page.tsx";
        await view.goto(edit, created.id);
        assert.equal(fieldNamed("Category Name").value, title);
        title = "Revised Zephyr category";
        await typeInto(fieldNamed("Category Name"), title);
        await click(buttonNamed(scope, /^Save$/), "Save");
        await click(buttonNamed(document.body, /^Yes, Save$/), "Yes, Save");
        await view.goto(spec.detail, created.id);
        assert.ok(view.text().includes(title));
        await view.goto(edit, created.id);
        assert.equal(fieldNamed("Category Name").value, title);
      }
      await view.goto(spec.detail, created.id);
      assert.ok(view.text().includes(title), "the detail route resolves the created record");
      await view.goto(spec.page);
      assert.deepEqual(rowKeys(scope), [created.id, ...before.slice(0, 4)], "the list comes back with the created record");
      assert.equal(currentPage(scope), 1);
      assert.deepEqual((await walkPages(scope)).checked, [], "a fresh visit does not restore an old selection");
      const [file] = await captureDownloads(() => click(exportAllButton(scope), "Export all"));
      assert.equal(file.name, `${spec.name}.csv`);
      assert.deepEqual(file.rows.map(row => row.id), [created.id, ...before]);
      assert.equal(spec.title(file.rows[0]), title);
      // walkPages leaves the list on its last page. The Agent reads rendered rows.
      await goToPage(scope, 1);
      const row = rowOf(scope, created.id);
      assert.ok(row);
      let table = row.parentElement;
      while (table && realCore.controlOf(table)?.kind !== "table") table = table.parentElement;
      assert.ok(table, "the list is registered with the Agent");
      const matches = realCore.tableRows(table).filter(item => item.key === created.id);
      assert.equal(matches.length, 1);
      assert.ok(Object.values(matches[0].cells).some(value => value.includes(title)), "Agent sees the created title");
    } finally {
      await view.unmount();
    }
  });
}

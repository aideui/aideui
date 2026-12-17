// Interaction regressions for template list selection and paging.
// The real pages are bundled with esbuild and mounted in jsdom against the real @aideui/core;
// only Next.js navigation and the business site chrome are replaced by test doubles.
import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(root, "package.json"));
const esbuild = require(path.join(root, "core/node_modules/esbuild"));

await import("../core/test/setup/dom-globals.cjs");
window.matchMedia ??= query => ({
  matches: false, media: query, onchange: null,
  addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
});
globalThis.matchMedia ??= window.matchMedia;
globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
window.HTMLElement.prototype.scrollIntoView ??= function () {};
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const React = require("react");
const { act } = React;
const { createRoot } = require("react-dom/client");

const navigation = { pushes: [], search: new URLSearchParams() };
globalThis.__templateSelectionTest = { navigation };

const STUBS = {
  "next/navigation": `
    const state = globalThis.__templateSelectionTest.navigation;
    const router = { push: href => state.pushes.push(href), replace: href => state.pushes.push(href), back() {}, forward() {}, refresh() {}, prefetch() {} };
    export const useRouter = () => router;
    export const useSearchParams = () => state.search;
    export const usePathname = () => "/templates";
    export const useParams = () => ({});
    export const redirect = href => { state.pushes.push(href); };
    export const notFound = () => { throw new Error("notFound"); };`,
  "next/link": `
    import { createElement, forwardRef } from "react";
    const Link = forwardRef(({ href, prefetch, replace, scroll, ...props }, ref) =>
      createElement("a", { ...props, ref, href: typeof href === "string" ? href : href?.pathname ?? "#" }));
    export default Link;`,
  "next/image": `
    import { createElement } from "react";
    export default function Image({ src, alt, fill, priority, quality, placeholder, blurDataURL, loader, unoptimized, ...props }) {
      return createElement("img", { ...props, alt, src: typeof src === "string" ? src : src?.src });
    }`,
  // Site chrome: keeps the title and header actions, drops the app shell.
  "business-chrome": `
    import { createElement as h } from "react";
    export const BASE = "/templates/business";
    export function BusinessShell({ title, primaryAction, secondaryAction, children }) {
      const action = item => item && h("button", { type: "button", onClick: item.onClick }, item.label);
      return h("main", null, h("header", null, h("h1", null, title), action(secondaryAction), action(primaryAction)), children);
    }`,
};

const stubPlugin = {
  name: "test-stubs",
  setup(build) {
    build.onResolve({ filter: /^next\/(navigation|link|image)$/ }, args => ({ path: args.path, namespace: "stub" }));
    build.onResolve({ filter: /\/_chrome$/ }, args =>
      args.importer.includes(`${path.sep}business${path.sep}`) ? { path: "business-chrome", namespace: "stub" } : undefined);
    build.onLoad({ filter: /.*/, namespace: "stub" }, args => ({ contents: STUBS[args.path], loader: "jsx", resolveDir: root }));
  },
};

const moduleCache = new Map();
async function loadModule(relative, source) {
  if (moduleCache.has(relative)) return moduleCache.get(relative);
  const result = await esbuild.build({
    absWorkingDir: root,
    ...(source
      ? { stdin: { contents: source, loader: "tsx", resolveDir: root, sourcefile: relative } }
      : { entryPoints: [path.join(root, "src/app/templates", relative)] }),
    bundle: true, write: false, format: "cjs", platform: "node", target: "es2022",
    jsx: "automatic", tsconfig: path.join(root, "tsconfig.json"), logLevel: "silent",
    define: { "process.env.NODE_ENV": '"test"' },
    // Share one React with the test renderer.
    external: ["react", "react/*", "react-dom", "react-dom/*"],
    loader: Object.fromEntries([".css", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".woff", ".woff2"].map(ext => [ext, "empty"])),
    plugins: [stubPlugin],
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", result.outputFiles[0].text)(mod, mod.exports, require);
  moduleCache.set(relative, mod.exports);
  return mod.exports;
}

async function mount(relative, t, source) {
  const { default: Page } = await loadModule(relative, source);
  const host = document.createElement("div");
  document.body.append(host);
  const reactRoot = createRoot(host);
  await act(() => reactRoot.render(React.createElement(Page)));
  t.after(async () => {
    await act(() => reactRoot.unmount());
    host.remove();
    document.body.replaceChildren();
  });
  return host;
}

// ── DOM helpers ──────────────────────────────────────────────

const flush = () => act(() => new Promise(resolve => setTimeout(resolve, 0)));

async function click(element) {
  assert.ok(element, "element to click exists");
  await act(async () => {
    for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) {
      element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
    }
    element.click();
  });
  await flush();
}

async function type(input, value) {
  assert.ok(input, "input exists");
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  await act(async () => {
    setter.call(input, value);
    input.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await flush();
}

const rowKeys = host => [...host.querySelectorAll("tbody tr[data-row-key]")].map(row => row.dataset.rowKey);
const row = (host, key) => host.querySelector(`tbody tr[data-row-key="${key}"]`);
const rowCheckbox = (host, key) => row(host, key)?.querySelector('[role="checkbox"]');
const isChecked = box => box?.getAttribute("aria-checked") === "true";
const checkedKeys = host => rowKeys(host).filter(key => isChecked(rowCheckbox(host, key)));
const buttonByText = (scope, pattern) =>
  [...scope.querySelectorAll("button")].find(button => pattern.test(button.textContent.trim()) && !button.disabled);

const sizeControl = scope =>
  [...scope.querySelectorAll("button")].find(button => /^Show\s*\d+$/.test(button.getAttribute("aria-label") ?? button.textContent.trim()));
const shownSize = control => Number((control.getAttribute("aria-label") ?? control.textContent).match(/\d+/)[0]);
const pageNumbers = scope =>
  [...scope.querySelectorAll('[role="navigation"] button')].filter(button => /^\d+$/.test(button.textContent.trim()));

async function toggleRow(host, key) {
  const box = rowCheckbox(host, key);
  assert.ok(box, `row ${key} renders a checkbox`);
  await click(box);
}

// Loaded before any test is registered so no test races a pending top-level await.
const { orders } = await loadModule("(dashboards)/dashboards/_shared/mock-data.ts");
const ORDER_COUNT = orders.length;

// ── Harness control ──────────────────────────────────────────
// A correctly wired composition of the same core controls must pass, so page failures point at the pages.

const CONTROL = `
  import { useState } from "react";
  import { DataTable, ToolbarShowSelect } from "@aideui/core";
  const rows = ["a", "b", "c"].map(id => ({ id }));
  export default function Control() {
    const [size, setSize] = useState("3");
    const [selected, setSelected] = useState(new Set());
    return (
      <section>
        <ToolbarShowSelect locale="en" value={size} options={["1", "3"].map(value => ({ label: value, value }))} onChange={setSize} />
        <DataTable locale="en" columns={[{ key: "id", header: "ID", render: row => row.id }]} rows={rows.slice(0, Number(size))}
          getRowKey={row => row.id} showCheckbox selectedRowKeys={selected} onSelectedRowKeysChange={setSelected} />
      </section>
    );
  }`;

test("harness: helpers drive real core checkboxes and the Show menu", async t => {
  const host = await mount("harness-control.tsx", t, CONTROL);
  await toggleRow(host, "b");
  assert.deepEqual(checkedKeys(host), ["b"]);
  await click(host.querySelector('thead [role="checkbox"]'));
  assert.deepEqual(checkedKeys(host), ["a", "b", "c"]);

  const control = sizeControl(host);
  assert.equal(shownSize(control), 3);
  await click(control);
  const option = [...document.querySelectorAll('[role="menuitemradio"]')].find(item => item.textContent === "1");
  assert.ok(option, "menu opens with options");
  await click(option);
  assert.equal(shownSize(sizeControl(host)), 1);
  assert.deepEqual(rowKeys(host), ["a"]);
});

// ── Business contracts ───────────────────────────────────────

const CONTRACTS = "business/contracts/page.tsx";
const announcedCounts = () => [...document.body.textContent.matchAll(/已选(?:择)?\s*(\d+)/g)].map(match => Number(match[1]));
const reminderButton = () => buttonByText(document.body, /回款提醒/);

async function assertActionableMatchesVisible(host, context) {
  const visibleChecked = checkedKeys(host).length;
  for (const count of announcedCounts()) {
    assert.equal(count, visibleChecked, `${context}: announced selection ${count} but ${visibleChecked} visible rows are checked`);
  }
  const send = reminderButton();
  if (visibleChecked === 0) {
    assert.equal(send, undefined, `${context}: reminder action is still offered with no visible selection`);
    return;
  }
  assert.ok(send, `${context}: reminder action is offered for the visible selection`);
}

test("contracts: a search with no matches leaves nothing selected or actionable", async t => {
  const host = await mount(CONTRACTS, t);
  const search = host.querySelector('input[placeholder*="搜索合同"]');
  assert.ok(rowKeys(host).includes("HT-2611-022"));

  await toggleRow(host, "HT-2611-022");
  assert.deepEqual(checkedKeys(host), ["HT-2611-022"], "real row checkbox selects the contract");
  await assertActionableMatchesVisible(host, "after selecting");

  await type(search, "不存在的合同关键词");
  assert.deepEqual(rowKeys(host), [], "query hides every contract");
  await assertActionableMatchesVisible(host, "zero-match search");

  await type(search, "");
  assert.ok(rowKeys(host).includes("HT-2611-022"), "clearing the search shows the contract again");
  assert.deepEqual(checkedKeys(host), [], "clearing the search does not restore a hidden selection");
  assert.deepEqual(announcedCounts(), [], "clearing the search does not restore a stale count");
  assert.equal(reminderButton(), undefined, "clearing the search does not restore the reminder action");
});

test("contracts: bulk reminder only counts selected rows that are still visible", async t => {
  const host = await mount(CONTRACTS, t);
  const search = host.querySelector('input[placeholder*="搜索合同"]');
  await toggleRow(host, "HT-2611-024");
  await toggleRow(host, "HT-2611-022");
  assert.deepEqual(checkedKeys(host).sort(), ["HT-2611-022", "HT-2611-024"]);

  await type(search, "HT-2611-024");
  assert.deepEqual(rowKeys(host), ["HT-2611-024"]);
  await assertActionableMatchesVisible(host, "narrowed search");

  const send = reminderButton();
  if (send) {
    const expected = checkedKeys(host).length;
    await click(send);
    const sent = [...document.body.textContent.matchAll(/已模拟\s*(\d+)\s*份/g)].map(match => Number(match[1]));
    assert.deepEqual(sent, [expected], "the reminder toast reports only the visible selection");
  }
});

// ── Business customers ───────────────────────────────────────

const CUSTOMERS = "business/customers/page.tsx";
const stageTab = (host, label) => buttonByText(host, new RegExp(`^${label}$`));

test("customers: selection follows the customer ID across stage filters", async t => {
  const host = await mount(CUSTOMERS, t);
  assert.equal(rowKeys(host).indexOf("c-1006"), 5);

  await toggleRow(host, "c-1006");
  assert.deepEqual(checkedKeys(host), ["c-1006"], "row checkbox is controlled and selects by ID");

  await toggleRow(host, "c-1003");
  await click(stageTab(host, "签约"));
  assert.deepEqual(rowKeys(host), ["c-1001", "c-1002", "c-1006", "c-1007"]);
  assert.deepEqual(checkedKeys(host), ["c-1006"], "selection stays on the same customer after its index changes");

  await toggleRow(host, "c-1006");
  assert.deepEqual(checkedKeys(host), [], "deselecting inside the filter clears it");

  await click(stageTab(host, "全部"));
  assert.equal(rowKeys(host).length, 8);
  assert.deepEqual(checkedKeys(host), [], "a deselected customer stays deselected after the filter is removed");
});

test("customers: deleting an earlier row keeps the selection on the same ID", async t => {
  const host = await mount(CUSTOMERS, t);
  await toggleRow(host, "c-1003");
  assert.deepEqual(checkedKeys(host), ["c-1003"]);

  const actions = row(host, "c-1001").querySelector('td[data-col-key="actions"]');
  const trash = actions.querySelector('button[aria-label*="删除"], button[aria-label*="elete"]') ?? actions.querySelectorAll("button")[1];
  await click(trash);
  await click(buttonByText(document.body, /^取消$/));
  assert.ok(row(host, "c-1001"));
  await click(trash);
  await click(buttonByText(document.body, /^删除$/));
  assert.equal(row(host, "c-1001"), null, "the earlier customer is deleted");
  assert.deepEqual(checkedKeys(host), ["c-1003"], "selection did not shift to the row that took its index");
});

// ── Ecommerce 2 dashboard ────────────────────────────────────

const DASHBOARD = "(dashboards)/dashboards/ecommerce-2/page.tsx";
const recentOrders = host => {
  const heading = [...host.querySelectorAll("h3")].find(node => node.textContent === "Recent Orders");
  assert.ok(heading, "Recent Orders section renders");
  const section = heading.closest("[data-forge-data-table]") ?? (() => {
    let node = heading.parentElement;
    while (node && !node.querySelector("[data-forge-data-table]")) node = node.parentElement;
    return node;
  })();
  assert.ok(section, "Recent Orders table renders");
  return section;
};

test("ecommerce-2: recent orders use the English table locale", async t => {
  const section = recentOrders(await mount(DASHBOARD, t));
  const selectAll = section.querySelector('thead [role="checkbox"]');
  assert.equal(selectAll?.getAttribute("aria-label"), "Select all rows");
});

test("ecommerce-2: recent orders row checkboxes are real", async t => {
  const section = recentOrders(await mount(DASHBOARD, t));
  const [first, second] = rowKeys(section);
  await toggleRow(section, first);
  assert.deepEqual(checkedKeys(section), [first], "clicking a row checkbox selects that row");
  await toggleRow(section, second);
  await toggleRow(section, first);
  assert.deepEqual(checkedKeys(section), [second], "rows toggle independently");

  await click(section.querySelector('thead [role="checkbox"]'));
  assert.deepEqual(checkedKeys(section), rowKeys(section), "select all checks every row on the page");
});

test("ecommerce-2: the Show selector sets the page size of recent orders", async t => {
  const host = await mount(DASHBOARD, t);
  const section = recentOrders(host);
  const control = sizeControl(section);
  assert.ok(control, "a Show N page size control is rendered");
  const size = shownSize(control);
  assert.equal(rowKeys(section).length, Math.min(size, ORDER_COUNT), `Show ${size} renders ${Math.min(size, ORDER_COUNT)} rows`);

  assert.equal(pageNumbers(section).length, Math.ceil(ORDER_COUNT / size), "page count matches the shown size");

  await click(control);
  const sizeOf = option => Number(option.textContent.match(/\d+/)[0]);
  // Prefer the smallest alternative so paging is exercised whenever the page offers it.
  const options = [...document.querySelectorAll('[role="menuitemradio"], [role="option"], [role="menuitem"]')]
    .filter(option => /\d+/.test(option.textContent) && sizeOf(option) !== size)
    .sort((a, b) => sizeOf(a) - sizeOf(b));
  assert.ok(options.length, "the Show control offers other page sizes");
  const next = sizeOf(options[0]);
  await click(options[0]);

  assert.equal(shownSize(sizeControl(section)), next, "the control reflects the new size");
  assert.equal(rowKeys(section).length, Math.min(next, ORDER_COUNT), `Show ${next} renders ${Math.min(next, ORDER_COUNT)} rows`);
  assert.equal(pageNumbers(section).length, Math.ceil(ORDER_COUNT / next), "page count follows the new size");
});

test("template catalog search dispatches every gallery route from the matching result", async t => {
  await mount("site-search", t, 'export { SiteSearch as default } from "./src/app/_components/site-search";');
  for (const item of require("./src/app/templates/_catalog.json").filter(entry => !entry.external)) {
    await act(async () => window.dispatchEvent(new window.KeyboardEvent("keydown", { ctrlKey: true, key: "k" })));
    const input = document.querySelector('[role=dialog] [role=combobox]');
    await type(input, item.enTitle);
    const option = [...document.querySelectorAll('[role=option]')].find(node => node.textContent.trim() === item.title);
    assert.ok(option, item.title);
    await click(option);
    assert.equal(navigation.pushes.at(-1), item.href);
    assert.ok(!document.querySelector('[role=dialog]'));
    t.diagnostic(item.href);
  }
});

test("payments: two contracts with the same title keep distinct receipts and deleted customer history", async t => {
  const fixture = "business-payments.tsx";
  const store = await loadModule(fixture, `
    export { default } from "./src/app/templates/business/payments/page";
    export * from "./src/app/templates/business/_records";
  `);
  const customer = { name: "春江设计", contact: "陈经理", phone: "13800000000" };
  const original = store.createCustomer(customer);
  assert.ok(original.ok);
  const title = "春江年度维护合同";
  const ids = ["2380", "4580"].map(amount => {
    const contract = store.createContract({ title, amount, customerId: original.value.id });
    assert.ok(contract.ok);
    return contract.value.id;
  });
  const host = await mount(fixture, t);
  const search = host.querySelector('input[placeholder="搜索客户或合同"]');
  const keys = ids.map(id => id + "-0");
  assert.ok(host.textContent.includes("¥659,000"));
  assert.equal(store.confirmMilestone("HT-2611-016", 0), false);
  await type(search, title);
  assert.deepEqual(rowKeys(host).sort(), [...keys].sort());
  await act(() => { assert.ok(store.confirmMilestone(ids[1], 0)); });
  assert.equal(store.confirmMilestone(ids[1], 0), false);
  assert.ok(host.textContent.includes("¥663,580"));
  assert.match(row(host, keys[0]).textContent, /待回款/);
  assert.match(row(host, keys[1]).textContent, /已到账/);
  await click(buttonByText(host, /^已到账$/));
  assert.deepEqual(rowKeys(host), [keys[1]]);
  await act(() => {
    assert.ok(store.deleteCustomer(original.value.id));
    const replacement = store.createCustomer(customer);
    assert.ok(replacement.ok);
    assert.notEqual(replacement.value.id, original.value.id);
  });
  assert.match(row(host, keys[1]).textContent, /已删除客户/);
  await type(search, customer.name + "不存在");
  assert.deepEqual(rowKeys(host), []);
  assert.equal(buttonByText(host, /导出筛选结果/), undefined);
  await type(search, title);
  await click(buttonByText(host, /^全部$/));
  assert.deepEqual(rowKeys(host).sort(), [...keys].sort());
  assert.ok(buttonByText(host, /导出筛选结果/));
});

test("business overview includes approvals, filters metrics and opens the correct contract", async t => {
  const fixture = "business-overview.tsx";
  const store = await loadModule(fixture, `
    export { default } from "./src/app/templates/business/page";
    export * from "./src/app/templates/business/_records";
  `);
  const host = await mount(fixture, t);
  assert.match(host.textContent, /审批中\s*1/);
  let created;
  await act(() => { created = store.createContract({ customerId: "c-1001", amount: "500", title: "新建服务合同" }); });
  assert.ok(created.ok);
  assert.match(host.textContent, /审批中\s*2/);
  assert.equal(host.querySelector('a[href*="/contracts/"]').getAttribute("href"), "/templates/business/contracts/" + created.value.id);
  await click(buttonByText(host, /^毛利$/));
  assert.ok(!host.textContent.includes("¥883 万"));
  await click(buttonByText(host, /^全部$/));
  assert.ok(host.textContent.includes("¥883 万"));
  await click(buttonByText(host, /^新建合同$/));
  assert.equal(navigation.pushes.at(-1), "/templates/business/contracts?new=1");
});

test("business reports: monthly and quarterly data agree, print is explicit and renewals reflect deletions", async t => {
  const fixture = "business-reports.tsx";
  const store = await loadModule(fixture, `
    export { default } from "./src/app/templates/business/reports/page";
    export * from "./src/app/templates/business/_records";
    export { CUSTOMERS } from "./src/app/templates/business/_data";
  `);
  const host = await mount(fixture, t);
  assert.match(host.textContent, /12月/);
  await click(buttonByText(host, /^按季度$/));
  assert.match(host.textContent, /Q4/);
  assert.doesNotMatch(host.textContent, /12月/);
  await click(buttonByText(host, /^按月$/));
  assert.match(host.textContent, /12月/);
  const print = t.mock.method(window, "print", () => {});
  await click(buttonByText(host, /打印或另存为 PDF/));
  assert.equal(print.mock.callCount(), 1);
  const first = [...store.CUSTOMERS].sort((a, b) => a.renewalDate.localeCompare(b.renewalDate))[0];
  assert.ok(host.textContent.includes(first.name));
  await act(() => { store.deleteCustomer(first.id); });
  assert.ok(!host.textContent.includes(first.name));
  await act(() => { for (const row of store.CUSTOMERS) store.deleteCustomer(row.id); });
  assert.match(host.textContent, /暂无续约计划/);
});

test("business tickets: zero results, cancelled drag, reply and close, invalid creation and cancel", async t => {
  const host = await mount("business/tickets/page.tsx", t);
  const search = host.querySelector('input[placeholder*="搜索工单"]');
  const cards = () => [...host.querySelectorAll("article")];
  const original = cards().length;
  await type(search, "GD-missing");
  assert.equal(cards().length, 0);
  await click(buttonByText(host, /^清空筛选$/));
  assert.equal(cards().length, original);
  await click(buttonByText(host, /^紧急$/));
  await type(search, "GD-3108");
  assert.equal(cards().length, 1);
  const card = cards()[0], column = card.closest("section");
  const target = [...host.querySelectorAll("section")].find(node => node.querySelector("h3")?.textContent.includes("待确认"));
  const drag = (node, name) => act(async () => { node.dispatchEvent(new window.Event(name, { bubbles: true, cancelable: true })); });
  await drag(card, "dragstart");
  await drag(card, "dragend");
  await drag(target, "drop");
  assert.ok(column.contains(cards()[0]));
  await drag(card, "dragstart");
  await drag(target, "drop");
  assert.ok(target.contains(cards()[0]));
  await click(buttonByText(host, /GD-3108/));
  const submit = () => buttonByText(document.body, /记录回复并转待确认/);
  assert.equal(submit(), undefined);
  const box = document.querySelector("textarea");
  await act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(box, "已核对并处理");
    box.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await click(submit());
  assert.ok(document.body.textContent.includes("已核对并处理"));
  await click(buttonByText(document.body, /^关闭工单$/));
  assert.match(cards()[0].closest("section").querySelector("h3").textContent, /已关闭/);
  assert.ok(!cards()[0].textContent.includes("已超时"));
  await click(buttonByText(host, /^新建工单$/));
  await click(buttonByText(document.body, /^创建工单$/));
  assert.match(document.body.textContent, /请输入工单标题/);
  assert.match(document.body.textContent, /请选择客户/);
  await click(buttonByText(document.body, /^取消$/));
  await type(search, "");
  await click(buttonByText(host, /^全部$/));
  assert.equal(cards().length, original);
});

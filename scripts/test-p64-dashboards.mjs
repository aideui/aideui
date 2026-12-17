// Mount the dashboard pages against core controls with an in-memory Next router.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const esbuild = createRequire(path.join(root, "core/package.json"))("esbuild");

// Base UI picks its layout-effect implementation at load time, so a document must exist first.
require(path.join(root, "core/test/setup/dom-globals.cjs"));


const dashboards = ["analytics", "crm", "ecommerce-1", "ecommerce-2", "ecommerce-3", "finance-1", "finance-2", "finance-3", "project-1", "project-2"];
const files = dashboards.map(name => "(dashboards)/dashboards/" + name + "/page");

const navigationMock = `
let params = { id: "1" }, search = new URLSearchParams(), pathname = "/templates";
export const push = input => {
  const [route, query] = input.split("?");
  pathname = route;
  search = new URLSearchParams(query);
  params = { id: decodeURIComponent(route.split("/").pop() ?? "") };
};
const router = { push, replace: push, back() {}, forward() {}, refresh() {}, prefetch() {} };
export const useParams = () => params, useRouter = () => router, useSearchParams = () => search, usePathname = () => pathname;
export const useSelectedLayoutSegment = () => null, useSelectedLayoutSegments = () => [];
export const notFound = () => { throw new Error("notFound() for " + pathname); };
export const currentRoute = () => pathname + (search.size ? "?" + search : "");
export const redirect = push, permanentRedirect = push;
`;

const entry = [
  `export { act, createElement } from "react";`,
  `export { setup, click, flush, type } from "./core/test/helpers/dom";`,

  `export { push, currentRoute } from "next/navigation";`,
  `export { WalletGoalCard, CurrencyConverter } from "@aideui/core";`,
  `export { default as overview } from "./src/app/templates/finance-template/overview/page";`,
  `export { wallets } from "./src/app/templates/finance-template/_data";`,
  `export { default as WalletPage } from "./src/app/templates/finance-template/wallets/page";`,
  `export { default as wealth } from "./src/app/templates/finance-template/wealth/page";`,
  `export { default as cards } from "./src/app/templates/finance-template/cards/page";`,
  `export { default as transactions } from "./src/app/templates/finance-template/transactions/page";`,
  `export { default as catalog } from "./src/app/templates/page";`,
  `export { default as gallery } from "./src/app/templates/(dashboards)/dashboards/page";`,
  `export { default as builder } from "./src/app/templates/dashboard-builder/page";`,
  `export { VariantContent } from "./src/app/templates/dashboard-builder/[variant]/_content";`,
  `export { variants, profile } from "./src/app/templates/dashboard-builder/_variants";`,
  ...files.map((file, i) => `import Page${i} from "./src/app/templates/${file}";`),
  `export const pages = [${files.map((_, i) => `Page${i}`).join(", ")}];`,
].join("\n");

// Kept under core/ so externals resolve to the same react, Base UI and jsdom copies as core's own tests.
const tmpRoot = path.join(root, "core/tmp");
fs.mkdirSync(tmpRoot, { recursive: true });
const buildDir = fs.mkdtempSync(path.join(tmpRoot, "p64-dashboards-"));
test.after(() => {
  fs.rmSync(buildDir, { recursive: true, force: true });
});
const outfile = path.join(buildDir, "pages.cjs");

await esbuild.build({
  stdin: { contents: entry, resolveDir: root, sourcefile: "p64-dashboards-entry.ts", loader: "ts" },
  bundle: true, platform: "node", format: "cjs", target: "node22", outfile, logLevel: "error",
  plugins: [{
    name: "template-page-environment",
    setup(build) {
      build.onResolve({ filter: /\/site-header$/ }, () => ({ path: "header", namespace: "site" }));
      build.onLoad({ filter: /.*/, namespace: "site" }, () => ({ contents: "export const SiteHeader = () => null;", loader: "js" }));
      build.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "next/navigation", namespace: "mock" }));
      build.onLoad({ filter: /.*/, namespace: "mock" }, () => ({ contents: navigationMock, loader: "js" }));
      build.onResolve({ filter: /^(?:react|react-dom|jsdom|motion|next|@base-ui\/[^/]+)(?:\/.*)?$/ }, args => ({ path: args.path, external: true }));
    },
  }],
});
const runtime = require(outfile);

const { act, createElement, setup, click, flush, type, push, currentRoute, pages } = runtime;
const all = selector => [...document.querySelectorAll(selector)];
const button = label => all("button").find(b => b.textContent.trim() === label || b.getAttribute("aria-label") === label);
const keys = () => all("tr[data-row-key]").map(row => row.dataset.rowKey);

async function mount(t, name) {
  const env = setup();
  Object.assign(globalThis, {
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
  window.HTMLElement.prototype.scrollTo = () => {};
  window.HTMLElement.prototype.scrollBy = () => {};
  window.scrollTo = () => {};

  t.after(env.cleanup);
  const show = async (Page, props) => {
    await act(async () => env.root.render(createElement(Page, props)));
    await flush();
  };
  if (name) {
    push("/templates/dashboards/" + name);
    await show(pages[dashboards.indexOf(name)]);
    assert.ok(document.querySelector('[data-testid="sample-data-note"]'));
  }
  return show;
}
// Intercept the actual download and compare the ID column, including the order of filtered records.
async function checkExport(t, button, filename, keys) {
  const blobs = new Map();
  const downloads = [];
  t.mock.method(URL, "createObjectURL", blob => {
    const url = "blob:export-" + blobs.size;
    blobs.set(url, blob);
    return url;
  });
  t.mock.method(URL, "revokeObjectURL", url => blobs.delete(url));
  t.mock.method(window.HTMLAnchorElement.prototype, "click", function () {
    downloads.push({ filename: this.download, blob: blobs.get(this.getAttribute("href")) });
  });
  assert.ok(button && !button.disabled, filename);
  await click(button);
  assert.equal(downloads.length, 1);
  assert.equal(downloads[0].filename, filename);
  const lines = (await downloads[0].blob.text()).trim().split("\n");
  assert.equal(lines.shift().split(",")[0], "id");
  assert.deepEqual(lines.map(line => line.split(",")[0]), keys);
  assert.equal(blobs.size, 0);
}

test("analytics exports the two distinct five-row reports", async t => {
  await mount(t, "analytics");
  const exports = all("button").filter(b => b.textContent.trim() === "Export CSV");
  for (const [i, file] of ["top-referral-pages.csv", "top-performing-pages.csv"].entries()) {
    await checkExport(t, exports[i], file, ["1", "2", "3", "4", "5"]);
  }
});

test("template gallery, search and previews agree on actual destinations", async t => {
  const show = await mount(t);
  const catalog = require("../src/app/templates/_catalog.json");
  const search = require("../src/app/_components/search-index.json");
  await show(runtime.catalog);
  const hrefs = () => all("a[href]").map(link => link.getAttribute("href"));
  for (const item of catalog) {
    const link = all("a[href]").find(node => node.getAttribute("href") === item.href && node.querySelector("img"));
    assert.ok(link, item.href);
    assert.ok(fs.existsSync(path.join(root, "public", item.thumbnail)), item.thumbnail);
    if (item.external) {
      assert.equal(link.target, "_blank");
      assert.match(item.href, /^https:\/\/github.com\/aideui\/starter$/);
    } else {
      const matches = search.filter(row => row.id === item.href);
      assert.equal(matches.length, 1);
      assert.equal(matches[0].label, item.title);
    }
  }
  assert.ok(hrefs().includes("/blocks"));
  assert.match(document.body.textContent, /示例流程/);
  assert.match(document.body.textContent, /Starter/);
  await show(runtime.gallery);
  for (const name of dashboards) assert.ok(fs.existsSync(path.join(root, "public/images/showcase/dashboards", name + ".png")), name);
  assert.deepEqual(hrefs().filter(url => url.startsWith("/templates/dashboards/")).sort(), dashboards.map(slug => "/templates/dashboards/" + slug).sort());
  await show(runtime.builder);
  assert.deepEqual(hrefs().filter(url => url.startsWith("/templates/dashboard-builder/")).sort(), runtime.variants.map(v => "/templates/dashboard-builder/" + v.slug).sort());
});

test("builder cycles between all eight layouts and rejects unknown variants", async t => {
  const show = await mount(t);
  assert.equal(runtime.variants.length, 8);
  for (const [index, variant] of runtime.variants.entries()) {
    await show(runtime.VariantContent, { variant: variant.slug });
    assert.ok(document.querySelector('a[href="/templates/dashboards/analytics"]'));
    assert.ok(fs.existsSync(path.join(root, "public", variant.thumbnail)), variant.thumbnail);
    assert.equal(Boolean(button("下一布局")), variant.showPageHeader);
    const sidebar = document.querySelector("[data-forge-app-sidebar]");
    assert.ok(sidebar);
    assert.equal(sidebar.textContent.includes(runtime.profile.name), variant.profilePosition === "sidebar", variant.slug);
    if (variant.showPageHeader) {
      await click(button("下一布局"));
      assert.equal(currentRoute(), "/templates/dashboard-builder/" + runtime.variants[(index + 1) % 8].slug);
      await click(button("所有布局"));
      assert.equal(currentRoute(), "/templates/dashboard-builder");
    }
  }
  assert.throws(() => runtime.VariantContent({ variant: "unknown" }), /notFound/);
  runtime.overview();
  assert.equal(currentRoute(), "/templates/finance-template/wealth");
});

test("optional wallet and currency controls only expose configured actions", async t => {
  const show = await mount(t);
  const props = { title: "Item", date: "Aug", amount: "$1", progress: 50, showActions: true };
  await show(runtime.WalletGoalCard, props);
  assert.equal(all("button").length, 0);
  const actions = [];
  await show(runtime.WalletGoalCard, { ...props, onEdit: () => actions.push("edit"), onTopUp: () => actions.push("top") });
  await click(button("Top Up"));
  assert.equal(button("Withdraw"), undefined);
  await click(button("更多操作"));
  await click(document.querySelector('[role="menuitem"]'));
  await show(runtime.CurrencyConverter, {
    fromCurrency: "EUR", toCurrency: "USD", onFromCurrencyChange: () => actions.push("EUR"),
    onToCurrencyChange: () => actions.push("USD"), onMenuClick: () => actions.push("menu"),
  });
  for (const label of ["EUR", "USD", "更多操作"]) await click(button(label));
  assert.deepEqual(actions, ["top", "edit", "EUR", "USD", "menu"]);
});

test("finance-3 converts both ways, rejects invalid values and clears stale results", async t => {
  await mount(t, "finance-3");
  const eur = document.querySelector('input[aria-label="EUR"]');
  const usd = document.querySelector('input[aria-label="USD"]');
  assert.equal(button("EUR"), undefined);
  assert.equal(button("USD"), undefined);
  await click(button("Convert"));
  assert.equal(usd.value, "1090.00");
  for (const invalid of ["", "-1", "1,2", "1.001", "99e9", "99999999999999999"]) {
    await type(eur, invalid);
    await click(button("Convert"));
    assert.ok(document.querySelector('[role="alert"]'));
    assert.equal(usd.value, "");
  }
  await type(eur, "0.50");
  await click(button("Convert"));
  assert.equal(usd.value, "0.55");
  assert.equal(document.querySelector('[role="alert"]'), null);
  await type(usd, "109");
  await click(button("Convert"));
  assert.equal(eur.value, "100.00");
});

for (const name of dashboards.slice(5, 8)) test(name + " financial actions", async t => {
  await mount(t, name);
  if (name !== "finance-2") {
    await click(button("转账"));
    assert.equal(currentRoute(), "/templates/finance-template/transactions?dialog=add-payment");
    await click(button("收款"));
    assert.equal(currentRoute(), "/templates/finance-template/invoices/new");
  }
  if (name !== "finance-1") {
    const before = keys();
    for (const status of ["Pending", "Success", "Canceled", "All"]) {
      await click(document.querySelector('[aria-label^="Filter transactions"]'));
      if (status === "All") assert.deepEqual(keys(), before);
      else {
        assert.ok(keys().length);
        assert.ok(all("tr[data-row-key]").every(row => row.textContent.includes(status)));
      }
    }
  }
  await click(button("Add New Card"));
  assert.equal(currentRoute(), "/templates/finance-template/cards?dialog=card-add-card");
});

test("project-2 calendar navigates a month and returns", async t => {
  await mount(t, "project-2");
  const before = document.body.textContent;
  await click(button("下一个月"));
  assert.notEqual(document.body.textContent, before);
  await click(button("上一个月"));
  assert.equal(document.body.textContent, before);
});

for (const name of ["crm", "project-1", "ecommerce-1", "ecommerce-2", "ecommerce-3"]) {
  test(name + " filters apply, cancel, reset and navigate", async t => {
    await mount(t, name);
    const before = keys();
    assert.ok(before.length);
    const open = async () => {
      await click(button("Filters") ?? button("Filters (1)"));
      const box = all('[role="checkbox"]').filter(b => !b.closest("table"))[0];
      assert.ok(box);
      return box;
    };
    await click(await open());
    await click(button("Cancel"));
    assert.deepEqual(keys(), before);
    await click(await open());
    await click(button("Apply"));
    assert.notDeepEqual(keys(), before);
    await open();
    await click(button("Reset"));
    await click(button("Apply"));
    assert.deepEqual(keys(), before);
    await click(button("See More") ?? button("Browse orders"));
    assert.equal(currentRoute(), name === "crm" ? "/templates/crm-template/leads" : name === "project-1" ? "/templates/project-template/projects" : "/templates/ecommerce/orders");
    if (name.startsWith("ecommerce")) {
      await click(button("Add Order"));
      assert.equal(currentRoute(), "/templates/ecommerce/orders/new");
    }
  });
}

for (const name of ["ecommerce-1", "ecommerce-3"]) {
  test(name + " delete order confirmation preserves adjacent rows and allows empty state", async t => {
    await mount(t, name);
    const before = keys();
    await click(button("Delete order #302011"));
    await click(button("Cancel"));
    assert.deepEqual(keys(), before);
    await click(button("Delete order #302011"));
    await click(button("Delete"));
    assert.deepEqual(keys(), before.filter(id => id !== before[1]));
    for (let i = 1; i < before.length; i++) {
      await click(document.querySelector('[aria-label^="Delete order"]'));
      await click(button("Delete"));
    }
    assert.deepEqual(keys(), []);
    assert.match(document.body.textContent, /No orders yet/);
    await click(button("Add Order"));
    assert.equal(currentRoute(), "/templates/ecommerce/orders/new");
  });
}

for (const [page, query, label] of [["cards", "card-add-card", "Add Card"], ["transactions", "add-payment", "Add Payment"]]) {
  test("finance dashboard opens " + label + " and can cancel", async t => {
    const show = await mount(t);
    push("/templates/finance-template/" + page + "?dialog=" + query);
    await show(runtime[page]);
    assert.ok(document.querySelector('[role="dialog"]').textContent.includes(label));
    await click(button("Cancel"));
    assert.ok(!document.querySelector('[role="dialog"]'));
  });
}

for (const card of ["missing", "main&card=travel"]) {
  test("card deletion link cannot target " + card, async t => {
    const show = await mount(t);
    push("/templates/finance-template/cards?dialog=delete-card&card=" + card);
    await show(runtime.cards);
    assert.ok(!document.querySelector('[role="dialog"],[role="alertdialog"]'));
    assert.match(document.body.textContent, /Card unavailable/);
    await click(button("Select card ending 5521"));
    assert.doesNotMatch(document.body.textContent, /Card unavailable/);
    assert.ok(!document.querySelector('[role="dialog"],[role="alertdialog"]'));
    await click(button("Add New Card"));
    assert.ok(document.querySelector('[role="dialog"]').textContent.includes("Add Card"));
  });
}

test("wealth routes to card creation and all wallets", async t => {
  const show = await mount(t);
  push("/templates/finance-template/wealth");
  await show(runtime.wealth);
  await click(button("Add New Card"));
  assert.equal(currentRoute(), "/templates/finance-template/cards?dialog=card-add-card");
  await click(button("See More"));
  assert.equal(currentRoute(), "/templates/finance-template/wallets");
});

for (const name of ["crm", "finance-2", "finance-3", "ecommerce-1", "ecommerce-2", "ecommerce-3"]) {
  test(name + " detail displays the chosen second record", async t => {
    await mount(t, name);
    const second = all("tr[data-row-key]")[1];
    const cell = second.querySelector('[data-col-key="name"],[data-col-key="product"]');
    const walker = document.createTreeWalker(cell, window.NodeFilter.SHOW_TEXT);
    const text = [];
    while (walker.nextNode()) if (walker.currentNode.textContent.trim()) text.push(walker.currentNode.textContent.trim());
    assert.ok(text.length >= 2);
    await click(second.querySelector('[data-col-key="actions"] button'));
    const view = document.querySelector('[role="menuitem"]');
    if (view) await click(view);
    const dialog = document.querySelector('[role="dialog"]');
    assert.ok(dialog);
    for (const value of text) assert.ok(dialog.textContent.includes(value), value + " in " + dialog.textContent);
  });
}

test("wallet balances match all ten targets and duplicate IDs cannot trigger deletion", async t => {
  const show = await mount(t);
  assert.equal(runtime.wallets.length, 10);
  const money = value => Number(value.replace(/[$,]/g, ""));
  for (const wallet of runtime.wallets) {
    assert.equal(money(wallet.balance), money(wallet.target) * wallet.progress / 100, wallet.name);
  }
  push("/templates/finance-template/wallets?dialog=delete&wallet=holiday&wallet=laptop");
  await show(runtime.WalletPage);
  assert.match(document.body.textContent, /Wallet unavailable/);
  assert.ok(!document.querySelector('[role="dialog"],[role="alertdialog"]'));
  assert.ok(keys().includes("holiday"));
  assert.ok(keys().includes("laptop"));
});

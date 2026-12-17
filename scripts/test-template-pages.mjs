// Mounts real template pages in jsdom and checks every table's pagination against what it displays.
// The selection and shop suites separately exercise business filters and CSV downloads.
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

const targets = [
  ...["analytics", "crm", "ecommerce-1", "ecommerce-2", "ecommerce-3", "finance-2", "finance-3", "project-1"].map(name => ({
    name: `dashboards/${name}`, file: `(dashboards)/dashboards/${name}/page`,
  })),
  { name: "ecommerce/orders", file: "(dashboard)/ecommerce/orders/page" },
  { name: "ecommerce/products", file: "(dashboard)/ecommerce/products/page" },
  ...["customers", "leads", "sales"].map(name => ({
    name: `crm-template/${name}`, file: `crm-template/${name}/page`,
  })),
  { name: "finance/cards", file: "finance-template/cards/page" },
  { name: "finance/invoices", file: "finance-template/invoices/page" },
  { name: "finance/transactions", file: "finance-template/transactions/page" },
  { name: "finance/wallets", file: "finance-template/wallets/page" },
  { name: "finance/wealth", file: "finance-template/wealth/page" },
  { name: "project/clients", file: "project-template/clients/page" },
  { name: "project/clients/mary", file: "project-template/clients/[id]/page", id: "mary" },
  { name: "project/files", file: "project-template/files/page" },
  { name: "project/invoices", file: "project-template/invoices/page" },
  { name: "project/members", file: "project-template/members/page" },
  { name: "project/members/linda", file: "project-template/members/[id]/page", id: "linda", tab: /^tasks?$/i },
  { name: "project/projects", file: "project-template/projects/page" },
  { name: "miscellaneous/actions", file: "micellaneous-template/actions/page" },
  { name: "ecommerce/categories/1", file: "(dashboard)/ecommerce/categories/[id]/_content" },
  { name: "ecommerce/customers/1", file: "(dashboard)/ecommerce/customers/[id]/_content" },
  { name: "ecommerce/products/1", file: "(dashboard)/ecommerce/products/[id]/_content" },
  { name: "ecommerce/sellers/1", file: "(dashboard)/ecommerce/sellers/[id]/_content", tab: /^products?$/i },
];

const shopRecords = "src/app/templates/(dashboard)/ecommerce/_shop-records.tsx";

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
  `export { agentControls } from "./core/src/lib/agent-control";`,
  `export { push, currentRoute } from "next/navigation";`,
  `export { default as overview } from "./src/app/templates/crm-template/overview/page";`,
  ...["customers", "leads", "sales"].flatMap(kind => [
    `export { default as ${kind}Form } from "./src/app/templates/crm-template/${kind}/new/page";`,
    `export { default as ${kind}Detail } from "./src/app/templates/crm-template/${kind}/[id]/page";`,
  ]),
  `export { CrmRecordsProvider, useCrmCollection } from "./src/app/templates/crm-template/_records";`,
  `export { ShopRecordsProvider as Wrapper } from "./${shopRecords.replace(/\.tsx$/, "")}";`,
  ...targets.map((target, index) => `import Page${index} from "./src/app/templates/${target.file}";`),
  `export const pages = [${targets.map((_, index) => `Page${index}`).join(", ")}];`,
].join("\n");

// Kept under core/ so externals resolve to the same react, Base UI and jsdom copies as core's own tests.
const tmpRoot = path.join(root, "core/tmp");
fs.mkdirSync(tmpRoot, { recursive: true });
const buildDir = fs.mkdtempSync(path.join(tmpRoot, "template-pages-"));
test.after(() => {
  fs.rmSync(buildDir, { recursive: true, force: true });
});
const outfile = path.join(buildDir, "pages.cjs");

await esbuild.build({
  stdin: { contents: entry, resolveDir: root, sourcefile: "template-pages-entry.ts", loader: "ts" },
  bundle: true, platform: "node", format: "cjs", target: "node22", outfile, logLevel: "error",
  plugins: [{
    name: "template-page-environment",
    setup(build) {
      build.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "next/navigation", namespace: "mock" }));
      build.onLoad({ filter: /.*/, namespace: "mock" }, () => ({ contents: navigationMock, loader: "js" }));
      build.onResolve({ filter: /^(?:react|react-dom|jsdom|motion|next|@base-ui\/[^/]+)(?:\/.*)?$/ }, args => ({ path: args.path, external: true }));
    },
  }],
});
const runtime = require(outfile);
const { act, createElement, setup, click, flush, type, agentControls, push, Wrapper, CrmRecordsProvider, pages } = runtime;

const SUMMARY_START = /^(?:Showing|显示)\s*\d/;
const SUMMARY = /^Showing\s+(\d[\d,]*)\s*[-–]\s*(\d[\d,]*)(?:\s+(?:from|of)\s+(\d[\d,]*))?$/;
const CJK = /[㐀-鿿]/;
const number = text => (text === undefined ? undefined : Number(text.replaceAll(",", "")));

const tableEntries = () => agentControls().filter(entry => entry.control.kind === "table");
const current = element => {
  const entry = tableEntries().find(item => item.element === element);
  assert.ok(entry, "table unmounted while it was being tested");
  return entry.control;
};

// Nodes owned by this table: its own root, widened only while no other table is inside.
function scoped(element, find) {
  const others = tableEntries().map(entry => entry.element).filter(other => other !== element);
  for (let scope = element; scope && scope !== document.documentElement; scope = scope.parentElement) {
    if (scope !== element && others.some(other => scope.contains(other))) break;
    const found = find(scope);
    if (found.length) return found;
  }
  return [];
}

// The summary is read from the node whose own text starts it, never from joined body text where page
// buttons append their numbers.
function summary(element) {
  const nodes = scoped(element, scope => [...scope.querySelectorAll("*")].filter(node =>
    [...node.childNodes].some(child => child.nodeType === 3 && SUMMARY_START.test(child.data.trim()))));
  if (!nodes.length) return undefined;
  assert.equal(nodes.length, 1, `one pagination summary per table, found: ${nodes.map(node => node.textContent.trim()).join(" | ")}`);
  const text = nodes[0].textContent.replace(/\s+/g, " ").trim();
  const match = SUMMARY.exec(text);
  assert.ok(match, `English pagination summary expected, got "${text}"`);
  return { text, start: number(match[1]), end: number(match[2]), total: number(match[3]) };
}

const rows = element => [...element.querySelectorAll("tr[data-row-key]")].map(row => ({
  key: row.getAttribute("data-row-key"), text: row.textContent.replace(/\s+/g, " ").trim(),
}));
const pagerButton = (element, label) =>
  scoped(element, scope => [...scope.querySelectorAll(`button[aria-label="${label}"]`)])[0];

function snapshot(label, element, pageSize) {
  const control = current(element), shown = rows(element), info = summary(element);
  if (label.startsWith("project/members/linda")) {
    const kind = label.includes("(") ? "tasks" : "projects";
    assert.equal(control.rowCount, 0);
    assert.equal(shown.length, 0);
    assert.ok(document.body.textContent.includes(`No ${kind} linked to this member in this sample.`));
    return { control, shown, info };
  }
  assert.ok(control.rowCount > 0, `${label}: table holds no rows`);
  assert.equal(shown.length, control.rowCount, `${label}: rendered rows differ from the table's row count`);
  if (control.page) {
    const { current: page, total } = control.page;
    assert.ok(Number.isSafeInteger(total) && total >= 1, `${label}: invalid page total ${total}`);
    assert.ok(Number.isSafeInteger(page) && page >= 1 && page <= total, `${label}: invalid current page ${page}/${total}`);
    assert.ok(info, `${label}: paginated table shows no "Showing" summary`);
  }
  if (info) {
    const page = control.page?.current ?? 1, totalPages = control.page?.total ?? 1;
    assert.equal(info.end - info.start + 1, shown.length, `${label}: "${info.text}" but ${shown.length} rows are displayed`);
    assert.equal(info.start, (page - 1) * (pageSize ?? shown.length) + 1, `${label}: "${info.text}" does not start where page ${page} does`);
    if (info.total !== undefined) {
      assert.ok(info.total >= info.end, `${label}: "${info.text}" ends past its total`);
      const size = pageSize ?? shown.length;
      assert.equal(Math.max(1, Math.ceil(info.total / size)), totalPages,
        `${label}: "${info.text}" with ${size} rows per page cannot span ${totalPages} page(s)`);
    }
  }
  // Table locale only: header, pager and page-size picker. Surrounding toolbars have their own locale.
  const owned = scoped(element, scope => [...scope.querySelectorAll("thead, [role=navigation], select")]);
  const chinese = owned.flatMap(part => [part, ...part.querySelectorAll("*")]).flatMap(node => [
    ...[...node.childNodes].filter(child => child.nodeType === 3).map(child => child.data),
    node.getAttribute("aria-label") ?? "",
  ]).filter(text => CJK.test(text));
  assert.deepEqual(chinese, [], `${label}: Chinese table text in an English template`);
  return { control, shown, info };
}

async function checkTable(label, element) {
  const first = snapshot(label, element);
  const total = first.control.page?.total ?? 1;
  const report = `${label}: ${first.shown.length} rows, ${total} page(s), ${first.info?.text ?? "no summary"}`;
  if (total <= 1) return report;

  const pageSize = first.shown.length;
  const firstKeys = first.shown.map(row => row.key);
  assert.ok(first.control.goToPage, `${label}: ${total} pages without a page change handler`);
  const selectable = Boolean(first.control.select);
  if (selectable) {
    await act(async () => current(element).select([firstKeys[0]]));
    assert.deepEqual(current(element).selected, [firstKeys[0]], `${label}: selecting a row on page 1 failed`);
  }

  const next = pagerButton(element, "Next page");
  assert.ok(next && !next.disabled, `${label}: no enabled "Next page" button`);
  await click(next);
  const second = snapshot(`${label} page 2`, element, pageSize);
  assert.equal(second.control.page.current, 2, `${label}: "Next page" did not move to page 2`);
  assert.notDeepEqual(second.shown.map(row => row.text), first.shown.map(row => row.text), `${label}: page 2 displays the same rows as page 1`);
  if (selectable) {
    const reused = second.shown.filter(row => firstKeys.includes(row.key)).map(row => row.key);
    assert.deepEqual(reused, [], `${label}: page 2 reuses row keys from page 1`);
  }

  if (total > 2) {
    await act(async () => current(element).goToPage(total));
    await flush();
    const last = snapshot(`${label} page ${total}`, element, pageSize);
    assert.equal(last.control.page.current, total, `${label}: could not reach the last page`);
  }

  await act(async () => current(element).goToPage(1));
  await flush();
  const back = snapshot(`${label} back on page 1`, element, pageSize);
  assert.deepEqual(back.shown.map(row => row.key), firstKeys, `${label}: page 1 rows changed after paging`);
  if (selectable) assert.deepEqual(current(element).selected, [firstKeys[0]], `${label}: selection lost after paging back`);
  return `${report}; paged${selectable ? ", selection kept" : ""}`;
}

const findButton = pattern => [...document.querySelectorAll("button,[role=tab]")].find(node => pattern.test(node.textContent.trim()));

async function mount(target, Page) {
  const env = setup();
  Object.assign(globalThis, {
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
  window.HTMLElement.prototype.scrollTo = () => {};
  window.HTMLElement.prototype.scrollBy = () => {};
  window.scrollTo = () => {};
  push(`/templates/${target.name.replace(/\/[^/]+$/, "")}/${target.id ?? "1"}`);
  await act(async () => env.root.render(createElement(target.name.startsWith("crm-template/") ? CrmRecordsProvider : Wrapper, null, createElement(Page))));
  await flush();
  // Card-first pages expose their table behind a view switch.
  if (!tableEntries().length) {
    const view = findButton(/^(Table|List|Projects?|Orders?|Order History)$/i);
    if (view) await click(view);
  }
  return env;
}

async function checkMountedTables(t, label) {
  const entries = tableEntries();
  assert.ok(entries.length, `${label}: no table mounted`);
  for (const [index, entry] of entries.entries()) {
    t.diagnostic(await checkTable(entries.length > 1 ? `${label} #${index + 1}` : label, entry.element));
  }
}

targets.forEach((target, index) => {
  test(target.name, async t => {
    const env = await mount(target, pages[index]);
    try { await checkMountedTables(t, target.name); } finally { await env.cleanup(); }
  });
  if (target.tab) test(`${target.name} tab ${target.tab.source.replace(/[^a-z]/gi, "")}`, async t => {
    const env = await mount(target, pages[index]);
    try {
      const tab = findButton(target.tab);
      assert.ok(tab, `${target.name}: tab ${target.tab} not found`);
      await click(tab);
      await checkMountedTables(t, `${target.name} (${tab.textContent.trim()})`);
    } finally { await env.cleanup(); }
  });
});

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

// Exercise the actual popovers. First move off page one so stale page state would hide valid matches.
const visibleKeys = () => rows(tableEntries()[0].element).map(row => row.key);
for (const [name, label, december] of [
  ["cards", "Transaction date", 3], ["transactions", "Transaction date", 3],
  ["invoices", "Invoice date", 3], ["wallets", "Due date", 6], ["wealth", "Due date", 6],
]) {
  test(`finance filter ${name}: month, pagination and reset`, async t => {
    const index = targets.findIndex(target => target.name === "finance/" + name);
    const env = await mount(targets[index], pages[index]);
    t.after(env.cleanup);
    const first = visibleKeys();
    const table = tableEntries()[0].element;
    await click(pagerButton(table, "Next page"));
    assert.notDeepEqual(visibleKeys(), first);
    const select = async text => {
      const trigger = document.querySelector(`button[aria-label="${label}"]`);
      assert.ok(trigger && !trigger.disabled);
      await click(trigger);
      const item = [...document.querySelectorAll('[role=menuitemradio]')].find(node => node.textContent === text);
      assert.ok(item, `missing month ${text}`);
      await click(item);
    };
    await select("Dec 2023");
    assert.equal(summary(table).total, december);
    if (label === "Due date") {
      assert.deepEqual(visibleKeys(), ["holiday", "laptop", "renovation", "emergency", "retirement"]);
      await click(pagerButton(table, "Next page"));
      assert.deepEqual(visibleKeys(), ["college"]);
    } else {
      assert.deepEqual(visibleKeys(), first.slice(0, december));
    }
    if (name === "cards" || name === "transactions") {
      const download = document.querySelector('button[aria-label="Download 3 transactions as CSV"]');
      await checkExport(t, download, name === "cards" ? "finance-card-transactions.csv" : "finance-transactions.csv", visibleKeys());
    } else if (name === "wallets" || name === "invoices") {
      const chosen = visibleKeys().slice(-1);
      await act(async () => current(table).select(chosen));
      await checkExport(t, findButton(/^Export selected$/), `finance-${name}-selected.csv`, chosen);
    }
    if (name === "cards" || name === "transactions") {
      const chooseStatus = async (from, to) => {
        await click(findButton(from));
        await click([...document.querySelectorAll('[role=menuitemradio]')].find(node => node.textContent === to));
      };
      await chooseStatus(/^All status$/, "Canceled");
      assert.deepEqual(visibleKeys(), []);
      assert.match(table.textContent, /No results/);
      assert.ok(document.querySelector('button[aria-label="Download 0 transactions as CSV"]').disabled);
      await chooseStatus(/^Canceled$/, "All status");
      assert.deepEqual(visibleKeys(), first.slice(0, december));
    } else if (name === "wallets" || name === "invoices") {
      const search = document.querySelector(`input[aria-label="Search ${name}"]`);
      const clear = document.querySelector('[role="group"][aria-label="Selection actions"] button');
      assert.ok(clear);
      await click(clear);
      await type(search, "no-matching-record");
      assert.deepEqual(visibleKeys(), []);
      assert.match(table.textContent, /No results/);
      const exportBtn = findButton(/^Export selected$/);
      assert.ok(!exportBtn || exportBtn.disabled || exportBtn.closest('[hidden],[inert],[aria-hidden=true]'), "empty selection still exports");
      await type(search, "");
      assert.equal(summary(table).total, december);
      assert.deepEqual(current(table).selected, []);
    }
    await select("All dates");
    assert.equal(summary(table).total, 10);
    assert.deepEqual(visibleKeys(), first);
  });
}

for (const [name, choice, expected] of [
  ["invoices", "Paid", ["INV-2024-001", "INV-2024-004", "INV-2024-007", "INV-2024-010"]],
  ["files", "12 Dec 2023", ["Wireframe.doc-alpha", "Wireframe.doc-template", "Wireframe.doc-website"]],
  ["clients", "Oksy.co", ["mary"]], ["members", "12 December 2022", ["linda"]], ["projects", "4Square", ["website"]],
]) {
  test(`project filter ${name}: cancel, apply and reset`, async t => {
    const index = targets.findIndex(target => target.name === "project/" + name);
    const env = await mount(targets[index], pages[index]);
    t.after(env.cleanup);
    const first = visibleKeys();
    const toggle = async () => {
      await click(findButton(/^Filters$/));
      const option = [...document.querySelectorAll('[role=checkbox]')].find(node => node.textContent.trim() === choice);
      assert.ok(option, `missing filter ${choice}`);
      await click(option);
    };
    await toggle();
    await click(findButton(/^Cancel$/));
    assert.deepEqual(visibleKeys(), first);
    await toggle();
    await click(findButton(/^Apply$/));
    assert.deepEqual(visibleKeys(), expected);
    if (["clients", "members", "projects"].includes(name)) {
      await checkExport(t, findButton(/^Export$/), name + ".csv", expected);
    }
    if (["clients", "members", "projects"].includes(name)) {
      const search = document.querySelector(name === "members" ? 'input[aria-label="Search team members"]' : 'input[aria-label="Search clients"]');
      if (name === "projects") await click(findButton(/^Completed$/));
      else await type(search, "no-matching-record");
      assert.deepEqual(visibleKeys(), []);
      assert.match(tableEntries()[0].element.textContent, /match these filters/);
      assert.ok([...document.querySelectorAll("button")].find(node => node.textContent.trim() === "Export").disabled);
      if (name === "projects") await click(findButton(/^All Status$/));
      else await type(search, "");
      assert.deepEqual(visibleKeys(), expected);
    }
    await click(findButton(/^Filters \(1\)$/));
    await click(findButton(/^Reset$/));
    await click(findButton(/^Apply$/));
    assert.deepEqual(visibleKeys(), first);
  });
}

test("project files: view and remove a single record among identically named files", async t => {
  const index = targets.findIndex(target => target.name === "project/files");
  const env = await mount(targets[index], pages[index]);
  t.after(env.cleanup);
  const first = visibleKeys();
  const actions = () => tableEntries()[0].element.querySelectorAll("tr[data-row-key]")[1].querySelectorAll('td[data-col-key="actions"] button');
  assert.deepEqual([...actions()].map(button => button.getAttribute("aria-label")), ["View", "Delete"]);
  await click(actions()[0]);
  assert.deepEqual([...document.querySelectorAll('[role="dialog"] input')].map(node => node.value),
    ["Wireframe.doc", "Template Design", "300 KB", "12 Dec 2023"]);
  await click(findButton(/^Close$/));
  await click(actions()[1]);
  assert.match(document.querySelector('[role="dialog"]').textContent, /Template Design/);
  await click(findButton(/^Cancel$/));
  assert.deepEqual(visibleKeys(), first);
  await click(actions()[1]);
  await click(findButton(/^Delete$/));
  assert.deepEqual(visibleKeys().slice(0, first.length - 1), first.filter(key => key !== first[1]));
});

test("project invoices: view the selected invoice and its linked project", async t => {
  const index = targets.findIndex(target => target.name === "project/invoices");
  const env = await mount(targets[index], pages[index]);
  t.after(env.cleanup);
  await click(document.querySelector('button[aria-label="View INV-2024-002"]'));
  const dialog = document.querySelector('[role="dialog"]');
  assert.match(dialog.textContent, /INV-2024-002/);
  assert.equal(dialog.querySelectorAll("input")[1].value, "Template Design");
  assert.equal(dialog.querySelectorAll("input")[4].value, "Pending");
  await click(findButton(/^Close$/));
  assert.equal(document.querySelector('[role="dialog"]'), null);
});

test("CRM overview redirects to the customer list", () => {
  push("/templates/crm-template/overview");
  runtime.overview();
  assert.equal(runtime.currentRoute(), "/templates/crm-template/customers");
});

for (const kind of ["customers", "leads", "sales"]) {
  test(`CRM ${kind}: edit the second row, cancel, save, reopen and recover from invalid links`, async t => {
    const index = targets.findIndex(target => target.name === "crm-template/" + kind);
    const env = await mount(targets[index], pages[index]);
    t.after(env.cleanup);
    const [other, id] = visibleKeys();
    const base = "/templates/crm-template/" + kind;
    const edit = base + "/new?edit=" + id;
    const render = async Page => {
      await act(async () => env.root.render(createElement(CrmRecordsProvider, null, createElement(Page))));
      await flush();
    };
    const form = runtime[kind + "Form"], detail = runtime[kind + "Detail"];
    const notes = () => document.querySelector("textarea");
    const change = async value => {
      await act(async () => {
        Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(notes(), value);
        notes().dispatchEvent(new window.Event("input", { bubbles: true }));
      });
      await flush();
    };
    await click(tableEntries()[0].element.querySelectorAll("tr[data-row-key]")[1].querySelector('button[aria-label^="Edit "]'));
    assert.equal(runtime.currentRoute(), edit);
    await render(form);
    const initial = notes().value;
    await change("Discard this draft");
    await click(findButton(/^Cancel$/));
    assert.equal(runtime.currentRoute(), base + "/" + id);
    await render(detail);
    assert.ok(!document.body.textContent.includes("Discard this draft"));
    push(edit);
    await render(form);
    assert.equal(notes().value, initial);
    const saved = "Updated notes for " + id;
    await change(saved);
    await click(findButton(/^Save /));
    assert.equal(runtime.currentRoute(), base + "/" + id, document.body.textContent.slice(-450));
    await render(detail);
    assert.ok(document.body.textContent.includes(saved), document.body.textContent.slice(0, 300));
    push(base + "/new?edit=" + other);
    await render(form);
    assert.notEqual(notes().value, saved);
    push(edit);
    await render(form);
    assert.equal(notes().value, saved);
    for (const query of ["missing", id + "&edit=" + other]) {
      push(base + "/new?edit=" + query);
      await render(form);
      assert.equal(notes(), null);
      await click(findButton(/^Back to /));
      assert.equal(runtime.currentRoute(), base);
    }
    push(base + "?dialog=delete&id=" + id + "&id=" + other);
    await render(pages[index]);
    assert.equal(document.querySelector('[role="dialog"],[role="alertdialog"]'), null);
    assert.deepEqual(visibleKeys().slice(0, 2), [other, id]);
  });
}

test("CRM sales retain the last customer snapshot without adopting a namesake", async t => {
  let customers, sales;
  function Probe() {
    customers = runtime.useCrmCollection("customers");
    sales = runtime.useCrmCollection("sales");
    return null;
  }
  const env = await mount({ name: "crm-template/customers" }, Probe);
  t.after(env.cleanup);
  const sale = () => sales.rows.find(row => row.id === "sales-crm-tools-1");
  const customer = customers.rows.find(row => row.id === sale().customerId);
  const other = sales.rows.find(row => row.customerId !== customer.id);
  const renamed = { ...customer, name: "New Contact Name", company: "New Company" };
  await act(async () => customers.save(renamed));
  assert.equal(sale().customerId, customer.id);
  assert.equal(sale().client, renamed.name);
  await act(async () => customers.remove(customer.id));
  assert.equal(sale().customerId, undefined);
  assert.equal(sale().customer, renamed.name);
  assert.equal(sale().clientCompany, renamed.company);
  await act(async () => customers.save({ ...renamed, id: "another-contact" }));
  await act(async () => sales.save({ ...sale(), notes: "Revised" }));
  assert.equal(sale().customerId, undefined);
  assert.equal(sale().client, renamed.name);
  assert.equal(sales.rows.find(row => row.id === other.id), other);
  await act(async () => env.root.render(createElement(CrmRecordsProvider, { key: "fresh" }, createElement(Probe))));
  assert.equal(sale().customerId, customer.id);
  assert.equal(customers.rows.some(row => row.id === "another-contact"), false);
});

for (const kind of ["customers", "leads", "sales"]) {
  test(`CRM ${kind}: export one selected ID, recover search, cancel and confirm deletion and validate creation`, async t => {
    const index = targets.findIndex(target => target.name === "crm-template/" + kind);
    const env = await mount(targets[index], pages[index]);
    t.after(env.cleanup);
    const ids = visibleKeys();
    const table = tableEntries()[0].element;
    await act(async () => current(table).select([ids[1]]));
    await checkExport(t, findButton(/^Export selected$/), `crm-${kind}-selected.csv`, [ids[1]]);
    await type(document.querySelector('input[aria-label^="Search "][placeholder="Search…"]'), "no-row-with-that-name");
    assert.ok(findButton(/^Export$/).disabled);
    await click(findButton(/^Clear filters$/));
    assert.deepEqual(visibleKeys(), ids);
    const remove = () => tableEntries()[0].element.querySelectorAll("tr[data-row-key]")[1].querySelector('button[aria-label^="Delete "]');
    await click(remove());
    await click(findButton(/^Cancel$/));
    assert.deepEqual(visibleKeys(), ids);
    await click(remove());
    await click(findButton(/^Delete$/));
    assert.equal(visibleKeys()[0], ids[0]);
    assert.ok(!visibleKeys().includes(ids[1]));
    await click(findButton(/^Add New$/));
    const base = "/templates/crm-template/" + kind;
    assert.equal(runtime.currentRoute(), base + "/new");
    const show = async Page => {
      await act(async () => env.root.render(createElement(CrmRecordsProvider, null, createElement(Page))));
      await flush();
    };
    await show(runtime[kind + "Form"]);
    await click(findButton(/^Save /));
    assert.equal(runtime.currentRoute(), base + "/new");
    assert.ok(document.querySelector('[aria-invalid="true"]') || /required/i.test(document.body.textContent));
    push(base + "/new?mode=filled");
    await show(runtime[kind + "Form"]);
    await click(findButton(/^Save /));
    assert.equal(runtime.currentRoute(), base);
    await show(pages[index]);
    assert.ok(visibleKeys().some(id => !ids.includes(id)));
  });
}

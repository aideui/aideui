// Mounts the three shop "new" forms with their list, detail and edit routes under one ShopRecordsProvider
// in jsdom, then drives validation, cancel, confirm and the created record through real AideUI controls.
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

const shop = "./src/app/templates/(dashboard)/ecommerce";
const routes = {
  "orders": "orders/page", "orders/new": "orders/new/page", "orders/:id": "orders/[id]/page",
  "orders/:id/invoice": "orders/[id]/invoice/page",
  "products": "products/page", "products/new": "products/new/page", "products/:id": "products/[id]/page",
  "products/:id/edit": "products/[id]/edit/page",
  "categories": "categories/page", "categories/new": "categories/new/page", "categories/:id": "categories/[id]/page",
  "categories/:id/edit": "categories/[id]/edit/page",
};

// Router state lives outside React; the app re-renders on push like a client-side navigation.
const navigationMock = `
import { useSyncExternalStore } from "react";
let params = {}, search = new URLSearchParams(), pathname = "/templates/ecommerce";
const listeners = new Set();
export const history = [];
export const push = input => {
  const [route, query] = input.split("?");
  history.push(input);
  pathname = route;
  search = new URLSearchParams(query);
  listeners.forEach(listener => listener());
};
export const setParams = next => { params = next; };
export const usePath = () => useSyncExternalStore(listener => (listeners.add(listener), () => listeners.delete(listener)), () => pathname);
const router = { push, replace: push, back() {}, forward() {}, refresh() {}, prefetch() {} };
export const useParams = () => params, useRouter = () => router, useSearchParams = () => search, usePathname = () => pathname;
export const useSelectedLayoutSegment = () => null, useSelectedLayoutSegments = () => [];
export const notFound = () => { throw new Error("notFound() for " + pathname); };
export const redirect = push, permanentRedirect = push;
`;

const routeKeys = Object.keys(routes);
const entry = [
  `import { createElement } from "react";`,
  `import { usePath, setParams } from "next/navigation";`,
  `import { ShopRecordsProvider, useShopRecords } from "${shop}/_shop-records";`,
  `export { act } from "react";`,
  `export { setup, click, flush, press } from "./core/test/helpers/dom";`,
  `export { agentControls } from "./core/src/lib/agent-control";`,
  `export { push, history } from "next/navigation";`,
  ...routeKeys.map((key, index) => `import Route${index} from "${shop}/${routes[key]}";`),
  `const table = [${routeKeys.map((key, index) => `[${JSON.stringify(key)}, Route${index}]`).join(", ")}];`,
  `export const records = { current: null };`,
  `function Probe() { records.current = useShopRecords(); return null; }`,
  `function Router() {`,
  `  const parts = usePath().replace(/^\\/templates\\/ecommerce\\/?/, "").split("/");`,
  `  for (const [pattern, Page] of table) {`,
  `    const segments = pattern.split("/"), found = {};`,
  `    if (segments.length !== parts.length) continue;`,
  `    if (!segments.every((segment, i) => segment === ":id" ? (found.id = decodeURIComponent(parts[i]), true) : segment === parts[i])) continue;`,
  `    setParams(found);`,
  `    return createElement(Page, { key: parts.join("/") });`,
  `  }`,
  `  return createElement("p", null, "No route for " + parts.join("/"));`,
  `}`,
  `export const App = () => createElement(ShopRecordsProvider, null, createElement(Probe), createElement(Router));`,
].join("\n");

// Kept under core/ so externals resolve to the same react, Base UI and jsdom copies as core's own tests.
const tmpRoot = path.join(root, "core/tmp");
const createdTmpRoot = !fs.existsSync(tmpRoot);
fs.mkdirSync(tmpRoot, { recursive: true });
const buildDir = fs.mkdtempSync(path.join(tmpRoot, "shop-create-"));
test.after(() => {
  fs.rmSync(buildDir, { recursive: true, force: true });
  if (createdTmpRoot && !fs.readdirSync(tmpRoot).length) fs.rmdirSync(tmpRoot);
});
const outfile = path.join(buildDir, "shop-create.cjs");

await esbuild.build({
  stdin: { contents: entry, resolveDir: root, sourcefile: "shop-create-entry.ts", loader: "ts" },
  bundle: true, platform: "node", format: "cjs", target: "node22", outfile, logLevel: "error",
  plugins: [{
    name: "shop-create-environment",
    setup(build) {
      build.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "next/navigation", namespace: "mock" }));
      build.onLoad({ filter: /.*/, namespace: "mock" }, () => ({ contents: navigationMock, loader: "js", resolveDir: root }));
      build.onResolve({ filter: /^(?:react|react-dom|jsdom|motion|next|@base-ui\/[^/]+)(?:\/.*)?$/ }, args => ({ path: args.path, external: true }));
    },
  }],
});
const { act, setup, click, flush, press, push, history, records, App } = require(outfile);

const BASE = "/templates/ecommerce";
const text = node => node.textContent.replace(/\s+/g, " ").trim();
const page = () => text(document.body);
const path_ = () => history.at(-1);

async function mount(start) {
  const env = setup();
  Object.assign(globalThis, {
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
  window.HTMLElement.prototype.scrollTo = () => {};
  window.scrollTo = () => {};
  history.length = 0;
  push(`${BASE}/${start}`);
  await act(async () => env.root.render(App()));
  await flush();
  return env;
}

async function go(route) {
  await act(async () => push(route.startsWith("/") ? route : `${BASE}/${route}`));
  await flush();
}

// A control is found through the <label> naming it, the way a user reads the form; "Section › Label"
// narrows to the panel under that heading when a label repeats.
function control(name) {
  const [section, label] = name.includes(" › ") ? name.split(" › ") : [undefined, name];
  const heading = section && [...document.querySelectorAll("h3")].find(node => text(node) === section);
  assert.ok(!section || heading, `no "${section}" section`);
  const labels = [...(heading?.parentElement ?? document).querySelectorAll("label")]
    .filter(node => text(node).replace(/\s*\*$/, "") === label);
  assert.equal(labels.length, 1, `one field labelled "${name}", found ${labels.length}`);
  const [node] = labels;
  const target = node.htmlFor ? document.getElementById(node.htmlFor) : node.querySelector("input,textarea,[role=combobox]");
  const found = target?.matches("input,textarea,[role=combobox]") ? target
    : (target ?? node.parentElement).querySelector("input,textarea,[role=combobox]");
  assert.ok(found, `no control for "${name}"`);
  return found;
}

async function fill(label, value) {
  const input = control(label);
  await act(async () => {
    input.focus();
    const proto = input instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement : window.HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(input, value);
    input.dispatchEvent(new window.InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
  });
  await flush();
}

async function choose(label, optionLabel) {
  const trigger = control(label);
  assert.equal(trigger.getAttribute("role"), "combobox", `"${label}" is not a select`);
  trigger.focus();
  await press(trigger, "ArrowDown");
  const option = [...document.querySelectorAll("[role=option]")].find(node => text(node) === optionLabel);
  assert.ok(option, `"${label}" has no option "${optionLabel}"`);
  await click(option);
  assert.ok(text(trigger).includes(optionLabel), `"${label}" shows "${text(trigger)}" after choosing "${optionLabel}"`);
}

function button(name) {
  const found = [...document.querySelectorAll("button")].filter(node => text(node) === name || node.getAttribute("aria-label") === name);
  assert.ok(found.length, `no "${name}" button`);
  return found.at(-1);
}
const dialogOpen = () => [...document.querySelectorAll("button")].some(node => text(node) === "Yes, Save");

function errorText(label) {
  let scope = control(label);
  for (let depth = 0; scope && depth < 6; depth++, scope = scope.parentElement) {
    if ([...scope.querySelectorAll("label")].length > 1) break;
    const message = scope.querySelector("[role=alert],[id$=-error],[aria-live]");
    if (message && text(message)) return text(message);
  }
  const described = control(label).getAttribute("aria-describedby");
  return described?.split(/\s+/).map(id => document.getElementById(id)).filter(Boolean).map(text).join(" ") ?? "";
}

function assertErrors(fields) {
  for (const [label, pattern] of Object.entries(fields)) {
    assert.match(page(), pattern, `"${label}" should explain ${pattern}`);
    assert.ok(control(label).getAttribute("aria-invalid") === "true" || errorText(label),
      `"${label}" is not marked invalid`);
  }
}

const rowsWith = needle => [...document.querySelectorAll("tr[data-row-key]")].filter(row => text(row).includes(needle));

async function rowFor(needle) {
  const rows = rowsWith(needle);
  assert.equal(rows.length, 1, `exactly one list row for "${needle}" on page 1, found ${rows.length}`);
  return rows[0];
}

async function saveAndConfirm() {
  await click(button("Save"));
  assert.ok(dialogOpen(), "Save on a valid form opens the confirmation");
  await click(button("Don't Save"));
  assert.ok(!dialogOpen(), "Don't Save closes the confirmation");
  await click(button("Save"));
  await click(button("Yes, Save"));
}

test("orders/new validates, cancels and saves quantity x price in cents", async t => {
  const env = await mount("orders/new");
  try {
    const before = records.current.orderList.slice();
    await click(button("Save"));
    assert.ok(!dialogOpen(), "invalid order must not reach the confirmation");
    assert.match(page(), /7 fields need attention/);
    assertErrors({
      "Product Name": /Enter a product name/, "Price": /Enter a price above \$0/, "Customer Name": /Enter the customer's name/,
      "Email": /Enter the customer's email/, "Shipping Address": /Enter a shipping address/,
      "Payment Method": /Select a payment method/, "Shipping Method": /Select a shipping method/,
    });

    await fill("Price", "12.345");
    await fill("Quantity", "0");
    await fill("Email", "not-an-email");
    await fill("Phone Number", "12");
    await click(button("Save"));
    assertErrors({
      "Price": /up to two decimal places/, "Quantity": /whole number of 1 or more/,
      "Email": /valid email address/, "Phone Number": /valid phone number/,
    });

    await fill("Product Name", "  Field Notebook  ");
    await fill("Description", "Dot grid, 120 pages");
    await choose("Category", "Accessories");
    await fill("Price", "$1,234.56");
    await fill("Quantity", "3");
    assert.match(page(), /Order Total\s*\$3,703\.68/, "preview total is 3 x $1,234.56 computed in cents");
    await fill("Customer Name", "Ada Field");
    await fill("Email", "ada@example.com");
    await fill("Phone Number", "+1 (555) 010-2030");
    await fill("Shipping Address", "1 Long Road\nSpringfield");
    await choose("Payment Method", "Bank Transfer");
    await choose("Shipping Method", "Same Day");
    assert.doesNotMatch(page(), /need attention/, "fixing fields clears the error summary");

    await click(button("Cancel"));
    assert.equal(path_(), `${BASE}/orders`, "Cancel returns to the order list");
    assert.deepEqual(records.current.orderList, before, "Cancel does not create an order");

    await go("orders/new");
    assert.equal(control("Product Name").value, "", "reopening the form starts empty");
    await fill("Product Name", "Field Notebook");
    await choose("Category", "Accessories");
    await fill("Price", "$1,234.56");
    await fill("Quantity", "3");
    await fill("Customer Name", "Ada Field");
    await fill("Email", "ada@example.com");
    await fill("Phone Number", "+1 (555) 010-2030");
    await fill("Shipping Address", "1 Long Road");
    await choose("Payment Method", "Bank Transfer");
    await choose("Shipping Method", "Same Day");
    await saveAndConfirm();

    assert.equal(path_(), `${BASE}/orders`, "confirming returns to the order list");
    const list = records.current.orderList;
    assert.equal(list.length, before.length + 1, "exactly one order is created");
    const order = list.find(item => !before.some(old => old.id === item.id));
    assert.ok(order, "the new order has an ID not used by existing orders");
    assert.deepEqual(
      { product: order.product, customer: order.customer, email: order.email, total: order.total, unitPrice: order.unitPrice,
        quantity: order.quantity, payment: order.payment, shippingMethod: order.shippingMethod, status: order.status,
        phone: order.phone, shippingAddress: order.shippingAddress, category: order.category },
      { product: "Field Notebook", customer: "Ada Field", email: "ada@example.com", total: 3703.68, unitPrice: 1234.56,
        quantity: 3, payment: "Transfer", shippingMethod: "Same Day", status: "processing",
        phone: "+1 (555) 010-2030", shippingAddress: "1 Long Road", category: "Accessories" });

    const row = await rowFor(order.id);
    for (const value of ["Field Notebook", "Ada Field", "ada@example.com", "$3703.68", "Transfer", "Processing"]) {
      assert.ok(text(row).includes(value), `order row shows ${value}: ${text(row)}`);
    }
    const href = row.querySelector("a[href]")?.getAttribute("href");
    assert.ok(href, "order row links to its detail page");
    await go(href);
    for (const value of [order.id, "Field Notebook", "3 x $1,234.56", "$3,703.68", "Transfer", "Same Day", "+1 (555) 010-2030", "1 Long Road"]) {
      assert.ok(page().includes(value), `order detail shows ${value}`);
    }
    await click(button("View invoice"));
    assert.equal(path_(), href + "/invoice");
    const invoice = document.querySelector("[data-order-invoice]");
    assert.ok(invoice);
    for (const value of [order.id, "Field Notebook", "Ada Field", "ada@example.com", "3 x $1,234.56", "$3,703.68", "1 Long Road", "Transfer", "INV" + href.split("/").at(-1)]) {
      assert.ok(text(invoice).includes(value), `invoice shows ${value}: ${text(invoice)}`);
    }
    await click(button("Back to order " + order.id));
    assert.equal(path_(), href);
    assert.ok(page().includes("Field Notebook"));
    // A fresh provider loses local demo orders. Its stale invoice must not resolve to another row.
    await act(async () => env.root.render(null));
    push(BASE + "/orders");
    await act(async () => env.root.render(App()));
    await flush();
    assert.equal(records.current.orderList.some(row => row.id === order.id), false);
    await assert.rejects(go(href + "/invoice"), { message: "notFound() for " + href + "/invoice" });
    assert.equal(document.querySelector("[data-order-invoice]"), null);
    assert.ok(!page().includes("Field Notebook"));
    t.diagnostic(`created ${order.id}: 3 x $1,234.56 = $3,703.68 via ${href}`);
  } finally { await env.cleanup(); }
});

test("orders/new keeps cents exact for small prices", async () => {
  const env = await mount("orders/new");
  try {
    await fill("Product Name", "Sticker");
    await fill("Price", "0.10");
    await fill("Quantity", "3");
    assert.match(page(), /Order Total\s*\$0\.30/);
    await fill("Customer Name", "Bo");
    await fill("Email", "bo@example.com");
    await fill("Shipping Address", "2 Short Lane");
    await choose("Payment Method", "Paypal");
    await choose("Shipping Method", "Regular");
    await click(button("Save"));
    await click(button("Yes, Save"));
    const order = records.current.orderList[0];
    assert.equal(order.product, "Sticker");
    assert.equal(order.total, 0.3, "0.10 x 3 is stored as 0.3, not 0.30000000000000004");
    assert.equal(order.phone, undefined, "a blank phone is stored as not provided");
    assert.ok(text(await rowFor(order.id)).includes("$0.30"));
  } finally { await env.cleanup(); }
});

test("categories/new validates, cancels, saves, then opens and edits by the new id", async t => {
  const env = await mount("categories/new");
  try {
    const before = records.current.categoryList.slice();
    await click(button("Save"));
    assert.ok(!dialogOpen(), "an empty name must not reach the confirmation");
    assertErrors({ "Category Name": /Enter a category name/ });
    assert.equal(document.activeElement, control("Category Name"), "focus moves to the invalid name");

    await fill("Category Name", `  ${before[1].name.toUpperCase()} `);
    await click(button("Save"));
    assertErrors({ "Category Name": /already exists/ });

    await fill("Category Name", "Stationery");
    await click(button("Cancel"));
    assert.equal(path_(), `${BASE}/categories`);
    assert.deepEqual(records.current.categoryList, before, "Cancel does not create a category");

    await go("categories/new");
    await fill("Category Name", "  Stationery ");
    await fill("Description", " Pens and paper ");
    await saveAndConfirm();
    assert.equal(path_(), `${BASE}/categories`);

    const list = records.current.categoryList;
    assert.equal(list.length, before.length + 1);
    const created = list.find(item => !before.some(old => old.id === item.id));
    assert.ok(created && typeof created.id === "string" && created.id, "the new category has an unused, non-empty ID");
    assert.deepEqual({ name: created.name, description: created.description, sales: created.sales, stock: created.stock },
      { name: "Stationery", description: "Pens and paper", sales: "0", stock: "0" });

    const row = await rowFor("Stationery");
    assert.equal(row.getAttribute("data-row-key"), created.id, "list row is keyed by the record ID");
    const opener = [...row.querySelectorAll(".cursor-pointer")].find(node => text(node).includes("Stationery"));
    assert.ok(opener, "category row has a clickable name");
    await click(opener);
    assert.equal(decodeURIComponent(path_()), `${BASE}/categories/${created.id}`, "clicking the row opens the new category");
    assert.ok(page().includes("Stationery"), "category detail shows the new record");

    await go(`categories/${encodeURIComponent(created.id)}/edit`);
    assert.equal(control("Category Name").value, "Stationery", "edit form is prefilled from the new record");
    await fill("Category Name", "Stationery & Paper");
    await click(button("Save"));
    await click(button("Yes, Save"));
    assert.ok(page().includes("Stationery & Paper"), "edit saves into the new record");
    assert.equal(records.current.categoryList.find(item => item.id === created.id)?.name, "Stationery & Paper");
    assert.equal(records.current.categoryList.length, before.length + 1, "editing does not duplicate the record");
    t.diagnostic(`created category id ${JSON.stringify(created.id)}`);
  } finally { await env.cleanup(); }
});

test("products/new validates, cancels, saves, then opens and edits by the new id", async t => {
  const env = await mount("products/new");
  try {
    const before = records.current.productList.slice();
    const category = records.current.categoryList[2];
    await click(button("Save"));
    assert.ok(!dialogOpen(), "an empty product must not reach the confirmation");
    assertErrors({
      "Product Name": /Enter a product name/, "Base Price": /non-negative price/, "SKU": /Enter a SKU/,
      "Inventory › Quantity": /whole number of 0 or more/, "Product Category": /Select a product category/,
    });
    assert.equal(document.activeElement, control("Product Name"), "focus moves to the first invalid field");

    await fill("Product Name", "Desk Lamp");
    await fill("Base Price", "49.999");
    await fill("SKU", ` ${before[0].sku} `);
    await fill("Inventory › Quantity", "2.5");
    await fill("Discount Percentage (%)", "150");
    await click(button("Save"));
    assertErrors({
      "Base Price": /up to two decimal places/, "SKU": /SKU already exists/,
      "Inventory › Quantity": /whole number/, "Discount Percentage (%)": /percentage from 0 to 100/,
    });

    await click(button("Cancel"));
    assert.equal(path_(), `${BASE}/products`);
    assert.deepEqual(records.current.productList, before, "Cancel does not create a product");

    await go("products/new");
    await fill("Product Name", " Desk Lamp ");
    await fill("Base Price", "49.95");
    await fill("SKU", "LAMP-001");
    await fill("Inventory › Quantity", "12");
    await fill("Discount Percentage (%)", "10");
    await choose("Product Category", category.name);
    await choose("Product Status", "Published");
    await saveAndConfirm();
    assert.equal(path_(), `${BASE}/products`);

    const list = records.current.productList;
    assert.equal(list.length, before.length + 1);
    const created = list.find(item => !before.some(old => old.id === item.id));
    assert.ok(created && typeof created.id === "string" && created.id, "the new product has an unused, non-empty ID");
    assert.deepEqual(
      { name: created.name, sku: created.sku, price: created.price, stock: created.stock, category: created.category, status: created.status },
      { name: "Desk Lamp", sku: "LAMP-001", price: 49.95, stock: 12, category: category.name, status: "published" });

    const row = await rowFor("LAMP-001");
    assert.equal(row.getAttribute("data-row-key"), created.id, "list row is keyed by the record ID");
    for (const value of ["Desk Lamp", category.name, "12", "49.95"]) assert.ok(text(row).includes(value), `product row shows ${value}: ${text(row)}`);
    const href = row.querySelector("a[href]")?.getAttribute("href");
    assert.ok(href?.endsWith(`/products/${created.id}`) || href?.endsWith(`/products/${encodeURIComponent(created.id)}`),
      `product row links to its own ID, got ${href}`);
    await go(href);
    for (const value of ["Desk Lamp", "LAMP-001", category.name]) assert.ok(page().includes(value), `product detail shows ${value}`);

    await go(`${href}/edit`);
    assert.equal(control("Product Name").value, "Desk Lamp", "edit form is prefilled from the new record");
    await fill("Product Name", "Desk Lamp Pro");
    await click(button("Save"));
    await click(button("Yes, Save"));
    assert.equal(path_(), `${BASE}/products`);
    assert.equal(records.current.productList.find(item => item.id === created.id)?.name, "Desk Lamp Pro");
    assert.equal(records.current.productList.length, before.length + 1, "editing does not duplicate the record");
    assert.ok(text(await rowFor("LAMP-001")).includes("Desk Lamp Pro"));
    t.diagnostic(`created product id ${JSON.stringify(created.id)}`);
  } finally { await env.cleanup(); }
});

test("new forms show no Chinese copy in the English templates", async () => {
  const leaks = [];
  for (const route of ["orders/new", "products/new", "categories/new"]) {
    const env = await mount(route);
    try {
      const walker = document.createTreeWalker(document.body, window.NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (/[㐀-鿿]/.test(node.data)) leaks.push(`${route}: "${node.data.trim()}"`);
      }
    } finally { await env.cleanup(); }
  }
  assert.deepEqual(leaks, []);
});

test("category stock follows confirmed inventory changes across list, detail and edit", async t => {
  const env = await mount("categories");
  t.after(env.cleanup);
  const stock = async () => text((await rowFor("Watch")).querySelector('[data-col-key="stock"]'));
  assert.equal(await stock(), "252");
  const before = records.current.productList.slice();
  await go("products/2/edit");
  await fill("Quantity", "300");
  await click(button("Cancel"));
  assert.deepEqual(records.current.productList, before);
  await go("products/2/edit");
  assert.equal(control("Quantity").value, "204");
  await fill("Quantity", "300");
  await saveAndConfirm();
  assert.equal(path_(), `${BASE}/products`);
  assert.equal(records.current.productList[1].stock, 300);
  assert.deepEqual(records.current.productList[2], before[2]);
  await go("categories");
  assert.equal(await stock(), "348");
  await go("categories/2");
  assert.match(page(), /Stock across products\s*348/);
});

test("deleting and recreating a category keeps its old products unassigned", async t => {
  const env = await mount("categories");
  t.after(env.cleanup);
  const before = records.current.productList.slice();
  await click(button("Delete Watch"));
  await click(button("Cancel"));
  assert.deepEqual(records.current.productList, before);
  await click(button("Delete Watch"));
  await click(button("Delete"));
  assert.deepEqual(records.current.productList, before.map(item => item.category === "Watch" ? { ...item, category: "" } : item));
  await go("categories/new");
  await fill("Category Name", "Watch");
  await saveAndConfirm();
  const replacement = records.current.categoryList.find(item => item.name === "Watch");
  assert.notEqual(replacement.id, "2");
  assert.equal(replacement.stock, "0");
  await go(`categories/${replacement.id}`);
  assert.match(page(), /No products are assigned/);
  await go("products/2");
  assert.match(page(), /Unassigned/);
});

test("renaming Watch validates uniqueness and updates only its two products after confirmation", async t => {
  const env = await mount("categories/2/edit");
  t.after(env.cleanup);
  const { productList, categoryList } = records.current;
  await fill("Category Name", "  AUDIO  ");
  await click(button("Save"));
  assertErrors({ "Category Name": /already exists/ });
  assert.ok(!dialogOpen());
  await fill("Category Name", "Wristwear");
  await click(button("Save"));
  assert.match(page(), /2 products in this category/);
  await click(button("Don't Save"));
  assert.deepEqual(records.current.productList, productList);
  assert.deepEqual(records.current.categoryList, categoryList);
  await click(button("Save"));
  await click(button("Yes, Save"));
  assert.equal(path_(), `${BASE}/categories/2`);
  assert.deepEqual(records.current.productList, productList.map(row =>
    ["2", "3"].includes(row.id) ? { ...row, category: "Wristwear" } : row));
  assert.deepEqual(records.current.categoryList, categoryList.map(row =>
    row.id === "2" ? { ...row, name: "Wristwear" } : row));
  await go("categories/2/edit");
  assert.equal(control("Category Name").value, "Wristwear");
});

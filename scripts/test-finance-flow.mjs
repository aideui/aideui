import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";

await import("../core/test/setup/dom-globals.cjs");
const coreRequire = createRequire(path.resolve("core/package.json"));
const { build } = coreRequire("esbuild");

const stem = "/templates/finance-template/invoices";
const pages = "src/app/templates/finance-template/invoices";
const seeded = [
  ["inv302012-lisa-greg", "Lisa Greg", "$1,200.00"],
  ["inv302012-mohammad-karim", "Mohammad Karim", "$120.00"],
  ["inv302012-john-bushmill", "John Bushmill", "$2,500.00"],
  ["inv302012-josh-adam", "Josh Adam", "$150.00"],
  ["inv302012-linda-blair", "Linda Blair", "$88.00"],
  ["inv302012-laura-prichet", "Laura Prichet", "$3,500.00"],
  ["inv302012-sin-tae", "Sin Tae", "$50,250.00"],
  ["inv302012-david-holland", "David Holland", "$10,200.00"],
  ["inv302012-bryan-adam", "Bryan Adam", "$100.00"],
  ["inv302012-tracy-williams", "Tracy Williams", "$175.00"],
];

// Real pages and AideUI components; only next/navigation is replaced by an in-memory router.
const navigationStub = `
  let url = "${stem}"; const listeners = new Set();
  const go = (next) => { url = next; listeners.forEach((notify) => notify()); };
  export const nav = { subscribe: (notify) => (listeners.add(notify), () => listeners.delete(notify)), get: () => url, go };
  const parsed = () => new URL(url, "http://localhost");
  const router = { push: go, replace: go, back: () => go("${stem}"), refresh() {}, prefetch() {} };
  export const useRouter = () => router;
  export const usePathname = () => parsed().pathname;
  export const useSearchParams = () => parsed().searchParams;
  export const useParams = () => ({ id: parsed().pathname.split("/").pop() });
  export const notFound = () => { throw new Error("notFound"); };
`;
const entry = `
  import { useSyncExternalStore } from "react";
  import { nav } from "next/navigation";
  import List from "./${pages}/page";
  import Detail from "./${pages}/[id]/page";
  import Form from "./${pages}/new/page";
  export { nav };
  export { parseCents, computeInvoiceTotals, seedInvoiceRecords } from "./${pages}/../_data";
  export { saveInvoiceRecord, getInvoiceRecord, invoiceCsv } from "./${pages}/_invoice-store";
  export * from "./core/test/helpers/dom";
  export function App() {
    const url = useSyncExternalStore(nav.subscribe, nav.get);
    const pathname = url.split("?")[0];
    return pathname === "${stem}" ? <List /> : pathname === "${stem}/new" ? <Form /> : <Detail />;
  }
`;
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: path.resolve("."), sourcefile: "finance-flow-entry.tsx", loader: "tsx" },
  bundle: true, write: false, jsx: "automatic", tsconfig: path.resolve("tsconfig.json"), platform: "node", format: "cjs", target: "node22", logLevel: "error",
  external: ["react", "react-dom", "jsdom", "@base-ui/*", "motion", "next/*"],
  plugins: [{
    name: "next-navigation-stub",
    setup: (api) => {
      api.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "next/navigation", namespace: "nav-stub" }));
      api.onLoad({ filter: /.*/, namespace: "nav-stub" }, () => ({ contents: navigationStub, loader: "js" }));
    },
  }],
});
const bundle = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(coreRequire, bundle, bundle.exports);
const { App, nav, setup, click, type, flush, parseCents, computeInvoiceTotals, seedInvoiceRecords, saveInvoiceRecord, getInvoiceRecord, invoiceCsv } = bundle.exports;
const { act, createElement } = coreRequire("react");

const env = setup();
Object.assign(globalThis, { localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location });
window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
await act(async () => env.root.render(createElement(App)));
test.after(() => env.cleanup());

const text = () => document.body.textContent;
const path_ = () => nav.get().split("?")[0];
const query = () => new URL(nav.get(), "http://localhost").searchParams;
const button = (label, scope = document) => [...scope.querySelectorAll("button")].find((node) => node.textContent === label || node.getAttribute("aria-label") === label);
const downloadOf = (name) => button(`Download invoice for ${name}`);
const rowOf = (name) => downloadOf(name)?.closest("tr");
const goto = async (url) => { await act(async () => nav.go(url)); await flush(); };
const field = (label) => {
  let node = [...document.querySelectorAll("*")].find((candidate) => !candidate.children.length && candidate.textContent === label);
  while (node && !node.querySelector("input")) node = node.parentElement;
  return node?.querySelector("input");
};

// Opens the row's view action (first CellActions button, next to the download button) via real pagination.
async function openFromList(name) {
  await goto(`${stem}/unmount-list`);
  await goto(stem);
  if (!downloadOf(name)) await click(button("Next page"));
  assert.ok(downloadOf(name), `${name} is listed`);
  await click(rowOf(name).querySelectorAll('td[data-col-key="actions"] button')[1]);
}

test("list paginates 10 seeded invoices by 5 with amounts", async () => {
  await goto(stem);
  for (const [, name, amount] of seeded.slice(0, 5)) assert.ok(rowOf(name)?.textContent.includes(amount), `${name} ${amount}`);
  assert.equal(downloadOf(seeded[5][1]), undefined);
  await click(button("Next page"));
  for (const [, name, amount] of seeded.slice(5)) assert.ok(rowOf(name)?.textContent.includes(amount), `${name} ${amount}`);
});

test("every seeded invoice opens in detail and prefills edit", async () => {
  for (const [id, name, amount] of seeded) {
    await openFromList(name);
    assert.equal(path_(), `${stem}/${id}`);
    const original = seedInvoiceRecords.find((record) => record.id === id);
    assert.ok(text().includes(name) && text().includes(`Total${amount}`) && text().includes(`Amount${amount}`), `detail ${name}`);
    for (const item of original.lineItems) assert.ok(text().includes(item.description));
    await click(button("Edit Invoice"));
    assert.equal(path_(), `${stem}/new`);
    assert.equal(query().get("id"), id);
    assert.equal(field("Invoice ID").value, "INV302012");
    assert.equal(field("Invoice Date").value, original.invoiceDate);
    assert.equal(field("Due Date").value, original.dueDate);
    assert.equal(field("Tax Rate (%)").value, (original.taxRateBasisPoints / 100).toFixed(2));
    assert.equal(field("Discount ($)").value, (original.discountCents / 100).toFixed(2));
    for (const item of original.lineItems) assert.ok(text().includes(item.description));
    assert.ok(text().includes(name) && text().includes(`Total${amount}`), `edit prefill ${name}`);
  }
});

test("invalid detail and edit URLs do not expose another invoice", async () => {
  for (const url of [`${stem}/invalid-id`, `${stem}/new?mode=edit&id=invalid-id`, `${stem}/new?mode=edit`, `${stem}/new?mode=edit&id=${seeded[0][0]}&id=${seeded[1][0]}`, `${stem}/new?id=invalid-id`]) {
    await goto(url);
    assert.ok(!text().includes("Lisa Greg") && !button("Edit Invoice") && !button("Save Invoice"), url);
  }
});

test("cancel leaves the invoice unchanged", async () => {
  await goto(`${stem}/new?mode=edit&id=${seeded[1][0]}`);
  await type(field("Invoice ID"), "INV999999");
  await click(button("Cancel"));
  assert.equal(path_(), `${stem}/${seeded[1][0]}`);
  assert.ok(text().includes("INV302012") && !text().includes("INV999999"));
});

test("confirmed save changes only the target invoice", async () => {
  const [id, name] = seeded[2];
  await goto(`${stem}/new?mode=edit&id=${id}`);
  await type(field("Invoice ID"), "INV777777");
  await type(field("Discount ($)"), "0.01");
  await click(button("Save Invoice"));
  await click(button("Don't Save"));
  assert.equal(getInvoiceRecord(id).invoiceNumber, "INV302012");
  assert.equal(getInvoiceRecord(id).discountCents, 0);
  await click(button("Save Invoice"));
  await click(button("Yes, Save"));
  assert.equal(path_(), `${stem}/${id}`);
  assert.ok(text().includes("INV777777") && text().includes(name) && text().includes("Total$2,499.99"));
  for (const original of seedInvoiceRecords.filter((record) => record.id !== id)) assert.deepEqual(getInvoiceRecord(original.id), original);
  await goto(stem);
  assert.ok(rowOf(name).textContent.includes("INV777777"));
  assert.ok(rowOf(name).textContent.includes("$2,499.99"));
  assert.equal(text().split("INV777777").length - 1, 1);
  assert.equal(text().split("INV302012").length - 1, 4);
  await click(button("Next page"));
  assert.equal(text().split("INV302012").length - 1, 5);
});

test("filled create form adds one new invoice and keeps the seeded ones", async () => {
  await goto(`${stem}/new?mode=filled`);
  await click(button("Save Invoice"));
  await click(button("Yes, Save"));
  assert.match(path_(), new RegExp(`^${stem}/inv302022-`));
  assert.ok(text().includes("Lisa Greg") && text().includes("INV302022"));
  const id = path_().split("/").at(-1);
  assert.ok(getInvoiceRecord(id));
  const fresh = { exports: {} };
  new Function("require", "module", "exports", outputFiles[0].text)(coreRequire, fresh, fresh.exports);
  assert.equal(fresh.exports.getInvoiceRecord(id), undefined);
  assert.deepEqual(fresh.exports.getInvoiceRecord(seedInvoiceRecords[0].id), seedInvoiceRecords[0]);
  await goto(stem);
  assert.equal(text().split("INV302022").length - 1, 1);
  assert.ok(downloadOf("Lisa Greg"));
  await click(button("Next page"));
  await click(button("Next page"));
  assert.ok(downloadOf(seeded[9][1]), "last seeded invoice moved to page 3");
});

test("totals round tax once at invoice level and reject unsafe amounts", () => {
  assert.equal(parseCents("$1,234.56"), 123456);
  for (const value of ["", "-1", "2.003", "1,00", "1e3", "90071992547409.92"]) assert.equal(parseCents(value), null, value);
  const record = { lineItems: [{ unitPriceCents: 5, quantity: 3 }], taxRateBasisPoints: 1000, discountCents: 1 };
  assert.deepEqual(computeInvoiceTotals(record), { subtotalCents: 15, taxCents: 2, discountCents: 1, totalCents: 16 });
  assert.throws(() => computeInvoiceTotals({ ...record, lineItems: [{ unitPriceCents: Number.MAX_SAFE_INTEGER, quantity: 2 }] }), RangeError);
});

test("invalid changes cannot replace an invoice or create a missing record", () => {
  const original = seedInvoiceRecords[0];
  for (const fields of [
    { id: "missing" }, { customerId: "unknown" }, { dueDate: "2023-01-01" }, { invoiceDate: "2023-02-29" },
    { discountCents: 130000 }, { taxRateBasisPoints: 10001 }, { lineItems: [] },
    { lineItems: [original.lineItems[0], original.lineItems[0]] },
  ]) assert.equal(saveInvoiceRecord({ ...original, ...fields }, "update"), false);
  assert.deepEqual(getInvoiceRecord(original.id), original);
  assert.equal(getInvoiceRecord("missing"), undefined);
  assert.ok(invoiceCsv(original).includes('Total,"$1,200.00"'));
});

test("deletion requires a specific target, cancel preserves it and a deleted deep link stays empty", async () => {
  const [id, name] = seeded[1];
  const neighbor = getInvoiceRecord(seeded[0][0]);
  await goto(`${stem}/${id}`);
  for (const url of ["?dialog=delete", "?dialog=invoice-delete&id=missing", `?dialog=delete&id=${id}&id=missing`]) {
    await goto(stem + url);
    assert.ok(!text().includes("Delete Invoice?"));
  }
  await goto(stem);
  const remove = () => button("Delete", rowOf(name));
  await click(remove());
  assert.ok(text().includes(`for ${name}?`));
  await click(button("Cancel"));
  assert.ok(getInvoiceRecord(id));
  await click(remove());
  await click(button("Delete", document.querySelector('[role="dialog"]')));
  assert.equal(getInvoiceRecord(id), undefined);
  assert.deepEqual(getInvoiceRecord(neighbor.id), neighbor);
  await goto(`${stem}/${id}`);
  assert.ok(!button("Edit Invoice") && !text().includes(name));
});

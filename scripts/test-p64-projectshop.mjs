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

  `export { push, currentRoute } from "next/navigation";`,

  ...Object.entries({
    home: "project-template/page", overview: "project-template/overview/page",
    project: "project-template/projects/[id]/page", task: "project-template/tasks/[id]/page",
    clients: "project-template/clients/[id]/page", members: "project-template/members/[id]/page",
    orders: "(dashboard)/ecommerce/orders/page",
    products: "(dashboard)/ecommerce/products/page",
    customers: "(dashboard)/ecommerce/customers/[id]/_content",
    sellers: "(dashboard)/ecommerce/sellers/[id]/_content",
  }).map(([key, file]) => `export { default as ${key} } from "./src/app/templates/${file}";`),
  `export { useProjectRecords, deleteProject } from "./src/app/templates/project-template/_records";`,
  `export { ShopRecordsProvider as Wrapper, useShopRecords } from "./${shopRecords.replace(/\.tsx$/, "")}";`,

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
const { act, createElement, setup, click, flush, type, push, Wrapper, currentRoute } = runtime;

const findButton = pattern => [...document.querySelectorAll("button,[role=tab]")].find(node => pattern.test(node.textContent.trim()));

async function mount(t, page, id) {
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
  const render = async (key, record) => {
    push("/templates/" + key + "/" + record);
    await act(async () => env.root.render(createElement(Wrapper, null, createElement(runtime[key]))));
    await flush();
  };
  await render(page, id);
  return render;
}

const field = placeholder => document.querySelector(`input[placeholder="${placeholder}"]`);
const label = name => document.querySelector(`[aria-label="${name}"]`);
const text = () => document.body.textContent;
const button = async pattern => {
  const target = findButton(pattern);
  assert.ok(target, `missing ${pattern} in ${text().slice(-280)}`);
  await click(target);
};
async function choose(value) {
  const trigger = document.querySelector('[role="dialog"] [role="combobox"], [role="dialog"] [aria-haspopup="listbox"]');
  assert.ok(trigger, document.querySelector('[role="dialog"]')?.innerHTML.slice(-1300));
  await click(trigger);
  const option = [...document.querySelectorAll('[role="option"]')].find(node => node.textContent.trim() === value);
  assert.ok(option, text().slice(-320));
  await click(option);
}

test("project landing redirects and overview validates, cancels, creates and opens a project", async t => {
  runtime.home();
  assert.equal(currentRoute(), "/templates/project-template/projects");
  await mount(t, "overview", "");
  await button(/^New Project$/);
  await button(/^Add Project$/);
  assert.match(text(), /Project Name is required/);
  await type(field("Project Name"), "Discarded project");
  await button(/^Cancel$/);
  await button(/^New Project$/);
  assert.equal(field("Project Name").value, "");
  await type(field("Project Name"), "Quarterly demo");
  await type(field("Due Date"), "22 Oct 2027");
  await type(field("$0.00"), "3890");
  await choose("Target");
  await button(/^Add Project$/);
  await button(/Quarterly demo/);
  assert.match(currentRoute(), /^\/templates\/project-template\/projects\/.+/);
});

test("generic task creation resets a dismissed Done choice and task search recovers", async t => {
  const render = await mount(t, "project", "template");
  await button(/^Task$/);
  await type(field("Search tasks..."), "text-without-matches");
  assert.match(text(), /No tasks match your search/);
  await type(field("Search tasks..."), "");
  await click(label("Add task to Done"));
  await button(/^Cancel$/);
  await click(label("Add task"));
  await type(field("Task Name"), "Task without inherited status");
  await type(field("21 Oct 2022"), "22 Oct 2027");
  await choose("High");
  await button(/^Save$/);
  const task = findButton(/Task without inherited status/);
  assert.ok(task, text().slice(-380));
  assert.match(task.closest("section").textContent, /To Do/);
  await click(task);
  const id = currentRoute().split("/").at(-1);
  await render("task", id);
  assert.match(text(), /Task without inherited status/);
  const checkbox = label("Moodboard");
  await click(checkbox);
  assert.equal(checkbox.getAttribute("aria-checked"), "true");
  await button(/^Edit$/);
  await type(field("Task Name"), "Cancelled change");
  await button(/^Cancel$/);
  assert.doesNotMatch(text(), /Cancelled change/);
});

for (const page of ["customers", "sellers"]) {
  test(`${page} detail: edit, sample search and recovery, order view and removal`, async t => {
    const render = await mount(t, page, "1");
    await button(/^Edit$/);
    const name = document.querySelector('[role=dialog] input');
    const initial = name.value;
    await type(name, "   ");
    assert.equal(findButton(/^Save$/).disabled, true);
    await type(name, "Changed name");
    await button(/^Cancel$/);
    await button(/^Edit$/);
    assert.equal(document.querySelector('[role=dialog] input').value, initial);
    await type(document.querySelector('[role=dialog] input'), "Changed name");
    await button(/^Save/);
    assert.match(text(), /Changed name/);
    await button(/^Orders$/);
    const search = async noun => {
      const input = field("Search " + noun + "...");
      await type(input, "text-without-matches");
      assert.ok(text().includes(`No ${noun} match your search or filters.`), text().slice(-280));
      await type(input, "");
      assert.ok(!text().includes(`No ${noun} match your search or filters.`));
    };
    await search("orders");
    const rows = () => [...document.querySelectorAll('tr[data-row-key]')].map(node => node.dataset.rowKey);
    const [first, second] = rows();
    assert.ok(first && second);
    await click(document.querySelector('button[aria-label^="View "][aria-label$=" order"]'));
    assert.ok(document.querySelector('[role=dialog]'));
    await button(/^Close$/);
    await click(document.querySelector('button[aria-label^="Remove "][aria-label$=" order"]'));
    assert.ok(!rows().includes(first));
    assert.ok(rows().includes(second));
    if (page === "sellers") {
      for (const [tab, noun] of [["Product", "products"], ["Reviews", "reviews"], ["Attachment", "attachments"]]) {
        await button(new RegExp(`^${tab}$`));
        await search(noun);
      }
    } else {
      await button(/^Attachment$/);
      assert.match(text(), /No attachments yet/);
    }
    await render(page, "2");
    assert.doesNotMatch(text(), /Changed name/);
    await render(page, "1");
    assert.match(text(), /Changed name/);
  });
}

for (const page of ["clients", "members"]) {
  test(`${page}: local message and draft survive tab switches but stay on the selected record`, async t => {
    const render = await mount(t, page, "mary");
    await button(/^Chat$/);
    assert.match(text(), /never sent/);
    await type(label("Message"), "Only in this conversation");
    await click(label("Add local message"));
    assert.equal(label("Message").value, "");
    assert.match(text(), /Only in this conversation/);
    await type(label("Message"), "Unsent draft");
    await button(/^Activity$/);
    await button(/^Chat$/);
    assert.equal(label("Message").value, "Unsent draft");
    assert.match(text(), /Only in this conversation/);
    await render(page, "linda");
    await button(/^Chat$/);
    assert.equal(label("Message").value, "");
    assert.doesNotMatch(text(), /Only in this conversation/);
  });
}

test("empty product list disables export and recovers when data returns", async t => {
  let products;
  runtime.inventory = function Inventory() {
    products = runtime.useShopRecords();
    return createElement(runtime.products);
  };
  await mount(t, "inventory", "");
  const seed = products.productList;
  const rows = () => [...document.querySelectorAll("tr[data-row-key]")].map(row => row.dataset.rowKey);
  const initial = rows();
  assert.ok(initial.length > 0);
  await act(async () => products.setProductList([]));
  assert.deepEqual(rows(), []);
  assert.ok(findButton(/^Export$/).disabled);
  await act(async () => products.setProductList(seed));
  assert.deepEqual(rows(), initial);
  assert.ok(!findButton(/^Export$/).disabled);
  await button(/^Add New$/);
  assert.equal(currentRoute(), "/templates/ecommerce/products/new");
});

test("empty overview after removing all projects still offers a fresh start", async t => {
  let projects;
  runtime.summary = function Summary() {
    projects = runtime.useProjectRecords().projects;
    return createElement(runtime.overview);
  };
  await mount(t, "summary", "");
  const ids = projects.map(project => project.id);
  await act(async () => {
    for (const id of ids) assert.equal(runtime.deleteProject(id), undefined);
  });
  assert.match(text(), /No projects yet/);
  await button(/^New Project$/);
  await type(field("Project Name"), "Recovered project");
  await type(field("Due Date"), "22 Oct 2027");
  await type(field("$0.00"), "2000");
  await choose("Target");
  await button(/^Add Project$/);
  assert.doesNotMatch(text(), /No projects yet/);
  assert.deepEqual(projects.map(project => project.name), ["Recovered project"]);
});

for (const page of ["orders", "products"]) {
  test(`${page}: reject reversed ranges and restore rows after an empty price filter`, async t => {
    await mount(t, page, "");
    const rows = () => [...document.querySelectorAll("tr[data-row-key]")].map(row => row.dataset.rowKey);
    const initial = rows();
    assert.ok(initial.length);
    await button(/^Price$/);
    await type(field("No minimum"), "9999999");
    await type(field("No maximum"), "1");
    await button(/^Apply$/);
    assert.match(text(), /Min cannot exceed Max/);
    await type(field("No maximum"), "");
    await button(/^Apply$/);
    assert.deepEqual(rows(), []);
    assert.ok(findButton(/^Export$/).disabled);
    await button(/9999999/);
    await button(/^Reset$/);
    await button(/^Apply$/);
    assert.deepEqual(rows(), initial);
    assert.ok(!findButton(/^Export$/).disabled);
  });
}

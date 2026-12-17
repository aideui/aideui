import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";

await import("../core/test/setup/dom-globals.cjs");
const coreRequire = createRequire(path.resolve("core/package.json"));
const { build } = coreRequire("esbuild");

const stem = "/templates";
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
  import activity from "./src/app/templates/crm-template/activity/page";
  import { useLocalActivities, activityContextKey } from "./src/app/templates/crm-template/_activity-store";
  import { ProtaskActivityDialog } from "./src/app/templates/_shared/protask-actions";
  import { addLocalActivity } from "./src/app/templates/crm-template/_activity-store";
  import actions from "./src/app/templates/micellaneous-template/actions/page";
  import files from "./src/app/templates/micellaneous-template/files/page";
  import wallets from "./src/app/templates/finance-template/wallets/page";
  import cards from "./src/app/templates/finance-template/cards/page";
  import transactions from "./src/app/templates/finance-template/transactions/page";
  export { nav };
  export * from "./core/test/helpers/dom";
  export function App() {
    const url = useSyncExternalStore(nav.subscribe, nav.get);
    const selected = new URL(url, "http://localhost").searchParams;
    const key = activityContextKey(selected.get("entity") ?? "customers", selected.get("record") ?? "one");
    const notes = useLocalActivities(key);
    if (url.includes("/test-activity?")) {
      const close = () => nav.go(url.replace("&compose=1", ""));
      return <><div>{notes.map(note => note.title).join(" ")}</div>
        <ProtaskActivityDialog open={selected.has("compose")} dialogId="add-notes" onClose={close}
          onSubmit={draft => addLocalActivity(key, draft, "Test client")} /></>;
    }
    const Page = {activity, actions, files, wallets, cards, transactions}[url.split("?")[0].split("/").pop()];
    return Page ? <Page /> : null;
  }
`;
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: path.resolve("."), sourcefile: "protask-entry.tsx", loader: "tsx" },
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
const { App, nav, setup, click, type, flush } = bundle.exports;
const { act, createElement } = coreRequire("react");

const env = setup();
Object.assign(globalThis, { localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location });
window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
await act(async () => env.root.render(createElement(App)));
test.after(() => env.cleanup());

const text = () => document.body.textContent;
const button = (label, scope = document) => [...scope.querySelectorAll("button")].find((node) => node.textContent === label || node.getAttribute("aria-label") === label);
const goto = async (url) => { await act(async () => nav.go(url)); await flush(); };
const open = async (page) => {
  await goto(stem);
  await goto(`${stem}/${["actions", "files"].includes(page) ? "micellaneous" : "finance"}-template/${page}`);
};
const rows = () => [...document.querySelectorAll("tr[data-row-key]")];
const row = (id) => document.querySelector(`tr[data-row-key="${id}"]`);
const action = (id, index) => row(id).querySelectorAll('td[data-col-key="actions"] button')[index];
const inputs = () => [...document.querySelectorAll('[role="dialog"] input')];
const confirm = async () => { if (button("Yes, Save")) await click(button("Yes, Save")); };
const dialog = () => document.querySelector('[role="dialog"]');

for (const [page, name, count] of [
  ["actions", "Upload invoice attachment set", 4],
  ["transactions", "Restaurant Bill", 10],
  ["wallets", "New Laptop", 10],
  ["cards", "Restaurant Bill", 10],
]) {
  test(`${page}: second-row edit and deletion preserve other records`, async () => {
    await open(page);
    const [first, second] = rows().map((node) => node.dataset.rowKey);
    const untouched = row(first).textContent;
    const changed = `QA ${page}`;
    assert.ok(row(second).textContent.includes(name));

    await click(action(second, 1));
    assert.equal(inputs()[0].value, name);
    await type(inputs()[0], changed);
    await click(button("Cancel"));
    assert.ok(!text().includes(changed));
    await click(action(second, 1));
    assert.equal(inputs()[0].value, name);
    await type(inputs()[0], " ");
    await click(button("Save Changes"));
    assert.ok(inputs().length > 0, "invalid form stays open");
    await type(inputs()[0], changed);
    await click(button("Save Changes"));
    await confirm();
    assert.ok(!dialog());
    assert.ok(row(second).textContent.includes(changed));
    assert.equal(row(first).textContent, untouched);

    const checkbox = row(second).querySelector('[role="checkbox"],input[type="checkbox"]');
    if (checkbox) {
      await click(checkbox);
      assert.ok(button("Export selected") && !button("Export selected").closest("[inert]"));
    }
    await click(action(second, 2));
    await click(button("Cancel"));
    assert.ok(row(second));
    await click(action(second, 2));
    await click(button("Delete", dialog()));
    assert.ok(!row(second));
    assert.equal(row(first).textContent, untouched);
    assert.ok(text().includes(`from ${count - 1}`));
    assert.ok(!button("Export selected") || button("Export selected").closest("[inert]"));
  });
}

test("file and folder removal targets the chosen tile, and new files are metadata only", async () => {
  await open("files");
  for (const [target, first] of [["New Requirement", "3rd Meeting MOM"], ["Internal Project", "UI/UX Reference"]]) {
    await click(button("Delete " + target));
    assert.ok(dialog().textContent.includes(target));
    await click(button("Cancel"));
    await click(button("Delete " + target));
    await click(button("Delete", dialog()));
    assert.ok(!button("Delete " + target));
    assert.ok(button("Delete " + first));
  }
  await click(button("Add File"));
  assert.ok(button("Add to List").disabled);
  const file = dialog().querySelector('input[type="file"]');
  Object.defineProperty(file, "files", { value: [new window.File(["sample"], "test.pdf")] });
  await act(async () => file.dispatchEvent(new window.Event("change", { bubbles: true })));
  await click(button("Add to List"));
  assert.ok(button("Delete test.pdf"));
});

for (const [page, label, fields] of [
  ["actions", "Add Action", ["Review plan", "Taylor", "12 Dec 2026"]],
  ["wallets", "Add Wallet", ["Travel fund", "45.60", "12 Dec 2027"]],
  ["transactions", "Add Payment", ["New charge", "Demo Shop", "24.92"]],
  ["cards", "Add New Card", ["Demo User", "Demo Type", "4123"]],
]) {
  test(`${page}: creating an item adds it to the current list`, async () => {
    await open(page);
    await click(button(label));
    for (const [i, value] of fields.entries()) await type(inputs()[i], value);
    const submit = [...dialog().querySelectorAll("button")].find((node) => node.textContent === (page === "cards" ? "Add Card" : label));
    await click(submit);
    await confirm();
    assert.ok(!dialog(), dialog()?.textContent);
    assert.ok(text().includes(fields[0]));
  });
}

test("selected card has its own draft and deletion target", async () => {
  await open("cards");
  await click(button("Select card ending 5521"));
  await click(button("Edit Card"));
  assert.equal(inputs()[2].value, "5521");
  await type(inputs()[0], "Canceled update");
  await click(button("Save Changes"));
  await click(button("Don't Save"));
  assert.ok(!text().includes("Canceled update"));
  await click(button("Edit Card"));
  await type(inputs()[0], "QA selected card");
  await click(button("Save Changes"));
  await click(button("Yes, Save"));
  assert.ok(button("Select card ending 5521").textContent.includes("QA selected card"));
  assert.ok(!button("Select card ending 9090").textContent.includes("QA selected card"));
  await click(button("Delete Card"));
  assert.ok(dialog().textContent.includes("5521"));
  await click(button("Delete", dialog()));
  assert.ok(button("Select card ending 9090") && !button("Select card ending 5521"));
});

test("CRM notes validate, respect cancel, isolate customer and lead IDs and appear in the feed", async () => {
  const path = "/test-activity?entity=customers&record=one";
  const draft = async () => {
    await goto(path + "&compose=1");
    const submit = () => [...dialog().querySelectorAll("button")].find(node => node.textContent === "Add Notes");
    await click(submit());
    assert.ok(text().includes("Title is required"));
    await type(inputs()[0], "Check renewal terms");
    await act(async () => {
      const body = dialog().querySelector("textarea");
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value").set.call(body, "Check next month");
      body.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    return submit;
  };
  await draft();
  await click(button("Cancel"));
  assert.ok(!text().includes("Check renewal terms"));
  const save = await draft();
  await click(save());
  assert.ok(text().includes("Check renewal terms"));
  for (const other of [path.replace("one", "two"), path.replace("customers", "leads")]) {
    await goto(other);
    assert.ok(!text().includes("Check renewal terms"));
  }
  await goto("/templates/crm-template/activity");
  assert.ok(text().includes("Check renewal terms"));
  assert.ok(text().includes("Check next month"));
  const search = document.querySelector('input[aria-label="Search activity"]');
  await type(search, "no-activity-found-here");
  assert.ok(text().includes("No matching activity"));
  assert.ok(!text().includes("Export filtered"));
  await type(search, "Check renewal terms");
  assert.ok(text().includes("Check next month"));
  await click(button("Select All"));
  await click(button("Clear All"));
  assert.ok(text().includes("No matching activity"));
  await click(button("Select All"));
  assert.ok(text().includes("Check next month"));
  assert.ok(text().includes("Export filtered"));
});

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
await import("../core/test/setup/dom-globals.cjs");
const React = await import("react");
const { act, createElement, isValidElement } = React;
const { createRoot } = await import("react-dom/client");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const TEMPLATES = path.resolve("src/app/templates");
const route = { id: "" };
const pushes = [];

// Plain props are mirrored into an attribute so labels, titles and back links stay visible; collections are not.
function visibleProps(props) {
  const out = {};
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === "string" || typeof value === "number") out[key] = value;
    else if (value && typeof value === "object" && !Array.isArray(value) && !isValidElement(value)) {
      for (const [inner, innerValue] of Object.entries(value)) if (typeof innerValue === "string") out[`${key}.${inner}`] = innerValue;
    }
  }
  return JSON.stringify(out);
}
const component = name => function Mock({ children, onClick, href, ...props }) {
  const nodes = Object.values(props).filter(value => isValidElement(value) || (Array.isArray(value) && value.some(isValidElement)));
  const tag = href ? "a" : typeof onClick === "function" ? "button" : "div";
  return createElement(tag, { "data-mock": name, "data-props": visibleProps(props), href, onClick }, ...nodes, children);
};
const library = (overrides = {}) => new Proxy(overrides, {
  get(target, name) {
    if (Object.hasOwn(target, name)) return target[name];
    if (name === "__esModule") return true;
    if (typeof name !== "string") return undefined;
    if (name.startsWith("use")) return () => ({ toast() {} });
    if (name === "cn") return (...names) => names.filter(Boolean).join(" ");
    return (target[name] = component(name));
  },
});
const external = {
  react: React,
  "react/jsx-runtime": require("react/jsx-runtime"),
  "next/navigation": {
    useParams: () => ({ id: route.id }),
    useRouter: () => ({ push: url => pushes.push(url), replace: url => pushes.push(url), back() {}, prefetch() {} }),
    usePathname: () => "/", useSearchParams: () => new URLSearchParams(),
  },
  "next/link": { __esModule: true, default: ({ children, href, ...props }) => createElement("a", { href: String(href), "data-props": visibleProps(props) }, children) },
};
// Layout chrome and heavy blocks are mocked; data and any shared not-found helpers load for real.
const mocked = {
  "project-template/_chrome": library(), "project-template/_logos": library(), "project-template/_modals": library(),
  "business/_chrome": library({ BASE: "/templates/business" }),
  "ai-chat/_shell": library({ BASE: "/templates/ai-chat" }),
  "_shared/project-section": library(), "blocks/kpi-metrics/kpi-metrics": library(),
};

const cache = new Map();
function resolveFile(base) {
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  throw new Error(`Cannot resolve ${base}`);
}
function load(file) {
  if (cache.has(file)) return cache.get(file);
  const exports = {};
  cache.set(file, exports);
  const compiled = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true,
  } }).outputText;
  new Function("exports", "require", compiled)(exports, name => {
    if (Object.hasOwn(external, name)) return external[name];
    if (name.startsWith("@aideui/core") || name.startsWith("@solar-icons/")) return library();
    if (!name.startsWith(".") && !name.startsWith("@/")) return require(name);
    const target = name.startsWith("@/") ? path.resolve("src", name.slice(2)) : path.resolve(path.dirname(file), name);
    const key = Object.keys(mocked).find(suffix => target.endsWith(suffix));
    return key ? mocked[key] : load(resolveFile(target));
  });
  return exports;
}

const data = dir => load(path.join(TEMPLATES, dir, "_data.ts"));
const pages = [
  { page: "project-template/clients", rows: () => data("project-template").clients, list: ["/templates/project-template/clients"], actions: ["Edit"] },
  { page: "project-template/members", rows: () => data("project-template").members, list: ["/templates/project-template/members"], actions: ["Edit"] },
  { page: "project-template/projects", rows: () => data("project-template").projects, field: "description", list: ["/templates/project-template/projects"], actions: ["Edit", "Delete"] },
  { page: "project-template/tasks", rows: () => data("project-template").tasks, list: ["/templates/project-template/tasks", "/templates/project-template/projects"], actions: ["Edit", "Delete"] },
  { page: "business/contracts", rows: () => data("business").CONTRACTS, field: "title", list: ["/templates/business/contracts"], actions: ["发起变更", "下载 PDF", "确认到账"] },
  { page: "business/customers", rows: () => data("business").CUSTOMERS, list: ["/templates/business/customers"], actions: ["新建合同", "编辑"] },
  { page: "ai-chat/projects", rows: () => data("ai-chat").PROJECTS, list: ["/templates/ai-chat", "/templates/ai-chat/projects"], actions: ["编辑项目说明", "上传", "添加附件"] },
];

for (const { page, rows, field = "name", list, actions } of pages) {
  test(`${page}/[id] resolves records by param and has a not-found state`, async () => {
    const records = rows();
    assert.ok(records.length >= 3);
    const Page = load(path.join(TEMPLATES, page, "[id]/page.tsx")).default;
    const host = document.createElement("div");
    const root = createRoot(host);
    const html = () => host.innerHTML.replaceAll("&quot;", "\"");
    // Next keys a dynamic segment by its param value, so a param change remounts the page.
    const visit = id => act(() => { route.id = id; pushes.length = 0; root.render(createElement(Page, { key: id })); });
    const shows = record => html().includes(record[field]);
    const assertRecord = index => {
      assert.ok(shows(records[index]), `${route.id} shows ${records[index][field]}`);
      for (const [other, record] of records.entries()) {
        if (page === "business/customers") assert.equal(host.textContent.includes(record.contact.email), other === index);
        if (other !== index && record[field] !== records[index][field]) assert.equal(html().includes(`>${record[field]}<`), false, `${route.id} hides ${record[field]}`);
      }
    };
    try {
      await visit(records[2].id);
      assertRecord(2);
      await visit(records[records.length - 1].id);
      assertRecord(records.length - 1);

      await visit("missing-record");
      for (const record of records) assert.equal(shows(record), false, `missing id renders ${record[field]}`);
      for (const label of actions) assert.equal(new RegExp(`[>"]${label}[<"]`).test(html()), false, `missing id offers ${label}`);
      for (const button of host.querySelectorAll("button")) await act(() => button.click());
      const back = list.some(url => new RegExp(`${url}(?=["?#])`).test(html()) || pushes.includes(url));
      assert.ok(back, `missing id links back to ${list.join(" or ")}`);

      await visit(records[1].id);
      assertRecord(1);
    } finally {
      await act(() => root.unmount());
    }
  });
}

test("business creation, milestone confirmation and deletion preserve exact links", async () => {
  const store = load(path.join(TEMPLATES, "business/_records.ts"));
  const customer = store.createCustomer({ name: "山岚工坊", contact: "章经理", phone: "13800000000" });
  assert.equal(customer.ok, true);
  const customerId = customer.value.id;
  const draft = { customerId, title: "山岚工坊实施服务", amount: "2380" };
  for (const amount of ["0", "-2", "1.25", "1e5", "NaN", "999999999999999999"]) {
    assert.equal(store.createContract({ ...draft, amount }).ok, false, amount);
  }
  const contract = store.createContract(draft);
  assert.equal(contract.ok, true);
  assert.equal(contract.value.customerId, customerId);
  assert.equal(contract.value.amount, 2380);
  const host = document.createElement("div");
  const root = createRoot(host);
  const visit = async (part, id) => {
    const Page = load(path.join(TEMPLATES, "business", part, "[id]/page.tsx")).default;
    await act(() => { route.id = id; root.render(createElement(Page, { key: id })); });
  };
  try {
    await visit("customers", customerId);
    assert.match(host.innerHTML, /章经理/);
    await visit("contracts", contract.value.id);
    assert.match(host.innerHTML, /山岚工坊实施服务/);
    await act(() => { assert.equal(store.confirmMilestone(contract.value.id, 0), true); });
    assert.equal(store.confirmMilestone(contract.value.id, 0), false);
    await act(() => { assert.equal(store.deleteCustomer(customerId), true); });
    assert.match(host.textContent, /客户已删除/);
    assert.equal(store.createContract(draft).ok, false);
    await visit("customers", customerId);
    assert.match(host.textContent, /没有找到这位客户/);
    assert.ok(!host.innerHTML.includes("章经理"));
    // Reload both the page and its in-memory store, as on a new visit.
    cache.clear();
    await visit("contracts", contract.value.id);
    assert.ok(!host.innerHTML.includes("山岚工坊实施服务"));
    const fresh = load(path.join(TEMPLATES, "business/_records.ts"));
    assert.equal(fresh.createContract(draft).ok, false);
  } finally {
    await act(() => root.unmount());
  }
});

test("chat hand-off keeps text local to the intended project and discards it on submit", () => {
  const drafts = load(path.join(TEMPLATES, "ai-chat/_draft.ts"));
  const token = drafts.prepareDraft("website", "unpublished sample brief");
  assert.ok(!token.includes("unpublished"));
  assert.equal(drafts.projectDraft("console", token), "");
  assert.equal(drafts.projectDraft("website", token), "unpublished sample brief");
  drafts.discardDraft(token);
  assert.equal(drafts.projectDraft("website", token), "");
});

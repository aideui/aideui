import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const { createElement, Fragment } = require("react");

function load(file, imports = {}, fallback) {
  const source = fs.readFileSync(path.join("src/app/templates", file), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const exports = {};
  const resolve = name => Object.hasOwn(imports, name) ? imports[name] : fallback?.(name) ?? require(name);
  new Function("exports", "require", compiled)(exports, resolve);
  return exports;
}

// Unlisted UI imports render nothing; behavior under test comes from real route code and data.
const inert = new Proxy({}, { get: (_, key) => key === "__esModule" ? false : () => null });
const core = new Proxy({
  Button: ({ children, onClick }) => createElement("button", { onClick }, children),
  EmptyState: ({ title, action }) => createElement(Fragment, null, title, action),
  Modal: ({ open, footer }) => open ? footer : null,
}, { get: (target, key) => target[key] ?? (() => null) });

async function mount() {
  await import("../core/test/setup/dom-globals.cjs");
  const { act } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const container = document.createElement("div");
  const root = createRoot(container);
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  return {
    act,
    container,
    show: element => act(() => root.render(element)),
    async finish() {
      await act(() => root.unmount());
      globalThis.IS_REACT_ACT_ENVIRONMENT = previous;
    },
  };
}

const text = container => container.textContent;

test("CRM details resolve the exact record, never fall back, and delete returns to their own list", async () => {
  const data = load("crm-template/_data.ts");
  const calls = [];
  let params = {};
  let headerProps;
  const navigation = {
    useParams: () => params, useRouter: () => ({ push: href => calls.push(["push", href]), replace: href => calls.push(["replace", href]) }),
    usePathname: () => "/", useSearchParams: () => new URLSearchParams(),
  };
  const chrome = { CrmPageHeader: props => { if (props.menuAction) headerProps = props; return null; }, CrmTemplateShell: ({ children }) => children };
  const routes = load("crm-template/_routes.ts");
  const detail = load("crm-template/_record-detail.tsx", {
    "next/navigation": navigation, "@aideui/core": core, "@aideui/core/icons": inert, "@/blocks/crm-summary/crm-summary": { CrmSurface: ({ children }) => children },
    "../_shared/protask-actions": { normalizeProtaskActivityDialogId: value => value ?? "" },
    "./_chrome": chrome, "./_routes": routes,
  });
  const records = load("crm-template/_records.tsx", { "./_data": data });
  const pageImports = {
    "../../_activity-store": load("crm-template/_activity-store.ts"),
    "next/navigation": navigation, "../../_data": data, "../../_records": records, "../../_routes": routes,
    "../../_record-detail": {
      ...detail,
      RecordDetailLayout: ({ header, dialogs }) => createElement(Fragment, null, "DETAIL-FOUND", header, dialogs),
    },
  };
  const fallback = name => name.startsWith("../") || name.startsWith("@/") || name.startsWith("@aideui") || name === "next/image" || name === "next/link" ? inert : require(name);
  const mounted = await mount();
  const { container } = mounted;
  try {
    for (const [kind, rows] of [["customers", data.customers], ["leads", data.leads], ["sales", data.sales]]) {
      const Page = load(`crm-template/${kind}/[id]/page.tsx`, pageImports, fallback).default;
      const view = () => mounted.show(createElement(records.CrmRecordsProvider, null, createElement(Page)));
      const last = rows.at(-1);
      assert.ok(rows.length > 1);
      for (const missing of ["unknown", "%E0%A4%A", "", rows[0].id.toUpperCase() === rows[0].id ? rows[0].id.toLowerCase() : rows[0].id.toUpperCase()]) {
        params = { id: missing };
        await view();
        assert.ok(!text(container).includes("DETAIL-FOUND"), `${kind}: ${missing} must not show a record`);
        assert.match(text(container), /could not be found/);
      }
      params = { id: encodeURIComponent(last.id) };
      await view();
      assert.ok(text(container).includes("DETAIL-FOUND"), `${kind}: last record resolves`);
      assert.equal(headerProps.menuAction.ariaLabel.startsWith("Delete"), true);

      calls.length = 0;
      await mounted.act(() => headerProps.menuAction.onClick());
      const confirm = [...container.querySelectorAll("button")].find(button => button.textContent === "Delete");
      await mounted.act(() => confirm.dispatchEvent(new MouseEvent("click", { bubbles: true })));
      assert.deepEqual(calls, [["replace", `/templates/crm-template/${kind}`]]);
      assert.ok(!text(container).includes("DETAIL-FOUND"), `${kind}: deleted id is now missing`);
      assert.match(text(container), /could not be found/);

      params = { id: rows[0].id };
      await view();
      assert.ok(text(container).includes("DETAIL-FOUND"), `${kind}: other records are unaffected`);
    }
  } finally {
    await mounted.finish();
  }
});

test("dashboard builder renders only the requested variant and 404s unknown slugs", async () => {
  const variants = load("dashboard-builder/_variants.tsx", { "@/lib/asset": { asset: value => value }, "@aideui/core/icons": inert });
  const layouts = [];
  const visited = [];
  const content = load("dashboard-builder/[variant]/_content.tsx", {
    "next/navigation": { useRouter: () => ({ push: href => visited.push(href) }), notFound() { throw new Error("NOT_FOUND"); } },
    "@aideui/core": { AppLayout: props => { layouts.push(props); return null; } },
    "../_variants": variants,
  });
  const page = load("dashboard-builder/[variant]/page.tsx", { "../_variants": variants, "./_content": content });
  const { renderToStaticMarkup } = require("react-dom/server");
  assert.deepEqual(await page.generateStaticParams(), variants.variants.map(({ slug }) => ({ variant: slug })));
  assert.ok(variants.variants.length > 1);
  for (const expected of variants.variants) {
    layouts.length = 0;
    renderToStaticMarkup(await page.default({ params: Promise.resolve({ variant: expected.slug }) }));
    assert.equal(layouts.length, 1);
    assert.equal(layouts[0].menuItems[0].href, variants.variantHref(expected.slug));
    if (expected.showPageHeader) {
      visited.length = 0;
      layouts[0].secondaryAction.onClick();
      layouts[0].primaryAction.onClick();
      const next = variants.variants[(variants.variants.indexOf(expected) + 1) % variants.variants.length];
      assert.deepEqual(visited, ["/templates/dashboard-builder", variants.variantHref(next.slug)]);
    }
    for (const key of ["mode", "accent", "profilePosition"]) assert.equal(layouts[0][key], expected[key], `${expected.slug}.${key}`);
  }
  const first = variants.variants[0].slug;
  for (const bad of ["unknown", "%E0%A4%A", "", first.toUpperCase(), `${first}/`, " " + first]) {
    layouts.length = 0;
    await assert.rejects(async () => renderToStaticMarkup(await page.default({ params: Promise.resolve({ variant: bad }) })), /NOT_FOUND/, bad);
    assert.equal(layouts.length, 0);
  }
});

test("task board projects never show another project's view and the agent entry always opens tasks", async () => {
  let params;
  let workspace;
  const navigations = [];
  const page = load("task-board/projects/[project]/page.tsx", {
    "next/navigation": { useParams: () => params },
    "../../_workspace-context": { WORKSPACE_BASE: "/templates/task-board", useWorkspace: () => workspace },
    "../../_workspace-ui": { ModulePage: ({ title, children }) => createElement(Fragment, null, title, children), EmptyModule: ({ title, action }) => createElement(Fragment, null, title, action) },
    "@aideui/core": core,
  }).default;
  const mounted = await mount();
  const { container } = mounted;
  const board = { projects: ["Alpha", "Beta Team", "R&D/Ops"] };
  workspace = { board, ready: true, taskView: "TASK-VIEW", navigate: href => navigations.push(href) };
  try {
    params = { project: "Alpha" };
    workspace.ready = false;
    await mounted.show(createElement(page));
    assert.ok(!text(container).includes("TASK-VIEW"));
    assert.ok(container.querySelector('[role="status"]'));
    workspace.ready = true;
    for (const project of ["Alpha", "Beta%20Team", "R%26D%2FOps"]) {
      params = { project };
      await mounted.show(createElement(page));
      assert.equal(text(container), "TASK-VIEW", project);
    }
    for (const project of ["Missing", "%E0%A4%A", "", "alpha", "Beta%2520Team"]) {
      params = { project };
      await mounted.show(createElement(page));
      assert.ok(!text(container).includes("TASK-VIEW"), `${project} must not render another project's data`);
      assert.match(text(container), /项目不存在/);
    }
    params = { project: "Beta%20Team" };
    workspace = { ...workspace, board: { projects: ["Alpha", "Beta Renamed"] } };
    await mounted.show(createElement(page));
    assert.ok(!text(container).includes("TASK-VIEW"), "renamed project is missing");
    await mounted.act(() => container.querySelector("button").dispatchEvent(new MouseEvent("click", { bubbles: true })));
    assert.deepEqual(navigations, ["/templates/task-board/projects"]);
  } finally {
    await mounted.finish();
  }

  const redirects = [];
  const agent = load("task-board/agents/[agent]/page.tsx", { "next/navigation": { redirect: href => redirects.push(href) } }).default;
  for (const value of ["any", "%E0%A4%A", ""]) agent({ params: Promise.resolve({ agent: value }) });
  assert.deepEqual(redirects, Array(3).fill("/templates/task-board/tasks"));
});

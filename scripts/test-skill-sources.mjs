import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { execFileSync } from "node:child_process";
import { listPages, normalizeComponent, publicRoute } from "../skills/aideui-skill/scripts/source-index.mjs";

test("component aliases follow actual documentation routes", () => {
  assert.equal(normalizeComponent("Button"), "button-link");
  assert.equal(normalizeComponent("button"), "button-link");
  assert.equal(normalizeComponent("DataTable"), "table");
});

test("nested route groups do not enter URLs; dynamic segments survive", () => {
  assert.equal(publicRoute("src/app/templates/(one)/(two)/orders/[id]/page.tsx", "templates"), "orders/[id]");
  assert.equal(publicRoute("src/app/templates/_shared/page.tsx", "templates"), null);
});

test("all ten dashboard screens are discoverable", async () => {
  const pages = await listPages("templates");
  assert.equal(pages.filter(page => page.route.startsWith("dashboards/")).length, 10);
  assert(pages.some(page => page.route === "ecommerce/orders/[id]"));
});

test("template retrieval includes wrapper and content", () => {
  const output = execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", "ecommerce/orders/[id]"], { encoding: "utf8" });
  assert.match(output, /# Source:.*page\.tsx/);
  assert.match(output, /# Wrapper content:.*_content\.tsx/);
  assert.match(output, /orders\/\[id\]/);
});

test("template retrieval follows dependencies of wrapper content", () => {
  const output = execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", "ecommerce/products/[id]"], { encoding: "utf8" });
  assert.match(output, /# Dependency: .*\/products\/_inventory\.ts\n/);
  assert.match(output, /export const mockProductList/);
});

test("shop pages share dependencies and include only the closest layout", () => {
  const output = execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", "ecommerce/products", "ecommerce/orders"], { encoding: "utf8" });
  const files = output.split("\n").filter(line => /^# (Dependency|Layout): /.test(line));
  assert.deepEqual(files.filter(line => line.startsWith("# Layout:")), ["# Layout: src/app/templates/(dashboard)/layout.tsx"]);
  assert.ok(files.includes("# Dependency: src/app/templates/(dashboard)/ecommerce/_shop-list.tsx"));
  assert.ok(files.includes("# Dependency: src/app/templates/_shared/download-csv.ts"));
  assert.equal(new Set(files).size, files.length);
});

test("each shop and CRM list retrieves the shared responsive table source", () => {
  const file = "src/app/templates/_shared/responsive-table.tsx";
  const source = fs.readFileSync(file, "utf8");
  // Retrieve independently so another list's imports cannot mask a missing dependency.
  for (const route of ["ecommerce/orders", "ecommerce/products", "crm-template/customers", "crm-template/leads", "crm-template/sales"]) {
    const output = execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", route], { encoding: "utf8" });
    assert.ok(output.includes("# Dependency: " + file + "\n" + source), route + " missing " + file);
  }
});

test("missing sources fail closed", () => {
  assert.throws(() => execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", "does-not-exist"], { stdio: "pipe" }));
});

test("page briefs do not require unauthorized system modules", () => {
  const output = execFileSync(process.execPath, ["skills/aideui-skill/scripts/check-brief.mjs", "-", "--scope=page"], { input: "role: dashboard\ntask: inspect\nsource: analytics\nscope: one page\nverification: pending", encoding: "utf8" });
  assert.match(output, /look complete/);
});

test("project-info reports version drift, starter layout and copied blocks", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "forge-project-"));
  try {
    fs.mkdirSync(path.join(dir, "node_modules/@aideui/core"), { recursive: true });
    fs.writeFileSync(path.join(dir, "node_modules/@aideui/core/package.json"), JSON.stringify({ version: "0.1.0" }));
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ dependencies: { "@aideui/core": "0.1.0", react: "^18.2.0", next: "16.0.0" } }));
    fs.mkdirSync(path.join(dir, "src/app"), { recursive: true });
    fs.writeFileSync(path.join(dir, "src/app/page.tsx"), 'import { KanbanBoard } from "@/components/blocks/kanban-board";\n');
    fs.writeFileSync(path.join(dir, "components.json"), JSON.stringify({ registries: { "@acme": "https://acme.dev/r/{name}.json" } }));
    const report = JSON.parse(execFileSync(process.execPath, ["skills/aideui-skill/scripts/project-info.mjs", dir, "--json"], { encoding: "utf8" }));
    assert.equal(report.aideui.installed, "0.1.0");
    assert.match(report.aideui.documentedBySkill, /^\d+\.\d+\.\d+$/);
    assert.deepEqual(report.copiedBlocks, ["kanban-board"]);
    for (const pattern of [/API 可能不同/, /React 19/, /kanban-board/, /DESIGN\.md/, /@forge/]) assert.ok(report.notes.some(note => pattern.test(note)), String(pattern));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test("a CRM form includes its provider, local rules and navigation helpers once", () => {
  const output = execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", "crm-template/customers/new", "crm-template/sales/[id]"], { encoding: "utf8" });
  const files = output.split("\n").filter(line => /^# (Dependency|Layout): /.test(line));
  for (const file of ["layout.tsx", "_record-form.tsx", "_record-draft.ts", "_records.tsx", "_routes.ts", "_data.ts"]) {
    assert.equal(files.filter(line => line.endsWith("/crm-template/" + file)).length, 1, file);
  }
});

test("skill guidance agrees with the current public exports and registry counts", async () => {
  const read = file => fs.readFileSync("skills/aideui-skill/" + file, "utf8");
  const entry = read("SKILL.md");
  const screens = read("references/screens.md");
  const blocks = read("references/blocks.md");
  const catalog = JSON.parse(fs.readFileSync("blocks/registry.json", "utf8"));
  const inventory = JSON.parse(fs.readFileSync("docs/for-agents/inventory.json", "utf8"));
  const exports = new Set(inventory.components.filter(item => item.kind === "value").map(item => item.name));
  for (const [, name] of entry.matchAll(/(?:不存在的|未导出的|没有导出的)\s*`?([A-Z]\w*)/g)) {
    assert.ok(!exports.has(name), `SKILL.md denies the public core export ${name}`);
  }
  // Counts may be omitted. If documented, compare with sources instead of freezing this release's totals.
  const pages = await listPages("templates");
  for (const [, count] of (entry + "\n" + screens).matchAll(/(?:覆盖全部|共同构成)\s*(\d+)\s*个\s*(?:页面源码|Screen)/g)) {
    assert.equal(Number(count), pages.length, "template count");
  }
  const sources = screens.match(/src\/app\/templates\/[^\s|`]*page\.tsx/g) ?? [];
  assert.deepEqual(sources.sort(), pages.map(page => page.file).sort(), "stale or duplicate screen references");
  for (const [, count] of (entry + "\n" + blocks).matchAll(/(\d+)\s*个(?:可复制源码|页面组件分为)/g)) {
    assert.equal(Number(count), catalog.length, "block count");
  }
  for (const [, count] of blocks.matchAll(/页面组件分为\s*(\d+)\s*类/g)) {
    assert.equal(Number(count), new Set(catalog.map(block => block.category)).size, "block category count");
  }
});

test("positional Core helpers expose signatures without array or string members as props", () => {
  const { components } = JSON.parse(fs.readFileSync("docs/for-agents/inventory.json", "utf8"));
  for (const name of ["useLocalPage", "isEmailAddress", "resolveCardTheme"]) {
    const entry = components.find(item => item.name === name);
    assert.match(entry.signature, /=>/);
    assert.deepEqual(entry.props, [], name);
  }
});

import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

test("project page title keeps actions reachable below the small breakpoint", () => {
  const source = fs.readFileSync("src/app/templates/project-template/_chrome.tsx", "utf8");
  assert.match(source, /max-sm:flex-col max-sm:items-stretch/);
  assert.match(source, /max-sm:\[&>div\]:flex-wrap/);
  assert.doesNotMatch(source, /overflow-hidden/);
});

test("ecommerce title rows wrap on narrow screens without changing desktop classes", () => {
  for (const name of ["sellers", "products", "orders", "categories", "customers"]) {
    const source = fs.readFileSync(`src/app/templates/(dashboard)/ecommerce/${name}/page.tsx`, "utf8");
    assert.match(source, /flex items-start justify-between max-sm:flex-col max-sm:items-stretch/);
  }
});

test("project panels follow the page theme behind theme-aware text", () => {
  const density = fs.readFileSync("src/app/templates/project-template/_density.ts", "utf8");
  assert.match(density, /projectPanelClass\s*=\s*"[^"]*\bbg-background\b/);
  assert.doesNotMatch(density, /\bbg-white\b/);
});

test("chat and board titles can break continuous words inside their toolbars", () => {
  for (const route of ["ai-chat", "ai-chat/plugins"]) {
    const page = fs.readFileSync(`src/app/templates/${route}/page.tsx`, "utf8");
    assert.match(page, /<h1 className="[^"]*\[overflow-wrap:anywhere\][^"]*">(?:\{thread\.title\}|插件)<\/h1>/);
  }
  const css = fs.readFileSync("src/app/templates/task-board/task-board.css", "utf8");
  const rule = css.match(/\.compact-board-toolbar h1\s*\{([^}]+)\}/)?.[1] ?? "";
  assert.match(rule, /overflow-wrap:\s*anywhere/);
  assert.doesNotMatch(rule, /white-space:\s*nowrap/);
});

test("template shells use the AideUI default and sample copy avoids the old brand", () => {
  const root = "src/app/templates";
  for (const path of fs.readdirSync(root, { recursive: true })) {
    if (!/\.tsx?$/.test(path)) continue;
    const source = fs.readFileSync(`${root}/${path}`, "utf8");
    assert.doesNotMatch(source, /logoText="Protask"|logo=\{<ProtaskLogo|@protask\.com|Welcome to Protask|Protask Enterprise|Protask screenshot|alt="Protask/i, path);
  }
  const layout = fs.readFileSync("core/src/components/layouts/app-layout.tsx", "utf8");
  assert.match(layout, /logoText = "AideUI"/);
});

test("ecommerce page and fallback headings wrap long unbroken names", () => {
  const root = "src/app/templates/(dashboard)/ecommerce";
  let headings = 0;
  for (const file of fs.readdirSync(root, { recursive: true })) {
    if (!file.endsWith(".tsx")) continue;
    const source = fs.readFileSync(`${root}/${file}`, "utf8");
    for (const [heading] of source.matchAll(/<h1\b[^>]*>/g)) {
      assert.match(heading, /\bwrap-anywhere\b/, file);
      headings++;
    }
  }
  assert.ok(headings >= 16);
});

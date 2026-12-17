import assert from "node:assert/strict";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { listPages } from "../skills/aideui-skill/scripts/source-index.mjs";
import { extractProject, projectManifest, projects } from "../skills/aideui-skill/scripts/template-project.mjs";

test("CRM customer retrieval includes the actual metric Block exactly once", () => {
  const text = execFileSync(process.execPath, ["skills/aideui-skill/scripts/get-template.mjs", "crm-template/customers"], { encoding: "utf8" });
  assert.equal(text.match(/^# Dependency: blocks\/crm-summary\/crm-summary.tsx$/gm)?.length, 1);
  assert.match(text, /export function CrmMetricCard\(/);
});

test("each template project includes routes, layouts, shared dependencies, styles and resolved versions", async () => {
  const pages = await listPages("templates");
  const templates = new Set(pages.map(p => p.route.split("/")[0]).filter(name => name && !["agent","dashboard-builder","dashboards"].includes(name)));
  assert.deepEqual(templates, new Set(projects));
  for (const project of projects) {
    const manifest = await projectManifest(project);
    assert.deepEqual(manifest.routes, pages.filter(p => p.route.split("/")[0] === project));
    assert.ok(manifest.files.includes("src/app/templates/layout.tsx"));
    assert.ok(manifest.routes.every(route => manifest.files.includes(route.file)));
    assert.ok(manifest.assets.every(file => file.startsWith("public/images/") && fs.statSync(file).isFile()));
    assert.ok(manifest.styles.includes("@aideui/core/styles.css"));
    for (const version of Object.values({...manifest.dependencies,...manifest.devDependencies})) assert.match(version, /^\d+\.\d+\.\d+/);
    assert.equal(manifest.dependencies["@aideui/core"], JSON.parse(fs.readFileSync("core/package.json", "utf8")).version);
    if (project === "crm-template") {
      for (const file of ["blocks/crm-summary/crm-summary.tsx", "src/app/templates/crm-template/layout.tsx", "src/app/templates/_shared/protask-chrome.tsx"]) assert.ok(manifest.files.includes(file),file);
      assert.ok(manifest.assets.includes("public/images/protask/auth-login.jpg"));
    }
    if (project === "task-board") assert.ok(manifest.dependencies["@tiptap/react"]);
  }
});

test("project export rejects ambiguous groups and existing user files", async () => {
  await assert.rejects(projectManifest("crm-template/customers"), /Expected one of/);
  await assert.rejects(extractProject("business", process.cwd(), "package.json"), /must be empty/);
});

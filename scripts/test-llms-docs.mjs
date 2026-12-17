import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createDirtyInventoryGuard, generateDocuments, loadSources } from "./llms-sources.mjs";

const root = path.resolve(import.meta.dirname, "..");
test("repository sources generate all seven deterministic documents", () => {
  const first = generateDocuments(root);
  const second = generateDocuments(root);
  assert.equal(first.outputs.size, 7);
  assert.equal(first.fingerprint, second.fingerprint);
  for (const [name, content] of first.outputs) {
    assert.ok(content.includes("@aideui/core@" + loadSources(root).core.version));
    if (name === "llms.txt") continue;
    assert.ok(content.includes(loadSources(root).blocks.length + " Blocks are implemented as copyable project source"));
    assert.match(content, /soft StatusBadge/);
    assert.match(content, /@aideui\/core\/icons/);
    assert.doesNotMatch(content, /forge-app-design/);
  }
  assert.match(first.outputs.get("llms-full.md"), /dashboards\/finance-3/);
  for (const block of loadSources(root).blocks) {
    assert.ok(first.outputs.get("llms-full.md").includes(`/blocks/${block.name} — ${block.category}`));
  }
  assert.match(first.outputs.get("llms-components.md"), /## DataTable/);
});

test("llms.txt follows the v2 format and links markdown pages", () => {
  const index = generateDocuments(root).outputs.get("llms.txt");
  const lines = index.split("\n");
  assert.match(lines[0], /^# AideUI$/);
  assert.match(index, /\n> AideUI 是/);
  for (const line of lines.filter(item => item.startsWith("- ["))) assert.match(line, /^- \[[^\]]+\]\(https:\/\/[^)]+\)(: .+)?$/);
  for (const block of loadSources(root).blocks) assert.ok(index.includes(`(https://aideui.com/blocks/${block.name}.md)`), block.name);
  assert.match(index, /\(https:\/\/aideui\.com\/components\/table\.md\): DataTable/);
  assert.match(index, /\n## Optional\n/);
  assert.doesNotMatch(index, /explicitly authorized|separate approval|Source fingerprint/);
  assert.ok(index.length < 40000);
});

test("missing, empty and version-mismatched sources fail closed", () => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "forge-llms-test-"));
  try {
    assert.throws(() => loadSources(fixture), /ENOENT/);
    fs.mkdirSync(path.join(fixture, "core"), { recursive: true });
    fs.mkdirSync(path.join(fixture, "docs/for-agents"), { recursive: true });
    fs.writeFileSync(path.join(fixture, "core/package.json"), "");
    assert.throws(() => loadSources(fixture), /Empty source/);
    fs.writeFileSync(path.join(fixture, "core/package.json"), JSON.stringify({ name: "core", version: "1" }));
    fs.writeFileSync(path.join(fixture, "docs/for-agents/inventory.json"), JSON.stringify({ package: "core", version: "2" }));
    assert.throws(() => loadSources(fixture), /mismatch/);
    fs.writeFileSync(path.join(fixture, "docs/for-agents/inventory.json"), JSON.stringify({ package: "core", version: "1", components: [], componentCount: 0 }));
    assert.throws(() => loadSources(fixture), /Empty or incomplete/);
  } finally { fs.rmSync(fixture, { recursive: true, force: true }); }
});

const GUARD_VARIABLES = ["CI", "CONTINUOUS_INTEGRATION", "GITHUB_ACTIONS", "GITLAB_CI", "BUILDKITE", "VERCEL", "NETLIFY", "npm_lifecycle_event", "npm_command"];
function withEnv(overrides, run) {
  const saved = Object.fromEntries(GUARD_VARIABLES.map(name => [name, process.env[name]]));
  for (const name of GUARD_VARIABLES) delete process.env[name];
  Object.assign(process.env, overrides);
  try { return run(); } finally {
    for (const [name, value] of Object.entries(saved)) if (value === undefined) delete process.env[name]; else process.env[name] = value;
  }
}

function dirtyFixture() {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "forge-llms-dirty-"));
  fs.mkdirSync(path.join(fixture, "core"), { recursive: true });
  fs.mkdirSync(path.join(fixture, "docs/for-agents"), { recursive: true });
  fs.writeFileSync(path.join(fixture, "core/package.json"), JSON.stringify({ name: "core", version: "1" }));
  const inventoryText = JSON.stringify({ package: "core", version: "1", dirty: true, components: [{ name: "A", kind: "value", source: "core/src/a.tsx" }], componentCount: 1 });
  fs.writeFileSync(path.join(fixture, "docs/for-agents/inventory.json"), inventoryText);
  return { fixture, inventoryText };
}

test("dirty inventories outside the real project root, in CI or releases fail closed without running checks", () => {
  const { fixture } = dirtyFixture();
  try {
    withEnv({}, () => assert.throws(() => loadSources(fixture), /only allowed in the local project root/));
    withEnv({ CI: "true" }, () => assert.throws(() => loadSources(fixture), /not allowed in CI \(CI\)/));
    withEnv({ npm_lifecycle_event: "prepublishOnly" }, () => assert.throws(() => loadSources(fixture), /not allowed in releases/));
    fs.writeFileSync(path.join(fixture, "docs/for-agents/inventory.json"), JSON.stringify({ package: "core", version: "1", dirty: "yes", components: [], componentCount: 0 }));
    assert.throws(() => loadSources(fixture), /source state mismatch/);
  } finally { fs.rmSync(fixture, { recursive: true, force: true }); }
});

test("dirty inventory guard requires a passing gen-component-docs check for the current state", () => {
  const { fixture, inventoryText } = dirtyFixture();
  const projectRoot = fs.realpathSync(fixture);
  const inventoryFile = path.join(fixture, "docs/for-agents/inventory.json");
  const link = fixture + "-link";
  fs.symlinkSync(fixture, link);
  const other = fs.mkdtempSync(path.join(os.tmpdir(), "forge-llms-other-"));
  try {
    const calls = { key: 0, check: 0 };
    let state = "a";
    let onCheck = () => {};
    const guard = env => createDirtyInventoryGuard({
      projectRoot, env,
      stateKey: (root, text) => { calls.key++; assert.equal(root, projectRoot); return text + state; },
      runCheck: root => { calls.check++; assert.equal(root, projectRoot); onCheck(); },
    });

    for (const env of [{ CI: "1" }, { CI: "true" }, { GITHUB_ACTIONS: "true" }, { VERCEL: "1" }, { npm_command: "publish" }, { npm_lifecycle_event: "prepack" }]) {
      assert.throws(() => guard(env)(fixture, inventoryText), /not allowed in (CI|releases)/, JSON.stringify(env));
    }
    assert.throws(() => guard({})(other, inventoryText), /only allowed in the local project root/);
    assert.deepEqual(calls, { key: 0, check: 0 }, "rejected roots and environments never compute state or run checks");

    onCheck = () => { throw new Error("Out of date: docs/for-agents/inventory.json"); };
    const stale = guard({ CI: "false" });
    assert.throws(() => stale(fixture, inventoryText), /Out of date/);
    assert.throws(() => stale(fixture, inventoryText), /Out of date/);
    assert.equal(calls.check, 2, "failed checks are not cached");

    onCheck = () => fs.writeFileSync(inventoryFile, inventoryText.replace("\"A\"", "\"B\""));
    assert.throws(() => guard({})(fixture, inventoryText), /changed during gen-component-docs --check/);
    fs.writeFileSync(inventoryFile, inventoryText);
    onCheck = () => { state = "moved"; };
    assert.throws(() => guard({})(fixture, inventoryText), /changed during gen-component-docs --check/);

    onCheck = () => {};
    calls.check = 0;
    const local = guard({});
    local(link, inventoryText);
    local(fixture, inventoryText);
    assert.equal(calls.check, 1, "unchanged state is verified once per process");
    state = "edited";
    local(fixture, inventoryText);
    assert.equal(calls.check, 2, "source or git changes are re-verified");
    onCheck = () => { throw new Error("Out of date: skills/aideui-skill/references/components/a.md"); };
    state = "stale";
    assert.throws(() => local(fixture, inventoryText), /Out of date/);
  } finally {
    fs.rmSync(link, { force: true });
    fs.rmSync(fixture, { recursive: true, force: true });
    fs.rmSync(other, { recursive: true, force: true });
  }
});

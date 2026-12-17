import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { taskPromptFor } from "../src/lib/ai-task-prompt.mjs";

// Every page with a "复制提示词" button must get its own task brief, and every command and example in it must be usable as written.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const hasCopyButton = file => fs.existsSync(path.join(root, file)) && /<(?:PageHeading|DocHeader)\b/.test(read(file));
const pageDirs = section => fs.readdirSync(path.join(root, "src/app", section), { withFileTypes: true }).filter(entry => entry.isDirectory() && !/^[_[]/.test(entry.name) && hasCopyButton(`src/app/${section}/${entry.name}/page.tsx`)).map(entry => `${section}/${entry.name}`);

const specific = {
  family: ["components", "cases"].flatMap(pageDirs),
  agent: [...read("src/app/agent/_kit/_agent-meta.ts").split("AGENT_ENTRIES")[1].matchAll(/\{ slug: "([^"]+)"/g)].map(match => "agent/" + match[1]),
  block: JSON.parse(read("blocks/registry.json")).map(block => "blocks/" + block.name),
};
const general = [
  "docs", ...pageDirs("docs"), "guides",
  ...fs.readdirSync(path.join(root, "content/guides")).filter(file => file.endsWith(".md")).map(file => "guides/" + file.slice(0, -3)),
  ...pageDirs("agent"),
];
const headings = { family: "# 任务：在当前项目接入 AideUI「", agent: "# 任务：在当前项目接入 AideUI Agent 组件「", block: "# 任务：在当前项目安装 AideUI 页面组件「" };

test("every page with a copy button gets a page-specific brief", () => {
  assert.ok(specific.family.includes("components/feedback") && specific.family.includes("cases/dashboard-kit"));
  assert.ok(specific.agent.length > 30 && specific.block.length > 60);
  for (const [kind, routes] of Object.entries(specific)) for (const route of routes) {
    const prompt = taskPromptFor(route);
    assert.ok(prompt?.startsWith(headings[kind]), `${route} should get a ${kind} brief`);
    if (kind !== "block") assert.match(prompt, /主组件：[A-Z]/, route);
  }
  for (const route of general) assert.ok(taskPromptFor(route)?.startsWith("# 任务："), `${route} should get a brief`);
});

test("unknown or malformed paths get nothing", () => {
  for (const route of ["docs/missing", "components/missing", "blocks/missing", "agent/missing", "templates", "../etc/passwd", "components/button-link/extra", "a/b/c/d", "x".repeat(200)]) assert.equal(taskPromptFor(route), null, route);
});

test("commands and examples are usable as written", () => {
  for (const route of [...Object.values(specific).flat(), ...general]) {
    const prompt = taskPromptFor(route);
    for (const [, language, code] of prompt.matchAll(/```(\w+)\n([\s\S]*?)```/g)) {
      if (language === "bash") assert.doesNotMatch(code, /[<>]/, `${route}: placeholder in a shell command`);
      if (language !== "tsx") continue;
      const source = ts.createSourceFile("example.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
      assert.deepEqual(source.parseDiagnostics.map(item => ts.flattenDiagnosticMessageText(item.messageText, "\n")), [], `${route}: example does not parse`);
      const functionProps = /=>|\buse[A-Z]\w*\(/.test(code);
      if (functionProps && /export (?:default )?function/.test(code)) assert.ok(code.startsWith('"use client"'), `${route}: example passes functions without "use client"`);
    }
  }
});

test("copied family TSX examples typecheck against the built public package", () => {
  const files = new Map();
  for (const slug of specific.family) {
    for (const [, snippet] of taskPromptFor(slug).matchAll(/```tsx\n([\s\S]*?)```/g)) {
      files.set(path.join(root, "examples", slug.replace("/", "-") + "-" + files.size + ".tsx"), snippet);
    }
  }
  const options = {
    strict: true, noEmit: true, skipLibCheck: true, types: [],
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
  };
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile;
  host.readFile = file => files.get(file) ?? readFile(file);
  const program = ts.createProgram([...files.keys()], options, host);
  assert.ok(program.getSourceFile(path.join(root, "core/dist/index.d.ts")), "missing public Core declarations");
  const diagnostics = ts.getPreEmitDiagnostics(program);
  assert.equal(diagnostics.length, 0, ts.formatDiagnostics(diagnostics, host));
});

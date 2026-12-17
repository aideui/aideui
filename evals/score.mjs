// Score one generated page against AideUI rules. Used by run.mjs; can also be run on a finished workspace:
//   node evals/score.mjs <workspace> <taskId>
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { checkCode } from "../public/aideui-check.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const tasks = JSON.parse(fs.readFileSync(path.join(here, "tasks.json"), "utf8"));
const CORE = /^@aideui\/core(\/|$)/;
const EXTENSIONS = ["", ".tsx", ".ts", "/index.tsx", "/index.ts"];

function sources(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? sources(full) : /\.(tsx|ts)$/.test(entry.name) ? [full] : [];
  });
}

// --- Type checking -------------------------------------------------------------------------------

// Parse `tsc --pretty false` output. Every diagnostic is kept (no truncation); `file` is absolute,
// or null for global diagnostics such as config errors ("error TS5023: ...").
export function parseTscOutput(output, workspace) {
  return String(output ?? "").split("\n").flatMap(line => {
    const located = /^(.+?)\(\d+,\d+\): error TS\d+/.exec(line);
    if (located) return [{ file: path.resolve(workspace, located[1].trim()), text: line.trim() }];
    if (/^error TS\d+/.test(line.trim())) return [{ file: null, text: line.trim() }];
    return [];
  });
}

export function typecheck(workspace) {
  workspace = path.resolve(workspace);
  const tsc = path.join(workspace, "node_modules/.bin/tsc");
  if (!fs.existsSync(tsc)) return { ok: false, errors: [], missing: true };
  try {
    execFileSync(tsc, ["--noEmit", "--pretty", "false", "-p", workspace], { cwd: workspace, stdio: "pipe", encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    return { ok: true, errors: [] };
  } catch (error) {
    const errors = parseTscOutput(String(error.stdout ?? "") + "\n" + String(error.stderr ?? ""), workspace).map(item => item.text);
    return { ok: false, errors };
  }
}

// --- Component usage analysis --------------------------------------------------------------------
// Starting from the default export of page.tsx, follow only declarations that are actually referenced
// (JSX tags or value references), across local files imported via relative paths or the "@/" alias.
// Core components count only when rendered as a JSX tag: `<X>`, `<Alias>`, `<NS.X>`, or through a
// local re-export / `const Alias = X`. Type-only imports, comments, strings, unused declarations
// and orphan files never count. This is a heuristic, not a full compiler (no scope shadowing).

function resolveLocal(workspace, fromFile, spec) {
  let base;
  if (spec.startsWith("./") || spec.startsWith("../")) base = path.resolve(path.dirname(fromFile), spec);
  else if (spec.startsWith("@/")) base = path.resolve(workspace, spec.slice(2));
  else return null;
  for (const ext of EXTENSIONS) {
    const file = base + ext;
    if (!/\.tsx?$/.test(file) || file.includes(`${path.sep}node_modules${path.sep}`)) continue;
    if (!path.relative(workspace, file).startsWith("..") && fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  }
  return null;
}

function hasModifier(node, kind) {
  return (ts.canHaveModifiers(node) ? ts.getModifiers(node) ?? [] : []).some(mod => mod.kind === kind);
}

function parseModule(workspace, file) {
  const text = fs.readFileSync(file, "utf8");
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const mod = { file, imports: new Map(), decls: new Map(), exports: new Map(), starExports: [], defaultExpr: null };
  const source = spec => (CORE.test(spec) ? { core: true } : { file: resolveLocal(workspace, file, spec) });
  for (const stmt of sf.statements) {
    if (ts.isImportDeclaration(stmt) && stmt.importClause && ts.isStringLiteral(stmt.moduleSpecifier)) {
      const clause = stmt.importClause;
      if (clause.isTypeOnly || clause.phaseModifier === ts.SyntaxKind.TypeKeyword) continue;
      const from = source(stmt.moduleSpecifier.text);
      if (clause.name) mod.imports.set(clause.name.text, { ...from, name: "default" });
      const bindings = clause.namedBindings;
      if (bindings && ts.isNamespaceImport(bindings)) mod.imports.set(bindings.name.text, { ...from, name: "*" });
      if (bindings && ts.isNamedImports(bindings)) {
        for (const el of bindings.elements) if (!el.isTypeOnly) mod.imports.set(el.name.text, { ...from, name: (el.propertyName ?? el.name).text });
      }
    } else if (ts.isExportDeclaration(stmt)) {
      if (stmt.isTypeOnly) continue;
      const from = stmt.moduleSpecifier && ts.isStringLiteral(stmt.moduleSpecifier) ? source(stmt.moduleSpecifier.text) : null;
      if (!stmt.exportClause) { if (from) mod.starExports.push(from); continue; }
      if (ts.isNamedExports(stmt.exportClause)) {
        for (const el of stmt.exportClause.elements) {
          if (el.isTypeOnly) continue;
          const local = (el.propertyName ?? el.name).text;
          mod.exports.set(el.name.text, from ? { ...from, name: local } : { local });
        }
      }
    } else if (ts.isExportAssignment(stmt) && !stmt.isExportEquals) {
      if (ts.isIdentifier(stmt.expression)) mod.exports.set("default", { local: stmt.expression.text });
      else mod.defaultExpr = stmt.expression;
    } else if (ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt)) {
      const exported = hasModifier(stmt, ts.SyntaxKind.ExportKeyword);
      const isDefault = hasModifier(stmt, ts.SyntaxKind.DefaultKeyword);
      const name = stmt.name?.text ?? (isDefault ? "default" : null);
      if (!name) continue;
      mod.decls.set(name, stmt);
      if (exported) mod.exports.set(isDefault ? "default" : name, { local: name });
    } else if (ts.isVariableStatement(stmt)) {
      const exported = hasModifier(stmt, ts.SyntaxKind.ExportKeyword);
      for (const decl of stmt.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name)) continue;
        mod.decls.set(decl.name.text, decl);
        if (exported) mod.exports.set(decl.name.text, { local: decl.name.text });
      }
    }
  }
  return mod;
}

// Identifiers that are names, not references.
function isNameNotReference(node) {
  const parent = node.parent;
  if (!parent) return true;
  if ((ts.isPropertyAccessExpression(parent) || ts.isQualifiedName(parent)) && parent.name === node) return true;
  if ((ts.isPropertyAssignment(parent) || ts.isMethodDeclaration(parent) || ts.isPropertyDeclaration(parent) || ts.isJsxAttribute(parent)) && parent.name === node) return true;
  if ((ts.isVariableDeclaration(parent) || ts.isFunctionDeclaration(parent) || ts.isFunctionExpression(parent) || ts.isClassDeclaration(parent) || ts.isParameter(parent) || ts.isBindingElement(parent)) && parent.name === node) return true;
  if (ts.isBindingElement(parent) && parent.propertyName === node) return true;
  if (ts.isLabeledStatement(parent) || ts.isBreakOrContinueStatement(parent)) return true;
  return false;
}

export function analyzeUsage(workspace, entryFile) {
  const modules = new Map();
  const load = file => {
    if (!modules.has(file)) modules.set(file, parseModule(workspace, file));
    return modules.get(file);
  };
  const rendered = new Set();
  const imported = new Set();
  const reachedFiles = new Set();
  const visited = new Set();
  const queue = [];

  const enqueue = (mod, node) => {
    if (visited.has(node)) return;
    visited.add(node);
    queue.push([mod, node]);
  };

  // Resolve an export of a local module to { core, name } or a reached declaration; depth guards cycles.
  const resolveExport = (file, name, depth = 0) => {
    if (!file || depth > 20) return null;
    const mod = load(file);
    reachedFiles.add(file);
    const entry = mod.exports.get(name);
    if (entry?.core) return { core: entry.name };
    if (entry?.file !== undefined) return entry.file ? resolveExport(entry.file, entry.name, depth + 1) : null;
    if (entry?.local) return resolveName(mod, entry.local, depth + 1);
    if (name === "default" && mod.defaultExpr) { enqueue(mod, mod.defaultExpr); return { local: true }; }
    for (const star of mod.starExports) {
      if (star.core) return { core: name };
      const hit = resolveExport(star.file, name, depth + 1);
      if (hit) return hit;
    }
    return null;
  };

  // Resolve a name used inside `mod`; marks local declarations as reached.
  const resolveName = (mod, name, depth = 0) => {
    if (depth > 20) return null;
    const binding = mod.imports.get(name);
    if (binding) {
      if (binding.core) return binding.name === "*" ? { coreNamespace: true } : { core: binding.name };
      if (!binding.file) return null;
      if (binding.name === "*") return { localNamespace: binding.file };
      return resolveExport(binding.file, binding.name, depth + 1);
    }
    const decl = mod.decls.get(name);
    if (!decl) return null;
    // `const Table = DataTable` / `const Table = UI.DataTable` behaves like an alias.
    if (ts.isVariableDeclaration(decl) && decl.initializer) {
      const alias = resolveTag(mod, decl.initializer, depth + 1);
      if (alias?.core) return alias;
    }
    enqueue(mod, decl);
    return { local: true };
  };

  const resolveTag = (mod, tag, depth = 0) => {
    if (ts.isIdentifier(tag)) return resolveName(mod, tag.text, depth);
    if (ts.isPropertyAccessExpression(tag) && ts.isIdentifier(tag.expression)) {
      const base = resolveName(mod, tag.expression.text, depth);
      if (base?.coreNamespace) return { core: tag.name.text };
      if (base?.localNamespace) return resolveExport(base.localNamespace, tag.name.text, depth + 1);
    }
    return null;
  };

  const walk = (mod, node) => {
    if (ts.isTypeNode(node) || ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) return;
    if (ts.isBlock(node)) {
      // Treat named helpers inside a component just like declarations at module scope.
      const scope = { ...mod, imports: new Map(mod.imports), decls: new Map(mod.decls) };
      const body = [];
      for (const stmt of node.statements) {
        const items = ts.isVariableStatement(stmt) ? stmt.declarationList.declarations : [stmt];
        for (const item of items) {
          if ((ts.isVariableDeclaration(item) || ts.isFunctionDeclaration(item) || ts.isClassDeclaration(item)) && item.name && ts.isIdentifier(item.name)) {
            scope.imports.delete(item.name.text);
            scope.decls.set(item.name.text, item);
          } else body.push(item);
        }
      }
      for (const item of body) walk(scope, item);
      return;
    }
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const hit = resolveTag(mod, node.tagName);
      if (hit?.core) rendered.add(hit.core);
      walk(mod, node.attributes); // the tag itself was resolved above; type arguments are ignored
      return;
    }
    if (ts.isIdentifier(node) && !isNameNotReference(node)) {
      const binding = mod.imports.get(node.text);
      if (binding?.core) { if (binding.name !== "*" && binding.name !== "default") imported.add(binding.name); }
      else resolveName(mod, node.text);
    }
    ts.forEachChild(node, child => walk(mod, child));
  };

  if (fs.existsSync(entryFile)) {
    resolveExport(entryFile, "default");
    while (queue.length) {
      const [mod, node] = queue.shift();
      walk(mod, node);
    }
  }
  for (const name of rendered) imported.add(name);
  return { rendered, imported, files: reachedFiles };
}

// --- Scoring -------------------------------------------------------------------------------------

// TypeScript also checks type-only, side-effect and unused imports. Keep these files out of
// component attribution, but include their diagnostics even when they live outside the task.
function typeDependencies(workspace, entry) {
  const files = new Set([entry]);
  for (const file of files) {
    const { importedFiles } = ts.preProcessFile(fs.readFileSync(file, "utf8"));
    for (const { fileName } of importedFiles) {
      const target = resolveLocal(workspace, file, fileName);
      if (target) files.add(target);
    }
  }
  return files;
}

export function scoreTask(workspace, taskId, compiled = typecheck(workspace)) {
  workspace = path.resolve(workspace);
  const task = tasks.find(item => item.id === taskId);
  if (!task) throw new Error("Unknown task: " + taskId);
  const dir = path.join(workspace, "app", taskId);
  const pageFile = path.join(dir, "page.tsx");
  const usage = analyzeUsage(workspace, pageFile);
  // forge-check covers every file in the task folder plus local files the page reaches elsewhere.
  const files = [...new Set([...sources(dir), ...usage.files])];
  const findings = files.flatMap(file => checkCode(fs.readFileSync(file, "utf8"), path.relative(workspace, file)).findings);

  const diagnostics = parseTscOutput((compiled.errors ?? []).join("\n"), workspace);
  const relevant = diagnostics.length && usage.files.size ? typeDependencies(workspace, pageFile) : new Set();
  const inTask = file => file === dir || file.startsWith(dir + path.sep) || usage.files.has(file) || relevant.has(file);
  const pageErrors = diagnostics.filter(item => item.file && inTask(item.file)).map(item => item.text);
  const globalErrors = diagnostics.filter(item => !item.file).map(item => item.text);
  const criteria = {
    page: fs.existsSync(pageFile),
    // Errors in the task folder or files the page reaches fail; so do global errors (e.g. config) and
    // failed runs with no parsed diagnostics (or no tsc), since the page may never have been checked.
    // Errors confined to unrelated files are ignored.
    compiles: compiled.ok || (diagnostics.length > 0 && pageErrors.length === 0 && globalErrors.length === 0),
    usesCore: usage.rendered.size > 0,
    noForeignUi: !findings.some(item => item.rule === "foreign-ui-library"),
    checkClean: findings.filter(item => item.severity === "error").length === 0,
    expectedComponents: task.expect.every(group => group.some(name => usage.rendered.has(name))),
  };
  const passed = Object.values(criteria).filter(Boolean).length;
  return {
    task: taskId,
    criteria,
    score: Math.round((passed / Object.keys(criteria).length) * 100),
    pass: Object.values(criteria).every(Boolean),
    errors: findings.filter(item => item.severity === "error").map(item => `${item.file}:${item.line} ${item.rule}`),
    warnings: findings.filter(item => item.severity === "warning").length,
    typeErrors: [...pageErrors, ...globalErrors].slice(0, 5),
    typeErrorCount: pageErrors.length + globalErrors.length,
    imported: [...usage.imported].sort(),
    rendered: [...usage.rendered].sort(),
  };
}

if (process.argv[1] && import.meta.url.endsWith("/" + path.basename(process.argv[1]))) {
  const [workspace, taskId] = process.argv.slice(2);
  console.log(JSON.stringify(scoreTask(path.resolve(workspace), taskId), null, 2));
}

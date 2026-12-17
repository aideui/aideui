// Screen dependency indexer for MCP data.
//
// createScreenIndexer({ root, blocks, components }) returns indexScreen(file), which takes a template page path
// (e.g. "src/app/templates/crm-template/customers/new/page.tsx") and reports what the screen really uses:
//   components – core value exports (by their real export name, aliases resolved)
//   blocks     – block slugs imported via "@/blocks/<slug>/…" (blocks are detected, never traversed)
//   files      – the page, its nearest layout and every transitively used source file inside src/app/templates
//
// Usage is determined from the TypeScript AST: type-only imports, type positions, comments, strings and unused
// imports are ignored. Barrel modules (files that only re-export) are followed per requested name, so importing
// one helper from a barrel does not pull in every private implementation behind it.

import fs from "node:fs";
import path from "node:path";
import ts from "typescript";


const CORE_MODULE = "@aideui/core";
const BLOCK_ALIASES = ["@/blocks/", "@/components/blocks/"];
const BLOCK_DIRS = ["blocks/", "src/components/blocks/"];
const SOURCE_EXTENSIONS = [".tsx", ".ts", ".jsx", ".js", ".mjs"];
const LAYOUT_FILES = SOURCE_EXTENSIONS.slice(0, 4).map(extension => "layout" + extension);
/** Request marker meaning "every export of this module" (never a valid identifier). */
const ALL = "*";
const CORE = Object.freeze({ kind: "core" });

export function createScreenIndexer({ root, blocks, components, section = "templates" }) {
  if (!["templates", "cases"].includes(section)) throw new Error("Invalid index section " + section);
  const directory = "src/app/" + section + "/";
  const valueNames = new Set(components.filter(item => item.kind === "value").map(item => item.name));
  const coreNames = new Set(components.map(item => item.name));
  const blockBySlug = new Map(blocks.map(block => [block.slug, block]));

  const moduleCache = new Map();
  const resolveCache = new Map();
  const providesCache = new Map();

  const exists = file => fs.existsSync(path.join(root, file)) && fs.statSync(path.join(root, file)).isFile();

  // Module resolution: returns { kind: "core" } | { kind: "block", slug } | { kind: "file", file } | null.
  // null means "outside the index" (npm packages, core subpaths, files outside the templates directory, assets).

  function resolve(fromFile, specifier) {
    const key = path.posix.dirname(fromFile) + "\0" + specifier;
    if (!resolveCache.has(key)) resolveCache.set(key, resolveUncached(fromFile, specifier));
    return resolveCache.get(key);
  }

  function resolveUncached(fromFile, specifier) {
    if (specifier === CORE_MODULE) return CORE;
    const alias = BLOCK_ALIASES.find(prefix => specifier.startsWith(prefix));
    if (alias) return blockTarget(specifier.slice(alias.length));

    let base;
    if (specifier.startsWith("@/")) base = path.posix.join("src", specifier.slice(2));
    else if (specifier.startsWith(".")) base = path.posix.join(path.posix.dirname(fromFile), specifier);
    else return null;

    const blockDir = BLOCK_DIRS.find(dir => base.startsWith(dir));
    if (blockDir) return blockTarget(base.slice(blockDir.length));
    // Cases can reuse live demos maintained alongside the documentation.
    if (!base.startsWith(directory) && !(section === "cases" && base.startsWith("src/app/components/"))) return null;

    const file = findSourceFile(base);
    if (file === undefined) throw new Error(`Cannot resolve "${specifier}" imported by ${fromFile}`);
    return file && { kind: "file", file };
  }

  function blockTarget(rest) {
    const slug = rest.split("/")[0];
    return blockBySlug.has(slug) ? { kind: "block", slug } : null;
  }

  /** Source file path, null for an existing non-source asset (css, json…), undefined when nothing matches. */
  function findSourceFile(base) {
    if (exists(base)) return SOURCE_EXTENSIONS.includes(path.posix.extname(base)) ? base : null;
    const candidates = [...SOURCE_EXTENSIONS.map(ext => base + ext), ...SOURCE_EXTENSIONS.map(ext => base + "/index" + ext)];
    return candidates.find(exists);
  }

  function getModule(file) {
    if (!moduleCache.has(file)) moduleCache.set(file, parseModule(file, fs.readFileSync(path.join(root, file), "utf8")));
    return moduleCache.get(file);
  }

  // Traversal.

  function indexScreen(page) {
    const entry = path.posix.normalize(page.split(path.sep).join("/"));
    if (!entry.startsWith(directory)) throw new Error("Screen entry must live under " + directory + ": " + page);
    if (!exists(entry)) throw new Error("Screen entry not found: " + page);

    const state = { components: new Set(), blocks: new Set(), evidence: new Map(), requested: new Map() };
    // Shared case navigation is not an example of the components it renders.
    const layout = section === "templates" && nearestLayout(entry);
    for (const file of layout ? [entry, layout] : [entry]) requestFile(state, file, ["default"]);

    const others = [...state.evidence.keys()].filter(file => file !== entry).sort();
    const files = [entry, ...others];
    const references = files.map(file => {
      const { components, blocks } = state.evidence.get(file);
      return { file, components: [...components].sort(), blocks: [...blocks].sort() };
    });
    return { components: [...state.components].sort(), blocks: [...state.blocks].sort(), files, references };
  }

  function nearestLayout(entry) {
    const sectionRoot = directory.slice(0, -1);
    for (let dir = path.posix.dirname(entry); ; dir = path.posix.dirname(dir)) {
      const layout = LAYOUT_FILES.map(name => dir + "/" + name).find(exists);
      if (layout) return layout;
      if (dir === sectionRoot || !dir.startsWith(directory)) return null;
    }
  }

  function request(state, file, target, names) {
    if (!target) return;
    if (target.kind === "core") {
      for (const name of names) if (valueNames.has(name)) {
        state.components.add(name);
        state.evidence.get(file).components.add(name);
      }
    } else if (target.kind === "block") {
      state.blocks.add(target.slug);
      state.evidence.get(file).blocks.add(target.slug);
    } else {
      requestFile(state, target.file, names);
    }
  }

  function requestFile(state, file, names) {
    const parsed = getModule(file);
    let seen = state.requested.get(file);
    if (!seen) {
      seen = new Set();
      state.requested.set(file, seen);
      state.evidence.set(file, { components: new Set(), blocks: new Set() });
      // A file with its own code is included as a whole, so everything its code uses is needed too.
      if (!parsed.isBarrel) for (const [specifier, depNames] of parsed.deps) request(state, file, resolve(file, specifier), depNames);
    }
    if (seen.has(ALL)) return;
    const fresh = [...names].includes(ALL) ? [ALL] : [...names].filter(name => !seen.has(name));
    for (const name of fresh) {
      seen.add(name);
      forwardExport(state, file, parsed, name);
    }
  }

  /** Follow a requested export name through re-exports to the module that actually defines it. */
  function forwardExport(state, file, parsed, name) {
    if (name === ALL) {
      for (const { specifier, imported } of parsed.reexports.values()) request(state, file, resolve(file, specifier), [imported]);
      for (const specifier of parsed.stars) request(state, file, resolve(file, specifier), [ALL]);
      return;
    }
    const reexport = parsed.reexports.get(name);
    if (reexport) return request(state, file, resolve(file, reexport.specifier), [reexport.imported]);
    if (parsed.localExports.has(name)) return;
    for (const specifier of parsed.stars) {
      const target = resolve(file, specifier);
      if (provides(target, name)) request(state, file, target, [name]);
    }
  }

  /** Whether a module target exports `name` (used to pick the right `export *` source). */
  function provides(target, name, stack = new Set()) {
    if (!target) return false;
    if (target.kind === "core") return coreNames.has(name);
    if (target.kind === "block") return blockBySlug.get(target.slug).component === name;

    const key = target.file + "\0" + name;
    if (providesCache.has(key)) return providesCache.get(key);
    if (stack.has(target.file)) return false;
    stack.add(target.file);
    const parsed = getModule(target.file);
    const result = parsed.localExports.has(name) || parsed.reexports.has(name) || parsed.stars.some(specifier => provides(resolve(target.file, specifier), name, stack));
    stack.delete(target.file);
    if (stack.size === 0) providesCache.set(key, result); // results computed inside a cycle may be partial
    return result;
  }

  return indexScreen;
}

// Module parsing (cached per file).
//   deps         – Map<specifier, Set<importedName | ALL>> for imports actually used by the file's own code
//   reexports    – Map<exportedName, { specifier, imported }> (`export { a as b } from`, `export { importedX }`)
//   stars        – specifiers of `export * from`
//   localExports – names exported by declarations in this file (including "default")
//   isBarrel     – true when the file has no code of its own, only imports / re-exports / types

function parseModule(file, text) {
  const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, scriptKind(file));
  if (sourceFile.parseDiagnostics.length) throw new Error("Cannot parse " + file + ": " + sourceFile.parseDiagnostics[0].messageText);
  const parsed = { deps: new Map(), reexports: new Map(), stars: [], localExports: new Set(), isBarrel: true };

  const imports = new Map();
  for (const statement of sourceFile.statements) if (ts.isImportDeclaration(statement)) collectImport(statement, imports);

  const ownStatements = [];
  for (const statement of sourceFile.statements) {
    if (ts.isImportDeclaration(statement)) continue;
    if (ts.isExportDeclaration(statement)) collectExport(statement, imports, parsed);
    else if (isTypeDeclaration(statement) || isDirective(statement)) continue;
    else {
      ownStatements.push(statement);
      for (const name of declaredExportNames(statement)) parsed.localExports.add(name);
    }
  }
  parsed.isBarrel = ownStatements.length === 0;

  const namespaces = new Set([...imports].filter(([, binding]) => binding.imported === ALL).map(([local]) => local));
  const usage = collectUsage(ownStatements, namespaces);
  const addDep = (specifier, name) => {
    if (!parsed.deps.has(specifier)) parsed.deps.set(specifier, new Set());
    parsed.deps.get(specifier).add(name);
  };
  for (const [local, { specifier, imported }] of imports) {
    if (usage.used.has(local)) addDep(specifier, imported);
    else for (const member of usage.members.get(local) ?? []) addDep(specifier, member);
  }
  for (const specifier of usage.dynamicImports) addDep(specifier, ALL);
  return parsed;
}

export function indexBlockComponents(files, valueNames) {
  const names = new Set();
  for (const file of files) {
    const { deps } = parseModule(file.path, file.content);
    for (const name of deps.get(CORE_MODULE) ?? []) if (valueNames.has(name)) names.add(name);
  }
  return [...names].sort();
}

// AST helpers.

function scriptKind(file) {
  const extension = path.posix.extname(file);
  if (extension === ".tsx") return ts.ScriptKind.TSX;
  if (extension === ".ts") return ts.ScriptKind.TS;
  if (extension === ".jsx") return ts.ScriptKind.JSX;
  return ts.ScriptKind.JS;
}

function collectImport(statement, imports) {
  const clause = statement.importClause;
  if (!clause || clause.isTypeOnly || !ts.isStringLiteral(statement.moduleSpecifier)) return;
  const specifier = statement.moduleSpecifier.text;
  if (clause.name) imports.set(clause.name.text, { specifier, imported: "default" });
  const bindings = clause.namedBindings;
  if (!bindings) return;
  if (ts.isNamespaceImport(bindings)) {
    imports.set(bindings.name.text, { specifier, imported: ALL });
    return;
  }
  for (const element of bindings.elements) {
    if (!element.isTypeOnly) imports.set(element.name.text, { specifier, imported: (element.propertyName ?? element.name).text });
  }
}

function collectExport(statement, imports, parsed) {
  if (statement.isTypeOnly) return;
  const specifier = statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier) ? statement.moduleSpecifier.text : undefined;
  const clause = statement.exportClause;
  if (!clause) {
    if (specifier) parsed.stars.push(specifier);
    return;
  }
  if (ts.isNamespaceExport(clause)) {
    if (specifier) parsed.reexports.set(clause.name.text, { specifier, imported: ALL });
    return;
  }
  for (const element of clause.elements) {
    if (element.isTypeOnly) continue;
    const exported = element.name.text;
    const local = (element.propertyName ?? element.name).text;
    if (specifier) parsed.reexports.set(exported, { specifier, imported: local });
    else if (imports.has(local)) parsed.reexports.set(exported, imports.get(local)); // `import { x } from …; export { x }`
    else parsed.localExports.add(exported);
  }
}

function isTypeDeclaration(node) {
  return ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node);
}

function isDirective(statement) {
  return ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression); // "use client"
}

function declaredExportNames(statement) {
  if (ts.isExportAssignment(statement)) return statement.isExportEquals ? [] : ["default"];
  const modifiers = ts.canHaveModifiers(statement) ? ts.getModifiers(statement) ?? [] : [];
  if (!modifiers.some(modifier => modifier.kind === ts.SyntaxKind.ExportKeyword)) return [];
  if (modifiers.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)) return ["default"];
  if (ts.isVariableStatement(statement)) return statement.declarationList.declarations.flatMap(declaration => bindingNames(declaration.name));
  return statement.name && ts.isIdentifier(statement.name) ? [statement.name.text] : [];
}

function bindingNames(name) {
  if (ts.isIdentifier(name)) return [name.text];
  return name.elements.flatMap(element => (ts.isOmittedExpression(element) ? [] : bindingNames(element.name)));
}

/** Identifiers referenced as values by the given statements; `ns.Member` accesses are recorded per namespace. */
function collectUsage(statements, namespaces) {
  const used = new Set();
  const members = new Map();
  const dynamicImports = [];

  const visit = node => {
    if (isTypeOnlyNode(node)) return;
    if (ts.isIdentifier(node)) {
      if (isValueReference(node)) recordIdentifier(node);
      return;
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [argument] = node.arguments;
      if (argument && ts.isStringLiteralLike(argument)) dynamicImports.push(argument.text);
    }
    ts.forEachChild(node, visit);
  };

  const recordIdentifier = node => {
    const parent = node.parent;
    if (namespaces.has(node.text) && ts.isPropertyAccessExpression(parent) && parent.expression === node) {
      if (!members.has(node.text)) members.set(node.text, new Set());
      members.get(node.text).add(parent.name.text);
    } else {
      used.add(node.text);
    }
  };

  for (const statement of statements) visit(statement);
  return { used, members, dynamicImports };
}

function isTypeOnlyNode(node) {
  if (isTypeDeclaration(node) || ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) return true;
  // Class heritage (`extends Base`) is an ExpressionWithTypeArguments whose expression is a real value.
  return ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node);
}

/** False for identifiers that are names rather than references: `a.name`, `{ name: … }`, `<X name="…">`, labels. */
function isValueReference(node) {
  const parent = node.parent;
  if (!parent) return true;
  if (ts.isPropertyAccessExpression(parent) || ts.isQualifiedName(parent)) return parent.expression === node || parent.left === node;
  if (ts.isPropertyAssignment(parent) || ts.isPropertyDeclaration(parent) || ts.isMethodDeclaration(parent) || ts.isGetAccessorDeclaration(parent) || ts.isSetAccessorDeclaration(parent) || ts.isPropertySignature(parent) || ts.isEnumMember(parent) || ts.isJsxAttribute(parent)) return parent.name !== node;
  if (ts.isBindingElement(parent)) return parent.propertyName !== node;
  if (ts.isLabeledStatement(parent) || ts.isBreakOrContinueStatement(parent)) return false;
  return true;
}

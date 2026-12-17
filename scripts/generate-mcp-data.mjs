import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { createScreenIndexer, indexBlockComponents } from "./mcp-screen-index.mjs";
import { packComponents } from "../src/lib/mcp/component-catalog.mjs";
import { loadSources } from "./llms-sources.mjs";
import { collectFiles } from "../skills/aideui-skill/scripts/source-index.mjs";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Several public exports can share one module, case or guide.
const texts = new Map();
function read(file) {
  if (!texts.has(file)) texts.set(file, fs.readFileSync(path.join(root, file), "utf8"));
  return texts.get(file);
}
const source = loadSources(root);
const guides = fs.readdirSync(path.join(root, "content/guides")).filter(file => file.endsWith(".md")).sort().map(file => {
  const content = read("content/guides/" + file);
  return { slug: file.slice(0, -3), title: content.split("\n")[0].slice(2), content, url: "https://aideui.com/guides/" + file.slice(0, -3) };
});
const blocks = source.blocks.map(block => ({ ...block, registry: JSON.parse(read("public/r/" + block.name + ".json")), slug: block.name, install: "npx shadcn@latest add https://aideui.com/r/" + block.name + ".json" }));
for (const guide of guides) for (const fence of guide.content.matchAll(/```(?:tsx?|jsx?)\n([\s\S]*?)```/g)) {
  const ast = ts.createSourceFile("guide.tsx", fence[1], ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  for (const statement of ast.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const moduleName = statement.moduleSpecifier.text;
    const bindings = statement.importClause?.namedBindings;
    if (statement.importClause?.name || !bindings || !ts.isNamedImports(bindings)) throw new Error("Only named imports supported in guides: " + guide.slug);
    const exports = moduleName === source.core.name ? source.inventory.components.map(item => item.name) : blocks.filter(item => moduleName === "@/components/blocks/" + item.slug).flatMap(item => item.registry.files.flatMap(file => [...file.content.matchAll(/export (?:function|const|interface|type) (\w+)/g)].map(match => match[1])));
    for (const binding of bindings.elements) if (!exports.includes((binding.propertyName ?? binding.name).text)) throw new Error("Unknown guide import: " + guide.slug + " " + binding.name.text);
  }
}
// Components documented with an ApiBlock on /components/<slug>, even when no case page uses them yet.
const documentedOn = Object.entries(Object.groupBy(fs.readdirSync(path.join(root, "src/app/components"), { withFileTypes: true }).filter(entry => entry.isDirectory()).flatMap(entry => fs.readdirSync(path.join(root, "src/app/components", entry.name)).filter(file => file.endsWith(".tsx")).flatMap(file => [...read(`src/app/components/${entry.name}/${file}`).matchAll(/<ApiBlock\b[^>]*\btitle="([A-Z]\w*)"/g)].map(match => ({ name: match[1], slug: entry.name })))), item => item.name)).reduce((map, [name, entries]) => ({ ...map, [name]: [...new Set(entries.map(entry => entry.slug))] }), {});
const moduleDefaults = new Map();
const moduleChoices = new Map();
// Only advertise exhaustive string unions. Don't infer options from an example or an open union.
function stringChoices(node) {
  if (!ts.isUnionTypeNode(node)) return;
  const values = node.types.filter(type => type.kind !== ts.SyntaxKind.UndefinedKeyword);
  if (values.length && values.every(type => ts.isLiteralTypeNode(type) && ts.isStringLiteral(type.literal))) return values.map(type => type.literal.text);
}
function defaultsFrom(file) {
  if (moduleDefaults.has(file)) return moduleDefaults.get(file);
  const ast = ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const aliases = new Map();
  for (const node of ast.statements) if (ts.isTypeAliasDeclaration(node)) {
    const choices = stringChoices(node.type);
    if (choices) aliases.set(node.name.text, choices);
  }
  moduleChoices.set(file, aliases);
  const byName = new Map();
  function visit(node) {
    if (ts.isFunctionDeclaration(node) && node.name) {
      const defaults = byName.get(node.name.text) ?? {};
      for (const { name } of node.parameters) {
        if (!ts.isObjectBindingPattern(name)) continue;
        for (const binding of name.elements) {
          if (binding.initializer) defaults[binding.name.getText(ast)] = binding.initializer.getText(ast);
        }
      }
      byName.set(node.name.text, defaults);
    }
    ts.forEachChild(node, visit);
  }
  visit(ast);
  moduleDefaults.set(file, byName);
  return byName;
}
const indexCase = createScreenIndexer({ root, blocks, components: source.inventory.components, section: "cases" });
const casesByName = new Map();
for (const entry of source.cases) {
  const usage = indexCase(entry.file);
  for (const name of usage.components) {
    if (!casesByName.has(name)) casesByName.set(name, []);
    casesByName.get(name).push(entry);
  }
}
const componentDetails = item => {
  const content = read(item.source);
  const defaults = defaultsFrom(item.source).get(item.name) ?? {};
  const cases = casesByName.get(item.name) ?? [];
  return { defaults, defaultsEvidence: Object.keys(defaults).length ? "源码函数参数初始化表达式" : "未提取到函数参数默认值；请核对 sourceCode，不推断", sourceCode: content, cases: cases.map(entry => "/cases/" + entry.route), docs: documentedOn[item.name] ?? [], examples: cases.slice(0, 1).map(entry => ({ source: entry.file, code: read(entry.file) })) };
};
const labels = Object.fromEntries([...read("src/app/components/_labels.ts").matchAll(/"([^"]+)":\s*"([^"（]+)（/g)].map(match => [match[1], match[2]]));
const families = Object.fromEntries([...read("src/app/_components/kit-nav.ts").matchAll(/slug: "([^"]+)", label: "([^"]+)"/g)].map(match => [match[1], match[2]]));
const componentLabels = item => {
  const caseSlugs = item.cases.map(route => route.replace("/cases/", ""));
  return { label: labels[item.name] ?? "", family: caseSlugs.map(slug => families[slug]).filter(Boolean).join("、") };
};
const components = source.inventory.components.map(item => ({ ...item, ...componentDetails(item), slug: item.name, import: "import { " + (item.kind === "type" ? "type " : "") + item.name + " } from \"" + source.core.name + "\";", coreVersion: source.core.version, documentation: read("skills/aideui-skill/references/components/" + path.basename(item.module) + ".md"), related: source.inventory.components.filter(other => other.module === item.module && other.name !== item.name).map(other => other.name) }));
const propChoices = {};
for (const component of components) {
  Object.assign(component, componentLabels(component));
  const aliases = moduleChoices.get(component.source);
  for (const prop of component.props) {
    const choices = aliases.get(prop.type.replace(/ \| undefined$/, ""));
    if (choices) (propChoices[component.name] ??= {})[prop.name] = choices;
  }
}
// Copy-prompt task briefs: which core components each page with a copy button documents, plus short snippets from the page itself.
// Order: ApiBlock titles, AdditionalComponentApi titles, then first use inside the page's code-snippet constants (and those of the kit-example components it renders).
const parseTsx = file => ts.createSourceFile(file, read(file), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const codeConstants = ast => {
  const constants = new Map();
  for (const statement of ast.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      const init = declaration.initializer;
      if (!ts.isIdentifier(declaration.name) || !init) continue;
      if (ts.isNoSubstitutionTemplateLiteral(init) || ts.isStringLiteral(init)) constants.set(declaration.name.text, init.text);
      else if (ts.isTemplateExpression(init) && init.templateSpans.every(span => ts.isIdentifier(span.expression) && constants.has(span.expression.text))) constants.set(declaration.name.text, init.head.text + init.templateSpans.map(span => constants.get(span.expression.text) + span.literal.text).join(""));
    }
  }
  return constants;
};
const isSnippet = text => /^\s*<[A-Z]/.test(text);
const pageSnippets = file => {
  const ast = parseTsx(file);
  const snippets = [...codeConstants(ast).values()].filter(isSnippet);
  // Kit-example components imported from a sibling "../_*" module: take the snippets their DocExamples render.
  for (const statement of ast.statements) {
    if (!ts.isImportDeclaration(statement) || !statement.moduleSpecifier.text.startsWith("../_")) continue;
    const names = statement.importClause?.namedBindings && ts.isNamedImports(statement.importClause.namedBindings) ? statement.importClause.namedBindings.elements.map(element => element.name.text).filter(name => name.endsWith("Examples") && ast.text.includes("<" + name)) : [];
    if (!names.length) continue;
    const moduleFile = path.posix.join(path.posix.dirname(file), statement.moduleSpecifier.text) + ".tsx";
    const moduleAst = parseTsx(moduleFile);
    const constants = codeConstants(moduleAst);
    for (const node of moduleAst.statements) if (ts.isFunctionDeclaration(node) && names.includes(node.name?.text)) for (const match of node.getText(moduleAst).matchAll(/\bcode=\{(\w+)\}/g)) if (isSnippet(constants.get(match[1]) ?? "")) snippets.push(constants.get(match[1]));
  }
  return { text: ast.text, snippets: snippets.map(text => text.trim()) };
};
const additionalApiTitles = Object.fromEntries([...read("src/app/components/_additional-component-api.tsx").matchAll(/^  ([\w-]+): \[(.*)$/gm)].map(match => [match[1], [...match[2].matchAll(/title: "([A-Z]\w*)"/g)].map(title => title[1])]));
const valueNames = new Set(components.filter(item => item.kind === "value").map(item => item.name));
const iconNames = new Set([...read("core/src/icons.tsx").matchAll(/^export const (\w+) = createAideIcon\(/gm)].map(match => match[1]));
if (!iconNames.size) throw new Error("No icons found in core/src/icons.tsx");
const GLOBALS = new Set(["console", "Math", "Date", "JSON", "Number", "String", "Array", "Object", "Boolean", "undefined", "window", "document", "Intl", "Promise", "setTimeout", "true", "false", "null"]);
// What a snippet needs besides AideUI components: JSX tags that are not core exports, and free variables (avatar, setPage…).
const snippetNeeds = code => {
  const ast = ts.createSourceFile("snippet.tsx", "<>\n" + code + "\n</>", ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  if (ast.parseDiagnostics.length) return null;
  const tags = new Set();
  const declared = new Set();
  const used = new Set();
  const visit = node => {
    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && ts.isIdentifier(node.tagName) && /^[A-Z]/.test(node.tagName.text)) tags.add(node.tagName.text);
    if ((ts.isParameter(node) || ts.isBindingElement(node) || ts.isVariableDeclaration(node)) && ts.isIdentifier(node.name)) declared.add(node.name.text);
    if (ts.isIdentifier(node)) {
      const parent = node.parent;
      const named = (ts.isPropertyAccessExpression(parent) && parent.name === node) || (ts.isPropertyAssignment(parent) && parent.name === node) || ts.isJsxAttribute(parent) || ((ts.isJsxOpeningElement(parent) || ts.isJsxSelfClosingElement(parent) || ts.isJsxClosingElement(parent)) && parent.tagName === node) || ((ts.isParameter(parent) || ts.isBindingElement(parent) || ts.isVariableDeclaration(parent)) && parent.name === node);
      if (!named) used.add(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
  const all = [...tags];
  return { components: all.filter(name => valueNames.has(name)), icons: all.filter(name => iconNames.has(name)), others: all.filter(name => !valueNames.has(name) && !iconNames.has(name)), variables: [...used].filter(name => !declared.has(name) && !GLOBALS.has(name) && !tags.has(name)) };
};
const exampleFor = (name, snippets) => {
  const opens = new RegExp("<" + name + "[\\s/>]");
  const code = snippets.find(snippet => opens.test(snippet.slice(0, name.length + 2)) && snippetNeeds(snippet)) ?? snippets.find(snippet => opens.test(snippet) && snippetNeeds(snippet));
  return code ? { component: name, code, ...snippetNeeds(code) } : null;
};
const pageUsage = file => {
  if (!fs.existsSync(path.join(root, file))) return { components: [], examples: [] };
  const { text, snippets } = pageSnippets(file);
  const order = [];
  const add = name => { if (valueNames.has(name) && !order.includes(name)) order.push(name); };
  for (const match of text.matchAll(/<ApiBlock\b[^>]*\btitle="([A-Z]\w*)"/g)) add(match[1]);
  for (const match of text.matchAll(/<AdditionalComponentApi\b[^>]*\bfamily="([\w-]+)"/g)) for (const name of additionalApiTitles[match[1]] ?? []) add(name);
  for (const snippet of snippets) for (const match of snippet.matchAll(/<([A-Z]\w*)[\s/>]/g)) add(match[1]);
  return { components: order, examples: order.map(name => exampleFor(name, snippets)).filter(Boolean) };
};
const familyFallback = slug => components.filter(item => item.kind === "value" && /^[A-Z]/.test(item.name) && (item.cases.includes("/cases/" + slug) || item.docs.includes(slug))).sort((left, right) => Number(right.oneShotDefault) - Number(left.oneShotDefault) || right.props.length - left.props.length).map(item => item.name);
const copyPage = file => fs.existsSync(path.join(root, file)) && /<PageHeading\b/.test(read(file));
const familySlugs = [...new Set([...Object.keys(families), ...["components", "cases"].flatMap(section => fs.readdirSync(path.join(root, "src/app", section), { withFileTypes: true }).filter(entry => entry.isDirectory() && copyPage(`src/app/${section}/${entry.name}/page.tsx`)).map(entry => entry.name))])];
const kitFamilies = familySlugs.map(slug => {
  const sections = ["components", "cases"].filter(section => copyPage(`src/app/${section}/${slug}/page.tsx`));
  const heading = sections.map(section => read(`src/app/${section}/${slug}/page.tsx`).match(/<PageHeading\s+title="([^"]+)"/)?.[1]).find(Boolean);
  const usage = pageUsage(`src/app/components/${slug}/page.tsx`);
  const family = { slug, label: families[slug] ?? heading ?? slug, sections, components: usage.components.length ? usage.components : familyFallback(slug), examples: usage.examples };
  if (sections.length && !family.components.length) throw new Error("Copy-prompt family has no core components: " + slug);
  return family;
}).filter(family => family.sections.length);
const agentMeta = parseTsx("src/app/agent/_kit/_agent-meta.ts");
const agentEntries = [];
ts.forEachChild(agentMeta, function visit(node) {
  if (ts.isVariableDeclaration(node) && node.name.getText(agentMeta) === "AGENT_ENTRIES" && node.initializer && ts.isArrayLiteralExpression(node.initializer)) {
    for (const element of node.initializer.elements) {
      const field = name => element.properties.find(property => property.name?.getText(agentMeta) === name)?.initializer;
      const apis = field("apis").elements.map(item => item.text);
      const named = field("title").text.match(/^[A-Z]\w*/)?.[0];
      const entry = { slug: field("slug").text, title: field("title").text, summary: field("summary").text, components: (apis.length ? apis : [named]).filter(name => valueNames.has(name)) };
      if (!entry.components.length) throw new Error("Copy-prompt agent entry has no core components: " + entry.slug);
      agentEntries.push(entry);
    }
  }
  ts.forEachChild(node, visit);
});
if (!agentEntries.length) throw new Error("AGENT_ENTRIES not found");
const staticCopyRoutes = ["docs", "guides", "agent"].flatMap(section => collectFiles(root, "src/app/" + section).filter(file => file.endsWith("/page.tsx") && !file.includes("[") && /<(?:DocHeader|PageHeading)\b/.test(read(file))).map(file => path.posix.dirname(file).replace(/^src\/app\//, "")));
const generalPages = [...staticCopyRoutes, ...guides.map(guide => "guides/" + guide.slug)].sort();
const rootPackage = JSON.parse(read("package.json"));
const siteEnvironment = { next: rootPackage.dependencies.next.replace(/^\^/, ""), node: rootPackage.engines.node };
const knownScreenTitles = Object.fromEntries(blocks.flatMap(block => block.registry.meta?.screens ?? []).map(screen => [screen.href, screen.title]));
const screenTitle = content => content.match(/(?:pageTitle|current)=\{?"([^"]{2,40})"/)?.[1] ?? content.match(/<PageTitleToolbar[^>]*?\stitle="([^"]{2,40})"/)?.[1] ?? content.match(/<h1[^>]*>\s*([^<{]{2,40})</)?.[1]?.trim();
const blockComponents = Object.fromEntries(blocks.map(block => [block.slug, indexBlockComponents(block.registry.files, valueNames)]));
const indexScreen = createScreenIndexer({ root, blocks, components });
const screenSources = {};
const pageFiles = new Set(source.templates.map(item => item.file));
const screens = source.templates.map(item => {
  const content = read(item.file);
  const { files, ...usage } = indexScreen(item.file);
  for (const file of files) if (!pageFiles.has(file)) screenSources[file] ??= read(file);
  const route = "/templates" + (item.route ? "/" + item.route : "");
  const routePattern = route.includes("[");
  return {
    slug: item.route || "index", title: item.route ? knownScreenTitles[route] ?? screenTitle(content) ?? item.route : "模板索引",
    source: item.file, route, previewUrl: routePattern ? null : "https://aideui.com" + route, routePattern,
    ...usage, sourceCode: content,
  };
});
const rules = source.references.filter(item => item.file !== "skills/aideui-skill/SKILL.md").map(item => ({ slug: item.file.replace("skills/aideui-skill/references/", "").replace(/\.md$/, ""), title: item.content.split("\n").find(line => line.startsWith("# "))?.slice(2) ?? item.file, content: item.content, source: item.file }));
const tokenBlock = (css, selector) => css.slice(css.indexOf(selector)).split("\n}")[0];
const tokensCss = read("core/src/styles/tokens.css");
const tokens = [["primitive", ":root {"], ["semantic", ":root,\n[data-theme=\"light\"] {"], ["dark", "[data-theme=\"dark\"] {"]].flatMap(([layer, selector]) => [...tokenBlock(tokensCss, selector).matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)].filter(match => !match[1].startsWith("--forge-")).map(match => ({ name: match[1], value: match[2].trim(), layer, ...(match[1].startsWith("--fg-") ? { tailwind: match[1].slice(2) } : {}) })));
if (!tokens.some(token => token.name === "--accent")) throw new Error("Semantic tokens not found in tokens.css");
const data = { schemaVersion: 2, coreVersion: source.core.version, corePeers: source.core.peerDependencies, ...packComponents(components), propChoices, icons: [...iconNames].sort(), siteEnvironment, families: kitFamilies, agentEntries, generalPages, blocks, blockComponents, screens, screenSources, rules, guides, tokens };
const target = path.join(root, "src/lib/mcp/data.json");
const output = JSON.stringify(data, null, 2) + "\n";
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, output);
console.log("MCP data and guide imports verified: " + components.length + " exports, " + blocks.length + " blocks, " + screens.length + " screens, " + guides.length + " guides, " + kitFamilies.length + " families, " + agentEntries.length + " agent entries, " + tokens.length + " tokens");

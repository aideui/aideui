import inventory from "../docs/for-agents/inventory.json" with { type: "json" };
import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import ts from "typescript";

// Keep these examples independent of the generator. Each line must either compile
// or fail with its own diagnostic; an unresolved import must never count as a rejection.
const cases = [];
const accept = jsx => cases.push({ jsx, codes: [] });
const reject = jsx => cases.push({ jsx, codes: [2322] });

const action = '{label: "Save"}';
const both = `primaryAction={${action}} secondaryAction={${action}}`;
const preset = 'title="Project" breadcrumbItems={[]}';
for (const mode of ["overview", "collection", "detail", "action"]) {
  const buttons = mode === "action" ? both : "";
  accept(`<PageTitleToolbar variant="${mode}" ${preset} ${buttons} />`);
  reject(`<PageTitleToolbar variant="${mode}" title="Project" ${buttons} />`);
  reject(`<PageTitleToolbar variant="${mode}" breadcrumbItems={[]} ${buttons} />`);
}
accept('<PageTitleToolbar title="Project" breadcrumbs="Home" actions="Save" className="legacy" />');
reject('<PageTitleToolbar actions="Save" />');
reject(`<PageTitleToolbar variant="overview" ${preset} secondaryAction={${action}} />`);
reject(`<PageTitleToolbar variant="collection" ${preset} menuAction={{}} />`);
reject(`<PageTitleToolbar variant="detail" ${preset} dateAction={{}} />`);
reject(`<PageTitleToolbar variant="action" ${preset} primaryAction={${action}} />`);
reject(`<PageTitleToolbar variant="action" ${preset} secondaryAction={${action}} />`);
reject(`<PageTitleToolbar variant="action" ${preset} ${both} subtitle="Draft" />`);

const review = ['avatar="avatar.png"', 'name="Li"', 'date="Today"', 'rating={5}', 'content="Good"'];
const base = review.join(" ");
accept(`<ReviewItem ${base} />`);
accept(`<ReviewItem variant="regular" ${base} subtitle="New" />`);
accept(`<ReviewItem variant="card" ${base} onMenuClick={() => {}} menuLabel="Edit" width="full" />`);
for (const variant of ['variant="card"', 'variant="regular"']) {
  for (const missing of review) reject(`<ReviewItem ${variant} ${review.filter(attr => attr !== missing).join(" ")} />`);
}
reject(`<ReviewItem variant="regular" ${base} menuLabel="Edit" />`);
reject(`<ReviewItem variant="card" ${base} subtitle="New" />`);

for (const name of ["SelectOption", "Combobox", "ToggleGroup", "TreeSelect"]) {
  const data = name === "TreeSelect" ? "nodes={[]}" : "options={[]}";
  const multi = name === "SelectOption" ? 'type="multiple"' : "multiple";
  accept(`<${name} ${data} value="a" onChange={v => v?.toUpperCase()} />`);
  accept(`<${name} ${data} ${multi} value={["a"]} onChange={v => v.join(",")} />`);
  reject(`<${name} ${data} value={["a"]} />`);
  reject(`<${name} ${data} ${multi} value="a" />`);
  reject(`<${name} ${data} ${multi} onChange={(v: string) => v} />`);
}

const file = path.resolve("branch-examples.tsx");
const source = [
  'import { PageTitleToolbar, ReviewItem, SelectOption, Combobox, ToggleGroup, TreeSelect } from "@aideui/core";',
  ...cases.map(({ jsx }) => jsx + ";"),
].join("\n");

for (const entry of ["dist/index.d.ts", "src/index.ts"]) {
  test(`public component branch contracts via ${entry} (${cases.length} examples)`, () => {
    const options = {
      strict: true, noEmit: true, skipLibCheck: true, types: [],
      target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler, jsx: ts.JsxEmit.ReactJSX,
      ...(entry === "src/index.ts" && { paths: { "@aideui/core": [path.resolve("core", entry)] } }),
    };
    const host = ts.createCompilerHost(options);
    const read = host.readFile;
    host.readFile = name => name === file ? source : read(name);
    const program = ts.createProgram([file], options, host);
    assert.ok(program.getSourceFile(path.resolve("core", entry)), `Expected public import to resolve to ${entry}`);
    verifyInventory(program, entry);
    const actual = cases.map(() => []);
    const unexpected = [];
    for (const diagnostic of ts.getPreEmitDiagnostics(program)) {
      const line = diagnostic.file?.fileName === file && diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line;
      if (line && actual[line - 1]) actual[line - 1].push(diagnostic.code);
      else unexpected.push(ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"));
    }
    assert.deepEqual(unexpected, []);
    cases.forEach(({ jsx, codes }, index) => assert.deepEqual(actual[index], codes, jsx));
  });
}

function verifyInventory(program, entry) {
  const checker = program.getTypeChecker();
  const entrySymbol = checker.getSymbolAtLocation(program.getSourceFile(path.resolve("core", entry)));
  const symbols = checker.getExportsOfModule(entrySymbol);
  const byName = new Map(inventory.components.map(item => [item.name, item]));
  assert.equal(byName.size, inventory.components.length);
  assert.equal(byName.size, symbols.length);
  for (const exported of symbols) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    const item = byName.get(exported.name);
    assert.ok(item, exported.name);
    assert.equal(item.kind, symbol.flags & ts.SymbolFlags.Value ? "value" : "type", item.name);
    const decl = symbol.valueDeclaration ?? symbol.declarations[0];
    const parameter = checker.getTypeOfSymbolAtLocation(symbol, decl).getCallSignatures()[0]?.parameters[0];
    const input = item.kind === "type" ? checker.getDeclaredTypeOfSymbol(symbol) :
      parameter && checker.getTypeOfSymbolAtLocation(parameter, decl);
    if (!input?.isUnion() || !input.types.every(t => (t.isIntersection() || t.flags & ts.TypeFlags.Object) && !checker.isArrayType(t))) {
      assert.equal(item.branches, undefined, item.name);
      if (item.kind === "value" && input && !input.isUnion() && !checker.isArrayType(input) && input.flags & ts.TypeFlags.Object) {
        assert.deepEqual(item.props.map(p => p.name).sort(), input.getProperties().map(p => p.name).sort(), item.name);
      }
      continue;
    }
    const fields = new Set(input.types.flatMap(t => t.getProperties().map(p => p.name)));
    assert.deepEqual(item.props.map(p => p.name).sort(), [...fields].sort(), item.name);
    assert.equal(item.branches.length, input.types.length);
    assert.equal(new Set(item.branches.map(b => b.label)).size, input.types.length);
    // Declaration emit can reorder union members. Compare by the contract rather than position.
    const expected = input.types.map(t => t.getProperties().map(p => p.name + (p.flags & ts.SymbolFlags.Optional ? "?" : "!")).sort().join(","));
    const actual = item.branches.map(b => b.props.map(p => p.name + (p.optional ? "?" : "!")).sort().join(","));
    assert.deepEqual(actual.sort(), expected.sort(), item.name);
    for (const prop of item.props) {
      assert.equal(prop.optional, input.types.some(t => !t.getProperty(prop.name) || Boolean(t.getProperty(prop.name).flags & ts.SymbolFlags.Optional)), item.name + "." + prop.name);
    }
  }
}

test("generated branch data keeps conditional requirements, unavailable fields and exact callbacks", () => {
  const find = name => inventory.components.find(item => item.name === name);
  const toolbar = find("PageTitleToolbar");
  assert.equal(toolbar.props.length, 13);
  assert.equal(toolbar.branches.length, 5);
  assert.deepEqual(toolbar.branches, find("PageTitleToolbarProps").branches);
  const required = b => b.props.filter(p => !p.optional).map(p => p.name).sort();
  for (const b of toolbar.branches) {
    const preset = b.label !== "省略 variant";
    const action = b.label === 'variant="action"';
    assert.deepEqual(required(b), ["title", ...(preset ? ["variant", "breadcrumbItems"] : []), ...(action ? ["primaryAction", "secondaryAction"] : [])].sort());
    if (action) assert.deepEqual(b.props.filter(p => p.forbidden).map(p => p.name).sort(), ["dateAction", "menuAction", "subtitle"]);
    if (!preset) assert.equal(b.props.find(p => p.name === "variant").forbidden, true);
  }
  const review = find("ReviewItem");
  assert.equal(review.props.length, 14);
  assert.equal(review.branches.length, 2);
  for (const b of review.branches) {
    const card = b.label === 'variant="card"';
    assert.deepEqual(required(b), ["avatar", "content", "date", "name", "rating", ...(card ? ["variant"] : [])]);
    for (const name of ["onMenuClick", "menuLabel", "width"]) assert.equal(b.props.some(p => p.name === name), card);
    assert.equal(b.props.some(p => p.name === "subtitle"), !card);
  }
  for (const name of ["SelectOption", "Combobox", "TreeSelect", "ToggleGroup"]) {
    const { branches } = find(name);
    for (const branch of branches) {
      const multiple = /multiple=true|type="multiple"/.test(branch.label);
      for (const key of ["value", "onChange"]) assert.equal(branch.props.find(p => p.name === key).type.includes("string[]"), multiple);
    }
  }
});

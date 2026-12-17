// Keep src/icons.tsx as the single source for public declarations and icon names.
// Turbopack retains every top-level factory call in a shared module, even with
// PURE annotations. Separate entries let consumers drop unused Solar imports.
import fs from "node:fs";
import ts from "typescript";

export function iconModules(source) {
  const file = ts.createSourceFile("icons.tsx", source, ts.ScriptTarget.Latest, true);
  const imports = new Map();
  const shared = [];
  const modules = new Map();
  const barrel = [];

  for (const node of file.statements) {
    const line = node.getText();
    if (ts.isTypeAliasDeclaration(node)) continue;
    if (ts.isImportDeclaration(node)) {
      const bindings = node.importClause?.namedBindings;
      if (!node.importClause?.isTypeOnly && node.moduleSpecifier.text.startsWith("@solar-icons/react/")) {
        if (!bindings || !ts.isNamedImports(bindings) || bindings.elements.length !== 1) {
          throw new Error("Expected a single Solar icon import: " + line);
        }
        imports.set(bindings.elements[0].name.text, line);
      } else shared.push(line);
      continue;
    }
    if (ts.isFunctionDeclaration(node) && node.name?.text === "createAideIcon") {
      shared.push("export " + line);
      continue;
    }
    const match = /^export const (\w+) = createAideIcon\((\w+), "(\w+)"\);$/.exec(line);
    if (!match || !imports.has(match[2])) throw new Error("Unsupported src/icons.tsx statement: " + line);
    const [, name, alias] = match;
    modules.set(name + ".ts", [imports.get(alias), 'import { createAideIcon } from "./factory.js";', line].join("\n"));
    barrel.push(`export { ${name} } from "./icons/${name}.js";`);
  }
  if (!barrel.length || !shared.some(line => line.startsWith("export function createAideIcon"))) {
    throw new Error("Missing icon exports or factory in src/icons.tsx");
  }
  modules.set("factory.tsx", shared.join("\n"));
  return { modules, barrel: barrel.join("\n") };
}

const directory = "tmp/icon-modules";
export function generateIconEntries() {
  const { modules, barrel } = iconModules(fs.readFileSync("src/icons.tsx", "utf8"));
  fs.mkdirSync(directory + "/icons", { recursive: true });
  const entries = {};
  function write(file, source) {
    const target = directory + "/" + file;
    if (!fs.existsSync(target) || fs.readFileSync(target, "utf8") !== source) fs.writeFileSync(target, source);
    entries[file.replace(/\.tsx?$/, "")] = target;
  }
  for (const [name, source] of modules) write("icons/" + name, source);
  write("icons.ts", barrel);
  return entries;
}

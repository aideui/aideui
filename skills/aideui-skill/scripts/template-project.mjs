// A complete project needs the matching local source tree, public assets and Core build.
// Keep single-page inspection usable without installing TypeScript into the Skill.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { collectFiles, localRoot, listPages } from "./source-index.mjs";

export const projects = ["crm-template", "ecommerce", "finance-template", "project-template", "business", "micellaneous-template", "task-board", "ai-chat"];

const read = file => fs.readFileSync(path.join(localRoot, file), "utf8");
const json = file => JSON.parse(read(file));
const packages = ["react", "react-dom", "next", "@solar-icons/react", "@aideui/core"];
const dev = ["@types/node", "@types/react", "@types/react-dom", "typescript", "tailwindcss", "@tailwindcss/postcss", "@tailwindcss/typography"];

export async function projectManifest(project) {
  if (!localRoot) throw new Error("Set AIDEUI_REPO_DIR to an installed AideUI checkout for project extraction.");
  if (!projects.includes(project)) throw new Error("Expected one of: " + projects.join(", "));
  const ts = createRequire(path.resolve(localRoot, "package.json"))("typescript");
  const routes = (await listPages("templates")).filter(({ route }) => route.split("/")[0] === project);
  if (!routes.length) throw new Error("No routes for " + project);
  const files = new Set(), assets = new Set(), dependencies = new Set(packages), external = new Set();
  const exists = file => fs.statSync(path.join(localRoot, file), { throwIfNoEntry: false })?.isFile();
  function visit(file) {
    if (files.has(file)) return;
    files.add(file);
    const text = read(file);
    const tree = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
    function resolve(specifier) {
      if (!specifier.startsWith(".") && !specifier.startsWith("@/")) {
        dependencies.add(specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/"));
        return;
      }
      const base = specifier.startsWith("@/blocks/") ? specifier.slice(2) :
        specifier.startsWith("@/") ? "src/" + specifier.slice(2) : path.posix.join(path.posix.dirname(file), specifier);
      if (!/^(src|blocks)\//.test(base) || base.split("/").includes("..")) throw new Error("Unexpected import " + specifier);
      const target = ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.tsx"].map(s => base + s).find(exists);
      if (!target) throw new Error("Unresolved " + specifier + " in " + file);
      visit(target);
    }
    function scan(node) {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier) resolve(node.moduleSpecifier.text);
      if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
        if (!ts.isStringLiteralLike(node.arguments[0])) throw new Error("Nonliteral import in " + file);
        resolve(node.arguments[0].text);
      }
      if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node)) {
        if (/^https?:\/\//.test(node.text) && URL.canParse(node.text)) external.add(new URL(node.text).origin);
        if (node.text.startsWith("/images/")) {
          const name = "public" + node.text.split(/[?#]/)[0];
          if (name.split("/").includes("..")) throw new Error("Unexpected image path " + name);
          if (ts.isTemplateHead(node) || name.endsWith("/")) {
            const dir = name.slice(0, name.lastIndexOf("/"));
            for (const asset of collectFiles(localRoot, dir)) assets.add(asset);
          } else if (exists(name)) assets.add(name);
          else throw new Error("Missing " + name + " in " + file);
        }
      }
      ts.forEachChild(node, scan);
    }
    scan(tree);
  }
  for (const { file } of routes) {
    visit(file);
    for (let dir = path.posix.dirname(file); dir.startsWith("src/app/templates"); dir = path.posix.dirname(dir)) {
      if (exists(dir + "/layout.tsx")) visit(dir + "/layout.tsx");
    }
  }
  const versions = names => Object.fromEntries([...names].sort().map(name => [name,
    json(name === "@aideui/core" ? "core/package.json" : "node_modules/" + name + "/package.json").version]));
  return { project, routes, files: [...files].sort(), assets: [...assets].sort(), externalOrigins: [...external].sort(),
    styles: ["src/app/globals.css", "@aideui/core/styles.css"], dependencies: versions(dependencies), devDependencies: versions(dev) };
}

export async function extractProject(project, outDir, coreTarball) {
  if (!outDir || !coreTarball || !fs.statSync(coreTarball).isFile()) throw new Error("Supply --out-dir and --core-tarball from the same checkout.");
  const manifest = await projectManifest(project);
  if (fs.existsSync(outDir) && fs.readdirSync(outDir).length) throw new Error("Destination must be empty: " + outDir);
  // Inspect the local archive without unpacking it. A concurrent build may leave a
  // syntactically valid tarball without declarations or CSS.
  const archive = path.resolve(coreTarball);
  const entries = new Set(execFileSync("tar", ["-tzf", archive], { encoding: "utf8" }).trim().split(/\r?\n/));
  for (const file of ["package.json", "dist/index.js", "dist/index.d.ts", "dist/styles.css", "dist/icons.js", "dist/icons.d.ts"]) {
    if (!entries.has("package/" + file)) throw new Error("Missing " + file + " in Core archive. Finish core:build before npm pack.");
  }
  const pkg = JSON.parse(execFileSync("tar", ["-xOzf", archive, "package/package.json"], {encoding:"utf8"}));
  if (pkg.name !== "@aideui/core" || pkg.version !== manifest.dependencies["@aideui/core"]) throw new Error("Core archive name or version does not match the checkout.");
  function write(file, contents) {
    const output = path.join(outDir, file);
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.writeFileSync(output, typeof contents === "string" || Buffer.isBuffer(contents) ? contents : JSON.stringify(contents, null, 2) + "\n", {flag:"wx"});
  }
  for (const file of [...manifest.files, ...manifest.assets]) write(file, fs.readFileSync(path.join(localRoot, file)));
  write("aideui-core.tgz", fs.readFileSync(coreTarball));
  write("package.json", { name: "aideui-" + project, private:true, scripts: {dev:"next dev",build:"next build --webpack",start:"next start"},
    dependencies: {...manifest.dependencies, "@aideui/core":"file:./aideui-core.tgz"}, devDependencies:manifest.devDependencies });
  const config = json("core/fixtures/next-consumer/tsconfig.json");
  config.compilerOptions.paths = {"@/blocks/*":["./blocks/*"], "@/*":["./src/*"]};
  write("tsconfig.json", config);
  write("postcss.config.mjs", read("core/fixtures/next-consumer/postcss.config.mjs"));
  write("src/app/layout.tsx", 'import "./globals.css";\nexport default function Layout({children}:{children:React.ReactNode}) { return <html lang="zh"><body>{children}</body></html>; }\n');
  write("src/app/globals.css", read("src/app/globals.css")
    .replace("../../core/src/styles/tokens.css","@aideui/core/styles.css")
    .replace("../../core/src","../../node_modules/@aideui/core/dist")
    .replace(/\/\* Showcase .*?\*\//, "/* Scan the installed Core and copied Blocks. */"));
  write("template-manifest.json", manifest);
  return manifest;
}

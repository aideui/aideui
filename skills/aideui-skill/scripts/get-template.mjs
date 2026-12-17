#!/usr/bin/env node
import { posix as path } from "node:path";
import { readSource, sourceIndex } from "./source-index.mjs";

const root = "src/app/templates";
const staticImport = /(?:^|;)[ \t]*(?:import|export)\s+(?:[^;"']*?\bfrom\s*)?["']((?:\.{1,2}\/|@\/app\/templates\/|@\/blocks\/|@\/lib\/|@\/app\/_demos\/)[^"'\n]+)["']/gm;

function nearestLayout(file, files) {
  for (let dir = path.dirname(file); dir.startsWith(root); dir = path.dirname(dir)) {
    const layout = dir + "/layout.tsx";
    if (files.has(layout)) return layout;
  }
}

async function run(routes) {
  if (routes[0] === "--project") {
    const { projectManifest, extractProject } = await import("./template-project.mjs");
    const [, project, option, out, tarFlag, tarball] = routes;
    if (routes.length === 2) {
      console.log(JSON.stringify(await projectManifest(project), null, 2));
      return;
    }
    if (routes.length !== 6 || option !== "--out-dir" || tarFlag !== "--core-tarball") {
      throw new Error("Usage: get-template.mjs --project <group> [--out-dir <empty> --core-tarball <local tgz>]");
    }
    const manifest = await extractProject(project, out, tarball);
    console.log(project + " (" + manifest.routes.length + " routes) -> " + out + "/template-manifest.json");
    return;
  }
  if (!routes.length) throw new Error("Usage: node get-template.mjs <route> [route...]");
  const { pages, files } = await sourceIndex("templates");
  const printed = new Set();
  async function printSource(file, label) {
    if (label && printed.has(file)) return;
    printed.add(file);
    const source = await readSource(file);
    if (label) console.log("\n# " + label + ": " + file);
    console.log(source);
    for (const [, specifier] of source.matchAll(staticImport)) {
      if (specifier.startsWith("@/blocks/") || specifier.startsWith("@/app/_demos/") || specifier === "@/lib/asset") {
        const dep = specifier.startsWith("@/blocks/") ? specifier.slice(2) + ".tsx" : "src/" + specifier.slice(2) + ".ts";
        await printSource(dep, "Dependency");
        continue;
      }
      const base = specifier.startsWith("@/") ? path.join("src", specifier.slice(2)) : path.join(path.dirname(file), specifier);
      if (!base.startsWith(root + "/")) continue;
      const target = ["", ".ts", ".tsx", "/index.ts", "/index.tsx"].map(suffix => base + suffix).find(name => files.has(name));
      if (!target) throw new Error("Missing template dependency: " + specifier + " in " + file);
      await printSource(target, specifier === "./_content" ? "Wrapper content" : "Dependency");
    }
  }

  for (const requested of routes) {
    const route = requested.replace(/^\/+|\/+$/g, "");
    const matches = pages.filter(page => page.route === route);
    if (matches.length !== 1) throw new Error("Expected one template route: " + route + "; use list.mjs templates");
    const page = matches[0];
    console.log("\n# Template: " + route + "\n# Source: " + page.file);
    console.log("# Route pattern: /templates/" + route + " (replace dynamic segments with real IDs)");
    await printSource(page.file);
    const layout = nearestLayout(page.file, files);
    if (layout) await printSource(layout, "Layout");
  }
}

try {
  await run(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

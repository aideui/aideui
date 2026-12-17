// Bundle the actual block and its core controls with the same React instance as the test renderer.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const fromCore = createRequire(path.join(root, "core/package.json"));
const { build } = fromCore("esbuild");
fromCore("./test/setup/dom-globals.cjs");

export async function loadSettingsBlock(name) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        export { act, createElement } from "react";
        export { setup, click, type, flush } from "./core/test/helpers/dom";
        export { agentControls } from "./core/src/lib/agent-control";
        export * from "./blocks/settings-${name}/settings-${name}";
      `,
      resolveDir: root,
      loader: "ts",
    },
    bundle: true, write: false, platform: "node", format: "cjs", target: "node22",
    external: ["react", "react-dom", "jsdom", "motion", "next", "@base-ui/*"],
  });
  const mod = { exports: {} };
  new Function("module", "exports", "require", outputFiles[0].text)(mod, mod.exports, fromCore);
  return mod.exports;
}

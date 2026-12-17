import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { createRequire } from "node:module";
import data from "../src/lib/mcp/data.json" with { type: "json" };

const require = createRequire(path.resolve("core/package.json"));
const { build } = require("esbuild");

// Exercise the real handler after Next has rewritten /components/<slug>.md.
test("each Markdown family partitions its public values into two disjoint, exhaustive lists", async () => {
  const bundle = await build({
    stdin: { contents: 'export { GET } from "./src/app/md/[...path]/route"; export { kitNavGroups } from "./src/app/_components/kit-nav";', resolveDir: process.cwd(), loader: "ts" },
    platform: "node", format: "cjs", bundle: true, write: false, external: ["turndown"],
  });
  const out = { exports: {} };
  new Function("exports", "module", "require", bundle.outputFiles[0].text)(out.exports, out, require);
  const { GET, kitNavGroups } = out.exports;
  const families = kitNavGroups.flatMap(group => group.items);
  assert.ok(families.length > 0);
  for (const { slug } of families) {
    const expected = data.components.filter(c => c.kind === "value" && /^[A-Z]/.test(c.name)
      && (c.docs?.includes(slug) || c.cases.includes("/cases/" + slug))).map(c => c.name);
    for (const section of ["components", "cases"]) {
      const url = "https://aideui.com/" + section + "/" + slug + ".md";
      const response = await GET(new Request(url), { params: Promise.resolve({ path: [section, slug] }) });
      assert.equal(response.status, 200, url);
      const text = await response.text();
      const [main, rest] = text.split("## 其他相关导出\n\n");
      const listed = Array.from(main.matchAll(/^## ([A-Z]\w*)/gm), m => m[1]);
      const extra = rest?.trim().split("、") ?? [];
      const combined = listed.concat(extra);
      assert.equal(new Set(combined).size, combined.length, url);
      assert.deepEqual(combined.sort(), expected.slice().sort(), url);
      if (section === "components") console.log([slug, listed.length, extra.length, expected.length].join("\t"));
    }
  }
});

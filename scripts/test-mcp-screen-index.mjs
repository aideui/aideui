import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { createScreenIndexer } from "./mcp-screen-index.mjs";

function fixture(t, files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aideui-screen-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [name, source] of Object.entries(files)) {
    const file = path.join(root, "src/app/templates/demo", name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
  }
  const indexScreen = createScreenIndexer({
    root,
    components: ["Button", "Card", "Input", "Table", "Badge"].map(name => ({ name, kind: "value" })),
    blocks: [{ slug: "stats", component: "Stats" }, { slug: "feed", component: "Feed" }],
  });
  return page => {
    const result = indexScreen("src/app/templates/demo/" + page);
    assert.ok(Array.isArray(result.files));
    return result;
  };
}

test("core aliases and namespace members count, types and unused imports do not", t => {
  const index = fixture(t, {
    "page.tsx": `
      import * as UI from "@aideui/core";
      import { Button as Save, Input, Table, type Badge } from "@aideui/core";
      export default function Page(props: { input: typeof Input; badge: typeof Badge }) {
        return <UI.Card title="Table"><Save /></UI.Card>;
      }`,
  });
  const screen = index("page.tsx");
  assert.deepEqual(screen.components, ["Button", "Card"]);
  assert.deepEqual(screen.blocks, []);
});

test("cyclic barrels follow only the export requested by each screen", t => {
  const index = fixture(t, {
    "page.tsx": 'import { Panel } from "@/app/templates/demo/ui"; export default () => <Panel />;',
    "other/page.tsx": 'import { Grid } from "../ui"; export default () => <Grid />;',
    "ui/index.ts": 'export * from "./more"; export * from "./grid";',
    "ui/more.ts": 'export * from "./index"; export { Card as Panel } from "@aideui/core";',
    "ui/grid.tsx": 'import { Table } from "@aideui/core"; export const Grid = () => <Table />;',
  });
  assert.deepEqual(index("page.tsx").components, ["Card"]);
  assert.deepEqual(index("other/page.tsx").components, ["Table"]);
});

test("only the nearest layout contributes, and used blocks are tracked by slug", t => {
  const index = fixture(t, {
    "layout.tsx": 'import { Table } from "@aideui/core"; export default () => <Table />;',
    "team/layout.tsx": 'import { Badge } from "@aideui/core"; export default ({children}) => <Badge>{children}</Badge>;',
    "team/new/page.tsx": `
      import { Stats as Summary } from "@/blocks/stats/view";
      import { Feed } from "@/components/blocks/feed/view";
      export default () => <Summary />;`,
  });
  const screen = index("team/new/page.tsx");
  assert.deepEqual(screen.components, ["Badge"]);
  assert.deepEqual(screen.blocks, ["stats"]);
});

test("case references follow imports and demos, excluding labels, type-only names and navigation", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aideui-case-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const [file, body] of Object.entries({
    "cases/table/page.tsx": 'import { DataTable as Grid, type Label, Button } from "@aideui/core"; import { Demo } from "../../components/table/demo"; export default () => <Grid><Demo />Bank Transfer</Grid>',
    "cases/layout.tsx": 'import { Button } from "@aideui/core"; export default () => <Button />',
    "components/table/demo.tsx": 'import { Transfer as Move } from "@aideui/core"; export const Demo = () => <Move />;',
  })) {
    const target = path.join(root, "src/app", file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  const components = ["Transfer", "DataTable", "Label", "Button"].map(name => ({ name, kind: "value" }));
  const indexCase = createScreenIndexer({ root, components, blocks: [], section: "cases" });
  const result = indexCase("src/app/cases/table/page.tsx");
  assert.deepEqual(result.components, ["DataTable", "Transfer"]);
  assert.deepEqual(result.references[0].components, ["DataTable"]);
});

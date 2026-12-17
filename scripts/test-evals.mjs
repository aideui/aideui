import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { parseTscOutput, scoreTask, typecheck } from "../evals/score.mjs";

const tasks = JSON.parse(fs.readFileSync("evals/tasks.json", "utf8"));
const values = new Set(JSON.parse(fs.readFileSync("docs/for-agents/inventory.json", "utf8")).components.filter(item => item.kind === "value").map(item => item.name));
const OK = { ok: true, errors: [] };

// Builds a throwaway workspace; `files` maps workspace-relative paths to source.
function withWorkspace(files, fn) {
  const workspace = fs.mkdtempSync(path.join(os.tmpdir(), "forge-eval-"));
  try {
    for (const [file, code] of Object.entries(files)) {
      fs.mkdirSync(path.dirname(path.join(workspace, file)), { recursive: true });
      fs.writeFileSync(path.join(workspace, file), code);
    }
    return fn(workspace);
  } finally { fs.rmSync(workspace, { recursive: true, force: true }); }
}

const PAGE = "app/orders-list/page.tsx";
const BOTH = '<DataTable columns={[{ key: "status", header: "Status", render: () => <StatusBadge label="已付款" /> }]} rows={[]} />';

test("twenty tasks with unique ids and expected components that core exports", () => {
  assert.equal(tasks.length, 20);
  assert.equal(new Set(tasks.map(task => task.id)).size, 20);
  for (const task of tasks) for (const group of task.expect) for (const name of group) assert.ok(values.has(name), `${task.id}: ${name}`);
});

test("scorer separates a AideUI page from a hand-built one", () => withWorkspace({
  [PAGE]: `import { DataTable, StatusBadge } from "@aideui/core";\nexport default function Page() { return ${BOTH}; }\n`,
  "app/login/page.tsx": 'import { Mail } from "lucide-react";\nexport default function Page() { return <form><input /><button style={{ color: "#7c3aed" }} onClick={() => {}}>登录</button></form>; }\n',
}, workspace => {
  const good = scoreTask(workspace, "orders-list", OK);
  assert.equal(good.pass, true);
  assert.equal(good.score, 100);
  assert.deepEqual(good.rendered, ["DataTable", "StatusBadge"]);
  const bad = scoreTask(workspace, "login", { ok: false, errors: ["app/login/page.tsx(1,1): error TS2307: Cannot find module"] });
  assert.equal(bad.pass, false);
  assert.deepEqual(Object.entries(bad.criteria).filter(([, ok]) => !ok).map(([key]) => key).sort(), ["checkClean", "compiles", "expectedComponents", "noForeignUi", "usesCore"]);
  const missing = scoreTask(workspace, "calendar", OK);
  assert.equal(missing.criteria.page, false);
}));

test("importing a component without rendering it does not count", () => withWorkspace({
  [PAGE]: 'import { DataTable, StatusBadge } from "@aideui/core";\nexport default function Page() { return <DataTable columns={[]} rows={[]} />; }\n',
}, workspace => {
  const result = scoreTask(workspace, "orders-list", OK);
  assert.equal(result.criteria.usesCore, true);
  assert.equal(result.criteria.expectedComponents, false);
}));

test("inside a page, follow local aliases and skip unused helpers", () => withWorkspace({
  [PAGE]: `import { DataTable, StatusBadge, Button } from "@aideui/core";
    export default function Page() {
      const Badge = StatusBadge;
      const unused = <Button />;
      function Unused() { return <Button />; }
      return <><DataTable columns={[]} rows={[]} /><Badge label="ok" /></>;
    }`,
}, workspace => {
  assert.deepEqual(scoreTask(workspace, "orders-list", OK).rendered, ["DataTable", "StatusBadge"]);
}));

test("aliases and namespace imports count when rendered", () => {
  withWorkspace({
    [PAGE]: 'import { DataTable as Table, StatusBadge as Badge } from "@aideui/core";\nexport default function Page() { return <Table columns={[{ key: "s", render: () => <Badge status="success" label="ok" /> }]} rows={[]} />; }\n',
  }, workspace => assert.equal(scoreTask(workspace, "orders-list", OK).pass, true));
  withWorkspace({
    [PAGE]: 'import * as UI from "@aideui/core";\nconst Badge = UI.StatusBadge;\nexport default function Page() { return <UI.DataTable columns={[{ key: "s", render: () => <Badge status="success" label="ok" /> }]} rows={[]} />; }\n',
  }, workspace => assert.deepEqual(scoreTask(workspace, "orders-list", OK).rendered, ["DataTable", "StatusBadge"]));
});

test("type imports, comments and strings never count", () => withWorkspace({
  [PAGE]: [
    'import type { DataTable } from "@aideui/core";',
    'import { type StatusBadge } from "@aideui/core";',
    '// import { DataTable, StatusBadge } from "@aideui/core"; <DataTable />',
    'const sample = \'import { DataTable } from "@aideui/core"; <StatusBadge />\';',
    "type Props = { table?: typeof DataTable; badge?: StatusBadge };",
    "export default function Page(_: Props) { return <main>{sample}</main>; }",
  ].join("\n"),
}, workspace => {
  const result = scoreTask(workspace, "orders-list", OK);
  assert.equal(result.criteria.usesCore, false);
  assert.equal(result.criteria.expectedComponents, false);
  assert.deepEqual(result.rendered, []);
}));

test("only components reachable from page.tsx count", () => {
  // Unused component in page.tsx and an orphan file in the task folder.
  withWorkspace({
    [PAGE]: 'import { DataTable, StatusBadge } from "@aideui/core";\nfunction Unused() { return <StatusBadge status="success" label="ok" />; }\nexport default function Page() { return <DataTable columns={[]} rows={[]} />; }\n',
    "app/orders-list/orphan.tsx": 'import { StatusBadge } from "@aideui/core";\nexport function Orphan() { return <StatusBadge status="success" label="ok" />; }\n',
  }, workspace => {
    const result = scoreTask(workspace, "orders-list", OK);
    assert.equal(result.criteria.expectedComponents, false);
    assert.deepEqual(result.rendered, ["DataTable"]);
  });
  // Local components reached via a relative import, the "@/" alias, and a barrel re-export.
  withWorkspace({
    [PAGE]: 'import { OrdersTable } from "./orders-table";\nimport { StatusCell } from "@/app/orders-list/ui";\nexport default function Page() { return <OrdersTable cell={StatusCell} />; }\n',
    "app/orders-list/orders-table.tsx": 'import { DataTable } from "@aideui/core";\nexport function OrdersTable(props: { cell: unknown }) { return <DataTable columns={[]} rows={[]} />; }\n',
    "app/orders-list/ui/index.ts": 'export { StatusCell } from "./status-cell";\n',
    "app/orders-list/ui/status-cell.tsx": 'import { StatusBadge } from "@aideui/core";\nexport const StatusCell = () => <StatusBadge status="success" label="ok" />;\n',
  }, workspace => assert.equal(scoreTask(workspace, "orders-list", OK).pass, true));
});

test("global or truncated type errors do not pass compiles", () => withWorkspace({
  [PAGE]: `import { DataTable, StatusBadge } from "@aideui/core";\nexport default function Page() { return ${BOTH}; }\n`,
}, workspace => {
  const compiles = compiled => scoreTask(workspace, "orders-list", compiled).criteria.compiles;
  assert.equal(compiles({ ok: false, errors: ["error TS5023: Unknown compiler option 'foo'."] }), false);
  assert.equal(compiles({ ok: false, errors: [] }), false);
  assert.equal(compiles({ ok: false, errors: ["other/file.ts(3,1): error TS2322: Type 'string' is not assignable to type 'number'."] }), true);
  const noise = Array.from({ length: 30 }, (_, i) => `other/file.ts(${i + 1},1): error TS2322: noise`);
  assert.equal(compiles({ ok: false, errors: [...noise, "app/orders-list/page.tsx(2,1): error TS2741: Property 'rows' is missing."] }), false);
  const parsed = parseTscOutput([...noise, "  continuation line", "app/orders-list/page.tsx(2,1): error TS2741: x", "error TS6053: File not found."].join("\n"), workspace);
  assert.equal(parsed.length, 32);
  assert.equal(parsed.at(-1).file, null);
}));

test("relative --rescore paths include transitive type and side-effect imports in tsc failures", () => withWorkspace({
  [PAGE]: 'import type { Row } from "@/shared"; import "../../shared/setup"; export default function Page(_: Row) { return null; }',
  "shared/index.ts": 'export type { Row } from "./types";',
  "shared/types.ts": 'export type Row = { id: number }; export const bad: number = "x";',
  "shared/setup.ts": 'export const bad: number = "y";',
  "other/broken.ts": 'export const unrelated: number = "z";',
  "tsconfig.json": JSON.stringify({ compilerOptions: { types: [], skipLibCheck: true, baseUrl: ".", paths: { "@/*": ["./*"] } } }),
}, workspace => {
  fs.symlinkSync(path.resolve("node_modules"), path.join(workspace, "node_modules"), "junction");
  const relative = path.relative(process.cwd(), workspace);
  const compiled = typecheck(relative);
  assert.equal(compiled.errors.length, 3);
  for (const root of [workspace, relative]) {
    const result = scoreTask(root, "orders-list", compiled);
    assert.equal(result.criteria.compiles, false);
    assert.equal(result.typeErrorCount, 2);
    assert.ok(result.typeErrors.every(line => /shared[\\/](setup|types)\.ts/.test(line)));
  }
}));

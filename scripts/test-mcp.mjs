import test from "node:test";
import fs from "node:fs";
import data from "../src/lib/mcp/data.json" with { type: "json" };
import { expandComponent, packComponents } from "../src/lib/mcp/component-catalog.mjs";
import { evaluateRetrieval } from "../evals/retrieval.mjs";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { executeTool, handleRequest, toolNames } from "../src/lib/mcp/server.mjs";
const url = new URL(process.env.MCP_TEST_URL ?? "http://localhost/api/mcp");
const inputs = { search: { query: "状态", type: "all", page: 1, pageSize: 5 }, recommend: { need: "订单列表，带筛选和批量导出" }, get_tokens: { query: "主色" }, check_code: { code: '<a href="#">x</a>', filename: "page.tsx" }, list_components: { page: 1, pageSize: 5 }, get_component: { slug: "StatusBadge", detail: "summary" }, list_blocks: { page: 1, pageSize: 5 }, get_block: { slug: "kpi-metrics", detail: "summary" }, list_screens: { page: 1, pageSize: 5 }, get_screen: { slug: "dashboards/analytics", detail: "summary" }, get_rules: { topic: "status" }, list_guides: { page: 1, pageSize: 5 }, get_guide: { slug: "dashboard" } };
test("all tool handlers, pagination, lookup failures", () => {
  for (const name of toolNames) assert.ok(executeTool(name, inputs[name]));
  assert.equal(executeTool("list_guides", { page: 2, pageSize: 5 }).items.length, 3);
  assert.equal(executeTool("search", { query: "运营", type: "guides", page: 1, pageSize: 1 }).items[0].type, "guides");
  assert.throws(() => executeTool("get_guide", { slug: "../missing" }), /未找到/);
  const component = executeTool("get_component", { slug: "StatusBadge" });
  assert.equal(component.defaults.variant, '"soft"');
  assert.equal(component.defaults.color, '"grey"');
  assert.ok(component.props.some(prop => prop.name === "label"));
  assert.ok(component.import.includes("@aideui/core"));
  const screen = executeTool("get_screen", { slug: "dashboards/analytics" });
  assert.equal(screen.previewUrl, "https://aideui.com/templates/dashboards/analytics");
});
test("search ranks by relevance across languages and keywords", () => {
  const top = (query, type = "all") => executeTool("search", { query, type, page: 1, pageSize: 5 }).items.map(item => item.slug);
  assert.equal(top("DataTable")[0], "DataTable");
  assert.equal(top("data-table")[0], "DataTable");
  assert.equal(top("表格", "components")[0], "DataTable");
  assert.equal(top("按钮")[0], "Button");
  assert.equal(top("登录页")[0], "login-form");
  assert.equal(top("分步表单")[0], "order-form");
  assert.ok(top("订单列表 筛选 批量操作").includes("orders-table-section"));
  assert.ok(!executeTool("search", { query: "状态", type: "components", page: 1, pageSize: 50 }).items.some(item => item.kind === "type"));
  assert.deepEqual(executeTool("search", { query: "DataTabel", type: "components", page: 1, pageSize: 5 }).suggestions, ["DataTable"]);
});
test("summaries stay small and lookups tolerate naming differences", () => {
  const summary = executeTool("get_component", { slug: "data-table", detail: "summary" });
  assert.equal(summary.name, "DataTable");
  assert.ok(JSON.stringify(summary).length < 8000);
  assert.ok(executeTool("get_component", { slug: "DataTable", detail: "full" }).sourceCode.length > 10000);
  assert.ok(JSON.stringify(executeTool("get_block", { slug: "kanban-board", detail: "summary" })).length < 2000);
  assert.throws(() => executeTool("get_component", { slug: "DataTabel", detail: "summary" }), /可能是：DataTable/);
});
test("check_code reports rule, audit id and fix", () => {
  const report = executeTool("check_code", { code: '<Button color="violet" onClick={() => {}}>保存</Button>', filename: "page.tsx", listRules: true });
  assert.deepEqual(report.findings.map(item => item.rule).sort(), ["empty-handler", "violet-color-prop"]);
  assert.equal(report.summary.errors, 2);
  assert.ok(report.rules.length >= 15);
});
test("recommend and tokens", () => {
  const plan = executeTool("recommend", { need: "订单列表，带筛选和批量导出" });
  assert.equal(plan.role, "collection");
  assert.equal(plan.blocks[0].slug, "orders-table-section");
  assert.ok(plan.components.some(item => item.slug === "DataTable"));
  assert.equal(executeTool("recommend", { need: "运营看板" }).role, "dashboard");
  const accent = executeTool("get_tokens", { query: "主色" }).tokens.find(token => token.name === "--accent");
  assert.equal(accent.value, "var(--fg-blue)");
  assert.ok(executeTool("get_tokens", { layer: "primitive" }).tokens.some(token => token.name === "--fg-blue-500"));
});
test("SDK initialize, every tool, resource, prompt and errors", async () => {
  const client = new Client({ name: "aideui-test", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(url, process.env.MCP_TEST_URL ? {} : { fetch: async (input, init) => handleRequest(new Request(input, init)) });
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, toolNames.length);
    for (const name of toolNames) {
      const result = await client.callTool({ name, arguments: inputs[name] });
      assert.ok(!result.isError, name + JSON.stringify(result));
      assert.ok(result.structuredContent, name);
      if (process.env.MCP_TEST_URL) console.log(name + ": " + JSON.stringify(result.structuredContent).slice(0, 240));
    }
    const slug = "ecommerce/orders/[id]";
    const { references } = (await client.callTool({ name: "get_screen", arguments: { slug } })).structuredContent.result;
    const file = references.find(item => item.file.endsWith("/_content.tsx")).file;
    const content = await client.callTool({ name: "get_screen", arguments: { slug, file } });
    assert.equal(content.structuredContent.result.sourceCode, fs.readFileSync(file, "utf8"));
    assert.equal((await client.callTool({ name: "get_screen", arguments: { slug, file: "../package.json" } })).isError, true);
    assert.equal((await client.callTool({ name: "search", arguments: { query: "x", page: 0 } })).isError, true);
    assert.equal((await client.callTool({ name: "search", arguments: { query: "x", type: "invalid" } })).isError, true);
    assert.equal((await client.callTool({ name: "list_guides", arguments: {} })).structuredContent.result.pageSize, 20);
    assert.equal((await client.callTool({ name: "get_guide", arguments: { slug: "missing" } })).isError, true);
    assert.equal((await client.listResources()).resources.length, 1);
    assert.ok((await client.readResource({ uri: "aideui://rules" })).contents.length);
    assert.equal((await client.listPrompts()).prompts.length, 2);
    assert.ok((await client.getPrompt({ name: "aideui-dashboard", arguments: { goal: "运营看板" } })).messages.length);
    assert.equal((await client.callTool({ name: "missing", arguments: {} })).isError, true);
  } finally { await client.close(); }
});
test("HTTP methods, origin, parse error and content negotiation", async () => {
  const request = async (method, headers = {}, body) => process.env.MCP_TEST_URL ? fetch(url, { method, headers, body }) : handleRequest(new Request(url, { method, headers, body }));
  for (const method of ["GET", "DELETE"]) assert.equal((await request(method)).status, 405);
  assert.equal((await request("POST", { origin: "https://evil.example" })).status, 403);
  assert.equal((await request("POST", { "content-type": "application/json", accept: "application/json, text/event-stream" }, "{")).status, 400);
  assert.equal((await request("POST", { "content-type": "application/json", accept: "text/plain" }, "{}")).status, 406);
});

test("the packed catalog shares equal values and cannot leak or corrupt references", () => {
  const examples = [{ source: "a.tsx", code: "<Button />" }];
  const first = { name: "A", sourceCode: "x", documentation: "docs", examples };
  const second = { ...first, name: "B", documentation: "other" };
  const packed = packComponents([first, second]);
  assert.equal(packed.componentPayloads.length, 4);
  assert.deepEqual(expandComponent(packed, packed.components[0]), first);
  expandComponent(packed, packed.components[0]).examples[0].code = "mutated";
  assert.deepEqual(expandComponent(packed, packed.components[1]), second);
  assert.throws(() => expandComponent(packed, { examples: { $payload: -1 } }), /out of range/);
  assert.throws(() => expandComponent(packed, { examples: { $payload: "0" } }), /malformed/);
  assert.equal(data.schemaVersion, 2);
  for (const entry of data.components) {
    const item = executeTool("get_component", { slug: entry.slug, detail: "full" });
    assert.equal(item.sourceCode, fs.readFileSync(item.source, "utf8"));
    assert.equal(typeof item.documentation, "string");
    assert.ok(Array.isArray(item.examples));
  }
});

test("component summaries keep required props, show choices and account for omitted attributes", () => {
  for (const item of data.components.filter(item => item.props.length > 100)) {
    const result = executeTool("get_component", { slug: item.name });
    assert.ok(JSON.stringify(result).length < 8000, item.name);
    assert.equal(result.props.length + result.omitted.propCount, item.props.length);
    for (const prop of item.props) if (!prop.optional) assert.ok(result.props.some(p => p.name === prop.name));
  }
  const { props } = executeTool("get_component", { slug: "Button" });
  assert.ok(props.find(p => p.name === "onClick"));
  const { choices } = props.find(p => p.name === "variant");
  assert.deepEqual([...choices].sort(), ["ghost", "hold", "primary", "secondary", "tertiary", "unstyled"]);
  const icons = executeTool("get_rules", { topic: "icons" }).exports;
  assert.ok(icons.includes("EyeLinear") && !icons.includes("EyeBoldIcon"));
});

test("screen evidence distinguishes entry, local dependency, block and layout", () => {
  const screen = slug => executeTool("get_screen", { slug });
  const detail = screen("crm-template/leads/[id]");
  assert.ok(detail.blocks.includes("crm-summary") && !detail.blocks.includes("lead-detail"));
  for (const entity of ["customers", "sales", "leads"]) {
    const form = screen("crm-template/" + entity + "/new");
    assert.ok(form.references.some(ref => ref.file.endsWith("/_record-form.tsx") && ref.components.includes("FormField")));
  }
  const invoice = screen("ecommerce/orders/[id]/invoice");
  assert.equal(invoice.previewUrl, null);
  assert.equal(invoice.references[0].file, invoice.source);
  assert.deepEqual(invoice.references[0].components, []);
  assert.ok(invoice.references.some(ref => ref.file.endsWith("/_content.tsx") && ref.components.includes("DataTable")));
  assert.ok(!invoice.components.includes("Transfer"));
  assert.throws(() => executeTool("get_screen", { slug: invoice.slug, file: detail.source }), /references/);
  for (const item of data.screens) {
    const output = screen(item.slug);
    assert.ok(!("sourceCode" in output));
    for (const field of ["components", "blocks"]) {
      assert.deepEqual(output[field], [...new Set(output.references.flatMap(ref => ref[field]))].sort());
    }
    for (const { file } of output.references) {
      assert.ok(file.startsWith("src/app/templates/"));
      assert.equal(executeTool("get_screen", { slug: item.slug, file }).sourceCode, fs.readFileSync(file, "utf8"));
    }
  }
});

test("shop and CRM lists expose the responsive table's core controls through get_screen", () => {
  const file = "src/app/templates/_shared/responsive-table.tsx";
  for (const slug of ["ecommerce/orders", "ecommerce/products", "crm-template/customers", "crm-template/leads", "crm-template/sales"]) {
    const { references } = executeTool("get_screen", { slug });
    const table = references.find(ref => ref.file === file);
    assert.ok(table, slug + " missing " + file);
    for (const name of ["DataTable", "DropdownMenu", "Button"]) {
      assert.ok(table.components.includes(name), slug + " missing " + name + " in " + file);
    }
  }
});

test("retrieval regression set and page briefs", () => {
  assert.deepEqual(executeTool("search", { query: "!!!" }).suggestions, []);
  const { scores, queries, plans } = evaluateRetrieval();
  assert.ok(scores.top1 >= 28 && scores.top3 === scores.queries, JSON.stringify(queries.filter(item => item.rank !== 1)));
  assert.ok(scores.roles >= 18 && scores.recommended === scores.roleQueries, JSON.stringify(queries.filter(item => item.role !== item.predicted || item.recommended === false)));
  assert.equal(scores.taskRoles, scores.tasks);
  assert.equal(scores.taskComponents, scores.tasks, JSON.stringify(plans.filter(plan => plan.missing.length)));
});

test("compact and full APIs keep branch-specific requirements and callback signatures", () => {
  const get = (slug, detail) => executeTool("get_component", { slug, detail });
  const toolbar = get("PageTitleToolbar");
  assert.equal(toolbar.props.length, 13);
  assert.equal(toolbar.branches.length, 5);
  const action = toolbar.branches.find(b => b.label === 'variant="action"');
  assert.deepEqual(action.required.sort(), ["breadcrumbItems", "primaryAction", "secondaryAction", "title", "variant"]);
  assert.ok(action.forbidden.includes("dateAction"));
  assert.deepEqual(toolbar.branches.find(b => b.label === "省略 variant").required, ["title"]);
  const full = get("ReviewItem", "full");
  assert.equal(full.props.length, 14);
  assert.equal(full.branches.length, 2);
  assert.match(full.documentation, /variant="card"/);
  assert.ok(get("ReviewItem").branches.find(b => b.label === 'variant="card"').optional.includes("menuLabel"));
  const multi = get("Combobox").branches.find(b => b.label === "multiple=true");
  assert.match(multi.types.onChange, /string\[\]/);
});

test("table payment labels do not advertise the Transfer widget", () => {
  assert.ok(!executeTool("get_component", { slug: "Transfer" }).cases.some(url => url.endsWith("/cases/table")));
  assert.ok(executeTool("get_component", { slug: "DataTable" }).cases.some(url => url.endsWith("/cases/table")));
});

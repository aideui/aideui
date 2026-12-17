import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
function loadTemplate(file, imports = {}) {
  const source = fs.readFileSync(path.join("src/app/templates", file), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const exports = {};
  new Function("exports", "require", compiled)(exports, name => Object.hasOwn(imports, name) ? imports[name] : require(name));
  return exports;
}

function files(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? files(file) : [file];
  });
}

const sources = files("src/app/templates").filter(file => file.endsWith(".tsx") && !file.includes("/(dashboards)/"));

test("business templates use core controls and semantic color families", () => {
  for (const file of sources) {
    const text = fs.readFileSync(file, "utf8");
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    if (source.statements.some(statement => ts.isExpressionStatement(statement) && ts.isStringLiteral(statement.expression) && statement.expression.text === "use client")) {
      const first = source.statements[0];
      assert.ok(ts.isExpressionStatement(first) && ts.isStringLiteral(first.expression) && first.expression.text === "use client", `${file}: use client must precede imports`);
    }
    function visit(node) {
      if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
        if (node.tagName.getText(source) === "CellActions") {
          const props = new Map(node.attributes.properties.filter(ts.isJsxAttribute).map(attr => [attr.name.getText(source), attr.initializer?.getText(source)]));
          assert.ok(props.get("onAction"), `${file}: connect visible row actions`);
          assert.ok(props.get("onKebab") || props.get("showKebab") === "{false}", `${file}: connect or hide the row menu`);
        }
        assert.ok(!["button", "input", "select", "textarea", "table"].includes(node.tagName.getText(source)), `${file}: native ${node.tagName.getText(source)}`);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
    assert.doesNotMatch(text, /(?:bg|text|border|outline|ring)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d/, file);
    assert.doesNotMatch(text, /!gap-|!p-/, file);
  }
});

test("all registered blocks have discoverable gallery previews", () => {
  const catalog = JSON.parse(fs.readFileSync("blocks/registry.json", "utf8"));
  const gallery = fs.readFileSync("src/app/blocks/_previews.tsx", "utf8");
  for (const entry of catalog) assert.ok(gallery.includes(`"${entry.name}":`), entry.name);
});

test("shop lists page the filtered rows and keep selection attached to IDs", async () => {
  // Render the real state hook, with named placeholders for the toolbar controls.
  await import("../core/test/setup/dom-globals.cjs");
  const { act, createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const controls = Object.fromEntries(["Toolbar", "ButtonGroup", "ToolbarSelectDropdown", "ToolbarFilterButton", "ToolbarShowSelect"].map(name => [name, name]));
  const hooks = loadTemplate("(dashboard)/ecommerce/_shop-list.tsx", {
    "@aideui/core": controls, "../../_shared/use-local-list": loadTemplate("_shared/use-local-list.ts", { "@aideui/core": loadTemplate("../../../core/src/lib/use-local-page.ts") }),
  });

  const items = [100, 9, 20, 3, 41, 5].map((price, i) => ({
    id: String(i), price, status: i % 2 ? "shipped" : "open", day: i ? "2023-01-01" : "2022-12-01",
  }));
  const price = row => row.price;
  const tabs = [{ label: "All", value: "" }, { label: "Shipped", value: "shipped" }];
  let result;
  function Demo({ rows }) {
    result = hooks.useShopList(rows, tabs, { amount: price, day: row => row.day, sort: { price } });
    return null;
  }
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const root = createRoot(document.createElement("div"));
  const right = type => result.toolbar.props.right.props.children.find(item => item.type === type).props;
  try {
    await act(() => root.render(createElement(Demo, { rows: items })));
    await act(() => result.table.onSelectedRowKeysChange(new Set(["0"])));
    await act(() => right("ToolbarShowSelect").onChange("5"));
    await act(() => result.table.onSort("price"));
    assert.deepEqual(result.table.rows.map(price), [3, 5, 9, 20, 41]);
    assert.equal(result.filtered.length, 6, "export includes every matching page");
    await act(() => result.table.onPageChange(2));
    assert.equal(result.table.paginationLabel, "Showing 6-6 from 6");
    assert.equal(result.table.getRowKey(result.table.rows[0]), "0");
    assert.ok(result.table.selectedRowKeys.has("0"));
    await act(() => root.render(createElement(Demo, { rows: items.slice(1) })));
    assert.equal(result.table.currentPage, 1, "deleting the last row clamps the page");
    await act(() => result.toolbar.props.left.props.children[1].props.onChange("shipped"));
    assert.equal(result.table.selectedRowKeys.size, 0);
    assert.deepEqual(result.table.rows.map(price), [3, 5, 9]);
    await act(() => right("ToolbarFilterButton").panel(() => {}).props.onApply({ min: "5", max: "8" }));
    assert.deepEqual(result.filtered.map(price), [5]);
    await act(() => right("ToolbarSelectDropdown").onChange("2022-12"));
    assert.equal(result.table.paginationLabel, "Showing 0-0 from 0");
  } finally {
    await act(() => root.unmount());
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

test("order links resolve the exact order and its invoice, including legacy previews", () => {
  const { initialOrderList: orders, orderSlug, orderHref, findOrderByRouteId, invoiceIdFor, orderLines, orderSummaryLines, formatMoney } =
    loadTemplate("(dashboard)/ecommerce/orders/_orders.ts", { "@aideui/core": loadTemplate("../../../core/src/lib/field-validation.ts") });
  assert.equal(findOrderByRouteId("1"), orders[0]);
  assert.equal(findOrderByRouteId("unknown"), undefined);
  assert.equal(findOrderByRouteId(undefined), undefined);
  assert.equal(new Set(orders.map(invoiceIdFor)).size, orders.length);
  for (const order of orders) {
    assert.equal(findOrderByRouteId(orderHref(order).split("/").pop()), order);
    assert.equal(findOrderByRouteId(encodeURIComponent(order.id)), order);
    assert.equal(invoiceIdFor(order), "INV" + orderSlug(order));
    const [line] = orderLines(order);
    assert.equal(line.name, order.product);
    assert.equal(line.total, formatMoney(order.total));
    assert.equal(orderSummaryLines(order)[0].value, line.total);
  }
});

test("CSV exports optional fields from all rows and escapes multi-line notes", () => {
  const { toCsv } = loadTemplate("_shared/download-csv.ts");
  assert.equal(toCsv([{ id: 1, data: {} }, { id: 2, notes: 'a,"b"\rc', data: null }]), 'id,notes\n1,\n2,"a,""b""\rc"');
});

test("CRM create, edit and remove respect record identity and the layout lifetime", async () => {
  await import("../core/test/setup/dom-globals.cjs");
  const { act, createElement } = await import("react");
  const { createRoot } = await import("react-dom/client");
  const data = loadTemplate("crm-template/_data.ts");
  const { CrmRecordsProvider, useCrmCollection } = loadTemplate("crm-template/_records.tsx", { "./_data": data });
  const root = createRoot(document.createElement("div"));
  const previous = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  let collection;
  function Page({ kind }) {
    collection = useCrmCollection(kind);
    return null;
  }
  const show = (kind, key = "one") => act(() => root.render(createElement(CrmRecordsProvider, { key }, createElement(Page, { kind, key: kind }))));
  try {
    await show("customers");
    const [first, second] = data.customers;
    await act(() => collection.save({ ...second, name: "Edited" }));
    assert.equal(collection.rows[0], first);
    assert.equal(collection.rows[1].name, "Edited");
    assert.equal(collection.rows.length, data.customers.length);
    await act(() => collection.save({ ...first, id: "new-customer" }));
    await show("sales");
    const linked = collection.rows.find(sale => sale.customerId === second.id);
    assert.equal(linked.customer, "Edited", "a customer rename preserves the invoice association");
    assert.equal(linked.client, "Edited");
    await show("customers");
    await act(() => collection.save({ ...second, id: "same-name", name: "Edited" }));
    await show("sales");
    const unlinked = { ...linked, id: "new-deal", customerId: undefined };
    await act(() => collection.save(unlinked));
    assert.equal(collection.rows[0].customerId, undefined, "duplicate names never pick an arbitrary customer");
    await show("customers");
    await act(() => collection.remove("same-name"));
    await show("leads");
    assert.equal(collection.rows, data.leads);
    await show("customers");
    assert.equal(collection.rows[0].id, "new-customer");
    await act(() => collection.remove(first.id));
    assert.equal(collection.rows[1].name, "Edited");
    await show("customers", "two");
    assert.equal(collection.rows, data.customers);
    assert.notEqual(second.name, "Edited");
  } finally {
    await act(() => root.unmount());
    globalThis.IS_REACT_ACT_ENVIRONMENT = previous;
  }
});

test("CRM drafts round-trip every seeded record and reject incomplete submissions", () => {
  const data = loadTemplate("crm-template/_data.ts");
  const forms = loadTemplate("crm-template/_record-draft.ts", { "./_data": data });
  for (const [kind, type] of [["customers", "Customer"], ["leads", "Lead"], ["sales", "Sale"]]) {
    const toDraft = forms[type.toLowerCase() + "ToDraft"];
    const build = forms["build" + type];
    assert.equal(build(forms["empty" + type + "Draft"], undefined, "unused"), null);
    assert.equal(build(forms["preview" + type + "Draft"], undefined, "created").id, "created");
    for (const row of data[kind]) {
      const draft = toDraft(row);
      assert.deepEqual(build(draft, row, "unused"), row, row.id);
      const edited = build({ ...draft, notes: "  Follow up  " }, row, "unused");
      assert.deepEqual(edited, { ...row, notes: "Follow up" });
      assert.deepEqual(build(draft, edited, "unused"), row, "clearing notes");
    }
  }
  assert.equal(forms.buildCustomer({ ...forms.previewCustomerDraft, name: "   " }, undefined, "x"), null);
  assert.equal(forms.buildLead({ ...forms.previewLeadDraft, email: "name@" }, undefined, "x"), null);
  const routes = loadTemplate("crm-template/_routes.ts");
  assert.equal(routes.crmEditHref("customers", "A & B"), "/templates/crm-template/customers/new?edit=A%20%26%20B");
  assert.equal(routes.crmDetailHref("sales", "A/B"), "/templates/crm-template/sales/A%2FB");
});

test("sales keep cents, deal stage and payment status independent", () => {
  const data = loadTemplate("crm-template/_data.ts");
  const { buildSale, previewSaleDraft: preview, normalizeDisplayDate } = loadTemplate("crm-template/_record-draft.ts", { "./_data": data });
  for (const amount of ["0", "-2", "1,25", "1.222", "1e3", "12USD", "Infinity"]) {
    assert.equal(buildSale({ ...preview, amount }, undefined, "test"), null, amount);
  }
  assert.equal(normalizeDisplayDate("29 Feb 2025"), null);
  assert.equal(normalizeDisplayDate("29 feb 2024"), "29 Feb 2024");
  const edited = buildSale({ ...preview, amount: "$12,500.05", stage: "Negotiation", status: "Paid" }, data.sales[1], "unused");
  assert.equal(edited.id, data.sales[1].id);
  assert.equal(edited.client, edited.customer);
  assert.equal(edited.product, edited.transaction);
  assert.equal(edited.amount, edited.total);
  assert.equal(edited.total, "$12,500.05");
  assert.equal(edited.stage, "Negotiation");
  assert.equal(edited.status, "Paid");
});

test("mobile CRM exposes a record link without scrolling and keeps recovery outside the wide grid", () => {
  const { createElement } = require("react");
  const { renderToStaticMarkup } = require("react-dom/server");
  const ignore = () => null;
  let query = "";
  const ui = {
    "next/link": { default: "a" },
    "@aideui/core/icons": {
      AddCircleLinear: ignore, CloudDownloadLinear: ignore, MagniferLinear: ignore, TrashBinTrashLinear: ignore,
      MenuDotsBold: ignore, AltArrowDownLinear: ignore, AltArrowUpLinear: ignore, DownloadMinimalisticLinear: ignore,
    },
    "@aideui/core": {
      Button: ({ children }) => children, ConfirmationDialog: ignore, EmptyState: ({ action }) => action,
      IconButton: ignore, ButtonGroup: ignore, DropdownMenu: ignore, cn: (...classes) => classes.filter(Boolean).join(" "),
      Toolbar: ignore, ToolbarActions: ignore, ToolbarSearchInput: ignore, ToolbarSelectDropdown: ignore,
      DataTable({ rows, columns, tableMinWidth, maxHeight }) {
        assert.equal(tableMinWidth, 0);
        assert.equal(maxHeight, undefined, "on mobile the page owns vertical scrolling");
        assert.equal(columns.length, 1);
        // Core gives an unspecified first column 1% width, collapsing a fixed-layout table.
        assert.equal(columns[0].width, "w-auto");
        return columns[0].render(rows[0], 0);
      },
    },
  };
  const csv = loadTemplate("_shared/download-csv.ts");
  const { CrmRecordList } = loadTemplate("crm-template/_record-list.tsx", {
    ...ui,
    "next/navigation": { useRouter: () => ({}), useSearchParams: () => new URLSearchParams(query) },
    "./_routes": loadTemplate("crm-template/_routes.ts"),
    "./_chrome": { CrmPageHeader: ignore, CrmTemplateShell: ({ children }) => children },
    "../_shared/responsive-table": loadTemplate("_shared/responsive-table.tsx", {
      ...ui,
      "./download-csv": csv,
      "./use-template-mobile": { useTemplateMobile: () => true },
    }),
    "../_shared/use-local-list": loadTemplate("_shared/use-local-list.ts", { "@aideui/core": loadTemplate("../../../core/src/lib/use-local-page.ts") }),
    "../_shared/download-csv": csv,
  });
  const render = () => renderToStaticMarkup(createElement(CrmRecordList, {
    kind: "sales", title: "Sales", noun: ["sale", "sales"], statuses: ["Paid"],
    rows: [{ id: "deal-2", name: "Project", status: "Paid" }], sortBy: {},
    columns: [{ key: "name", header: "Deal", render: row => row.name }, { key: "status", render: row => row.status }],
    label: row => row.name, searchText: row => [row.name], tableMinWidth: 1030,
    compact: row => ({ title: row.name, subtitle: "Customer", value: "$123.45" }),
  }));
  const html = render();
  assert.match(html, /href="\/templates\/crm-template\/sales\/deal-2"/);
  assert.ok(html.includes("$123.45") && html.includes("Paid"));
  query = "q=missing";
  assert.match(render(), /Clear filters/);
});

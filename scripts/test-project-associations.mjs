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

await import("../core/test/setup/dom-globals.cjs");
const { act, createElement: h } = await import("react");
const { createRoot } = await import("react-dom/client");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const realData = loadTemplate("project-template/_data.ts");
const list = loadTemplate("_shared/use-local-list.ts", { "@aideui/core": loadTemplate("../../../core/src/lib/use-local-page.ts") });

const pushed = [];
let routeId = "";
const passthrough = tag => ({ children, className }) => h(tag, { className }, children);
const core = {
  Panel: passthrough("div"),
  StyledLink: ({ children, href }) => h("a", { href }, children),
  Avatar: ({ src }) => h("img", { src }),
  Button: ({ children, onClick }) => h("button", { type: "button", onClick }, children),
  ChatBubble: () => null, ChatInputBar: () => null, FileCard: () => null, LineChartStatCard: () => null,
  TabBar: ({ tabs, onChange }) => h("nav", null, tabs.map((tab, index) => h("button", { key: tab.label, "data-tab": tab.label, onClick: () => onChange(index) }, tab.label))),
  DataTable: ({ columns, rows, getRowKey, emptyState, currentPage, totalPages, paginationLabel, onPageChange }) => h("div", { "data-table": "" },
    rows.length === 0 ? h("p", { "data-empty": "" }, emptyState) : h("table", null, h("tbody", null, rows.map(row => h("tr", { key: getRowKey(row), "data-key": getRowKey(row) },
      columns.map(column => h("td", { key: column.key }, column.render(row))))))),
    h("span", { "data-label": "" }, paginationLabel),
    h("button", { "data-next": "", onClick: () => onPageChange(currentPage + 1) }, `next of ${totalPages}`)),
};
const chrome = { PageTop: ({ title }) => h("h1", null, title), ProjectTemplateShell: passthrough("main") };
const logos = { ProjectLogo: ({ name }) => h("i", { "data-logo": name }) };
const nextNavigation = { useParams: () => ({ id: routeId }), useRouter: () => ({ push: url => pushed.push(url) }) };

function loadPage(file, data) {
  return loadTemplate(file, {
    "@aideui/core": core,
    "@aideui/core/icons": new Proxy({}, { get: () => () => null }),
    "next/navigation": nextNavigation,
    "@/blocks/kpi-metrics/kpi-metrics": { KpiMetrics: passthrough("section") },
    "../../_chrome": chrome,
    "../../_logos": logos,
    "../../_density": { projectPageStackClass: "", projectPanelClass: "" },
    "../../_data": data,
    "../../_records": { useProjectRecords: () => data },
    "../../../_shared/use-local-list": list,
  }).default;
}

async function mount(Page, id) {
  routeId = id;
  const host = document.createElement("div");
  const root = createRoot(host);
  await act(() => root.render(h(Page)));
  return {
    host,
    keys: () => [...host.querySelectorAll("[data-key]")].map(row => row.getAttribute("data-key")),
    empty: () => host.querySelector("[data-empty]")?.textContent,
    label: () => host.querySelector("[data-label]").textContent,
    text: () => host.textContent,
    tab: name => act(() => host.querySelector(`[data-tab="${name}"]`).click()),
    next: () => act(() => host.querySelector("[data-next]").click()),
    click: selector => act(() => host.querySelector(selector).click()),
    unmount: () => act(() => root.unmount()),
  };
}

const ClientPage = loadPage("project-template/clients/[id]/page.tsx", realData);
const MemberPage = loadPage("project-template/members/[id]/page.tsx", realData);
const { clients, members, projects } = realData;

test("client data: every company matches exactly one project with the same logo", () => {
  assert.equal(clients.length, 10);
  for (const client of clients) {
    const matches = projects.filter(project => project.client === client.company);
    assert.equal(matches.length, 1, client.company);
    assert.equal(matches[0].logo, client.logo, client.company);
  }
  assert.equal(new Set(clients.map(client => client.company)).size, clients.length);
});

test("each client page lists only its own project, including late ones", async () => {
  for (const client of clients) {
    const own = projects.find(project => project.client === client.company);
    const page = await mount(ClientPage, client.id);
    try {
      assert.deepEqual(page.keys(), [own.id], client.id);
      assert.match(page.label(), /Showing 1-1 from 1/);
      assert.equal(page.host.querySelector("[data-key] [data-logo]").getAttribute("data-logo"), client.logo);
      assert.match(page.text(), new RegExp(`Total projects${client.projects}Projects in sample1`));
      pushed.length = 0;
      await page.click("[data-key] button");
      assert.deepEqual(pushed, [`/templates/project-template/projects/${own.id}`]);
    } finally { await page.unmount(); }
  }
  assert.ok(projects.findIndex(project => project.client === "Lightbulb") >= 5);
});

test("client with no matching project shows an explicit empty state; similar names do not match", async () => {
  const project = { ...projects[0], id: "p1", client: "Oksy.co Labs" };
  const data = { ...realData, projects: [project, { ...projects[0], id: "p2", client: "oksy.co" }] };
  const page = await mount(loadPage("project-template/clients/[id]/page.tsx", data), "mary");
  try {
    assert.deepEqual(page.keys(), []);
    assert.equal(page.empty(), "No projects linked to this client in this sample.");
    assert.match(page.text(), /Total projects14Projects in sample0/);
  } finally { await page.unmount(); }
});

test("client links require consistent logo and no duplicated company or company+logo", async () => {
  const mary = realData.clients.find(client => client.id === "mary");
  const own = realData.projects.find(project => project.client === mary.company);
  const cases = {
    wrongLogo: { ...realData, projects: [{ ...own, logo: `${mary.logo}-x` }] },
    duplicateClient: { ...realData, clients: [...realData.clients, { ...mary, id: "mary-2" }] },
  };
  for (const [name, data] of Object.entries(cases)) {
    const page = await mount(loadPage("project-template/clients/[id]/page.tsx", data), "mary");
    try {
      assert.deepEqual(page.keys(), [], name);
      assert.equal(page.empty(), "No projects linked to this client in this sample.", name);
    } finally { await page.unmount(); }
  }
});

test("a client can have many projects; other companies and wrong logos are excluded", async () => {
  const mary = realData.clients.find(client => client.id === "mary");
  const template = realData.projects.find(project => project.client === mary.company);
  const matching = Array.from({ length: 7 }, (_, index) => ({ ...template, id: `mary-p${index + 1}`, name: `Mary ${index + 1}` }));
  const otherCompany = { ...template, id: "other-company", client: "Another Company" };
  const wrongLogo = { ...template, id: "wrong-logo", logo: `${mary.logo}-x` };
  const data = { ...realData, projects: [otherCompany, wrongLogo, ...matching] };
  const page = await mount(loadPage("project-template/clients/[id]/page.tsx", data), "mary");
  try {
    assert.deepEqual(page.keys(), matching.slice(0, 5).map(project => project.id));
    assert.match(page.label(), /Showing 1-5 from 7/);
    await page.next();
    assert.deepEqual(page.keys(), ["mary-p6", "mary-p7"]);
    assert.match(page.label(), /Showing 6-7 from 7/);
    assert.match(page.text(), /Projects in sample7/);
  } finally { await page.unmount(); }
});

test("members with no explicit links show empty states, not shared rows", async () => {
  assert.equal(members.length, 5);
  for (const member of members) {
    const page = await mount(MemberPage, member.id);
    try {
      assert.deepEqual(page.keys(), [], member.id);
      assert.equal(page.empty(), "No projects linked to this member in this sample.");
      await page.tab("Task");
      assert.equal(page.empty(), "No tasks linked to this member in this sample.");
      assert.match(page.text(), new RegExp(`Assigned projects${member.assigned}Projects in sample0`));
      assert.match(page.text(), /In Progress \(linked tasks\)0/);
      assert.doesNotMatch(page.text(), /ID011221|\+2 today/);
    } finally { await page.unmount(); }
  }
  assert.ok([...projects, ...realData.tasks].every(row => row.memberIds === undefined), "no unverified member IDs are populated");
});

test("members link only by explicit ID; matching names and avatars are ignored", async () => {
  const [linda, jay] = members;
  const template = realData.projects[0];
  const projectList = Array.from({ length: 7 }, (_, index) => ({
    ...template, id: `linked-${index + 1}`, name: `Linked ${index + 1}`, status: index % 2 ? "Draft" : "In Progress", memberIds: ["linda"],
  }));
  const decoys = [
    { ...template, id: "same-avatar", members: [linda.avatar], memberIds: ["jay"] },
    { ...template, id: "same-name", name: linda.name, members: [linda.avatar] },
    { ...template, id: "partial-id", memberIds: ["lind", "linda2"] },
  ];
  const taskTemplate = realData.tasks[0];
  const taskList = [
    { ...taskTemplate, id: "t1", status: "In Progress", memberIds: ["linda"] },
    { ...taskTemplate, id: "t2", status: "Finished", memberIds: ["linda", "jay"] },
    { ...taskTemplate, id: "t3", status: "Finished", memberIds: ["linda"] },
    { ...taskTemplate, id: "t4", status: "Not Started", members: [linda.avatar], memberIds: ["jay"] },
  ];
  const data = { ...realData, projects: [...decoys, ...projectList], tasks: taskList };
  const Page = loadPage("project-template/members/[id]/page.tsx", data);

  const page = await mount(Page, "linda");
  try {
    assert.deepEqual(page.keys(), projectList.slice(0, 5).map(project => project.id));
    assert.match(page.label(), /Showing 1-5 from 7/);
    await page.next();
    assert.deepEqual(page.keys(), ["linked-6", "linked-7"]);
    assert.match(page.label(), /Showing 6-7 from 7/);
    assert.match(page.text(), /Assigned projects43Projects in sample7/);
    assert.match(page.text(), /In Progress \(linked tasks\)1/);
    assert.match(page.text(), /Not Started \(linked tasks\)0/);
    assert.match(page.text(), /Finished \(linked tasks\)2/);
    assert.ok([...page.host.querySelectorAll("td")].some(cell => cell.textContent === "Draft"));

    pushed.length = 0;
    await page.click("[data-key='linked-6'] button");
    assert.deepEqual(pushed, ["/templates/project-template/projects/linked-6"]);

    await page.tab("Task");
    assert.deepEqual(page.keys(), ["t1", "t2", "t3"]);
    pushed.length = 0;
    await page.click("[data-key='t2'] button");
    assert.deepEqual(pushed, ["/templates/project-template/tasks/t2"]);
  } finally { await page.unmount(); }

  const other = await mount(Page, jay.id);
  try {
    assert.deepEqual(other.keys(), ["same-avatar"]);
    await other.tab("Task");
    assert.deepEqual(other.keys(), ["t2", "t4"]);
    assert.match(other.text(), /Not Started \(linked tasks\)1/);
  } finally { await other.unmount(); }

  const unlinked = await mount(Page, "john");
  try {
    assert.equal(unlinked.empty(), "No projects linked to this member in this sample.");
  } finally { await unlinked.unmount(); }
});

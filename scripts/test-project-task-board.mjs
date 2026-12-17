import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = "src/app/templates/project-template";

function load(file, imports = {}) {
  const source = fs.readFileSync(path.join(root, file), "utf8");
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
const typeInto = (input, value) => act(() => {
  Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, value);
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
});
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const data = load("_data.ts");
const state = { id: "alpha", pushed: [] };
const passthrough = ({ children }) => h("div", null, children);
const icon = () => null;
const core = {
  Panel: ({ children, as = "div" }) => h(as, null, children),
  Avatar: icon, AvatarGroup: passthrough, CellActions: icon, FileCard: icon, FileTypeIcon: icon,
  CellMuted: ({ children }) => h("span", { "data-testid": "muted" }, children),
  Button: ({ children, onClick }) => h("button", { onClick }, children),
  ProgressBar: ({ value, color }) => h("div", { "data-testid": "progress", "data-value": value, "data-color": color }),
  StatusBadge: ({ label }) => h("span", { "data-testid": "badge" }, label),
  TabBar: ({ tabs, onChange }) => h("div", null, tabs.map((tab, index) => h("button", { key: tab.label, "data-tab": tab.label, onClick: () => onChange(index) }, tab.label))),
  TextField: ({ value, onChange, placeholder }) => h("input", { value: value ?? "", placeholder, onChange: event => onChange?.(event.target.value) }),
};
const page = load("projects/[id]/page.tsx", {
  "@/app/templates/_shared/project-section": { ProjectSection: passthrough },
  "@aideui/core": core,
  "@aideui/core/icons": new Proxy({}, { get: () => icon }),
  "@solar-icons/react": { MagnifierBoldIcon: icon },
  "next/navigation": { useParams: () => ({ id: state.id }), useRouter: () => ({ push: href => state.pushed.push(href) }) },
  "../../_chrome": { PageTop: icon, ProjectTemplateShell: passthrough },
  "../../_data": data,
  "../../_records": { useProjectRecords: () => data },
  "../../_density": { projectPageStackClass: "", projectPanelClass: "" },
  "../../_modals": { TemplateDeleteDialog: icon, TemplateFormModal: icon },
  "../../_logos": { ProjectLogo: icon },
}).default;

async function mount(projectId, tab) {
  state.id = projectId;
  state.pushed = [];
  const container = document.createElement("div");
  const root = createRoot(container);
  await act(() => root.render(h(page)));
  await act(() => container.querySelector(`[data-tab="${tab}"]`).click());
  return { container, unmount: () => act(() => root.unmount()) };
}

const columns = container => [...container.querySelectorAll("section")].filter(section => section.querySelector("h3"));
const heading = section => section.querySelector("h3").textContent;
const cardTitles = section => [...section.querySelectorAll("h4")].map(title => title.textContent);
const columnTitle = { "Not Started": "To Do", "In Progress": "In Progress", Finished: "Done" };

test("task data maps every shared task to a distinct existing project", () => {
  assert.equal(data.tasks.length, 5);
  const expected = { "marketing-partnership": "template", "app-redesign": "website", "payment-redesign": "promotion", "landing-page": "marketing", "template-design": "alpha" };
  for (const task of data.tasks) {
    assert.equal(task.projectId, expected[task.id]);
    assert.ok(data.projects.some(project => project.id === task.projectId));
  }
});

for (const tab of ["Task", "Teams"]) {
  test(`${tab} board shows each project's own tasks once, grouped by status`, async () => {
    const seen = [];
    for (const project of data.projects) {
      const t = await mount(project.id, tab);
      try {
        const sections = columns(t.container);
        assert.deepEqual(sections.map(section => heading(section).replace(/ \(\d+\)$/, "")), ["To Do", "In Progress", "Done"]);
        const own = data.tasks.filter(task => task.projectId === project.id);
        for (const section of sections) {
          const expected = own.filter(task => columnTitle[task.status] === heading(section).replace(/ \(\d+\)$/, "")).map(task => task.name.replace("...", ""));
          assert.deepEqual(cardTitles(section), expected);
          assert.match(heading(section), new RegExp(`\\(${expected.length}\\)$`));
          seen.push(...cardTitles(section));
        }
        assert.equal(t.container.querySelectorAll("article").length, own.length);
        assert.ok(!sections.some(section => section.textContent.includes("Blocked")));
        if (own.length === 0) assert.match(t.container.textContent, /No tasks in this project yet/);
      } finally { await t.unmount(); }
    }
    assert.equal(seen.length, data.tasks.length);
  });
}

test("progress labels, bars, priority and links follow task data", async () => {
  for (const [projectId, taskId] of [["promotion", "payment-redesign"], ["marketing", "landing-page"], ["website", "app-redesign"]]) {
    const task = data.tasks.find(item => item.id === taskId);
    const t = await mount(projectId, "Task");
    try {
      const article = t.container.querySelector("article");
      assert.match(article.textContent, new RegExp(`${task.progress}%`));
      assert.ok(!article.textContent.includes("Blocked"));
      const bar = article.querySelector("[data-testid=progress]");
      assert.equal(Number(bar.dataset.value), task.progress);
      assert.equal(bar.dataset.color, task.progress === 100 ? "green" : task.priority === "High" ? "red" : "yellow");
      assert.equal(article.querySelector("[data-testid=badge]").textContent, task.priority);
      await act(() => article.querySelector("h4").closest("button").click());
      assert.deepEqual(state.pushed, [`/templates/project-template/tasks/${task.id}`]);
    } finally { await t.unmount(); }
  }
});

test("task search filters the board and shows an empty state", async () => {
  const t = await mount("marketing", "Task");
  try {
    const input = t.container.querySelector("input");
    await typeInto(input, "landing");
    assert.equal(t.container.querySelectorAll("article").length, 1);
    await typeInto(input, "zzz");
    assert.equal(t.container.querySelectorAll("article").length, 0);
    assert.match(t.container.textContent, /No tasks match your search/);
  } finally { await t.unmount(); }
});

test("attachment tab shows a truthful count and searches by file name", async () => {
  const t = await mount("alpha", "Attachment");
  try {
    assert.match(t.container.textContent, /11 files/);
    assert.ok(!t.container.textContent.includes("Filters"));
    const input = t.container.querySelector("input");
    await typeInto(input, "PDF");
    assert.match(t.container.textContent, /3 files/);
    await typeInto(input, "nothing");
    assert.match(t.container.textContent, /0 files/);
    assert.match(t.container.textContent, /No attachments match your search/);
  } finally { await t.unmount(); }
});

test("same-title tasks are told apart by project and id, and status picks the column", async () => {
  const base = data.tasks.find(item => item.id === "template-design");
  const original = data.tasks.length;
  data.tasks.push(
    { ...base, id: "twin-a", name: "Twin", status: "Not Started", priority: "High", progress: 100 },
    { ...base, id: "twin-b", name: "Twin", status: "In Progress", client: "Other", priority: "Low", progress: 0 },
    { ...base, id: "twin-foreign", projectId: "website", name: "Twin", status: "Finished" },
  );
  const t = await mount("alpha", "Task");
  try {
    const twins = columns(t.container).map(section => [heading(section).replace(/ \(\d+\)$/, ""), [...section.querySelectorAll("h4")].filter(title => title.textContent === "Twin")]);
    assert.deepEqual(twins.map(([column, titles]) => [column, titles.length]), [["To Do", 1], ["In Progress", 1], ["Done", 0]]);
    for (const [[, [title]], id] of [[twins[0], "twin-a"], [twins[1], "twin-b"]]) {
      state.pushed = [];
      await act(() => title.closest("button").click());
      assert.deepEqual(state.pushed, [`/templates/project-template/tasks/${id}`]);
    }
  } finally {
    data.tasks.length = original;
    await t.unmount();
  }
});

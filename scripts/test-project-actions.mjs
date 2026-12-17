import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const root = "src/app/templates";
const resolveFile = base => [base, `${base}.ts`, `${base}.tsx`].find(file => fs.existsSync(file) && fs.statSync(file).isFile());

function loadTemplate(file, overrides = {}) {
  const full = resolveFile(path.join(root, file));
  const compiled = ts.transpileModule(fs.readFileSync(full, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const exports = {};
  const load = name => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name.startsWith(".")) return loadTemplate(path.relative(root, path.join(path.dirname(full), name)), overrides);
    return require(name);
  };
  new Function("exports", "require", compiled)(exports, load);
  return exports;
}

await import("../core/test/setup/dom-globals.cjs");
const { act, createElement: h } = await import("react");
const { createRoot } = await import("react-dom/client");
const { renderToString } = await import("react-dom/server");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const seed = loadTemplate("project-template/_data.ts");
const seedSnapshot = JSON.stringify({ projects: seed.projects, tasks: seed.tasks });
const freshRecords = () => loadTemplate("project-template/_records.ts", { "./_data": seed });
const values = { name: "Alpha", client: seed.clients[0].company, dueDate: "01 Jan 2030", budget: "$1,000", description: "First" };
const unwrap = result => assert.equal(result, undefined, String(result));

async function mountView(records) {
  const latest = { current: null };
  const View = () => { latest.current = records.useProjectRecords(); return null; };
  const host = createRoot(document.createElement("div"));
  await act(() => host.render(h(View)));
  return { latest, unmount: () => act(() => host.unmount()) };
}
const idsOf = rows => rows.map(row => row.id);

test.beforeEach(() => { window.sessionStorage.clear(); });
test.afterEach(() => assert.equal(JSON.stringify({ projects: seed.projects, tasks: seed.tasks }), seedSnapshot, "seed arrays mutated"));

test("server render shows seed data and nothing is stored until a change", async () => {
  const records = freshRecords();
  let html = "";
  const View = () => { const { projects, tasks } = records.useProjectRecords(); return h("p", null, `${projects.length}/${tasks.length}`); };
  html = renderToString(h(View));
  assert.equal(html.replace(/<[^>]+>/g, ""), `${seed.projects.length}/${seed.tasks.length}`);
  assert.equal(window.sessionStorage.length, 0);
  assert.equal(window.localStorage.length, 0);
});

test("edits persist in sessionStorage only and rehydrate in a fresh module, updating two views", async () => {
  const records = freshRecords();
  const [a, b] = [await mountView(records), await mountView(records)];
  const target = seed.projects[1];
  await act(async () => unwrap(records.editProject(target.id, { name: "Renamed", status: "Draft", budget: "$9" })));
  for (const view of [a, b]) {
    const { projects } = view.latest.current;
    assert.deepEqual(idsOf(projects), idsOf(seed.projects));
    const edited = projects.find(project => project.id === target.id);
    assert.deepEqual([edited.name, edited.status, edited.budget], ["Renamed", "Draft", "$9.00"]);
    assert.deepEqual(edited.client, target.client);
    assert.deepEqual(projects.filter(project => project.id !== target.id), seed.projects.filter(project => project.id !== target.id));
  }
  assert.ok(window.sessionStorage.length > 0);
  assert.equal(window.localStorage.length, 0);
  await a.unmount(); await b.unmount();

  const reopened = await mountView(freshRecords());
  assert.equal(reopened.latest.current.projects.find(project => project.id === target.id).name, "Renamed");
  await reopened.unmount();
});

test("add keeps duplicates distinct; edit and delete address one record by id", async () => {
  const records = freshRecords();
  const view = await mountView(records);
  await act(async () => { unwrap(records.addProject(values)); unwrap(records.addProject(values)); });
  const added = view.latest.current.projects.filter(project => !seed.projects.some(own => own.id === project.id));
  assert.equal(added.length, 2);
  assert.notEqual(added[0].id, added[1].id);
  assert.deepEqual(added.map(project => project.name), ["Alpha", "Alpha"]);
  await act(async () => unwrap(records.editProject(added[0].id, { name: "Beta" })));
  assert.deepEqual(added.map(own => view.latest.current.projects.find(project => project.id === own.id).name), ["Beta", "Alpha"]);
  await act(async () => unwrap(records.deleteProject(added[0].id)));
  assert.deepEqual(view.latest.current.projects.filter(project => added.some(own => own.id === project.id)).map(project => project.id), [added[1].id]);
  await view.unmount();
});

test("deleting a project cascades its tasks only; task add, edit and delete work by id", async () => {
  const records = freshRecords();
  const view = await mountView(records);
  const owner = seed.projects.find(project => seed.tasks.some(task => task.projectId === project.id));
  const own = seed.tasks.filter(task => task.projectId === owner.id);
  const others = seed.tasks.filter(task => task.projectId !== owner.id);
  await act(async () => unwrap(records.addTask(owner.id, { name: "Same", priority: "High", dueDate: "02 Feb 2030" })));
  await act(async () => unwrap(records.addTask(owner.id, { name: "Same", priority: "Low", dueDate: "03 Feb 2030" })));
  const created = view.latest.current.tasks.filter(task => !seed.tasks.some(item => item.id === task.id)).reverse();
  assert.equal(created.length, 2);
  assert.ok(created.every(task => task.projectId === owner.id && task.name === "Same"));
  assert.notEqual(created[0].id, created[1].id);
  await act(async () => unwrap(records.editTask(created[0].id, { priority: "Medium", status: "Finished" })));
  const [edited, untouched] = created.map(task => view.latest.current.tasks.find(item => item.id === task.id));
  assert.deepEqual([edited.priority, edited.status, untouched.priority], ["Medium", "Finished", "Low"]);
  await act(async () => unwrap(records.deleteTask(created[1].id)));
  assert.ok(!view.latest.current.tasks.some(task => task.id === created[1].id));
  await act(async () => unwrap(records.deleteProject(owner.id)));
  assert.ok(!view.latest.current.projects.some(project => project.id === owner.id));
  assert.deepEqual(view.latest.current.tasks, others);
  assert.equal(own.length > 0, true);
  await view.unmount();
});

test("invalid ids and invalid values return errors and change nothing; corrupt storage falls back to seed", async () => {
  const records = freshRecords();
  const view = await mountView(records);
  const before = JSON.stringify(view.latest.current);
  const bad = [
    records.editProject("missing", { name: "x" }), records.deleteProject("missing"),
    records.editTask("missing", { name: "x" }), records.deleteTask("missing"),
    records.addTask("missing", { name: "x", priority: "Low", dueDate: "d" }),
    records.editProject(seed.projects[0].id, { name: "   " }),
    records.editTask(seed.tasks[0].id, { name: "" }),
    records.editTask(seed.tasks[0].id, { priority: "Urgent" }),
    records.editProject(seed.projects[0].id, { status: "Bogus" }),
    ...["name", "client", "dueDate", "budget"].map(key => records.addProject({ ...values, [key]: " " })),
  ];
  bad.forEach((result, index) => assert.equal(typeof result, "string", `case ${index}`));
  assert.equal(JSON.stringify(view.latest.current), before);
  await view.unmount();

  await act(async () => unwrap(records.editProject(seed.projects[0].id, { name: "Saved" })));
  for (let index = 0; index < window.sessionStorage.length; index += 1) window.sessionStorage.setItem(window.sessionStorage.key(index), "{bad json");
  const recovered = await mountView(freshRecords());
  assert.deepEqual({ projects: recovered.latest.current.projects, tasks: recovered.latest.current.tasks }, { projects: seed.projects, tasks: seed.tasks });
  await recovered.unmount();
});

// --- modals -----------------------------------------------------------------
const noop = () => null;
const core = {
  Modal: ({ open, children }) => open ? h("div", { "data-modal": "" }, children) : null,
  Button: ({ children, onClick, disabled, type = "button" }) => h("button", { type, disabled, onClick }, children),
  TextField: ({ label, value, onChange }) => h("input", { "aria-label": label, value: value ?? "", onChange: event => onChange?.(event.target.value) }),
  ConfirmationDialog: ({ confirmLabel, cancelLabel, onConfirm, onCancel, description }) => h("div", null, h("p", null, description),
    h("button", { "data-confirm": "", disabled: !onConfirm, onClick: onConfirm }, confirmLabel),
    h("button", { "data-cancel": "", onClick: onCancel }, cancelLabel)),
};
const modals = loadTemplate("project-template/_modals.tsx", {
  "@aideui/core": core,
  "@aideui/core/icons": new Proxy({}, { get: () => noop }),
  "../_shared/modal": { Modal: ({ open, onClose, children }) => core.Modal({ open, onOpenChange: onClose, children }) },
});

async function mountModal(render) {
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createRoot(host);
  await act(() => mounted.render(render(true)));
  return {
    host, rerender: open => act(() => mounted.render(render(open))),
    button: label => [...host.querySelectorAll("button")].find(button => button.textContent === label),
    type: (label, text) => act(() => {
      const input = host.querySelector(`[aria-label="${label}"]`);
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set.call(input, text);
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    }),
    click: element => act(() => element.click()),
    unmount: async () => { await act(() => mounted.unmount()); host.remove(); },
  };
}

test("form modal submits values keyed by label, keeps open on error, closes on success, drops drafts on cancel", async () => {
  const submitted = []; let closed = 0; let outcome = "Name already used";
  const fields = [{ label: "Project Name", value: "Seed" }, { label: "Budget", value: "$1" }];
  const view = await mountModal(open => h(modals.TemplateFormModal, { title: "T", open, fields, onClose: () => { closed += 1; }, onSubmit: input => { submitted.push(input); return outcome; } }));
  await view.type("Project Name", "Draft");
  await view.click(view.button("Save"));
  assert.deepEqual(submitted, [{ "Project Name": "Draft", Budget: "$1" }]);
  assert.equal(closed, 0);
  assert.match(view.host.textContent, /Name already used/);
  assert.equal(view.host.querySelector('[aria-label="Project Name"]').value, "Draft");
  outcome = undefined;
  await view.click(view.button("Save"));
  assert.equal(closed, 1);

  await view.type("Project Name", "Abandoned");
  await view.click(view.button("Cancel"));
  assert.equal(closed, 2);
  await view.rerender(false); await view.rerender(true);
  assert.equal(view.host.querySelector('[aria-label="Project Name"]').value, "Seed");
  assert.doesNotMatch(view.host.textContent, /Name already used/);
  await view.unmount();
});

test("form modal without onSubmit is a read-only preview with no working Save", async () => {
  let closed = 0;
  const view = await mountModal(open => h(modals.TemplateFormModal, { title: "T", open, fields: [{ label: "A", value: "1" }], onClose: () => { closed += 1; } }));
  assert.equal(view.button("Save"), undefined);
  assert.match(view.host.textContent, /Read-only demo/);
  assert.equal(view.host.querySelector('[aria-label="A"]').value, "1");
  await view.click(view.button("Close"));
  assert.equal(closed, 1);
  await view.unmount();
});

test("delete dialog runs onConfirm, stays open on error, and is disabled when read-only", async () => {
  let closed = 0; let confirms = 0; let outcome = "Cannot delete";
  const view = await mountModal(open => h(modals.TemplateDeleteDialog, { open, title: "Del", description: "Sure?", onClose: () => { closed += 1; }, onConfirm: () => { confirms += 1; return outcome; } }));
  await view.click(view.host.querySelector("[data-confirm]"));
  assert.deepEqual([confirms, closed], [1, 0]);
  assert.match(view.host.textContent, /Cannot delete/);
  outcome = undefined;
  await view.click(view.host.querySelector("[data-confirm]"));
  assert.deepEqual([confirms, closed], [2, 1]);
  await view.click(view.host.querySelector("[data-cancel]"));
  assert.equal(closed, 2);
  await view.unmount();

  const preview = await mountModal(open => h(modals.TemplateDeleteDialog, { open, title: "Del", description: "Sure?", onClose: () => { closed += 1; } }));
  assert.equal(preview.host.querySelector("[data-confirm]"), null);
  assert.match(preview.host.textContent, /Read-only demo/);
  await preview.click(preview.button("Close"));
  assert.equal(closed, 3);
  await preview.unmount();
});

import assert from "node:assert/strict";
import path from "node:path";
import { createRequire } from "node:module";
import test from "node:test";

await import("../core/test/setup/dom-globals.cjs");
const coreRequire = createRequire(path.resolve("core/package.json"));
const { build } = coreRequire("esbuild");

const stem = "/templates";
// Real pages and AideUI components; only next/navigation is replaced by an in-memory router.
const navigationStub = `
  let url = "${stem}"; const listeners = new Set();
  const go = (next) => { url = next; listeners.forEach((notify) => notify()); };
  export const nav = { subscribe: (notify) => (listeners.add(notify), () => listeners.delete(notify)), get: () => url, go };
  const parsed = () => new URL(url, "http://localhost");
  const router = { push: go, replace: go, back: () => go("${stem}"), refresh() {}, prefetch() {} };
  export const useRouter = () => router;
  export const usePathname = () => parsed().pathname;
  export const useSearchParams = () => parsed().searchParams;
  export const redirect = go;
  export const useParams = () => ({ project: parsed().pathname.split("/").pop(), id: parsed().pathname.split("/").pop() });
  export const notFound = () => { throw new Error("notFound"); };
`;
const entry = `
  import { useSyncExternalStore } from "react";
  import { nav } from "next/navigation";
  import Agent from "./src/app/templates/agent/page";
  import ChatLayout from "./src/app/templates/ai-chat/layout";
  import Chat from "./src/app/templates/ai-chat/page";
  import Plugins from "./src/app/templates/ai-chat/plugins/page";
  import Automations from "./src/app/templates/ai-chat/automations/page";
  import Project from "./src/app/templates/ai-chat/projects/[id]/page";
  import Actions from "./src/app/templates/micellaneous-template/actions/page";
  import Files from "./src/app/templates/micellaneous-template/files/page";
  import Calendar from "./src/app/templates/micellaneous-template/calendar/page";
  import Contacts from "./src/app/templates/micellaneous-template/chat/page";
  import TaskLayout from "./src/app/templates/task-board/layout";
  import Tasks from "./src/app/templates/task-board/tasks/page";
  import Projects from "./src/app/templates/task-board/projects/page";
  import TaskProject from "./src/app/templates/task-board/projects/[project]/page";
  import Home from "./src/app/templates/task-board/page";
  import Agents from "./src/app/templates/task-board/agents/page";
  import AgentDetail from "./src/app/templates/task-board/agents/[agent]/page";
  import Library from "./src/app/templates/task-board/library/page";
  import Today from "./src/app/templates/task-board/today/page";
  export { nav, Home, Agents, AgentDetail, Library, Today };
  export * from "./core/test/helpers/dom";
  export function App() {
    const url = useSyncExternalStore(nav.subscribe, nav.get);
    const [, , group, part, id] = new URL(url, "http://localhost").pathname.split("/");
    if (group === "agent") return <Agent />;
    if (group === "micellaneous-template") {
      const Page = {calendar: Calendar, actions: Actions, files: Files, chat: Contacts}[part];
      return <Page />;
    }
    if (group === "ai-chat") {
      const Page = {automations: Automations, plugins: Plugins, projects: Project}[part] ?? Chat;
      return <ChatLayout><Page /></ChatLayout>;
    }
    if (group === "task-board") {
      const Page = part === "projects" ? id ? TaskProject : Projects : Tasks;
      return <TaskLayout><Page /></TaskLayout>;
    }
    return null;
  }
`;
const { outputFiles } = await build({
  stdin: { contents: entry, resolveDir: path.resolve("."), sourcefile: "workspace-entry.tsx", loader: "tsx" },
  loader: { ".css": "empty" }, bundle: true, write: false, jsx: "automatic", tsconfig: path.resolve("tsconfig.json"), platform: "node", format: "cjs", target: "node22", logLevel: "error",
  external: ["react", "react-dom", "jsdom", "@base-ui/*", "motion", "next/*"],
  plugins: [{
    name: "next-navigation-stub",
    setup: (api) => {
      api.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "next/navigation", namespace: "nav-stub" }));
      api.onLoad({ filter: /.*/, namespace: "nav-stub" }, () => ({ contents: navigationStub, loader: "js" }));
    },
  }],
});
const bundle = { exports: {} };
new Function("require", "module", "exports", outputFiles[0].text)(coreRequire, bundle, bundle.exports);
const { App, nav, setup, click, flush } = bundle.exports;
const { act, createElement } = coreRequire("react");

const env = setup();
window.HTMLElement.prototype.hidePopover = window.HTMLElement.prototype.showPopover = () => {};
window.HTMLElement.prototype.scrollIntoView = window.HTMLElement.prototype.scrollTo = () => {};
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.history = window.history;
Object.assign(globalThis, { localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location });
window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
await act(async () => env.root.render(createElement(App)));
test.after(() => env.cleanup());

const text = () => document.body.textContent;
const button = (label, scope = document) => [...scope.querySelectorAll("button")].find((node) => node.textContent.trim() === label || node.getAttribute("aria-label") === label);
const goto = async url => {
  const href = stem + "/" + url;
  window.history.replaceState(null, "", href);
  await act(async () => nav.go(href));
  await flush();
};
const field = selector => document.querySelector(selector);
async function fill(node, value) {
  assert.ok(node);
  await act(async () => {
    const proto = node instanceof window.HTMLTextAreaElement ? window.HTMLTextAreaElement : window.HTMLInputElement;
    Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(node, value);
    node.dispatchEvent(new window.Event("input", { bubbles: true }));
  });
  await flush();
}
const tap = async (label, root) => {
  const target = button(label, root);
  assert.ok(target, `missing ${label}: ${[...document.querySelectorAll("button")].map(b => b.ariaLabel || b.textContent.trim()).join("|").slice(-320)}`);
  await click(target);
  await flush();
};

test("AI chat: separate concurrent replies and recover a missing thread", async t => {
  // Keep both demonstration replies in flight even on a slow CI host.
  const schedule = window.setTimeout.bind(window);
  t.mock.method(window, "setTimeout", (callback, delay, ...args) =>
    schedule(callback, [1400, 2300, 3200].includes(delay) ? 60000 : delay, ...args));
  await goto("ai-chat?thread=missing");
  assert.ok(text().includes("未找到指定对话"));
  await tap("返回对话");
  assert.equal(nav.get(), "/templates/ai-chat");
  const send = async message => {
    await fill(field("textarea"), message);
    await tap("发送消息");
    assert.ok(text().includes(message));
    assert.ok(button("停止生成"));
  };
  await send("first run");
  await goto("ai-chat?thread=seo");
  assert.ok(!button("停止生成"));
  await send("second run");
  await tap("停止生成");
  assert.ok(text().includes("已停止。"));
  await goto("ai-chat?thread=hero");
  assert.ok(button("停止生成"));
  assert.ok(!text().includes("second run"));
  await tap("停止生成");
  assert.ok(!button("停止生成"));
});

test("AI plugins: empty search, recover, install and inspect", async () => {
  await goto("ai-chat/plugins");
  const search = field('[placeholder="搜索插件"]');
  await fill(search, "no-such-plugin");
  assert.ok(text().includes("没有找到匹配的插件"));
  await fill(search, "");
  const add = field('button[aria-label^="添加"]');
  assert.ok(add);
  const name = add.getAttribute("aria-label").slice(2);
  await click(add);
  await tap("管理已添加的插件");
  await fill(search, name);
  assert.ok(text().includes(name));
  assert.ok(!field('button[aria-label^="添加"]'));
});

test("AI automations: invalid input, cancel, create, pause, run", async () => {
  await goto("ai-chat/automations");
  const title = () => field('input[placeholder*="每日构建巡检"]');
  await tap("新建自动化");
  assert.ok(button("创建").disabled);
  await fill(title(), "discard me");
  await tap("取消");
  await tap("新建自动化");
  assert.equal(title().value, "");
  await fill(title(), "演示排程");
  await fill(field("textarea"), "整理笔记");
  await tap("创建");
  await click(field('[aria-label="暂停演示排程"]'));
  const item = field("article");
  assert.ok(item.textContent.includes("已暂停"));
  await tap("立即运行", item);
  assert.ok(button("立即运行", item).disabled);
  await act(async () => new Promise(resolve => setTimeout(resolve, 1650)));
  assert.ok(item.textContent.includes("刚刚成功"));
  assert.ok(text().includes("19 次"));
});

test("AI project: cancel and save instructions, isolate projects, reject missing ID", async () => {
  await goto("ai-chat/projects/website");
  await tap("编辑项目说明");
  await fill(field('[aria-label="项目说明"]'), "cancelled-change");
  await tap("取消");
  assert.ok(!text().includes("cancelled-change"));
  await tap("编辑项目说明");
  await fill(field('[aria-label="项目说明"]'), "saved-change");
  await tap("保存");
  assert.ok(text().includes("saved-change"));
  await goto("ai-chat/projects/console");
  assert.ok(!text().includes("saved-change"));
  await goto("ai-chat/projects/unknown");
  assert.ok(!button("编辑项目说明"));
  await goto("");
  await goto("ai-chat/projects/website");
  assert.ok(button("编辑项目说明"));
  assert.ok(!text().includes("saved-change"));
});

test("task board: discontinued entry redirects", async () => {
  for (const page of ["Home", "Agents", "AgentDetail", "Library", "Today"]) {
    await goto("");
    await act(async () => bundle.exports[page]());
    assert.equal(nav.get(), "/templates/task-board/tasks");
  }
});

test("task board: project search, open, missing ID and return", async () => {
  await goto("task-board/projects");
  const search = field('[placeholder="搜索项目"]');
  await fill(search, "absent-project-key");
  assert.ok(text().includes("没有匹配的项目"));
  await fill(search, "");
  await tap("打开项目 →");
  assert.ok(nav.get().includes("/projects/"));
  assert.ok(!text().includes("项目不存在"));
  await goto("task-board/projects/missing");
  await tap("返回项目");
  assert.equal(nav.get(), "/templates/task-board/projects");
});

test("task board: create a task and search for a missing item", async () => {
  await goto("task-board/tasks");
  await tap("添加任务");
  await fill(field('[placeholder="接下来想完成什么？"]'), "一条新的验收任务");
  await tap("保存任务");
  assert.ok(text().includes("一条新的验收任务"));
  await act(async () => window.dispatchEvent(new window.KeyboardEvent("keydown", { key: "k", ctrlKey: true })));
  const query = field('[placeholder="搜索项目或任务…"]');
  await fill(query, "absent-task-xyz");
  assert.ok(text().includes("没有找到匹配的项目或任务"));
  await fill(query, "一条新的验收任务");
  assert.ok(query.closest('[role="dialog"]').textContent.includes("一条新的验收任务"));
});

test("task board: cancelling a drag preserves IDs; a drop survives remount; a failed write preserves the last saved board", async t => {
  await goto("");
  await goto("task-board/tasks");
  const key = "forge-task-board:v1";
  const saved = () => JSON.parse(localStorage.getItem(key)).tasks;
  const source = () => field('[data-task-id="task-0"]');
  const section = id => field('[data-task-id="' + id + '"]').closest("[data-task-section]");
  const destination = section("task-3").dataset.taskSection;
  const before = saved();
  // jsdom has no pointer capture or geometry. Supply only the hit-tested destination;
  // the real board dispatches, persists and rehydrates the move.
  let hitTarget;
  document.elementFromPoint = () => hitTarget;
  document.documentElement.setPointerCapture = () => {};
  t.after(() => {
    delete document.elementFromPoint;
    delete document.documentElement.setPointerCapture;
  });
  const drag = async (target, cancel = false) => {
    const hit = section(target);
    hitTarget = hit;
    const pointer = (target, event, x) => act(async () => {
      target.dispatchEvent(new window.MouseEvent(event, { bubbles: true, clientX: x, clientY: 25, button: 0 }));
    });
    await pointer(source(), "pointerdown", 5);
    await pointer(window, "pointermove", 85);
    if (cancel) await pointer(window, "pointercancel", 85);
    await pointer(window, "pointerup", 85);
    await flush();
  };
  await drag("task-3", true);
  assert.deepEqual(saved(), before);
  await drag("task-3");
  const after = saved();
  assert.equal(after.find(t => t.id === "task-0").section, destination);
  assert.deepEqual(after.filter(t => t.id !== "task-0"), before.filter(t => t.id !== "task-0"));
  await goto("");
  await goto("task-board/tasks");
  assert.equal(section("task-0").dataset.taskSection, destination);
  const write = window.Storage.prototype.setItem;
  let attempted;
  t.mock.method(window.Storage.prototype, "setItem", function (name, value) {
    if (name === key) {
      attempted = JSON.parse(value).tasks;
      throw new Error("quota");
    }
    return write.call(this, name, value);
  });
  const unsavedDestination = section("task-6").dataset.taskSection;
  await drag("task-6");
  assert.equal(attempted.find(task => task.id === "task-0").section, unsavedDestination);
  assert.ok(text().includes("更改尚未保存到浏览器"));
  assert.deepEqual(saved(), after);
  t.mock.restoreAll();
  await goto("");
  await goto("task-board/tasks");
  assert.equal(section("task-0").dataset.taskSection, destination);
});

test("agent: tool results are shown only on completion; stop and regenerate target this turn", async () => {
  await goto("");
  await goto("agent");
  const log = () => field(".agent-process");
  const inspect = async () => {
    await click(log().querySelector("summary"));
    await click([...log().querySelectorAll("button")].find(node => node.textContent.includes("项目简报.md")));
    await flush();
  };
  await inspect();
  assert.ok(log().textContent.includes("调研、视觉方向"));
  await tap("重新生成");
  await tap("停止生成");
  assert.ok(log().textContent.includes("本次生成已停止"));
  await click(log().querySelector("summary"));
  assert.ok(log().querySelector('[data-tool-group="cancelled"]'));
  assert.match(log().textContent, /分析未完成/);
  assert.doesNotMatch(log().textContent, /已查阅|等待/);
  assert.ok(!log().textContent.includes("调研、视觉方向"));
  await tap("重新生成");
  assert.ok(log().textContent.includes("正在分析项目资料"));
  assert.ok(log().querySelector('[data-tool-group="running"]'));
  assert.doesNotMatch(log().textContent, /已查阅|分析未完成/);
  await tap("停止生成");
});

test("agent: new conversation and failed search", async () => {
  await goto("agent");
  await tap("新建对话");
  assert.ok(text().includes("新对话"));
  await tap("搜索对话");
  await fill(field('[placeholder*="搜索对话或选择工作流"]'), "unknown-xyz");
  assert.ok(text().includes("没有找到对应的对话或命令"));
});

test("contact search empties and recovers, cancel a member search", async () => {
  await goto("micellaneous-template/chat");
  const search = field('[placeholder="Search contacts..."]');
  await fill(search, "absent-contact");
  assert.ok(text().includes("No contacts match"));
  await fill(search, "");
  await goto("micellaneous-template/chat?details=1");
  const select = name => click([...document.querySelectorAll("button")].find(item => item.textContent.includes(name)));
  await select("Wade Warren");
  assert.ok(text().includes("No messages yet"));
  assert.ok(text().includes("wade@aideui.example"));
  assert.ok(!text().includes("jane@aideui.example"));
  await fill(field('[placeholder="Type a message..."]'), "Private draft");
  await select("Jane Cooper");
  assert.equal(field('[placeholder="Type a message..."]').value, "");
  await select("Wade Warren");
  assert.equal(field('[placeholder="Type a message..."]').value, "Private draft");
  await tap("Add Member");
  await fill(field('[placeholder="Search by name or ID..."]'), "absent-contact");
  assert.ok(text().includes("No members available"));
  await tap("Cancel");
  assert.ok(!nav.get().includes("dialog"));
  await tap("Add Member");
  await click(field('[aria-label="Select Jane Cooper"]'));
  await tap("Submit");
  assert.ok(text().includes("13 Members"));
  assert.ok(text().includes("Added Members"));
});

test("calendar: empty draft, submit and export", async () => {
  await goto("micellaneous-template/calendar");
  await tap("Add Event");
  const dialog = field('[role="dialog"]');
  assert.ok(button("Add Event", dialog).disabled);
  await fill(field('[placeholder="Meeting title"]'), "Demo; meeting");
  await tap("Add Event", dialog);
  assert.ok(text().includes("Demo; meeting"));
  await tap("Add Event");
  await fill(field('[placeholder="Meeting title"]'), "Night cap");
  const popup = field('[placeholder="Meeting title"]').closest('[role="dialog"]');
  await click(popup.querySelector('[role="combobox"]'));
  await click([...document.querySelectorAll('[role="option"]')].find(item => item.textContent.trim() === "23:00"));
  await tap("Add Event", popup);
  let data;
  const original = URL.createObjectURL;
  const linkClick = window.HTMLAnchorElement.prototype.click;
  try {
    URL.createObjectURL = blob => { data = blob; return "blob:calendar"; };
    window.HTMLAnchorElement.prototype.click = function () { assert.equal(this.download, "calendar-demo.ics"); };
    await tap("Export");
    const contents = await data.text();
    assert.ok(contents.includes("SUMMARY:Demo\\; meeting"));
    assert.ok(contents.includes("DTSTART:20250513T230000\r\nDURATION:PT1H\r\nSUMMARY:Night cap"));
    assert.ok(!contents.includes("T240000"));
  } finally {
    URL.createObjectURL = original;
    window.HTMLAnchorElement.prototype.click = linkClick;
  }
});

test("actions: duplicate IDs cannot open delete, empty search resets to all rows", async () => {
  await goto("micellaneous-template/actions?dialog=delete&action=ACT-2101&action=ACT-2102");
  assert.ok(!text().includes("Delete Action?"));
  const search = field('[placeholder="Search actions..."]');
  const keys = () => [...document.querySelectorAll("tr[data-row-key]")].map(item => item.dataset.rowKey);
  const before = keys();
  assert.ok(before.includes("ACT-2102"));
  await fill(search, "no-such-action");
  assert.deepEqual(keys(), []);
  await fill(search, "");
  assert.deepEqual(keys(), before);
});

test("files: new file visible even from empty folders view", async () => {
  await goto("micellaneous-template/files");
  await tap("Folders");
  await fill(field('[aria-label="Search files"]'), "nothing-found");
  assert.ok(text().includes("No folders match"));
  await tap("Add File");
  const input = field('input[type="file"]');
  Object.defineProperty(input, "files", { value: [new window.File(["sample"], "report.pdf")] });
  await act(async () => input.dispatchEvent(new window.Event("change", { bubbles: true })));
  await tap("Add to List");
  assert.ok(button("Delete report.pdf"));
  await goto("micellaneous-template/calendar");
  assert.ok(!text().includes("Demo; meeting"));
  await goto("micellaneous-template/files");
  assert.ok(!button("Delete report.pdf"));
});

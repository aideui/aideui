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
  import Team11 from "./src/app/templates/agent/database/page";
  import Team12 from "./src/app/templates/agent/activity/page";
  import Team13 from "./src/app/templates/agent/agents/page";
  import Team14 from "./src/app/templates/agent/hq/page";
  import Team15 from "./src/app/templates/agent/inbox/page";
  import Team16 from "./src/app/templates/agent/inbox-board/page";
  import Team17 from "./src/app/templates/agent/memory/page";
  import Team18 from "./src/app/templates/agent/permissions/page";
  import Team19 from "./src/app/templates/agent/schedules/page";
  import Team20 from "./src/app/templates/agent/skills/page";
  import Team21 from "./src/app/templates/agent/tasks/page";
  import Team22 from "./src/app/templates/agent/thread/page";
  import Team23 from "./src/app/templates/agent/tool-calls/page";
  import Team57 from "./src/app/templates/agent/workload/page";
  import Team56 from "./src/app/templates/agent/releases/page";
  import Team55 from "./src/app/templates/agent/orchestration/page";
  import Team24 from "./src/app/templates/agent/app-shell/page";
  import Team25 from "./src/app/templates/agent/notifications/page";
  import Team26 from "./src/app/templates/agent/preferences/page";
  import Team27 from "./src/app/templates/agent/workflow-builder/page";
  import Team28 from "./src/app/templates/ai-chat/spend-planner/page";
  import Team29 from "./src/app/templates/agent/executions/page";
  import Team30 from "./src/app/templates/agent/guardrails/page";
  import Team31 from "./src/app/templates/agent/investigation/page";
  import Team32 from "./src/app/templates/agent/roadmap/page";
  import Team33 from "./src/app/templates/agent/run-detail/page";
  import Team34 from "./src/app/templates/agent/step-inspector/page";
  import Team35 from "./src/app/templates/agent/usage/page";
  import Team36 from "./src/app/templates/agent/handoffs/page";
  import Team37 from "./src/app/templates/agent/analytics/page";
  import MailInbox from "./src/app/templates/agent/mail-inbox/page";
  import FloatingShell from "./src/app/templates/agent/app-shell-floating/page";
  import IslandShell from "./src/app/templates/agent/app-shell-island/page";
  import Team38 from "./src/app/templates/agent/app-shell-flat/page";
  import Team39 from "./src/app/templates/agent/crm/page";
  import Team63 from "./src/app/templates/agent/settings-security/page";
  import Team62 from "./src/app/templates/agent/settings-privacy/page";
  import Team61 from "./src/app/templates/agent/settings-subscription/page";
  import Team60 from "./src/app/templates/agent/onboarding-website/page";
  import Team59 from "./src/app/templates/agent/onboarding-ready/page";
  import Team58 from "./src/app/templates/agent/onboarding-brand/page";
  import Team54 from "./src/app/templates/agent/model-usage/page";
  import Team53 from "./src/app/templates/agent/brand-regions/page";
  import Team52 from "./src/app/templates/agent/prompt-explorer/page";
  import Team51 from "./src/app/templates/agent/settings-teams/page";
  import Team50 from "./src/app/templates/agent/settings-profile/page";
  import Team49 from "./src/app/templates/agent/settings-models/page";
  import Team48 from "./src/app/templates/agent/settings-general/page";
  import Team47 from "./src/app/templates/agent/schedule/page";
  import Team46 from "./src/app/templates/agent/onboarding-tone/page";
  import Team45 from "./src/app/templates/agent/onboarding/page";
  import Team44 from "./src/app/templates/agent/kanban/page";
  import Team43 from "./src/app/templates/agent/integrations/page";
  import Team42 from "./src/app/templates/agent/files/page";
  import Team41 from "./src/app/templates/agent/folder/page";
  import Team40 from "./src/app/templates/agent/evals/page";
  import Agent from "./src/app/templates/agent/page";
  import ChatLayout from "./src/app/templates/ai-chat/layout";
  import Chat from "./src/app/templates/ai-chat/page";
  import Plugins from "./src/app/templates/ai-chat/plugins/page";
  import ProgressChat from "./src/app/templates/ai-chat/progress/page";
  import RevenueAnalyst from "./src/app/templates/ai-chat/revenue-analyst/page";
  import RunDetail from "./src/app/templates/ai-chat/run/page";
  import AssistantStart from "./src/app/templates/ai-chat/start/page";
  import Builder from "./src/app/templates/ai-chat/workflow-builder/page";
  import CreativeTeam from "./src/app/templates/ai-chat/agents/page";
  import ProjectChats from "./src/app/templates/ai-chat/double-sidebar/page";
  import Connection from "./src/app/templates/ai-chat/fix-connection/page";
  import Workspace from "./src/app/templates/ai-chat/overview/page";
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
    if (group === "agent") {
      const Page = {"mail-inbox": MailInbox, "app-shell-floating": FloatingShell, "app-shell-island": IslandShell, database: Team11, activity: Team12, agents: Team13, hq: Team14, inbox: Team15, "inbox-board": Team16, "memory": Team17, "permissions": Team18, "schedules": Team19, "skills": Team20, "tasks": Team21, "thread": Team22, "tool-calls": Team23, "orchestration": Team55, "app-shell": Team24, "notifications": Team25, "preferences": Team26, "workflow-builder": Team27, executions: Team29, guardrails: Team30, "investigation": Team31, "roadmap": Team32, "run-detail": Team33, "step-inspector": Team34, "usage": Team35, "handoffs": Team36, "analytics": Team37, "app-shell-flat": Team38, "crm": Team39, "evals": Team40, "folder": Team41, "files": Team42, "integrations": Team43, "kanban": Team44, "onboarding": Team45, "onboarding-tone": Team46, "onboarding-brand": Team58, "onboarding-ready": Team59, "onboarding-website": Team60, "schedule": Team47, "settings-general": Team48, "settings-models": Team49, "settings-profile": Team50, "settings-teams": Team51, "settings-subscription": Team61, "settings-privacy": Team62, "settings-security": Team63, "prompt-explorer": Team52, "brand-regions": Team53, "model-usage": Team54, "releases": Team56, "workload": Team57}[part] ?? Agent;
      return <Page />;
    }
    if (group === "micellaneous-template") {
      const Page = {calendar: Calendar, actions: Actions, files: Files, chat: Contacts}[part];
      return <Page />;
    }
    if (group === "ai-chat") {
      const Page = {"progress": ProgressChat, "spend-planner": Team28, "revenue-analyst": RevenueAnalyst, "run": RunDetail, "start": AssistantStart, "workflow-builder": Builder, agents: CreativeTeam, "double-sidebar": ProjectChats, "fix-connection": Connection, overview: Workspace, automations: Automations, plugins: Plugins, projects: Project}[part] ?? Chat;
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
window.Element.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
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

test("Creative team keeps both choices in sync and invalidates stale copy", async () => {
  await goto("ai-chat/agents");
  const root = field('section[aria-label="创意团队"]');
  assert.ok(button("生成广告", root).disabled);
  await tap("轻盈透气", root);
  assert.equal([...root.querySelectorAll("button[aria-pressed=true]")].filter(b => b.textContent === "轻盈透气").length, 2);
  await tap("生成广告", root);
  assert.ok(!button("广告文案", root));
  await tap("批准并生成", root);
  assert.match(root.textContent, /让风穿过衣料/);
  await tap("耐磨防泼水", root);
  assert.doesNotMatch(root.textContent, /让风穿过衣料/);
});

test("Project switch removes previous results and resets file tabs", async () => {
  await goto("ai-chat/double-sidebar");
  const root = field('section[aria-label="项目会话"]');
  await tap("资料来源", root);
  const select = root.querySelector("select");
  await act(async () => {
    select.value = "渠道拓展";
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  assert.match(root.textContent, /门店客流.csv/);
  assert.doesNotMatch(root.textContent, /面料|成衣/);
});

test("Connection cannot be saved during initial checks", async () => {
  await goto("ai-chat/fix-connection");
  assert.equal(field("main output").textContent, "0 / 5 通过");
  assert.ok(!button("同意并保存"));
});

test("Workspace task opens a new thread without message text in its URL", async () => {
  await goto("ai-chat/overview");
  assert.equal(document.querySelectorAll("[data-day]").length, 168);
  await fill(field("main textarea"), "check weekly results");
  await tap("发送", field("main"));
  assert.match(nav.get(), /thread=overview-\d+$/);
  assert.match(field("main").textContent, /check weekly results/);
  assert.ok(!button("打开工作区") && !button("收起工作区"));
});

test("Task progress shows the parameters and holds actions until the draft exists", async () => {
  await goto("ai-chat/progress");
  assert.match(field("main").textContent, /客户访谈.md/);
  assert.ok(button("发送", field("main")).disabled);
  assert.equal(field("main details details dd").textContent, "客户访谈.md");
});

test("Revenue analyst offers contextual chart queries", async () => {
  await goto("ai-chat/revenue-analyst");
  await tap("区域拆分", field("main"));
  assert.ok(button("实际与预测差多少？", field("main")));
  assert.equal(button("区域拆分", field("main")).getAttribute("aria-pressed"), "true");
});

test("Run can be stopped without granting approval", async () => {
  await goto("ai-chat/run");
  await tap("按计划执行", field("main"));
  await tap("停止运行", field("main"));
  assert.match(field("main output").textContent, /已停止/);
  assert.ok(!button("批准草稿", field("main")));
  await tap("重新编辑", field("main"));
  assert.equal(field("main").querySelectorAll("[draggable=true]").length, 4);
});

test("Assistant home keeps follow-ups in task history", async () => {
  await goto("ai-chat/start");
  await tap("制定下一周执行计划", field("main"));
  assert.equal(field("main textarea").value, "制定下一周执行计划");
  await tap("发送消息", field("main"));
  assert.match(field("main").textContent, /周五完成验收/);
  await fill(field("main textarea"), "准备复盘提纲");
  await tap("发送消息", field("main"));
  await tap("返回输入", field("main"));
  await tap("制定下一周执行计划", field("aside"));
  assert.match(field("main").textContent, /周五完成验收/);
  assert.match(field("main").textContent, /核对计划与实际差异/);
  await tap("返回输入", field("main"));
  assert.equal(field("main textarea").value, "");
  await tap("任务", field("aside"));
  await fill(field('main input[type="search"]'), "FN-212");
  assert.equal(field("main").textContent.includes("修复导出测试"), false);
  const result = [...document.querySelectorAll("main button")].find(b => b.textContent.includes("FN-212"));
  await click(result);
  await flush();
  assert.equal(window.location.hash, "#task/212");
  const calls = field("main").querySelectorAll('[data-status="success"] button[aria-expanded]');
  assert.equal(calls.length, 3);
  await click(calls[0]);
  await flush();
  assert.equal(calls[0].getAttribute("aria-expanded"), "true");
  assert.match(field("main").textContent, /支付监控/);
  await tap("暂不处理", field("main"));
  assert.match(field("main").textContent, /任务已暂停/);
  await tap("确认回滚", field("main"));
  assert.match(field("main").textContent, /模拟回滚已完成/);
  await tap("官网改版", field("main"));
  assert.equal(window.location.hash, "#project/0");
  assert.match(field("main").textContent, /75%/);
  await tap("产物 3", field("main"));
  assert.match(field("main").textContent, /项目计划表/);
  await tap("项目", field("main"));
  await tap("新建项目", field("main"));
  await fill(field('input[aria-label="名称"]'), "模板测试项目");
  await tap("创建项目");
  await tap("新任务", field("main"));
  await tap("生成项目说明文档", field("main"));
  await tap("发送消息", field("main"));
  await tap("模板测试项目", field("main"));
  assert.match(field("main").textContent, /100%/);
  assert.match(field("main").textContent, /生成项目说明文档/);
  await tap("新任务", field("aside"));
});

test("Workflow builder cannot publish an untested workflow", async () => {
  await goto("ai-chat/workflow-builder");
  const root = field("main");
  assert.ok(button("发布", root).disabled);
  await tap("搭建流程", root);
  assert.ok(button("测试流程", root).disabled);
  assert.ok(button("发布", root).disabled);
});

test("Company signals sort numerically and open the matching company", async () => {
  await goto("agent/database");
  await tap("半年增长", field("main"));
  const row = field("tbody tr");
  assert.match(row.textContent, /栖木智能/);
  await click(row);
  assert.match(field("main aside").textContent, /种子轮完成/);
});

test("Activity undo restores only the chosen change and respects the deadline", async () => {
  await goto("agent/activity");
  await click(field("[data-log='1']"));
  assert.match(field("main aside").textContent, /已过撤回期限/);
  await click(field("[data-log='0']"));
  await tap("撤回操作");
  assert.match(field("main aside").textContent, /当前状态 · 草稿/);
  await tap("已撤回");
  assert.equal(document.querySelectorAll("[data-log]").length, 1);
});

test("Agent pause prevents a new message until resumed", async () => {
  await goto("agent/agents");
  await click(field("[data-member]"));
  await fill(field("main input"), "请检查数据");
  await tap("暂停运行");
  assert.ok(button("发送消息").disabled);
  await tap("恢复运行");
  await tap("发送消息");
  assert.match(field("main aside").textContent, /请检查数据/);
});

test("HQ approval resolves a single project", async () => {
  await goto("agent/hq");
  await tap("批准青山科技");
  assert.ok(!button("拒绝青山科技"));
  assert.ok(button("拒绝松谷医疗"));
});

test("Decision queue sends, defers and reopens the same answer", async () => {
  await goto("agent/inbox");
  const root = field("main");
  assert.ok(button("发送", root).disabled);
  await tap("1 · 结论优先", root);
  await tap("发送", root);
  assert.match(field("main output").textContent, /已发送，剩余 4 条/);
  await tap("稍后处理", root);
  assert.match(field("main article").textContent, /是否提交风险提示/);
  await tap("已完成 1", root);
  await tap("重新打开", root);
  assert.match(field("main article").textContent, /适合投委会快速决策/);
});

test("Board approval resolves a review and leaves failed tasks available", async () => {
  await goto("agent/inbox-board");
  await tap("批准");
  assert.match(field("main aside").textContent, /已批准/);
  await click(field('[data-task="2"]'));
  assert.match(field("main aside").textContent, /重试/);
});

test("Memory removal can be undone", async () => {
  await goto("agent/memory");
  await click(field("[data-memory]"));
  const before = field("main aside").textContent;
  await tap("遗忘");
  await tap("撤销");
  assert.equal(field("main aside").textContent, before);
});

test("Autonomous mode keeps destructive operations locked", async () => {
  await goto("agent/permissions");
  await click([...document.querySelectorAll("main button")].find(b => b.textContent.startsWith("自主")));
  await click(field('[data-app="0"]'));
  assert.equal(field('select[aria-label="删除项目"]').disabled, true);
  assert.equal(field('select[aria-label="更新阶段"]').value, "0");
  await click(field('[data-app="2"]'));
  await fill(field("main aside input"), "0");
  assert.ok(button("保存限额").disabled);
  await fill(field("main aside input"), "800");
  await tap("保存限额");
  assert.match(field("main aside [role=status]").textContent, /超过 800 元/);
});

test("Schedules retain a single skip across pause and resume", async () => {
  await goto("agent/schedules");
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
  await click(field("[data-plan]"));
  await tap("跳过本次");
  await tap("暂停计划");
  assert.ok(!button("恢复本次"));
  await tap("恢复计划");
  await tap("恢复本次");
  assert.ok(button("跳过本次"));
});

test("Discovered skills can be added, disabled and removed", async () => {
  await goto("agent/skills");
  await click(field('[data-installed="false"] [data-skill]'));
  await tap("添加技能");
  await tap("停用");
  assert.ok(button("启用"));
  await tap("移除");
  assert.ok(button("添加技能"));
});

test("Task decision moves the result to completed with its chosen basis", async () => {
  await goto("agent/tasks");
  await tap("实际回款额");
  assert.ok(!field('[data-work="0"]'));
  await tap("已完成");
  await click(field('[data-work="0"]'));
  await tap("任务产出");
  assert.match(field("main article").textContent, /采用方案 · 实际回款额/);
});

test("Thread queues offline turns and supports cancellation and retry", async () => {
  await goto("agent/thread");
  await tap("稍后决定");
  await tap("继续决定 · 1 条");
  await tap("2 · 实际回款额");
  await tap("模拟离线");
  await fill(field("main textarea"), "核查收入");
  await tap("加入队列");
  await tap("停止");
  assert.match(field("[data-turn]").textContent, /已停止/);
  await tap("重试");
  assert.match(field("[data-turn]").textContent, /排队中/);
  await tap("恢复连接");
  assert.match(field("[data-turn]").textContent, /正在整理/);
});

test("Tool approval remains gated during pause and disconnection", async () => {
  await goto("agent/tool-calls");
  await click(field('[data-call="4"]'));
  await tap("已暂停");
  assert.ok(button("批准").disabled);
  await tap("断开连接");
  assert.ok(button("批准").disabled);
  await tap("连接工具");
  assert.equal(button("先询问").getAttribute("aria-pressed"), "true");
  await tap("批准");
  assert.match(field('[data-call="4"]').textContent, /执行中/);
});

test("Orchestration exposes per-agent trace, comparison and run controls", async () => {
  await goto("agent/orchestration");
  await tap("暂停运行");
  await click(field('[data-node="2"]'));
  assert.match(field("main aside").textContent, /季度报表/);
  await tap("运行菜单");
  await tap("对比上次");
  assert.match(field("main").textContent, /上次运行/);
  await tap("停止运行");
  assert.match(field("main output").textContent, /已停止/);
  await tap("重新运行");
  assert.match(field("main output").textContent, /执行中/);
});

for (const shell of ["app-shell-floating", "app-shell-island"]) {
  test(shell + " filters sources without copying the query into a note", async () => {
    await goto("agent/" + shell);
    await fill(field('[aria-label="搜索来源"]'), "财务");
    assert.ok(button("财务明细"));
    assert.ok(!button("尽调提纲"));
    await tap("笔记");
    assert.equal(field("main textarea").value, "");
    assert.ok(button("尽调提纲"));
  });
}

test("Mail inbox folds a group and supports keyboard selection and actions", async () => {
  await goto("agent/mail-inbox");
  const rows = () => document.querySelectorAll("tbody tr[aria-selected]");
  assert.equal(rows().length, 11);
  const group = field("tbody button[aria-expanded]");
  await click(group);
  assert.equal(rows().length, 8);
  await click(group);
  const row = rows()[0];
  const press = (key, shiftKey = false) => act(async () => {
    row.dispatchEvent(new window.KeyboardEvent("keydown", { key, shiftKey, bubbles: true }));
  });
  await press(" ");
  assert.equal(row.getAttribute("aria-selected"), "true");
  await press("F10", true);
  assert.match(field('[role="dialog"]').textContent, /邮件操作/);
});

test("The compact activity navigation searches the full screen catalogue", async () => {
  await goto("agent/activity");
  const nav = field('nav[aria-label="智能体工作区"]');
  assert.equal(nav.querySelectorAll("a").length, 9);
  assert.match(nav.querySelector('[aria-current="page"]').textContent, /活动记录/);
  const query = nav.querySelector("input");
  await fill(query, "mail-inbox");
  assert.equal(nav.querySelector("a").getAttribute("href"), "/templates/agent/mail-inbox");
  await fill(query, "");
  assert.equal(nav.querySelectorAll("a").length, 9);
  await tap("关闭详情");
  assert.equal(field("main aside"), null);
  await click(field('[data-log="1"]'));
  assert.ok(field("main aside"));
});

test("Inset workspace preserves notes when opening and closing an artifact", async () => {
  await goto("agent/app-shell");
  await tap("笔记");
  await fill(field("main textarea"), "待复核");
  await tap("财务明细");
  assert.match(field("main table").textContent, /380/);
  await tap("关闭财务明细");
  assert.equal(field("main textarea").value, "待复核");
});

test("Quiet hours defer a digest across midnight but exclude the end minute", async () => {
  await goto("agent/notifications");
  const time = field('[aria-label="发送时间"]');
  await fill(time, "23:00");
  assert.match(field("main output").textContent, /结束后 07:00/);
  await fill(time, "07:00");
  assert.doesNotMatch(field("main output").textContent, /结束后/);
  await click(field('[aria-label="每日摘要"]'));
  assert.ok(time.disabled);
});

test("Preference draft rollback and explicit confirmation before clearing", async () => {
  await goto("agent/preferences");
  await tap("切换为自动");
  assert.equal(field("main select").value, "自动");
  await fill(field("main textarea"), "简明");
  await tap("保存指令");
  await fill(field("main textarea"), "未保存");
  await tap("还原");
  assert.equal(field("main textarea").value, "简明");
  await tap("删除记忆 1");
  await tap("清空记忆");
  await tap("取消");
  assert.ok(button("删除记忆 2"));
  await tap("清空记忆");
  await tap("确认清空");
  assert.match(field("main").textContent, /暂无记忆/);
});

test("Workflow rejects cycles and orphan nodes, then freezes edits during a test", async () => {
  await goto("agent/workflow-builder");
  await tap("从生成报告连线");
  await tap("连接至读取项目");
  assert.match(field("main [role=alert]").textContent, /循环/);
  await click(field('[data-palette="7"]'));
  await tap("开始测试");
  assert.match(field("main [role=alert]").textContent, /连接所有步骤/);
  await tap("删除节点");
  await tap("开始测试");
  assert.ok(field("[data-step]").disabled);
  await tap("停止测试");
  assert.match(field("main summary").textContent, /已停止/);
});

test("Spend planner reconciles savings and responds to model and week questions", async () => {
  await goto("ai-chat/spend-planner");
  assert.equal(field("main output[data-saved]").dataset.saved, "9820");
  await click(field('[data-vendor="1"]'));
  assert.match(field("main [role=status]").textContent, /12,600/);
  await fill(field('[aria-label="费用追问"]'), "第 2 周");
  await tap("追问");
  assert.match(field("main [role=status]").textContent, /11,700/);
});

test("Run retry keeps the original failure and records follow-up on the new run", async () => {
  await goto("agent/executions");
  await click(field('[data-run="4"]'));
  await tap("重试");
  assert.match(field('[data-run="4"]').textContent, /失败/);
  assert.match(field('[data-run="6"]').textContent, /执行中/);
  await fill(field('[aria-label="跟进内容"]'), "跟进资料来源");
  await tap("添加跟进");
  assert.match(field("main aside").textContent, /跟进资料来源/);
});

test("Guardrail mode changes leave earlier approvals intact", async () => {
  await goto("agent/guardrails");
  const aside = field("main aside");
  await tap("仅观察", aside);
  assert.ok(button("批准", aside));
  await fill(field('[aria-label="测试文本"]'), "分享财务摘要");
  await tap("测试规则", aside);
  assert.match(field("[data-decision]").textContent, /已记录/);
  await click(field('[data-hit="15"]'));
  await tap("拒绝", aside);
  assert.match(field("[data-decision]").textContent, /已拒绝/);
});

test("Investigation replay keeps a decided repair", async () => {
  await goto("agent/investigation");
  await tap("拒绝修复");
  await tap("重播");
  assert.match(field("#finding output").textContent, /已拒绝/);
  assert.ok(!button("批准修复"));
});

test("Roadmap approval unblocks only the dependent delivery", async () => {
  await goto("agent/roadmap");
  await click(field('[data-lane="0"]'));
  await tap("确认交付");
  assert.match(field('[data-lane="2"]').textContent, /计划中/);
  assert.match(field('[data-lane="7"]').textContent, /依赖中/);
});

test("Run detail links to the failed step and clears results on rerun", async () => {
  await goto("agent/run-detail");
  await tap("停止");
  await click(field('[data-trace="3"]'));
  assert.match(field("main aside").textContent, /读取超时/);
  assert.match(field("main aside a").href, /step-inspector\?step=3/);
  await tap("重新运行");
  assert.match(field("main aside").textContent, /暂无输出/);
});

test("Inspector prevents switching items during a single-item replay", async () => {
  await goto("agent/step-inspector");
  await tap("仅重跑此条");
  assert.ok(field("[data-row]").disabled);
  assert.ok(field("[data-review]").disabled);
  assert.match(field("main output").textContent, /重新核对中/);
});

test("Usage totals reconcile across project and model breakdowns", async () => {
  await goto("agent/usage");
  const total = () => Number(field("[data-total]").dataset.total);
  const sum = () => [...document.querySelectorAll("[data-cents]")].reduce((v,e) => v + Number(e.dataset.cents), 0);
  const before = total();
  assert.equal(before, sum());
  await tap("模型");
  await tap("模拟完成一次");
  assert.equal(total(), before + 42);
  assert.equal(total(), sum());
  await tap("打开提醒");
  assert.match(field("main aside").textContent, /青山科技/);
});

test("Attachment steps keep the source project selected", async () => {
  await goto("agent/step-inspector");
  for (const n of [3, 4]) {
    await click(field('[data-review="' + n + '"]'));
    assert.equal(document.querySelectorAll("main [data-row]").length, 1);
    assert.match(field("main article h2").textContent, /青山科技/);
    assert.match(field("main article").textContent, /发票明细.pdf/);
  }
});

test("Handoff playback pauses and expands a record", async () => {
  await goto("agent/handoffs");
  await tap("暂停回放");
  await click(field("[data-handoff] summary"));
  assert.ok(field("[data-handoff] details").open);
  await tap("重新回放");
  assert.match(field("main output").textContent, /执行中/);
});

test("Analytics reconciles net, product revenue and exported rows", async () => {
  await goto("agent/analytics");
  const [gross,discount,refund,net] = [...document.querySelectorAll("[data-money]")].map(e=>Number(e.dataset.money));
  assert.equal(gross+discount+refund,net);
  assert.equal([...document.querySelectorAll("[data-product]")].reduce((v,e)=>v+Number(e.dataset.product),0),net);
  assert.equal(decodeURIComponent(field("main a[download]").href).split("\r\n").length,29);
});

test("Flat workspace opens code and image from a folder", async () => {
  await goto("agent/app-shell-flat");
  await tap("项目文件夹");
  await tap("打开 · 计算示例.ts");
  assert.match(field("main code").textContent, /income.reduce/);
  await tap("收入图.svg");
  assert.ok(field('main article svg[role="img"]'));
});

test("CRM rejects invalid amounts and keeps the new company in its view", async () => {
  await goto("agent/crm");
  await tap("续约跟进");
  await tap("新增行");
  await fill(field('[aria-label="编辑公司"]'),"新星公司");
  await tap("保存");
  await act(async () => field('main tbody tr [data-field="4"] button').dispatchEvent(new window.MouseEvent("dblclick",{bubbles:true})));
  await fill(field('[aria-label="编辑金额（美元）"]'),"-1");
  await tap("保存");
  assert.match(field("main [role=alert]").textContent, /非负/);
  await tap("取消");
  assert.match(field("main tbody tr").textContent,/新星公司.*待续约/);
});

test("Prompt review distinguishes single-case retry from pending prompt changes", async () => {
  await goto("agent/evals");
  assert.equal(field("main aside"), null);
  await click(field('[data-case="0"]'));
  await tap("重跑此用例");
  assert.match(field("main aside").textContent, /已重跑 1 次/);
  await tap("接受引用来源");
  assert.ok(button("重跑此用例").disabled);
  await tap("拒绝引用来源");
  assert.ok(!button("重跑此用例").disabled);
  await tap("运行评测");
  assert.ok(button("运行评测").disabled);
});

test("Folder navigation keeps sharing scoped to sample data and carries the project to chat",async()=>{
  await goto("agent/folder");
  await tap("分享");
  assert.match(decodeURIComponent(field("main [readonly]").value),/folder\?id=青山科技/);
  await tap("文件总览");
  await tap("打开新项目");
  assert.match(decodeURIComponent(field("main a").href),/thread\?project=新项目/);
});

test("File filters stay independent and templates copy to the selected folder",async()=>{
  await goto("agent/files");
  await fill(field('[aria-label="搜索文件夹"]'),"青山");
  assert.equal(document.querySelectorAll("main [data-folder]").length,1);
  assert.equal(document.querySelectorAll("main [data-doc]").length,4);
  await act(async()=>field("main [data-doc]").click());
  await tap("复制到项目");
  assert.match(field("main [data-doc]").textContent,/尽调报告/);
  assert.equal(document.querySelectorAll("main [data-doc]").length,6);
});

test("Integration directory reveals hidden matches and filters after disconnect",async()=>{
  await goto("agent/integrations");
  assert.ok(!button("连接共享文档"));
  await fill(field('[aria-label="搜索应用"]'),"共享文档");
  await tap("连接共享文档");
  await tap("已连接");
  await tap("断开共享文档");
  assert.match(field("main output").textContent,/^0 个应用 · 共 3 个已连接/);
});

test("Priority board keeps moves across list view, filters and new issues",async()=>{
  await goto("agent/kanban");
  const menu=field('[aria-label="移动整理调研资料"]');
  await act(async()=>{menu.value="3";menu.dispatchEvent(new window.Event("change",{bubbles:true}))});
  await tap("列表");
  await tap("已完成 · 3");
  assert.equal(document.querySelectorAll("main [data-issue]").length,3);
  await tap("新建事项");
  await fill(field('[aria-label="事项标题"]'),"归档会议记录");
  await tap("创建事项");
  await tap("看板");
  assert.match(field('[data-lane="3"]').textContent,/归档会议记录/);
});
test("Skipped setup remains pending through review and duplicate email correction",async()=>{
  await goto("agent/onboarding");
  await tap("跳过");
  await fill(field("main textarea"),"a@example.com,A@example.com");
  assert.ok(button("继续").disabled);
  await fill(field("main textarea"),"a@example.com");
  await tap("继续");
  await tap("完成");
  assert.match(field("main output").textContent,/3 \/ 4/);
  await tap("继续设置");
  assert.equal(field("main h3").textContent,"连接工具");
  await tap("继续");
  assert.match(field("main output").textContent,/4 \/ 4/);
});

test("Website setup normalizes hostnames, rejects duplicates and allows removal",async()=>{
  await goto("agent/onboarding-website");
  await fill(field("main input"),"https://Docs.Example.com/path?q=hidden");
  await tap("添加");
  assert.equal(field("main td").textContent,"docs.example.com");
  await fill(field("main input"),"docs.example.com");
  assert.ok(button("添加").disabled);
  await tap("移除docs.example.com");
  assert.equal(field("main td"),null);
});
test("Brand aliases immediately update the assistant card",async()=>{
  await goto("agent/onboarding-brand");
  await fill(field("main input"),"星海投资");
  await fill(field('[aria-label="常用简称"]'),"星海基金");
  await tap("添加");
  assert.match(field("main [data-preview]").textContent,/星海投资助手.*星海基金/);
});
test("Tone and length live preview and handover validation",async()=>{
  await goto("agent/onboarding-tone");
  await tap("正式");
  await tap("详细");
  assert.match(field("[data-reply]").textContent,/您好.*订阅页面.*感谢/);
  await fill(field('[aria-label="转交邮箱"]'),"bad");
  assert.ok(button("继续").disabled);
  await click(field('[aria-label="转交给人工"]'));
  assert.ok(!button("继续").disabled);
});
test("Review edits return to summary and carry into dashboard",async()=>{
  await goto("agent/onboarding-ready");
  await tap("编辑助手名称");
  await fill(field("main input"),"投后助手");
  await tap("返回确认");
  assert.match(field("main dl").textContent,/投后助手/);
  await tap("打开助手面板");
  assert.match(field("main [data-dashboard]").textContent,/投后助手/);
});

test("Schedule search filters meetings and participant details allow local entry",async()=>{
  await goto("agent/schedule");
  await fill(field("main input"),"财务核对");
  assert.match(field("[data-upcoming]").textContent,/财务核对/);
  await click(field("[data-upcoming] button"));
  await tap("进入演示会议室");
  assert.match(field('[role="dialog"]').textContent,/参会人.*已进入演示会议室/);
  await tap("离开会议");
  assert.ok(button("进入演示会议室"));
});

async function setSetting(label,value){
  const node=field('[aria-label="'+label+'"]');
  await act(async()=>{node.value=value;node.dispatchEvent(new window.Event("change",{bubbles:true}))});
}
test("Workspace deletion matches the saved name exactly",async()=>{
  await goto("agent/settings-general");
  await fill(field('[aria-label="工作区名称"]'),"新团队");
  await tap("保存修改");
  await tap("删除工作区");
  await fill(field('[aria-label="确认名称"]'),"青山投资");
  assert.ok(button("确认删除工作区").disabled);
  await fill(field('[aria-label="确认名称"]'),"新团队");
  await tap("确认删除工作区");
  assert.ok(button("恢复示例"));
});
test("A restricted or disabled model cannot stay the default",async()=>{
  await goto("agent/settings-models");
  await setSetting("默认对话模型","Claude Opus");
  await setSetting("Claude Opus可见范围","管理员");
  assert.equal(field('[aria-label="默认对话模型"]').value,"自动");
  await click(field('[aria-label="启用GPT Image"]'));
  assert.equal(field('[aria-label="默认图像模型"]').value,"自动");
});
test("Profile cancels unsaved timezone edits and rejects unequal sample passwords",async()=>{
  await goto("agent/settings-profile");
  await setSetting("时区","UTC");
  await tap("撤销修改");
  assert.equal(field('[aria-label="时区"]').value,"Asia/Shanghai");
  await tap("添加密码");
  await fill(field('[aria-label="新密码"]'),"demo-only");
  await fill(field('[aria-label="再次输入"]'),"different");
  assert.ok(button("确认修改").disabled);
});
test("Filtered bulk role actions and CSV affect only matching members",async()=>{
  await goto("agent/settings-teams");
  await setSetting("团队筛选","投资二组");
  await click(field('[aria-label="选择当前结果"]'));
  await setSetting("批量修改角色","访客");
  assert.equal(decodeURIComponent(field("main a[download]").href).split("\r\n").length,4);
  await setSetting("团队筛选","投资一组");
  assert.match(field("main tbody tr").textContent,/管理员/);
});

test("Annual preview only changes billing after selection and excludes storage discount",async()=>{
  await goto("agent/settings-subscription");
  await tap("按年");
  assert.equal(field("main output").textContent,"¥1999");
  await tap("选择企业版");
  await click(field('[aria-label="额外存储"]'));
  assert.equal(field("main output").textContent,"¥71190");
  await tap("取消订阅");
  await tap("确认取消订阅");
  assert.equal(field("main output").textContent,"¥0");
  await tap("恢复订阅");
  assert.equal(field("main output").textContent,"¥71190");
});
test("Revoking a share preserves the original and signing out others keeps the current session",async()=>{
  await goto("agent/settings-privacy");
  await tap("退出其他设备");
  await tap("停止分享财务摘要");
  const entries=JSON.parse(decodeURIComponent(field("main a[download]").href.split(",")[1]));
  assert.equal(entries.length,3);
  assert.equal(entries[0].shared,false);
  assert.match(field("main").textContent,/活动会话 · 1.*当前设备/);
});
test("Domain normalization and IP validation retain only unique accepted entries",async()=>{
  await goto("agent/settings-security");
  await tap("添加域名");
  await fill(field('[aria-label="邮箱域名"]'),"TEAM.example");
  assert.ok(button("加入待验证列表").disabled);
  await fill(field('[aria-label="邮箱域名"]'),"new.example");
  await tap("加入待验证列表");
  await tap("验证new.example");
  assert.ok(!button("验证new.example"));
  await fill(field("main textarea"),"192.0.2.1/33");
  assert.ok(button("保存名单").disabled);
  await fill(field("main textarea"),"192.0.2.1\n192.0.2.1");
  await tap("保存名单");
  assert.equal(field("main textarea").value,"192.0.2.1");
});

test("Prompt analysis deduplicates bulk queries and clears results",async()=>{
  await goto("agent/prompt-explorer");
  await click(field('[aria-label="批量分析"]'));
  await fill(field("main textarea"),"行业研究\n行业研究\n财务模型");
  await tap("分析");
  assert.equal(document.querySelectorAll("main article").length,2);
  await tap("清空结果");
  assert.equal(field("main article"),null);
});
test("Region ranking zooms to the selected continent and restores the world",async()=>{
  await goto("agent/brand-regions");
  await click(field('[data-rank="BR"]'));
  assert.equal(field('[aria-label="地图范围"]').value,"2");
  assert.ok(!field('[data-rank="US"]'));
  await tap("回到全球");
  assert.ok(field('[data-region="US"]'));
});
test("Model isolation aligns chart, CSV and token total",async()=>{
  await goto("agent/model-usage");
  await tap("Gemini");
  assert.equal(document.querySelectorAll("main [data-series]").length,1);
  const csv=decodeURIComponent(field("main a[download]").href).split("\r\n");
  assert.equal(csv.length,2);
  assert.equal(document.querySelectorAll("main output")[2].textContent.replaceAll(",",""),csv[1].split(",")[1]);
  await tap("Gemini");
  assert.equal(document.querySelectorAll("main [data-series]").length,6);
});
test("Release gating, rollback confirmation and restart stay local",async()=>{
  await goto("agent/releases");
  assert.ok(button("推进至 25%").disabled);
  await tap("暂停");
  await tap("回滚");
  await tap("确认回滚");
  assert.equal(field("[data-stage]").style.width,"0%");
  await tap("重新灰度");
  assert.equal(field("[data-stage]").style.width,"5%");
});
test("Agent heatmap shows 48 periods per agent and toggles the selected details",async()=>{
  await goto("agent/workload");
  assert.equal(document.querySelectorAll("main [data-tile]").length,288);
  await tap("合同审阅");
  assert.match(field("main [data-load-detail]").textContent,/合同审阅.*剩余并发/);
  await tap("合同审阅");
  assert.equal(field("main [data-load-detail]"),null);
});

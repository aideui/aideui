import assert from "node:assert/strict";
import { before, beforeEach, test } from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM("<!doctype html><html><body></body></html>", { url: "https://app.example.com/accounts", pretendToBeVisual: true });
const globals = ["window", "document", "location", "HTMLElement", "HTMLInputElement", "HTMLTextAreaElement", "HTMLSelectElement", "HTMLButtonElement", "HTMLAnchorElement", "Element", "Event", "MouseEvent", "KeyboardEvent", "MutationObserver", "getComputedStyle", "requestAnimationFrame", "matchMedia"] as const;
before(() => {
  Object.assign(dom.window, { matchMedia: () => ({ matches: false }), PointerEvent: dom.window.MouseEvent });
  for (const name of globals) Object.defineProperty(globalThis, name, { value: dom.window[name as keyof typeof dom.window] ?? dom.window[name as never], configurable: true, writable: true });
  Object.defineProperty(globalThis, "PointerEvent", { value: dom.window.MouseEvent, configurable: true, writable: true });
  Object.defineProperty(globalThis, "innerHeight", { value: 800, configurable: true });
  Object.defineProperty(globalThis, "innerWidth", { value: 1200, configurable: true });
  // jsdom has no layout; give every element a box inside the viewport.
  dom.window.Element.prototype.getBoundingClientRect = () => ({ x: 100, y: 100, left: 100, top: 100, width: 80, height: 32, right: 180, bottom: 132, toJSON: () => ({}) });
});

const { readPage, elementFor, isRisky, findByName } = await import("../src/operator/page");
const { recordRun, findPlaybook } = await import("../src/operator/replay");
const { pageTools } = await import("../src/operator/tools");

beforeEach(() => {
  document.body.innerHTML = `
    <header><nav><a href="/docs">文档</a></nav></header>
    <main>
      <h1>新建账号</h1>
      <p>主色</p>
      <div><button aria-pressed="true">紫</button><button>橙</button></div>
      <label for="name">姓名</label><input id="name" value="">
      <label for="secret">密码</label><input id="secret" type="password" value="hunter2">
      <select aria-label="角色"><option value="ops">运营</option><option value="admin">管理员</option></select>
      <div data-agent-ignore><button>内部按钮</button></div>
      <form><button>创建</button></form>
      <button>删除账号</button>
    </main>`;
});

const idOf = (page: string, text: string) => page.split("\n").find(line => line.includes(text))?.match(/\[(e\d+)\]/)?.[1] ?? assert.fail(`${text} not listed`);

test("readPage lists main content first, with captions, and hides what the agent must not see", () => {
  const page = readPage();
  assert.ok(page.indexOf("主内容") < page.indexOf("按钮「紫」") && page.indexOf("按钮「紫」") < page.indexOf("链接「文档」"));
  assert.match(page, /按钮「紫」（主色） 已选中/);
  assert.match(page, /输入框「密码」 敏感字段，不可读写/);
  assert.doesNotMatch(page, /hunter2/);
  assert.doesNotMatch(page, /内部按钮/);
  assert.match(page, /下拉框「角色」 当前「运营」/);
});

test("ids stay with their element across reads", () => {
  const first = idOf(readPage(), "按钮「橙」");
  assert.equal(idOf(readPage(), "按钮「橙」"), first);
});

test("an id used with the wrong name is refused", () => {
  const id = idOf(readPage(), "按钮「橙」");
  assert.throws(() => elementFor(id, "删除账号"), /不是「删除账号」/);
  assert.equal(elementFor(id, "橙色").textContent, "橙");
});

test("submit buttons and destructive words need confirmation", () => {
  const page = readPage();
  assert.equal(isRisky(elementFor(idOf(page, "按钮「创建」"))), true);
  assert.equal(isRisky(elementFor(idOf(page, "按钮「删除账号」"))), true);
  assert.equal(isRisky(elementFor(idOf(page, "按钮「橙」"))), false);
  document.querySelector("main")!.insertAdjacentHTML("beforeend", `<button aria-label="按下单日期排序"></button><button>创建时间</button><button>第 2 页</button><button>立即下单</button><div data-agent-confirm><button>下一页</button></div>`);
  const view = readPage();
  assert.equal(isRisky(elementFor(idOf(view, "按下单日期排序"))), false, "sorting by a column named 下单日期 changes only the view");
  assert.equal(isRisky(elementFor(idOf(view, "创建时间"))), false, "a field name is not a verb");
  assert.equal(isRisky(elementFor(idOf(view, "第 2 页"))), false);
  assert.equal(isRisky(elementFor(idOf(view, "立即下单"))), true);
  assert.equal(isRisky(elementFor(idOf(view, "下一页"))), true, "an area the app marks for confirmation still asks");
  document.querySelector("main")!.insertAdjacentHTML("beforeend", `<button>Save</button><button>Sort by created date</button><button>Payment method</button><button>Saved filters</button><button>Resubmit</button><button>Unpublish</button><button>按提交时间排序</button><button>查看付款方式</button><button>确认删除筛选条件</button>`);
  const english = readPage();
  assert.equal(isRisky(elementFor(idOf(english, "「Save」"))), true);
  assert.equal(isRisky(elementFor(idOf(english, "Sort by created date"))), false);
  assert.equal(isRisky(elementFor(idOf(english, "Payment method"))), false);
  assert.equal(isRisky(elementFor(idOf(english, "Saved filters"))), false);
  assert.equal(isRisky(elementFor(idOf(english, "Resubmit"))), true);
  assert.equal(isRisky(elementFor(idOf(english, "Unpublish"))), true);
  assert.equal(isRisky(elementFor(idOf(english, "按提交时间排序"))), false);
  assert.equal(isRisky(elementFor(idOf(english, "查看付款方式"))), false);
  assert.equal(isRisky(elementFor(idOf(english, "确认删除筛选条件"))), true);
});

test("page tools type through React's value setter, choose options and refuse secrets", async () => {
  const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
  const page = readPage();
  const typed: string[] = [];
  document.getElementById("name")!.addEventListener("input", event => typed.push((event.target as HTMLInputElement).value));

  await tools.type_text.execute({ id: idOf(page, "输入框「姓名」"), name: "姓名", text: "张三" });
  assert.equal((document.getElementById("name") as HTMLInputElement).value, "张三");
  assert.equal(typed.at(-1), "张三");

  await tools.select_option.execute({ id: idOf(page, "下拉框「角色」"), name: "角色", option: "管理员" });
  assert.equal(document.querySelector("select")!.value, "admin");

  await assert.rejects(async () => tools.type_text.execute({ id: idOf(page, "输入框「密码」"), name: "密码", text: "x" }), /敏感字段/);
  assert.equal(tools.click.needsApprovalFor?.({ id: idOf(page, "按钮「删除账号」"), name: "删除账号" }), true);
});

test("a replay finds an element by its name, and by caption when the name repeats", () => {
  document.body.insertAdjacentHTML("beforeend", `<fieldset><legend>圆角</legend><button>默认</button></fieldset><fieldset><legend>字号</legend><button>默认</button></fieldset><pre aria-label="生成的 CSS">:root {}</pre>`);
  const id = findByName("橙");
  assert.ok(id && elementFor(id).textContent === "橙");
  assert.equal(findByName("默认"), undefined, "ambiguous names are not guessed");
  const radius = findByName("默认", "圆角");
  assert.ok(radius && elementFor(radius).closest("fieldset")?.querySelector("legend")?.textContent === "圆角");
  assert.ok(findByName("生成的 CSS"));
  assert.equal(findByName("不存在"), undefined);
});

test("a clean page run is recorded by element names; runs that needed the model or approval are not", () => {
  const page = readPage();
  const orange = idOf(page, "按钮「橙」");
  const options = { replayable: new Set(["read_page", "click", "set_color_mode"]), approved: new Set<string>(), pageTargets: new Set(["click"]), path: "/accounts" };
  const assistant = (parts: unknown[]) => ({ id: "a", role: "assistant" as const, parts: parts as never });
  const click = { type: "tool-click", toolCallId: "c1", state: "output-available", input: { id: orange, name: "橙色" }, output: "已点击" };
  const run = recordRun("换成橙色", assistant([{ type: "step-start" }, { type: "text", text: "先点橙色" }, click, { type: "text", text: "已换成橙色。" }]), options);
  assert.deepEqual(run?.steps, [{ tool: "click", input: { name: "橙", group: "主色" } }]);
  assert.equal(run?.reply, "已换成橙色。");
  assert.ok(findPlaybook([run!], " 换成橙色。", "/accounts"));
  assert.equal(findPlaybook([run!], "换成橙色", "/settings"), undefined);

  const search = { type: "tool-search", toolCallId: "s1", state: "output-available", input: { query: "x" }, output: {} };
  assert.equal(recordRun("x", assistant([search, click, { type: "text", text: "好" }]), options), undefined, "server tool");
  assert.equal(recordRun("x", assistant([click, { type: "text", text: "好" }]), { ...options, approved: new Set(["c1"]) }), undefined, "approved");
  assert.equal(recordRun("x", assistant([{ ...click, state: "output-error" }, { type: "text", text: "好" }]), options), undefined, "failed");
  assert.equal(recordRun("x", assistant([{ type: "text", text: "先点" }, click]), options), undefined, "no closing reply yet");
});

// Registers a fake component the way core's useAgentControl does.
function registerControl(element: HTMLElement, control: Record<string, unknown>) {
  const key = Symbol.for("forge-ui.agent-controls");
  const store = globalThis as { [key]?: Map<object, () => unknown> };
  const registry = (store[key] ??= new Map());
  const handle = {};
  registry.set(handle, () => ({ element, control }));
  return () => registry.delete(handle);
}

test("registered controls are one line with value and options, and set_fields sets them through their own API", async () => {
  document.body.insertAdjacentHTML("beforeend", `
    <p>可见性</p><div role="radiogroup" id="visibility"><button role="radio">私有</button><button role="radio">团队</button></div>
    <div role="combobox" aria-label="李雷的角色" id="role">成员</div>
    <button role="switch" aria-label="周报摘要" id="digest"></button>`);
  let visibility = "private";
  let role = "member";
  let digest = false;
  const unregister = [
    registerControl(document.getElementById("visibility")!, { kind: "radio", get value() { return visibility; }, options: [{ value: "private", label: "私有" }, { value: "team", label: "团队" }], set: (next: string) => { visibility = next; } }),
    registerControl(document.getElementById("role")!, { kind: "select", get value() { return role; }, options: [{ value: "member", label: "成员" }, { value: "admin", label: "管理员" }], set: (next: string) => { role = next; } }),
    registerControl(document.getElementById("digest")!, { kind: "switch", get value() { return digest; }, set: (next: boolean) => { digest = next; } }),
  ];
  try {
    const page = readPage();
    assert.match(page, /单选组「可见性」 当前「私有」 可选：私有｜团队 可直接设值/);
    assert.doesNotMatch(page, /单选「团队」/, "options inside a control are not listed on their own");
    assert.match(page, /下拉框「李雷的角色」 当前「成员」 可选：成员｜管理员/);
    assert.match(page, /开关「周报摘要」 已关闭/);

    const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
    const output = await tools.set_fields.execute({ fields: [
      { id: idOf(page, "单选组「可见性」"), name: "可见性", value: "团队" },
      { id: idOf(page, "李雷的角色"), name: "李雷的角色", value: "管理员" },
      { id: idOf(page, "开关「周报摘要」"), name: "周报摘要", value: true },
      { id: idOf(page, "输入框「姓名」"), name: "姓名", value: "Atlas" },
      { id: idOf(page, "李雷的角色"), name: "李雷的角色", value: "不存在" },
    ] });
    assert.deepEqual([visibility, role, digest], ["team", "admin", true]);
    assert.equal((document.getElementById("name") as HTMLInputElement).value, "Atlas");
    assert.match(String(output), /^有 1 项没有设置成功/);
    assert.match(String(output), /✓ 单选组「可见性」 已设为「团队」/);
    assert.match(String(output), /✗「李雷的角色」：没有「不存在」这个选项/);

    const again = await tools.set_fields.execute({ fields: [{ id: idOf(readPage(), "开关「周报摘要」"), name: "周报摘要", value: true }] });
    assert.match(String(again), /本来就是「开启」/);

    const fieldsOff = pageTools({ mode: "direct", fields: false });
    assert.ok(!fieldsOff.some(item => item.name === "set_fields"));
    const plain = await fieldsOff.find(item => item.name === "read_page")!.execute({});
    assert.doesNotMatch(String(plain), /可直接设值/, "with fields off the agent reads only the DOM");
    readPage({ controls: true });
  } finally {
    unregister.forEach(remove => remove());
  }
});

test("set_fields reads back: a refused value fails, validation is reported, commits need confirmation, failures are not replayed", async () => {
  document.body.insertAdjacentHTML("beforeend", `
    <div role="combobox" aria-label="状态" id="status">草稿</div>
    <label for="email">邮箱</label><input id="email" required aria-describedby="email-error"><span id="email-error"></span>
    <div data-agent-confirm><div role="combobox" aria-label="自动保存的级别" id="level">低</div></div>`);
  const email = document.getElementById("email") as HTMLInputElement;
  // The app validates on change and marks the field invalid.
  email.addEventListener("input", () => {
    const bad = !email.value.includes("@");
    email.setAttribute("aria-invalid", String(bad));
    document.getElementById("email-error")!.textContent = bad ? "邮箱格式不对" : "";
  });
  const options = [{ value: "draft", label: "草稿" }, { value: "live", label: "上线" }];
  const unregister = [
    registerControl(document.getElementById("status")!, { kind: "select", value: "draft", options, set: () => undefined }),
    registerControl(document.getElementById("level")!, { kind: "select", value: "draft", options, set: () => undefined }),
  ];
  try {
    const page = readPage();
    assert.match(page, /输入框「邮箱」 必填 空/);
    const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
    const output = String(await tools.set_fields.execute({ fields: [
      { id: idOf(page, "下拉框「状态」"), name: "状态", value: "上线" },
      { id: idOf(page, "输入框「邮箱」"), name: "邮箱", value: "abc" },
    ] }));
    assert.match(output, /✗「状态」：没有生效，页面没有接受「上线」/);
    assert.match(output, /! 输入框「邮箱」 校验未通过「邮箱格式不对」/);
    assert.match(readPage(), /输入框「邮箱」 必填 校验未通过「邮箱格式不对」/);

    assert.equal(tools.set_fields.needsApprovalFor?.({ fields: [{ id: idOf(page, "自动保存的级别"), name: "自动保存的级别", value: "上线" }] }), true);
    assert.equal(tools.set_fields.needsApprovalFor?.({ fields: [{ id: idOf(page, "下拉框「状态」"), name: "状态", value: "上线" }] }), false);

    const call = { type: "tool-set_fields", toolCallId: "f1", state: "output-available", input: { fields: [{ id: idOf(page, "下拉框「状态」"), name: "状态", value: "上线" }] }, output };
    const replayOptions = { replayable: new Set(["set_fields"]), approved: new Set<string>(), pageTargets: new Set(["set_fields"]), path: "/accounts" };
    assert.equal(recordRun("上线", { id: "a", role: "assistant", parts: [call, { type: "text", text: "好" }] as never }, replayOptions), undefined);
    const clean = recordRun("上线", { id: "a", role: "assistant", parts: [{ ...call, output: "已设置：\n✓ 下拉框「状态」 已设为「上线」" }, { type: "text", text: "好" }] as never }, replayOptions);
    assert.deepEqual(clean?.steps[0].input, { fields: [{ name: "状态", value: "上线" }] }, "replays find fields by name, not id");
  } finally {
    unregister.forEach(remove => remove());
  }
});

test("set_fields fills numbers, dates, ranges, paths and tags in each control's own format, and refuses what the control would not offer", async () => {
  document.body.insertAdjacentHTML("beforeend", `
    <p>预算</p><div id="budget"></div>
    <p>上线日期</p><div id="launch"></div>
    <p>会议时间</p><div id="meeting"></div>
    <p>考核季度</p><div id="quarter"></div>
    <p>周期</p><div id="period"></div>
    <p>音量</p><div id="volume"></div>
    <p>价格区间</p><div id="price"></div>
    <p>地区</p><div id="region"></div>
    <div id="tags"></div>`);
  const state: Record<string, unknown> = { budget: null, launch: null, meeting: null, quarter: null, period: null, volume: 0, price: [0, 100], region: "", tags: ["旧"] };
  // Each control reads the live state, as a component does on every render.
  const live = (key: string, control: Record<string, unknown>) => Object.defineProperty({ ...control, set: (next: unknown) => { state[key] = next; } }, "value", { get: () => state[key], enumerable: true });
  const unregister = [
    registerControl(document.getElementById("budget")!, live("budget", { kind: "number", min: 0, max: 100000})),
    registerControl(document.getElementById("launch")!, live("launch", { kind: "date", format: "YYYY-MM-DD", min: "2026-01-01", max: "2026-12-31"})),
    registerControl(document.getElementById("meeting")!, live("meeting", { kind: "date", format: "HH:mm", step: 15})),
    registerControl(document.getElementById("quarter")!, live("quarter", { kind: "date", format: "YYYY-Qn"})),
    registerControl(document.getElementById("period")!, live("period", { kind: "daterange", format: "YYYY-MM-DD"})),
    registerControl(document.getElementById("volume")!, live("volume", { kind: "slider", min: 0, max: 100, step: 10})),
    registerControl(document.getElementById("price")!, live("price", { kind: "range", min: 0, max: 100})),
    registerControl(document.getElementById("region")!, live("region", { kind: "cascader", options: [{ value: "gd|sz", label: "广东 / 深圳" }, { value: "gd|gz", label: "广东 / 广州" }]})),
    registerControl(document.getElementById("tags")!, live("tags", { kind: "tags", label: "标签", maxCount: 3})),
  ];
  try {
    const page = readPage();
    assert.match(page, /数字输入框「预算」 未填 范围 0～100000 可直接设值/);
    assert.match(page, /日期「上线日期」 未填 格式 YYYY-MM-DD 范围 2026-01-01～2026-12-31/);
    assert.match(page, /时间「会议时间」 未填 格式 HH:mm 分钟步长 15/);
    assert.match(page, /季度「考核季度」/);
    assert.match(page, /范围滑块「价格区间」 当前 0～100 范围 0～100/);
    assert.match(page, /标签输入「标签」 已有「旧」 最多 3 个/);

    const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
    const field = (text: string, name: string, value: unknown) => ({ id: idOf(page, text), name, value });
    const output = String(await tools.set_fields.execute({ fields: [
      field("「预算」", "预算", "12,000"),
      field("「上线日期」", "上线日期", "2026年3月5日"),
      field("「会议时间」", "会议时间", "下午2点30分"),
      field("「考核季度」", "考核季度", "2026年第4季度"),
      field("「周期」", "周期", "2026/11/01 至 2026/11/30"),
      field("「音量」", "音量", 70),
      field("「价格区间」", "价格区间", [20, 80]),
      field("「地区」", "地区", "广东深圳"),
      field("「标签」", "标签", ["重点", "复投"]),
    ] }));
    assert.doesNotMatch(output, /✗/, output);
    assert.deepEqual(state, { budget: 12000, launch: "2026-03-05", meeting: "14:30", quarter: "2026-Q4", period: ["2026-11-01", "2026-11-30"], volume: 70, price: [20, 80], region: "gd|sz", tags: ["重点", "复投"] });

    // When nothing took, the call fails as a whole so the model cannot read it as done.
    const refused = await Promise.resolve(tools.set_fields.execute({ fields: [
      field("「上线日期」", "上线日期", "2027-01-02"),
      field("「上线日期」", "上线日期", "2026-02-30"),
      field("「音量」", "音量", 75),
      field("「预算」", "预算", "很多"),
      field("「标签」", "标签", "a、b、c、d"),
    ] })).then(() => assert.fail("expected every field to be refused"), (error: Error) => error.message);
    assert.match(refused, /2027-01-02 超出范围 2026-01-01～2026-12-31/);
    assert.match(refused, /不是有效日期，格式 YYYY-MM-DD/);
    assert.match(refused, /75 不在刻度上，步长 10/);
    assert.match(refused, /这里要一个数字，范围 0～100000/);
    assert.match(refused, /最多 3 个标签/);
    assert.equal(state.launch, "2026-03-05");
  } finally {
    unregister.forEach(remove => remove());
  }
});

test("set_fields refuses unclear values instead of guessing, and reads back what the component actually keeps", async () => {
  document.body.insertAdjacentHTML("beforeend", `
    <p>部门</p><div id="dept"></div>
    <p>通知</p><button role="switch" aria-label="通知" id="notify"></button>
    <p>额度</p><div id="quota"></div>
    <p>比例</p><div id="ratio"></div>
    <p>提醒</p><div id="remind"></div>
    <p>交付日</p><div id="due"></div>
    <p>成员</p><div id="members"></div>
    <p>标签</p><div id="labels"></div>
    <p>树</p><div id="tree"></div>
    <p>临时</p><div id="gone"></div>`);
  const state: Record<string, unknown> = { dept: "", notify: true, quota: null, ratio: null, remind: null, due: "2026-11-01", members: ["boss"], labels: [], tree: [], gone: "a" };
  const live = (key: string, control: Record<string, unknown>) => Object.defineProperty({ ...control, set: (next: unknown) => { state[key] = next; } }, "value", { get: () => state[key], enumerable: true });
  const fold = (next: string[]) => (next.includes("fe") && next.includes("be") ? ["rd"] : next);
  const unregister = [
    registerControl(document.getElementById("dept")!, live("dept", { kind: "cascader", options: [{ value: "hq|eng", label: "总部 / 工程" }, { value: "br|eng", label: "分部 / 工程" }] })),
    registerControl(document.getElementById("notify")!, live("notify", { kind: "switch" })),
    registerControl(document.getElementById("quota")!, live("quota", { kind: "number" })),
    registerControl(document.getElementById("ratio")!, live("ratio", { kind: "number", min: 0, max: 1 })),
    registerControl(document.getElementById("remind")!, live("remind", { kind: "date", format: "YYYY-MM-DD HH:mm", step: 15 })),
    registerControl(document.getElementById("due")!, live("due", { kind: "date", format: "YYYY-MM-DD", clearable: false })),
    registerControl(document.getElementById("members")!, live("members", { kind: "transfer", options: [{ value: "boss", label: "老板", disabled: true }, { value: "li", label: "李雷" }] })),
    // The component keeps tags in its own order, reversed here, which is not what was asked.
    registerControl(document.getElementById("labels")!, Object.defineProperty({ kind: "tags", set: (next: string[]) => { state.labels = [...next].reverse(); } }, "value", { get: () => state.labels, enumerable: true })),
    // A full branch folds into its parent.
    registerControl(document.getElementById("tree")!, Object.defineProperty({ kind: "multiselect", options: [{ value: "rd", label: "研发" }, { value: "fe", label: "研发 / 前端" }, { value: "be", label: "研发 / 后端" }], normalize: fold, set: (next: string[]) => { state.tree = fold(next); } }, "value", { get: () => state.tree, enumerable: true })),
  ];
  const goneControl = registerControl(document.getElementById("gone")!, { kind: "select", value: "a", options: [{ value: "a", label: "甲" }, { value: "b", label: "乙" }], set: () => { goneControl(); } });
  unregister.push(() => goneControl());
  try {
    const page = readPage();
    const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
    const field = (text: string, name: string, value: unknown) => ({ id: idOf(page, text), name, value });
    const output = String(await Promise.resolve(tools.set_fields.execute({ fields: [
      field("「部门」", "部门", "工程"),
      field("「额度」", "额度", "1 2"),
      field("「额度」", "额度", "1,2345"),
      field("「通知」", "通知", "maybe"),
      field("「额度」", "额度", "1.2万"),
      field("「比例」", "比例", "50%"),
      field("「提醒」", "提醒", "2026-11-30 14:05"),
      field("「提醒」", "提醒", "2026-11-30 12 AM"),
      field("「交付日」", "交付日", ""),
      field("「成员」", "成员", ["李雷"]),
      field("「标签」", "标签", ["甲", "乙"]),
      field("「树」", "树", ["研发/前端", "研发／后端"]),
      field("「临时」", "临时", "乙"),
    ] })).catch((error: Error) => error.message));
    assert.match(output, /✗「部门」：「工程」对应多个选项：总部 \/ 工程、分部 \/ 工程，请写完整/);
    assert.match(output, /✗「通知」：这里要 true 或 false/);
    assert.equal(state.notify, true);
    assert.match(output, /✗「额度」：这里要一个数字/);
    assert.match(output, /✗「额度」：「1,2345」不是一个数字/);
    assert.equal(state.quota, 12000);
    assert.equal(state.ratio, 0.5);
    assert.match(output, /2026-11-30 14:05 不在可选时间上，分钟要是 15 的整数倍/);
    assert.equal(state.remind, "2026-11-30 00:00", "12 AM is midnight");
    assert.match(output, /✗「交付日」：这个控件不能清空/);
    assert.deepEqual(state.members, ["li", "boss"], "a disabled member stays chosen");
    assert.match(output, /✓ 穿梭框「成员」 已设为/);
    assert.match(output, /✗「标签」：页面把它改成了「乙、甲」/);
    assert.match(output, /✓ 多选下拉框「树」 已设为「研发」/);
    assert.match(output, /✗「临时」：设置后这个控件不在页面上了/);

    const twoTimes = String(await Promise.resolve(tools.set_fields.execute({ fields: [field("「提醒」", "提醒", "14:00 and 16:30")] })).catch((error: Error) => error.message));
    assert.match(twoTimes, /✗「提醒」：.*格式 YYYY-MM-DD HH:mm/);
    assert.equal(state.remind, "2026-11-30 00:00");
  } finally {
    unregister.forEach(remove => remove());
  }
});

test("a registered table is read as columns and rows, and operate_table sorts, pages and selects with readback", async () => {
  const people = [{ id: "u1", name: "李雷", age: "30" }, { id: "u2", name: "王芳", age: "25" }];
  document.body.querySelector("main")!.insertAdjacentHTML("beforeend", `
    <div id="members" data-agent-table="成员">
      <table><thead><tr><th data-agent-covered><input type="checkbox" aria-label="选择全部行"></th><th>姓名</th><th>年龄 <button data-agent-covered aria-label="按年龄排序"></button></th><th></th></tr></thead>
      <tbody>${people.map(person => `<tr data-row-key="${person.id}"><td data-agent-covered><input type="checkbox" aria-label="选择第 1 行"></td><td data-col-key="name">${person.name}</td><td data-col-key="age">${person.age}</td><td data-col-key="actions"><button>编辑</button></td></tr>`).join("")}</tbody></table>
      <div data-agent-covered><button aria-label="下一页">›</button></div>
    </div>`);
  let selected: string[] = [];
  let sort: { column: string; direction: "asc" | "desc" } | undefined;
  let page = 1;
  const unregister = registerControl(document.getElementById("members")!, {
    kind: "table",
    columns: [{ key: "name", label: "姓名" }, { key: "age", label: "年龄", sortable: true }, { key: "actions", label: "actions" }],
    rowCount: 2,
    get selected() { return selected; },
    get sort() { return sort; },
    get page() { return { current: page, total: 3 }; },
    select: (keys: string[]) => { selected = keys; },
    // Cycles asc → desc like the table's sort button.
    sortBy: (column: string) => { sort = { column, direction: sort?.column === column && sort.direction === "asc" ? "desc" : "asc" }; },
    goToPage: (next: number) => { page = next; },
  });
  try {
    const view = readPage();
    assert.match(view, /表格「成员」 共 2 行 第 1\/3 页 未选行 可直接选行、排序、翻页/);
    assert.match(view, /  列：姓名｜年龄｜actions（可排序：年龄）/);
    assert.match(view, /  行 u2：王芳｜25｜编辑/);
    assert.match(view, /按钮「编辑」（行 u1）/, "row buttons stay listed under their row");
    assert.doesNotMatch(view, /选择全部行|按年龄排序|下一页/, "what operate_table does is not listed again");

    const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
    const id = idOf(view, "表格「成员」");
    const output = String(await tools.operate_table.execute({ id, name: "成员", sort: { column: "年龄", direction: "desc" }, page: 2, select: ["u2", "李雷"] }));
    assert.ok(output.startsWith("已操作 表格「成员」：\n✓ 已按「年龄」降序\n✓ 已翻到第 2 页\n✓ 已选中 u2、u1"), output);
    assert.deepEqual(sort, { column: "age", direction: "desc" }, "the sort button is pressed until the direction fits");
    assert.match(readPage(), /第 2\/3 页 按「年龄」降序 已选 2 行/);
    assert.match(readPage(), /行 u1：李雷｜30｜编辑 \[已选\]/);
    assert.match(output, /现在的表格「成员」：共 2 行 第 2\/3 页/, "the result carries the table as it is now");
    await tools.operate_table.execute({ id, name: "成员", select: [] });
    assert.deepEqual(selected, []);
    await tools.operate_table.execute({ id, name: "成员", select: '["u2", "u1"]' });
    assert.deepEqual(selected, ["u2", "u1"], "keys sent as one string are split");
    await tools.operate_table.execute({ id, name: "成员", select: [] });
    await tools.operate_table.execute({ id, name: "成员", select: "all" });
    assert.deepEqual(selected, ["u1", "u2"]);

    const partial = String(await Promise.resolve(tools.operate_table.execute({ id, name: "成员", sort: { column: "姓名", direction: "asc" }, select: ["u1"] })).catch((error: Error) => error.message));
    assert.match(partial, /✗ 排序：「姓名」不能排序/);
    assert.match(partial, /✗ 选行：前面的排序或翻页没有完成，没有改选择/);
    assert.deepEqual(selected, ["u1", "u2"], "a failed sort leaves the selection alone");

    const unknown = String(await Promise.resolve(tools.operate_table.execute({ id, name: "成员", select: ["u9"] })).catch((error: Error) => error.message));
    assert.match(unknown, /✗ 选行：当前页没有这些行：u9/);
    assert.deepEqual(selected, ["u1", "u2"], "an unknown row leaves the selection alone");
    const listed = String(await Promise.resolve(tools.operate_table.execute({ id, name: "成员", select: ["all"] })).catch((error: Error) => error.message));
    assert.match(listed, /当前页没有这些行：all，没有改选择（全选要传字符串 "all"，不是数组）/, "in a list, all is a row key");

    await assert.rejects(Promise.resolve(tools.set_fields.execute({ fields: [{ id, name: "成员", value: "x" }] })), /用 operate_table/);
    assert.equal(pageTools({ mode: "direct", fields: false }).some(item => item.name === "operate_table"), false);
    assert.doesNotMatch(readPage({ controls: false }), /表格「成员」/);
    assert.match(readPage({ controls: false }), /按钮「下一页」/, "without the bridge the pager is plain buttons");
  } finally {
    readPage({ controls: true });
    unregister();
  }
});

test("operate_table selects rows a virtualized body has not mounted", async () => {
  document.body.querySelector("main")!.insertAdjacentHTML("beforeend", `
    <div id="orders" data-agent-table="订单"><table><tbody><tr data-row-key="o1"><td data-col-key="no">o1</td></tr><tr data-row-key="o2"><td data-col-key="no">o2</td></tr></tbody></table></div>`);
  let selected: string[] = [];
  const all = Array.from({ length: 100 }, (_, index) => `o${index + 1}`);
  const unregister = registerControl(document.getElementById("orders")!, {
    kind: "table", columns: [{ key: "no", label: "单号" }], rowCount: 100, selectable: all,
    get selected() { return selected; },
    select: (keys: string[]) => { selected = keys; },
  });
  try {
    const view = readPage();
    const tools = Object.fromEntries(pageTools({ mode: "direct" }).map(item => [item.name, item]));
    const id = idOf(view, "表格「订单」");
    await tools.operate_table.execute({ id, name: "订单", select: "all" });
    assert.equal(selected.length, 100);
    await tools.operate_table.execute({ id, name: "订单", select: ["o80"] });
    assert.deepEqual(selected, ["o80"], "a known key off screen can be selected");
    document.querySelector('#orders td[data-col-key="no"]')!.textContent = "o90";
    await tools.operate_table.execute({ id, name: "订单", select: ["o90"] });
    assert.deepEqual(selected, ["o90"], "a key wins over a cell that shows the same text");
  } finally {
    unregister();
  }
});

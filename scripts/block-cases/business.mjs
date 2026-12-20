function button(root, label) {
  const found = [...root.querySelectorAll("button")].find(node =>
    node.textContent.trim() === label || node.getAttribute("aria-label") === label);
  if (!found) throw new Error(`Missing button: ${label}`);
  return found;
}

function input(root, placeholder) {
  const field = root.querySelector(`[placeholder="${placeholder}"]`);
  if (!field) throw new Error(`Missing field: ${placeholder}`);
  return field;
}

async function preview({ mount, click, assert, doc }) {
  const removed = [];
  const root = await mount();
  assert.ok(button(root, "删除").disabled);
  await mount({ onDelete: id => removed.push(id) });
  await click(button(root, "删除"));
  await click(button(doc.querySelector('[role="alertdialog"]'), "取消"));
  assert.equal(removed.length, 0);
  await click(button(root, "删除"));
  await click(button(doc.querySelector('[role="alertdialog"]'), "删除"));
  assert.equal(removed.length, 1);
  assert.match(removed[0], /^task-/);
  const action = button(root, "预览");
  await click(action);
  const dialog = doc.querySelector('[role="dialog"]');
  assert.ok(dialog);
  assert.ok(dialog.textContent.trim().length > 20);
}

const businessCases = {
  async "workflow-monitor"({ mount, click, type, assert }) {
    const root = await mount({ intervalMs: 60000 });
    await click(button(root, "接管"));
    await type(root.querySelector("input"), "运营中心");
    await click(button(root, "下一步"));
    await click(root.querySelector("input"));
    await click(button(root, "交还控制权"));
    assert.equal(root.querySelector("output").textContent, "执行中");
    assert.equal(root.querySelector("input").checked, true);
  },

  async "invoice-credit"({ mount, click, type, press, assert }) {
    const saved = [];
    const root = await mount({ onIssue: (id, items) => saved.push([id, items[0].cents]) });
    await click(button(root, "冲销发票"));
    await click(root.querySelector("input"));
    await click(button(root, "编辑团队版订阅"));
    const input = root.querySelector("[inputmode]");
    await type(input, "1250.01");
    assert.equal(button(root, "确认").disabled, true);
    await type(input, "12.34");
    await press(input, "Enter");
    await click(button(root, "确认冲销"));
    assert.deepEqual(saved, [["INV-2041", 1234]]);
    assert.equal(button(root, "确认冲销").disabled, true);
  },

  async "pricing-plans"({ mount, click, assert }) {
    const saved = [];
    const root = await mount({ onSelect: (plan, annual) => saved.push([plan.name, annual]) });
    await click(button(root, "按月"));
    await click(root.querySelector("[aria-expanded]"));
    assert.equal(root.querySelector("[aria-expanded]").getAttribute("aria-expanded"), "true");
    await click(button(root, "选择成长版"));
    assert.deepEqual(saved, [["成长版", false]]);
    await click(button(root, "按年"));
    assert.equal(root.querySelector("output").textContent, "");
  },

  async "logo-marquee"({ mount, click, assert }) {
    const root = await mount();
    assert.equal(root.querySelectorAll('div[tabindex="0"]').length, 12);
    await click(button(root, "暂停滚动"));
    await click(button(root, "继续滚动"));
    assert.ok(button(root, "暂停滚动"));
  },

  async "testimonial-wall"({ mount, click, assert }) {
    const root = await mount();
    assert.equal(root.querySelectorAll('div[tabindex="0"]').length, 9);
    await click(button(root, "暂停滚动"));
    await click(button(root, "继续滚动"));
    assert.ok(button(root, "暂停滚动"));
  },

  async "kpi-board"({ mount, click, press, assert }) {
    const root = await mount();
    const charts = root.querySelectorAll('[role="slider"]');
    assert.equal(charts.length, 5);
    await press(charts[0], "Home");
    assert.equal(root.querySelectorAll('[role="tooltip"]').length, 5);
    await click(button(root, "查看每日明细"));
    assert.equal(root.querySelectorAll("tbody tr").length, 30);
  },

  async "metrics-dashboard"({ mount, click, press, assert }) {
    const exports = [];
    const root = await mount({ onExport: rows => exports.push(rows.length) });
    await click(button(root, "近 7 天"));
    await click(button(root, "订单数"));
    await click(button(root, "柱状图"));
    const chart = root.querySelector('[role="slider"]');
    assert.equal(chart.getAttribute("aria-label"), "订单数");
    await press(chart, "Home");
    assert.ok(root.querySelector('[role="tooltip"]'));
    await click(button(root, "导出"));
    assert.deepEqual(exports, [28]);
  },

  async "run-inspector"({ mount, click, assert }) {
    const seen = [];
    const root = await mount({ autoPlay: false, onInspect: (...args) => seen.push(args) });
    assert.equal(root.querySelector('[aria-label="构建页面"]'), null);
    await click(button(root, "查看完整记录"));
    await click(button(root, "构建页面"));
    assert.deepEqual(seen, [["dev", "build"]]);
    assert.match(root.querySelector('[aria-hidden="false"]').textContent, /未找到套餐配置/);
  },

  async "task-board"({ mount, click, type, press, doc, assert }) {
    const changes = [];
    const root = await mount({ onChange: items => changes.push(items[0].status) });
    await click(button(root, "添加到待处理"));
    await type(input(root, "任务标题"), "复核发布说明");
    await click(button(root, "添加"));
    await click(button(root, "复核发布说明"));
    const panel = doc.querySelector('[role="dialog"]');
    assert.ok(panel);
    await press(panel, "ArrowRight");
    assert.deepEqual(changes, ["待处理", "进行中"]);
    assert.match(panel.textContent, /当前状态 · 进行中/);
  },

  async "mission-timeline"({ mount, click, assert }) {
    const replies = [];
    const root = await mount({ onAnswer: (...args) => replies.push(args) });
    await click(button(root, "待确认 2"));
    assert.equal(root.querySelectorAll("[data-lane]").length, 2);
    await click(root.querySelector("aside button"));
    await click(button(root, "批准"));
    assert.equal(root.querySelectorAll("[data-lane]").length, 1);
    assert.equal(root.querySelectorAll("aside button").length, 1);
    assert.deepEqual(replies, [["review", "批准"]]);
  },

  async "revenue-chat"({ mount, type, click, press, assert }) {
    const questions = [];
    const root = await mount({ onAsk: (...args) => { questions.push(args); return "已核对"; } });
    const slider = root.querySelector('[role="slider"]');
    await press(slider, "ArrowRight");
    await press(slider, "Enter");
    await type(root.querySelector("input"), "同比如何？");
    await click(button(root, "提问"));
    assert.deepEqual(questions, [["同比如何？", "第 28 周", "同比趋势"]]);
    await click(button(root, "区域拆分"));
    await click(root.querySelector('button[aria-pressed="false"].flex-col'));
    assert.match(button(root, "取消选区").textContent, /华东/);
  },

  async "agent-gallery"({ mount, click, assert }) {
    const seen = [];
    const root = await mount({ onSelect: id => seen.push(id) });
    await click(button(root, "会议纪要"));
    await click(button(root, "工具"));
    assert.deepEqual(seen, ["meet"]);
    assert.equal(root.querySelectorAll("article").length, 1);
    assert.match(root.querySelector("article ul").textContent, /文档/);
  },

  async "agent-overview"({ mount, click, assert }) {
    const seen = [];
    const root = await mount({ onOpen: name => seen.push(name) });
    await click(button(root, "打开客户数据迁移"));
    assert.deepEqual(seen, ["客户数据迁移"]);
  },

  async "client-context"({ mount, type, click, assert }) {
    const entries = [];
    const root = await mount({ onAdd: (id, entry) => entries.push([id, entry.text]) });
    await type(root.querySelector("textarea"), "请查阅 @月");
    await click(button(root, "@月度损益表"));
    await click(button(root, "添加记录"));
    assert.deepEqual(entries, [["company-0", "请查阅 @月度损益表"]]);
    assert.match(root.querySelector("li").textContent, /请查阅/);
  },

  async "live-session"({ mount, type, press, click, assert }) {
    const sent = [];
    const root = await mount({ intervalMs: 0, onSend: (...args) => sent.push(args) });
    await click(button(root, "完成下一步"));
    assert.match(root.textContent, /3\/5/);
    const field = input(root, "输入消息，@ 点名智能体");
    await type(field, "@研究员 请复核");
    await press(field, "Enter");
    assert.deepEqual(sent, [["@研究员 请复核", "研究员"]]);
    assert.equal(field.value, "");
  },

  async "mission-control"({ mount, click, assert }) {
    const answers = [];
    const root = await mount({ onAnswer: (...args) => answers.push(args) });
    await click(button(root, "待确认 2"));
    await click(root.querySelector("aside button"));
    await click(button(root.querySelector("aside"), "批准"));
    assert.deepEqual(answers, [["release", "批准"]]);
    assert.equal(root.querySelectorAll("article").length, 1);
    assert.equal(root.querySelectorAll("aside button").length, 1);
    assert.equal(root.querySelectorAll("button[aria-label]").length, 1);
  },

  async "lead-detail"({ mount, click, type, assert, doc }) {
    const events = [];
    const root = await mount({ onAddActivity: item => events.push(item) });
    await click(button(root, "添加跟进"));
    assert.ok(button(doc, "保存").disabled);
    await type(input(doc, "记录沟通要点与下一步计划"), "约定下周复核");
    await click(button(doc, "保存"));
    assert.deepEqual(events.map(item => item.description), ["约定下周复核"]);
    assert.match(root.textContent, /约定下周复核/);
  },

  async "product-form"({ mount, click, type, assert }) {
    const saved = [];
    const root = await mount({ onSubmit: (draft, mode) => saved.push([draft.name, mode]) });
    const name = [...root.querySelectorAll("input")].find(field => field.value === "知行智能手表 E2");
    await type(name, "");
    await click(button(root, "发布商品"));
    assert.match(root.textContent, /请填写商品名称/);
    assert.equal(saved.length, 0);
    await type(name, "轻量手表");
    await click(button(root, "保存草稿"));
    await click(button(root, "发布商品"));
    assert.deepEqual(saved, [["轻量手表", "draft"], ["轻量手表", "publish"]]);
  },

  async "order-form"({ mount, click, type, assert }) {
    const orders = [];
    const viewed = [];
    const root = await mount({ onSubmit: draft => orders.push(draft), onView: order => viewed.push(order) });
    const next = () => click(button(root, "下一步"));
    await next();
    await next();
    assert.match(root.textContent, /请填写客户名称/);
    await type(input(root, "公司或个人名称"), "试用客户");
    await type(input(root, "138 0000 0000"), "13800000000");
    await next();
    await type(root.querySelector("textarea"), "上海市测试路1号");
    await next();
    await click(button(root, "提交订单"));
    assert.deepEqual(orders.map(order => order.customer), ["试用客户"]);
    assert.equal(orders[0].quantities.watch, 2);
    await click(button(root, "查看订单"));
    assert.deepEqual(viewed, orders);
  },

  async "invoice-form"({ mount, type, click, assert }) {
    const saved = [], sent = [];
    const root = await mount({
      onSave: draft => saved.push(draft.items[0].quantity),
      onSend: (invoice, total) => sent.push([invoice.invoiceId, total]),
    });
    await type(root.querySelector('[aria-label="数量"]'), "2");
    await click(button(root, "保存草稿"));
    assert.deepEqual(saved, ["2"]);
    assert.equal(sent.length, 0);
    await click(button(root, "发送发票"));
    assert.deepEqual(sent, [["INV-2026-1102", 45792]]);
  },

  async "kanban-board"({ mount, click, assert }) {
    const actions = [];
    const root = await mount({ onProjectAction: (action, project) => actions.push([action, project.title]) });
    await click(button(root, "添加资源"));
    assert.equal(actions[0][0], "resource");
    assert.ok(actions[0][1]);
    const task = root.querySelector('[role="checkbox"][aria-label^="完成："]');
    const title = task.getAttribute("aria-label").slice(3);
    assert.equal(task.getAttribute("aria-checked"), "false");
    await click(task);
    const done = [...root.querySelectorAll('[role="checkbox"]')].find(node =>
      node.getAttribute("aria-label") === "重新打开：" + title);
    assert.equal(done?.getAttribute("aria-checked"), "true");
  },

  async "task-detail"({ mount, click, type, assert }) {
    const lists = [];
    let received;
    const root = await mount({ onChecklistChange: items => lists.push(items), onAddMember: task => { received = task; } });
    await type(input(root, "添加检查项"), "确认交付日期");
    await click(button(root, "添加"));
    const added = lists[0].find(item => item.label === "确认交付日期");
    assert.equal(added.done, false);
    await click(button(root, "添加成员"));
    assert.deepEqual(received.checklist, lists[0]);
    await click(button(root, "删除确认交付日期"));
    assert.ok(!lists[1].some(item => item.id === added.id));
  },

  async "member-profile"({ mount, click, assert }) {
    const root = await mount();
    await click(button(root, "任务"));
    assert.match(root.textContent, /手头任务/);
    await click(button(root, "动态"));
    assert.match(root.textContent, /最近动态/);
    assert.doesNotMatch(root.textContent, /手头任务/);
  },

  async "calendar-month"({ mount, click, assert }) {
    let calls = 0;
    const root = await mount({ onCreate: () => calls++ });
    await click(button(root, "新建日程"));
    assert.equal(calls, 1);
  },

  async "file-manager"({ mount, type, click, assert }) {
    const opened = [];
    const root = await mount({ onOpen: file => opened.push(file.id) });
    await type(input(root, "搜索文件"), "订单详情");
    assert.doesNotMatch(root.textContent, /接口字段说明/);
    await click([...root.querySelectorAll("button")].find(node => node.textContent.includes("订单详情交互稿")));
    assert.deepEqual(opened, ["f2"]);
  },

  async "transactions-table"({ mount, type, click, assert, doc }) {
    const root = await mount();
    await type(input(root, "搜索交易或类别"), "租金");
    assert.doesNotMatch(root.textContent, /远山设计/);
    await click(button(root, "查看办公室租金"));
    assert.match(doc.querySelector('[role="dialog"]').textContent, /办公室租金/);
  },

  async "invoices-table"({ mount, type, click, assert }) {
    const events = [];
    const root = await mount({
      onOpen: item => events.push(["open", item.id]),
      onDownload: item => events.push(["download", item.id]),
    });
    const id = "INV-2026-1028";
    await type(input(root, "搜索发票号或付款方"), id);
    assert.doesNotMatch(root.textContent, /INV-2026-1031/);
    await click(button(root, "查看" + id));
    await click(button(root, "下载" + id));
    assert.deepEqual(events, [["open", id], ["download", id]]);
  },

  async "cards-management"({ mount, click, assert }) {
    const changes = [];
    const root = await mount({ onFreezeChange: (id, frozen) => changes.push([id, frozen]) });
    await click(root.querySelectorAll('[role="option"]')[1]);
    await click(button(root, "临时冻结"));
    await click(button(root, "解除冻结"));
    assert.deepEqual(changes, [["card-travel", true], ["card-travel", false]]);
  },

  async "savings-goals-table"({ mount, type, click, assert, doc }) {
    const goals = [];
    const root = await mount({ onCreate: goal => goals.push(goal) });
    await click(button(root, "新建目标"));
    await type(input(doc, "例如：年度经营储备"), "旅行储备");
    await type(input(doc, "100000"), "0");
    assert.ok(button(doc, "创建").disabled);
    await type(input(doc, "100000"), "5000");
    await click(button(doc, "创建"));
    assert.deepEqual(goals.map(goal => [goal.title, goal.target, goal.saved]), [["旅行储备", 5000, 0]]);
  },

  async "wealth-overview"({ mount, click, assert }) {
    let calls = 0;
    const root = await mount({ onAddCard: () => calls++ });
    await click(button(root, "申请新卡"));
    assert.equal(calls, 1);
    assert.match(root.textContent, /年度经营储备/);
  },

  async "client-directory"({ mount, type, click, assert }) {
    const opened = [];
    const root = await mount({ onOpen: client => opened.push(client.id) });
    await type(input(root, "搜索客户、公司或邮箱"), "拾光好物");
    assert.doesNotMatch(root.textContent, /远山设计/);
    await click(root.querySelector('[aria-label="查看苏晚晴"]') ?? button(root, "查看"));
    assert.deepEqual(opened, ["cl2"]);
  },

  async "register-form"({ mount, click, type, assert }) {
    const accounts = [], providers = [];
    const root = await mount({ onProvider: id => providers.push(id), onSubmit: account => accounts.push(account) });
    await click(button(root, "使用 Google 注册"));
    assert.deepEqual(providers, ["google"]);
    await type(input(root, "张宁"), "张宁");
    await type(input(root, "name@company.com"), "test@example.com");
    await type(root.querySelector('[type="password"]'), "Example-1234");
    await click(button(root, "注册"));
    assert.equal(accounts.length, 0);
    assert.match(root.textContent, /请先同意服务协议/);
    await click(root.querySelector('[role="checkbox"]'));
    await click(button(root, "注册"));
    assert.deepEqual(accounts.map(account => account.email), ["test@example.com"]);
  },

  async "password-recovery"({ mount, click, type, assert }) {
    const sent = [];
    const root = await mount({ onSendCode: email => sent.push(email) });
    await click(button(root, "发送验证码"));
    assert.equal(sent.length, 0);
    await type(input(root, "name@company.com"), "recovery@example.com");
    await click(button(root, "发送验证码"));
    assert.deepEqual(sent, ["recovery@example.com"]);
    const first = root.querySelector(".forge-otp__field");
    assert.equal(root.ownerDocument.getElementById(first.getAttribute("aria-labelledby"))?.textContent, "验证码");
    await click(button(root, "没收到？重新发送"));
    assert.equal(input(root, "name@company.com").value, sent[0]);
  },

  async "ai-workspace-overview"({ mount, click, assert }) {
    const requests = [];
    const root = await mount({ onCreate: kind => requests.push(kind) });
    await click(button(root, "新建应用智能体"));
    assert.deepEqual(requests, ["agent"]);
    await click(button(root, "30 天"));
    assert.equal(button(root, "30 天").getAttribute("aria-pressed"), "true");
    assert.equal(button(root, "7 天").getAttribute("aria-pressed"), "false");
  },

  async "agent-catalog"({ mount, type, click, assert }) {
    const actions = [];
    const root = await mount({ onAction: (action, agent) => actions.push([action, agent.name]) });
    const edit = button(root, "编辑");
    const title = edit.closest("article").querySelector("h3").textContent;
    await click(edit);
    assert.deepEqual(actions, [["edit", title]]);
    await click(button(root, "新建"));
    await type(input(root, "文件夹名称"), "  售后测试  ");
    await click(button(root, "创建到当前目录下"));
    assert.ok(button(root, "售后测试"));
  },

  "agent-run": preview,
  "task-run-detail": preview,

  async "runtime-list"({ mount, click, type, assert }) {
    let refreshes = 0;
    const root = await mount({ onRefresh: () => refreshes++ });
    await click(button(root, "刷新"));
    assert.equal(refreshes, 1);
    await type(input(root, "搜索名称、类型或连接"), "no-matching-runtime");
    assert.ok(!root.querySelector('[aria-label="检查 Codex"]'));
    await click(button(root, "清除搜索"));
    assert.ok(button(root, "检查 Codex"));
  },

  async "message-channels"({ mount, click, type, assert }) {
    const root = await mount();
    await type(input(root, "搜索连接或智能体"), "no-matching-channel");
    assert.match(root.textContent, /没有符合条件的连接/);
    await click(button(root, "清除筛选"));
    assert.doesNotMatch(root.textContent, /没有符合条件的连接/);
  },

  async "autonomous-agents"({ mount, click, assert, doc }) {
    const settings = [];
    const root = await mount({ onSettings: agent => settings.push(agent.id) });
    await click(button(root, "设置"));
    assert.ok(settings[0]);
    await click(button(root, "运行"));
    await click(button(doc, "提交并后台执行"));
    assert.match(doc.body.textContent, /请填写任务目标/);
  },
};

export default businessCases;

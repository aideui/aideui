// Run against registry-installed components, without imports from the showcase.
function button(root, name) {
  const found = [...root.querySelectorAll("button")].find(el =>
    el.getAttribute("aria-label") === name || el.textContent.trim() === name
  );
  if (!found) throw new Error("Missing button: " + name);
  return found;
}

// Select a non-first row via search. Both the action and export must use the
// filtered record. An invalid page size must still leave a usable page.
function filteredAction(collection, query, action, callback, id, channel) {
  return async ({ mount, type, click, assert }) => {
    const actions = [], exports = [];
    const props = {
      ...(collection === "deals" ? {} : { pageSize: 0 }),
      [callback]: (record, method) => actions.push([record.id, method]),
      onExport: rows => exports.push(rows.map(row => row.id)),
    };
    const root = await mount(props);
    const search = root.querySelector('input[placeholder^="搜索"]');
    assert.ok(search, "search input");
    await type(search, query);
    await click(button(root, action));
    await click(button(root, "导出"));
    assert.deepEqual(actions, [[id, channel]]);
    assert.deepEqual(exports, [[id]]);
    await mount({ ...props, [collection]: [] });
    assert.ok(![...root.querySelectorAll("button")].some(el => el.getAttribute("aria-label") === action));
    await mount(props);
    assert.ok(button(root, action));
  };
}

const dashboardCases = {
  "kpi-metrics": async ({ mount, assert }) => {
    const root = await mount({ metrics: [{ id: "sales", title: "试算收入", value: "¥123", data: [2, 4] }] });
    assert.match(root.textContent, /试算收入/);
    await mount({ metrics: [{ id: "count", title: "成交笔数", value: "1020" }], variant: "plain" });
    assert.match(root.textContent, /成交笔数/);
    assert.doesNotMatch(root.textContent, /试算收入/);
  },
  "recent-records": async ({ mount, assert }) => {
    const props = {
      columns: [{ key: "code", header: "单号", render: row => row.code }],
      getRowKey: row => row.id,
    };
    const root = await mount({ ...props, data: [{ id: 1, code: "INV-97" }] });
    assert.match(root.querySelector("table").textContent, /INV-97/);
    assert.equal(root.querySelector("dd").textContent, "INV-97");
    await mount({ ...props, data: [] });
    assert.doesNotMatch(root.textContent, /INV-97/);
  },
  "trend-chart": async ({ mount, click, assert }) => {
    const periods = ["日", "周"].map((label, index) => ({
      label, chart: { data: [{ label: label + "数据", values: [index + 1] }],
        series: [{ label: "订单", colorClass: "bg-fg-blue" }], yAxisLabels: ["3", "0"] },
    }));
    const changes = [];
    const props = { periods, onPeriodChange: name => changes.push(name) };
    const root = await mount({ ...props, activePeriod: "日" });
    await click(button(root, "周"));
    assert.deepEqual(changes, ["周"]);
    assert.match(root.textContent, /日数据/);
    await mount({ ...props, activePeriod: "周" });
    assert.match(root.textContent, /周数据/);
  },
  "ranking-list": async ({ mount, assert }) => {
    const entries = [{ id: "a", title: "甲店", value: "100" }, { id: "b", title: "乙店", value: "200" }];
    const root = await mount({ entries });
    assert.match(root.textContent, /甲店.*乙店/s);
    await mount({ entries: entries.slice().reverse(), variant: "plain" });
    assert.match(root.textContent, /乙店200甲店100/);
  },
  "composition-card": async ({ mount, assert }) => {
    const root = await mount({ chart: { segments: [{ label: "直营", value: 31 }], centerValue: "31笔" } });
    assert.match(root.textContent, /直营31/);
    await mount({ chart: { segments: [] } });
    assert.doesNotMatch(root.textContent, /直营|NaN/);
  },
  "region-distribution": async ({ mount, type, assert }) => {
    const regions = ["华北", "华南"].map(name => ({ name, value: "¥300", salesLabel: "3笔" }));
    const root = await mount({ variant: "lg", regions });
    const search = root.querySelector("input");
    await type(search, " 南 ");
    assert.match(root.textContent, /华南/);
    assert.doesNotMatch(root.textContent, /华北/);
    await type(search, "");
    assert.match(root.textContent, /华北/);
  },
  "goal-progress-list": async ({ mount, click, assert }) => {
    const calls = [];
    const goals = ["储备", "采购"].map(id => ({
      id, title: id, date: "2026", amount: "¥800", progress: 35, progressColor: "purple",
      showActions: true, topUpLabel: "存入" + id, onTopUp: () => calls.push(id),
    }));
    const root = await mount({ goals });
    await click(button(root, "存入采购"));
    assert.deepEqual(calls, ["采购"]);
  },
  "card-carousel": async ({ mount, click, assert }) => {
    const changes = [];
    const cards = ["1010", "2020"].map(id => ({ id, holderName: "账户" + id, cardNumber: id }));
    const props = { cards, showPagination: true, onIndexChange: index => changes.push(index) };
    const root = await mount({ ...props, index: 0 });
    await click(button(root, "2"));
    assert.deepEqual(changes, [1]);
    assert.equal(button(root, "1").getAttribute("aria-current"), "page");
    await mount({ ...props, index: 1 });
    assert.equal(button(root, "2").getAttribute("aria-current"), "page");
    for (const index of [NaN, 0.8]) {
      await mount({ ...props, index });
      assert.equal(button(root, "1").getAttribute("aria-current"), "page");
    }
    await mount({ ...props, cards: [] });
    assert.equal(root.querySelector("button"), null);
  },
  "crm-summary": async ({ mount, assert }) => {
    const props = { title: "客户数", date: "本月", value: "327", trend: "5%", note: "较上月", footer: "同步中" };
    const root = await mount(props);
    assert.match(root.textContent, /327.*同步中/s);
    await mount({ ...props, value: "328", footer: "已更新" });
    assert.match(root.textContent, /328.*已更新/s);
    assert.doesNotMatch(root.textContent, /同步中/);
  },
  "finance-workspace": async ({ mount, assert }) => {
    const root = await mount({ title: "账户", children: "余额800", action: "核对余额" });
    assert.match(root.textContent, /核对余额/);
    await mount({ title: "账户", children: "余额900" });
    assert.match(root.textContent, /余额900/);
    assert.doesNotMatch(root.textContent, /余额800|核对余额/);
  },
  "overview-dashboard": async ({ mount, click, assert }) => {
    let count = 0;
    const root = await mount({ onExport: () => count++ });
    await click(button(root, "导出报表"));
    assert.equal(count, 1);
    await mount({});
    assert.doesNotMatch(root.textContent, /导出报表/);
  },
  "orders-table-section": filteredAction("orders", "ZX2026103105", "查看订单 ZX2026103105", "onViewOrder", "ZX2026103105"),
  "project-overview": async ({ mount, assert }) => {
    const root = await mount({ progress: 0, progressLabel: "尚未开始" });
    assert.match(root.textContent, /尚未开始/);
    await mount({ progress: 100, progressLabel: "全数完成" });
    assert.match(root.textContent, /全数完成/);
    assert.doesNotMatch(root.textContent, /尚未开始/);
  },
  "finance-overview": async ({ mount, click, assert }) => {
    let calls = 0;
    const goal = { id: "fund", title: "储备金", date: "2026", amount: "¥200", progress: 50,
      progressColor: "purple", showActions: true, withdrawLabel: "取出储备", onWithdraw: () => calls++ };
    const root = await mount({ goals: [goal] });
    await click(button(root, "取出储备"));
    assert.equal(calls, 1);
    await mount({ goals: [] });
    assert.doesNotMatch(root.textContent, /取出储备/);
  },
  "products-table": filteredAction("products", "302011", "编辑降噪头戴耳机 G1 Pro", "onEdit", "p-302011"),
  "customers-table": filteredAction("customers", "linyue@muhe.art", "致电林悦", "onContact", "c-1002", "phone"),
  "sellers-table": filteredAction("sellers", "木禾生活馆", "联系木禾生活馆", "onMessage", "s-02", "chat"),
  "categories-table": async ({ mount, click, type, assert, doc }) => {
    const saved = [];
    const root = await mount({ onSave: (draft, id) => saved.push([id, draft.name]) });
    await click(button(root, "编辑影音"));
    const input = doc.querySelector("form input");
    assert.equal(input.value, "影音");
    await type(input, "影音设备");
    await click(button(doc, "保存"));
    assert.deepEqual(saved, [["audio", "影音设备"]]);
    await mount({ categories: [] });
    assert.doesNotMatch(root.textContent, /影音设备/);
  },
  "order-detail": async ({ mount, click, assert }) => {
    const ids = [];
    const root = await mount({ onViewInvoice: id => ids.push(id) });
    await click(button(root, "INV-2026-1031"));
    assert.deepEqual(ids, ["INV-2026-1031"]);
  },
  "invoice-document": async ({ mount, click, assert }) => {
    const sent = [];
    const root = await mount({ onSend: invoice => sent.push(invoice.id) });
    await click(button(root, "重新发送发票"));
    assert.deepEqual(sent, ["INV-2026-1031"]);
    assert.match(root.textContent, /已重新发送/);
  },
  "customer-profile": async ({ mount, click, assert }) => {
    const calls = [];
    const root = await mount({ onCall: () => calls.push("call"), onMessage: () => calls.push("message") });
    await click(button(root, "发消息"));
    assert.deepEqual(calls, ["message"]);
  },
  "product-detail": async ({ mount, click, assert }) => {
    let edits = 0;
    const root = await mount({ onEdit: () => edits++ });
    const options = root.querySelectorAll('[role="listbox"] [role="option"]');
    await click(options[1]);
    assert.equal(options[1].getAttribute("aria-selected"), "true");
    assert.equal(options[0].getAttribute("aria-selected"), "false");
    await click(button(root, "编辑商品"));
    assert.equal(edits, 1);
    const product = {
      name: "无图片商品", status: { label: "已上架", color: "green" }, price: 18, sold: 0,
      rating: 0, stock: 2, inquiries: 0, images: [], variants: [], description: "测试", specs: "单件",
      sku: "T001", createdAt: "2026-10-29", orders: [], reviews: [],
    };
    await mount({ product });
    assert.match(root.textContent, /暂无商品图片/);
    assert.equal(root.querySelector('[role="listbox"]'), null);
    await mount({ product: { ...product, images: [{ src: "sample.jpg", alt: "封面" }] } });
    assert.equal(root.querySelector('img[alt="封面"]').getAttribute("src"), "sample.jpg");
  },
  "leads-table": filteredAction("leads", "唐可欣", "查看唐可欣", "onOpen", "ld-02"),
  "deals-table": filteredAction("deals", "INV-23065", "查看门店会员系统", "onOpen", "d-02"),
};

export default dashboardCases;

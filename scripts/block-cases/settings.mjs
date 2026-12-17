import assert from "node:assert/strict";

function button(root, label) {
  const match = [...root.querySelectorAll("button")].find(el => {
    const text = el.textContent.trim();
    return typeof label === "string" ? text === label : label.test(text);
  });
  assert.ok(match, "Missing button " + label);
  return match;
}

async function profileMenu({ mount, click, press }, action) {
  const root = await mount();
  if (action) assert.equal(button(root, action).disabled, true);
  const trigger = root.querySelector('[data-popover-trigger="profile"]');
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  await click(trigger);
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  await press(root.ownerDocument.activeElement, "Escape");
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  await mount({ children: "自定义工作区" });
  assert.match(root.textContent, /自定义工作区/);
}

const settingsCases = {
  "ai-assistant-home": async ({ mount, click, type }) => {
    const root = await mount();
    const input = root.querySelector('[placeholder="搜索智能体或会话"]');
    assert.match(root.textContent, /办公助理/);
    await type(input, "no-agent-6374");
    assert.doesNotMatch(root.textContent, /办公助理/);
    await click(root.querySelector('[aria-label="清除搜索"]'));
    assert.equal(input.value, "");
    assert.match(root.textContent, /办公助理/);
  },
  "agent-orchestration": async ({ mount, click }) => {
    const root = await mount();
    const agent = root.querySelector('button[aria-pressed="false"]');
    await click(agent);
    assert.equal(agent.getAttribute("aria-pressed"), "true");
    assert.equal(root.querySelectorAll('button[aria-pressed="true"]').length, 1);
    await mount({ run: { agents: [] } });
    assert.match(root.textContent, /暂无智能体/);
  },
  "agent-usage": async ({ mount, click }) => {
    const root = await mount();
    await click(button(root, "按模型"));
    assert.match(root.textContent, /通用大模型 · 旗舰/);
    await click(button(root, "按项目"));
    assert.doesNotMatch(root.textContent, /通用大模型 · 旗舰/);
  },
  "prompt-evals": async ({ mount, click }) => {
    let calls = 0;
    const root = await mount({ onRun: () => calls++ });
    await click(button(root, "重新评测"));
    assert.equal(button(root, "评测中…").disabled, true);
    assert.equal(calls, 1);
  },
  "settings-profile": async ({ mount, click, type }) => {
    const saves = [];
    const root = await mount({ onSave: value => saves.push(value) });
    const name = [...root.querySelectorAll("input")].find(el => el.value === "张宁");
    assert.equal(button(root, "保存").disabled, true);
    await type(name, "林知");
    await click(button(root, "撤销"));
    assert.equal(name.value, "张宁");
    await type(name, "周宁");
    await click(button(root, "保存"));
    assert.deepEqual(saves.map(v => v.name), ["周宁"]);
  },
  "settings-members": async ({ mount, click, type, doc }) => {
    const calls = [];
    const root = await mount({ seats: 20, onInvite: (...args) => calls.push(args) });
    await click(button(root, "邀请成员"));
    const email = doc.querySelector('input[type="email"]');
    const submit = email.form.querySelector('button[type="submit"]');
    assert.equal(submit.disabled, true);
    await type(email, "invite@example.com");
    await click(submit);
    assert.deepEqual(calls, [["invite@example.com", "member"]]);
  },
  "settings-roles": async ({ mount, click }) => {
    const calls = [];
    const root = await mount({ onSave: role => calls.push(role) });
    assert.equal(button(root, "新建").disabled, true);
    assert.equal(button(root, "保存").disabled, true);
    await click(root.querySelector('li li label button[role="checkbox"]'));
    await click(button(root, "保存"));
    assert.equal(calls[0].id, "builder");
    assert.ok(!calls[0].permissions.includes("projects"));
    await mount({ onCreate: () => calls.push("create") });
    await click(button(root, "新建"));
    assert.equal(calls.at(-1), "create");
    await mount({ key: "empty", roles: [] });
    assert.match(root.textContent, /暂无角色/);
  },
  "settings-notifications": async ({ mount, click }) => {
    const calls = [];
    const root = await mount({ onSave: (rules, digest) => calls.push([rules[0].channels.email, digest]) });
    await click(root.querySelector('[aria-label="任务完成 · 邮件"]'));
    await click(button(root, "保存设置"));
    assert.deepEqual(calls, [[true, "daily"]]);
    assert.match(root.textContent, /通知设置已保存/);
  },
  "settings-security": async ({ mount, click }) => {
    const root = await mount();
    const exit = button(root, "退出其他设备");
    assert.equal(exit.disabled, false);
    await click(exit);
    assert.equal(exit.disabled, true);
    assert.ok(![...root.querySelectorAll("button")].some(el => el.textContent.trim() === "退出"));
  },
  "settings-billing": async ({ mount, click }) => {
    const calls = [];
    const root = await mount({ onChangePlan: (...args) => calls.push(args) });
    assert.equal(button(root, "更换付款方式").disabled, true);
    assert.equal(button(root, "使用中").disabled, true);
    await click(button(root, /按年/));
    await click(button(root, "升级"));
    assert.deepEqual(calls, [["enterprise", true]]);
    assert.ok(button(root, "已选择，待确认"));
    await mount({ onChangePayment: () => calls.push("payment"), onDownloadInvoice: id => calls.push(id) });
    await click(button(root, "更换付款方式"));
    await click(root.querySelectorAll('[aria-label^="下载"]')[1]);
    assert.deepEqual(calls.slice(1), ["payment", "BL-202609"]);
  },
  "project-portfolio": async ({ mount, click, type }) => {
    const root = await mount();
    assert.equal(button(root, "新建项目").disabled, true);
    let created = 0;
    await mount({onCreate: () => created++});
    await click(button(root, "新建项目"));
    assert.equal(created, 1);
    await click(root.querySelector('[aria-label="展开项目搜索"]'));
    await type(root.querySelector('[placeholder="搜索项目"]'), "no-match-7723");
    assert.match(root.textContent, /没有匹配的项目/);
    await click(button(root, "清除筛选"));
    assert.doesNotMatch(root.textContent, /没有匹配的项目/);
  },
  "workflow-builder": async ({ mount, click }) => {
    const root = await mount();
    const canvas = root.querySelector('[style*="scale("]');
    const before = canvas.style.transform;
    await click(root.querySelector('[aria-label="放大"]'));
    assert.notEqual(canvas.style.transform, before);
    await click(root.querySelector('[aria-label="缩小"]'));
    assert.equal(canvas.style.transform, before);
    await mount({ key: "empty", nodes: [], edges: [] });
    await click(root.querySelector('[aria-label="适应画布"]'));
    const emptyCanvas = root.querySelector('[style*="scale("]');
    assert.doesNotMatch(emptyCanvas.style.transform, /NaN|Infinity/);
  },
  "integrations-directory": async ({ mount, click, type, flush }) => {
    const calls = [];
    const root = await mount({ onConnect: async item => {
      calls.push(item.id);
      if (calls.length === 1) throw new Error("Offline");
    } });
    await type(root.querySelector('[placeholder="搜索应用或能力"]'), "PostgreSQL");
    await click(button(root, "连接"));
    await flush();
    assert.match(root.querySelector('[role="alert"]').textContent, /连接失败/);
    await click(button(root, "连接"));
    await flush();
    assert.deepEqual(calls, ["db", "db"]);
    assert.equal(root.querySelector('[role="alert"]'), null);
    assert.ok(button(root, "断开连接"));
  },
  "onboarding-flow": async ({ mount, click }) => {
    const calls = [];
    const root = await mount({ initialValue: { workspace: "回归工作区" }, onFinish: data => calls.push(data) });
    for (let step = 0; step < 3; step++) await click(button(root, "继续"));
    await click(button(root, "完成"));
    assert.deepEqual(calls.map(v => v.workspace), ["回归工作区"]);
    assert.ok(button(root, "重新体验引导"));
  },
  "login-form": async ({ mount, click, type }) => {
    const calls = [];
    const root = await mount({ onLogin: data => calls.push(data) });
    assert.equal(button(root, "飞书登录").disabled, true);
    const submit = root.querySelector('button[type="submit"]');
    assert.equal(submit.disabled, true);
    await type(root.querySelector('input[type="email"]'), "test@example.com");
    await type(root.querySelector('input[type="password"]'), "test-fixture");
    await click(submit);
    assert.deepEqual(calls, [{ method: "password", account: "test@example.com", secret: "test-fixture", remember: true }]);
  },
  "layout-topbar-profile": env => profileMenu(env, "导出日报"),
  "layout-sidebar-profile": env => profileMenu(env),
  "layout-icon-rail": async ({ mount, type }) => {
    const root = await mount();
    assert.equal(button(root, "新建客户").disabled, true);
    assert.match(root.textContent, /星河零售集团/);
    await type(root.querySelector('[placeholder="搜索客户名称"]'), "远山");
    assert.match(root.textContent, /远山设计有限公司/);
    assert.doesNotMatch(root.textContent, /星河零售集团/);
  },
  "layout-settings": async ({ mount, click }) => {
    const root = await mount();
    assert.equal(button(root, "更换头像").disabled, true);
    const sections = root.querySelectorAll('nav[aria-label="设置分类"] button');
    await click(sections[2]);
    assert.equal(sections[2].getAttribute("aria-current"), "page");
    await click(button(root, "保存"));
    assert.match(root.textContent, /已保存/);
  },
  "layout-immersive": async ({ mount, click }) => {
    const root = await mount();
    await click(button(root, /售后问答助手/));
    assert.ok(root.querySelector('[placeholder*="售后问答助手"]'));
  },
  "provider-settings-form": async ({ mount, click, flush }) => {
    const root = await mount();
    await click(button(root, "测试连接"));
    assert.match(root.textContent, /连接正常/);
    await click(button(root, "保存"));
    assert.match(root.textContent, /已保存，新配置立即生效/);
    await click(button(root, "复制"));
    await flush();
    assert.match(root.textContent, /复制失败/);
    await mount({ key: "empty", groups: [] });
    assert.match(root.textContent, /暂无服务配置/);
  },
  "dialog-form": async ({ mount, click, type, doc }) => {
    const root = await mount();
    await click(button(root, "新增部门"));
    await click(button(doc, "确定"));
    assert.match(doc.body.textContent, /部门名称不能为空/);
    await type(doc.querySelector('[placeholder="如：华南销售部"]'), "东区团队");
    await click(button(doc, "确定"));
    assert.match(root.textContent, /已新增「东区团队」/);
  },
};

export default settingsCases;

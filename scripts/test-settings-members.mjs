// Mounts SettingsMembers in jsdom and drives invite cancel, role filter, search-scoped remove, and owner protection.
import assert from "node:assert/strict";
import test from "node:test";
import { loadSettingsBlock } from "./settings-test-helper.mjs";

const { act, createElement, setup, click, type, flush, agentControls, SettingsMembers, defaultWorkspaceMembers } = await loadSettingsBlock("members");

const text = () => document.body.textContent.replace(/\s+/g, " ").trim();
const rowKeys = () => [...document.querySelectorAll("tr[data-row-key]")].map(row => row.getAttribute("data-row-key"));
const table = () => {
  const found = agentControls().find(item => item.control.kind === "table");
  assert.ok(found, "members table is not mounted");
  return found.control;
};
const button = label => [...document.querySelectorAll("button")].find(node => node.textContent.replace(/\s+/g, " ").trim() === label);
const field = label => document.querySelector(`input[aria-label="${label}"], input[placeholder="${label}"]`);

function counts() {
  const fields = [...document.querySelectorAll("p")].map(p => p.textContent.trim());
  const value = label => fields[fields.indexOf(label) + 1];
  const [used, seats] = value("席位").split("/").map(Number);
  const pending = fields.find(v => v.includes("人待接受邀请"));
  assert.ok(pending, "pending count missing");
  return { members: Number(value("成员")), pending: parseInt(pending), used, seats, admins: Number(value("管理员")) };
}

async function mount(props = {}) {
  const env = setup();
  Object.assign(globalThis, {
    localStorage: window.localStorage, sessionStorage: window.sessionStorage, location: window.location,
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
  });
  window.HTMLElement.prototype.animate = () => ({ cancel() {}, finished: Promise.resolve() });
  window.HTMLElement.prototype.scrollTo = () => {};
  window.scrollTo = () => {};
  const invites = [];
  await act(async () => env.root.render(createElement(SettingsMembers, { onInvite: (email, role) => invites.push({ email, role }), ...props })));
  await flush();
  return { env, invites };
}

test("invite cancel and close restore the form without sending", async () => {
  const { env, invites } = await mount();
  try {
    assert.deepEqual(rowKeys(), defaultWorkspaceMembers.map(member => member.id));
    assert.equal(counts().members, 7);
    await click(button("邀请成员"));
    const email = field("邮箱") ?? field("name@company.com");
    assert.ok(email);
    await type(email, "draft@zhixing.tech");
    await click(button("取消"));
    assert.equal(invites.length, 0);
    assert.ok(!document.querySelector("[role=dialog]"));
    assert.equal(counts().members, 7);

    await click(button("邀请成员"));
    const reopened = field("邮箱") ?? field("name@company.com");
    assert.equal(reopened.value, "");
    await type(reopened, "keep@zhixing.tech");
    await click(document.querySelector("[aria-label='关闭弹窗']"));
    assert.equal(invites.length, 0);
    assert.equal(counts().members, 7);
    assert.deepEqual(rowKeys(), defaultWorkspaceMembers.map(member => member.id));
  } finally {
    await env.cleanup();
  }
});

test("search then bulk remove only deletes visible non-owners and restores the rest", async () => {
  const { env } = await mount();
  try {
    await act(async () => table().select(["m3", "m5", "m6", "m1"]));
    const search = field("搜索姓名、邮箱或团队");
    await type(search, "研发");
    assert.deepEqual(rowKeys(), ["m3", "m5"]);
    assert.equal(counts().members, 7);
    assert.ok(!text().includes("没有匹配的成员。"));
    await click(button("移除 2 人"));
    assert.deepEqual(rowKeys(), []);
    assert.ok(text().includes("没有匹配的成员。"));
    assert.equal(counts().members, 5);
    assert.equal(counts().admins, 2);

    await type(search, "");
    assert.deepEqual(rowKeys(), ["m1", "m2", "m4", "m6", "m7"]);
    assert.ok(!text().includes("没有匹配的成员。"));
    assert.ok(text().includes("张宁"));
    assert.ok(text().includes("唐可欣"));
    assert.ok(!text().includes("陈思远"));
    assert.ok(!text().includes("周予安"));
  } finally {
    await env.cleanup();
  }
});

test("role filter bulk remove keeps hidden members and the owner", async () => {
  const { env } = await mount();
  try {
    await act(async () => table().select(["m2", "m3", "m6", "m1"]));
    await click(button("只读"));
    assert.deepEqual(rowKeys(), ["m6"]);
    await click(button("移除 1 人"));
    assert.deepEqual(rowKeys(), []);
    assert.ok(text().includes("没有匹配的成员。"));
    assert.equal(counts().members, 6);

    await click(button("全部"));
    assert.deepEqual(rowKeys(), ["m1", "m2", "m3", "m4", "m5", "m7"]);
    assert.ok(text().includes("张宁"));
    assert.ok(text().includes("陈思远"));
    assert.ok(!text().includes("唐可欣"));
    assert.equal(counts().admins, 2);

    await click(button("管理员"));
    assert.deepEqual(rowKeys(), ["m1", "m2"]);
    await act(async () => table().select(rowKeys()));
    await click(button("移除 1 人"));
    assert.deepEqual(rowKeys(), ["m1"]);
    assert.equal(counts().members, 5);
    assert.equal(counts().admins, 1);
    await click(button("全部"));
    assert.ok(rowKeys().includes("m1"));
    assert.ok(!rowKeys().includes("m2"));
    assert.ok(rowKeys().includes("m3"));
  } finally {
    await env.cleanup();
  }
});

test("duplicate invite is blocked and the final seat can only be used once", async t => {
  const { env, invites } = await mount({ seats: 8 });
  t.after(env.cleanup);
  await click(button("邀请成员"));
  const email = field("name@company.com");
  await type(email, "LINYUE@ZHIXING.TECH");
  assert.ok(button("发送邀请").disabled);
  assert.match(text(), /该邮箱已加入或已受邀/);
  await type(email, "demo@example.invalid");
  await click(button("发送邀请"));
  assert.deepEqual(invites, [{ email: "demo@example.invalid", role: "member" }]);
  assert.equal(counts().used, 8);
  assert.ok(button("邀请成员").disabled);
});

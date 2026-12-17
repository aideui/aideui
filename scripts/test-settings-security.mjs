// Interaction checks for the local-only security settings template.
import assert from "node:assert/strict";
import test from "node:test";
import { loadSettingsBlock } from "./settings-test-helper.mjs";

const { act, createElement, setup, click, flush, type, SettingsSecurity } = await loadSettingsBlock("security");

function button(name) {
  const found = [...document.querySelectorAll("button")].find(node => node.textContent?.includes(name));
  assert.ok(found, `missing button ${name}`);
  return found;
}

function field(name) {
  const label = [...document.querySelectorAll("label")].find(node => node.textContent === name);
  assert.ok(label, `missing field ${name}`);
  const input = document.getElementById(label.htmlFor);
  assert.ok(input instanceof HTMLInputElement, `missing input ${name}`);
  return input;
}

function row(text) {
  const found = [...document.querySelectorAll("li")].find(node => node.textContent?.includes(text));
  assert.ok(found, `missing row ${text}`);
  return found;
}

async function mount() {
  const { root, cleanup } = setup();
  await act(async () => { root.render(createElement(SettingsSecurity)); });
  await flush();
  return cleanup;
}

async function fill(values) {
  for (const [name, value] of Object.entries(values)) await type(field(name), value);
}

test("cancel and close drop the password draft", async () => {
  const cleanup = await mount();
  try {
    await click(button("修改密码"));
    await fill({ 当前密码: "draft-current", 新密码: "Abcdefg1!x", 确认新密码: "Abcdefg1!x" });
    await click(button("取消"));
    assert.equal(document.querySelectorAll('input[type="password"]').length, 0);

    await click(button("修改密码"));
    assert.equal(field("当前密码").value, "");
    assert.equal(field("新密码").value, "");
    assert.equal(field("确认新密码").value, "");

    await fill({ 当前密码: "again", 新密码: "short", 确认新密码: "short" });
    await click(document.querySelector("[aria-label='关闭弹窗']"));
    await click(button("修改密码"));
    assert.equal(field("当前密码").value, "");
    assert.equal(field("新密码").value, "");
    assert.equal(field("确认新密码").value, "");
  } finally { await cleanup(); }
});

test("password gate matches the length, class, and confirm copy", async () => {
  const cleanup = await mount();
  try {
    await click(button("修改密码"));
    await fill({ 当前密码: "old-password", 新密码: "Abcdefghij", 确认新密码: "Abcdefghij" });
    assert.equal(document.querySelector("[aria-label='密码强度 2/4']")?.textContent, "一般");
    assert.equal(button("更新密码").disabled, true);

    await fill({ 新密码: "Abcdefg1!", 确认新密码: "Abcdefg1!" });
    assert.equal(document.querySelector("[aria-label='密码强度 2/4']")?.textContent, "一般");
    assert.equal(button("更新密码").disabled, true);

    await fill({ 新密码: "abcdefgh1!", 确认新密码: "" });
    assert.equal(document.querySelector("[aria-label='密码强度 3/4']")?.textContent, "强");
    assert.equal(button("更新密码").disabled, true);
    assert.equal(document.body.textContent?.includes("两次输入不一致"), false);

    await fill({ 确认新密码: "abcdefgh1!x" });
    assert.match(document.body.textContent ?? "", /两次输入不一致/);
    assert.equal(button("更新密码").disabled, true);
    await act(async () => {
      field("确认新密码").form?.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    await flush();
    assert.equal(document.body.textContent?.includes("模拟校验通过"), false);
    assert.match(document.body.textContent ?? "", /iPhone 16/);
  } finally { await cleanup(); }
});

test("simulated success keeps the session list consistent and does not claim a real change", async () => {
  const cleanup = await mount();
  try {
    assert.match(document.body.textContent ?? "", /当前有 3 台设备/);
    await click(button("修改密码"));
    await fill({ 当前密码: "old-password", 新密码: "abcdefgh1!", 确认新密码: "abcdefgh1!" });
    assert.equal(button("更新密码").disabled, false);
    await click(button("更新密码"));
    const status = document.querySelector("[role='status']")?.textContent ?? "";
    assert.match(status, /模拟校验通过/);
    assert.match(status, /只保留当前设备/);
    assert.match(status, /真实密码和登录状态均未更改/);
    assert.doesNotMatch(status, /密码已更新|重新登录/);
    assert.match(document.body.textContent ?? "", /当前有 1 台设备/);
    assert.match(document.body.textContent ?? "", /MacBook Pro/);
    assert.equal(document.body.textContent?.includes("iPhone 16"), false);
    assert.equal(document.body.textContent?.includes("Windows · Edge"), false);
    assert.equal(button("退出其他设备").disabled, true);
  } finally { await cleanup(); }
});

test("other device sessions leave only through the session actions", async () => {
  const cleanup = await mount();
  try {
    const signOut = row("iPhone 16").querySelector("button");
    assert.ok(signOut);
    await click(signOut);
    assert.equal(document.body.textContent?.includes("iPhone 16"), false);
    assert.match(document.body.textContent ?? "", /Windows · Edge/);
    assert.match(document.body.textContent ?? "", /当前有 2 台设备/);
    await click(button("退出其他设备"));
    assert.match(document.body.textContent ?? "", /当前有 1 台设备/);
    assert.match(document.body.textContent ?? "", /MacBook Pro/);
    assert.equal(document.body.textContent?.includes("Windows · Edge"), false);
    assert.equal(button("退出其他设备").disabled, true);
  } finally { await cleanup(); }
});

test("generated keys stay labeled as a non-credential demo", async () => {
  const cleanup = await mount();
  try {
    await click(button("生成密钥"));
    assert.match(document.body.textContent ?? "", /演示密钥/);
    assert.match(document.body.textContent ?? "", /demo_not_secret/);
    assert.match(document.querySelector("[role='status']")?.textContent ?? "", /仅供本页展示/);
    assert.equal([...document.querySelectorAll("li")].some(node => node.textContent?.includes("演示密钥") && /zx_live_/.test(node.textContent ?? "")), false);
  } finally { await cleanup(); }
});

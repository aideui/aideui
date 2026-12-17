import assert from "node:assert/strict";
import { loadSettingsBlock } from "./settings-test-helper.mjs";
import test from "node:test";

const created = [];
const revoked = [];
const urlApi = URL;
urlApi.createObjectURL = blob => {
  const url = `blob:local/${created.length + 1}`;
  created.push({ url, blob });
  return url;
};
urlApi.revokeObjectURL = url => { revoked.push(url); };

const react = await import("react");
const { act, createElement } = react;
const { createRoot } = await import("react-dom/client");
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const { SettingsProfile, defaultProfileValue } = await loadSettingsBlock("profile");

const avatar = "/images/team/edward-allen.png";
let fetches = 0;
globalThis.fetch = () => { fetches += 1; throw new Error("profile save must stay local"); };

function imageFile(name) {
  return new File([Uint8Array.of(1, 2, 3)], name, { type: "image/png" });
}

async function mount() {
  const saved = [];
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  await act(async () => { root.render(createElement(SettingsProfile, { avatar, onSave: value => saved.push(value) })); });
  const button = name => [...host.querySelectorAll("button")].find(node => node.textContent.includes(name));
  const click = async name => act(async () => { button(name).click(); });
  const pick = async file => {
    const input = host.querySelector('input[type="file"]');
    const files = file ? { 0: file, length: 1, item: () => file } : { length: 0, item: () => null };
    Object.defineProperty(input, "files", { configurable: true, value: files });
    await act(async () => { input.dispatchEvent(new window.Event("change", { bubbles: true })); });
  };
  return {
    saved,
    button,
    click,
    pick,
    status: () => host.querySelector("[role=status]").textContent,
    image: () => host.querySelector("img"),
    alert: () => host.querySelector("[role=alert]"),
    name: () => host.querySelector("input[type=text], input:not([type])"),
    unmount: () => act(async () => { root.unmount(); host.remove(); }),
  };
}

test("changing only the avatar is dirty, save stays local, and undo restores the last save", async () => {
  const view = await mount();
  const mark = created.length;
  try {
    assert.equal(view.status(), "所有修改已保存");
    assert.equal(view.button("保存").disabled, true);
    assert.equal(view.image().getAttribute("src"), avatar);
    const first = imageFile("one.png");
    await view.pick(first);
    assert.equal(view.status(), "有未保存的修改");
    assert.equal(view.button("保存").disabled, false);
    assert.equal(view.image().getAttribute("src"), created.at(-1).url);
    assert.equal(created.at(-1).blob, first);
    assert.equal(view.name().value, defaultProfileValue.name);
    await view.click("保存");
    assert.equal(view.status(), "所有修改已保存");
    assert.equal(view.saved.length, 1);
    assert.deepEqual(view.saved[0], defaultProfileValue);
    assert.equal(Object.hasOwn(view.saved[0], "avatar"), false);
    assert.equal(view.image().getAttribute("src"), created[mark].url);
    const second = imageFile("two.png");
    await view.pick(second);
    assert.equal(view.image().getAttribute("src"), created.at(-1).url);
    assert.equal(revoked.filter(url => url === created[mark].url).length, 1);
    await view.click("撤销");
    assert.equal(view.status(), "所有修改已保存");
    assert.equal(view.image().getAttribute("src"), created.at(-1).url);
    assert.equal(created.at(-1).blob, first);
    assert.equal(revoked.includes(avatar), false);
    assert.equal(fetches, 0);
  } finally { await view.unmount(); }
});

test("removing the avatar is dirty and undo restores the previous saved photo", async () => {
  const view = await mount();
  try {
    await view.click("移除");
    assert.equal(view.image(), null);
    assert.equal(view.status(), "有未保存的修改");
    await view.click("撤销");
    assert.equal(view.image().getAttribute("src"), avatar);
    assert.equal(view.status(), "所有修改已保存");
    await view.click("移除");
    await view.click("保存");
    assert.equal(view.image(), null);
    assert.deepEqual(view.saved[0], defaultProfileValue);
    await act(async () => {
      const input = view.name();
      const value = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
      value.call(input, "李四");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
      input.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    assert.equal(view.name().value, "李四");
    await view.click("撤销");
    assert.equal(view.name().value, defaultProfileValue.name);
    assert.equal(view.image(), null);
    assert.equal(revoked.includes(avatar), false);
  } finally { await view.unmount(); }
});

test("an empty or non-image selection reports an error and keeps the current avatar", async () => {
  const view = await mount();
  const before = created.length;
  try {
    await view.pick(undefined);
    assert.equal(view.alert().textContent, "请选择有效的图片");
    assert.equal(view.image().getAttribute("src"), avatar);
    assert.equal(view.status(), "所有修改已保存");
    await view.pick(new File(["notes"], "notes.txt", { type: "text/plain" }));
    assert.equal(view.alert().textContent, "请选择有效的图片");
    assert.equal(created.length, before);
    const photo = imageFile("ok.png");
    await view.pick(photo);
    assert.equal(view.alert(), null);
    const current = view.image().getAttribute("src");
    await view.pick(new File([], "empty.png", { type: "image/png" }));
    assert.equal(view.alert().textContent, "请选择有效的图片");
    assert.equal(view.image().getAttribute("src"), current);
    assert.equal(view.status(), "有未保存的修改");
  } finally { await view.unmount(); }
});

test("preview object urls are revoked on replace, remove, and unmount", async () => {
  const view = await mount();
  const first = imageFile("a.png");
  const second = imageFile("b.png");
  await view.pick(first);
  const firstUrl = created.at(-1).url;
  await view.pick(second);
  const secondUrl = created.at(-1).url;
  assert.equal(revoked.filter(url => url === firstUrl).length, 1);
  await view.click("移除");
  assert.equal(revoked.filter(url => url === secondUrl).length, 1);
  assert.equal(view.image(), null);
  await view.unmount();
  assert.equal(revoked.filter(url => url === firstUrl).length, 1);
  assert.equal(revoked.filter(url => url === secondUrl).length, 1);
  assert.equal(revoked.includes(avatar), false);
  assert.equal(fetches, 0);
});

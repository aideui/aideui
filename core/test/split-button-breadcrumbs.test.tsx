import assert from "node:assert/strict";
import { act } from "react";
import { click, flush, press, setup } from "./helpers/dom";
import { SplitButton } from "../src/components/ui/split-button";
import { Breadcrumbs, getBreadcrumbSegments, type BreadcrumbItem } from "../src/components/ui/breadcrumbs";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const menuItems = () => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')];
const path = (count: number): BreadcrumbItem[] =>
  Array.from({ length: count }, (_, index) => (index === count - 1 ? { label: `L${index}` } : { label: `L${index}`, href: `/l${index}` }));
const shape = (items: BreadcrumbItem[], options?: Parameters<typeof getBreadcrumbSegments>[1]) =>
  getBreadcrumbSegments(items, options).map(segment => (segment.type === "item" ? segment.item.label : `…(${segment.items.map(item => item.label).join(",")})`));

test("SplitButton: main action and menu trigger are separate buttons", async () => {
  const env = setup(); const calls: string[] = [];
  try {
    await act(async () => env.root.render(
      <SplitButton motion="none" onClick={() => calls.push("save")} items={[
        { label: "另存为", description: "保存为新草稿", onSelect: () => calls.push("save-as") },
        { label: "保存并发布", disabled: true, onSelect: () => calls.push("publish") },
        { type: "divider" },
        { label: "丢弃更改", danger: true, onSelect: () => calls.push("discard") },
      ]}>保存</SplitButton>,
    ));
    const [main, trigger] = [...document.querySelectorAll<HTMLButtonElement>('[role="group"] > button')];
    assert.equal(main.textContent, "保存");
    assert.equal(trigger.getAttribute("aria-label"), "更多操作");
    assert.equal(trigger.getAttribute("aria-haspopup"), "menu");
    assert.equal(trigger.getAttribute("aria-expanded"), "false");

    await click(main);
    assert.deepEqual(calls, ["save"]);
    assert.equal(document.querySelector('[role="menu"]'), null);

    await click(trigger);
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.deepEqual(menuItems().map(item => item.textContent), ["另存为保存为新草稿", "保存并发布", "丢弃更改"]);
    assert.equal(menuItems()[1].getAttribute("aria-disabled"), "true");
    await click(menuItems()[1]);
    assert.deepEqual(calls, ["save"]);
    await click(menuItems()[2]);
    assert.deepEqual(calls, ["save", "discard"]);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

test("SplitButton: keyboard opens the menu and Escape closes it", async () => {
  const env = setup(); const calls: string[] = [];
  try {
    await act(async () => env.root.render(
      <SplitButton motion="none" items={[{ label: "另存为", onSelect: () => calls.push("save-as") }]}>保存</SplitButton>,
    ));
    const trigger = document.querySelector<HTMLButtonElement>('button[aria-label="更多操作"]')!;
    await act(async () => trigger.focus());
    await press(trigger, "ArrowDown");
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
    await press(menu, "Escape");
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

test("SplitButton: loading and disabled are separate for the main button and the menu", async () => {
  const env = setup(); let clicks = 0;
  try {
    await act(async () => env.root.render(
      <div>
        <SplitButton motion="none" loading onClick={() => clicks++} items={[{ label: "另存为" }]}>保存</SplitButton>
        <SplitButton motion="none" menuDisabled items={[{ label: "另存为" }]}>提交</SplitButton>
      </div>,
    ));
    const [loadingGroup, menuOffGroup] = [...document.querySelectorAll('[role="group"]')];
    const [busyMain, liveTrigger] = [...loadingGroup.querySelectorAll("button")];
    assert.equal(busyMain.getAttribute("aria-busy"), "true");
    await click(busyMain);
    assert.equal(clicks, 0);
    assert.equal(liveTrigger.disabled, false);
    await click(liveTrigger);
    assert.equal(liveTrigger.getAttribute("aria-expanded"), "true");

    const [enabledMain, offTrigger] = [...menuOffGroup.querySelectorAll("button")];
    assert.equal(enabledMain.disabled, false);
    assert.equal(offTrigger.disabled, true);
  } finally { await env.cleanup(); }
});

test("getBreadcrumbSegments folds only when it hides something", () => {
  assert.deepEqual(shape(path(4)), ["L0", "L1", "L2", "L3"]);
  assert.deepEqual(shape(path(4), { maxItems: 4 }), ["L0", "L1", "L2", "L3"]);
  assert.deepEqual(shape(path(6), { maxItems: 4 }), ["L0", "…(L1,L2,L3,L4)", "L5"]);
  assert.deepEqual(shape(path(6), { maxItems: 4, itemsBeforeCollapse: 2, itemsAfterCollapse: 2 }), ["L0", "L1", "…(L2,L3)", "L4", "L5"]);
  assert.deepEqual(shape(path(4), { maxItems: 2, itemsBeforeCollapse: 2, itemsAfterCollapse: 2 }), ["L0", "L1", "L2", "L3"]);
  assert.deepEqual(shape(path(5), { maxItems: 2, itemsBeforeCollapse: 0, itemsAfterCollapse: 0 }), ["…(L0,L1,L2,L3)", "L4"]);
});

test("getBreadcrumbSegments: maxItems is a threshold (MUI semantics), not a visible cap", () => {
  // 4 items over maxItems=2 still shows before(1) + … + after(1).
  assert.deepEqual(shape(path(4), { maxItems: 2 }), ["L0", "…(L1,L2)", "L3"]);
});

test("getBreadcrumbSegments normalizes invalid numbers and always keeps the current page", () => {
  const last = (options: Parameters<typeof getBreadcrumbSegments>[1]) => shape(path(6), options).at(-1);
  for (const value of [NaN, Infinity, -Infinity, -3, 0, 0.4]) {
    assert.equal(last({ maxItems: 3, itemsAfterCollapse: value }), "L5", `itemsAfterCollapse=${value}`);
    assert.equal(last({ maxItems: 3, itemsBeforeCollapse: value }), "L5", `itemsBeforeCollapse=${value}`);
    assert.equal(last({ maxItems: value }), "L5", `maxItems=${value}`);
  }
  assert.deepEqual(shape(path(6), { maxItems: 3, itemsAfterCollapse: NaN }), ["L0", "…(L1,L2,L3,L4)", "L5"]);
  assert.deepEqual(shape(path(6), { maxItems: 3, itemsBeforeCollapse: -2 }), ["…(L0,L1,L2,L3,L4)", "L5"]);
  assert.deepEqual(shape(path(6), { maxItems: 3.9, itemsBeforeCollapse: 1.8, itemsAfterCollapse: 2.2 }), ["L0", "…(L1,L2,L3)", "L4", "L5"]);
  assert.deepEqual(shape(path(6), { maxItems: NaN }), ["L0", "L1", "L2", "L3", "L4", "L5"]);
  assert.deepEqual(shape(path(6), { maxItems: Infinity }), ["L0", "L1", "L2", "L3", "L4", "L5"]);
  assert.deepEqual(shape(path(3), { maxItems: -1 }), ["L0", "…(L1)", "L2"]);
});

test("Breadcrumbs without maxItems renders every item as before", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<Breadcrumbs items={path(6)} />));
    const nav = document.querySelector('nav[aria-label="面包屑导航"]')!;
    assert.equal(nav.querySelectorAll("a").length, 5);
    assert.equal(nav.querySelector('[aria-current="page"]')?.textContent, "L5");
    assert.equal(nav.querySelector('button[aria-label="显示更多路径"]'), null);
  } finally { await env.cleanup(); }
});

test("Breadcrumbs collapses the middle into a keyboard-reachable menu", async () => {
  const env = setup(); const picked: string[] = [];
  try {
    const items: BreadcrumbItem[] = [
      { label: "首页", href: "/" },
      { label: "组织", onClick: () => picked.push("组织") },
      { label: "项目", href: "/projects" },
      { label: "仓库", href: "/repo" },
      { label: "设置" },
    ];
    await act(async () => env.root.render(<Breadcrumbs maxItems={3} items={items} />));
    const nav = document.querySelector("nav")!;
    assert.deepEqual([...nav.querySelectorAll("a")].map(link => link.textContent), ["首页"]);
    assert.equal(nav.querySelector('[aria-current="page"]')?.textContent, "设置");
    const more = nav.querySelector<HTMLButtonElement>('button[aria-label="显示更多路径"]')!;
    assert.equal(more.getAttribute("aria-haspopup"), "menu");

    await act(async () => more.focus());
    // jsdom does not turn Enter into a click; ArrowDown is the menu trigger's own keyboard path.
    await press(more, "ArrowDown");
    await flush();
    assert.equal(more.getAttribute("aria-expanded"), "true");
    assert.deepEqual(menuItems().map(item => item.textContent), ["组织", "项目", "仓库"]);
    assert.equal(menuItems()[1].getAttribute("href"), "/projects");
    await click(menuItems()[0]);
    assert.deepEqual(picked, ["组织"]);
    assert.equal(more.getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

test("Breadcrumbs folded menu: plain-text item disabled, href item is a link, Escape returns focus to the ellipsis", async () => {
  const env = setup();
  try {
    const items: BreadcrumbItem[] = [
      { label: "首页", href: "/" },
      { label: "归档" },
      { label: "项目", href: "/projects" },
      { label: "设置" },
    ];
    await act(async () => env.root.render(<Breadcrumbs maxItems={2} items={items} />));
    const nav = document.querySelector("nav")!;
    const separators = [...nav.querySelectorAll("span")].filter(span => span.textContent === "/");
    assert.equal(separators.length, 2);
    assert.ok(separators.every(span => span.getAttribute("aria-hidden") === "true"));
    const more = nav.querySelector<HTMLButtonElement>('button[aria-label="显示更多路径"]')!;
    await act(async () => more.focus());
    await press(more, "ArrowDown");
    const [plain, linked] = menuItems();
    assert.equal(plain.textContent, "归档");
    assert.equal(plain.getAttribute("aria-disabled"), "true");
    assert.equal(linked.tagName, "A");
    assert.equal(linked.getAttribute("href"), "/projects");

    await press(document.querySelector<HTMLElement>('[role="menu"]')!, "Escape");
    assert.equal(more.getAttribute("aria-expanded"), "false");
    assert.equal(document.activeElement, more);

    await press(more, "ArrowDown");
    const link = menuItems()[1];
    link.addEventListener("click", event => event.preventDefault());
    await click(link);
    assert.equal(more.getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

test("SplitButton forwards native attributes to the main button", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(
      <SplitButton motion="none" aria-label="保存草稿" name="intent" value="save" form="editor" items={[{ label: "另存为" }]}>保存</SplitButton>,
    ));
    const [main, trigger] = [...document.querySelectorAll<HTMLButtonElement>('[role="group"] > button')];
    assert.equal(main.getAttribute("aria-label"), "保存草稿");
    assert.equal(main.getAttribute("name"), "intent");
    assert.equal(main.getAttribute("value"), "save");
    assert.equal(main.getAttribute("form"), "editor");
    assert.equal(trigger.getAttribute("aria-label"), "更多操作");
    assert.equal(trigger.getAttribute("data-motion"), "none");
  } finally { await env.cleanup(); }
});

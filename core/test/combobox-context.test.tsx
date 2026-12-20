import assert from "node:assert/strict";
import { act, useState } from "react";
import { Combobox, ContextMenu, type ComboboxOption } from "../src";
import { flush, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

test("combobox groups filtered choices and creates a multi-select value once", async t => {
  const env = setup();
  t.after(env.cleanup);
  const created: string[] = [];
  function Demo() {
    const [items, update] = useState<ComboboxOption[]>([
      { value: "a", label: "Alice", group: "Design" },
      { value: "b", label: "Ali", group: "Design" },
      { value: "c", label: "Carl", group: "Product" },
    ]);
    return <Combobox multiple motion="none" options={items} highlightMatches onCreate={label => {
      created.push(label);
      const item = { value: "d", label, group: "More", icon: <span>★</span> };
      update(prev => [...prev,item]);
      return item;
    }} />;
  }
  await act(async () => env.root.render(<Demo />));
  const input = document.querySelector<HTMLInputElement>("input[role=combobox]")!;
  await type(input, "ali");
  assert.equal(document.querySelectorAll("mark").length, 2);
  assert.equal(document.querySelectorAll("[role=option]").length, 2);
  assert.equal(document.querySelector("[role=listbox]")!.textContent!.split("Design").length, 2);
  await type(input, "Dana");
  await flush();
  await press(input, "Enter");
  assert.deepEqual(created, ["Dana"]);
  assert.ok(document.querySelector('[aria-label="移除 Dana"]'));
  await type(input, "dana");
  assert.doesNotMatch(document.body.textContent!, /创建 dana/);
});

test("keyboard context menu opens for Shift+F10 and closes with Escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<ContextMenu areaLabel="File" items={[{ label: "Open" }]} motion="none">File</ContextMenu>));
  const trigger = document.querySelector<HTMLElement>('[aria-label="File"]')!;
  trigger.focus();
  await act(async () => { trigger.dispatchEvent(new KeyboardEvent("keydown", { key: "F10", shiftKey: true, bubbles: true, cancelable: true })); });
  await flush();
  const item = document.querySelector('[role="menuitem"]')!;
  assert.equal(item.textContent, "Open");
  await press(item, "Escape");
  await flush();
  assert.equal(document.querySelector('[role="menu"]'), null);
});

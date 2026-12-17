import assert from "node:assert/strict";
import { act } from "react";
import { TreeSelect } from "../src/components/ui/forms/tree-select";
import { Transfer } from "../src/components/ui/forms/transfer";
import { click, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const NODES = [
  { id: "rd", label: "研发", children: [{ id: "fe", label: "前端" }, { id: "be", label: "后端", disabled: true }] },
  { id: "lock", label: "锁定组", disabled: true, children: [{ id: "child", label: "子项" }] },
  { id: "ops", label: "运营" },
];
const byLabel = (text: string) => document.querySelector<HTMLElement>(`[aria-label="${text}"]`);
const hidden = () => [...document.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map(input => input.value);

test("TreeSelect multiple: clear and remove keep locked values, including under a disabled parent", async () => {
  const env = setup(); const changes: string[][] = [];
  try {
    await act(async () => env.root.render(<TreeSelect label="部门" name="dept" multiple motion="none" nodes={NODES} defaultValue={["fe", "be", "child", "ops"]} onChange={ids => changes.push(ids)} />));
    await click(byLabel("移除 运营")!);
    assert.deepEqual(changes.at(-1)!.slice().sort(), ["be", "child", "fe"]);
    assert.equal(byLabel("移除 后端"), null, "locked tag has no ineffective remove button");
    await click(byLabel("清除")!);
    assert.deepEqual(changes.at(-1)!.slice().sort(), ["be", "child"]);
    assert.deepEqual(hidden().sort(), ["be", "child"]);
    assert.equal(byLabel("清除"), null, "nothing left to clear");
  } finally { await env.cleanup(); }
});

test("TreeSelect multiple: removing an enabled parent tag keeps its locked child", async () => {
  const env = setup(); const changes: string[][] = [];
  try {
    await act(async () => env.root.render(<TreeSelect label="部门" multiple motion="none" nodes={NODES} defaultValue={["rd", "fe", "be"]} onChange={ids => changes.push(ids)} />));
    await click(byLabel("移除 研发")!);
    assert.deepEqual(changes.at(-1), ["be"]);
  } finally { await env.cleanup(); }
});

test("Transfer: an item disabled after being checked is not moved", async () => {
  const env = setup(); const changes: string[][] = [];
  const items = (disabled: boolean) => [{ value: "a", label: "甲", disabled }, { value: "b", label: "乙" }];
  try {
    await act(async () => env.root.render(<Transfer motion="none" items={items(false)} onChange={value => changes.push(value)} />));
    const option = (label: string) => [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(node => node.textContent === label)!;
    await click(option("甲"));
    assert.equal(byLabel("移到已选")!.hasAttribute("disabled"), false);
    await act(async () => env.root.render(<Transfer motion="none" items={items(true)} onChange={value => changes.push(value)} />));
    assert.equal(byLabel("移到已选")!.hasAttribute("disabled"), true, "button reflects the latest disabled state");
    await click(byLabel("移到已选")!);
    assert.equal(changes.length, 0);
    await click(option("乙"));
    await click(byLabel("移到已选")!);
    assert.deepEqual(changes, [["b"]], "only the enabled item moves");
  } finally { await env.cleanup(); }
});

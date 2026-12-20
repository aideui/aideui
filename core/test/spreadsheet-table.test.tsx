import assert from "node:assert/strict";
import { act } from "react";
import { SpreadsheetTable } from "../src";
import { click, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

const cell = (id: string) => document.querySelector<HTMLButtonElement>('[data-sheet-cell="' + id + '"]')!;
const button = (label: string) => [...document.querySelectorAll("button")].find(el => el.textContent === label)!;
const input = () => document.querySelector<HTMLInputElement>('input[type="text"]')!;

test("spreadsheet pastes TSV as one edit, extends rows, clips extra columns and supports undo and redo", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: string[][][] = [];
  await act(async () => env.root.render(<SpreadsheetTable title="工具" headers={["工具","网站"]} defaultRows={[["A","a"]]} onChange={rows => changes.push(rows)} />));
  let clipboard = "B\tb\textra\r\nC\tc\r\n";
  async function transfer(name: string) {
    const event = new window.Event(name, { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: {
      getData: () => clipboard,
      setData: (_: string, value: string) => { clipboard = value; },
    }});
    await act(async () => { cell("0-0").dispatchEvent(event); });
  }
  await transfer("paste");
  assert.deepEqual(changes, [[["B","b"],["C","c"]]]);
  await transfer("copy");
  assert.equal(clipboard, "B\tb\nC\tc");
  await click(button("撤销"));
  assert.deepEqual(changes.at(-1), [["A","a"]]);
  await click(button("重做"));
  assert.equal(cell("1-1").textContent, "c");
  await click(cell("1-1"));
  await press(cell("1-1"), "Delete");
  assert.equal(cell("1-1").textContent, "—");
  await click(button("撤销"));
  await click(button("＋ 添加行"));
  assert.equal(button("重做").disabled, true);
  assert.equal(cell("2-0").textContent, "—");
});

test("spreadsheet Enter commits, Escape cancels, and Shift extends the keyboard range", async t => {
  const env = setup();
  t.after(env.cleanup);
  const original = [["A","a"]];
  await act(async () => env.root.render(<SpreadsheetTable title="工具" headers={["工具","网站"]} defaultRows={original} />));
  await press(cell("0-0"), "Enter");
  await type(input(), "B");
  await press(input(), "Escape");
  assert.equal(cell("0-0").textContent, "A");
  await press(cell("0-0"), "F2");
  await type(input(), "C");
  await press(input(), "Enter");
  assert.equal(cell("0-0").textContent, "C");
  assert.equal(original[0][0], "A");
  await act(async () => { cell("0-0").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", shiftKey: true, bubbles: true })); });
  await press(cell("0-1"), "Delete");
  assert.equal(cell("0-0").textContent, "—");
  assert.equal(cell("0-1").textContent, "—");
});

import assert from "node:assert/strict";
import { act, useState } from "react";
import { FilterMenu, HoverCard, Kbd } from "../src";
import { click, flush, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("filter keyboard skips collapsed groups and clear respects locked selections", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: string[][] = [];
  function Demo() {
    const [value, setValue] = useState(["fixed"]);
    return <FilterMenu value={value} groups={[
      { id: "a", label: "Stage", options: [{value:"fixed", label:"Locked", disabled:true}, {value:"new", label:"New"}] },
      { id: "b", label: "Region", options: [{value:"east", label:"East"}] },
    ]} onChange={next => { changes.push(next); setValue(next); }} />;
  }
  await act(async () => env.root.render(<Demo />));
  const [first, second] = document.querySelectorAll<HTMLButtonElement>("[aria-expanded]");
  const option = document.querySelector<HTMLElement>('[aria-label="New"]')!;
  await press(first, "ArrowDown");
  assert.equal(document.activeElement, option);
  await press(option, "Enter");
  assert.deepEqual(changes, [["fixed","new"]]);
  await press(option, "ArrowLeft");
  assert.equal(document.activeElement, first);
  await press(first, "ArrowLeft");
  await press(first, "ArrowDown");
  assert.equal(document.activeElement, second);
  await press(second, "ArrowRight");
  assert.equal(second.getAttribute("aria-expanded"), "true");
  await click(document.querySelector('[aria-label="移除 New"]')!);
  assert.deepEqual(changes.at(-1), ["fixed"]);
  await click(document.querySelector('[aria-label="East"]')!);
  await click([...document.querySelectorAll("button")].find(b => b.textContent === "全部清除")!);
  assert.deepEqual(changes.slice(-2), [["fixed","east"],["fixed"]]);
});

test("Kbd spells out modifiers, retains separate chips and supports a combined shortcut", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<><Kbd platform="mac" combined keys={["mod","⇧","A"]} /><Kbd platform="windows" keys={["mod","↵"]} /></>));
  assert.equal(document.querySelector('[aria-label="Command + Shift + A"]')?.textContent, "⌘⇧A");
  const windows = document.querySelector('[aria-label="Control + Enter"]')!;
  assert.deepEqual([...windows.querySelectorAll("kbd")].map(key => key.textContent), ["Ctrl", "↵"]);
});

test("hover preview opens on focus and Escape leaves the link intact", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<HoverCard delay={0} motion="none" trigger={<a href="#doc">Document</a>}><strong>Preview</strong></HoverCard>));
  const trigger = document.querySelector("a")!;
  await act(async () => trigger.focus());
  await flush();
  assert.equal(document.querySelector("strong")?.textContent, "Preview");
  await press(trigger, "Escape");
  assert.equal(trigger.getAttribute("href"), "#doc");
  assert.equal(document.querySelector("strong"), null);
});

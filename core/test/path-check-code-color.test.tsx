import assert from "node:assert/strict";
import { act } from "react";
import { AgentCodeBlock, Breadcrumbs, CheckboxWithLabel, ColorPopover } from "../src";
import { click, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

test("truncated paths retain full names and menu actions", async t => {
  const env = setup();
  t.after(env.cleanup);
  const label = "Run 4821: Summarise the support tickets and investigate the export timeout";
  let called = false;
  await act(async () => env.root.render(<Breadcrumbs maxItems={2} maxItemWidth={200} items={[
    { label: "Acme" }, { label: "Runs", onClick: () => { called = true; } }, { label },
  ]} />));
  const current = document.querySelector<HTMLElement>('[aria-current="page"]')!;
  assert.equal(current.style.maxWidth, "200px");
  assert.equal(current.title, label);
  assert.equal(current.textContent, label);
  await click(document.querySelector("nav button")!);
  await click(document.querySelector("[role=menuitem]")!);
  assert.ok(called);
});

test("checkbox errors and descriptions are linked to the checkbox, not its accessible name", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<CheckboxWithLabel label="Consent" description="Details" errorMessage="Required" card />));
  const checkbox = document.querySelector("[role=checkbox]")!;
  assert.equal(checkbox.getAttribute("aria-invalid"), "true");
  assert.equal(document.getElementById(checkbox.getAttribute("aria-labelledby")!)?.textContent, "Consent");
  assert.deepEqual(checkbox.getAttribute("aria-describedby")?.split(" ").map(id => document.getElementById(id)?.textContent), ["Details", "Required"]);
});

test("line highlights and optional numbering never enter the clipboard", async t => {
  const env = setup();
  t.after(env.cleanup);
  const lines = ["const key = 1;", "", "  return key;"];
  const writes: string[] = [];
  const descriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { writes.push(text); } } });
  t.after(() => {
    if (descriptor) Object.defineProperty(navigator, "clipboard", descriptor);
    else Reflect.deleteProperty(navigator, "clipboard");
  });
  for (const lineNumbers of [true, false]) {
    await act(async () => env.root.render(<AgentCodeBlock key={String(lineNumbers)} filename="a.ts" lines={lines}
      highlightLines={[2, 3, 0, 5]} lineNumbers={lineNumbers} />));
    assert.deepEqual([...document.querySelectorAll("[data-code-line][data-highlighted]")].map(row => row.getAttribute("data-code-line")), ["2", "3"]);
    assert.equal(document.querySelectorAll("pre [aria-hidden=true]").length, lineNumbers ? 3 : 0);
    await click(document.querySelector("button")!);
  }
  assert.deepEqual(writes, [lines.join("\n"), lines.join("\n")]);
});

test("color edits preview immediately and only valid changes commit on close", async t => {
  const env = setup();
  t.after(env.cleanup);
  const saved: string[] = [], preview: string[] = [];
  await act(async () => env.root.render(<ColorPopover label="Color" defaultValue="#abc" alpha
    onPreview={v => preview.push(v)} onChange={v => saved.push(v)} />));
  const trigger = document.querySelector("button")!;
  assert.equal(trigger.textContent, "#AABBCCFF");
  await click(trigger);
  const field = () => document.querySelector<HTMLInputElement>('[aria-label="十六进制或 RGB"]')!;
  for (const [input, expected] of [["#0f08", "#00FF0088"], ["#a4b39080", "#A4B39080"], ["rgb(32, 128, 255)", "#2080FFFF"]]) {
    await type(field(), input);
    assert.equal(preview.at(-1), expected);
    assert.equal(saved.length, 0);
  }
  await press(field(), "Escape");
  assert.deepEqual(saved, ["#2080FFFF"]);
  await click(trigger);
  await type(field(), "#abc");
  await type(field(), "rgb(256, 0, 0)");
  assert.equal(field().getAttribute("aria-invalid"), "true");
  await press(field(), "Escape");
  assert.deepEqual(saved, ["#2080FFFF"]);
  assert.equal(preview.at(-1), "#2080FFFF");
});

test("named color preset works without alpha", async t => {
  const env = setup();
  t.after(env.cleanup);
  const saved: string[] = [];
  await act(async () => env.root.render(<ColorPopover label="Agent" presets={[{ label: "Night", color: "#000" }]} onChange={v => saved.push(v)} />));
  const trigger = document.querySelector("button")!;
  await click(trigger);
  assert.equal(document.querySelectorAll("input[type=range]").length, 3);
  await click(document.querySelector('[aria-label="Night"]')!);
  await click(trigger);
  assert.deepEqual(saved, ["#000000"]);
});

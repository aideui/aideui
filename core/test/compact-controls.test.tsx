import assert from "node:assert/strict";
import { act } from "react";
import { Separator, Spinner, Toggle, TagInput, TextField } from "../src";
import { press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("labelled separator is one landmark, decorative lines and unlabelled spinners are silent", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<>
    <Separator label="Earlier" /><Separator decorative orientation="vertical" />
    <Spinner size={14} /><Spinner size={19} label="Waiting" />
  </>));
  assert.equal(document.querySelectorAll('[role=separator]:not([aria-hidden])').length, 1);
  assert.equal(document.querySelector('[role=separator]')?.getAttribute("aria-label"), "Earlier");
  assert.equal(document.querySelectorAll('[role=status]').length, 1);
  assert.equal(document.querySelector(".forge-spinner")?.getAttribute("width"), "14");
  assert.equal(document.querySelector(".forge-spinner")?.getAttribute("stroke"), "currentColor");
});

test("keyboard selection navigates and removes tags without eating a held Backspace", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<TagInput keyboardSelection pasteWhitespace defaultValue={["Q4 launch"]} />));
  const input = document.querySelector("input")!;
  const paste = new Event("paste", { bubbles: true, cancelable: true });
  Object.defineProperty(paste, "clipboardData", { value: { getData: () => "a b,c\nd d" } });
  await act(async () => { input.dispatchEvent(paste); });
  const selected = () => document.querySelector("[data-selected]")?.textContent;
  const count = () => document.querySelectorAll("button").length;
  assert.equal(count(), 5);
  await press(input, "Backspace");
  assert.equal(selected(), "d");
  await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Backspace", repeat: true, bubbles: true })); });
  assert.equal(count(), 5);
  await press(input, "ArrowLeft");
  assert.equal(selected(), "c");
  await press(input, "ArrowRight");
  await press(input, "Backspace");
  assert.equal(count(), 4);
  await press(input, "ArrowLeft");
  await press(input, "Escape");
  assert.equal(selected(), undefined);
  assert.ok(document.body.textContent?.includes("Q4 launch"));
});

test("compact fields keep their height and switches point to help text", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<>
    <TextField height={28} label="Name" />
    <span id="hint">Daily</span><Toggle descriptionId="hint" />
  </>));
  assert.ok(document.querySelector("input")?.closest('[style*="height: 28px"]'));
  assert.equal(document.querySelector("[role=switch]")?.getAttribute("aria-describedby"), "hint");
});

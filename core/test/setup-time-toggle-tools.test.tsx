import assert from "node:assert/strict";
import { act } from "react";
import { StepperForm, TimeCombobox, ToggleGroup, Tooltip, TooltipGroup } from "../src";
import { click, flush, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

test("setup validates inline, edits an earlier step and confirms only at review", async t => {
  const env = setup();
  t.after(env.cleanup);
  let valid = false;
  let completed = 0;
  await act(async () => env.root.render(<StepperForm motion="none" steps={[
    { id: "a", label: "A", title: "Name", content: <input />, validate: () => valid ? undefined : "Required" },
    { id: "b", label: "B", title: "Review", content: edit => <button type="button" id="edit" onClick={() => edit("a")}>Edit</button> },
  ]} onComplete={() => completed++} success="Ready" />));
  const submit = () => click(document.querySelector("button[type=submit]")!);
  await submit();
  assert.equal(document.querySelector("[role=alert]")?.textContent, "Required");
  valid = true;
  await submit();
  assert.equal(document.querySelector("h3")?.textContent, "Review");
  await click(document.getElementById("edit")!);
  assert.equal(document.querySelector("h3")?.textContent, "Name");
  await press(document.activeElement!, "Enter");
  assert.equal(document.querySelector("h3")?.textContent, "Review");
  assert.equal(completed, 0);
  await submit();
  assert.equal(completed, 1);
  assert.equal(document.querySelector("[role=status]")?.textContent, "Ready");
});

test("typed times support compact input, meridiem, dots, bounds and null", async t => {
  const env = setup();
  t.after(env.cleanup);
  const values: (string | null)[] = [];
  await act(async () => env.root.render(<TimeCombobox label="Time" name="time" max="22:00" locale="en" onChange={v => values.push(v)} />));
  const input = document.querySelector<HTMLInputElement>("input[role=combobox]")!;
  for (const [text, formatted] of [["930", "9:30 AM"], ["9:30 pm", "9:30 PM"], ["12:00 am", "12:00 AM"], ["12pm", "12:00 PM"], ["21.30", "9:30 PM"]]) {
    await type(input, text);
    await press(input, "Enter");
    assert.equal(input.value, formatted, text);
  }
  for (const text of ["22:01", "25:00", "09:60", "13:00 pm"]) {
    await type(input, text);
    await press(input, "Enter");
    assert.equal(input.getAttribute("aria-invalid"), "true", text);
    assert.equal(document.querySelector<HTMLInputElement>("input[name=time]")!.value, "21:30");
  }
  await type(input, "");
  await press(input, "Enter");
  assert.deepEqual(values, ["09:30", "21:30", "00:00", "12:00", "21:30", null]);
});

test("time list uses inclusive limits and quarter hours, selecting and clearing return canonical values", async t => {
  const env = setup();
  t.after(env.cleanup);
  const values: (string | null)[] = [];
  await act(async () => env.root.render(<TimeCombobox label="Time" min="08:15" max="08:45" onChange={v => values.push(v)} />));
  await click(document.querySelector('[aria-label="选择时间"]')!);
  const options = document.querySelectorAll("[role=option]");
  assert.deepEqual([...options].map(e => e.textContent), ["08:15", "08:30", "08:45"]);
  await click(options[2]);
  assert.deepEqual(values, ["08:45"]);
  await click(document.querySelector('[aria-label="清空时间"]')!);
  assert.deepEqual(values, ["08:45", null]);
});

test("chip group moves focus without selecting and can clear a single choice", async t => {
  const env = setup();
  t.after(env.cleanup);
  const values: (string | null)[] = [];
  await act(async () => env.root.render(<ToggleGroup variant="chips" defaultValue="a" onChange={v => values.push(v)}
    options={[{ value: "a", label: "A" }, { value: "b", label: "B" }]} />));
  const [a, b] = document.querySelectorAll("button");
  await act(async () => a.focus());
  await press(a, "ArrowRight");
  assert.equal(document.activeElement === b, true);
  assert.deepEqual(values, []);
  await click(b);
  await click(b);
  assert.deepEqual(values, ["b", null]);
});

test("run filters keep multiple selections while focus moves in either direction", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: string[][] = [];
  await act(async () => env.root.render(<ToggleGroup multiple variant="chips" ariaLabel="运行状态"
    defaultValue={["pending"]} onChange={values => changes.push(values)}
    options={[{ value: "running", label: "运行中" }, { value: "pending", label: "待处理" }, { value: "done", label: "完成" }]} />));
  const [running, pending, done] = document.querySelectorAll("button");
  await act(async () => running.focus());
  await click(running);
  for (const [from, to] of [[running, pending], [pending, done]]) {
    await press(from, "ArrowRight");
    assert.equal(document.activeElement === to, true);
    assert.equal(changes.length, 1);
  }
  assert.equal(done.getAttribute("aria-pressed"), "false");
  await click(done);
  await press(done, "ArrowLeft");
  assert.equal(document.activeElement === pending, true);
  assert.equal(changes.length, 2);
  await click(pending);
  assert.deepEqual(changes.at(-1)?.slice().sort(), ["done", "running"]);
});

test("grouped shortcuts are linked on keyboard focus and dismissed by Escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<TooltipGroup delay={250} warmWindow={300}>
    <Tooltip content="Search" shortcut="⌘K" motion="none"><button>Find</button></Tooltip>
  </TooltipGroup>));
  const button = document.querySelector("button")!;
  await act(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true })); button.focus(); });
  await flush();
  const tip = document.querySelector("[role=tooltip]")!;
  assert.equal(tip.querySelector("kbd")?.textContent, "⌘K");
  assert.equal(button.getAttribute("aria-describedby"), tip.id);
  await press(button, "Escape");
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

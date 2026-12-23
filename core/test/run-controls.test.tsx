import assert from "node:assert/strict";
import { act } from "react";
import { RunControls } from "../src/components/ui/agent/composer-parts";
import { setup, type, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("RunControls allows steering, queueing, mode selection and a single stop via keyboard or button", async () => {
  const env = setup();
  const events: string[] = [];
  const render = (status: "running" | "stopping", progress: number) => act(async () => env.root.render(
    <RunControls status={status} locale="en" progress={progress} mode="act" onModeChange={mode => events.push(mode)}
      modeExtra={<span>Ask first</span>} onStop={() => events.push("stop")}
      onSteer={note => events.push("steer:" + note)} onQueue={note => events.push("queue:" + note)} />));
  try {
    await render("running", 34);
    const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.ariaLabel === label)!;
    const input = document.querySelector("input")!;
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "34");
    assert.match(document.body.textContent!, /Ask first/);
    assert.equal(button("Act").getAttribute("aria-pressed"), "true");
    await click(button("Chat"));
    await type(input, " now ");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true })); });
    assert.equal(input.value, " now ");
    await press(input, "Enter");
    await type(input, "later");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", altKey: true, bubbles: true })); });
    assert.equal(input.value, "");
    await type(input, "next");
    await click(button("Queue"));
    await press(input, "Escape");
    await click(button("Stop the run"));
    await render("stopping", 110);
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "100");
    assert.ok(input.disabled && button("Stop the run").disabled);
    await press(input, "Escape");
    assert.deepEqual(events, ["chat", "steer:now", "queue:later", "queue:next", "stop", "stop"]);
  } finally { await env.cleanup(); }
});

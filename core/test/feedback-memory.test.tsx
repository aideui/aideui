import assert from "node:assert/strict";
import { act } from "react";
import { FeedbackMemory, type FeedbackRule } from "../src/components/ui/agent/feedback-memory";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const feedback = ["name", "date", "name"].map((ruleId, i) => ({ id: String(i), ruleId, author: "A", text: "意见 " + i }));
const rules: FeedbackRule[] = [
  { id: "name", text: "直接称呼", category: "语气", uses: 41, state: "kept" },
  { id: "date", text: "不承诺退款日期", category: "退款", state: "pending" },
];
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;

test("selecting a rule marks every linked note and Escape clears the selection without deciding", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FeedbackMemory feedback={feedback} rules={rules} onDecide={() => assert.fail()} />));
    const rule = get("[data-rule=name] button");
    await click(rule);
    assert.equal(document.querySelectorAll("[data-feedback][aria-pressed=true]").length, 2);
    assert.match(get("[data-rule=name]").textContent!, /2 条反馈/);
    await click(get('[data-feedback="1"]'));
    assert.equal(rule.getAttribute("aria-pressed"), "false");
    assert.equal(get("[data-rule=date] button").getAttribute("aria-pressed"), "true");
    await press(get('[data-feedback="1"]'), "Escape");
    assert.equal(document.querySelector("[aria-pressed=true]"), null);
  } finally { await env.cleanup(); }
});

test("decisions remain controlled and restore focus before the action disappears", async () => {
  const env = setup();
  const calls: string[] = [];
  const render = (state: FeedbackRule["state"]) => act(async () => env.root.render(<FeedbackMemory
    feedback={feedback} rules={[rules[0], {...rules[1],state}]} onDecide={(id, action) => calls.push(id + ":" + action)} />));
  try {
    await render("pending");
    await click(get("[role=group] button:last-child"));
    assert.deepEqual(calls, ["date:forgotten"]);
    assert.equal(document.activeElement, get("[data-rule=date] button"));
    await render("forgotten");
    assert.equal(document.querySelector("[role=group]"), null);
    assert.match(get("[data-rule=date]").textContent!, /已忽略/);
  } finally { await env.cleanup(); }
});

test("replay only counts corrections that have arrived and never decides on the host's behalf", async () => {
  const env = setup();
  try {
    const render = (learning: boolean) => act(async () => env.root.render(<FeedbackMemory feedback={[feedback[0],{ ...feedback[2], learning }]} rules={rules} onDecide={() => assert.fail()} />));
    await render(true);
    assert.equal(document.querySelectorAll("[data-feedback]").length, 2);
    assert.equal(document.querySelectorAll("svg g path").length, 1);
    assert.match(get("[data-rule=name]").textContent!, /1 条反馈/);
    assert.equal(get("section").dataset.learning, "true");
    await render(false);
    assert.equal(document.querySelectorAll("[data-feedback]").length, 2);
    assert.equal(document.querySelectorAll("svg g path").length, 2);
    assert.match(get("[data-rule=name]").textContent!, /2 条反馈/);
    assert.equal(get("section").dataset.learning, "false");
  } finally { await env.cleanup(); }
});

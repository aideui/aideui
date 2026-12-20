import assert from "node:assert/strict";
import { act } from "react";
import { CompactBreakdown, ConflictRadar, KpiChart, ModelUsage } from "../src";
import { sharePercentages } from "../src/components/ui/agent/agent-utils";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("periods reorder the same channels, recompute totals and handle zero", async t => {
  const env = setup();
  t.after(env.cleanup);
  const periods = [[1, 2], [5, 1], [0, 0]].map((values, index) => ({ label: String(index), items: values.map((value, i) => ({ id: String(i), label: ["A", "B"][i], value })) }));
  await act(async () => env.root.render(<CompactBreakdown title="Test" motion="none" periods={periods} />));
  const first = () => document.querySelector("li [title]")?.getAttribute("title");
  assert.equal(first(), "B");
  await click(document.querySelectorAll("button")[1]);
  assert.equal(first(), "A");
  assert.equal(document.querySelector('[role=status] .sr-only')?.textContent, "6");
  await click(document.querySelectorAll("button")[2]);
  assert.doesNotMatch(document.body.innerHTML, /NaN|Infinity/);
});

test("conflict choices must match current proposals and every pending agent must finish", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes = ["A", "B"].map(agent => ({ agent, summary: agent }));
  let choice = "";
  const results: Record<string, string>[] = [];
  const render = (agent: string, pending: string[] = []) => act(async () => env.root.render(
    <ConflictRadar title="test" agents={["A", "B"]} files={[{ path: "test", changes }]} pending={pending}
      choices={{ test: agent, old: "B" }} onChoose={(path, name) => { choice = path + name; }} onMerge={result => results.push(result)} />));
  await render("C");
  const merge = () => document.querySelector("button")!;
  assert.ok(merge().disabled);
  await click(document.querySelector("input")!);
  assert.equal(choice, "testA");
  await render("A", ["B"]);
  assert.ok(merge().disabled);
  await render("A");
  await click(merge());
  assert.deepEqual(results, [{ test: "A" }]);
});

test("KPI tooltip follows the selected date and tolerates incomplete series", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<KpiChart title="Test" dates={["Mon", "Tue"]} value={1}
    series={[{ label: "A", values: [-2, 3] }, { label: "B", values: [1] }]} />));
  const chart = document.querySelector("[role=slider]")!;
  await press(chart, "End");
  assert.equal(document.querySelector("[role=tooltip]")?.textContent, "TueA3B—");
  await press(chart, "ArrowLeft");
  assert.equal(chart.getAttribute("aria-valuenow"), "1");
  await press(chart, "Escape");
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

test("usage keyboard navigation, metrics and tasks share one selection", async t => {
  const env = setup();
  t.after(env.cleanup);
  const records = ["A", "B", "B"].map((provider, i) => ({ provider, model: "model" + i, task: "task" + i, tokens: 10, cost: i, requests: i + 1 }));
  await act(async () => env.root.render(<ModelUsage locale="en" title="Test" records={records} />));
  const buttons = document.querySelectorAll("button");
  await press(buttons[3], "ArrowRight");
  assert.equal(document.activeElement, buttons[4]);
  const status = () => document.querySelector("[role=status]")!.textContent!;
  assert.match(status(), /model2 · 10/);
  assert.doesNotMatch(status(), /task0/);
  await click(buttons[2]);
  assert.match(status(), /task140%task260%/);
  await press(buttons[4], "Escape");
  assert.match(status(), /All models · 6/);
});

test("shares total 100 even when independent rounding loses or adds a point", () => {
  assert.deepEqual(sharePercentages([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(sharePercentages([1, 1, 4]), [17, 17, 66]);
  assert.deepEqual(sharePercentages([0, 0]), [0, 0]);
});

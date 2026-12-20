import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DecisionTree, type DecisionNode } from "../src/components/ui/agent/decision-tree";
import { AgentRoadmap } from "../src/components/ui/agent/agent-roadmap";
import { DecisionLoop, DecisionTable, DecisionPipeline } from "../src/components/ui/agent/decision-playback";
import { PlanVsActual } from "../src/components/ui/agent/plan-vs-actual";
import { ReviewCenter } from "../src/components/ui/agent/review-center";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

async function key(target: string, key: string, extra: KeyboardEventInit = {}) {
  await act(async () => {
    document.querySelector(target)!.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, ...extra }));
  });
}

test("DecisionTree changes downstream choices and rejects cycles", async () => {
  const env = setup();
  const calls: string[][] = [];
  const nodes: DecisionNode[] = [
    { id: "first", question: "First", branches: [
      { id: "a", label: "A", consequence: "Continue", next: "second", recommended: true },
      { id: "b", label: "B", consequence: "Stop" },
    ] },
    { id: "second", question: "Second", branches: [{ id: "c", label: "C", consequence: "Finish", recommended: true }] },
  ];
  const host = document.getElementById("root")!;
  try {
    await act(async () => env.root.render(<DecisionTree nodes={nodes} onConfirm={path => calls.push(path)} />));
    await click(host.querySelector("button.forge-button")!);
    await key('[aria-label="First"]', "2");
    assert.equal(host.querySelector('[aria-label="Second"]'), null);
    await click(host.querySelector("button.forge-button")!);
    assert.deepEqual(calls, [["a","c"],["b"]]);
    nodes[0].branches[0].next = "first";
    const cyclic = renderToStaticMarkup(<DecisionTree nodes={nodes} onConfirm={() => undefined} />);
    assert.match(cyclic, /disabled=""/);
  } finally {
    await env.cleanup();
  }
});

test("PlanVsActual forecasts the longest dependency chain and shows both sides of a dependency", async () => {
  const env = setup();
  const host = document.getElementById("root")!;
  try {
    await act(async () => env.root.render(<PlanVsActual now={15000} steps={[
      { id: "a", label: "Read", duration: 10000, start: 0, end: 12000 },
      { id: "b", label: "Write", duration: 5000, dependsOn: ["a"], start: 12000 },
      { id: "c", label: "Test", duration: 4000, dependsOn: ["a"], start: 12000 },
      { id: "d", label: "Release", duration: 3000, dependsOn: ["b","c"] },
    ]} />));
    assert.match(host.textContent!, /延后 0:02/);
    assert.match(host.textContent!, /预计完成 0:20/);
    await click(host.querySelectorAll("button")[1]);
    assert.match(host.textContent!, /依赖 Read · 后续 Release/);
  } finally {
    await env.cleanup();
  }
});

test("ReviewCenter prioritizes risk, protects typing and asks for a rejection reason", async () => {
  const env = setup();
  const host = document.getElementById("root")!;
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<ReviewCenter reviewed={0} pending={[
      { id: "low", title: "Low", risk: "low", content: "Two" },
      { id: "high", title: "High", risk: "high", content: "One" },
    ]} onReview={result => calls.push(result)} onUndo={() => calls.push("undo")} />));
    await key('[aria-label="审核队列"]', "e");
    assert.equal(host.querySelector("textarea")!.value, "One");
    await key("textarea", "a");
    assert.equal(calls.length, 0);
    await key("textarea", "Enter", { metaKey: true });
    assert.deepEqual(calls.pop(), { id: "high", action: "approve", content: "One", reason: undefined });
    await key("textarea", "Escape");
    await key('[aria-label="审核队列"]', "s");
    await key('[aria-label="审核队列"]', "r");
    assert.equal(calls.length, 0);
    await click([...host.querySelectorAll("button")].find(button => button.textContent === "依据不足")!);
    assert.deepEqual(calls, [{ id: "low", action: "reject", content: "Two", reason: "依据不足" }]);
  } finally {
    await env.cleanup();
  }
});

test("AgentRoadmap connects cross-year forecasts, milestones and waiting tasks", async () => {
  const env = setup();
  const host = document.getElementById("root")!;
  try {
    await act(async () => env.root.render(<AgentRoadmap today="2026-12-30" tasks={[
      { id: "a", label: "提取", start: "2026-12-15", due: "2026-12-31", forecast: "2027-01-03", milestones: ["2026-12-26"], progress: 72 },
      { id: "b", label: "确认", start: "2027-01-04", due: "2027-01-04", progress: 0, dependsOn: ["a"], waitingFor: "复核" },
    ]} />));
    assert.match(host.textContent!, /\+3 天/);
    assert.match(host.textContent!, /等你确认 · 复核/);
    assert.match(host.textContent!, /前置任务 · 提取/);
    assert.equal(host.querySelectorAll("svg path").length, 1);
    const [first, second] = host.querySelectorAll("button");
    await act(async () => first.focus());
    assert.match(host.textContent!, /预计完成 1\/3/);
    assert.match(host.textContent!, /里程碑 · 12\/26/);
    assert.match(host.textContent!, /后续任务 · 确认/);
    await key('button[aria-pressed="true"]', "ArrowDown");
    assert.equal(document.activeElement, second);
    await key('button[aria-pressed="true"]', "ArrowUp");
    assert.equal(document.activeElement, first);
    await click(second);
    assert.equal(second.getAttribute("aria-pressed"), "true");
  } finally { await env.cleanup(); }
});

test("AgentRoadmap validates date bounds, percentages, dependencies and empty schedules", () => {
  const task = { id: "a", label: "Read", start: "2028-02-29", due: "2028-03-02", progress: 40 };
  const render = (tasks: React.ComponentProps<typeof AgentRoadmap>["tasks"]) =>
    renderToStaticMarkup(<AgentRoadmap today="2028-02-29" locale="en" tasks={tasks} />);
  assert.match(render([]), /No tasks scheduled/);
  assert.doesNotMatch(render([task]), /role="alert"/);
  for (const invalid of [{ start: "2027-02-29" }, { forecast: "2028-02-28" }, { progress: 101 }, { dependsOn: ["a"] }, { milestones: ["2028-04-01"] }]) {
    assert.match(render([{ ...task, ...invalid }]), /role="alert"/);
  }
  assert.match(render([task, task]), /role="alert"/);
});

async function advance(count = 1) {
  for (let i = 0; i < count; i++) {
    const next = Array.from(document.querySelectorAll("button")).find(button => button.textContent === "Next");
    assert.ok(next);
    await click(next);
  }
}

test("DecisionLoop routes at the threshold, requires every check and resets on policy changes", async () => {
  const env = setup();
  const host = document.getElementById("root")!;
  const render = (threshold: number, passed: boolean) => act(async () => env.root.render(
    <DecisionLoop event="Ticket" model="Classifier" locale="en" motion="none" threshold={threshold} review="Human" feedback="Survey"
      choices={[{ label: "A", score: 0.15, action: "Reply" }, { label: "B", score: 0.85, action: "Refund" }]} checks={[{ label: "Eligible", passed }]} />
  ));
  try {
    for (const [threshold, passed, outcome] of [[0.85, true, "Refund"], [0.9, true, "Human"], [0.85, false, "Human"]] as const) {
      await render(threshold, passed);
      const status = host.querySelector('[role="status"]')!;
      assert.equal(status.textContent, "");
      await advance(4);
      assert.equal(status.textContent, outcome);
      await advance();
      assert.match(status.textContent!, /Survey/);
      await click(host.querySelector("button")!);
      assert.equal(status.textContent, "");
    }
    await render(NaN, true);
    assert.ok(host.querySelector('[role="alert"]'));
  } finally { await env.cleanup(); }
});

test("DecisionPipeline carries values, sums per-run cost and clears the previous result", async () => {
  const env = setup();
  const host = document.getElementById("root")!;
  try {
    await act(async () => env.root.render(<DecisionPipeline locale="en" autoPlay={false} runs={["First", "Second"].map(input => ({
      input, result: "End " + input, calls: [
        { label: "Get", question: "What?", value: "Text", durationMs: 25, costUsd: 0.0002 },
        { label: "Check", question: "OK?", value: "Yes", durationMs: 30, costUsd: 0.0003 },
      ],
    }))} />));
    assert.doesNotMatch(host.textContent!, /End First/);
    await advance(2);
    assert.match(host.textContent!, /55 ms · \$0.00050/);
    assert.match(host.querySelector('[aria-current="step"]')!.textContent!, /Text.*Yes/);
    await advance();
    assert.match(host.textContent!, /End First/);
    await advance();
    assert.doesNotMatch(host.textContent!, /First/);
    assert.match(host.textContent!, /0 calls · 0 ms/);
    await advance(3);
    assert.match(host.textContent!, /End Second/);
  } finally { await env.cleanup(); }
});

test("DecisionTable stops at first match, supports open bounds, wildcard and no hit", async () => {
  const env = setup();
  const host = document.getElementById("root")!;
  try {
    for (const [value, outcome] of [[50, "#1 · Low"], [51, "#2 · Mid"], [500, "#2 · Mid"], [501, "No matching rule"]] as const) {
      await act(async () => env.root.render(<DecisionTable locale="en" motion="none" request="Order"
        inputs={[{ label: "Amount", value }, { label: "Tier", value: "Gold" }]} rules={[
          { conditions: [{ max: 50 }, null], output: "Low", next: "Pay" },
          { conditions: [{ min: 50, excludeMin: true, max: 500 }, ["Gold"]], output: "Mid", next: "Pay" },
          { conditions: [{ max: 500 }, null], output: "Other", next: "Review" },
        ]} />));
      await advance(value <= 50 ? 1 : value <= 500 ? 2 : 3);
      assert.ok(host.querySelector('[role="status"]')!.textContent!.startsWith(outcome));
      assert.equal(host.querySelector("button")!.textContent, "Replay");
    }
    await act(async () => env.root.render(<DecisionTable request="Bad" inputs={[{ label: "Amount", value: "50" }]}
      rules={[{ conditions: [{ min: 0 }], output: "Bad", next: "Bad" }]} />));
    assert.ok(host.querySelector('[role="alert"]'));
  } finally { await env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { CaseModel, type CaseStage } from "../src/components/ui/agent/case-model";
import { ExtractionReview } from "../src/components/ui/agent/extraction-review";
import { FlowBuilder, type BuilderStep } from "../src/components/ui/agent/flow-builder";
import { click, setup, type } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(el => el.textContent === label || el.getAttribute("aria-label") === label)!;

test("case milestones wait for planned optional work and unlock only the correct stage", async () => {
  const env = setup();
  try {
    const stages: CaseStage[] = [
      { title: "A", tasks: [{ id: "a", title: "Start", owner: "A" }, { id: "b", title: "Visit", owner: "B", optional: true }], milestone: { id: "m", title: "Assessed" } },
      { title: "B", tasks: [{ id: "c", title: "Review", owner: "C", requires: ["m"], manual: true }], milestone: { id: "end", title: "End" } },
    ];
    const calls: unknown[] = [];
    const render = (completed: string[], planned: string[]) => act(async () => env.root.render(<CaseModel stages={stages} completed={completed} planned={planned} onAction={(...args) => calls.push(args)} />));
    await render([], []);
    await click(button("加入计划"));
    await render(["a"], ["b"]);
    assert.equal(button("确认"), undefined);
    await click(button("完成"));
    await render(["a","b"], ["b"]);
    await click(button("确认"));
    assert.deepEqual(calls, [["b","plan"],["b","complete"],["c","complete"]]);
    await render(["a"], []);
    assert.equal(button("加入计划"), undefined);
    assert.ok(button("确认"));
  } finally { await env.cleanup(); }
});

test("review maps source fragments to scoped corrections and distinguishes original values", async () => {
  const env = setup();
  try {
    const calls: unknown[] = [];
    const fields = ["dog","cat"].map(id => ({id, label:id, value:"animal", quote:id, type:"text"}));
    await act(async () => env.root.render(<ExtractionReview documents={[{id:"A",title:"Doc",text:"dog and cat",fields}]} onReview={(...args) => calls.push(args)} />));
    assert.equal(document.querySelectorAll("path[pathLength]").length, 2);
    await click(button("cat"));
    await click(button("标记错误"));
    const input = document.querySelector("input")!;
    await type(input, "animal");
    assert.ok(button("保存更正").disabled);
    await type(input, "kitten");
    await click(button("保存更正"));
    await click(button("dog"));
    await click(button("原值正确"));
    assert.deepEqual(calls, [["A","cat","kitten"],["A","dog",null]]);
  } finally { await env.cleanup(); }
});

test("builder inserts into one path without mutating siblings and disables editing while running", async () => {
  const env = setup();
  try {
    const steps: BuilderStep[] = [{ id: "branch", title: "Branch", branches: [{name:"Yes",steps:[]},{name:"No",steps:[{id:"stop",title:"Exit"}]}] }];
    const updates: BuilderStep[][] = [];
    await act(async () => env.root.render(<FlowBuilder title="Test" trigger={{ id:"start",title:"Start" }} steps={steps} onChange={next => updates.push(next)} />));
    await click(button("添加步骤 · Exit"));
    await type(document.querySelector("input")!, "Check");
    await click(button("插入"));
    assert.deepEqual(updates[0][0].branches?.[1].steps.map(s => s.title), ["Check","Exit"]);
    assert.equal(steps[0].branches?.[1].steps.length, 1);
    assert.equal(updates[0][0].branches?.[0], steps[0].branches?.[0]);
    await click(button("No"));
    await click(button("试运行"));
    assert.ok(button("添加步骤 · Exit").disabled);
    await click(button("停止"));
    assert.ok(!button("添加步骤 · Exit").disabled);
  } finally { await env.cleanup(); }
});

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
    assert.equal(document.querySelector("[data-link-node=b] button")?.getAttribute("aria-label"), "Visit · B · 可选");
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
    assert.equal(document.querySelectorAll("path[pathLength]").length, 3);
    await click(button("cat"));
    assert.match(document.querySelector("aside")!.textContent!, /cat/);
    await click(button("标记错误"));
    const input = document.querySelector("input")!;
    await type(input, "animal");
    assert.ok(button("保存更正").disabled);
    await type(input, "discarded");
    await click(button("取消"));
    await click(button("标记错误"));
    const correction = document.querySelector("input")!;
    assert.equal(correction.value, "");
    await type(correction, "kitten");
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
    assert.equal(document.querySelectorAll("select option").length, 8);
    await click(button("取消"));
    assert.equal(document.activeElement, button("添加步骤 · Exit"));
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

test("case details keep missing documents blocked and allow planned work only once ready", async () => {
  const env = setup();
  const actions: string[] = [];
  const inspections: (string | undefined)[] = [];
  const stages = [{ title: "定损", tasks: [{ id: "price", title: "估价", owner: "专员", requires: ["proof"], manual: true }], milestone: { id: "end", title: "已估价" } }];
  const render = (received: boolean) => act(async () => env.root.render(<CaseModel stages={stages} completed={[]} planned={[]}
    documents={[{ id: "proof", label: "凭证", received }]} onInspect={id => inspections.push(id)} onAction={id => actions.push(id)} />));
  try {
    await render(false);
    await click(document.querySelector("[data-link-node=price] button")!);
    assert.equal(button("确认"), undefined);
    assert.match(document.querySelector('[role="dialog"]')!.textContent!, /凭证等待中/);
    await render(true);
    await click(button("确认"));
    assert.deepEqual(actions, ["price"]);
    assert.deepEqual(inspections, ["price", undefined]);
  } finally { await env.cleanup(); }
});

test("case static mode suppresses link motion and returns focus to the confirmed manual task", async () => {
  const env = setup();
  try {
    const calls:string[]=[];
    const stages:CaseStage[]=[{title:"复核", milestone:{id:"reviewed",title:"已复核"},tasks:[
      {id:"read",title:"核对凭证",owner:"核对助手"},
      {id:"review",title:"确认金额",owner:"专员",manual:true,requires:["read"]},
    ]}];
    await act(async()=>env.root.render(<CaseModel stages={stages} motion="none" planned={[]} completed={["read"]}
      onInspect={()=>{}} onAction={(id,action)=>calls.push(id+":"+action)}/>));
    assert.equal(document.querySelector("section")?.dataset.motion,"none");
    assert.equal(document.querySelector("animate, animateMotion, .forge-text-shimmer"),null);
    const trigger=document.querySelector<HTMLButtonElement>("[data-link-node=review] button")!;
    await click(trigger);
    await click(button("确认"));
    assert.deepEqual(calls,["review:complete"]);
    assert.equal(document.activeElement,trigger);
  } finally { await env.cleanup(); }
});

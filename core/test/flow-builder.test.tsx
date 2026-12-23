import assert from "node:assert/strict";
import { act } from "react";
import { FlowBuilder, type BuilderStep } from "../src/components/ui/agent/flow-builder";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const trigger = { id: "start", title: "注册" };

test("FlowBuilder offers seven step templates, cancels to its source and adds a fork", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: BuilderStep[][] = [];
  await act(async () => env.root.render(<FlowBuilder title="试用" trigger={trigger} steps={[]} onChange={steps => changes.push(steps)}/>));
  const plus = () => document.querySelector<HTMLButtonElement>('[data-slot="root-0"]')!;
  await click(plus());
  const presets = document.querySelectorAll("[data-flow-template]");
  assert.equal(presets.length, 7);
  assert.equal(document.activeElement, presets[0]);
  await press(presets[0], "ArrowUp");
  assert.equal(document.activeElement, presets[6]);
  await press(presets[6], "Escape");
  assert.equal(document.activeElement, plus());
  assert.equal(changes.length, 0);
  await click(plus());
  await click(document.querySelector('[data-flow-template="condition"]')!);
  assert.equal(changes.length, 1);
  assert.equal(changes[0][0].title, "条件分支");
  assert.deepEqual(changes[0][0].branches, [{name:"满足",steps:[]},{name:"不满足",steps:[]}]);
});

test("FlowBuilder runs the configured path, reports completion and keeps skipped steps idle", async t => {
  const env = setup();
  t.after(env.cleanup);
  const steps: BuilderStep[] = [{id:"size",title:"团队规模",branches:[
    { name:"企业", steps:[{id:"deal",title:"商机"}] },
    { name:"自助", steps:[{id:"welcome",title:"邮件"},{id:"wait",title:"等待"},{id:"tips",title:"技巧"}] },
  ]}];
  const calls: string[] = [];
  await act(async () => env.root.render(<FlowBuilder title="试用" trigger={trigger} steps={[{id:"research",title:"调研"},...steps]}
    defaultChoices={{size:1}} defaultCompleted onTestStep={step => calls.push(step.id)}/>));
  assert.ok(document.querySelector('[data-flow-builder="passed"]'));
  assert.equal(calls.length, 0);
  const selected = document.querySelector('[aria-pressed="true"]')!;
  assert.equal(selected.textContent, "自助");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  await act(async () => document.querySelector<HTMLButtonElement>("header button")!.click());
  for (let i = 0; i < 6; i++) await act(async () => { t.mock.timers.tick(1000); });
  assert.deepEqual(calls, ["start","research","size","welcome","wait","tips"]);
  assert.ok(document.querySelector('[data-flow-builder="passed"]'));
  assert.equal(document.querySelector('[data-link-node="deal"]')?.getAttribute("data-state"), "skipped");
  assert.equal(document.querySelector('[data-link-node="welcome"]')?.getAttribute("data-state"), "passed");
  assert.match(document.querySelector('[role="status"]')!.textContent!, /6 步/);
});

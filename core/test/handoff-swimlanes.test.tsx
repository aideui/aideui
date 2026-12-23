import assert from "node:assert/strict";
import { act } from "react";
import { HandoffSwimlanes, type HandoffStep } from "../src/components/ui/agent/handoff-swimlanes";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const lanes = ["You","Planner","Coder","Writer","Reviewer","Vercel"].map(name => ({ id:name, name, role:name+" role" }));
const steps: HandoffStep[] = [
  {id:"plan",label:"Plan",lane:"Planner",column:0,state:"done"},
  {id:"code",label:"Code",lane:"Coder",column:1,state:"done",after:["plan"]},
  {id:"write",label:"Write",lane:"Writer",column:1,state:"done",after:["plan"]},
  {id:"review",label:"Review",lane:"Reviewer",column:2,state:"done",after:["code"]},
  {id:"approve",label:"Approve deploy",lane:"You",column:3,approval:true,state:"running",after:["write","review"],description:"Ready to deploy."},
  {id:"deploy",label:"Deploy",lane:"Vercel",column:4,state:"pending",after:["approve"]},
];
const button = (selector:string) => document.querySelector<HTMLButtonElement>(selector)!;
const dialog = () => document.querySelector('[role="dialog"]')!;

test("Swimlane endpoint details include owner transfers and restore keyboard focus", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<HandoffSwimlanes title="Billing" endLabel="Shipped" lanes={lanes} steps={steps} motion="none" />));
  assert.equal(document.querySelectorAll("[data-lane]").length,6);
  assert.equal(document.querySelectorAll("[data-step]").length,6);
  assert.equal(document.querySelectorAll("[data-endpoint]").length,2);
  const owner = button('[data-lane="You"]');
  await click(owner);
  assert.match(dialog().textContent!,/任务1完成0接手3转交2/);
  await press(dialog(),"Escape");
  assert.equal(document.activeElement,owner);
  await click(button('[data-endpoint="start"]'));
  assert.match(dialog().textContent!,/Billing.*Planner/);
  await click(button('[data-endpoint="end"]'));
  assert.match(dialog().textContent!,/Shipped.*Vercel/);
  await click(button('[aria-label="关闭详情"]'));
  assert.equal(dialog(),null);
});

test("Swimlane approvals keep the same details open across updates and never decide for the host", async t => {
  const env = setup();
  t.after(env.cleanup);
  const decisions: [string,boolean][] = [];
  const render = (ready:boolean) => act(async () => env.root.render(<HandoffSwimlanes title="Billing" lanes={lanes}
    steps={steps.map(s => !ready && s.id === "review" ? {...s,state:"running"} : s)}
    onDecision={(id,ok) => decisions.push([id,ok])}/>));
  await render(false);
  const approval = button('[data-step="approve"]');
  await click(approval);
  assert.match(dialog().textContent!,/Ready to deploy.*Writer.*Reviewer.*Vercel/);
  assert.doesNotMatch(dialog().textContent!, /批准/);
  await render(true);
  assert.equal(decisions.length,0);
  assert.match(document.querySelector('[role="status"]')!.textContent!,/4 \/ 6.*待审批/);
  await click([...dialog().querySelectorAll("button")].find(b=>b.textContent==="批准")!);
  assert.deepEqual(decisions,[["approve",true]]);
  assert.equal(document.activeElement,approval);
});

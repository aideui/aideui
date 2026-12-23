import assert from "node:assert/strict";
import { act } from "react";
import { AgentOrgChart, type OrgPerson } from "../src/components/ui/agent/agent-org-chart";
import { click, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

const root: OrgPerson = {id:"ops", name:"Lena", role:"Ops",reports:[
  {id:"support",name:"Noah",role:"Support",agents:[
    {id:"triage",name:"Triage",status:"idle",model:"Auto"},
    {id:"refund",name:"Refund",status:"waiting",model:"Test",tools:["Stripe","Slack"],task:"Order #481",request:"Approve refund?"},
  ]},
]};
const card = (id:string) => document.querySelector<HTMLButtonElement>('[data-link-node="'+id+'"]')!;
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
const action = (label:string) => [...dialog().querySelectorAll("button")].find(b=>b.textContent?.includes(label))!;

test("org chart opens owned assistant details, accepts replies and restores focus",async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: unknown[] = [];
  await act(async () => env.root.render(<AgentOrgChart root={root} title="Operations" locale="en"
    onResolve={(id,text) => calls.push([id,text])}/>));
  await click(card("person-support"));
  assert.match(dialog().textContent!,/Reports toLena.*Owns 2 agents/);
  await click(action("Refund"));
  assert.match(dialog().textContent!,/OwnerNoah.*Order #481.*Approve refund.*Stripe.*Slack/);
  const input = dialog().querySelector("input")!;
  await type(input,"  Please check  ");
  await click(action("Reply"));
  assert.deepEqual(calls,[["refund","Please check"]]);
  await press(input,"Escape");
  assert.equal(dialog(),null);
  assert.equal(document.activeElement,card("agent-refund"));
});

test("org chart displays requests on the owner and updates approvals without changing unrelated assistants",async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  await act(async () => env.root.render(<AgentOrgChart root={root} title="Operations" locale="en" onResolve={id=>calls.push(id)} />));
  assert.match(card("person-support").textContent!,/Refund asks/);
  await click(card("agent-refund"));
  await click(action("Approve"));
  assert.deepEqual(calls,["refund"]);
  await press(action("Approve"),"Escape");
  await click(card("agent-triage"));
  assert.equal(dialog().querySelector("form"),null);
  assert.equal(action("Approve"),undefined);
});

test("static org chart keeps the waiting request without animating its indicator", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentOrgChart root={root} title="Operations" locale="en" motion="none" />));
  assert.match(card("agent-refund").getAttribute("aria-label")!, /Approve refund/);
  assert.equal(document.querySelector('[class*="before:animate-"]'), null);
});

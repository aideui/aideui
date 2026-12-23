import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentGroup, type AgentGroupProps } from "../src/components/ui/agent/agent-group";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(protocol + "test");
const props: AgentGroupProps = {
  lead:{name:"Aide"}, title:"发布定价",
  members:(["done","working","queued","error","working","queued"] as const).map((status,i)=>({id:String(i),name:"助手"+i,task:"任务"+i,status})),
  message:{from:"Aide", to:"助手1", text:"准备图表"},
};

test("AgentGroup folds on Escape and retains the trigger and task list", async () => {
  const env=setup();
  try {
    await act(async()=>env.root.render(<AgentGroup {...props}/>));
    const trigger=document.querySelector("button")!;
    trigger.focus();
    const card=document.getElementById(trigger.getAttribute("aria-controls")!)!;
    assert.equal(card.querySelectorAll("li").length,6);
    assert.equal(card.querySelector("[role=status]")?.textContent,"2 个进行中");
    assert.match(card.textContent!,/准备图表/);
    assert.match(card.textContent!,/失败/);
    await press(trigger,"Escape");
    assert.equal(trigger.getAttribute("aria-expanded"),"false");
    assert.equal(card.getAttribute("aria-hidden"),"true");
    assert.match(trigger.getAttribute("aria-label")!,/展开助手组/);
    assert.equal(document.activeElement,trigger);
    assert.match(document.body.textContent!,/\+3/);
    await click(trigger);
    assert.equal(trigger.getAttribute("aria-expanded"),"true");
    assert.equal(card.getAttribute("aria-hidden"),"false");
  } finally {await env.cleanup();}
});

test("AgentGroup controlled expansion awaits parent and tracks changed message", async()=>{
  const env=setup();
  const changes:boolean[]=[];
  try {
    await act(async()=>env.root.render(<AgentGroup {...props} expanded={false} onExpandedChange={v=>changes.push(v)}/>));
    const button=document.querySelector("button")!;
    await click(button);
    assert.deepEqual(changes,[true]);
    assert.equal(button.getAttribute("aria-expanded"),"false");
    await act(async()=>env.root.render(<AgentGroup {...props} expanded message={{from:"助手1",to:"Aide",text:"完成"}}/>));
    assert.equal(button.getAttribute("aria-expanded"),"true");
    assert.doesNotMatch(document.body.textContent!,/准备图表/);
  } finally {await env.cleanup();}
});

test("AgentGroup reduced motion and empty team render without motion classes",()=>{
  const html=renderToStaticMarkup(<AgentGroup {...props} motion="none" defaultExpanded={false}/>);
  assert.doesNotMatch(html,/animate-/);
  const empty=renderToStaticMarkup(<AgentGroup lead={props.lead} title="Pricing" members={[]} locale="en"/>);
  assert.match(empty,/Idle/);
  assert.match(empty,/Fold the group/);
});

test("AgentGroup names the panel and updates folded counts and failures without stealing focus", async () => {
  const env = setup();
  try {
    const members = Array.from({ length: 15 }, (_, i) => ({
      id: String(i), name: "审阅助手" + i, task: "复核报价", status: "done" as const,
    }));
    await act(async () => env.root.render(<AgentGroup {...props} members={members} motion="none" />));
    const trigger = document.querySelector("button")!;
    const group = document.querySelector('[role="group"]')!;
    assert.equal(document.getElementById(group.getAttribute("aria-labelledby")!)?.textContent, props.title);
    await act(async () => trigger.focus());
    await press(trigger, "Escape");
    assert.ok(group.hasAttribute("inert"));
    assert.match(trigger.getAttribute("aria-label")!, /15 个子助手.*已完成/);
    assert.match(document.body.textContent!, /\+12/);
    await act(async () => env.root.render(<AgentGroup {...props} members={[{ ...members[0], status: "error" }]} motion="none" />));
    assert.equal(document.activeElement, trigger);
    assert.match(trigger.getAttribute("aria-label")!, /1 个子助手.*有失败任务/);
    await click(trigger);
    assert.equal(group.hasAttribute("inert"), false);
    assert.equal(group.querySelector('[data-state="error"]')?.getAttribute("data-state"), "error");
  } finally { await env.cleanup(); }
});

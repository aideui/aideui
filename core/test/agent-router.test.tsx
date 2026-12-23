import assert from "node:assert/strict";
import { act } from "react";
import { AgentRouter, type AgentRouterProps } from "../src/components/ui/agent/agent-router";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const props:AgentRouterProps = {
  title:"Inbox",count:5,model:"Haiku",confidence:.48,destination:"tech",
  request:{id:"del",subject:"Delete account",sender:"Amy",body:"Delete my records."},
  history:[{id:"quote",subject:"Pricing",sender:"Kim",body:"300 seats",confidence:.92,destination:"sales",processing:true}],
  agents:["billing","tech","sales"].map(id=>({id,name:id,model:"Auto",queue:0,activity:"Idle"})),
};
const card = (id:string) => document.querySelector<HTMLButtonElement>('[data-route="'+id+'"]')!;

test("router keeps the last classification until the next request enters routing",async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (phase:AgentRouterProps["phase"]) => act(async () => env.root.render(<AgentRouter {...props} phase={phase} motion="none"/>));
  await render("queued");
  assert.match(card("router").textContent!,/92%.*Pricing/);
  assert.match(card("agent-sales").textContent!,/Pricing/);
  assert.equal(card("mail-quote"),null);
  await render("routing");
  assert.match(card("router").textContent!,/正在读取Delete account.*48%/);
  assert.equal(card("review").textContent,"人工复核");
  await render("review");
  assert.match(card("request").textContent!,/等待下一条/);
  assert.equal(card("review").textContent,"人工复核 1");
});

test("manual routing supersedes uncertain classification and inspection restores the correct tab stop",async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls:string[] = [];
  await act(async () => env.root.render(<AgentRouter {...props} phase="review" layout="columns"
    onReroute={(id,to)=>calls.push(id+":"+to)} />));
  await click(card("review"));
  await click([...document.querySelectorAll('[role="dialog"] button')].find(b=>b.textContent==="billing")!);
  assert.deepEqual(calls,["del:billing"]);
  assert.equal(document.activeElement,card("agent-billing"));
  await act(async () => env.root.render(<AgentRouter {...props} phase="review" assignedTo="billing"/>));
  assert.equal(document.querySelector("[aria-live]")?.textContent,"Delete account → billing");
  await click(card("agent-tech"));
  assert.equal(card("agent-tech").getAttribute("aria-expanded"),"true");
  await press(card("agent-tech"),"Escape");
  assert.equal(card("agent-tech").getAttribute("aria-expanded"),"false");
});

test("review placeholder is inert and only the opening route exposes an expanded dialog",async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentRouter {...props} phase="review"/>));
  assert.equal(card("request").disabled,true);
  assert.equal(card("request").getAttribute("aria-label"),null);
  assert.equal(card("router").tabIndex,0);
  await click(card("request"));
  assert.equal(document.querySelector('[role="dialog"]'),null);
  await press(card("review"),"Home");
  assert.equal(document.activeElement,card("router"));
  await act(async () => env.root.render(<AgentRouter {...props} phase="routing"/>));
  for (const id of ["request","router","review"]) {
    await click(card(id));
    assert.deepEqual([...document.querySelectorAll('[data-route][aria-expanded="true"]')],[card(id)]);
    await click(document.querySelector('[aria-label="关闭"]')!);
    assert.equal(document.activeElement,card(id));
  }
});

test("static routing keeps named queues, alert tags and keyboard focus without path animation", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentRouter {...props} motion="none" phase="routing"
    history={[{id:"api",subject:"服务异常",sender:"自动告警",body:"服务器不可用",destination:"tech",confidence:.88,tags:["故障","API"],alerts:["故障"]}]} />));
  assert.equal(document.querySelector("section")?.dataset.motion,"none");
  assert.equal(document.querySelector("animate, animateMotion"),null);
  assert.equal(document.querySelectorAll("ul[aria-label]").length,3);
  assert.match(card("mail-api").textContent!,/故障API/);
  await click(card("mail-api"));
  assert.match(document.querySelector('[role="dialog"]')!.textContent!,/服务器不可用/);
  await press(document.querySelector('[role="dialog"] button')!,"Escape");
  assert.equal(document.activeElement,card("mail-api"));
  assert.equal(document.querySelectorAll('[data-route][tabindex="0"]').length,1);
});

import assert from "node:assert/strict";
import { act } from "react";
import { AgentRouter } from "../src/components/ui/agent/agent-router";
import { AgentWorkbench } from "../src/components/ui/agent/agent-workbench";
import { CollaborationStream } from "../src/components/ui/agent/collaboration-stream";
import { click, press, setup, type as enter } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("router sends unknown or uncertain matches to review", async () => {
  const env = setup();
  try {
    for (const [confidence, destination, expected] of [[0.8,"a","Sales"], [0.79,"a","人工复核"], [1,"b","人工复核"], [NaN,"a","人工复核"]] as const) {
      await act(async () => env.root.render(<AgentRouter title="Inbox" count={1} model="Model" confidence={confidence} destination={destination}
        request={{ id: "m", subject: "Quote", sender: "Sam", body: "Pricing" }}
        agents={[{ id: "a", name: "Sales", model: "M", queue: 0, activity: "idle" }]} />));
      assert.equal(document.querySelector("[aria-live]")?.textContent, "Quote → " + expected);
    }
  } finally { await env.cleanup(); }
});

test("workbench clears active tool on completion", async () => {
  const env = setup();
  try {
    for (const complete of [false, true]) {
      await act(async () => env.root.render(<AgentWorkbench requester="A" assistant="B" prompt="Book" files={[]} complete={complete}
        steps={[{ label: "Book", toolId: "calendar" }]} tools={[{ id: "calendar", name: "Calendar", scope: "write", activity: "Book" }]} />));
      assert.equal(document.body.textContent!.includes("调用中"), !complete);
      assert.equal(document.querySelectorAll("[aria-current=step]").length, complete ? 0 : 1);
    }
  } finally { await env.cleanup(); }
});

test("stream filters both directions and trims addressed messages", async () => {
  const env = setup();
  try {
    const sent: [string, string, string?][] = [];
    await act(async () => env.root.render(<CollaborationStream members={["a","b","c"].map(id => ({ id, name: id }))}
      messages={["ab","ba","bc"].map(id => ({ id, from: id[0], to: id[1], body: id, time: "12:00" }))}
      onSend={(...args) => sent.push(args)} />));
    await click(document.querySelectorAll("button")[1]);
    assert.equal(document.querySelectorAll("article").length, 2);
    const select = document.querySelector("select")!;
    await act(async () => {
      select.value = "b";
      select.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    const input = document.querySelector("textarea")!;
    await enter(input, "   ");
    const send = document.querySelector<HTMLButtonElement>("form button")!;
    assert.ok(send.disabled);
    await enter(input, "  hi  ");
    await click(send);
    assert.deepEqual(sent, [["b","hi"]]);
    assert.equal(input.value, "");
  } finally { await env.cleanup(); }
});

test("router keyboard visits history, reroutes and returns to its single tab stop",async()=>{
  const env=setup();
  try {
    const calls:string[][]=[];
    await act(async()=>env.root.render(<AgentRouter title="Support" count={1} model="Model" confidence={.4} destination="a"
      request={{id:"m",subject:"New",sender:"Sam",body:"Question"}}
      history={[{id:"x",subject:"Old",sender:"Amy",body:"Review",destination:"a",confidence:.9}]}
      agents={[{id:"a",name:"Tech",model:"M",queue:1,activity:"Old"},{id:"b",name:"Sales",model:"N",queue:0,activity:"idle"}]}
      onReroute={(id,to)=>calls.push([id,to])}/>));
    const node=(id:string)=>document.querySelector<HTMLButtonElement>('[data-route="'+id+'"]')!;
    assert.equal(document.querySelectorAll('[data-route][tabindex="0"]').length,1);
    await press(node("request"),"End");
    assert.ok(document.activeElement===node("agent-b"));
    await press(node("agent-b"),"ArrowUp");
    assert.ok(document.activeElement===node("mail-x"));
    await click(node("mail-x"));
    await click(document.querySelector<HTMLButtonElement>('[role="dialog"] button[aria-pressed="false"]')!);
    assert.deepEqual(calls,[["x","b"]]);
    assert.ok(document.activeElement===node("agent-b"));
    await click(node("request"));
    await press(document.querySelector('[role="dialog"] button')!,"Escape");
    assert.ok(!document.querySelector('[role="dialog"]'));
  } finally {await env.cleanup();}
});

test("workbench limits live history and groups extra tools", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentWorkbench requester="A" assistant="B" prompt="Book" files={[]}
      tools={Array.from({length:6},(_,i)=>({id:String(i),name:"tool"+i,activity:"last",scope:"read"}))}
      steps={Array.from({length:5},(_,i)=>({label:"stage"+i,toolId:String(i)}))}/>));
    assert.equal(document.querySelectorAll("ol li").length,3);
    assert.equal(document.querySelector("[aria-current=step]")!.textContent!.includes("stage4"),true);
    assert.match(document.body.textContent!,/\+3 更多工具/);
  } finally { await env.cleanup(); }
});

test("stream offers keyboard mentions, message details and replies without leaking a reply to another member", async () => {
  const env = setup();
  const sent: [string, string, string?][] = [];
  try {
    await act(async () => env.root.render(<CollaborationStream members={["me","Ada","Ben"].map(id => ({ id, name: id }))}
      messages={[{ id: "price", from: "Ada", to: "me", body: "Plans", time: "10:00", details: "Per seat" }]}
      broadcast="all" onSend={(...args) => sent.push(args)} />));
    const input = document.querySelector("textarea")!;
    await press(document.querySelector("article")!, "Enter");
    assert.match(document.body.textContent!, /Per seat/);
    await click(document.querySelector("article button")!);
    await enter(input, "Confirm");
    await press(input, "Enter");
    await click(document.querySelector("article button")!);
    await enter(input, "@Be");
    assert.equal(document.querySelector('[role=option]')?.textContent, "Ben");
    await press(input, "Enter");
    await enter(input, "Hello");
    await press(input, "Enter");
    await enter(input, "@Missing");
    await press(input, "Enter");
    assert.match(document.body.textContent!, /未找到成员/);
    assert.deepEqual(sent, [["Ada", "Confirm", "price"], ["Ben", "Hello"]]);
  } finally { await env.cleanup(); }
});

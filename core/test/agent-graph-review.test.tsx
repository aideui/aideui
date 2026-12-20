import assert from "node:assert/strict";
import { act } from "react";
import { PetriNet, RepoMap, RewindBranches, RootCauseTree } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(label: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent === label || b.getAttribute("aria-label") === label);
  assert.ok(el, label);
  return el;
}

test("petri step requires all input multiplicities and emits a new marking", async t => {
  const env = setup();
  t.after(env.cleanup);
  let counts: number[] = [];
  const render = (tokens: number) => act(async () => env.root.render(<PetriNet title="Flow" paused onPauseChange={() => {}} onReset={() => {}}
    places={[{ id:"a", label:"A", column:0,row:0,tokens },{ id:"b",label:"B",column:2,row:0,tokens:0 }]}
    steps={[{ id:"s", label:"Review", agent:"Owner", column:1,row:0,inputs:["a","a"],outputs:["b"],human:true }]}
    onFire={(_, places) => { counts = places.map(p => p.tokens); }} />));
  await render(1);
  await click(button("Review"));
  assert.equal(button("批准").disabled,true);
  await render(2);
  await click(button("批准"));
  assert.deepEqual(counts,[0,1]);
});

test("repo treemap distributes area by line count and opens adjacent file details", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<RepoMap title="Files" files={[{ path:"a",lines:100 },{ path:"b",lines:300 }]} agents={[]} />));
  assert.equal(button("a").style.width,"25%");
  await press(button("a"),"ArrowRight");
  assert.equal(document.activeElement,button("b"));
  assert.match(document.querySelector("[role=status]")!.textContent!, /300/);
});

test("rewind retains ancestor prefixes but not discarded checkpoints", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<RewindBranches title="Try" now={9} duration={10} capacity={100} attempts={[
    { id:"a", name:"A", start:0, checkpoints:[{ id:"p", label:"P", at:1,tokens:10 },{ id:"q", label:"Q", at:3,tokens:20 }] },
    { id:"b", name:"B", start:4, from:{ attempt:"a",checkpoint:"p" }, checkpoints:[{ id:"r", label:"R",at:6,tokens:5 }] },
  ]} />));
  assert.match(document.querySelector("output")!.textContent!, /15 \/ 100.*20/);
  await click(button("B"));
  assert.equal(button("A").getAttribute("aria-pressed"),"true");
});

test("root cause navigation hides evidence while checking and highlights confirmed ancestry", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (done: boolean) => act(async () => env.root.render(<RootCauseTree title="Test"
    root={{ id:"a", label:"Failure",state:"failure",children:[{ id:"b",label:"Reason",state:done?"confirmed":"checking", evidence:"Evidence" }] }} />));
  await render(false);
  await press(button("Failure"),"ArrowDown");
  assert.equal(document.activeElement,button("Reason"));
  await click(button("Reason"));
  assert.doesNotMatch(document.body.textContent!,/Evidence/);
  await render(true);
  assert.match(document.body.textContent!,/Evidence/);
  assert.equal(document.querySelector("path")?.getAttribute("stroke-width"),"2");
});

test("an AND hypothesis needs every cause before highlighting the path", async t => {
  const env = setup();
  t.after(env.cleanup);
  for (const done of [false, true]) {
    await act(async () => env.root.render(<RootCauseTree title="Test" root={{
      id: "root", label: "Failure", state: "failure", operator: "OR", children: [{
        id: "pair", label: "Both", state: done ? "confirmed" : "checking", operator: "AND",
        children: [
          { id: "first", label: "First", state: "confirmed" },
          { id: "second", label: "Second", state: done ? "confirmed" : "checking" },
        ],
      }],
    }} />));
    assert.equal(document.body.textContent!.includes("已定位根因"), done);
    assert.equal(document.querySelectorAll('path[stroke-width="2"]').length, done ? 3 : 0);
  }
});

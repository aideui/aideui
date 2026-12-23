import assert from "node:assert/strict";
import { act } from "react";
import { AgentLanes, type LaneBlock } from "../src/components/ui/agent/agent-observe";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const lanes = [{id:"a",name:"Research"},{id:"b",name:"Write"}];
const minute = 60000;
const blocks: LaneBlock[] = [
  { id:"finished",laneId:"a",title:"Report",status:"done",start:0,end:10*minute },
  { id:"writing",laneId:"b",title:"Draft",status:"running",start:15*minute,fromId:"finished" },
  { id:"later",laneId:"a",title:"Future",status:"running",start:55*minute },
];
const button = (label:string) => [...document.querySelectorAll("button")].find(b => b.textContent?.includes(label));

test("lanes slide across a fixed interval and drop expired calls and their edges",async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (now:number) => act(async () => env.root.render(<AgentLanes lanes={lanes} blocks={blocks} now={now*minute} duration={30*minute}/>));
  await render(30);
  assert.equal(button("Draft")?.style.left,"50%");
  assert.equal(button("Future"),undefined);
  assert.match(document.body.textContent!,/最近 30分/);
  await render(35);
  assert.equal(button("Report")?.style.left,"0%");
  assert.ok(document.querySelector("path[stroke-dasharray]")?.getAttribute("d")?.startsWith("M166."));
  assert.match(document.body.textContent!,/−25分.*−5分/);
  await render(40);
  assert.equal(button("Report"),undefined);
  assert.equal(document.querySelector("path[stroke-dasharray]"),null);
  await render(48);
  assert.equal(button("Draft")?.style.left,"0%");
  assert.equal(button("Draft")?.style.width,"100%");
});

test("lanes expose descriptions and return focus after a decision during playback",async t => {
  const env = setup();
  t.after(env.cleanup);
  const seen:string[] = [];
  const render = (now:number) => act(async () => env.root.render(<AgentLanes lanes={lanes} blocks={[
    { id:"gate",laneId:"b",title:"Rotate",status:"waiting",description:"Reconnect in 30 seconds",start:18*minute },
  ]} now={now*minute} duration={30*minute} onDecision={(id,ok) => seen.push(id+ok)}/>));
  await render(31);
  await click(button("Rotate")!);
  await render(35);
  assert.match(document.querySelector('[role="dialog"]')?.textContent ?? "",/Reconnect/);
  assert.equal(document.activeElement,button("批准"));
  await press(button("批准")!,"Escape");
  assert.equal(document.activeElement,button("Rotate"));
  await click(button("Rotate")!);
  await click(button("驳回")!);
  assert.deepEqual(seen,["gatefalse"]);
  assert.equal(document.activeElement,button("Rotate"));
});

import assert from "node:assert/strict";
import { act } from "react";
import { AgentTree } from "../src/components/ui/agent/agent-observe";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("branch tree counts all hidden descendants and returns focus after a decision",async t=>{
  const env=setup();
  t.after(env.cleanup);
  const actions:string[]=[];
  await act(async()=>env.root.render(<AgentTree layout="tree" root={{id:"lead",name:"主管",status:"running",
    children:[{id:"team",name:"调研",status:"done",children:[{id:"copy",name:"文案",status:"waiting",cost:.25}]}]}}
    onAction={(agent,action)=>actions.push(agent.id+action)}/>));
  const fold=document.querySelector<HTMLButtonElement>('button[aria-label="折叠 主管"]')!;
  await click(fold);
  assert.match(fold.textContent!,/\+2/);
  assert.equal(document.querySelectorAll('[role="treeitem"]').length,1);
  const pending=document.querySelector<HTMLButtonElement>("header button")!;
  await click(pending);
  await press(document.activeElement! as HTMLElement,"Escape");
  assert.equal(document.activeElement,pending);
  await click(pending);
  await click(document.activeElement! as HTMLButtonElement);
  assert.deepEqual(actions,["copyapprove"]);
  assert.equal(document.activeElement,document.querySelector("h3"));
});

test("branch arrow keys follow visible descendants and static mode suppresses link animation",async t=>{
  const env=setup();
  t.after(env.cleanup);
  const changes:string[][]=[];
  await act(async()=>env.root.render(<AgentTree layout="tree" motion="none" defaultCollapsed={["data"]} onCollapsedChange={ids=>changes.push(ids)}
    root={{id:"root",name:"主管",status:"running",children:[
      {id:"data",name:"调研",status:"done",children:[{id:"sub",name:"采集",status:"done",cost:.19}]},
      {id:"dev",name:"开发",status:"running"},
    ]}}/>));
  const hit=(id:string)=>document.querySelector<HTMLButtonElement>('[data-link-node="'+id+'"] [data-branch-hit]')!;
  assert.equal(document.querySelector("animate, animateMotion, .forge-text-shimmer"),null);
  assert.match(document.querySelector("header")!.textContent!,/0\.19/);
  await press(hit("root"),"ArrowDown");
  assert.equal(document.activeElement,hit("data"));
  await press(hit("data"),"ArrowRight");
  await press(hit("data"),"ArrowRight");
  assert.equal(document.activeElement,hit("sub"));
  await press(hit("sub"),"ArrowLeft");
  assert.equal(document.activeElement,hit("data"));
  await press(hit("data"),"ArrowLeft");
  assert.equal(hit("sub"),null);
  await press(hit("data"),"End");
  assert.equal(document.activeElement,hit("dev"));
  await press(hit("dev"),"Home");
  assert.equal(document.activeElement,hit("root"));
  assert.deepEqual(changes,[[],["data"]]);
});

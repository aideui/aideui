import assert from "node:assert/strict";
import { act } from "react";
import { AgentTrail, type TrailStep } from "../src/components/ui/agent/agent-run";
import { click, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("trail keeps explicitly opened details on completion and reports both decisions", async t => {
  const env=setup();
  t.after(env.cleanup);
  const choices:boolean[]=[];
  const render=(status:TrailStep["status"])=>act(async()=>env.root.render(
    <AgentTrail title="结算" onDecision={(_,ok)=>choices.push(ok)} steps={[
      {id:"tests",title:"测试",status,substeps:[{id:"pass",title:"通过",detail:"214/214",status:"done"}]},
      {id:"pr",title:"发起请求",status:"waiting",waiting:<p>3 个文件</p>},
    ]}/>
  ));
  await render("running");
  const toggle=document.querySelector<HTMLButtonElement>("ol button")!;
  assert.equal(toggle.getAttribute("aria-expanded"),"true");
  await click(toggle);
  assert.equal(document.querySelector("ul"),null);
  await click(toggle);
  await render("done");
  assert.match(document.querySelector("ul")!.textContent!,/214\/214/);
  assert.match(document.querySelector("header")!.textContent!,/1\/2/);
  for (const label of ["拒绝","批准"]) {
    await click(document.querySelector<HTMLButtonElement>("[aria-haspopup=dialog]")!);
    await click(Array.from(document.querySelectorAll<HTMLButtonElement>("[role=dialog] button")).find(b=>b.textContent===label)!);
    assert.equal(document.querySelector("[role=dialog]"),null);
  }
  assert.deepEqual(choices,[false,true]);
});

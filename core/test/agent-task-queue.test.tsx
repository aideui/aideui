import assert from "node:assert/strict";
import { act, useState } from "react";
import { AgentTaskQueue } from "../src/components/ui/agent/agent-task-queue";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("queue returns focus after promoting, removing and collapsing jobs", async t => {
  const env = setup();
  t.after(env.cleanup);
  const [current,...jobs] = ["a","b","c"].map(id=>({id,title:id,description:"test",duration:12000}));
  function Host() {
    const [waiting, update] = useState(jobs);
    return <AgentTaskQueue agent="Support" motion="none" waiting={waiting} current={current} completedToday={7}
      onReorder={update} onRemove={id=>update(prev=>prev.filter(job=>job.id!==id))}/>;
  }
  await act(async()=>env.root.render(<Host/>));
  const find = (label:string)=>document.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  await click(find("展开队列"));
  assert.equal(document.activeElement,document.querySelector("header button"));
  assert.match(document.querySelector("ol")!.textContent!, /等待中 · #3/);
  const run = find("优先执行 c");
  await act(async()=>run.focus());
  await click(run);
  assert.deepEqual([...document.querySelectorAll("li")].map(el=>el.dataset.job),["a","c","b"]);
  assert.equal(document.activeElement,find("下移 c"));
  await click(find("移除 c"));
  assert.equal(document.activeElement,find("移除 b"));
  await press(find("移除 b"),"Escape");
  assert.equal(document.activeElement,document.querySelector("header button"));
  assert.equal(document.querySelector("header button")!.getAttribute("aria-expanded"),"false");
});

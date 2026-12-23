import assert from "node:assert/strict";
import { act } from "react";
import { AgentStateMachine } from "../src/components/ui/agent/agent-state-machine";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("state machine reports share of exits from the selected source and supports inspection without motion", async t => {
  const env = setup();
  t.after(env.cleanup);
  const opened: boolean[] = [];
  await act(async () => env.root.render(<AgentStateMachine title="Atlas" current="B"
    motion="none" lastTransition="ab" onInspectChange={value => opened.push(value)}
    states={["A", "B", "C"].map((id, column) => ({id, column, label:id, row:0, duration:2000, visits:1, failed:id==="B"}))}
    transitions={[
      {id:"ab", from:"A", to:"B", count:1, detail:"重试"},
      {id:"ac", from:"A", to:"C", count:2},
      {id:"ba", from:"B", to:"A", count:5},
      {id:"cb", from:"C", to:"B", count:0},
    ]}/>));
  assert.equal(document.querySelector("animateMotion"), null);
  assert.match(document.querySelector('[role="status"]')!.textContent!, /失败/);
  const trigger = document.querySelector<HTMLButtonElement>('button[aria-label="A → B · 1×"]')!;
  await click(trigger);
  const panel = document.querySelector('[role="dialog"]')!;
  assert.match(panel.textContent!, /重试.*出口占比33%/);
  await press(panel.querySelector("button")!, "Escape");
  assert.equal(document.activeElement, trigger);
  assert.deepEqual(opened, [true, false]);
  await click(document.querySelector<HTMLButtonElement>('button[aria-label="C → B · 0×"]')!);
  assert.match(document.querySelector('[role="dialog"]')!.textContent!, /出口占比—/);
});

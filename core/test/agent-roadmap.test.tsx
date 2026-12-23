import assert from "node:assert/strict";
import { act } from "react";
import { AgentRoadmap } from "../src/components/ui/agent/agent-roadmap";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("overlapping work uses a lower exit and keeps preview separate from the pinned inspector", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentRoadmap today="2026-06-09" tasks={[
    {id:"a",label:"财报",start:"2026-03-02",due:"2026-05-14",forecast:"2026-06-25",progress:78,activity:"核对更正报告"},
    {id:"b",label:"指标",start:"2026-06-01",due:"2026-07-30",forecast:"2026-08-06",progress:12,dependsOn:["a"]},
  ]}/>));
  assert.equal(Math.round(parseFloat(document.querySelector<HTMLElement>('[role="region"] > div')!.style.width)),1776);
  assert.match(document.querySelector("svg path")!.getAttribute("d")!,/^M[\d.]+ 128 V/);
  const [a,b] = document.querySelectorAll<HTMLButtonElement>("button");
  assert.match(a.getAttribute("aria-label")!,/已延期/);
  assert.match(b.getAttribute("aria-label")!,/有风险/);
  await act(async () => { a.dispatchEvent(new window.MouseEvent("click",{bubbles:true,detail:1})); });
  assert.equal(document.querySelector('[role="dialog"]'),null);
  await act(async () => a.focus());
  await press(a,"End");
  await act(async () => {document.querySelector('[role="region"]')!.dispatchEvent(new window.Event("scroll"));});
  assert.equal(b.getAttribute("aria-pressed"),"true");
  assert.equal(document.querySelector('[aria-live="polite"]')!.classList.contains("sr-only"),false);
  await click(a);
  const dialog = document.querySelector('[role="dialog"]')!;
  assert.equal(document.activeElement === dialog,true);
  assert.match(dialog.textContent!, /核对更正报告/);
  assert.match(dialog.textContent!, /后续任务 · 指标/);
  await press(dialog,"Tab");
  assert.equal(document.activeElement === dialog.querySelector("button"),true);
  await press(document.activeElement!,"Tab");
  assert.equal(document.activeElement === dialog.querySelector("summary"),true);
  await press(document.activeElement!,"ArrowDown");
  assert.equal(dialog.getAttribute("aria-label"),"指标");
  await press(dialog,"Escape");
  assert.equal(document.activeElement === b,true);
});

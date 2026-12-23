import assert from "node:assert/strict";
import { act } from "react";
import { JudgeBracket, type JudgeVerdict } from "../src/components/ui/agent/judge-bracket";
import { setup, click, press } from "./helpers/dom";
import { test } from "./helpers/test";

const answers = ["A","B","C","D","E"].map(id => ({ id, name:id, answer:id+" reply" }));
const scores: JudgeVerdict[] = [
  { round:0, match:0, winner:"A", reason:"A wins", scores:[9,7] },
  { round:0, match:1, winner:"C", reason:"C wins", scores:[8,7] },
  { round:1, match:0, winner:"A", reason:"A wins again" },
  { round:2, match:0, winner:"E", reason:"E wins final" },
];
const get = (selector:string) => document.querySelector<HTMLElement>(selector)!;

test("bracket with two byes connects each slot to its feeder and only adopts a confirmed winner", async t => {
  const env = setup();
  t.after(env.cleanup);
  const used: string[] = [];
  const render = (count:number) => act(async () => env.root.render(
    <JudgeBracket title="评审" answers={answers} verdicts={scores.slice(0,count)} onUse={answer => used.push(answer.id)}/>));
  await render(3);
  const final = get('[data-match="2-0"]');
  assert.equal(final.style.top,"72px");
  assert.equal(final.style.height,"212px");
  assert.deepEqual([...final.querySelectorAll("[data-slot]")].map(el => el.getAttribute("data-slot")),["A","E"]);
  assert.doesNotMatch(get("[data-judge-detail]").textContent!, /采用/);
  await render(4);
  assert.deepEqual(used,[]);
  await click(get("[data-judge-detail] button:last-child:not([aria-label])"));
  assert.deepEqual(used,["E"]);
  await click(get('[aria-label="关闭"]'));
  assert.equal(document.activeElement,final);
  assert.equal(document.querySelector("[data-judge-detail]"),null);
});

test("bracket keeps a user-selected match when more verdicts arrive and supports keyboard navigation", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (count:number) => act(async () => env.root.render(
    <JudgeBracket title="评审" judging="Claude Opus" answers={answers} verdicts={scores.slice(0,count)} />));
  await render(0);
  assert.match(get("[data-judge-detail]").textContent!, /正在比较/);
  const first = get('[data-match="0-0"]');
  await click(first);
  await render(4);
  assert.equal(first.getAttribute("aria-pressed"),"true");
  assert.match(get("[data-judge-detail]").textContent!, /A wins/);
  await press(first,"End");
  assert.match(get("[data-judge-detail]").textContent!, /E wins final/);
  await press(document.activeElement!,"Home");
  assert.equal(document.activeElement,first);
});

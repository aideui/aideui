import assert from "node:assert/strict";
import { act } from "react";
import { ParallelAttempts, RateLimitPlanner, RerankList, RunTransit, type PlannedRun } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("attempts wait for scoring, exclude failures and allow a lower scored choice", async t => {
  const env = setup();
  t.after(env.cleanup);
  let chosen = "";
  const render = (progress: number) => act(async () => env.root.render(<ParallelAttempts task="task" locale="en"
    attempts={["a", "b", "c"].map((id, i) => ({ id, model: id, strategy: id, status: "test", cost: .2, progress, score: i, failed: i === 2 }))}
    onSelect={id => { chosen = id; }} />));
  await render(50);
  assert.equal(document.querySelector("button"), null);
  await render(100);
  assert.equal(document.querySelectorAll("button").length, 2);
  assert.match(document.querySelectorAll("li")[1].textContent!, /Best/);
  await click(document.querySelector("button")!);
  assert.equal(chosen, "a");
});

test("planner reduces overlapping peaks, preserves durations, and clamps keyboard edits", async t => {
  const env = setup();
  t.after(env.cleanup);
  let runs: PlannedRun[] = ["one", "two"].map(id => ({ id, start: 300, duration: 90, rate: 70, label: id }));
  let removed = "";
  const render = () => act(async () => env.root.render(<RateLimitPlanner forecastPercent={10} onRemove={id => { removed = id; }} runs={runs} locale="en" limit={100} onChange={next => { runs = next; }} />));
  await render();
  assert.match(document.body.textContent!, /Over limit.*140/);
  assert.match(document.body.textContent!, /Projected peak 154/);
  await click(document.querySelector<HTMLButtonElement>('button[aria-label="Remove run: two"]')!);
  assert.equal(removed, "two");
  await click(document.querySelector("button")!);
  await render();
  assert.match(document.body.textContent!, /Within limit.*70/);
  assert.equal(runs[1].duration, 90);
  const bar = document.querySelector("[role=slider]")!;
  await press(bar, "End");
  assert.equal(runs[0].start, 1350);
  await render();
  await press(bar, "ArrowRight");
  assert.equal(runs[0].start, 1350);
  await press(bar, "Home");
  assert.equal(runs[0].start, 0);
  await render();
  await click(document.querySelector("button")!);
  assert.equal(runs[0].start, 0, "no churn when peak cannot improve");
});

test("reranking uses only evaluated scores and navigates paused results in display order", async t => {
  const env = setup();
  t.after(env.cleanup);
  const chunks = ["first", "second", "third"].map((id, i) => ({ id, title: id, excerpt: id, similarity: .9 - i / 10, relevance: .1 + i / 10 }));
  const render = (evaluated: number) => act(async () => env.root.render(<RerankList query="query" chunks={chunks} keep={1} evaluated={evaluated} paused motion="none" />));
  await render(1);
  assert.match(document.querySelector("li")!.textContent!, /second/);
  const buttons = document.querySelectorAll("button");
  await press(buttons[0], "ArrowDown");
  assert.equal(document.activeElement, buttons[1]);
  assert.equal(buttons[1].getAttribute("aria-expanded"), "true");
  await render(3);
  assert.match(document.querySelector("li")!.textContent!, /third/);
  const first = document.querySelector("li button")!;
  await press(first, "Home");
  assert.match(first.textContent!, /0.70.*0.30/);
  await press(first, "Escape");
  assert.equal(first.getAttribute("aria-expanded"), "false");
});

test("transit preserves failed progress, stops the sweep and fills on completion", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (state: "running" | "completed" | "failed") => act(async () => env.root.render(
    <RunTransit from={{ name: "A" }} to={{ name: "B" }} title="test" progress={37} remaining={64} state={state} />));
  await render("running");
  assert.match(document.body.textContent!, /1:04/);
  assert.ok(document.querySelector(".forge-shimmer"));
  await render("failed");
  assert.equal(document.querySelector(".forge-shimmer"), null);
  assert.equal(document.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow"), "37");
  await render("completed");
  assert.equal(document.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow"), "100");
});

test("transit exposes the route, estimate and optional details without motion", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(
    <RunTransit title="Migration" locale="en" motion="none" href="/runs/1" progress={-1} remaining={785.3}
      from={{ name: "Postgres", region: "prod-eu-1" }} to={{ name: "Supabase", region: "eu-central-1" }} />));
  const bar = document.querySelector("[role=progressbar]")!;
  assert.equal(bar.getAttribute("aria-label"), "Postgres → Supabase");
  assert.equal(bar.getAttribute("aria-valuetext"), "ETA · 13:06 · 0%");
  assert.equal(document.querySelector("a")?.getAttribute("href"), "/runs/1");
  assert.equal(document.querySelector(".forge-shimmer"), null);
  assert.match(document.body.textContent!, /prod-eu-1.*eu-central-1/);
});

test("parallel attempts include failed cost and elapsed time but never rank invalid progress", async t=>{
  const env=setup();
  t.after(env.cleanup);
  await act(async()=>env.root.render(<ParallelAttempts locale="en" task="Build" onSelect={()=>{}} attempts={[
    {id:"wait",model:"A",status:"Wait",strategy:"One",score:100,cost:.4,progress:Infinity},
    {id:"fail",model:"B",status:"Error",strategy:"Two",cost:.2,progress:40,failed:true,elapsedSeconds:104},
  ]}/>));
  assert.match(document.querySelector("[role=status]")!.textContent!,/1\/2 done.*\$0.60/);
  assert.match(document.querySelectorAll("li")[1].textContent!,/1:44/);
  assert.equal(document.querySelector("button"),null);
});

test("parallel attempts keep Chinese label spacing separate from model names, percentages and choice state", async t => {
  const env = setup();
  t.after(env.cleanup);
  const row = { model:"Opus 5.5", strategy:"按退避策略重试", status:"运行测试", cost:.31, progress:100 };
  await act(async () => env.root.render(<ParallelAttempts task="修复测试" motion="none" selected="a"
    onSelect={()=>{}} attempts={[{...row,id:"a",score:78},{...row,id:"b",model:"GPT-6 Sol",score:94}]}/>));
  const first = document.querySelector("li")!;
  assert.match(first.querySelector("p")!.className, /tracking-\[0.04em\]/);
  assert.doesNotMatch(first.querySelector("strong")!.className, /tracking/);
  assert.equal(first.querySelector("[role=progressbar]")!.getAttribute("aria-valuenow"),"100");
  assert.equal(first.querySelector("button")!.getAttribute("aria-pressed"),"true");
  assert.match(document.querySelectorAll("li")[1].textContent!,/最高分/);
});

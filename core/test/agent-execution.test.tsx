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
  const render = () => act(async () => env.root.render(<RateLimitPlanner runs={runs} locale="en" limit={100} onChange={next => { runs = next; }} />));
  await render();
  assert.match(document.body.textContent!, /Over limit.*140/);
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
});

test("transit preserves failed progress, stops the sweep and fills on completion", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (state: "running" | "completed" | "failed") => act(async () => env.root.render(
    <RunTransit from={{ name: "A" }} to={{ name: "B" }} title="test" progress={37} remaining={64} state={state} />));
  await render("running");
  assert.match(document.body.textContent!, /1:04/);
  await render("failed");
  assert.equal(document.querySelector(".forge-shimmer"), null);
  assert.equal(document.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow"), "37");
  await render("completed");
  assert.equal(document.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow"), "100");
});

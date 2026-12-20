import assert from "node:assert/strict";
import { act } from "react";
import { FallbackChain, InferenceTrace, JudgeBracket, LatencyRange } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("fallback stops accounting at first success and withholds late answers", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (failed: boolean) => act(async () => env.root.render(<FallbackChain title="Run" response="Result" attempts={[
    { id: "a", model: "A", status: "failed", cost: 1, reason: "Timeout" },
    { id: "b", model: "B", status: failed ? "failed" : "success", cost: 2 },
    { id: "c", model: "C", status: "failed", cost: 10 },
  ]} />));
  await render(false);
  assert.match(document.body.textContent!, /\$3.00.*已跳过.*Result/);
  await render(true);
  assert.match(document.body.textContent!, /\$13.00.*全部失败/);
  assert.doesNotMatch(document.body.textContent!, /Result/);
});

test("inference rate waits for a second token and excludes stream tail", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (elapsed: number) => act(async () => env.root.render(<InferenceTrace title="Run" motion="none" elapsed={elapsed}
    stages={[{ id: "d", kind: "decode", start: 800, end: 2000 }]} firstToken={1000} tokens={elapsed <= 1000 ? 1 : 41} />));
  const values = () => Array.from(document.querySelectorAll("dd"), dd => dd.querySelector(".sr-only")?.textContent ?? dd.textContent);
  await render(500);
  assert.deepEqual(values(), ["—","—","0"]);
  await render(1000);
  assert.deepEqual(values(), ["1,000","—","1"]);
  await render(2500);
  assert.deepEqual(values(), ["1,000","40","41"]);
});

test("bracket advances winners and byes and navigates rounds", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (winner: string) => act(async () => env.root.render(<JudgeBracket title="Judge" answers={["A","B","C"].map(id => ({ id, name: id, answer: id + " reply" }))}
    verdicts={[{ round: 0, match: 0, winner: "B", reason: "One" }, { round: 1, match: 0, winner, reason: "Final" }]} />));
  await render("A");
  assert.doesNotMatch(document.body.textContent!, /获胜方案/);
  await render("B");
  const first = document.querySelector("button")!;
  await click(first);
  await press(first, "ArrowRight");
  assert.equal(document.activeElement?.getAttribute("aria-label"), "决赛 1");
  assert.match(document.body.textContent!, /B reply.*C reply.*B · Final/);
  await press(document.activeElement!, "Escape");
  assert.equal(document.querySelector("[role=status]"), null);
});

test("latency window preserves selection by id and releases expired samples", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (count: number) => act(async () => env.root.render(<LatencyRange title="Latency" motion="none" target={1500} windowSize={2}
    samples={Array.from({ length: count }, (_, i) => ({ id: String(i), hour: "H" + i, p50: 200, p95: i * 1000 }))} />));
  await render(2);
  await click(document.querySelectorAll("button")[1]);
  await render(3);
  assert.match(document.querySelector("[role=tooltip]")!.textContent!, /H1/);
  await render(4);
  assert.equal(document.querySelector("[role=tooltip]"), null);
  assert.match(document.body.textContent!, /超过目标/);
  assert.equal(document.querySelectorAll("button").length, 2);
});

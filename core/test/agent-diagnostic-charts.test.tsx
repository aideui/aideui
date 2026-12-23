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
  const first = document.querySelector<HTMLButtonElement>("ol button")!;
  await click(first);
  assert.equal(first.getAttribute("aria-expanded"), "true");
  await press(first, "Escape");
  assert.equal(first.getAttribute("aria-expanded"), "false");
  await render(true);
  assert.match(document.body.textContent!, /\$13.00.*全部失败/);
  assert.doesNotMatch(document.body.textContent!, /Result/);
});

test("inference rate waits for a second token and excludes stream tail", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (elapsed: number) => act(async () => env.root.render(<InferenceTrace title="Run" motion="none" duration={6000} elapsed={elapsed}
    stages={[{ id: "d", kind: "decode", start: 800, end: 2000 }]} firstToken={1000} tokens={elapsed <= 1000 ? 1 : 41} />));
  const values = () => Array.from(document.querySelectorAll("dd"), dd => dd.querySelector(".sr-only")?.textContent ?? dd.textContent);
  await render(500);
  assert.deepEqual(values(), ["—","—","0"]);
  assert.match(document.body.textContent!, /02 s4 s6 s/);
  await render(1000);
  assert.deepEqual(values(), ["1,000","—","1"]);
  await render(2500);
  assert.deepEqual(values(), ["1,000","40","41"]);
});

test("bracket advances winners and byes and navigates rounds", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (winner: string) => act(async () => env.root.render(<JudgeBracket title="Judge" answers={["A","B","C"].map(id => ({ id, name: id, answer: id + " reply" }))}
    verdicts={[{ round: 0, match: 0, winner: "B", reason: "One", scores: [6.2,9.1] }, { round: 1, match: 0, winner, reason: "Final" }]} />));
  await render("A");
  assert.doesNotMatch(document.body.textContent!, /获胜方案/);
  assert.match(document.body.textContent!, /9.1/);
  assert.equal(document.querySelector("[aria-pressed=true]")?.getAttribute("aria-label"), "决赛 1");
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
  assert.equal(document.querySelector('[aria-current="time"]')?.getAttribute("aria-label"),"H2 · P50 0.2s · P95 2.0s");
  await render(4);
  assert.equal(document.querySelector("[role=tooltip]"), null);
  assert.match(document.body.textContent!, /超过目标/);
  assert.equal(document.querySelectorAll("button").length, 2);
  const last = document.querySelector('[aria-current="time"]')!;
  await press(last, "Home");
  assert.equal(document.querySelector("[role=tooltip]")!.textContent, document.activeElement?.getAttribute("aria-label"));
  await press(document.activeElement!, "End");
  assert.equal(document.querySelector("[role=tooltip]")!.textContent, last.getAttribute("aria-label"));
});

test("latency spikes retain exact values and a single keyboard entry point", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<LatencyRange title="Latency" motion="none" target={2500}
    samples={[{id:"a",hour:"15:00",p50:1059,p95:4300},{id:"b",hour:"16:00",p50:662,p95:2042}]} />));
  const group = document.querySelector('[role="group"]')!;
  assert.equal(group.querySelectorAll('[tabindex="0"]').length, 1);
  assert.equal(group.querySelector("[data-clipped]")?.closest("button")?.ariaLabel, "15:00 · P50 1.059s · P95 4.3s");
  await press(group.querySelector('[tabindex="0"]')!, "ArrowLeft");
  assert.match(document.body.textContent!, /超过目标 2.5s/);
  await press(document.activeElement!, "Escape");
  assert.equal(document.querySelector("[role=tooltip]"), null);
  assert.equal(group.querySelector('[tabindex="0"]')?.getAttribute("aria-current"), "time");
});

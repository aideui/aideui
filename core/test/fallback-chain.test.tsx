import assert from "node:assert/strict";
import { act } from "react";
import { FallbackChain, type FallbackAttempt } from "../src/components/ui/agent/fallback-chain";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("FallbackChain follows the selected model across reroutes and reveals only attempted metrics", async t => {
  const env = setup();
  t.after(env.cleanup);
  const running: FallbackAttempt = { id: "a", model: "Alpha", status: "running", progress: .4, duration: 940, cost: 0 };
  const waiting: FallbackAttempt = { id: "b", model: "Beta", status: "pending", cost: 10, duration: 3000 };
  const render = (attempts: FallbackAttempt[]) => act(async () => env.root.render(<FallbackChain motion="none"
    title="Run" request="Summarize" route="openrouter/auto" response="Answer" attempts={attempts} />));
  await render([running, waiting]);
  const request = document.querySelector("[data-fallback-request]")!;
  const row = (i: number) => document.querySelectorAll("ol button")[i];
  const detail = document.getElementById(request.getAttribute("aria-controls")!)!;
  assert.match(document.querySelector("header")!.textContent!, /1 \/ 2.*940ms.*\$0/);
  assert.doesNotMatch(document.body.textContent!, /\$10|Answer/);
  assert.equal(document.querySelector("animate"), null);
  await click(request);
  assert.equal(detail.textContent, "Summarize");
  await click(row(0));
  assert.equal(request.getAttribute("aria-expanded"), "false");
  assert.match(detail.textContent!, /Alpha/);
  await render([{ ...waiting, status: "failed", reason: "429" }, running]);
  assert.equal(row(1).getAttribute("aria-expanded"), "true");
  assert.match(detail.textContent!, /Alpha/);
  await press(row(1), "Escape");
  assert.equal(detail.hidden, true);
  await render([{ ...running, status: "success" }, waiting]);
  assert.match(row(1).textContent!, /已跳过/);
  assert.match(document.body.textContent!, /Answer/);
  await render([]);
  assert.doesNotMatch(document.body.textContent!, /Answer|全部失败|NaN/);
});

test("FallbackChain previews the selected step, dismisses on Escape and discloses the successful response", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<FallbackChain title="Ticket" response="Check session" responseTokens={412} collapseResponse attempts={[
    { id: "a", model: "Claude", status: "failed", reason: "429", duration: 1600 },
    { id: "b", model: "GPT", status: "failed", reason: "Timeout", duration: 5000, cost: .0006 },
    { id: "c", model: "Gemini", status: "success", duration: 1900, cost: .0021 },
    { id: "d", model: "Grok", status: "pending" },
  ]}/>));
  assert.match(document.querySelector("header")!.textContent!, /已响应.*8.5 秒.*\$0.0027/);
  const row = document.querySelector<HTMLButtonElement>("ol button")!;
  await act(async () => row.focus());
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!, /Claude.*429/);
  await press(row, "Escape");
  assert.equal(document.querySelector('[role="tooltip"]'), null);
  const response = document.querySelector<HTMLButtonElement>('button[aria-controls$="-answer"]')!;
  assert.match(response.textContent!, /412 tokens/);
  const answer = document.getElementById(response.getAttribute("aria-controls")!)!;
  assert.equal(answer.hidden, true);
  await click(response);
  assert.equal(answer.hidden, false);
  assert.equal(answer.textContent, "Check session");
  assert.equal(response.getAttribute("aria-expanded"), "true");
});

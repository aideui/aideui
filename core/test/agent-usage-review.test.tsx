import assert from "node:assert/strict";
import { act } from "react";
import { TaintFlow, TokenBudget, TokenFlow, TokenForecast, ToolActivity, ToolCallsNetwork } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(label: string) {
  const b = Array.from(document.querySelectorAll("button")).find(
    (e) => e.textContent === label || e.ariaLabel === label || e.getAttribute("aria-label") === label,
  );
  assert.ok(b, label);
  return b;
}

test("blocked flow does not propagate to the recipient", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TaintFlow
        title="Report"
        actors={["A", "B", "C"]}
        messages={[
          { id: "1", from: "A", to: "B", label: "first", detail: "source", untrusted: true },
          { id: "2", from: "B", to: "C", label: "second", detail: "stop", blocked: true },
          { id: "3", from: "C", to: "A", label: "third", detail: "later" },
        ]}
      />,
    ),
  );
  await click(button("C → A · third"));
  assert.match(document.querySelector('[role="status"]')!.textContent!, /正常/);
  await click(button("B → C · second"));
  assert.match(document.querySelector('[role="status"]')!.textContent!, /已拦截/);
});
test("budget shows the mean and individual excess", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TokenBudget
        title="Budget"
        limit={100}
        runs={[
          { id: "a", tokens: 80, model: "A" },
          { id: "b", tokens: 150, model: "B" },
        ]}
      />,
    ),
  );
  assert.match(document.body.textContent!, /115/);
  await press(button("a · A · 80 tokens · 超出 0"), "ArrowRight");
  assert.match(document.querySelector("output")!.textContent!, /超出 50/);
});
test("flow switches units and totals only related routes", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TokenFlow
        title="Flow"
        routes={["A", "B"].map((source, i) => ({
          source,
          model: "M",
          outcome: "OK",
          tokens: 1000,
          pricePerK: i + 1,
        }))}
      />,
    ),
  );
  await click(button("USD"));
  await click(button("A"));
  assert.match(document.querySelector("output")!.textContent!, /\$3.0000/);
  assert.match(document.querySelector('[role="status"]')!.textContent!, /\$1.0000/);
  assert.doesNotMatch(document.querySelector('[role="status"]')!.textContent!, /B →/);
});
test("forecast crosses into bands with keyboard and switches history", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TokenForecast
        title="Weeks"
        history={Array.from({ length: 40 }, (_, i) => ({ date: String(i), value: i }))}
        forecast={[{ date: "next", value: 50, likely: [45, 55], possible: [40, 60] }]}
      />,
    ),
  );
  const slider = () => document.querySelector<HTMLElement>('[role="slider"]')!;
  await press(slider(), "ArrowRight");
  assert.match(document.querySelector("output")!.textContent!, /45–55.*40–60/);
  await click(button("12 个月"));
  assert.equal(slider().getAttribute("aria-valuemax"), "41");
});
test("activity arrows move between tools on the same date", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <ToolActivity title="Tools" days={[{ date: "01", counts: { A: 3, B: 5 } }]} tools={["A", "B"]} />,
    ),
  );
  await press(button("01 · A · 3 次调用"), "ArrowDown");
  assert.equal(document.activeElement, button("01 · B · 5 次调用"));
});
test("network filters retries and restores row focus on escape", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <ToolCallsNetwork
        title="Calls"
        calls={["Read", "Write"].map((name, i) => ({
          id: name,
          name,
          kind: "tool",
          agent: "A",
          bytes: 10,
          startMs: i,
          durationMs: 1,
          request: {},
          response: {},
          retries: i ? [{ status: 503 }] : [],
        }))}
      />,
    ),
  );
  await click(button("重试 1"));
  assert.equal(document.querySelectorAll("tbody tr").length, 1);
  const row = button("Write ↻1");
  await click(row);
  assert.match(document.querySelector("aside")!.textContent!, /503/);
  await press(button("关闭"), "Escape");
  assert.equal(document.querySelector("aside"), null);
  assert.equal(document.activeElement, row);
});

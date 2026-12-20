import assert from "node:assert/strict";
import { act } from "react";
import { MeteringChart, ModelFit, ModelPull, ModelRouter } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(label: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent === label || b.getAttribute("aria-label") === label);
  assert.ok(el, label);
  return el;
}

test("metering splits thirds without losing a percentage point", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<MeteringChart title="API" motion="none" live days={[
    { id: "d", date: "Day", volume: 9, categories: ["A","B","C"].map(label => ({ label, events: 1 })) },
  ]} />));
  await click(button("Day · 3"));
  assert.match(document.querySelector("[role=tooltip]")!.textContent!, /A34%B33%C33%/);
  await press(button("Day · 3"), "Escape");
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

test("fit counts exact capacity and distinguishes a missing estimate", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<ModelFit title="Host" total={32} available={16} quantizations={["Q4","Q8"]}
    models={[{ id: "a", name: "A", requirements: { Q4: 16, Q8: 24 } }, { id: "b", name: "B", requirements: { Q4: 20 } }]} />));
  assert.match(document.body.textContent!, /1\/2/);
  await click(button("Q8"));
  assert.match(document.body.textContent!, /内存不足.*暂无估算.*0\/2/);
});

test("pull clamps oversized chunks and gates retry and run by stage", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  const render = (stage: "pull" | "failed" | "ready") => act(async () => env.root.render(<ModelPull title="Model" stage={stage} bytesPerSecond={25}
    layers={[{ id: "a", name: "A", size: 100, received: 150 }, { id: "b", name: "B", size: 300, received: 100 }]}
    onRun={() => calls.push("run")} onRetry={() => calls.push("retry")} />));
  await render("pull");
  assert.match(document.body.textContent!, /50%.*8 秒剩余/);
  assert.equal(document.querySelector("button"), null);
  await render("failed");
  await click(button("重试"));
  await render("ready");
  await click(button("运行"));
  assert.deepEqual(calls, ["retry","run"]);
});

test("router normalizes shares and unlocks after rejected deployment", async t => {
  const env = setup();
  t.after(env.cleanup);
  const values: number[] = [];
  await act(async () => env.root.render(<ModelRouter title="Route" motion="none"
    routes={[{ id: "a", name: "A", price: .01, p95: 1000 }, { id: "b", name: "B", price: .02, p95: 800 }]}
    policies={[{ id: "p", label: "Price", weights: { a: 2, b: 1 } }, { id: "empty", label: "Empty", weights: {} }]}
    onDeploy={async config => { values.push(config.shares.a); if (values.length === 1) throw new Error("Test"); }} />));
  assert.equal(document.querySelector("output")?.textContent, "$0.0133");
  assert.equal(document.querySelector("animateMotion"), null);
  await click(button("部署"));
  assert.match(document.body.textContent!, /部署失败/);
  await click(button("部署"));
  assert.deepEqual(values, [2/3,2/3]);
  assert.match(document.body.textContent!, /已部署/);
  await click(button("Empty"));
  assert.equal(button("部署").disabled, true);
});

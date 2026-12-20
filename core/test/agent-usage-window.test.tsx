import assert from "node:assert/strict";
import { act, useState } from "react";
import { RunWindow, TrendChart, TraceWaterfall, UsageMeter } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("window grips clamp to one step and moving preserves duration", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo() {
    const [value, setValue] = useState({ start: 540, end: 600 });
    return <RunWindow title="Run" label="Shift" value={value} range={{ start: 510, end: 690 }} onChange={setValue} />;
  }
  await act(async () => env.root.render(<Demo />));
  const sliders = document.querySelectorAll("[role=slider]");
  const times = () => Array.from(sliders, s => s.getAttribute("aria-valuenow"));
  await press(sliders[1], "End");
  assert.deepEqual(times(), ["630", "630", "690"]);
  await press(sliders[2], "Home");
  assert.deepEqual(times(), ["630", "630", "645"]);
  await press(sliders[0], "ArrowRight");
  assert.deepEqual(times(), ["630", "630", "645"]);
});

test("trace navigates visible spans and preserves totals across folds", async t => {
  const env = setup();
  t.after(env.cleanup);
  const spans = ["call", "child", "last"].map((name, i) => ({ id: name, name, kind: "tool" as const, depth: i === 1 ? 1 : 0, duration: 1000 + i, start: i * 1200, cost: .1 }));
  function Demo() {
    const [id, select] = useState("");
    return <TraceWaterfall spans={spans} selectedId={id} onSelect={select} windowMs={1000} />;
  }
  await act(async () => env.root.render(<Demo />));
  const rows = () => document.querySelectorAll("[data-trace-row]");
  assert.ok(document.querySelector("input[type=range]"));
  await press(rows()[0], "ArrowLeft");
  assert.equal(rows().length, 2);
  assert.match(document.body.textContent!, /\$0.30/);
  await press(rows()[0], "ArrowDown");
  assert.equal(document.activeElement, rows()[1]);
  await click(rows()[1]);
  assert.match(document.querySelector("[role=status]")!.textContent!, /last/);
  await press(rows()[0], "ArrowRight");
  assert.equal(rows().length, 3);
});

test("trend index links charts and clears on escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo() {
    const [index, setIndex] = useState<number | null>(null);
    return <>{(["area", "sparkline"] as const).map(variant =>
      <TrendChart key={variant} label={variant} points={[{ label: "A", value: -3, previous: 2 }, { label: "B", value: 4 }]}
        variant={variant} activeIndex={index} onActiveIndexChange={setIndex} />)}</>;
  }
  await act(async () => env.root.render(<Demo />));
  const slider = document.querySelector("[role=slider]")!;
  await press(slider, "Home");
  assert.equal(document.querySelectorAll("[role=tooltip]").length, 2);
  assert.match(document.body.textContent!, /上期 2/);
  await press(slider, "Escape");
  assert.equal(document.querySelectorAll("[role=tooltip]").length, 0);
});

test("meter raises upgrade for a secondary limit, not just total credits", async t => {
  const env = setup();
  t.after(env.cleanup);
  let choice = "";
  let selected = "";
  const periods = ["A", "B"].map((label, i) => ({ label, credits: 100, categories: [{ name: "Chat", used: 20 }], daily: [], limits: [{ name: "Seats", used: i, max: 1 }] }));
  await act(async () => env.root.render(<UsageMeter title="Test" periods={periods} onPeriodChange={period => { selected = period.label; }} onUpgrade={period => { choice = period.label; }} />));
  assert.doesNotMatch(document.body.textContent!, /调整套餐/);
  await click(document.querySelectorAll("button")[1]);
  await click(Array.from(document.querySelectorAll("button")).find(btn => btn.textContent === "调整套餐")!);
  assert.equal(choice, "B");
  assert.equal(selected, "B");
});

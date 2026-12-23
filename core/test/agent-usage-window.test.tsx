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

test("a one-step window on a full day keeps drag deltas relative to the track", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: { start: number; end: number }[] = [];
  await act(async () => env.root.render(<RunWindow title="Daily" label="Shift"
    range={{ start: 0, end: 1440 }} value={{ start: 0, end: 15 }} onChange={value => changes.push(value)} />));
  const move = document.querySelector<HTMLElement>('[role=slider][aria-label="Shift"]')!;
  move.parentElement!.parentElement!.getBoundingClientRect = () => new DOMRect(0, 0, 288, 38);
  for (const [type, clientX] of [["pointerdown", 36], ["pointerup", 39]] as const) {
    const event = new PointerEvent(type, { bubbles: true, clientX });
    Object.defineProperty(event, "pointerId", { value: 1 });
    await act(async () => { move.dispatchEvent(event); });
  }
  assert.deepEqual(changes, [{ start: 15, end: 30 }]);
});

test("run window previews a drag, rolls back on Escape and reports the live interval", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo() {
    const [value, setValue] = useState({ start: 540, end: 600 });
    return <RunWindow title="重建索引" label="索引任务" range={{ start: 510, end: 690 }} now={528}
      href="/task" value={value} onChange={setValue} motion="none" />;
  }
  await act(async () => env.root.render(<Demo />));
  const move = document.querySelector<HTMLElement>('[role=slider][aria-label="索引任务"]')!;
  const track = move.parentElement!.parentElement!;
  track.getBoundingClientRect = () => new DOMRect(0, 0, 360, 38);
  const pointer = async (type: string, x: number) => {
    const event = new PointerEvent(type, { bubbles: true, clientX: x });
    Object.defineProperty(event, "pointerId", { value: 1 });
    await act(async () => { move.dispatchEvent(event); });
  };
  assert.equal(document.querySelector("a")?.getAttribute("href"), "/task");
  assert.match(document.body.textContent!, /距开始 12 分钟/);
  assert.match(document.body.textContent!, /1 小时/);
  assert.ok(!move.parentElement!.className.includes("transition"));
  await pointer("pointerdown", 100);
  await pointer("pointermove", 70);
  assert.match(document.body.textContent!, /运行窗口内/);
  await press(move, "Escape");
  await pointer("pointerup", 70);
  assert.equal(move.getAttribute("aria-valuetext"), "09:00 – 10:00");
  await press(move, "ArrowDown");
  assert.equal(move.getAttribute("aria-valuetext"), "08:45 – 09:45");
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

test("usage excludes future days from the average and keeps unlimited projects out of quota warnings", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(
    <UsageMeter title="Usage" motion="none" onUpgrade={() => {}} periods={[
      { label: "本月", categories: [{ name: "对话", used: 30 }], credits: 100,
        dailySlots: 30, daily: [{ label: "周一", value: 10 }, { label: "周二", value: 20, previous: 24 }],
        limits: [{ name: "存储", used: 3.2, max: 5, unit: "GB" }, { name: "项目", used: 12, max: Infinity }] },
      { label: "上月", categories: [{ name: "对话", used: 110 }], credits: 100, daily: [], limits: [] },
    ]} />,
  ));
  assert.match(document.body.textContent!, /日均 15 积分/);
  assert.match(document.body.textContent!, /5 GB.*∞.*剩余 70 积分/);
  assert.doesNotMatch(document.body.textContent!, /调整套餐/);
  const slider = document.querySelector('[role="slider"]')!;
  assert.equal(slider.children.length, 30);
  assert.equal(slider.getAttribute("aria-valuemax"), "2");
  await press(slider, "Home");
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!, /周一 · 10/);
  await press(slider, "ArrowRight");
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!, /周二 · 20 · 上期 24/);
  await press(slider, "Escape");
  assert.equal(document.querySelector('[role="tooltip"]'), null);
  await press(document.querySelector("button")!, "End");
  assert.equal(document.activeElement?.textContent, "上月");
  assert.match(document.body.textContent!, /超出 10 积分.*已达上限.*调整套餐/);
  assert.equal(document.querySelector('[role="slider"]'), null);
});

test("trend bars compare periods and handle shorter ranges", async t => {
  const env = setup();
  t.after(env.cleanup);
  const points = [{ label: "A", value: 0, previous: 1 }, { label: "B", value: 3, previous: 2 }];
  const render = (length: number) => act(async () => env.root.render(
    <TrendChart label="费用" points={points.slice(0, length)} variant="bar" />
  ));
  await render(2);
  assert.equal(document.querySelectorAll("svg rect").length, 4);
  const slider = document.querySelector("[role=slider]")!;
  for (const [key, value] of [["ArrowDown", "1"], ["ArrowUp", "2"], ["Home", "1"], ["End", "2"]]) {
    await press(slider, key);
    assert.equal(slider.getAttribute("aria-valuenow"), value);
  }
  await render(1);
  assert.equal(slider.getAttribute("aria-valuemax"), "1");
  assert.doesNotMatch(document.body.innerHTML, /NaN|Infinity/);
  await render(0);
  assert.match(document.body.textContent!, /暂无数据/);
});

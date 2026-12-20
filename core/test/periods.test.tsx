import assert from "node:assert/strict";
import { act } from "react";
import { Datepicker } from "../src";
import { comparisonDates, periodDays, periodPresets } from "../src/components/ui/forms/period-controls";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const day = (key: string) => document.querySelector<HTMLButtonElement>('[data-date="' + key + '"]')!;
const button = (text: string) => [...document.querySelectorAll("button")].find(el => el.textContent === text)!;

test("periods count calendar days through DST, clamp leap days and cross year boundaries", () => {
  assert.equal(periodDays(new Date(2026, 2, 7), new Date(2026, 2, 9)), 3);
  assert.deepEqual(comparisonDates(new Date(2024, 1, 29), new Date(2024, 2, 1), "year"),
    { start: new Date(2023, 1, 28), end: new Date(2023, 2, 1) });
  const presets = periodPresets(new Date(2026, 0, 2, 13), true);
  assert.equal(presets.length, 9);
  assert.deepEqual(presets[6], { label: "Last month", start: new Date(2025, 11, 1), end: new Date(2025, 11, 31) });
  assert.deepEqual(comparisonDates(presets[2].start, presets[2].end, "previous"),
    { start: new Date(2025, 11, 20), end: new Date(2025, 11, 26) });
});

test("single calendar keeps blocked days visible and moves past weekends without crossing limits", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<Datepicker inline value={new Date(2026,11,18)} maxDate={new Date(2026,11,21)}
    disabledDate={date => [0, 6].includes(date.getDay())} />));
  assert.ok(day("20261119").disabled);
  assert.ok(day("20261122").disabled);
  await press(day("20261118"), "ArrowRight");
  assert.equal(document.activeElement, day("20261121"));
  await press(day("20261121"), "ArrowRight");
  assert.equal(document.activeElement, day("20261121"));
  await press(day("20261121"), "ArrowLeft");
  assert.equal(document.activeElement, day("20261118"));
});

test("dual month drafts support reversed endpoints, comparison, cancel and apply", async t => {
  const env = setup();
  t.after(env.cleanup);
  const events: unknown[] = [];
  await act(async () => env.root.render(<Datepicker inline mode="range" periodComparison="off"
    rangeStart={new Date(2026,11,28)} rangeEnd={new Date(2027,0,2)}
    onRangeChange={(a,b) => events.push([a,b])} onComparisonChange={(mode, span) => events.push([mode,span])} />));
  await click(day("20270003"));
  assert.ok(button("应用").disabled);
  await click(day("20261131"));
  await click(button("上一周期"));
  await click(button("取消"));
  assert.deepEqual(events, []);
  assert.equal(button("关闭").getAttribute("aria-pressed"), "true");
  await click(day("20270003"));
  await click(day("20261131"));
  await click(button("上一周期"));
  await click(button("应用"));
  assert.deepEqual(events, [[new Date(2026,11,31),new Date(2027,0,3)], ["previous", { start: new Date(2026,11,27), end: new Date(2026,11,30) }]]);
});

import assert from "node:assert/strict";
import { act, useState } from "react";
import { FullCalendar, SurfaceCard } from "../src";
import { click, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("year navigation preserves leap days and drills down to a meeting day", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  await act(async () => root.render(<FullCalendar schedule view="year" year={2023} month={1} day={28} />));
  await click(document.querySelector('[aria-label="下一年"]')!);
  const feb = document.querySelector('[aria-label="2024年2月"]')!;
  assert.match(feb.textContent!, /29$/);
  await click(feb);
  await click(document.querySelector('[aria-label="29 日的日程"]')!);
  assert.equal(document.querySelector("select")!.value, "day");
  assert.match(document.querySelector('[role="status"]')!.textContent!, /29 2月 2024/);
  await click(document.querySelector('[aria-label="下一天"]')!);
  assert.match(document.querySelector('[role="status"]')!.textContent!, /1 3月 2024/);
});

test("meetings split overlapping time and only offer safe join links", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  await act(async () => root.render(<FullCalendar schedule view="day" now={new Date(2026,1,4,10,15)} events={[
    { day: 4, hour: 9, minute: 30, label: "A", color: "blue", joinUrl: "javascript:void(0)" },
    { day: 4, hour: 10, label: "B", color: "red" },
    { day: 4, hour: 11, label: "C", color: "green", joinUrl: "/meet" },
    { day: 4, hour: 23, minute: 30, label: "D", color: "green" },
  ]} />));
  const widths = Array.from(document.querySelectorAll("button[title]"), el => el.parentElement!.style.width);
  assert.deepEqual(widths, ["50%", "50%", "100%", "100%"]);
  assert.ok(document.querySelector('[aria-label="当前时间 10:15"]'));
  assert.ok(document.querySelector('[title="D 23:30–24:00"]'));
  assert.deepEqual(Array.from(document.querySelectorAll("a"), a => a.getAttribute("href")), ["/meet"]);
});

test("card-wide trigger and inner controls have independent actions", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const seen: string[] = [];
  await act(async () => root.render(<SurfaceCard activation={{ label: "Card", selected: true, onPress: () => seen.push("card") }}
    action={<button onClick={() => seen.push("action")}>Extra</button>}>Body</SurfaceCard>));
  const trigger = document.querySelector("[data-card-trigger]")!;
  assert.equal(trigger.getAttribute("aria-pressed"), "true");
  assert.ok(trigger.parentElement!.classList.contains("bg-fg-grey-100"));
  assert.equal(document.querySelector("button button"), null);
  await click(document.querySelector("button:not([data-card-trigger])")!);
  await click(trigger);
  assert.deepEqual(seen, ["action","card"]);
});

test("joining from day details does not reopen the dialog on a parent render", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  function Demo() {
    const [joined, setJoined] = useState(false);
    return <><output>{joined ? "joined" : "ready"}</output>
      <FullCalendar schedule view="day" year={2026} month={1} day={4}
        events={[{ day: 4, hour: 9, label: "Sync", color: "blue", onJoin: () => setJoined(true) }]} />
    </>;
  }
  await act(async () => root.render(<Demo />));
  const dialog = document.querySelector("dialog")!;
  // Model the browser's deferred close event. A parent update can occur before it.
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  await click(document.querySelector("button[title]")!);
  assert.equal(dialog.open, true);
  await click(dialog.querySelector("button[aria-label]")!);
  assert.equal(document.querySelector("output")?.textContent, "joined");
  assert.equal(dialog.open, false);
  await click(document.querySelector("button[title]")!);
  assert.equal(dialog.open, true);
  await act(async () => { dialog.dispatchEvent(new window.Event("close")); });
  assert.equal(dialog.open, true);
  assert.match(dialog.textContent!, /Sync/);
});

test("controlled calendars opt into year changes without widening legacy callbacks", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const legacy = (view: "month" | "week" | "day") => assert.notEqual(view, "year");
  await act(async () => root.render(<FullCalendar view="week" onViewChange={legacy} />));
  assert.equal(document.querySelector('option[value="year"]'), null);
  const changes: string[] = [];
  await act(async () => root.render(<FullCalendar enableYearView view="week" onViewChange={v => changes.push(v)} />));
  const select = document.querySelector("select")!;
  await act(async () => {
    select.value = "year";
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  assert.deepEqual(changes, ["year"]);
});

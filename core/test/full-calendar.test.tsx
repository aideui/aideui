import assert from "node:assert/strict";
import { act, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const nodeProtocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${nodeProtocol}test`);

import { FullCalendar, type CalendarEvent } from "../src/components/ui/full-calendar";
import { setup, click } from "./helpers/dom";

type Props = Parameters<typeof FullCalendar>[0];

const BASELINE = ["06:00", "07:00", "08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00"];

async function mount(props: Props) {
  const env = setup();
  await act(async () => env.root.render(createElement(FullCalendar, props)));
  return env;
}

const rows = () => [...document.querySelectorAll<HTMLElement>(".min-h-11")];
const rowLabels = () => rows().map((row) => row.firstElementChild?.textContent ?? "");
function rowCells(label: string) {
  const row = rows().find((item) => item.firstElementChild?.textContent === label);
  assert.ok(row, `missing row ${label}; rows: ${rowLabels().join(",")}`);
  return [...row.children].slice(1).map((cell) => cell.textContent ?? "");
}
const text = () => document.getElementById("root")?.textContent ?? "";
const title = () => document.querySelector('span[role="status"]')?.textContent ?? "";
const nav = (name: RegExp) => {
  const button = [...document.querySelectorAll<HTMLButtonElement>("button")].find((item) => name.test(item.getAttribute("aria-label") ?? ""));
  assert.ok(button);
  return button;
};
const monthCell = (day: number) => {
  const cells = [...document.querySelectorAll<HTMLElement>(".min-h-20")].filter((cell) => !cell.className.includes("stripe") && cell.textContent?.startsWith(String(day)));
  return cells.map((cell) => cell.textContent ?? "").join("|");
};

test("FullCalendar 显示 15:00 等基线外的整点事件，并保留 6–14 基线", async () => {
  const events: CalendarEvent[] = [{ day: 12, hour: 15, label: "验收", color: "green" }];
  const env = await mount({ view: "day", year: 2026, month: 10, day: 12, events });
  try {
    assert.deepEqual(rowLabels(), [...BASELINE, "15:00"]);
    assert.deepEqual(rowCells("15:00"), ["验收"]);
  } finally {
    await env.cleanup();
  }

  const week = await mount({ view: "week", year: 2026, month: 10, day: 9, events });
  try {
    assert.equal(title(), "8-14 11月 2026");
    assert.deepEqual(rowCells("15:00"), ["", "", "", "", "验收", "", ""]);
  } finally {
    await week.cleanup();
  }
});

test("FullCalendar 没有基线外事件时保持紧凑的 06:00–14:00", async () => {
  const env = await mount({ view: "week", year: 2026, month: 10, day: 9, events: [{ day: 10, hour: 9, label: "周会", color: "blue" }] });
  try {
    assert.deepEqual(rowLabels(), BASELINE);
    assert.deepEqual(rowCells("09:00"), ["", "", "周会", "", "", "", ""]);
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 覆盖 0 点和 23 点，非法小时按全天显示", async () => {
  const events: CalendarEvent[] = [
    { day: 12, hour: 0, label: "零点", color: "blue" },
    { day: 12, hour: 23, label: "深夜", color: "red" },
    { day: 12, hour: 24, label: "越界", color: "black" },
  ];
  const env = await mount({ view: "day", year: 2026, month: 10, day: 12, events });
  try {
    const labels = rowLabels();
    assert.equal(labels.length, 25);
    assert.equal(labels[0], "全天");
    assert.equal(labels[1], "00:00");
    assert.equal(labels[24], "23:00");
    assert.deepEqual(rowCells("00:00"), ["零点"]);
    assert.deepEqual(rowCells("23:00"), ["深夜"]);
    assert.deepEqual(rowCells("全天"), ["越界"]);
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 无 hour 的全天事件在周、日视图不丢失", async () => {
  const events: CalendarEvent[] = [{ day: 12, label: "出差", color: "yellow" }];
  const week = await mount({ view: "week", year: 2026, month: 10, day: 12, events });
  try {
    assert.deepEqual(rowCells("全天"), ["", "", "", "", "出差", "", ""]);
    assert.deepEqual(rowLabels().slice(1), BASELINE);
  } finally {
    await week.cleanup();
  }
  const day = await mount({ view: "day", year: 2026, month: 10, day: 12, events });
  try {
    assert.deepEqual(rowCells("全天"), ["出差"]);
  } finally {
    await day.cleanup();
  }
});

test("FullCalendar 旧的只有 day 的事件属于初始年月，翻月后不出现在别的月份", async () => {
  const events: CalendarEvent[] = [{ day: 12, hour: 15, label: "验收", color: "green" }];
  const env = await mount({ view: "month", year: 2026, month: 10, day: 9, events });
  try {
    assert.match(text(), /验收/);
    await click(nav(/下一个月/));
    assert.equal(title(), "12月 2026");
    assert.doesNotMatch(text(), /验收/);
    await click(nav(/上一个月/));
    await click(nav(/上一个月/));
    assert.equal(title(), "10月 2026");
    assert.doesNotMatch(text(), /验收/);
    await click(nav(/下一个月/));
    assert.match(text(), /验收/);
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 隐式月份的旧事件跨午夜跨月后仍留在挂载时的月份，点今天才用新日期", async () => {
  const RealDate = Date;
  let nowMs = new RealDate(2026, 10, 30, 23, 59).getTime();
  class FakeDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(nowMs);
      else super(...(args as ConstructorParameters<typeof Date>));
    }
    static now() { return nowMs; }
  }
  globalThis.Date = FakeDate as DateConstructor;
  const events: CalendarEvent[] = [{ day: 30, hour: 15, label: "月末验收", color: "green" }];
  let env: Awaited<ReturnType<typeof mount>> | undefined;
  try {
    env = await mount({ view: "month", events });
    assert.equal(title(), "11月 2026");
    assert.match(text(), /月末验收/);

    nowMs = new RealDate(2026, 10, 30, 23, 59, 59).getTime();
    await act(async () => env!.root.render(createElement(FullCalendar, { view: "month", events: [...events] })));
    assert.equal(title(), "11月 2026");
    assert.match(text(), /月末验收/);

    nowMs = new RealDate(2026, 11, 1, 0, 1).getTime();
    await click([...document.querySelectorAll<HTMLButtonElement>("button")].find((item) => item.textContent === "今天")!);
    assert.equal(title(), "12月 2026");
    assert.doesNotMatch(text(), /月末验收/);
  } finally {
    globalThis.Date = RealDate;
    await env?.cleanup();
  }
});

test("FullCalendar 显式 year/month 的事件只在对应月份显示", async () => {
  const events: CalendarEvent[] = [{ year: 2026, month: 11, day: 25, label: "圣诞", color: "red" }];
  const env = await mount({ view: "month", year: 2026, month: 10, day: 9, events });
  try {
    assert.doesNotMatch(text(), /圣诞/);
    await click(nav(/下一个月/));
    assert.match(monthCell(25), /圣诞/);
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 周视图跨月时按精确日期匹配", async () => {
  const events: CalendarEvent[] = [
    { day: 1, hour: 9, label: "十一月一日", color: "blue" },
    { day: 30, hour: 9, label: "十一月末", color: "purple" },
    { year: 2026, month: 11, day: 1, hour: 9, label: "十二月一日", color: "green" },
  ];
  const env = await mount({ view: "week", year: 2026, month: 10, day: 29, events });
  try {
    assert.equal(title(), "2026/11/29–12/5");
    assert.deepEqual(rowCells("09:00"), ["", "十一月末", "十二月一日", "", "", "", ""]);
    await click(nav(/上一周/));
    assert.deepEqual(rowCells("09:00"), ["", "", "", "", "", "", ""]);
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 跨年导航后仍按精确日期匹配", async () => {
  const events: CalendarEvent[] = [
    { day: 1, hour: 10, label: "旧十二月一日", color: "blue" },
    { day: 3, hour: 10, label: "旧十二月三日", color: "blue" },
    { year: 2027, month: 0, day: 1, hour: 23, label: "新年", color: "red" },
  ];
  const week = await mount({ view: "week", year: 2026, month: 11, day: 31, events });
  try {
    assert.deepEqual(rowCells("23:00"), ["", "", "", "", "", "新年", ""]);
    assert.deepEqual(rowCells("10:00"), ["", "", "", "", "", "", ""]);
    await click(nav(/下一周/));
    assert.match(title(), /2027/);
    assert.doesNotMatch(text(), /旧十二月|新年/);
  } finally {
    await week.cleanup();
  }

  const day = await mount({ view: "day", year: 2026, month: 11, day: 31, events });
  try {
    await click(nav(/下一天/));
    assert.equal(title(), "1 1月 2027");
    assert.deepEqual(rowCells("23:00"), ["新年"]);
    assert.doesNotMatch(text(), /旧十二月/);
  } finally {
    await day.cleanup();
  }
});

test("FullCalendar 闰日有效，非法日期不溢出到下个月", async () => {
  const leap = await mount({
    view: "day",
    year: 2028,
    month: 1,
    day: 29,
    events: [{ day: 29, hour: 8, label: "闰日", color: "purple" }],
  });
  try {
    assert.equal(title(), "29 2月 2028");
    assert.deepEqual(rowCells("08:00"), ["闰日"]);
  } finally {
    await leap.cleanup();
  }

  const events: CalendarEvent[] = [
    { day: 29, hour: 8, label: "不存在的闰日", color: "red" },
    { year: 2027, month: 1, day: 30, hour: 8, label: "二月三十", color: "red" },
    { day: 0, hour: 8, label: "零日", color: "red" },
  ];
  const clamped = await mount({ view: "day", year: 2027, month: 1, day: 31, events });
  try {
    assert.equal(title(), "28 2月 2027");
    await click(nav(/下一天/));
    assert.equal(title(), "1 3月 2027");
    assert.doesNotMatch(text(), /不存在的闰日|二月三十|零日/);
  } finally {
    await clamped.cleanup();
  }

  const month = await mount({ view: "month", year: 2027, month: 1, day: 31, events });
  try {
    assert.doesNotMatch(text(), /不存在的闰日|二月三十|零日/);
    await click(nav(/下一个月/));
    assert.equal(title(), "3月 2027");
    assert.doesNotMatch(text(), /不存在的闰日|二月三十|零日/);
  } finally {
    await month.cleanup();
  }
});

test("FullCalendar 月视图翻到短月时夹紧日期再切到日视图", async () => {
  const env = await mount({ view: "month", year: 2028, month: 0, day: 31 });
  try {
    await click(nav(/下一个月/));
    assert.equal(title(), "2月 2028");
    const select = document.querySelector<HTMLSelectElement>("select");
    assert.ok(select);
    await act(async () => {
      select.value = "day";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    assert.equal(title(), "29 2月 2028");
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 带事件的 SSR 首屏不随服务端时区变化", () => {
  const events: CalendarEvent[] = [
    { day: 12, hour: 15, label: "验收", color: "green" },
    { year: 2026, month: 11, day: 1, label: "全天", color: "blue" },
  ];
  const render = (timezone: string, view: "month" | "week" | "day") => {
    const original = process.env.TZ;
    try {
      process.env.TZ = timezone;
      return renderToStaticMarkup(createElement(FullCalendar, { view, year: 2026, month: 10, day: 29, events }));
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  };
  for (const view of ["month", "week", "day"] as const) {
    assert.equal(render("Asia/Shanghai", view), render("UTC", view));
    assert.equal(render("America/Los_Angeles", view), render("UTC", view));
  }
  assert.match(render("UTC", "week"), /全天/);
});

test("FullCalendar 周视图标题跨月/跨年带准确年月，同月格式不变", async () => {
  const cases = [
    { year: 2024, month: 11, day: 29, expected: "2024/12/29–2025/1/4" },
    { year: 2026, month: 10, day: 29, expected: "2026/11/29–12/5" },
    { year: 2026, month: 10, day: 8, expected: "8-14 11月 2026" },
  ];
  for (const { expected, ...props } of cases) {
    const env = await mount({ view: "week", ...props, events: [] });
    try {
      assert.equal(title(), expected);
      assert.ok(document.querySelector('span[role="status"]')?.className.includes("whitespace-nowrap"));
    } finally {
      await env.cleanup();
    }
  }
});

test("FullCalendar 周一起始时周日归入前一周，跨年往返保持事件列", async () => {
  const env = await mount({ view: "week", weekStartsOn: 1, year: 2026, month: 0, day: 4,
    events: [{ day: 4, hour: 9, label: "周日会议", color: "black" }] });
  try {
    assert.equal(title(), "2025/12/29–2026/1/4");
    assert.match(rowCells("09:00")[6], /周日会议/);
    assert.ok(text().includes("29周一"));
    await click(nav(/下一周/));
    assert.equal(title(), "5-11 1月 2026");
    assert.ok(!text().includes("周日会议"));
    await click(nav(/上一周/));
    assert.match(rowCells("09:00")[6], /周日会议/);
  } finally {
    await env.cleanup();
  }
});

test("FullCalendar 二月首日为周日时，周一起始的月历与年历都将其置于末列", async () => {
  for (const view of ["month", "year"] as const) {
    const env = await mount({ view, enableYearView: true, weekStartsOn: 1, year: 2026, month: 1 });
    try {
      const grid = document.querySelectorAll<HTMLElement>(".grid-cols-7")[view === "month" ? 0 : 1];
      assert.equal(grid.children[0].textContent, view === "month" ? "周一" : "一");
      if (view === "month") assert.equal(grid.children[13].textContent, "1");
      else assert.equal((grid.children[7] as HTMLElement).style.gridColumnStart, "7");
    } finally {
      await env.cleanup();
    }
  }
});

test("FullCalendar 日程键盘聚焦时露出周日并避开固定时间列", async () => {
  const env = await mount({ schedule: true, view: "week", weekStartsOn: 1, year: 2026, month: 1, day: 5 });
  try {
    const timeline = document.querySelector<HTMLElement>('[aria-label="日程时间轴"]')!;
    const days = timeline.querySelectorAll("button");
    Object.defineProperties(timeline, { clientWidth: { value: 277 }, scrollWidth: { value: 664 } });
    timeline.getBoundingClientRect = () => new DOMRect(49, 0, 292, 530); // Includes a 15px vertical scrollbar.
    days[6].getBoundingClientRect = () => new DOMRect(255.5, 0, 88, 34);
    days[0].getBoundingClientRect = () => new DOMRect(71, 0, 88, 34);
    timeline.scrollLeft = 369.5;
    days[6].focus();
    assert.equal(timeline.scrollLeft, 387);
    timeline.scrollLeft = 26;
    days[0].focus();
    assert.equal(timeline.scrollLeft, 0);
  } finally {
    await env.cleanup();
  }
});

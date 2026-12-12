import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GroupedBarChart, type ChartMetricSeries, type GroupedBarPoint } from "../src/components/ui/charts/dashboard-charts";
import { barDomain, divergingStack, niceTicks, stackTotals } from "../src/internal/chart-geometry";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(protocol + "test");

const series: ChartMetricSeries[] = [
  { label: "收入", colorClass: "bg-fg-blue" },
  { label: "支出", colorClass: "bg-fg-red" },
  { label: "退款", colorClass: "bg-fg-yellow" },
];
const data: GroupedBarPoint[] = [
  { label: "周一", values: [40, 20, -10] },
  { label: "周二", values: [60, 30, -20] },
];

function parse(node: ReactNode) {
  return new JSDOM(renderToStaticMarkup(node)).window.document;
}

async function setup() {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost", pretendToBeVisual: true });
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Element: dom.window.Element });
  Object.defineProperty(dom.window, "matchMedia", { value: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) });
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(document.getElementById("root")!);
  return { render: (node: ReactNode) => act(async () => root.render(node)), close: async () => { await act(async () => root.unmount()); dom.window.close(); } };
}

const legendButtons = () => Array.from(document.querySelectorAll<HTMLButtonElement>('[role="group"] button'));

test("diverging stacks pile positive values up and negative values down from zero", () => {
  assert.deepEqual(divergingStack([[10, -5], [20, 15], [-30, -5]]), [
    [{ start: 0, end: 10 }, { start: -5, end: 0 }],
    [{ start: 10, end: 30 }, { start: 0, end: 15 }],
    [{ start: -30, end: 0 }, { start: -10, end: -5 }],
  ]);
  assert.deepEqual(divergingStack([[NaN], [Infinity], [4]]), [[{ start: 0, end: 0 }], [{ start: 0, end: 0 }], [{ start: 0, end: 4 }]]);
  assert.deepEqual(stackTotals([[10, -5], [20, 15], [-30, NaN]]), [0, 10]);
});

test("bar domains always contain zero and stacked domains measure the stacks", () => {
  assert.deepEqual(barDomain([[40, 60], [20, 30]], "grouped"), [0, 60]);
  assert.deepEqual(barDomain([[40, 60], [20, 30]], "stacked"), [0, 90]);
  assert.deepEqual(barDomain([[40, 60], [-10, -20], [-5, NaN]], "stacked"), [-20, 60]);
  assert.deepEqual(barDomain([[-3, -1]], "grouped"), [-3, 0]);
  assert.deepEqual(barDomain([[NaN], []], "stacked"), [0, 1]);
  assert.deepEqual(niceTicks([0, 90]), [0, 25, 50, 75, 100]);
  assert.deepEqual(niceTicks([-20, 60]), [-20, 0, 20, 40, 60]);
  assert.deepEqual(niceTicks([0, 0.3]), [0, 0.1, 0.2, 0.3]);
});

test("grouped stays the default layout and keeps the existing bar markup", () => {
  const markup = renderToStaticMarkup(<GroupedBarChart data={[{ label: "周一", values: [50, 100] }]} series={series.slice(0, 2)} />);
  assert.equal(markup, renderToStaticMarkup(<GroupedBarChart data={[{ label: "周一", values: [50, 100] }]} series={series.slice(0, 2)} layout="grouped" />));
  const document = parse(<GroupedBarChart data={[{ label: "周一", values: [50, 100] }]} series={series.slice(0, 2)} />);
  assert.ok(document.querySelector('[style="height:50%"]'));
  assert.ok(document.querySelector('[style="height:100%"]'));
  assert.equal(document.querySelectorAll("button").length, 0);
  assert.equal(document.querySelectorAll("[tabindex]").length, 0);
});

test("stacked bars share one column and split positive and negative stacks at zero", () => {
  const document = parse(<GroupedBarChart data={[{ label: "周一", values: [40, 20, -20] }]} series={series} layout="stacked" yAxisLabels="auto" />);
  const bars = Array.from(document.querySelectorAll<HTMLElement>(".forge-bar-segment"));
  assert.equal(bars.length, 3);
  // Domain [-20, 60] → zero sits at 25%; each 20 units is 25%.
  assert.deepEqual(bars.map((bar) => [bar.style.bottom, bar.style.height]), [["25%", "50%"], ["75%", "25%"], ["0%", "25%"]]);
  assert.ok(bars.every((bar) => bar.className.includes("rounded-sm")));
  assert.deepEqual(bars.map((bar) => bar.getAttribute("style")!.match(/translate:([^;]+)/)?.[1]), ["calc(1 * (100% + 0.5rem)) 0", "calc(0 * (100% + 0.5rem)) 0", "calc(-1 * (100% + 0.5rem)) 0"]);
  assert.deepEqual(Array.from(document.querySelectorAll(".absolute.left-0.-translate-y-1\\/2")).map((tick) => tick.textContent), ["-20", "0", "20", "40", "60"]);
});

test("hidden series leave the axis domain and the stacked totals", () => {
  const visibleAll = parse(<GroupedBarChart data={data} series={series} layout="stacked" yAxisLabels="auto" />);
  const withoutIncome = parse(<GroupedBarChart data={data} series={series} layout="stacked" yAxisLabels="auto" hiddenSeries={["收入"]} />);
  const ticks = (document: Document) => Array.from(document.querySelectorAll(".absolute.left-0.-translate-y-1\\/2")).map((tick) => tick.textContent);
  assert.deepEqual(ticks(visibleAll), ["-50", "0", "50", "100"]);
  assert.deepEqual(ticks(withoutIncome), ["-20", "0", "20", "40"]);
  const hiddenBar = withoutIncome.querySelector<HTMLElement>(".forge-bar-segment")!;
  assert.equal(hiddenBar.style.height, "0%");
  assert.equal(hiddenBar.style.opacity, "0");
});

test("the legend toggles series with aria-pressed and never hides the last visible series", async () => {
  const environment = await setup();
  try {
    const changes: string[][] = [];
    await environment.render(<GroupedBarChart data={data} series={series} showLegend defaultHiddenSeries={["退款"]} onHiddenSeriesChange={(next) => changes.push(next)} />);
    assert.deepEqual(legendButtons().map((button) => button.getAttribute("aria-pressed")), ["true", "true", "false"]);
    await act(async () => legendButtons()[0].click());
    assert.deepEqual(legendButtons().map((button) => button.getAttribute("aria-pressed")), ["false", "true", "false"]);
    assert.equal(legendButtons()[1].getAttribute("aria-disabled"), "true");
    await act(async () => legendButtons()[1].click());
    assert.equal(legendButtons()[1].getAttribute("aria-pressed"), "true");
    await act(async () => legendButtons()[2].click());
    assert.deepEqual(changes, [["退款", "收入"], ["收入"]]);
    assert.equal(legendButtons()[1].getAttribute("aria-disabled"), null);
  } finally { await environment.close(); }
});

test("controlled hidden series only change through the callback", async () => {
  const environment = await setup();
  try {
    const changes: string[][] = [];
    await environment.render(<GroupedBarChart data={data} series={series} showLegend hiddenSeries={[]} onHiddenSeriesChange={(next) => changes.push(next)} />);
    await act(async () => legendButtons()[2].click());
    assert.deepEqual(changes, [["退款"]]);
    assert.equal(legendButtons()[2].getAttribute("aria-pressed"), "true");
    await environment.render(<GroupedBarChart data={data} series={series} showLegend hiddenSeries={["收入", "支出", "退款"]} emptyLabel="暂无可见系列" />);
    assert.match(document.body.textContent!, /暂无可见系列/);
  } finally { await environment.close(); }
});

test("the value tooltip follows focus and lists visible values with the stacked total", async () => {
  const environment = await setup();
  try {
    await environment.render(<GroupedBarChart data={data} series={series} layout="stacked" showTooltip hiddenSeries={["支出"]} formatValue={(value) => `¥${value}`} />);
    const columns = Array.from(document.querySelectorAll<HTMLElement>('[tabindex="0"]'));
    assert.equal(columns.length, 2);
    assert.equal(columns[1].getAttribute("aria-label"), "周二，收入 ¥60，退款 ¥-20，合计 ¥40");
    await act(async () => columns[1].focus());
    const tooltip = columns[1].querySelector('[aria-hidden="true"]')!;
    assert.match(tooltip.textContent!, /收入¥60/);
    assert.doesNotMatch(tooltip.textContent!, /支出/);
    assert.match(tooltip.textContent!, /合计¥40/);
    await act(async () => columns[1].blur());
    assert.equal(columns[1].querySelector('[aria-hidden="true"]'), null);
  } finally { await environment.close(); }
});

test("without the new modes a negative reading keeps the original 8% bar and plain markup", () => {
  const markup = renderToStaticMarkup(<GroupedBarChart data={[{ label: "周一", values: [-10, 20] }]} series={series.slice(0, 2)} />);
  const document = parse(<GroupedBarChart data={[{ label: "周一", values: [-10, 20] }]} series={series.slice(0, 2)} />);
  assert.deepEqual(Array.from(document.querySelectorAll("span[style]")).map((bar) => bar.getAttribute("style")), ["height:8%", "height:100%"]);
  assert.doesNotMatch(markup, /forge-bar-segment|data-motion|bottom:/);
});

test("the auto axis draws from a zero baseline without a minimum bar height", () => {
  const document = parse(<GroupedBarChart data={[{ label: "周一", values: [0, 100] }]} series={series.slice(0, 2)} yAxisLabels="auto" />);
  assert.deepEqual(Array.from(document.querySelectorAll<HTMLElement>(".forge-bar-segment")).map((bar) => bar.style.height), ["0%", "100%"]);
});

test("series ids keep repeated labels independent", async () => {
  const environment = await setup();
  try {
    const twins: ChartMetricSeries[] = [{ id: "online", label: "收入", colorClass: "bg-fg-blue" }, { id: "store", label: "收入", colorClass: "bg-fg-violet" }, { label: "支出", colorClass: "bg-fg-red" }];
    const changes: string[][] = [];
    await environment.render(<GroupedBarChart data={data} series={twins} showLegend onHiddenSeriesChange={(next) => changes.push(next)} />);
    await act(async () => legendButtons()[0].click());
    assert.deepEqual(legendButtons().map((button) => button.getAttribute("aria-pressed")), ["false", "true", "true"]);
    assert.deepEqual(changes, [["online"]]);
    const unnamed = parse(<GroupedBarChart data={[{ label: "周一", values: [1, 2] }]} series={[series[0], series[0]]} showLegend hiddenSeries={["收入#1"]} />);
    assert.deepEqual(Array.from(unnamed.querySelectorAll("button")).map((button) => button.getAttribute("aria-pressed")), ["true", "false"]);
  } finally { await environment.close(); }
});

test("extreme values always produce a finite two-ended domain", () => {
  for (const domain of [[0, 1e-323], [-1e308, 1e308], [0, Number.MAX_VALUE], [-5e-324, 5e-324]] as [number, number][]) {
    const ticks = niceTicks(domain);
    assert.ok(ticks.length >= 2 && ticks.every(Number.isFinite), `${domain}: ${ticks}`);
    assert.ok(ticks[0] <= domain[0] && ticks[ticks.length - 1] >= domain[1] && ticks[0] < ticks[ticks.length - 1], `${domain}: ${ticks}`);
  }
  const overflow = divergingStack([[1e308, -1e308], [1e308, -1e308]]);
  assert.ok(overflow.flat().every((segment) => Number.isFinite(segment.start) && Number.isFinite(segment.end)));
  assert.ok(stackTotals([[1e308], [1e308]]).every(Number.isFinite));
  assert.ok(barDomain([[1e308], [1e308]], "stacked").every(Number.isFinite));
  for (const layout of ["grouped", "stacked"] as const) {
    const markup = renderToStaticMarkup(<GroupedBarChart data={[{ label: "极值", values: [1e308, 1e308, -1e308] }, { label: "微小", values: [1e-323, 0, 0] }]} series={series} layout={layout} yAxisLabels="auto" />);
    assert.doesNotMatch(markup, /NaN|Infinity/);
  }
});

test("keyboard focus keeps its tooltip after the pointer passes another category", async () => {
  const environment = await setup();
  try {
    await environment.render(<GroupedBarChart data={data} series={series} showTooltip />);
    const columns = Array.from(document.querySelectorAll<HTMLElement>('[tabindex="0"]'));
    await act(async () => columns[0].focus());
    await act(async () => columns[1].dispatchEvent(new window.MouseEvent("pointerover", { bubbles: true, relatedTarget: document.body })));
    assert.ok(columns[1].querySelector('[aria-hidden="true"]'));
    await act(async () => columns[1].dispatchEvent(new window.MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body })));
    assert.equal(document.activeElement, columns[0]);
    assert.ok(columns[0].querySelector('[aria-hidden="true"]'));
  } finally { await environment.close(); }
});

test("built-in text follows the locale", () => {
  const document = parse(<GroupedBarChart data={data} series={series} showLegend hiddenSeries={["收入", "支出", "退款"]} locale="en" />);
  assert.equal(document.querySelector('[role="group"]')?.getAttribute("aria-label"), "Series visibility");
  assert.match(document.body.textContent!, /All series are hidden/);
});

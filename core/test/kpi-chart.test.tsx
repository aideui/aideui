import assert from "node:assert/strict";
import { act } from "react";
import { KpiChart, type KpiChartProps } from "../src/components/ui/agent/kpi-chart";
import { press, setup, click } from "./helpers/dom";
import { test } from "./helpers/test";

const chart: KpiChartProps = {
  title:"收入", dates:["一","二","三"], dateLabels:["周一","周二","周三"], value:96400,
  series:[{label:"搜索",values:[4200,3900,5900]},{label:"广告",values:[3600,4400,4200]}],
  numberLocale:"en-US", formatOptions:{style:"currency",currency:"USD",notation:"compact", minimumFractionDigits:0, maximumFractionDigits:1},
};

test("KpiChart ranks each date independently and keeps series colors when ranks change", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<KpiChart {...chart} motion="none"/>));
    const plot = document.querySelector('[role="slider"]')!;
    const labels = () => document.querySelector('[role="tooltip"]')!;
    assert.equal(document.querySelector("strong")?.textContent, "$96.4k");
    assert.match(document.body.textContent!,/\$6k\$3k\$0/);
    assert.match(document.querySelector("path")!.getAttribute("d")!,/^M0 30 L50 35 L100 1.66/);
    await press(plot,"Home");
    assert.equal(labels().textContent,"周一搜索$4.2k广告$3.6k");
    const firstColor = labels().querySelector("i")!.className;
    await press(plot,"ArrowRight");
    assert.equal(labels().textContent,"周二广告$4.4k搜索$3.9k");
    assert.equal(labels().querySelectorAll("i")[1].className,firstColor);
    await press(plot,"End");
    assert.equal(labels().textContent,"周三搜索$5.9k广告$4.2k");
    await press(plot,"Escape");
    assert.equal(document.querySelector('[role="tooltip"]'),null);
    await click(document.querySelector("summary")!);
    assert.ok(document.querySelector("details")!.open);
  } finally { await env.cleanup(); }
});

test("KpiChart tracks captured touch scrubbing, clamps edges and dismisses on outside tap or cancellation", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<KpiChart {...chart}/>));
    const plot = document.querySelector<HTMLElement>('[role="slider"]')!;
    plot.getBoundingClientRect = () => new DOMRect(10, 0, 300, 124);
    let captured = 0;
    plot.setPointerCapture = id => { captured = id; };
    const touch = (type: string, clientX: number, node: HTMLElement = plot) => act(async () => {
      node.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX }), { pointerType:"touch", pointerId:7 }));
    });
    await touch("pointerdown", -20);
    assert.equal(captured,7);
    assert.equal(plot.getAttribute("aria-valuenow"),"1");
    await touch("pointermove",165);
    assert.equal(plot.getAttribute("aria-valuenow"),"2");
    await touch("pointermove",400);
    await touch("pointerup",400);
    assert.equal(plot.getAttribute("aria-valuenow"),"3");
    await touch("pointerdown",10,document.body);
    assert.equal(document.querySelector('[role="tooltip"]'),null);
    await touch("pointerdown",160);
    await touch("pointercancel",160);
    assert.equal(document.querySelector('[role="tooltip"]'),null);
  } finally { await env.cleanup(); }
});

test("KpiChart aligns single-day ticks and preserves isolated points after dismissal", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<KpiChart {...chart} dates={["一"]} motion="none" />));
  const plot = document.querySelector<HTMLElement>('[role="slider"]')!;
  assert.equal(plot.nextElementSibling?.querySelector("span")?.style.left,"50%");
  const hint = document.getElementById(plot.getAttribute("aria-describedby")!);
  assert.match(hint!.textContent!,/方向键/);
  await press(plot,"Home");
  assert.ok(document.querySelector('[role="tooltip"]'));
  await press(plot,"Escape");
  assert.equal(document.querySelector('[role="tooltip"]'),null);
  assert.equal(plot.querySelectorAll("span.rounded-full:not(.opacity-0)").length,2);
  await act(async () => env.root.render(<KpiChart {...chart} dates={["一","二","三","四"]} motion="none" />));
  const middle = plot.nextElementSibling?.querySelectorAll("span")[1];
  assert.ok(Math.abs(parseFloat(middle!.style.left) - 100 / 3) < .01);
});

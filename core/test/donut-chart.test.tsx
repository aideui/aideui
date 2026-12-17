import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act } from "react";
import { renderToString } from "react-dom/server";
import { DonutChart } from "../src/components/ui/charts/donut-chart";
import { setup, flush, press } from "./helpers/dom";

const nodeProtocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${nodeProtocol}test`);

type Segments = Parameters<typeof DonutChart>[0]["segments"];
type Mode = Parameters<typeof DonutChart>[0]["mode"];

const close = (actual: number, expected: number, message?: string) => assert.ok(Math.abs(actual - expected) < 1e-6, `${message ?? ""} expected ${expected}, got ${actual}`);

/** Static ring: percent widths of the first `count` conic stops plus whether a track stop follows. */
function staticArcs(segments: Segments, mode?: Mode) {
  const markup = renderToString(<DonutChart segments={segments} mode={mode} />);
  const gradient = markup.match(/conic-gradient\(([^;"]*)\)/)![1].replace(/&quot;/g, "");
  assert.doesNotMatch(gradient, /NaN|Infinity/);
  const stops = Array.from(gradient.matchAll(/([\d.e+-]+)% ([\d.e+-]+)%/g), match => [Number(match[1]), Number(match[2])]);
  return { widths: stops.slice(0, segments.length).map(([start, end]) => end - start), track: stops.length > segments.length ? stops[segments.length] : undefined };
}

/** Interactive ring: drawn dash length (gap added back) and start offset per segment. */
function interactiveArcs(segments: Segments, mode?: Mode) {
  const dom = new JSDOM(renderToString(<DonutChart interactive motion="none" segments={segments} mode={mode} />));
  const nodes = Array.from(dom.window.document.querySelectorAll("[data-chart-segment]"));
  const arcs = nodes.map(node => {
    const dash = Number(node.getAttribute("stroke-dasharray")!.split(" ")[0]);
    const offset = Number(node.getAttribute("stroke-dashoffset"));
    assert.ok(Number.isFinite(dash) && Number.isFinite(offset));
    return { drawn: dash, start: -offset };
  });
  dom.window.close();
  return arcs;
}

/** Gap removed from an interactive arc: only between several visible segments, never for a full circle. */
const expectedGap = (percent: number, visibleCount: number) => visibleCount > 1 && percent < 100 ? Math.min(0.8, percent * 0.1) : 0;

function assertRatios(segments: Segments, expected: number[], mode?: Mode) {
  const { widths } = staticArcs(segments, mode);
  const interactive = interactiveArcs(segments, mode);
  const visibleCount = expected.filter(percent => percent > 0).length;
  expected.forEach((percent, index) => {
    close(widths[index], percent, `static #${index}`);
    close(interactive[index].drawn, percent ? percent - expectedGap(percent, visibleCount) : 0, `interactive #${index}`);
    if (percent) assert.ok(interactive[index].drawn > 0, `interactive #${index} stays visible`);
  });
  let start = 0;
  expected.forEach((percent, index) => { close(interactive[index].start, start, `start #${index}`); start += percent; });
}

test("single segment defaults to progress out of 100 and leaves a track, identically static and interactive", () => {
  assertRatios([{ value: 60 }], [60]);
  assert.deepEqual(staticArcs([{ value: 60 }]).track, [60, 100]);
  const dom = new JSDOM(renderToString(<DonutChart interactive motion="none" segments={[{ value: 60 }]} />));
  assert.equal(dom.window.document.querySelectorAll("circle").length, 2, "track circle stays under the segment");
  dom.window.close();
});

test("composition mode lets a single positive segment fill the ring", () => {
  assertRatios([{ value: 60 }], [100], "composition");
  assert.equal(staticArcs([{ value: 60 }], "composition").track, undefined);
});

test("multiple segments default to composition by the enabled sum; progress mode keeps absolute percents", () => {
  assertRatios([{ value: 30 }, { value: 10 }], [75, 25]);
  assertRatios([{ value: 40 }, { value: 30 }, { value: 20 }], [400 / 9, 300 / 9, 200 / 9]);
  assertRatios([{ value: 40 }, { value: 30 }, { value: 20 }], [40, 30, 20], "progress");
  assert.deepEqual(staticArcs([{ value: 40 }, { value: 30 }, { value: 20 }], "progress").track, [90, 100]);
});

test("progress totals above 100 normalize to a full ring", () => {
  assertRatios([{ value: 150 }], [100]);
  assertRatios([{ value: 80 }, { value: 70 }], [160 / 3, 140 / 3], "progress");
});

test("disabled segments contribute zero and the rest redistribute in both renderings", () => {
  assertRatios([{ value: 25 }, { value: 25, disabled: true }, { value: 50 }], [100 / 3, 0, 200 / 3]);
  assert.equal(interactiveArcs([{ value: 25 }, { value: 25, disabled: true }, { value: 50 }])[1].drawn, 0);
  assertRatios([{ value: 60, disabled: true }], [0]);
  assert.deepEqual(staticArcs([{ value: 60, disabled: true }]).track, [0, 100]);
  assertRatios([{ value: 40 }, { value: 30, disabled: true }], [40, 0], "progress");
});

test("zero, negative and non-finite values are ignored without producing NaN", () => {
  assertRatios([{ value: 0 }, { value: -5 }, { value: NaN }, { value: Infinity }, { value: 10 }], [0, 0, 0, 0, 100]);
  assertRatios([{ value: 0 }, { value: 0 }], [0, 0]);
  assert.deepEqual(staticArcs([{ value: 0 }, { value: 0 }]).track, [0, 100]);
  assertRatios([{ value: -Infinity }], [0]);
  assertRatios([], []);
});

test("sums beyond Number.MAX_VALUE stay finite and proportional", () => {
  assertRatios([{ value: Number.MAX_VALUE }, { value: Number.MAX_VALUE }], [50, 50]);
  assertRatios([{ value: Number.MAX_VALUE }, { value: Number.MAX_VALUE / 3 }], [75, 25], "progress");
});

test("tiny positive slices keep exact ratios and never overlap", () => {
  for (const tiny of [1e-6, 0.01, 0.1]) {
    const total = tiny + 100;
    assertRatios([{ value: tiny }, { value: 100 }], [(tiny / total) * 100, (100 / total) * 100]);
    assertRatios([{ value: tiny }], [tiny], "progress");
  }
  const mixed = [{ value: 0.01 }, { value: 0.1 }, { value: 100 }];
  assertRatios(mixed, [(0.01 / 100.11) * 100, (0.1 / 100.11) * 100, (100 / 100.11) * 100]);
  const arcs = interactiveArcs(mixed);
  arcs.slice(1).forEach((arc, index) => assert.ok(arcs[index].start + arcs[index].drawn <= arc.start + 1e-9, `arc #${index} overlaps next`));
  assert.equal(interactiveArcs([{ value: 0 }, { value: 100 }])[0].drawn, 0);
});

test("server rendering exposes accessible toggle semantics, including re-enabling disabled segments", () => {
  const dom = new JSDOM(renderToString(<DonutChart interactive ariaLabel="Mix" motion="none" segments={[{ value: 2, label: "A" }, { value: 3, label: "B", disabled: true }]} />));
  const group = dom.window.document.querySelector('[role="group"]')!;
  assert.equal(group.getAttribute("aria-label"), "Mix");
  const buttons = Array.from(group.querySelectorAll('[role="button"]'));
  assert.deepEqual(buttons.map(node => node.getAttribute("aria-pressed")), ["true", "false"]);
  assert.deepEqual(buttons.map(node => node.getAttribute("tabindex")), ["0", "0"]);
  assert.equal(buttons[1].getAttribute("aria-label"), "B: 3");
  dom.window.close();
});

test("pointer and keyboard activation toggle and highlight segments", async () => {
  const { root, cleanup } = setup();
  try {
    const toggles: number[] = [], active: Array<number | undefined> = [];
    await act(async () => root.render(<DonutChart interactive motion="none" segments={[{ value: 1, label: "A" }, { value: 1, label: "B", disabled: true }]} onSegmentToggle={index => toggles.push(index)} onActiveIndexChange={index => active.push(index)} />));
    const [first, second] = Array.from(document.querySelectorAll("[data-chart-segment]")) as HTMLElement[];
    await act(async () => { first.dispatchEvent(new MouseEvent("pointerover", { bubbles: true })); });
    await act(async () => { document.querySelector("svg")!.dispatchEvent(new MouseEvent("pointerout", { bubbles: true, relatedTarget: document.body })); });
    assert.deepEqual(active, [0, undefined]);
    await act(async () => first.dispatchEvent(new MouseEvent("click", { bubbles: true })));
    await act(async () => second.focus());
    assert.equal(document.activeElement, second, "disabled segment stays focusable");
    await press(second, "Enter");
    await press(second, " ");
    await act(async () => { second.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", repeat: true, bubbles: true, cancelable: true })); });
    await press(second, "a");
    await flush();
    assert.deepEqual(toggles, [0, 1, 1]);
    assert.equal(active.at(-1), 1);
  } finally { await cleanup(); }
});

test("adding a segment animates fractions from cumulative starts without sweeping over existing arcs", async () => {
  const { root, cleanup } = setup();
  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 0;
  Object.assign(globalThis, {
    requestAnimationFrame: (callback: FrameRequestCallback) => { frames.set(++nextFrame, callback); return nextFrame; },
    cancelAnimationFrame: (id: number) => { frames.delete(id); },
  });
  const runFrame = (elapsed: number) => act(async () => {
    const pending = Array.from(frames.values());
    frames.clear();
    const now = performance.now() + elapsed;
    pending.forEach(callback => callback(now));
  });
  const arcs = () => Array.from(document.querySelectorAll("[data-chart-segment]")).map(node => ({
    drawn: Number(node.getAttribute("stroke-dasharray")!.split(" ")[0]),
    start: -Number(node.getAttribute("stroke-dashoffset")),
  }));
  try {
    await act(async () => root.render(<DonutChart interactive segments={[{ value: 60 }]} />));
    await runFrame(1000);
    close(arcs()[0].drawn, 60);
    await act(async () => root.render(<DonutChart interactive segments={[{ value: 60 }, { value: 40 }]} />));
    for (const elapsed of [50, 150, 250, 350]) {
      await runFrame(elapsed);
      const [first, second] = arcs();
      assert.ok(second.drawn < 40 - 0.8 - 1e-6, `frame at ${elapsed}ms is mid-animation, drawn ${second.drawn}`);
      close(first.start, 0, "existing arc stays anchored");
      close(second.start, 60, `new arc starts after the existing one at ${elapsed}ms`);
      assert.ok(second.start >= first.start + first.drawn, `arcs overlap at ${elapsed}ms`);
    }
    await runFrame(1000);
    const [first, second] = arcs();
    close(first.drawn, 60 - 0.8);
    close(second.start, 60);
    close(second.drawn, 40 - 0.8);
    assert.equal(frames.size, 0, "no frames stay queued after settling");
  } finally { await cleanup(); }
});

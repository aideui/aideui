import assert from "node:assert/strict";
import { act } from "react";
import { ToolCallLens } from "../src/components/ui/agent/tool-call-lens";
import { lensDuration, lensStats, lensWindow, type LensCall } from "../src/internal/tool-call-lens";
import { click, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const day = 86_400_000;
const end = Date.UTC(2026, 11, 17);
function call(at: number, latencyMs: number, status: LensCall["status"] = "ok"): LensCall {
  return { id: String(at), tool: "lookup", at, latencyMs, status };
}
const calls = [
  call(end - 30 * day, 85),
  call(end - 7 * day, 30),
  call(end - 3.5 * day, 60),
  call(end - 2.5 * day, 810, "slow"),
  call(end - day, 370, "error"),
  call(end - 1, 40),
  call(end, 980, "error"),
];

test("ToolCallLens excludes invalid samples and uses half-open UTC windows", () => {
  assert.equal(lensDuration("24h"), day);
  assert.equal(lensDuration("7d"), 7 * day);
  assert.equal(lensDuration("30d"), 30 * day);
  const invalid = [call(NaN, 100), call(end - 4, NaN), call(end - 3, -1), call(end - 2, Infinity)];
  assert.deepEqual(lensWindow([...calls, ...invalid], end - day, end), calls.slice(4, 6));
  assert.deepEqual(lensWindow(calls, end, end), []);
});

test("ToolCallLens computes nearest-rank percentiles without reordering source calls", () => {
  const samples = Object.freeze(Array.from({ length: 20 }, (_, i) =>
    call(i, 20 - i, i === 0 ? "error" : i < 3 ? "slow" : "ok")));
  assert.deepEqual(lensStats(samples), { count: 20, p50: 10, p95: 19, ok: 17, slow: 2, error: 1 });
  assert.deepEqual(lensStats([]), { count: 0, p50: 0, p95: 0, ok: 0, slow: 0, error: 0 });
});

async function mount() {
  const env = setup();
  try {
    await act(async () => env.root.render(<ToolCallLens calls={calls} end={end} motion="none" />));
    const chart = () => document.querySelector<HTMLElement>('[role="group"][tabindex="0"]')!;
    const key = async (key: string, shiftKey = false) => {
      await act(async () => {
        const target = chart();
        target.focus();
        target.dispatchEvent(new window.KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }));
      });
    };
    return {
      cleanup: env.cleanup,
      key,
      metric: (name: string) => document.querySelector(`[data-metric="${name}"]`)?.getAttribute("data-value"),
      clear: () => document.querySelector('button[aria-label="清除选区"]'),
      periods: () => [...document.querySelectorAll('[role="radio"]')],
      filters: () => [...document.querySelectorAll("button[aria-pressed]")],
    };
  } catch (error) {
    await env.cleanup();
    throw error;
  }
}

test("ToolCallLens filters are exclusive and period changes reset both filters and selection", async () => {
  const { cleanup, metric, periods, filters, key, clear } = await mount();
  try {
    assert.deepEqual(periods().map(el => el.textContent), ["24h", "7d", "30d"]);
    assert.equal(periods()[1].getAttribute("aria-checked"), "true");
    assert.equal(metric("count"), "5");
    assert.equal(metric("p50"), "60");
    assert.equal(metric("p95"), "810");
    assert.equal(metric("error"), "1");
    await click(filters()[1]);
    assert.equal(metric("count"), "1");
    assert.equal(metric("p50"), "810");
    await click(filters()[2]);
    assert.deepEqual(filters().map(el => el.getAttribute("aria-pressed")), ["false", "false", "true"]);
    assert.equal(metric("p95"), "370");
    await click(filters()[2]);
    assert.equal(metric("count"), "5");
    await key("Enter");
    assert.ok(clear());
    await click(periods()[0]);
    assert.equal(clear(), null);
    assert.equal(metric("count"), "2");
    await click(filters()[2]);
    await click(periods()[2]);
    assert.ok(filters().every(el => el.getAttribute("aria-pressed") === "false"));
    assert.equal(metric("count"), "6");
  } finally {
    await cleanup();
  }
});

test("ToolCallLens keyboard selection changes the metrics and supports Escape and clear", async () => {
  const { cleanup, key, clear, metric } = await mount();
  try {
    await key("Enter");
    assert.ok(clear());
    assert.equal(metric("count"), "1");
    assert.equal(metric("p95"), "60");
    await key("ArrowRight", true);
    assert.equal(metric("count"), "2");
    assert.equal(metric("p50"), "60");
    assert.equal(metric("p95"), "810");
    await key("ArrowLeft", true);
    assert.equal(metric("count"), "1");
    await key("ArrowRight");
    assert.equal(metric("p95"), "810");
    await key("Home");
    assert.equal(metric("p95"), "30");
    await key("End");
    assert.equal(metric("count"), "2");
    assert.equal(metric("error"), "1");
    await key("Escape");
    assert.equal(clear(), null);
    assert.equal(metric("count"), "5");
    await key("Enter");
    await click(clear()!);
    assert.equal(clear(), null);
    assert.equal(metric("count"), "5");
  } finally {
    await cleanup();
  }
});

test("ToolCallLens exposes keyboard details and avoids announcing empty latency", async () => {
  const { cleanup, key, filters } = await mount();
  try {
    await key("Enter");
    await key("ArrowDown");
    assert.match(document.querySelector('[role="tooltip"]')!.textContent!, /lookup.*60ms/);
    await key("Escape");
    await key("Enter");
    await click(filters()[2]);
    const message = document.querySelector('[role="status"]')!.textContent!;
    assert.match(message, /没有匹配/);
    assert.doesNotMatch(message, /p95/);
  } finally {
    await cleanup();
  }
});

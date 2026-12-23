import assert from "node:assert/strict";
import { act } from "react";
import { SourceMap } from "../src/components/ui/agent/source-map";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("SourceMap keeps overlapping quotes intact, suppresses unverified values and scopes selection to one document", async () => {
  const env = setup();
  const render = (text: string) => act(async () => env.root.render(
    <SourceMap title="账单" text={text} heading="确认付款" metadata="11 月" actions={<button type="button">暂停</button>} fields={[
      { id: "number", type: "string", quote: "INV-01", value: "INV-01" },
      { id: "suffix", type: "string", quote: "01", value: "01" },
      { id: "amount", type: "number", pending: true, quote: "01", value: 987 },
      { id: "vendor", type: "string", quote: "无依据", value: "虚构" },
    ]} />));
  const field = (id: string) => document.querySelector<HTMLButtonElement>(`[data-link-node="field-${id}"]`)!;
  try {
    await render("发票 INV-01");
    assert.equal(document.querySelector("article")!.textContent, "账单原文暂停确认付款11 月发票 INV-01");
    assert.match(field("amount").getAttribute("aria-label")!, /读取中/);
    assert.ok(field("amount").disabled && field("vendor").disabled);
    assert.doesNotMatch(document.body.innerHTML, /987|虚构/);
    await click(field("suffix"));
    const quotes = document.querySelectorAll("article button[aria-pressed]");
    assert.equal(quotes[1].getAttribute("aria-pressed"), "true");
    await click(quotes[1]);
    assert.equal(field("suffix").getAttribute("aria-pressed"), "false");
    await click(quotes[0]);
    assert.equal(field("number").getAttribute("aria-pressed"), "true");
    await render("副本 INV-01");
    assert.equal(field("number").getAttribute("aria-pressed"), "false");
  } finally { await env.cleanup(); }
});

test("SourceMap draws links in local SVG units inside a scaled preview", async () => {
  const env = setup();
  const prototype = window.HTMLElement.prototype;
  const original = prototype.getBoundingClientRect;
  const svg = window.SVGSVGElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(svg, "getScreenCTM");
  try {
    Object.defineProperty(svg, "getScreenCTM", { configurable: true, value: () => ({ a: 0.5, d: 0.25 }) });
    prototype.getBoundingClientRect = function () {
      if (this.hasAttribute("data-link-margin")) return new DOMRect(40, 50, 180, 60);
      if (this.dataset.linkNode === "source-id") return new DOMRect(70, 60, 0, 5);
      if (this.dataset.linkNode === "field-id") return new DOMRect(260, 70, 120, 10);
      return new DOMRect(40, 50, 340, 80);
    };
    await act(async () => env.root.render(
      <SourceMap title="账单" text="INV" fields={[{ id: "id", type: "string", quote: "INV", value: "INV" }]} />));
    assert.equal(document.querySelector("svg.overflow-visible path")?.getAttribute("d"), "M360 50 C400 50 400 100 440 100");
  } finally {
    prototype.getBoundingClientRect = original;
    if (descriptor) Object.defineProperty(svg, "getScreenCTM", descriptor);
    else Reflect.deleteProperty(svg, "getScreenCTM");
    env.cleanup();
  }
});

import assert from "node:assert/strict";
import { act } from "react";
import { ExtractionReview, type ExtractionDocument } from "../src/components/ui/agent/extraction-review";
import { setup, click, press, type } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const docs: ExtractionDocument[] = [
  { id: "ticket", title: "工单", text: "订单号 2189，客户要求退款。", fields: [
    { id: "order", type: "string", label: "订单", value: "2189", quote: "订单号 2189" },
    { id: "number", type: "string", label: "编号", value: "2189", quote: "2189" },
    { id: "external", type: "number", label: "金额", value: "320", quote: "", source: "订单系统", trail: ["查找订单", "orders.find(2189)", "查到 320 元"] },
  ] },
  { id: "invoice", title: "发票", text: "编号 7022", fields: [
    { id: "order", type: "string", label: "编号", value: "7021", quote: "7022", status: "wrong", correction: "7022", avoided: 5 },
  ] },
];
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;

test("choosing an overlapping quote prioritizes the selected field without duplicating source text", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<ExtractionReview documents={docs} animate />));
    assert.match(get("[data-link-node=field-number]").getAttribute("aria-label")!, /读取中/);
    await click(get("[data-link-node=field-number]"));
    assert.equal(get("[data-link-node=quote-number]").textContent, "2189");
    assert.equal(get("article p:last-child.whitespace-pre-wrap").textContent, docs[0].text);
    assert.match(get("aside").textContent!, /来自原文/);
    await click(get("[data-link-node=field-external]"));
    assert.match(get("aside").textContent!, /外部查询/);
    assert.equal(document.querySelectorAll("aside li").length, 3);
    assert.equal(document.querySelector("aside button"), null);
  } finally { await env.cleanup(); }
});

test("failure navigation scopes duplicate ids and Escape discards the unsaved correction", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<ExtractionReview documents={docs} onReview={(...args) => calls.push(args)} />));
    await click(get("del").closest("button")!);
    assert.match(get("aside").textContent!, /更正为 7022/);
    const flag = get("aside button:last-child");
    await click(flag);
    const input = document.querySelector("input")!;
    assert.equal(input.value, "7022");
    await type(input,"1234");
    await press(input,"Escape");
    assert.equal(document.querySelector("input"), null);
    assert.equal(document.activeElement, get("aside button:last-child"));
    await click(get("aside button"));
    assert.deepEqual(calls, [["invoice","order",null]]);
  } finally { await env.cleanup(); }
});

test("reading follows revealed fields and stops moving when the reviewer starts a correction", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<ExtractionReview documents={docs} animate onReview={() => {}} />));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 460)); });
    assert.equal(get("[data-link-node=field-number]").getAttribute("aria-pressed"), "true");
    await click(get("aside button:last-child"));
    const input = document.querySelector("input")!;
    await type(input,"2188");
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 460)); });
    assert.equal(document.querySelector("input")?.value, "2188");
    assert.equal(get("[data-link-node=field-number]").getAttribute("aria-pressed"), "true");
    assert.doesNotMatch(document.body.textContent!, /读取中/);
  } finally { await env.cleanup(); }
});

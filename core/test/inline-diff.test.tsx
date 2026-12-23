import assert from "node:assert/strict";
import { act } from "react";
import { InlineDiff, type InlineDiffSegment } from "../src/components/ui/agent/inline-diff";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const segments: InlineDiffSegment[] = [
  { type:"change", id:"intro", before:"好消息，", after:"" },
  { type:"same", text:"看板" },
  { type:"change", id:"verb", before:"开放", after:"上线" },
  { type:"change", id:"end", before:"", after:"。" },
];
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent?.includes(label))!;

test("batch decisions only resolve pending changes and undo restores the previous review", async () => {
  const env = setup();
  const applied: string[] = [];
  try {
    await act(async () => env.root.render(<InlineDiff segments={segments} defaultOpenId="intro" onApply={text => applied.push(text)} />));
    assert.equal(document.activeElement, document.body);
    assert.equal(get("[data-change=intro]").getAttribute("aria-expanded"),"true");
    await press(get("[data-change=verb]"),"n");
    await click(button("全部接受"));
    assert.equal(document.activeElement, button("撤销上一步"));
    assert.match(get("footer").textContent!, /已审完全部修改/);
    await click(button("应用"));
    assert.deepEqual(applied, ["看板开放。"]);
    await click(button("撤销上一步"));
    assert.match(get("[data-change=verb]").getAttribute("aria-label")!, /已拒绝/);
    assert.match(get("[data-change=intro]").getAttribute("aria-label")!, /待处理/);
    await click(get("button[aria-label=下一处]"));
    assert.equal(document.activeElement,get("[data-change=end]"));
  } finally { await env.cleanup(); }
});

test("a multiline change anchors below its last fragment, fits the paragraph and accepts shortcuts in its actions", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<InlineDiff segments={segments} />));
    const target = get("[data-change=verb]");
    const paragraph = get("p");
    const popup = target.nextElementSibling as HTMLElement;
    Object.defineProperty(paragraph, "offsetWidth", {value:300});
    Object.defineProperty(popup, "offsetWidth", {value:200});
    paragraph.getBoundingClientRect = () => new DOMRect(0,0,300,100);
    target.getClientRects = () => [new DOMRect(220,20,80,18),new DOMRect(0,42,90,18)] as unknown as DOMRectList;
    await click(target);
    assert.equal(popup.style.left,"0px");
    assert.equal(popup.style.top,"66px");
    Object.defineProperty(popup, "offsetHeight", {value:36});
    const bottom = window.innerHeight;
    paragraph.getBoundingClientRect = () => new DOMRect(0,bottom-100,300,100);
    target.getClientRects = () => [new DOMRect(220,bottom-42,80,18),new DOMRect(0,bottom-20,90,18)] as unknown as DOMRectList;
    window.dispatchEvent(new Event("scroll"));
    assert.equal(popup.dataset.side,"top");
    assert.equal(popup.style.left,"100px");
    assert.equal(popup.style.top,"16px");
    await press(document.activeElement!,"y");
    assert.match(target.getAttribute("aria-label")!, /已接受/);
    assert.equal(target.getAttribute("aria-expanded"),"false");
    assert.equal(document.activeElement, target);
    await click(button("撤销上一步"));
    assert.equal(document.activeElement, get("button[aria-label=下一处]"));
  } finally { await env.cleanup(); }
});

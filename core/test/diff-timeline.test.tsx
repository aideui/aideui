import assert from "node:assert/strict";
import { act } from "react";
import { DiffTimeline } from "../src/components/ui/agent/diff-timeline";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const edits = [
  { at: 6, file: "hero.tsx", lineCounts: { added: 22, removed: 3 }, added: ["<Hero />"], removed: ["<Banner />"] },
  { at: 32, file: "hero.png", binary: true, added: [], removed: [] },
  { at: 226, file: "hero.tsx", lineCounts: { added: 296, removed: 91 }, added: ["<Footer />"], removed: [] },
];

test("DiffTimeline starts empty, plays, seeks binary edits and reports full counts from excerpts", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<DiffTimeline edits={edits} autoPlay />));
    const slider = document.querySelector<HTMLElement>('[role="slider"]')!;
    const position = () => slider.getAttribute("aria-valuenow");
    assert.equal(position(), "0");
    assert.match(document.body.textContent!, /等待首次编辑/);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 500)); });
    assert.equal(position(), "1");
    await press(slider, "End");
    assert.match(document.querySelector("li")!.textContent!, /hero.tsx\+318 −94/);
    assert.match(document.body.textContent!, /净增 \+224/);
    await press(slider, "Escape");
    assert.match(document.body.textContent!, /3:46/);
    await click(document.querySelectorAll("li button")[1]);
    assert.equal(position(), "2");
    assert.match(slider.textContent!, /二进制文件/);
    assert.equal(slider.querySelector("pre"), null);
    await press(slider, "Home");
    assert.match(slider.textContent!, /\+22 −3/);
    assert.match(slider.querySelector("pre")!.textContent!, /Hero/);
  } finally { await env.cleanup(); }
});

test("DiffTimeline follows a captured touch and keeps the chosen edit when released", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<DiffTimeline edits={edits} motion="none" autoPlay />));
    const slider = document.querySelector<HTMLElement>('[role="slider"]')!;
    slider.getBoundingClientRect = () => new DOMRect(0, 0, 226, 156);
    let pointer = 0;
    slider.setPointerCapture = id => { pointer = id; };
    slider.hasPointerCapture = id => id === pointer;
    const touch = (type: string, clientX: number) => act(async () => {
      slider.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, clientX }), { pointerType: "touch", pointerId: 7, isPrimary: true }));
    });
    await touch("pointerdown", 6);
    assert.equal(slider.getAttribute("aria-valuenow"), "1");
    await touch("pointermove", 35);
    await touch("pointerup", 35);
    assert.equal(slider.getAttribute("aria-valuenow"), "2");
  } finally { await env.cleanup(); }
});

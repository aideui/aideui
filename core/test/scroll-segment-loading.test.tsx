import assert from "node:assert/strict";
import { act } from "react";
import { ButtonGroup, Loading, ScrollArea, Skeleton } from "../src";
import { setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("scroll edges are opt-in, with overflow tab stops managed by the primitive", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<ScrollArea ariaLabel="Sources" fadeEdges focusOnOverflow orientation="both">one</ScrollArea>));
  const viewport = document.querySelector<HTMLElement>('[aria-label="Sources"]')!;
  assert.equal(viewport.dataset.forgeFadeEdges, "true");
  assert.equal(viewport.tabIndex, -1);
  await act(async () => env.root.render(<ScrollArea ariaLabel="Sources">one</ScrollArea>));
  assert.equal(viewport.tabIndex, 0);
  assert.equal(viewport.dataset.forgeFadeEdges, undefined);
});

test("delayed loading reserves space without announcing a fast request", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (loading: boolean, delay: number) => act(async () => env.root.render(
    <Loading loading={loading} delay={delay} fallback={<Skeleton lines={2} />}>Results</Loading>));
  await render(true, 1000);
  assert.equal(document.querySelectorAll(".forge-skeleton").length, 2);
  assert.equal(document.querySelector("[role=status]")?.textContent, "");
  assert.equal(document.querySelector(".forge-loading")?.getAttribute("data-visible"), "false");
  await render(false, 1000);
  assert.equal(document.querySelector("[role=status]"), null);
  assert.match(document.body.textContent!, /Results/);
  await render(true, 10);
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 40)); });
  assert.equal(document.querySelectorAll("[role=status]").length, 1);
  assert.equal(document.querySelector("[role=status]")?.textContent, "加载中");
  assert.equal(document.querySelector(".forge-loading")?.getAttribute("data-visible"), "true");
});

test("drag previews segments, cancel restores selection, release selects only once", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: number[] = [];
  await act(async () => env.root.render(<ButtonGroup draggable variant="underline" motion="none"
    items={[{ label: "One", count: 0 }, { label: "Two", badge: "New" }]} onChange={i => changes.push(i)} />));
  const [first, second] = document.querySelectorAll("button");
  [first, second].forEach((button, i) => {
    button.getBoundingClientRect = () => ({ left: i * 100, width: 100 } as DOMRect);
  });
  const point = (type: string, clientX: number) => act(async () => {
    const event = new MouseEvent(type, { bubbles: true, clientX, button: 0, detail: 1 });
    Object.assign(event, { pointerId: 1, isPrimary: true, pointerType: "mouse" });
    first.dispatchEvent(event);
  });
  await point("pointerdown", 40);
  await point("pointermove", 165);
  assert.equal(second.hasAttribute("data-indicated"), true);
  assert.equal(first.getAttribute("aria-pressed"), "true");
  await point("pointercancel", 165);
  assert.equal(first.hasAttribute("data-indicated"), true);
  assert.deepEqual(changes, []);
  await point("pointerdown", 40);
  await point("pointermove", 165);
  await point("pointerup", 165);
  await point("click", 165);
  assert.deepEqual(changes, [1]);
  assert.match(first.textContent!, /0/);
  assert.match(second.textContent!, /New/);
});

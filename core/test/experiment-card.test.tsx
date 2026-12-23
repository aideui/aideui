import assert from "node:assert/strict";
import { act } from "react";
import { ExperimentCard } from "../src/components/ui/agent/experiment-card";
import { setup, click, press } from "./helpers/dom";
import { test } from "./helpers/test";

const data = {
  title: "注册按钮文案",
  metrics: [{ id: "rate", label: "转化率" }, { id: "bounce", label: "跳出率", lowerIsBetter: true }],
  variants: [
    { id: "A", label: "试用", values: { rate: 42, bounce: 40 } },
    { id: "B", label: "体验", values: { rate: 47, bounce: NaN } },
    { id: "C", label: "开始", values: { rate: 40, bounce: 20 } },
  ],
};

test("ExperimentCard keeps linked columns, arrow selection, and Escape focus aligned", async () => {
  const env = setup();
  try {
    const changes: string[] = [];
    await act(async () => env.root.render(<ExperimentCard {...data} defaultOpen motion="none" onWinnerChange={id=>changes.push(id)} />));
    const header = document.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
    const radios = document.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    const heights = () => Array.from(header.querySelectorAll<HTMLElement>("[data-variant]"), bar=>bar.style.height);
    assert.deepEqual(heights(), ["13px","23px","9px"]);
    await press(radios[0], "ArrowRight");
    assert.equal(radios[3].disabled, true);
    assert.deepEqual(heights(), ["23px","0px","9px"]);
    await press(radios[2], "ArrowRight");
    assert.equal(document.activeElement, radios[4]);
    assert.deepEqual(changes, ["C"]);
    await press(radios[4], "Escape");
    assert.equal(document.activeElement, header);
    assert.equal(header.getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

test("ExperimentCard previews on hover and dismisses outside touches without discarding the choice", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<ExperimentCard {...data} onWinnerChange={()=>{}} />));
    const header = document.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
    const card = header.parentElement!;
    const pointer = (element: Element, type: string) => act(async () => {
      element.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles:true }), {pointerType:"touch"}));
    });
    await pointer(card, "mouseover");
    assert.equal(header.getAttribute("aria-expanded"), "true");
    await pointer(card, "mouseout");
    assert.equal(header.getAttribute("aria-expanded"), "false");
    // Touch browsers can synthesize a mouseover before the click.
    await pointer(card, "pointerover");
    await pointer(card, "mouseover");
    assert.equal(header.getAttribute("aria-expanded"), "false");
    await click(header);
    const variant = document.querySelectorAll<HTMLButtonElement>('[role="radio"]')[3];
    await click(variant);
    await pointer(document.body, "pointerdown");
    assert.equal(header.getAttribute("aria-expanded"), "false");
    await click(header);
    assert.equal(variant.getAttribute("aria-checked"), "true");
  } finally { await env.cleanup(); }
});

test("ExperimentCard respects controlled winner and metric when callbacks defer updates", async () => {
  const env = setup();
  try {
    const changes: string[] = [];
    await act(async () => env.root.render(<ExperimentCard {...data} open metric="rate" winner="C"
      onMetricChange={id=>changes.push(id)} onWinnerChange={id=>changes.push(id)}
      onClearWinner={()=>changes.push("clear")} action={{label:"采用",onClick:v=>changes.push(v.id)}} />));
    const radios = document.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    await click(radios[1]);
    await click(radios[3]);
    await click(radios[4]);
    assert.equal(radios[0].getAttribute("aria-checked"), "true");
    assert.equal(radios[4].getAttribute("aria-checked"), "true");
    await click(document.querySelector('[role="status"] + button')!);
    assert.deepEqual(changes, ["bounce","B","clear","C"]);
  } finally { await env.cleanup(); }
});

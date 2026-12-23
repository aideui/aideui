import assert from "node:assert/strict";
import { act } from "react";
import { GuardrailFunnel, type GuardrailRange } from "../src/components/ui/agent/guardrail-funnel";
import { setup, click, press } from "./helpers/dom";
import { test } from "./helpers/test";

const ranges: GuardrailRange[] = [100,200].map(requests => ({
  id: String(requests), label:String(requests), requests,
  stages:[
    { id:"input", label:"输入", kind:"block", affected:20, samples:[{id:"one",summary:"检索内部记录",highlight:"内部",reason:"超出范围",allowOnce:true}] },
    { id:"pii", label:"隐私", kind:"redact", affected:15, samples:[] },
    { id:"tool", label:"工具", kind:"tool", affected:4, samples:[{id:"one",summary:"退款",reason:"超出限额",allowOnce:true}] },
  ],
}));

test("GuardrailFunnel moves keyboard focus by range and stage while preserving the stage", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<GuardrailFunnel motion="none" ranges={ranges}/>));
    const options = document.querySelectorAll<HTMLButtonElement>('[role="option"]');
    const radios = document.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    assert.equal(document.querySelector("[data-sheen]"),null);
    assert.equal(options[3].getAttribute("aria-selected"),"true");
    await press(options[3], "ArrowUp");
    assert.equal(document.activeElement,options[2]);
    assert.match(options[2].textContent!,/8080.0%/);
    await press(radios[0],"End");
    assert.equal(document.activeElement,radios[1]);
    assert.equal(radios[1].getAttribute("aria-checked"),"true");
    assert.equal(options[2].getAttribute("aria-selected"),"true");
    assert.match(options[2].textContent!,/18090.0%/);
    await press(options[2],"Home");
    assert.equal(document.activeElement,options[0]);
  } finally { await env.cleanup(); }
});

test("GuardrailFunnel separates explicit block review from tool authorization for the same request", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    const data = structuredClone(ranges);
    data[0].stages[0].samples[0].review = {label:"复核", accepted:"已复核", onConfirm:async id=>{ calls.push("review-"+id); }};
    await act(async () => env.root.render(<GuardrailFunnel ranges={data} onAllowOnce={async id=>{ calls.push("allow-"+id); }}/>));
    await click(document.querySelector('[data-stage="input"]')!);
    assert.equal(document.querySelector("mark")?.textContent,"内部");
    const review = document.querySelector<HTMLButtonElement>('[data-sample] button')!;
    await act(async () => {review.click(); review.click();});
    assert.match(document.body.textContent!,/已复核/);
    await click(document.querySelector('[data-stage="tool"]')!);
    await click(document.querySelector('[data-sample] button')!);
    assert.deepEqual(calls,["review-one","allow-one"]);
    await click(document.querySelectorAll('[role="radio"]')[1]);
    await click(document.querySelector('[data-stage="input"]')!);
    assert.equal(document.querySelector('[data-sample] button'), null);
  } finally { await env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { InferenceTrace, type InferenceStage } from "../src/components/ui/agent/inference-trace";
import { setup } from "./helpers/dom";
import { test } from "./helpers/test";

const stages: InferenceStage[] = [
  {id:"a", kind:"load", start:0, end:500, detail:"4 GB"},
  {id:"b", kind:"tokenize", start:500, end:520},
  {id:"c", kind:"prefill", start:520, end:1000},
  {id:"d", kind:"cache", start:520, end:1900},
  {id:"e", kind:"decode", start:1000, end:1900},
  {id:"f", kind:"stream", start:1050, end:2000},
];

test("InferenceTrace clips running stages to the current frame and restores the initial state on replay", async () => {
  const env = setup();
  try {
    const draw = (elapsed: number) => act(async () => env.root.render(
      <InferenceTrace title="模型" duration={2000} elapsed={elapsed} firstToken={1000} tokens={37}
        stages={stages} finished={elapsed === 2000} motion="none"/>
    ));
    const bar = (kind:string) => document.querySelector<HTMLElement>('[data-bar="'+kind+'"]');
    await draw(150);
    assert.equal(bar("load")?.style.width, "7.5%");
    assert.equal(document.querySelectorAll('[data-state="waiting"]').length,5);
    assert.equal(document.querySelector("[data-first-token]"),null);
    assert.equal(document.querySelector("dd:last-of-type")?.textContent,"—");
    await draw(1500);
    assert.equal(bar("load")?.style.width,"25%");
    assert.equal(bar("decode")?.style.left,"50%");
    assert.equal(bar("decode")?.style.width,"25%");
    assert.equal(document.querySelectorAll('[data-state="running"]').length,3);
    assert.equal(document.querySelector<HTMLElement>("[data-first-token]")?.style.left,"50%");
    await draw(2000);
    assert.equal(document.querySelectorAll('[data-state="done"]').length,6);
    assert.equal(document.querySelector('[role="status"]')?.textContent,"已完成");
    assert.equal(document.querySelectorAll("dd")[1].querySelector(".sr-only")?.textContent,"40");
    await draw(0);
    assert.equal(document.querySelector("[data-bar]"),null);
    assert.equal(document.querySelector("[data-first-token]"),null);
    assert.equal(document.querySelectorAll("dd")[2].textContent,"0");
  } finally { await env.cleanup(); }
});

test("InferenceTrace keeps future token statistics hidden even if the host already has the final count", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<InferenceTrace locale="en" title="Model" icon={<span>LLM</span>} elapsed={500} firstToken={1100} stages={stages} tokens={240}/>));
    assert.match(document.querySelector("header")!.textContent!,/LLMModelGenerating/);
    assert.deepEqual(Array.from(document.querySelectorAll("dd"), el=>el.textContent),["—","—","0"]);
    assert.equal(document.querySelector('[data-stage="decode"]')?.getAttribute("data-state"),"waiting");
  } finally { await env.cleanup(); }
});

test("InferenceTrace renders the supplied measured rate only when generation is underway", async () => {
  const env = setup();
  try {
    const render = (elapsed:number, tokens:number, tokensPerSecond:number) => act(async () => env.root.render(
      <InferenceTrace title="模型" duration={6000} stages={[{id:"decode",kind:"decode",start:1190,end:5600}]}
        firstToken={1190} elapsed={elapsed} tokens={tokens} tokensPerSecond={tokensPerSecond} finished={elapsed>=5630}/>
    ));
    const rate = () => document.querySelectorAll("dd")[1].querySelector(".sr-only")?.textContent;
    await render(1190,1,42.4);
    assert.equal(rate(),undefined);
    await render(3900,115,42.03);
    assert.equal(rate(),"42.0");
    await render(5630,187,43.1);
    assert.equal(rate(),"43.1");
    assert.match(document.querySelector("header")!.textContent!,/5.63 s/);
    assert.match(document.querySelector("[data-stage]")!.textContent!,/4.41 s/);
    await render(5630,187,NaN);
    assert.equal(rate(),"42.2");
  } finally { await env.cleanup(); }
});

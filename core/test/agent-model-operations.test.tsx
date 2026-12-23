import assert from "node:assert/strict";
import { act } from "react";
import { MeteringChart, ModelFit, ModelPull, ModelRouter } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(label: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent === label || b.getAttribute("aria-label") === label);
  assert.ok(el, label);
  return el;
}

test("metering splits thirds without losing a percentage point", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<MeteringChart title="API" motion="none" live days={[
    { id: "d", date: "Day", volume: 9, categories: ["A","B","C"].map(label => ({ label, events: 1 })) },
  ]} />));
  await click(button("Day · 3"));
  assert.match(document.querySelector("[role=tooltip]")!.textContent!, /A34%B33%C33%/);
  await press(button("Day · 3"), "Escape");
  assert.equal(document.querySelector("[role=tooltip]"), null);
});

test("fit counts exact capacity and distinguishes a missing estimate", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<ModelFit title="Host" total={32} available={16} quantizations={["Q4","Q8"]}
    models={[{ id: "a", name: "A", requirements: { Q4: 16, Q8: 24 } }, { id: "b", name: "B", requirements: { Q4: 20 } }]} />));
  assert.match(document.body.textContent!, /1\/2/);
  await click(button("Q8"));
  assert.match(document.body.textContent!, /内存不足.*暂无估算.*0\/2/);
  await press(button("Q8"), "ArrowRight");
  assert.equal(button("Q4").getAttribute("aria-checked"),"true");
  assert.match(document.querySelector("output")!.textContent!, /1\/2/);
});

test("fit uses free memory as the 62% marker, roves focus and freezes previews", async t => {
  const env = setup();
  t.after(env.cleanup);
  const changes: string[] = [];
  const render = (preview: boolean) => act(async () => env.root.render(
    <ModelFit preview={preview} title="Host" total={36} available={28} quantizations={["Q4","Q5","Q8"]}
      onQuantizationChange={q => changes.push(q)}
      models={[{id:"a",name:"A",requirements:{Q4:14,Q5:28,Q8:75}}]} />
  ));
  await render(false);
  const bar = () => document.querySelector<HTMLElement>("[data-fit-bar]")!;
  assert.equal(bar().style.width, "31%");
  await press(button("Q4"), "ArrowDown");
  assert.equal(document.activeElement,button("Q5"));
  assert.equal(button("Q4").tabIndex,-1);
  assert.equal(bar().style.width,"62%");
  await press(button("Q5"), "End");
  assert.equal(bar().style.width,"100%");
  assert.equal(document.querySelector("li")!.dataset.fit,"no");
  await press(button("Q8"), "Home");
  assert.deepEqual(changes,["Q5","Q8","Q4"]);
  await render(true);
  assert.equal(document.querySelectorAll('[role="radio"]:disabled').length,3);
  assert.equal(bar().style.transition,"");
});

test("pull clamps oversized chunks and gates retry and run by stage", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  const render = (stage: "pull" | "failed" | "ready") => act(async () => env.root.render(<ModelPull title="Model" stage={stage} bytesPerSecond={25}
    layers={[{ id: "a", name: "A", size: 100, received: 150 }, { id: "b", name: "B", size: 300, received: 100 }]}
    onRun={() => calls.push("run")} onRetry={() => calls.push("retry")} />));
  await render("pull");
  assert.match(document.body.textContent!, /50%.*8 秒剩余/);
  assert.equal(document.querySelector("button"), null);
  await render("failed");
  await click(button("重试"));
  await render("ready");
  await click(button("运行"));
  assert.deepEqual(calls, ["retry","run"]);
});

test("router normalizes shares and unlocks after rejected deployment", async t => {
  const env = setup();
  t.after(env.cleanup);
  const values: number[] = [];
  await act(async () => env.root.render(<ModelRouter title="Route" motion="none"
    routes={[{ id: "a", name: "A", price: .01, p95: 1000 }, { id: "b", name: "B", price: .02, p95: 800 }]}
    policies={[{ id: "p", label: "Price", weights: { a: 2, b: 1 } }, { id: "empty", label: "Empty", weights: {} }]}
    onDeploy={async config => { values.push(config.shares.a); if (values.length === 1) throw new Error("Test"); }} />));
  assert.equal(document.querySelector("output")?.textContent, "$0.0133");
  assert.equal(document.querySelector("animateMotion"), null);
  await click(button("部署"));
  assert.match(document.body.textContent!, /部署失败/);
  await click(button("部署"));
  assert.deepEqual(values, [2/3,2/3]);
  assert.match(document.body.textContent!, /已部署/);
  await click(button("Empty"));
  assert.equal(button("部署").disabled, true);
});


test("metering switches dates with End and Home without a pointer", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<MeteringChart title="Calls" motion="none"
    days={["Mon","Tue"].map((date,i)=>({id:date,date,volume:2,categories:[{label:"A",events:i}]}))}/>));
  await press(button("Mon · 0"),"End");
  assert.equal(document.activeElement,button("Tue · 1"));
  assert.match(document.querySelector("[role=tooltip]")!.textContent!,/Tue.*100%/);
  await press(button("Tue · 1"),"Home");
  assert.match(document.querySelector("[role=tooltip]")!.textContent!,/Mon.*0%/);
});

test("per-route fallback blocks loops, reverts changes and persists the deployed switch", async t => {
  const env=setup();
  t.after(env.cleanup);
  const deployments:unknown[]=[];
  await act(async()=>env.root.render(<ModelRouter title="Route" initialSource="a" initialFallback="b" motion="none"
    routes={[{id:"a",name:"A",price:.01,p95:500},{id:"b",name:"B",price:.02,p95:700}]}
    policies={[{id:"basic",label:"Basic",weights:{a:1,b:1}},{id:"fast",label:"Fast",weights:{a:1}}]}
    onDeploy={async config=>{deployments.push(config);}}/>));
  const target=document.querySelectorAll("select")[1];
  assert.equal(button("部署").disabled,true);
  await act(async()=>{target.value="a";target.dispatchEvent(new window.Event("change",{bubbles:true}));});
  assert.equal(button("部署").disabled,true);
  assert.match(document.body.textContent!,/不同的回退模型/);
  await click(button("还原"));
  assert.equal(target.value,"b");
  await click(document.querySelector<HTMLButtonElement>("[role=switch]")!);
  assert.equal(target.disabled,true);
  await click(button("部署"));
  assert.deepEqual(deployments,[{policy:"basic",source:"a",fallback:"b",fallbackEnabled:false,shares:{a:.5,b:.5}}]);
  await click(button("Fast"));
  await click(button("还原"));
  assert.equal(target.disabled,true);
  assert.equal(button("Basic").getAttribute("aria-pressed"),"true");
});

test("model download clamps invalid samples without leaking NaN into the progress display", async t=>{
  const env=setup();
  t.after(env.cleanup);
  await act(async()=>env.root.render(<ModelPull title="Model" stage="pull" bytesPerSecond={Infinity}
    layers={[{id:"x",name:"Bad",size:NaN,received:100},{id:"y",name:"Weight",size:500,received:NaN}]}/>));
  assert.doesNotMatch(document.body.innerHTML,/NaN|Infinity/);
  assert.equal(document.querySelectorAll("[role=progressbar]")[1].getAttribute("aria-valuenow"),"0");
});

test("metering keeps one tab stop, ties details to the selected day and clears them on Escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<MeteringChart title="Calls" motion="none" live
    days={["Mon","Tue","Wed"].map((date,i)=>({id:date,date,volume:2,categories:[{label:"A",events:1000+i}]}))}/>));
  const stops = () => Array.from(document.querySelectorAll<HTMLButtonElement>("[role=group] button")).filter(b=>b.tabIndex===0);
  assert.deepEqual(stops(),[button("Mon · 1000")]);
  const deferred = button("Tue · 1001");
  const focus = deferred.focus;
  deferred.focus = () => {};
  await press(stops()[0],"ArrowRight");
  deferred.focus = focus;
  const selected = button("Tue · 1001");
  assert.deepEqual(stops(),[selected]);
  assert.equal(selected.getAttribute("aria-describedby"), document.querySelector("[role=tooltip]")?.id);
  await press(selected,"Escape");
  assert.deepEqual(stops(),[selected]);
  assert.equal(selected.hasAttribute("aria-describedby"),false);
  assert.equal(button("Wed · 1002").getAttribute("aria-current"),"date");
});

test("model pull names shards and reports per-layer verification and loading", async t => {
  const env = setup();
  t.after(env.cleanup);
  const layers = ["1/2", "2/2"].map(part => ({id:part, name:"权重", part, size:100, received:100}));
  await act(async()=>env.root.render(<ModelPull title="Model" layers={layers} stage="verify" verifiedLayers={1}/>));
  assert.deepEqual([...document.querySelectorAll('[role="progressbar"]')].map(el=>el.getAttribute("aria-label")),["权重 1/2","权重 2/2"]);
  assert.match(document.body.textContent!,/正在校验.*已校验 1\/2/);
  await act(async()=>env.root.render(<ModelPull title="Model" layers={layers} stage="load" loadPercent={125}/>));
  assert.match(document.querySelector('[role="status"]')!.textContent!,/加载 100%/);
});

test("router preserves live revision, route order and price when reverting a policy", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<ModelRouter title="流量策略" environment="chat-prod" version={14}
    initialSource="a" initialFallback="b" motion="none"
    routes={[{id:"a",name:"One",price:.01,p95:500},{id:"b",name:"Two",price:.02,p95:700}]}
    policies={[{id:"live",label:"均衡",weights:{a:1,b:1}},{id:"cheap",label:"成本",weights:{a:3,b:1}}]}/>));
  assert.match(document.querySelector("footer")!.textContent!, /v14.*chat-prod/);
  assert.deepEqual(Array.from(document.querySelectorAll<HTMLSpanElement>("tbody th span[title]"), m => m.title),["One","Two"]);
  await click(button("成本"));
  assert.equal(document.querySelector("output")?.textContent, "$0.0125");
  assert.equal(document.querySelector("tbody td")?.textContent, "75%");
  await click(button("还原"));
  assert.equal(document.querySelector("output")?.textContent, "$0.0150");
  assert.equal(document.querySelector("tbody td")?.textContent, "50%");
});

test("metering supports touch scrubbing and dismisses on cancellation or outside press", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<MeteringChart title="Calls" motion="none" live
    days={["Mon","Tue","Wed"].map((date,i)=>({id:date,date,volume:2,categories:[{label:"A",events:20+i}]}))}/>));
  const plot = document.querySelector<HTMLElement>('[role="group"]')!;
  plot.getBoundingClientRect = () => new DOMRect(10, 0, 300, 168);
  const first = button("Mon · 20");
  const touch = (type:string,clientX:number,target:HTMLElement=first) => act(async () => {
    target.dispatchEvent(Object.assign(new MouseEvent(type,{bubbles:true,clientX}),{pointerType:"touch",pointerId:1}));
  });
  await touch("pointerdown",20);
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!,/Mon/);
  await touch("pointermove",450);
  assert.match(document.querySelector('[role="tooltip"]')!.textContent!,/Wed/);
  await touch("pointercancel",450);
  assert.equal(document.querySelector('[role="tooltip"]'),null);
  await touch("pointerdown",20);
  await touch("pointerdown",0,document.body);
  assert.equal(document.querySelector('[role="tooltip"]'),null);
  assert.equal(first.hasAttribute("aria-describedby"),false);
});

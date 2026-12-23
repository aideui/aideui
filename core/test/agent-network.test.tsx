import assert from "node:assert/strict";
import { act } from "react";
import { AgentFlameGraph, AgentMetroMap, AgentOverlapMap, AgentQueue } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(name: string) {
  const el = Array.from(document.querySelectorAll("button")).find(b => b.textContent === name || b.getAttribute("aria-label") === name);
  assert.ok(el, name);
  return el;
}

test("flame switches inclusive widths, zooms and retries only the selected span", async t => {
  const env = setup();
  t.after(env.cleanup);
  let retry = "";
  const child = { id: "a", label: "A", failed: true, ms: 5, tokens: 10, cost: 1 };
  await act(async () => env.root.render(<AgentFlameGraph title="Run" root={{ id: "root", label: "Run", ms: 10, tokens: 10, cost: 4, children: [child] }} onRetry={s => { retry = s.id; }} />));
  assert.equal(button("A").style.width, "50%");
  await click(button("费用"));
  assert.equal(button("A").style.width, "25%");
  await click(button("A"));
  await click(button("重试"));
  assert.equal(retry, "a");
  await click(button("Run"));
  assert.doesNotMatch(document.body.textContent!, /重试/);
});

test("metro shares a station, respects reduced motion and sends both decisions", async t => {
  const env = setup();
  t.after(env.cleanup);
  const decisions: boolean[] = [];
  await act(async () => env.root.render(<AgentMetroMap title="Run" motion="none"
    stops={[{ id: "a", label: "A", x: 10, y: 40 }, { id: "b", label: "B", x: 50, y: 50, status: "waiting" }]}
    lines={["L1","L2"].map(id => ({ id, label: id, running: true, stops: ["a","b"] }))}
    onDecision={(_, ok) => decisions.push(ok)} />));
  assert.equal(document.querySelector("animateMotion"), null);
  await click(button("B"));
  assert.equal(document.activeElement, button("批准"));
  assert.match(document.body.textContent!, /L1 · L2/);
  await click(button("拒绝"));
  await click(button("批准"));
  assert.deepEqual(decisions, [false, true]);
});

test("metro separates shared track, pauses at a gate and restores keyboard focus from a route", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (status:"waiting"|"rejected"|"approved") => act(async () => env.root.render(
    <AgentMetroMap title="交付" onDecision={() => {}} stops={[
      {id:"a",label:"开始",x:10,y:50},
      {id:"b",label:"签核",x:50,y:50,status},
      {id:"c",label:"发布",x:90,y:50},
    ]} lines={[
      {id:"one",label:"规划",stops:["a","b","c"],at:"c",running:true},
      {id:"two",label:"质检",stops:["b","a"],idle:true},
    ]} />));
  await render("waiting");
  const paths = document.querySelectorAll('path[opacity=".22"]');
  assert.equal(paths.length,2);
  assert.match(paths[0].getAttribute("d")!,/226/);
  assert.match(paths[1].getAttribute("d")!,/230/);
  assert.match(document.querySelector("animateMotion")!.getAttribute("path")!,/380 228$/);
  const line = button("规划");
  await click(line);
  assert.equal(document.querySelectorAll('[role="dialog"] ol li').length,3);
  await press(button("关闭"),"Escape");
  assert.equal(document.activeElement,line);
  const gate = button("签核");
  await click(gate);
  await click(button("拒绝"));
  await render("rejected");
  assert.equal(document.activeElement,button("关闭"));
  await press(button("关闭"),"Escape");
  assert.equal(document.activeElement,gate);
  assert.equal(document.querySelector("animateMotion"),null);
  await render("approved");
  assert.match(document.querySelector("animateMotion")!.getAttribute("path")!,/684 228$/);
});

test("overlap highlights all three participants and preserves the routing order independently of tab priority", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentOverlapMap motion="none" title="发布" agents={["甲","乙","丙","丁","戊"].map((name,i) => ({
    id:name, name, model:"Codex", side:i < 2 ? "left" : "right",
  }))} conflicts={[
    { id:"doc",label:"文档",agents:["甲","丁"],severity:"info",detail:"重复编辑" },
    { id:"price",label:"价格",agents:["甲","乙","丙"],severity:"decision",detail:"三方定价不一致" },
  ]} />));
  const price = button("价格"), doc = button("文档");
  assert.equal(document.querySelector("button"),price);
  assert.ok(parseFloat(doc.style.top)<parseFloat(price.style.top));
  assert.match(document.body.textContent!,/戊 · 无冲突/);
  await act(async () => price.focus());
  assert.equal(document.querySelectorAll('path[opacity="1"]').length,3);
  assert.equal(document.querySelectorAll('path[stroke-dasharray="3 3"]').length,2);
  assert.equal(document.querySelector("clipPath"),null);
  await click(price);
  const dialog = document.querySelector('[role="dialog"]')!;
  assert.equal(dialog.id,price.getAttribute("aria-controls"));
  assert.equal(dialog.querySelectorAll("li").length,3);
  await act(async () => { document.body.dispatchEvent(new MouseEvent("pointerdown",{bubbles:true})); });
  assert.equal(document.querySelector('[role="dialog"]'),null);
});

test("overlap prioritizes decisions and closes details on escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentOverlapMap title="Team" agents={[{ id: "a", name: "A", model: "M", side: "left" }]}
    conflicts={[{ id: "i", label: "Info", agents: ["a"], detail: "Note", severity: "info" },
      { id: "d", label: "Decide", agents: ["a"], detail: "Merge", severity: "decision" }]} />));
  assert.equal(document.querySelector("button"), button("Decide"));
  await click(button("Decide"));
  assert.match(document.body.textContent!, /Merge/);
  await press(button("Decide"), "Escape");
  assert.doesNotMatch(document.body.textContent!, /Merge/);
  assert.equal(document.activeElement,button("Decide"));
  const agent = button("A · M · 2 项冲突");
  await click(agent);
  const dialog = document.querySelector('[role="dialog"]')!;
  assert.match(dialog.textContent!,/Merge/);
  assert.match(dialog.textContent!,/Note/);
  await press(button("关闭"),"Escape");
  assert.equal(document.activeElement,agent);
});

test("queue sorts urgent jobs first, pins changes and bounds workers", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = (finished: boolean) => act(async () => env.root.render(<AgentQueue title="Jobs" motion="none"
    jobs={[{ id: "1", title: "Normal", status: "waiting" }, { id: "2", title: "High", high: true, status: finished ? "done" : "waiting" }]}
    workers={1} onWorkersChange={() => {}} paused onPausedChange={() => {}} depth={[1,2]} throughput={1} waitP95={2} />));
  await render(false);
  assert.ok(button("减少工作位").disabled);
  assert.equal(document.querySelector("header button")?.getAttribute("aria-pressed"),"true");
  assert.ok(document.querySelector("button[data-job][aria-pressed]") === button("High · 排队"));
  assert.equal(button("Normal · 排队").tabIndex,-1);
  await press(button("High · 排队"),"End");
  assert.equal(document.activeElement,button("Normal · 排队"));
  await press(button("Normal · 排队"),"Home");
  assert.equal(document.activeElement,button("High · 排队"));
  await click(button("High · 排队"));
  await render(true);
  assert.match(document.body.textContent!, /High · 完成/);
  await press(button("关闭"),"Escape");
  assert.equal(document.activeElement,button("Normal · 排队"));
});

test("flame graph navigates the tree, retries with R and returns to the parent", async t => {
  const env = setup();
  t.after(env.cleanup);
  const calls: string[] = [];
  const child = { id: "a", label: "Read", failed: true, ms: 5, tokens: 10, cost: 1 };
  await act(async () => env.root.render(<AgentFlameGraph title="Run" locale="en" root={{ id: "root", label: "Root", ms: 10,
    tokens: 20, cost: 4, children: [child,{ ...child, id:"b", label:"Write", failed:false }] }} onRetry={span => calls.push(span.id)} />));
  const item = (name: string) => document.querySelector<HTMLButtonElement>('[role="treeitem"][aria-label="'+name+'"]')!;
  await press(item("Root"),"ArrowDown");
  assert.equal(document.activeElement,item("Read"));
  await press(item("Read"),"r");
  await press(item("Read"),"ArrowRight");
  assert.equal(document.activeElement,item("Write"));
  await press(item("Write"),"r");
  assert.deepEqual(calls,["a"]);
  await click(item("Write"));
  assert.equal(document.querySelectorAll('[role="treeitem"]').length,1);
  await press(item("Write"),"Escape");
  assert.equal(document.querySelectorAll('[role="treeitem"]').length,3);
  await press(button("Time"),"ArrowRight");
  assert.equal(button("Tokens").getAttribute("aria-checked"),"true");
});

test("flame uses live axis headroom, anchors details at the row and repacks by cost", async t => {
  const env = setup();
  t.after(env.cleanup);
  const child = { id: "one", label: "Compile", startMs: 60000, ms: 30000, tokens: 20, cost: 1 };
  await act(async () => env.root.render(<AgentFlameGraph title="Run" root={{ id:"root",label:"Build",running:true,
    ms: 108000, tokens: 40, cost: 4, children: [child] }} />));
  const childNode = button("Compile");
  const rootNode = document.querySelector<HTMLElement>('[data-span="root"]')!;
  assert.equal(rootNode.style.width,"90%");
  assert.equal(childNode.style.width,"25%");
  assert.equal(childNode.style.left,"50%");
  await press(rootNode,"End");
  assert.equal(document.activeElement,childNode);
  assert.equal(document.querySelector<HTMLElement>('[role="tooltip"]')?.style.top,"44px");
  await press(childNode,"/");
  assert.equal(document.activeElement?.getAttribute("type"),"search");
  await press(document.activeElement!,"Escape");
  assert.equal(document.activeElement,childNode);
  await click(button("费用"));
  assert.equal(childNode.style.left,"0%");
  assert.equal(childNode.style.width,"25%");
});

test("flame pinch zoom and pinch back keep the selected path and handle canceled touches", async t => {
  const env = setup();
  t.after(env.cleanup);
  const child = { id: "one", label: "Compile", ms: 500, tokens: 20, cost: 1 };
  await act(async () => env.root.render(<AgentFlameGraph title="Run" root={{ id:"root",label:"Build",
    ms: 1000, tokens: 40, cost: 4, children: [child] }} />));
  const gesture = async (width: number, canceled = false) => {
    const target = document.querySelector('[role="treeitem"][data-span="one"]')!;
    await act(async () => {
      for (const event of ["touchstart","touchmove",canceled ? "touchcancel" : "touchend"]) {
        target.dispatchEvent(Object.assign(new Event(event,{ bubbles:true }),{
          touches:[{clientX:0,clientY:0},{clientX:event === "touchstart" ? 100 : width,clientY:0}],
        }));
      }
    });
  };
  const count = () => document.querySelectorAll('[role="treeitem"]').length;
  await gesture(140,true);
  assert.equal(count(),2);
  await gesture(140);
  assert.equal(count(),1);
  await gesture(60);
  assert.equal(count(),2);
});

test("flame counts concurrent search coverage once and guards modified shortcuts", async t => {
  const env = setup();
  t.after(env.cleanup);
  const item = { ms: 60, tokens: 20, cost: 1 };
  let retries = 0;
  await act(async () => env.root.render(<AgentFlameGraph motion="none" title="任务" root={{
    ...item, id: "root", label: "任务", ms: 100, running: true, children: [
      { ...item, id: "a", label: "模型甲", startMs: 0, failed: true },
      { ...item, id: "b", label: "模型乙", startMs: 30 },
    ],
  }} onRetry={() => { retries++; }} />));
  assert.ok(document.querySelector('section[data-motion="none"]'));
  const failed = button("模型甲");
  await act(async () => {
    failed.dispatchEvent(new KeyboardEvent("keydown", { key: "r", altKey: true, bubbles: true }));
    failed.dispatchEvent(new KeyboardEvent("keydown", { key: "r", repeat: true, bubbles: true }));
  });
  assert.equal(retries, 0);
  await press(failed, "/");
  const search = document.querySelector("input")!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(search, "模型");
    search.dispatchEvent(new InputEvent("input", { bubbles: true }));
  });
  assert.equal(document.querySelector("output")?.textContent, "匹配 2 · 90%");
  await press(button("耗时"), "End");
  assert.equal(document.activeElement, button("费用"));
  await press(button("费用"), "Home");
  assert.equal(document.activeElement, button("耗时"));
});

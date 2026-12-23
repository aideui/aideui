import assert from "node:assert/strict";
import { act } from "react";
import { AgentBranches } from "../src/components/ui/agent/agent-branches";
import { AgentConsensus } from "../src/components/ui/agent/agent-consensus";
import { AgentFinder } from "../src/components/ui/agent/agent-finder";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(b => b.textContent === label || b.getAttribute("aria-label") === label)!;

test("lead waits for the last sibling before joining", async () => {
  const env = setup();
  try {
    const groups = [[5, 9].map(end => ({ id: String(end), name: "agent", task: "review", tokens: 40, start: 1, end }))];
    const render = (elapsed: number) => act(async () => env.root.render(
      <AgentBranches title="Report" lead="Lead" duration={10} elapsed={elapsed} groups={groups} leadTokens={12} contextLimit={100} />
    ));
    await render(5);
    assert.match(document.body.textContent!, /等待 1 个助手/);
    await render(9);
    assert.match(document.body.textContent!, /主线执行中/);
  } finally { await env.cleanup(); }
});

test("consensus counts one vote per agent and explains outstanding objections", async () => {
  const env = setup();
  try {
    const agents = ["a","b","c"].map(id => ({ id, name: id }));
    const votes = agents.map(a => ({ agentId: a.id, optionId: "a", reason: "yes" }));
    await act(async () => env.root.render(<AgentConsensus agents={agents} options={agents} question="Which?"
      rounds={[[votes[0], votes[0]], [votes[0], votes[1], { ...votes[2], optionId: "b", reason: "cost" }], votes]} />));
    assert.match(document.body.textContent!, /未过半/);
    await click(button("下一轮"));
    assert.match(document.body.textContent!, /多数支持 a/);
    assert.match(document.body.textContent!, /cost/);
    const voter = document.querySelector<HTMLButtonElement>("button[aria-pressed]")!;
    await click(voter);
    assert.match(document.querySelector("footer")!.textContent!, /yes/);
    await press(voter, "Escape");
    assert.match(document.querySelector("footer")!.textContent!, /cost/);
    await click(button("下一轮"));
    assert.match(document.body.textContent!, /全票通过/);
    assert.ok(button("下一轮").disabled);
  } finally { await env.cleanup(); }
});

test("consensus preserves unchanged ballots, retracts revisions and stops looping on manual navigation", async (t: import("node:test").TestContext) => {
  const env = setup();
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const tick = (ms: number) => act(async () => { t.mock.timers.tick(ms); });
  const agents = Array.from("abcde", id => ({ id, name: id }));
  const rounds = ["abbac", "abbaa", "aabaa"].map(ids =>
    agents.map(({ id }, i) => ({ agentId: id, optionId: ids[i], reason: id + "说明" })));
  const status = () => document.querySelector("header [role=status]")!.textContent!;
  try {
    await act(async () => env.root.render(<AgentConsensus autoPlay loop question="选哪个" agents={agents} options={agents.slice(0, 3)} rounds={rounds} />));
    for (let i = 0; i < 5; i++) {
      assert.ok(status().includes(i + "/5"));
      await tick(1000);
    }
    assert.match(status(), /未达成共识/);
    await tick(1340);
    assert.equal(document.querySelectorAll('animate[values="1 0;0 1"]').length, 1);
    assert.equal(document.querySelectorAll("animateMotion").length, 1);
    assert.match(status(), /4\/5/);
    await tick(660);
    assert.match(status(), /3\/5 同意/);
    await tick(340);
    await tick(660);
    assert.match(status(), /4\/5 同意/);
    assert.match(document.querySelector("footer")!.textContent!, /c 有异议 · c说明/);
    await tick(6999);
    assert.match(status(), /4\/5 同意/);
    await tick(1);
    assert.match(status(), /0\/5/);
    await act(async () => { button("下一轮").click(); });
    await tick(16000);
    assert.match(status(), /3\/5 同意/);
  } finally {
    t.mock.timers.reset();
    await env.cleanup();
  }
});

test("finder aggregates nested failures and drops forward history after branching", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentFinder title="Run" entries={["one", "two"].map(id => ({
      kind: "agent", id, name: id, status: "done", tokens: 10,
      children: [{ kind: "call", id: id + "-call", name: id + "-call", input: "in", output: "out", status: "failed", tokens: 9 }],
    }))} />));
    assert.match(document.body.textContent!, /失败调用2Tokens38/);
    await click(button("one完成"));
    await click(button("后退"));
    await click(button("two完成"));
    assert.ok(button("前进").disabled);
    assert.match(document.body.textContent!, /two-call/);
    assert.doesNotMatch(document.body.textContent!, /one-call/);
  } finally { await env.cleanup(); }
});

test("AgentBranches supports controlled playback, seeking and opening task details", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const groups = [[{ id: "a", name: "Research", task: "Read sources", start: 1, end: 7, tokens: 48000 }]];
    await act(async () => env.root.render(<AgentBranches title="Report" lead="Lead" duration={10} elapsed={4} groups={groups}
      leadTokens={3000} contextLimit={200000} windowSeconds={8} locale="en" playing
      onPlayingChange={value => calls.push(value)} onSeek={value => calls.push(value)} />));
    await click(button("Pause"));
    assert.match(document.body.textContent!, /24k/);
    await click(button("Research · Read sources · Running"));
    assert.match(document.querySelector('p[role="status"]')!.textContent!, /0:01–0:07/);
    const input = document.querySelector("input")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(input, "8");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    assert.deepEqual(calls, [false, 8]);
  } finally { await env.cleanup(); }
});

test("Finder list uses one focus stop, returns to the parent and opens Quick Look", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentFinder locale="en" title="Run" entries={["a","b"].map(id => ({
      kind:"agent",id,name:id,status:"done",tokens:1,children:[{kind:"call",id:id+"1",name:"Read",tokens:4,input:"Notes",output:"Ready",status:"done"}],
    }))} />));
    await click(button("List"));
    const icons = () => document.querySelectorAll<HTMLButtonElement>("[data-finder-item]");
    await press(icons()[0],"End");
    assert.equal(document.activeElement,icons()[1]);
    assert.equal(document.querySelectorAll('[data-finder-item][tabindex="0"]').length,1);
    await press(icons()[1],"ArrowRight");
    assert.match(icons()[0].textContent!,/Read/);
    await press(icons()[0],"Backspace");
    assert.equal(icons().length,2);
    await press(icons()[0]," ");
    assert.match(document.querySelector('[role="dialog"]')!.textContent!,/Read/);
  } finally { await env.cleanup(); }
});

test("Finder reserves the drop point for pointer and Alt+arrow moves without opening the folder", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentFinder title="运行" entries={["规划","开发"].map(id => ({
      id, name:id, kind:"agent", tokens:1, status:"running", children:[],
    }))} />));
    const [first, second] = document.querySelectorAll<HTMLButtonElement>("[data-finder-item]");
    const area = first.parentElement!.parentElement!;
    Object.defineProperties(area, { clientWidth: { value: 220 }, scrollHeight: { value: 110 } });
    first.getBoundingClientRect = () => new DOMRect(0,0,100,100);
    second.getBoundingClientRect = () => new DOMRect(106,0,100,100);
    await act(async () => {
      for (const type of ["pointerdown", "pointermove", "pointerup"]) {
        first.dispatchEvent(new MouseEvent(type, { bubbles:true, clientX:type === "pointerdown" ? 10 : 116, clientY:10 }));
      }
      first.click();
    });
    assert.equal(first.style.transform, "translate(106px,0px)");
    assert.equal(second.style.transform, "translate(-106px,0px)");
    assert.equal(document.querySelector("h4")?.textContent,"运行");
    await click(button("整理图标"));
    await act(async () => {
      first.dispatchEvent(new KeyboardEvent("keydown", { key:"ArrowRight", altKey:true, bubbles:true, cancelable:true }));
    });
    assert.equal(first.style.transform,"translate(106px,0px)");
    assert.equal(second.style.transform,"translate(-106px,0px)");
  } finally { await env.cleanup(); }
});

test("Finder long press and keyboard menus keep the icon as the only tab stop and restore focus", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentFinder title="运行" entries={[{
      id:"a", name:"开发", kind:"agent", tokens:1, status:"running", children:[],
    }]} />));
    const item = document.querySelector<HTMLButtonElement>("[data-finder-item]")!;
    assert.equal(item.parentElement!.tabIndex, -1);
    await act(async () => {
      item.focus();
      item.dispatchEvent(new KeyboardEvent("keydown", { key:"F10", shiftKey:true, bubbles:true, cancelable:true }));
    });
    const menu = () => document.querySelector<HTMLElement>('[role="menuitem"]')!;
    assert.equal(menu().textContent,"打开");
    await press(menu(),"Escape");
    assert.equal(document.activeElement,item);
    await act(async () => {
      item.dispatchEvent(Object.assign(new Event("touchstart",{bubbles:true}), {touches:[{clientX:8,clientY:10}]}));
      await new Promise(resolve => setTimeout(resolve, 550));
      item.dispatchEvent(new Event("touchend",{bubbles:true}));
      item.click();
    });
    assert.equal(menu().textContent,"打开");
    assert.equal(document.querySelector("h4")?.textContent,"运行");
  } finally { await env.cleanup(); }
});

test("sliding branches keep quarter-minute marks, replay focus order and timed task totals", async () => {
  const env = setup();
  const groups = [[{
    id: "market", name: "市场调研", task: "调研", start: 6, end: 24, tokens: 60,
    tasks: [{ label: "检索", start: 8, end: 14, tokens: 20 }, { label: "阅读", start: 14, end: 24, tokens: 40 }],
  }], [{ id: "review", name: "复核", task: "核对", start: 46, end: 54, tokens: 30 }]];
  const render = (elapsed: number) => act(async () => env.root.render(<AgentBranches title="报告" lead="主笔"
    groups={groups} duration={64} elapsed={elapsed} windowSeconds={48} contextLimit={35} leadTokens={6}
    loop playing onPlayingChange={() => undefined} />));
  try {
    await render(19);
    for (const label of ["−45s", "−30s", "−15s", "检索", "阅读"]) assert.ok(document.body.textContent!.includes(label));
    const tabbable = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).filter(item => !item.disabled && item.tabIndex === 0);
    assert.deepEqual(tabbable.slice(0, 3).map(item => item.getAttribute("aria-label")), ["暂停", "主笔", "市场调研 · 调研 · 执行中"]);
    assert.equal(button("复核 · 核对 · 已完成").tabIndex, -1);
    assert.ok(button("市场调研 40 / 35 tokens 超出上限"));
    await act(async () => tabbable[2].focus());
    assert.ok(document.querySelector('g[stroke-width="2.5"]'));
    await click(tabbable[2]);
    await press(tabbable[2], "Escape");
    assert.equal(tabbable[2].getAttribute("aria-pressed"), "false");
    await render(24.5);
    assert.match(document.body.textContent!, /已汇合 1 组/);
    assert.ok(document.querySelector('path[stroke-dasharray="9 110"]'));
  } finally { await env.cleanup(); }
});

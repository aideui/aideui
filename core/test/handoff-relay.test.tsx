import assert from "node:assert/strict";
import { act } from "react";
import { HandoffRelay, type HandoffRelayProps } from "../src/components/ui/agent/handoff-relay";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const run: HandoffRelayProps = {
  title: "核对工单",
  agents: [
    {id:"a",name:"分诊",role:"路由",model:"Haiku",mark:"000101111",activity:"识别意图"},
    {id:"b",name:"调研",role:"分析",model:"Opus",mark:"111111101",activity:"核对数据"},
  ],
  events: [
    {agentId:"a",label:"收到请求",seconds:0,cost:0},
    {agentId:"a",label:"确定范围",seconds:0.9,cost:0.004},
    {agentId:"b",label:"检索工单",seconds:2,cost:0.01},
    {agentId:"b",label:"归纳结论",seconds:3,cost:0.08},
  ],
};
const get = (selector: string) => document.querySelector<HTMLElement>(selector)!;

test("static relay previews hold the supplied time and expose only events up to it", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<HandoffRelay {...run} autoPlay intervalMs={100} previewAt={1.7}/>));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 140)); });
    assert.equal(document.querySelectorAll("ol li").length, 2);
    assert.match(get("header").textContent!, /1.7s<\$0.01/);
    assert.match(get("[role=status]").textContent!, /识别意图/);
    assert.equal(get("[data-link-node=a]").closest("button")?.getAttribute("aria-current"), "step");
  } finally { await env.cleanup(); }
});

test("jumping to a waiting agent seeks to its first event, pauses and keeps manual playback available", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<HandoffRelay {...run} />));
    await click(get("[data-link-node=b]").closest("button")!);
    const jump = [...document.querySelectorAll("button")].find(node => node.textContent?.includes("跳转到 2.0s"))!;
    await click(jump);
    assert.match(get("li[aria-current]").textContent!, /分诊 → 调研/);
    assert.match(get("header").textContent!, /2.0s\$0.01/);
    await click(get('button[title="下一步"]'));
    assert.match(get("[role=status]").textContent!, /4 \/ 4/);
    await click(get('button[title="重置"]'));
    assert.match(get("[role=status]").textContent!, /1 \/ 4/);
  } finally { await env.cleanup(); }
});

test("relay has one keyboard stop, skips unused agents and restores focus after inspecting a card", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<HandoffRelay {...run}
      agents={[run.agents[0], { id: "idle", name: "等待", role: "观察", mark: "100110001" }, run.agents[1]]}/>));
    const [first, unused, last] = document.querySelectorAll<HTMLButtonElement>('[role="group"] button');
    assert.equal(first.tabIndex, 0);
    assert.equal(last.tabIndex, -1);
    assert.ok(unused.disabled);
    const press = (key: string) => act(async () => {
      document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key }));
    });
    await act(async () => first.focus());
    await press("ArrowRight");
    assert.equal(document.activeElement, last);
    assert.equal(first.tabIndex, -1);
    await press("ArrowRight");
    assert.equal(document.activeElement, first);
    await press("End");
    assert.equal(document.activeElement, last);
    await press("Home");
    assert.equal(document.activeElement, first);
    await press("ArrowLeft");
    assert.equal(document.activeElement, last);
    await click(last);
    await click(get('[aria-label="关闭"]'));
    assert.equal(last.tabIndex, 0);
    assert.equal(document.activeElement, last);
  } finally { await env.cleanup(); }
});

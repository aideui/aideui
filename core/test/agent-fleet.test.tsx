import assert from "node:assert/strict";
import { act } from "react";
import { AgentFleet, type FleetAgent } from "../src/components/ui/agent/agent-fleet";
import { AgentInbox } from "../src/components/ui/agent/agent-ops";
import { AgentIssueStack } from "../src/components/ui/agent/agent-issue-stack";
import { setup, press, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (text: string) => [...document.querySelectorAll("button")].find(node => node.textContent?.startsWith(text) || node.getAttribute("aria-label") === text)!;

test("fleet counts descendants once, answers a leaf and replaces its tree on lead change", async () => {
  const env = setup();
  try {
    const agent = (id: string, children?: FleetAgent[]): FleetAgent => ({ id, name: id, model: "model", task: "work", cost: 1, duration: 1000, status: children ? "running" : "needs-you", children });
    const calls: string[] = [];
    const agents = [agent("Lead", [agent("Child", [agent("Leaf")])]), agent("Other", [agent("Writer")])];
    await act(async () => env.root.render(<AgentFleet agents={agents} onAnswer={id => calls.push(id)} />));
    assert.match(document.querySelector("header")!.textContent!, /\$5\.00/);
    assert.equal(document.querySelectorAll("path[pathLength]").length, 2);
    assert.equal(document.querySelector("path[pathLength] animate")?.getAttribute("dur"), "0.42s");
    await click(button("回复 · Leaf"));
    assert.deepEqual(calls, ["Leaf"]);
    assert.equal(button("Lead").getAttribute("aria-controls"), document.querySelector("[role=tree]")?.parentElement?.id);
    await press(button("Lead"), "ArrowDown");
    assert.equal(document.activeElement, button("Other"));
    await press(button("Other"), "Home");
    assert.equal(document.activeElement, button("Lead"));
    await click(button("Other"));
    assert.equal(document.querySelectorAll("path[pathLength]").length, 1);
    assert.doesNotMatch(document.body.textContent!, /Leaf/);
    assert.ok(button("回复 · Writer"));
  } finally { await env.cleanup(); }
});

test("fleet opens a scoped task popover, returns focus on Escape, and retries the selected failure", async () => {
  const env = setup();
  try {
    const build: FleetAgent = { id:"build", name:"构建助手", task:"签名超时", status:"failed", cost:.06, model:"Aide", duration:180000, steps:["打包","签名"] };
    const lead: FleetAgent = { ...build, id:"release", name:"交付负责人", status:"running", children:[build] };
    const calls: string[][] = [];
    await act(async () => env.root.render(<AgentFleet agents={[{ ...lead,id:"other", name:"发布负责人", children:[] }, lead]}
      defaultAgentId="release" onTaskAction={(...args) => calls.push(args)} />));
    assert.equal(button("交付负责人").getAttribute("aria-expanded"),"true");
    const card = button("构建助手");
    await act(async () => card.focus());
    await click(card);
    const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
    assert.match(dialog().textContent!,/1\/2 已完成/);
    assert.match(dialog().textContent!,/打包/);
    await press(button("重试"), "Escape");
    assert.equal(document.activeElement,card);
    await click(button("处理 · 构建助手"));
    await click(button("重试"));
    assert.deepEqual(calls,[["build","retry"]]);
    assert.equal(dialog(),null);
  } finally { await env.cleanup(); }
});

test("board partitions by state and retains task identity across list switch", async () => {
  const env = setup();
  try {
    const tasks = [{ id: "f", title: "Export", status: "failed" as const }, { id: "a", title: "Refund", status: "needs-you" as const, recent: ["Step"] }];
    const calls: string[] = [];
    const render = (view: "board" | "list") => act(async () => env.root.render(<AgentInbox tasks={tasks} view={view} onApprove={id => calls.push(id)} onRetry={id => calls.push(id)} />));
    await render("board");
    assert.equal(document.querySelectorAll("h4").length, 3);
    assert.equal(document.querySelectorAll('section[aria-label="待你处理"] li[data-status]').length, 2);
    await click(button("Refund"));
    await press(button("批准"), "Escape");
    assert.equal(document.activeElement, button("Refund"));
    await click(button("Refund"));
    await click(button("批准"));
    await click(button("Export"));
    await render("list");
    await click(button("重试"));
    assert.deepEqual(calls, ["a", "f"]);
  } finally { await env.cleanup(); }
});

test("inbox moves an expanded task to running without retaining its approval", async () => {
  const env = setup();
  try {
    const render = (status: "needs-you" | "running") => act(async () => env.root.render(
      <AgentInbox view="board" defaultOpenId="r" tasks={[{ id: "r", status, title: "Refund", recent: ["Ready"], recentTimes: ["刚刚"] }]} onApprove={() => undefined} />
    ));
    await render("needs-you");
    assert.match(document.querySelector("ol")!.textContent!, /Ready刚刚/);
    await act(async () => button("批准").focus());
    await click(button("批准"));
    await render("running");
    assert.equal(document.querySelectorAll("li[data-status]").length, 1);
    assert.equal(button("批准"), undefined);
    assert.equal(button("Refund").getAttribute("aria-expanded"), "true");
    assert.equal(document.activeElement,button("Refund"));
    assert.equal(button("Refund").closest("li")?.dataset.status, "running");
  } finally { await env.cleanup(); }
});

test("issues wrap both ways, preserve selection across layouts and handle removal", async () => {
  const env = setup();
  try {
    const items = ["a", "b", "c"].map(id => ({ id, title: id, kind: "bug", description: "desc", priority: "high", users: 45, agent: "helper", status: "open", time: "now" }));
    const calls: string[] = [];
    const render = (issues: typeof items, variant: "stack" | "cycle") => act(async () => env.root.render(<AgentIssueStack issues={issues} variant={variant} onChange={id => calls.push(id)} />));
    await render(items, "stack");
    await click(button("上一项"));
    await render(items, "cycle");
    assert.equal(document.querySelectorAll("article").length, 1);
    assert.equal(document.querySelector("article h3")?.textContent, "c");
    await click(button("下一项"));
    assert.deepEqual(calls, ["c", "a"]);
    await render(items.slice(1, 2), "cycle");
    assert.ok(button("下一项").disabled);
    await render([], "stack");
    assert.match(document.body.textContent!, /暂无问题/);
  } finally { await env.cleanup(); }
});

test("controlled inbox keeps a single expanded task until its owner changes it", async () => {
  const env = setup();
  try {
    const changes: (string | null)[] = [];
    const render = (expandedId: string | null) => act(async () => env.root.render(
      <AgentInbox tasks={[{id:"r", title:"Refund",status:"needs-you"}]} expandedId={expandedId} onExpandedChange={id => changes.push(id)} />
    ));
    await render(null);
    await click(button("Refund"));
    assert.equal(button("Refund").getAttribute("aria-expanded"), "false");
    await render("r");
    await press(button("Refund"), "Escape");
    assert.deepEqual(changes, ["r", null]);
    assert.equal(button("Refund").getAttribute("aria-expanded"), "true");
    await render(null);
    assert.equal(button("Refund").getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

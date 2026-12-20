import assert from "node:assert/strict";
import { act } from "react";
import { AgentFleet, type FleetAgent } from "../src/components/ui/agent/agent-fleet";
import { AgentInbox } from "../src/components/ui/agent/agent-ops";
import { AgentIssueStack } from "../src/components/ui/agent/agent-issue-stack";
import { setup, click } from "./helpers/dom";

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
    await click(button("回复 · Leaf"));
    assert.deepEqual(calls, ["Leaf"]);
    await click(button("Other"));
    assert.equal(document.querySelectorAll("path[pathLength]").length, 1);
    assert.doesNotMatch(document.body.textContent!, /Leaf/);
    assert.ok(button("回复 · Writer"));
  } finally { await env.cleanup(); }
});

test("board partitions by state and retains task identity across list switch", async () => {
  const env = setup();
  try {
    const tasks = [{ id: "f", title: "Export", status: "failed" as const }, { id: "a", title: "Refund", status: "needs-you" as const, recent: ["Step"] }];
    const calls: string[] = [];
    const render = (view: "board" | "list") => act(async () => env.root.render(<AgentInbox tasks={tasks} view={view} onApprove={id => calls.push(id)} onRetry={id => calls.push(id)} />));
    await render("board");
    assert.equal(document.querySelectorAll("h4").length, 2);
    await click(button("Refund"));
    await click(button("批准"));
    await click(button("Export"));
    await render("list");
    await click(button("重试"));
    assert.deepEqual(calls, ["a", "f"]);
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
    assert.equal(document.querySelector("article h3")?.textContent, "c");
    await click(button("下一项"));
    assert.deepEqual(calls, ["c", "a"]);
    await render(items.slice(1, 2), "cycle");
    assert.ok(button("下一项").disabled);
    await render([], "stack");
    assert.match(document.body.textContent!, /暂无问题/);
  } finally { await env.cleanup(); }
});

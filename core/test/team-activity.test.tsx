import assert from "node:assert/strict";
import { act } from "react";
import { AgentActivityLog, type AgentLogEntry } from "../src/components/ui/agent/agent-activity-log";
import { AgentBoard } from "../src/components/ui/agent/agent-board";
import { AgentCrew, type CrewProject } from "../src/components/ui/agent/agent-crew";
import { setup, click, type } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (name: string) => [...document.querySelectorAll("button")].find(node => node.textContent === name || node.getAttribute("aria-label") === name)!;
const paths = () => document.querySelectorAll('path[pathLength="1"]');

test("AgentActivityLog draws both incoming merge edges and emits scoped decisions", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const base = { time: "09:00", agent: "助手", text: "检查" };
    const entries: AgentLogEntry[] = [
      { ...base, id: "root", lane: 0, chip: { label: "计划", href: "#plan" } },
      { ...base, id: "a", lane: 1 },
      { ...base, id: "b", lane: 2, parents: ["root"] },
      { ...base, id: "merge", lane: 0, parents: ["a", "b"], decision: "pending" },
    ];
    const render = (rows: AgentLogEntry[]) => act(async () => env.root.render(
      <AgentActivityLog title="任务" entries={rows} onDecision={(...args) => calls.push(args)} />));
    await render(entries.slice(0, 3));
    assert.equal(paths().length, 2);
    assert.equal(document.querySelector("a")?.getAttribute("href"), "#plan");
    await render(entries);
    assert.equal(paths().length, 4);
    await click(button("暂不处理"));
    await click(button("批准"));
    assert.deepEqual(calls, [["merge", "deferred"], ["merge", "approved"]]);
    await render(entries.map(item => item.decision ? { ...item, decision: "approved" } : item));
    assert.ok(!button("批准"));
    assert.match(document.body.textContent!, /已批准/);
  } finally { await env.cleanup(); }
});

test("AgentBoard isolates node kinds, highlights related paths on focus and keeps review separate", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const cards = ["a", "b"].map(id => ({ id, title: id, subtitle: "卡片" }));
    await act(async () => env.root.render(<AgentBoard agents={cards} outputs={cards}
      projects={cards.map(item => ({ ...item, agentIds: [item.id], outputIds: [item.id], needsReview: item.id === "a", update: "进度" }))}
      onOpen={(...args) => calls.push(args)} onReview={id => calls.push(id)} />));
    assert.equal(paths().length, 4);
    const agent = document.querySelector<HTMLButtonElement>('[data-link-node="agent/a"] button')!;
    await act(async () => agent.focus());
    assert.equal(document.querySelectorAll('g[opacity="0.16"]').length, 2);
    await click(agent);
    await click(button("审阅"));
    assert.deepEqual(calls, [["agent", "a"], "a"]);
  } finally { await env.cleanup(); }
});

test("AgentCrew scopes instructions, preserves nested membership and clears the panel on project changes", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const base = { status: "running" as const, used: 30, limit: 100, tools: ["日志"] };
    const projects: CrewProject[] = ["p", "q"].map(id => ({ id, title: id, root: { ...base, name: "主", id: "lead",
      children: [{ ...base, id: "child", name: "组员", children: [{ ...base, id: "leaf", name: "检查员" }] }] } }));
    await act(async () => env.root.render(<AgentCrew projects={projects} value="p" onChange={id => calls.push(id)} onSteer={(...args) => calls.push(args)} />));
    assert.equal(paths().length, 2);
    await click(button("检查员"));
    await click(button("发送"));
    await type(document.querySelector("input")!, " 核实发票 ");
    await click(button("发送"));
    await click(button("暂停"));
    const select = document.querySelector("select")!;
    await act(async () => { select.value = "q"; select.dispatchEvent(new Event("change", { bubbles: true })); });
    assert.deepEqual(calls, [["p", "leaf", { kind: "message", text: "核实发票" }], ["p", "leaf", { kind: "pause" }], "q"]);
    assert.equal(document.querySelector("input"), null);
  } finally { await env.cleanup(); }
});

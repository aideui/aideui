import assert from "node:assert/strict";
import { act } from "react";
import { AgentActivityLog, type AgentLogEntry } from "../src/components/ui/agent/agent-activity-log";
import { AgentBoard } from "../src/components/ui/agent/agent-board";
import { AgentCrew, type CrewProject } from "../src/components/ui/agent/agent-crew";
import { setup, click, type, press } from "./helpers/dom";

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
    assert.equal(document.querySelectorAll("[data-board-port]").length, 8);
    const agent = document.querySelector<HTMLButtonElement>('[data-link-node="agent/a"] button')!;
    await act(async () => agent.focus());
    assert.equal(document.querySelectorAll('g[opacity="0.16"]').length, 2);
    await press(agent, "ArrowRight");
    const nextAgent = document.querySelector<HTMLButtonElement>('[data-link-node="agent/b"] button')!;
    assert.equal(document.activeElement, nextAgent);
    await press(nextAgent, "ArrowDown");
    const project = document.querySelector<HTMLButtonElement>('[data-link-node="project/b"] button')!;
    assert.equal(document.activeElement, project);
    await press(project, "ArrowDown");
    assert.equal(document.activeElement, document.querySelector('[data-link-node="output/b"] button'));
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
    assert.equal(document.querySelectorAll('[role="tree"] [role="treeitem"]').length, 3);
    assert.equal(button("检查员").getAttribute("aria-level"), "3");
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

test("AgentBoard labels the latest update by author and omits an empty output row", async () => {
  const env = setup();
  try {
    const agents = ["Ada","Bo"].map(id => ({ id, title: id, subtitle: "Editor" }));
    await act(async () => env.root.render(<AgentBoard locale="en" agents={agents} outputs={[]}
      projects={[{ id: "docs", title: "Docs", subtitle: "Wiki", agentIds: ["Ada","Bo"], outputIds: [],
        activity: ["Ada","Bo","Ada"], update: "Edited guide" }]} />));
    const project = document.querySelector('[data-link-node="project/docs"]')!;
    assert.match(project.textContent!, /AdaEdited guide/);
    assert.match(project.textContent!, /3 updates/);
    assert.equal(document.querySelectorAll("ul").length, 2);
    assert.equal(paths().length, 2);
  } finally { await env.cleanup(); }
});

test("Crew has a single card tab stop and restores the member on Escape", async () => {
  const env = setup();
  try {
    const base = { status: "running" as const, used: 20, limit: 100, tools: [] };
    const projects = [{ id: "p", title: "Release", root: { ...base, name: "Lead", id: "a",
      children: [{ ...base, id: "b", name: "Research" },{ ...base, id: "c", name: "Tests" }] } }];
    await act(async () => env.root.render(<AgentCrew projects={projects} value="p" onChange={() => {}} />));
    await press(button("Lead"), "End");
    assert.equal(document.activeElement,button("Tests"));
    assert.equal(document.querySelectorAll('[data-link-node][tabindex="0"]').length,1);
    await press(button("Tests"), "ArrowLeft");
    assert.equal(document.activeElement,button("Research"));
    await click(button("Research"));
    const panel = document.querySelector('[role="dialog"]')!;
    assert.equal(document.activeElement,panel);
    await press(panel,"Escape");
    assert.equal(document.querySelector('[role="dialog"]'),null);
    assert.equal(document.activeElement,button("Research"));
  } finally { await env.cleanup(); }
});

test("Crew returns child results along the same edge and replays a new handoff", async () => {
  const env = setup();
  try {
    const base = { used: 20, limit: 100, tools: [] };
    const projects: CrewProject[] = [{ id: "p", title: "发布", root: { ...base, name: "负责人", id: "a", status: "waiting",
      children: [{ ...base, id: "b", name: "测试", status: "done", activity: "全部通过" }] } }];
    const render = (id: string) => act(async () => env.root.render(<AgentCrew projects={projects} value="p" onChange={() => {}}
      handoff={{ id, source: "b", target: "a" }} />));
    await render("1");
    assert.match(document.querySelector("header")!.textContent!, /1 待确认/);
    assert.match(button("负责人").textContent!, /测试 · 全部通过/);
    const first = document.querySelector("animateMotion");
    assert.equal(first?.getAttribute("keyPoints"), "1;0");
    await render("2");
    assert.notEqual(document.querySelector("animateMotion"), first);
  } finally { await env.cleanup(); }
});

test("AgentBoard disables sparks for static revisions and preserves modified arrow shortcuts", async () => {
  const env = setup();
  try {
    const agents = ["a", "b"].map(id => ({ id, title: id, subtitle: "助手" }));
    await act(async () => env.root.render(<AgentBoard motion="none" agents={agents} outputs={agents}
      projects={[{ ...agents[0], update: "更新说明", agentIds: ["a","b"], activity: ["b"], outputIds: ["a","b"], revision: 1 }]} />));
    const card = document.querySelector<HTMLElement>('[data-link-node="agent/a"] [data-board-card]')!;
    assert.equal(paths().length, 4);
    assert.equal(document.querySelectorAll("animateMotion").length, 0);
    assert.ok(document.querySelector('section[data-motion="none"]'));
    const event = new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, bubbles: true, cancelable: true });
    await act(async () => { card.focus(); card.dispatchEvent(event); });
    assert.equal(event.defaultPrevented, false);
    assert.equal(document.activeElement, card);
    await press(card, "End");
    assert.equal(document.activeElement, document.querySelector('[data-link-node="agent/b"] [data-board-card]'));
  } finally { await env.cleanup(); }
});

test("AgentCrew keeps a static handoff readable and leaves modified navigation to the browser", async () => {
  const env = setup();
  try {
    const base = { status: "running" as const, used: 7, limit: 20, tools: ["日志"] };
    const projects = [{ id: "p", title: "排查异常", root: { ...base, name: "负责人", id: "lead",
      children: [{ ...base, id: "a", name: "排查员", paused: true }, { ...base, id: "b", name: "开发者" }] } }];
    await act(async () => env.root.render(<AgentCrew motion="none" projects={projects} value="p" onChange={() => {}}
      handoff={{ id: "1", source: "lead", target: "a" }} />));
    assert.ok(document.querySelector('section[data-motion="none"]'));
    assert.equal(document.querySelector("animateMotion"), null);
    assert.equal(document.querySelector(".forge-text-shimmer"), null);
    assert.match(document.querySelector("header")!.textContent!, /2 工作中/);
    assert.match(document.getElementById(button("排查员").getAttribute("aria-describedby")!)!.textContent!, /已暂停/);
    const event = new KeyboardEvent("keydown", { key: "ArrowRight", altKey: true, cancelable: true, bubbles: true });
    await act(async () => { button("排查员").focus(); button("排查员").dispatchEvent(event); });
    assert.equal(event.defaultPrevented, false);
    assert.equal(document.activeElement, button("排查员"));
  } finally { await env.cleanup(); }
});

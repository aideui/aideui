import assert from "node:assert/strict";
import { act } from "react";
import { MemoryGraph } from "../src/components/ui/agent/memory-graph";
import { MemoryPanel, type MemoryItem } from "../src/components/ui/agent/memory-panel";
import { ProjectTaskCard } from "../src/components/ui/agent/project-task-card";
import { click, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (name: string) => [...document.querySelectorAll("button")].find(el => el.textContent === name || el.getAttribute("aria-label") === name)!;

test("memory graph directs sources to the agent and selects a single tool", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    const tools = ["a","b"].map(id => ({ id, name: id, access: "read", activity: "search", time: "now" }));
    await act(async () => env.root.render(<MemoryGraph agent="agent" activeTool="a" onSelectTool={id => calls.push(id)} tools={tools}
      memories={[{ id:"a", fact:"short", source:"chat", context:"reply" }]} />));
    assert.equal(document.querySelectorAll("path[pathLength]").length, 3);
    assert.equal(document.querySelectorAll("button[aria-pressed=true]").length, 1);
    await click(document.querySelector("button[aria-pressed=false]")!);
    assert.deepEqual(calls, ["b"]);
  } finally { await env.cleanup(); }
});

test("undo forget restores original order without reverting a subsequent pause", async () => {
  const env = setup();
  try {
    let items: MemoryItem[] = ["a","b","c"].map(id => ({id, text:id, source:"manual", category:"group"}));
    const render = () => act(async () => env.root.render(<MemoryPanel enabled items={items} onChange={next => { items = next; }} onEnabledChange={() => undefined} />));
    await render();
    await click(button("忘记 b"));
    assert.deepEqual(items.map(item => item.id), ["a","c"]);
    await render();
    await click(button("暂停 c"));
    await render();
    await click(button("撤销忘记"));
    assert.deepEqual(items.map(item => item.id), ["a","b","c"]);
    assert.ok(items[2].paused);
  } finally { await env.cleanup(); }
});

test("project members filter tasks, link ring segments and emit scoped toggles", async () => {
  const env = setup();
  try {
    const calls: string[] = [];
    const tasks = ["Lee","Sam","Lee"].map((member, i) => ({id:String(i), member, title: "task" + i, done:i === 0}));
    await act(async () => env.root.render(<ProjectTaskCard title="Project" due="Mon" tasks={tasks} status="running"
      onStatusChange={s => calls.push(s)} onToggle={id => calls.push(id)} />));
    assert.equal(document.querySelectorAll("circle[pathLength]").length, 3);
    assert.equal(document.querySelectorAll("li").length, 0);
    await click(button("筛选 Sam"));
    assert.equal(document.querySelectorAll("li").length, 1);
    await click(document.querySelector("input")!);
    assert.deepEqual(calls, ["1"]);
    await click(button("筛选 Sam"));
    assert.equal(document.querySelectorAll("li").length, 3);
  } finally { await env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { AgentGraph } from "../src/components/ui/agent/agent-graph";
import { AgentHandoff } from "../src/components/ui/agent/agent-handoff";
import { AgentLanes } from "../src/components/ui/agent/agent-observe";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (title: string) => [...document.querySelectorAll("button")].find(b => b.textContent?.includes(title))!;

test("responses reverse the graph path and only a waiting agent offers review", async () => {
  const env = setup();
  try {
    const seen: string[] = [];
    const render = (from: string, to: string) => act(async () => env.root.render(
      <AgentGraph nodes={[
        { id: "a", kind: "agent", name: "Writer", icon: null, needsYou: true, x: 10, y: 40 },
        { id: "b", kind: "tool", name: "Mail", icon: null, x: 90, y: 40 },
      ]} connections={[{ from: "a", to: "b" }]} event={{ id: from, from, to, label: "event" }} onReview={id => seen.push(id)} />
    ));
    await render("a", "b");
    assert.match(document.querySelector("path")!.getAttribute("d")!, /^M100 240/);
    await render("b", "a");
    assert.match(document.querySelector("path")!.getAttribute("d")!, /^M900 240/);
    await click(button("Mail"));
    assert.equal(button("查看请求"), undefined);
    await click(button("Writer"));
    await click(button("查看请求"));
    assert.deepEqual(seen, ["a"]);
    assert.equal(button("Writer").getAttribute("aria-expanded"), "true");
    await press(button("查看请求"), "Escape");
    assert.equal(document.querySelector("[role=dialog]"), null);
    assert.equal(document.activeElement, button("Writer"));
  } finally { await env.cleanup(); }
});

test("handoff shows absent source items even when the received count matches", async () => {
  const env = setup();
  try {
    const restored: string[][] = [];
    await act(async () => env.root.render(<AgentHandoff onRestore={(id, item) => restored.push([id, item])} agents={["a","b"].map(id => ({ id, name: id, model: "", role: "" }))}
      transfers={[{ from: "a", to: "b", packets: [{ id: "p", title: "notes", sent: ["plan", "terms"], received: ["plan", "cost"] }] }]} />));
    assert.match(button("notes").textContent!, /缺少 1 项/);
    await click(button("notes"));
    assert.match(button("notes").textContent!, /缺少 · terms/);
    await click(button("补回"));
    assert.deepEqual(restored, [["p", "terms"]]);
    await click(button("notes"));
    assert.doesNotMatch(button("notes").textContent!, /terms/);
  } finally { await env.cleanup(); }
});

test("lanes link completed upstream work, hide future tasks, and scope approvals", async () => {
  const env = setup();
  try {
    const seen: [string, boolean][] = [];
    await act(async () => env.root.render(<AgentLanes lanes={[{ id: "a", name: "Research" }, { id: "b", name: "Writer" }]}
      now={60} duration={100} blocks={[
        { id: "x", laneId: "a", title: "draft", start: 0, end: 20, status: "done" },
        { id: "y", laneId: "b", title: "send", start: 30, status: "waiting", fromId: "x" },
        { id: "z", laneId: "b", title: "future", start: 80, status: "running" },
      ]} onDecision={(id, ok) => seen.push([id, ok])} />));
    assert.ok(document.querySelector("path[stroke-dasharray]"));
    assert.equal(button("future"), undefined);
    assert.equal(button("draft").disabled, true);
    await click(button("send"));
    assert.equal(document.activeElement, button("批准"));
    await press(button("批准"), "Escape");
    assert.equal(document.activeElement, button("send"));
    assert.equal(document.querySelector("[role=dialog]"), null);
    await click(button("send"));
    await click(button("驳回"));
    assert.equal(button("批准"), undefined);
    await click(button("send"));
    await click(button("批准"));
    assert.deepEqual(seen, [["y", false], ["y", true]]);
  } finally { await env.cleanup(); }
});

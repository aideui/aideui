import assert from "node:assert/strict";
import { act } from "react";
import { AgentBranches } from "../src/components/ui/agent/agent-branches";
import { AgentConsensus } from "../src/components/ui/agent/agent-consensus";
import { AgentFinder } from "../src/components/ui/agent/agent-finder";
import { click, setup } from "./helpers/dom";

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
    await click(button("下一轮"));
    assert.match(document.body.textContent!, /全票通过/);
    assert.ok(button("下一轮").disabled);
  } finally { await env.cleanup(); }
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

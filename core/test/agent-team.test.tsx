import assert from "node:assert/strict";
import { act } from "react";
import { AgentLoop } from "../src/components/ui/agent/agent-loop";
import { AgentMailroom } from "../src/components/ui/agent/agent-mailroom";
import { AgentOrgChart } from "../src/components/ui/agent/agent-org-chart";
import { click, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(b => b.textContent?.includes(label))!;

test("loop counts each actual return and sums repeated stage usage", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<AgentLoop title="build" stages={[{ id: "b", name: "Build" }, { id: "q", name: "QA" }]}
      visits={["b", "q", "b", "q", "b"].map(stageId => ({ stageId, task: "job", seconds: 15, tokens: 10 }))}
      returns={[{ from: "q", to: "b", reason: "retry" }]} artifacts={[{ id: "log", name: "Log", stageId: "b", preview: "OK", detail: "built successfully" }]} />));
    assert.match(document.body.textContent!, /轮次 3.*1:15 · 50 tokens.*30 tokens.*retry × 2/);
    await click(button("Log"));
    assert.match(document.body.textContent!, /built successfully/);
  } finally { await env.cleanup(); }
});

test("mailroom keeps unknown destinations available for manual assignment", async () => {
  const env = setup();
  try {
    const seen: string[][] = [];
    await act(async () => env.root.render(<AgentMailroom items={[
      { id: "m", status: "assigned", subject: "invoice", channel: "mail", sender: "Lee", teamId: "retired" },
    ]} teams={[{ id: "billing", name: "财务" }]} onAssign={(...args) => seen.push(args)} />));
    assert.match(document.querySelector('[data-link-node="review"]')!.textContent!, /invoice/);
    await click(button("invoice"));
    await click(button("分给 财务"));
    assert.deepEqual(seen, [["m", "billing"]]);
  } finally { await env.cleanup(); }
});

test("escalation moves upward to the immediate owner only for waiting agents", async () => {
  const env = setup();
  try {
    const seen: string[][] = [];
    await act(async () => env.root.render(<AgentOrgChart title="Team" root={{
      id: "root", name: "Lead", role: "Lead", reports: [{ id: "ops", name: "Sam", role: "Ops", agents: [
        { id: "a", name: "Triage", status: "idle", model: "auto" },
        { id: "b", name: "Refund", status: "waiting", model: "auto" },
      ] }],
    }} onEscalate={(...args) => seen.push(args)} />));
    await click(button("Triage"));
    assert.equal(button("转交负责人"), undefined);
    await click(button("Refund"));
    await click(button("转交负责人"));
    assert.deepEqual(seen, [["b", "ops"]]);
    assert.equal(document.querySelector("animateMotion")?.getAttribute("keyPoints"), "1;0");
  } finally { await env.cleanup(); }
});

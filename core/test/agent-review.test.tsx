import assert from "node:assert/strict";
import { act } from "react";
import { AgentCursors } from "../src/components/ui/agent/agent-cursors";
import { AgentFindings } from "../src/components/ui/agent/agent-findings";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("cursor edits submit individual or pending IDs only and retain total cost", async () => {
  const env = setup();
  const calls: string[][] = [];
  try {
    const suggestions = ["a", "b", "c"].map(id => ({ id, agent: id, label: id, comment: id, before: "old", after: "new", cost: 0.15, accepted: id === "a" }));
    await act(async () => env.root.render(<AgentCursors title="Draft" layout="table" suggestions={suggestions} onAccept={ids => calls.push(ids)} />));
    assert.equal(document.querySelectorAll('[role="row"]').length, 3);
    assert.match(document.body.textContent!, /\$0\.45/);
    await click(document.querySelector('button[aria-label="采纳 c"]')!);
    await click(document.querySelector("header button")!);
    assert.deepEqual(calls, [["c"], ["b", "c"]]);
  } finally { await env.cleanup(); }
});

test("checks clamp progress and count alerts even when outside the feed limit", async () => {
  const env = setup();
  try {
    const row = { agentId: "a", source: "file", time: "now" };
    await act(async () => env.root.render(<AgentFindings limit={1} agents={[{id:"a", name:"A", task:"Test", completed:5, total:4}]}
      findings={[{...row,id:"1",title:"fresh",severity:"info"},{...row,id:"2",title:"old",severity:"critical"}]} />));
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "4");
    assert.match(document.querySelector("header")!.textContent!, /严重 1/);
    assert.match(document.body.textContent!, /fresh/);
    assert.doesNotMatch(document.body.textContent!, /old/);
  } finally { await env.cleanup(); }
});

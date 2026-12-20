import assert from "node:assert/strict";
import { act } from "react";
import { AgentRouter } from "../src/components/ui/agent/agent-router";
import { AgentWorkbench } from "../src/components/ui/agent/agent-workbench";
import { CollaborationStream } from "../src/components/ui/agent/collaboration-stream";
import { click, setup, type as enter } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("router sends unknown or uncertain matches to review", async () => {
  const env = setup();
  try {
    for (const [confidence, destination, expected] of [[0.8,"a","Sales"], [0.79,"a","人工复核"], [1,"b","人工复核"], [NaN,"a","人工复核"]] as const) {
      await act(async () => env.root.render(<AgentRouter title="Inbox" count={1} model="Model" confidence={confidence} destination={destination}
        request={{ id: "m", subject: "Quote", sender: "Sam", body: "Pricing" }}
        agents={[{ id: "a", name: "Sales", model: "M", queue: 0, activity: "idle" }]} />));
      assert.equal(document.querySelector("[aria-live]")?.textContent, "Quote → " + expected);
    }
  } finally { await env.cleanup(); }
});

test("workbench clears active tool on completion", async () => {
  const env = setup();
  try {
    for (const complete of [false, true]) {
      await act(async () => env.root.render(<AgentWorkbench requester="A" assistant="B" prompt="Book" files={[]} complete={complete}
        steps={[{ label: "Book", toolId: "calendar" }]} tools={[{ id: "calendar", name: "Calendar", scope: "write", activity: "Book" }]} />));
      assert.equal(document.body.textContent!.includes("调用中"), !complete);
      assert.equal(document.querySelectorAll("[aria-current=step]").length, complete ? 0 : 1);
    }
  } finally { await env.cleanup(); }
});

test("stream filters both directions and trims addressed messages", async () => {
  const env = setup();
  try {
    const sent: string[][] = [];
    await act(async () => env.root.render(<CollaborationStream members={["a","b","c"].map(id => ({ id, name: id }))}
      messages={["ab","ba","bc"].map(id => ({ id, from: id[0], to: id[1], body: id, time: "12:00" }))}
      onSend={(...args) => sent.push(args)} />));
    await click(document.querySelectorAll("button")[1]);
    assert.equal(document.querySelectorAll("article").length, 2);
    const select = document.querySelector("select")!;
    await act(async () => {
      select.value = "b";
      select.dispatchEvent(new window.Event("change", { bubbles: true }));
    });
    const input = document.querySelector("input")!;
    await enter(input, "   ");
    const send = document.querySelector<HTMLButtonElement>("form button")!;
    assert.ok(send.disabled);
    await enter(input, "  hi  ");
    await click(send);
    assert.deepEqual(sent, [["b","hi"]]);
    assert.equal(input.value, "");
  } finally { await env.cleanup(); }
});

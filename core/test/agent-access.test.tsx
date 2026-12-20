import assert from "node:assert/strict";
import { act } from "react";
import { Tree } from "../src/components/ui/tree";
import { ToolAccessMap } from "../src/components/ui/agent/tool-access-map";
import { WorkflowRunTimeline } from "../src/components/ui/agent/workflow-run-timeline";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("type ahead cycles, matches prefixes and skips disabled nodes", async () => {
  const env = setup();
  try {
    const nodes = ["root", "read", "restore", "report"].map(id => ({ id, label: id, disabled: id === "restore" }));
    await act(async () => env.root.render(<Tree ariaLabel="files" nodes={nodes} />));
    const tree = document.querySelector("[role=tree]")!;
    await press(tree, "r");
    assert.equal(document.activeElement?.textContent, "read");
    await press(tree, "r");
    assert.equal(document.activeElement?.textContent, "report");
    await press(tree, "e");
    await press(tree, "a");
    assert.equal(document.activeElement?.textContent, "read");
  } finally { await env.cleanup(); }
});

test("tool access hides denied history and replays only the selected completed call", async () => {
  const env = setup();
  try {
    const ids: [string, string, string, string?][] = [];
    await act(async () => env.root.render(<ToolAccessMap agents={[{ id: "a", name: "dev", task: "build", model: "m", tools: [
      { id: "git", name: "Repo", allowed: true, calls: [{ id: "1", label: "fetch", input: "main", status: "failed" }, { id: "2", label: "run", status: "running" }] },
      { id: "db", name: "DB", allowed: false, calls: [{ id: "3", label: "query", result: "private", status: "success" }] },
    ] }]} onReplay={(...args) => ids.push(args)} />));
    assert.ok(document.querySelector<HTMLButtonElement>('[data-link-node="tool-db"]')?.disabled);
    await click(document.querySelector<HTMLButtonElement>('[data-link-node="tool-git"]')!);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>("aside button")].filter(b => b.textContent === "重放");
    assert.ok(buttons[1].disabled);
    await click(buttons[0]);
    assert.deepEqual(ids, [["a", "git", "1"]]);
    await click(document.querySelector<HTMLButtonElement>("aside button")!);
    const field = document.querySelector<HTMLInputElement>("aside input")!;
    assert.equal(field.value, "main");
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(field, "dev");
      field.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await click(document.querySelector<HTMLButtonElement>("aside form button")!);
    assert.deepEqual(ids[1], ["a", "git", "1", "dev"]);
    assert.doesNotMatch(document.body.innerText ?? document.body.textContent!, /private/);
  } finally { await env.cleanup(); }
});

test("workflow trims phases to the displayed interval and opens the correct review", async () => {
  const env = setup();
  try {
    const ids: string[][] = [];
    await act(async () => env.root.render(<WorkflowRunTimeline start={10} end={30} now={20} tracks={[
      { id: "r", title: "report", phases: [
        { id: "old", label: "past", start: 0, end: 5, kind: "lookup" },
        { id: "a", label: "check", start: 5, end: 20, kind: "approval", needsReview: true },
      ] },
    ]} onReview={(...args) => ids.push(args)} />));
    assert.equal(document.querySelector('[title="past"]'), null);
    const phase = document.querySelector<HTMLButtonElement>('[title="check"]')!;
    assert.equal(phase.style.width, "50%");
    await click(phase);
    await click(document.querySelector<HTMLButtonElement>("aside button")!);
    assert.deepEqual(ids, [["r", "a"]]);
  } finally { await env.cleanup(); }
});

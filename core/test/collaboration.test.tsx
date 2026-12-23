import assert from "node:assert/strict";
import { act } from "react";
import { CommentThread, CommentsPanel } from "../src/components/ui/agent/comment-thread";
import { ContextRelay } from "../src/components/ui/agent/context-relay";
import { ComputerUse } from "../src/components/ui/agent/computer-use";
import { setup, type, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.getAttribute("aria-label") === label)!;

test("CommentThread distinguishes a mention from an address or longer handle and respects composition", async () => {
  const env = setup();
  const mentions: boolean[] = [];
  try {
    await act(async () => env.root.render(<CommentThread comments={[]} onReply={(_, mentioned) => mentions.push(mentioned)} />));
    const input = document.querySelector("input")!;
    await type(input, "@Atlas");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true })); });
    assert.deepEqual(mentions, []);
    for (const value of ["user@atlas.org", "@AtlasTeam", "问一下 @atlas，写完了吗？", "@Atlas"]) {
      await type(input, value);
      await press(input, "Enter");
      assert.equal(input.value, "");
    }
    assert.deepEqual(mentions, [false, false, true, true]);
  } finally { await env.cleanup(); }
});

test("CommentsPanel does not run edits on submit, separates questions and prevents rerunning resolved edits", async () => {
  const env = setup();
  const log: string[] = [];
  try {
    await act(async () => env.root.render(<CommentsPanel locale="en" comments={[
      { id: "a", author: "A", text: "/edit Update?" }, { id: "b", author: "B", text: "Done?" },
      { id: "c", author: "C", text: "/edit Previous", resolved: true },
    ]} onComment={value => log.push(value)} onResolve={(id, value) => log.push(id + value)} onRunEdit={(id, text) => log.push(id + text)} />));
    await press(button("All"), "ArrowRight");
    assert.equal(document.activeElement, button("Questions"));
    assert.equal(button("Questions").getAttribute("aria-selected"), "true");
    assert.equal(document.querySelectorAll("li").length, 1);
    const input = document.querySelector("input")!;
    await type(input, "/edit Title");
    await press(input, "Enter");
    assert.deepEqual(log, ["/edit Title"]);
    await click(button("Edits"));
    assert.equal(document.querySelectorAll("li").length, 2);
    await click(button("Run edit"));
    await click(button("Resolved"));
    assert.equal(button("Run edit").disabled, true);
    await click(button("Reopen"));
    assert.deepEqual(log, ["/edit Title", "aUpdate?", "cfalse"]);
  } finally { await env.cleanup(); }
});

test("CommentsPanel only offers undo for applied edits when the host can restore them", async () => {
  const env = setup();
  const undo: string[] = [];
  const render = async (enabled: boolean) => {
    await act(async () => env.root.render(<CommentsPanel locale="en" comments={[
      { id: "done", author: "A", text: "/edit Rename", editState: "applied" },
      { id: "busy", author: "B", text: "/edit Wait", editState: "running" },
    ]} onComment={() => {}} onResolve={() => {}} onRunEdit={() => assert.fail("must not rerun")}
      onUndoEdit={enabled ? id => undo.push(id) : undefined} />));
  };
  try {
    await render(false);
    assert.equal(button("Undo"), undefined);
    await render(true);
    assert.equal([...document.querySelectorAll("button")].filter(b => b.textContent === "Undo").length, 1);
    button("Undo").focus();
    await click(button("Undo"));
    assert.equal(document.activeElement, document.querySelector("ol"));
    assert.deepEqual(undo, ["done"]);
  } finally { await env.cleanup(); }
});

test("ComputerUse locks automatic fields, hands control back and marks only the active target", async () => {
  const env = setup();
  const changes: string[] = [];
  const render = (manual: boolean, current: number) => act(async () => env.root.render(
    <ComputerUse title="Assistant" location="Form" locale="en" current={current} manual={manual}
      fields={[{ id: "title", label: "Title", action: "Writing", value: "" }]}
      onManualChange={value => changes.push(String(value))} onChange={(id, value) => changes.push(id + value)} />));
  try {
    await render(false, 0);
    const input = document.querySelector("input")!;
    assert.ok(input.readOnly);
    assert.equal(input.getAttribute("aria-current"), "step");
    await click(button("Take over"));
    await render(true, 0);
    assert.equal(input.readOnly, false);
    assert.ok(!input.hasAttribute("aria-current"));
    await type(input, "Manual");
    await click(button("Hand back"));
    await render(false, 1);
    assert.ok(input.readOnly);
    assert.equal(button("Take over"), undefined);
    assert.deepEqual(changes, ["true", "titleManual", "false"]);
  } finally { await env.cleanup(); }
});

test("ContextRelay waits for receipt before transferring the remainder exactly once", async () => {
  const env = setup();
  const render = (completed: number, transferred: boolean) => act(async () => env.root.render(
    <ContextRelay locale="en" note="Continue with C" limit={100} splitAt={2} completed={completed} transferred={transferred}
      tasks={["A", "B", "C", "D"].map(label => ({ label, id: label, tokens: 50 }))} />));
  try {
    await render(1, false);
    assert.doesNotMatch(document.body.textContent!, /Continue with C/);
    await render(2, false);
    const counts = () => [...document.querySelectorAll("ol")].map(list => list.children.length);
    assert.deepEqual(counts(), [4, 0]);
    assert.match(document.body.textContent!, /Handing off/);
    assert.equal(document.querySelectorAll("li[aria-current]").length, 0);
    await render(2, true);
    assert.deepEqual(counts(), [2, 2]);
    assert.match(document.querySelector("li[aria-current]")!.textContent!, /^C/);
    assert.equal(document.querySelector("[role=progressbar]")?.getAttribute("aria-valuenow"), "100");
    await render(4, true);
    assert.match(document.body.textContent!, /4\/4 · Complete/);
    assert.equal(document.querySelectorAll("li[aria-current]").length, 0);
  } finally { await env.cleanup(); }
});

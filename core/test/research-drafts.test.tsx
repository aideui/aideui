import assert from "node:assert/strict";
import { act } from "react";
import { DeepResearchProgress } from "../src/components/ui/agent/deep-research-progress";
import { EmailDraft, type DraftMessage } from "../src/components/ui/agent/email-draft";
import { FileUpload } from "../src/components/ui/forms/file-upload";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (name: string) => [...document.querySelectorAll("button")].find(b => b.textContent === name || b.getAttribute("aria-label") === name)!;

test("Research maps each active source to its section and retains completed summaries on stop", async () => {
  const env = setup();
  let stops = 0;
  const render = (completed: number, stopped = false) => act(async () => env.root.render(
    <DeepResearchProgress locale="en" completed={completed} stopped={stopped} onStop={() => stops++}
      sources={[{ id: "x", title: "X", sectionId: "b" }, { id: "y", title: "Y", sectionId: "a" }]}
      sections={[{ id: "a", title: "First", summary: "Alpha" }, { id: "b", title: "Second", summary: "Beta" }]} />));
  try {
    await render(0);
    assert.match(document.querySelectorAll("li[aria-current]")[1].textContent!, /Second/);
    assert.ok(document.querySelector("svg path[d^=M]"));
    await render(1);
    assert.match(document.querySelectorAll("li[aria-current]")[1].textContent!, /First/);
    await click(button("Stop"));
    assert.equal(stops, 1);
    await render(1, true);
    assert.equal(document.querySelector("li[aria-current]"), null);
    assert.match(document.body.textContent!, /Beta/);
    assert.doesNotMatch(document.body.textContent!, /Alpha/);
    await render(2);
    assert.match(document.body.textContent!, /Alpha/);
    assert.equal(button("Stop"), undefined);
  } finally { await env.cleanup(); }
});

test("EmailDraft keeps edits across tone changes, discard, undo and a failed send, locking retries in flight", async () => {
  const env = setup();
  const messages: DraftMessage[] = [];
  let finish!: () => void;
  try {
    await act(async () => env.root.render(<EmailDraft locale="en" recipients={[{ id: "r", email: "r@example.org", name: "R" }]}
      tones={[{ id: "a", label: "Friendly" }, { id: "b", label: "Brief" }]} subject="Report" compose={(_, tone) => tone.id}
      attachments={["a.pdf"]} onSend={async message => {
        messages.push(message);
        if (messages.length === 1) throw Error("offline");
        await new Promise<void>(resolve => { finish = resolve; });
      }} />));
    const area = document.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(area, "edited");
      area.dispatchEvent(new InputEvent("input", { bubbles: true }));
    });
    await click(button("Brief"));
    assert.equal(area.value, "b");
    await click(button("Friendly"));
    await click(button("Remove a.pdf"));
    await click(button("Discard"));
    await click(button("Undo"));
    assert.equal(document.querySelector("textarea")!.value, "edited");
    await press(document.querySelector("textarea")!, "Enter");
    assert.equal(messages.length, 0);
    await click(button("Send email"));
    assert.ok(document.querySelector("[role=alert]"));
    await act(async () => {
      for (let i = 0; i < 2; i++) document.querySelector("textarea")!.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Enter", ctrlKey: true }));
    });
    assert.equal(messages.length, 2);
    assert.deepEqual(messages[1].attachments, []);
    assert.equal(messages[1].body, "edited");
    await act(async () => finish());
    assert.match(document.body.textContent!, /Sent to r@example.org/);
  } finally { await env.cleanup(); }
});

test("FileUpload dropzone forwards dropped files, exposes transfer ETA, retry and removal", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    await act(async () => env.root.render(<FileUpload dropzone locale="en" onUpload={list => calls.push(list[0].name)}
      onRetry={id => calls.push(id)} onRemove={id => calls.push(id)} files={[
        { id: "a", name: "x.pdf", size: "2 MB", state: "uploading", progress: 54, remainingSeconds: 4.1 },
        { id: "b", name: "y.png", size: "1 MB", state: "error", errorMessage: "Disconnected" },
      ]} />));
    assert.match(document.body.textContent!, /5s left/);
    assert.match(document.body.textContent!, /Disconnected/);
    const drop = new window.Event("drop", { bubbles: true, cancelable: true });
    Object.defineProperty(drop, "dataTransfer", { value: { files: [new File(["test"], "z.txt")] } });
    button("Drop files here or browse").dispatchEvent(drop);
    await click(button("Retry upload y.png"));
    await click(button("Remove attachment x.pdf"));
    assert.deepEqual(calls, ["z.txt", "b", "a"]);
  } finally { await env.cleanup(); }
});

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

test("Research previews and pins sources, requests a section and counts finished work", async () => {
  const env = setup();
  const requests: string[] = [];
  try {
    await act(async () => env.root.render(<DeepResearchProgress completed={1} onExplore={id => requests.push(id)}
      sources={[{ id: "a", title: "One", sectionId: "a" }, { id: "b", title: "Two", excerpt: "Summary", sectionId: "b" }]}
      sections={[{ id: "a", title: "First", words: 580, citations: 6 }, { id: "b", title: "Second" }]} />));
    const options = document.querySelectorAll('[role="option"]');
    await press(options[1],"Enter");
    assert.equal(options[1].getAttribute("aria-selected"),"true");
    await press(options[1],"Escape");
    await press(options[0],"End");
    assert.equal(document.activeElement, options[1]);
    await press(options[1],"Enter");
    assert.equal(options[1].getAttribute("aria-selected"),"true");
    assert.match(document.body.textContent!,/Summary/);
    await press(options[1],"Escape");
    assert.doesNotMatch(document.body.textContent!,/Summary/);
    await click(button("深入调研Second"));
    assert.deepEqual(requests,["b"]);
    assert.match(document.body.textContent!,/引用 6字数 580/);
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
    assert.equal(document.querySelector("textarea"),null);
    await click(button("Edit text"));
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

test("Dropzone rejects oversized and unsupported files without sending them to the host", async () => {
  const env = setup();
  const names: string[] = [];
  try {
    await act(async () => env.root.render(<FileUpload dropzone accept={[".pdf"]} maxSize={3} locale="en" onUpload={files => names.push(files[0].name)} />));
    const drop = async (files: File[]) => act(async () => {
      const event = new window.Event("drop", { bubbles: true, cancelable: true });
      Object.defineProperty(event, "dataTransfer", { value: { files } });
      button("Drop files here or browse").dispatchEvent(event);
    });
    await drop([new File(["1234"],"large.pdf"), new File(["1"],"bad.txt")]);
    assert.match(document.body.textContent!, /Too large/);
    assert.match(document.body.textContent!, /Unsupported type/);
    assert.equal(document.querySelectorAll('[role="progressbar"]').length,2);
    await click(button("Remove attachment bad.txt"));
    assert.equal(document.querySelectorAll('[role="progressbar"]').length,1);
    await drop([new File(["123"],"exact.PDF")]);
    assert.deepEqual(names,["exact.PDF"]);
  } finally { await env.cleanup(); }
});

test("EmailDraft switches contacts, exits editing and delegates send reversal to the host", async () => {
  const env = setup();
  const actions: string[] = [];
  try {
    await act(async () => env.root.render(<EmailDraft locale="en" subject="Test" tones={[{id:"friendly",label:"Friendly"}]}
      recipients={[{id:"a",name:"A",email:"a@example.org"},{id:"b",name:"B",email:"b@example.org"}]}
      compose={recipient => "Hi " + recipient.name} onSend={message => { actions.push(message.body); }}
      onUndoSend={() => { actions.push("undo"); }}/>));
    await click(button("A <a@example.org>"));
    await click(document.querySelectorAll('[role="option"]')[1]);
    await click(button("Hi B"));
    await press(document.querySelector("textarea")!, "Escape");
    assert.equal(document.querySelector("textarea"), null);
    await click(button("Send email"));
    await click(button("Undo"));
    assert.deepEqual(actions,["Hi B","undo"]);
    assert.equal(document.activeElement,button("B <b@example.org>"));
    assert.ok(button("Hi B"));
  } finally { await env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { Composer, ComposerAction, ComposerInput, ComposerSend, type ComposerFileRejection, type ComposerFileSource, type ComposerProps } from "../src/components/ui/agent/composer";
import { flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const file = (name: string, type: string, size = 3) => new window.File(["x".repeat(size)], name, { type });
const field = () => document.querySelector("textarea")!;
const surface = () => document.querySelector(".forge-composer-surface")!;

// A failed send is put back but not swallowed: its error still surfaces as an unhandled rejection.
// node:test fails a test on any unhandled rejection, so its listeners step aside while these are collected.
function watchUnhandled() {
  const messages: string[] = [];
  const runner = process.listeners("unhandledRejection");
  const listener = (reason: unknown) => { messages.push(reason instanceof Error ? reason.message : String(reason)); };
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", listener);
  return {
    messages,
    stop: () => {
      process.off("unhandledRejection", listener);
      for (const handler of runner) process.on("unhandledRejection", handler);
    },
  };
}

async function render(props: Partial<ComposerProps>, children = <ComposerInput />) {
  const env = setup();
  const rerender = async (next: Partial<ComposerProps>) => act(async () => env.root.render(<Composer onSend={() => undefined} {...next}>{children}</Composer>));
  await rerender(props);
  return { ...env, rerender };
}

async function dispatch(target: Element, type: string, data: Record<string, unknown>) {
  const event = new window.Event(type, { bubbles: true, cancelable: true });
  for (const [key, value] of Object.entries(data)) Object.defineProperty(event, key, { value });
  await act(async () => { target.dispatchEvent(event); });
  return event;
}

const drag = (target: Element, type: string, files: File[], types = files.length ? ["Files"] : ["text/plain"]) => dispatch(target, type, { dataTransfer: { types, files, dropEffect: "none" } });
const paste = (files: File[], text = "") => dispatch(field(), "paste", { clipboardData: { files, types: files.length ? ["Files"] : ["text/plain"], getData: () => text } });

async function typeText(text: string) {
  await act(async () => {
    const element = field();
    element.focus();
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(element, text);
    element.dispatchEvent(new window.InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
  });
  await flush();
}

async function key(name: string, init: KeyboardEventInit = {}) {
  const event = new window.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...init });
  await act(async () => { field().dispatchEvent(event); });
  await flush();
  return event;
}

test("Composer takes dropped files, shows the drop target only for file drags and reports rejections", async () => {
  const taken: [string[], ComposerFileSource][] = [];
  const rejected: [string, ComposerFileRejection["reason"]][] = [];
  const env = await render({
    accept: ".pdf,image/*",
    maxFileSize: 10,
    maxFiles: 2,
    onFiles: (files, source) => taken.push([files.map(item => item.name), source]),
    onFilesRejected: rejections => rejected.push(...rejections.map(({ file: item, reason }) => [item.name, reason] as [string, ComposerFileRejection["reason"]])),
  });
  try {
    const text = await drag(surface(), "dragenter", []);
    assert.equal(text.defaultPrevented, false, "dragged text keeps the browser's handling");
    assert.equal(document.querySelector(".forge-composer-drop"), null, "no drop target for text");

    const files = [file("a.pdf", "application/pdf"), file("b.png", "image/png"), file("c.exe", "application/octet-stream"), file("d.pdf", "application/pdf", 20), file("e.jpg", "image/jpeg")];
    assert.equal((await drag(surface(), "dragenter", files)).defaultPrevented, true);
    assert.ok(document.querySelector(".forge-composer-drop")?.textContent?.includes("松开即可添加文件"), "drop target shows while files hover");
    assert.equal((await drag(surface(), "dragover", files)).defaultPrevented, true, "dragover allows the drop");
    // Moving onto a child fires enter on it before leave on the parent; the target stays.
    await drag(field(), "dragenter", files);
    await drag(surface(), "dragleave", files);
    assert.ok(document.querySelector(".forge-composer-drop"), "target survives crossing children");

    assert.equal((await drag(field(), "drop", files)).defaultPrevented, true);
    assert.equal(document.querySelector(".forge-composer-drop"), null, "target goes after the drop");
    assert.deepEqual(taken, [[["a.pdf", "b.png"], "drop"]]);
    assert.deepEqual(rejected, [["c.exe", "type"], ["d.pdf", "size"], ["e.jpg", "count"]]);

    await drag(surface(), "dragenter", files);
    await drag(surface(), "dragleave", files);
    assert.equal(document.querySelector(".forge-composer-drop"), null, "leaving clears the target");
  } finally {
    await env.cleanup();
  }
});

test("Composer turns pasted files into attachments and leaves text paste alone", async () => {
  const taken: [string[], ComposerFileSource][] = [];
  const env = await render({ onFiles: (files, source) => taken.push([files.map(item => item.name), source]) });
  try {
    assert.equal((await paste([], "你好")).defaultPrevented, false, "plain text pastes as usual");
    assert.equal((await paste([file("shot.png", "image/png")])).defaultPrevented, true);
    assert.deepEqual(taken, [[["shot.png"], "paste"]]);
  } finally {
    await env.cleanup();
  }
});

test("Composer without onFiles keeps drops and pastes untouched", async () => {
  const env = await render({}, <><ComposerInput /><ComposerAction label="附件" pickFiles /></>);
  try {
    const files = [file("a.pdf", "application/pdf")];
    assert.equal((await drag(surface(), "dragenter", files)).defaultPrevented, false);
    assert.equal((await drag(surface(), "drop", files)).defaultPrevented, false);
    assert.equal((await paste(files)).defaultPrevented, false);
    assert.equal(document.querySelector(".forge-composer-drop"), null);
    assert.equal(document.querySelector('input[type="file"]'), null);
    assert.equal(document.querySelector<HTMLButtonElement>('[aria-label="附件"]')!.disabled, true, "a picker action with nowhere to send files is off");
  } finally {
    await env.cleanup();
  }
});

test("Composer picker action opens the file input and reports picked files", async () => {
  const taken: [string[], ComposerFileSource][] = [];
  const env = await render({ accept: "image/*", maxFiles: 1, onFiles: (files, source) => taken.push([files.map(item => item.name), source]) }, <><ComposerInput /><ComposerAction label="附件" pickFiles /></>);
  try {
    const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
    assert.equal(input.accept, "image/*");
    assert.equal(input.multiple, false, "one file at a time when maxFiles is 1");
    let opened = 0;
    input.click = () => { opened += 1; };
    await act(async () => { document.querySelector<HTMLButtonElement>('[aria-label="附件"]')!.click(); });
    assert.equal(opened, 1);
    Object.defineProperty(input, "files", { configurable: true, value: [file("cat.png", "image/png")] });
    await act(async () => { input.dispatchEvent(new window.Event("change", { bubbles: true })); });
    assert.deepEqual(taken, [[["cat.png"], "picker"]]);
  } finally {
    await env.cleanup();
  }
});

test("Composer puts the message back when an async send rejects", async () => {
  let reject: (reason: Error) => void = () => undefined;
  const sent: string[] = [];
  const env = await render({
    onSend: text => {
      sent.push(text);
      return new Promise<void>((_, fail) => { reject = fail; });
    },
  });
  const surfaced = watchUnhandled();
  try {
    await typeText("  导出报表 ");
    await key("Enter");
    assert.deepEqual(sent, ["导出报表"]);
    assert.equal(field().value, "", "cleared while sending");
    await act(async () => reject(new Error("offline")));
    await flush();
    assert.equal(field().value, "  导出报表 ", "restored as typed");

    await key("Enter");
    await typeText("新的一条");
    await act(async () => reject(new Error("offline")));
    await flush();
    assert.equal(field().value, "新的一条", "a newer draft is not overwritten");
    assert.deepEqual(surfaced.messages, ["offline", "offline"], "both errors still surface after the restore check");
  } finally {
    surfaced.stop();
    await env.cleanup();
  }
});

test("Composer keeps synchronous sends as they were", async () => {
  const sent: string[] = [];
  const env = await render({ onSend: text => { sent.push(text); } });
  try {
    await typeText("你好");
    await key("Enter");
    await flush();
    assert.deepEqual(sent, ["你好"]);
    assert.equal(field().value, "");
  } finally {
    await env.cleanup();
  }
});

test("Composer history walks with ↑/↓ from the edge lines and returns to the draft", async () => {
  const env = await render({ history: ["第一条", "第二条"] });
  try {
    await typeText("草稿");
    assert.equal((await key("ArrowUp")).defaultPrevented, true);
    assert.equal(field().value, "第二条");
    await key("ArrowUp");
    assert.equal(field().value, "第一条");
    assert.equal((await key("ArrowUp")).defaultPrevented, false, "the oldest entry leaves ↑ to the caret");
    assert.equal(field().value, "第一条");
    await key("ArrowDown");
    assert.equal(field().value, "第二条");
    await key("ArrowDown");
    assert.equal(field().value, "草稿", "past the newest entry the draft comes back");
    assert.equal((await key("ArrowDown")).defaultPrevented, false, "nothing below the draft");

    assert.equal((await key("ArrowUp", { isComposing: true })).defaultPrevented, false, "IME composition owns the arrows");
    assert.equal(field().value, "草稿");
    assert.equal((await key("ArrowUp", { shiftKey: true })).defaultPrevented, false, "shift+↑ still selects");

    await typeText("第一行\n第二行");
    field().setSelectionRange(field().value.length, field().value.length);
    assert.equal((await key("ArrowUp")).defaultPrevented, false, "↑ below the first line moves the caret");
    assert.equal(field().value, "第一行\n第二行");
  } finally {
    await env.cleanup();
  }
});

test("Composer arrows do nothing special without history", async () => {
  const env = await render({});
  try {
    await typeText("草稿");
    assert.equal((await key("ArrowUp")).defaultPrevented, false);
    assert.equal(field().value, "草稿");
  } finally {
    await env.cleanup();
  }
});

test("Composer keeps text from a mixed paste when every file is rejected", async () => {
  const taken: string[] = [];
  const rejected: string[] = [];
  const env = await render({ accept: ".pdf", onFiles: files => taken.push(...files.map(item => item.name)), onFilesRejected: rejections => rejected.push(...rejections.map(item => item.reason)) });
  try {
    assert.equal((await paste([file("shot.png", "image/png")], "表格里的一行")).defaultPrevented, false, "the text still pastes");
    assert.deepEqual(taken, []);
    assert.deepEqual(rejected, ["type"]);
  } finally {
    await env.cleanup();
  }
});

test("Composer restores only the latest unedited send", async () => {
  const pending: ((reason: Error) => void)[] = [];
  const done: (() => void)[] = [];
  const env = await render({ onSend: () => new Promise<void>((resolve, reject) => { done.push(resolve); pending.push(reject); }) });
  const surfaced = watchUnhandled();
  try {
    await typeText("A");
    await key("Enter");
    await typeText("B");
    await key("Enter");
    await act(async () => done[1]());
    await act(async () => pending[0](new Error("A failed")));
    await flush();
    assert.equal(field().value, "", "an older send does not come back after a newer one");
    assert.deepEqual(surfaced.messages, ["A failed"]);
  } finally {
    surfaced.stop();
    await env.cleanup();
  }
});

test("Composer does not restore over a quick action picked after sending", async () => {
  let reject: (reason: Error) => void = () => undefined;
  const sent: (string | undefined)[] = [];
  const quick = [{ id: "report", label: "生成报表", kind: "docs" as const }, { id: "note", label: "写笔记", kind: "note" as const }];
  const env = await render({ quickActions: quick, onSend: (_, action) => { sent.push(action?.id); return new Promise<void>((__, fail) => { reject = fail; }); } }, <><ComposerInput /><ComposerAction label="打开快捷卡片" toggleQuickActions /></>);
  const card = (label: string) => [...document.querySelectorAll<HTMLElement>("button")].find(button => button.textContent?.trim() === label)!;
  const surfaced = watchUnhandled();
  try {
    await act(async () => card("生成报表").click());
    await typeText("C");
    await key("Enter");
    await act(async () => document.querySelector<HTMLElement>('[aria-label="打开快捷卡片"]')!.click());
    await act(async () => card("写笔记").click());
    await act(async () => reject(new Error("C failed")));
    await flush();
    assert.equal(field().value, "", "text stays empty");
    await typeText("D");
    await key("Enter");
    assert.deepEqual(sent, ["report", "note"], "the quick action picked after sending is kept");
    assert.deepEqual(surfaced.messages, ["C failed"]);
  } finally {
    surfaced.stop();
    await env.cleanup();
  }
});

test("Composer restoreOnError={false} leaves a failed send alone", async () => {
  let reject: (reason: Error) => void = () => undefined;
  const env = await render({ restoreOnError: false, onSend: () => new Promise<void>((_, fail) => { reject = fail; }).catch(() => undefined) });
  try {
    await typeText("A");
    await key("Enter");
    await act(async () => reject(new Error("offline")));
    await flush();
    assert.equal(field().value, "");
  } finally {
    await env.cleanup();
  }
});

test("Composer hasAttachments allows sending with an empty text", async () => {
  const sent: string[] = [];
  const env = await render({ hasAttachments: true, onSend: text => { sent.push(text); } }, <><ComposerInput /><ComposerSend /></>);
  try {
    const send = document.querySelector<HTMLButtonElement>('[aria-label="发送消息"]')!;
    assert.equal(send.disabled, false);
    await act(async () => send.click());
    assert.deepEqual(sent, [""]);
  } finally {
    await env.cleanup();
  }
});

test("Composer history survives the host replacing or clearing it mid-walk", async () => {
  const env = await render({ history: ["a", "b", "c"] });
  try {
    await typeText("草稿");
    await key("ArrowUp");
    await key("ArrowUp");
    assert.equal(field().value, "b");
    await env.rerender({ history: ["x"] });
    await key("ArrowUp");
    assert.equal(field().value, "x", "a shorter history restarts from its newest entry");
    await env.rerender({ history: [] });
    assert.equal((await key("ArrowUp")).defaultPrevented, false);
    assert.equal(field().value, "x");
    await key("ArrowDown");
    assert.equal(field().value, "草稿", "↓ still returns to the draft");
  } finally {
    await env.cleanup();
  }
});

test("Composer drops the drag state when it stops taking files", async () => {
  const props = { onFiles: () => undefined };
  const env = await render(props);
  try {
    const files = [file("a.pdf", "application/pdf")];
    await drag(surface(), "dragenter", files);
    assert.ok(document.querySelector(".forge-composer-drop"));
    await env.rerender({ ...props, disabled: true });
    assert.equal(document.querySelector(".forge-composer-drop"), null);
    await env.rerender(props);
    assert.equal(document.querySelector(".forge-composer-drop"), null, "re-enabling does not bring back a stale target");
    await drag(surface(), "dragenter", files);
    await drag(surface(), "dragleave", files);
    assert.equal(document.querySelector(".forge-composer-drop"), null, "a fresh drag counts from zero");
  } finally {
    await env.cleanup();
  }
});

test("compact composer starts folded and still lets users open quick actions", async () => {
  const props: Partial<ComposerProps> = { defaultQuickActionsOpen: false, quickActions: [{ id: "report", label: "报表" }] };
  const env = await render(props, <ComposerAction label="快捷操作" toggleQuickActions />);
  try {
    const open = () => document.querySelector(".forge-composer-shell")!.hasAttribute("data-quick-open");
    assert.equal(open(), false);
    await act(async () => document.querySelector<HTMLButtonElement>('button[aria-label="快捷操作"]')!.click());
    assert.equal(open(), true);
    await env.rerender({ ...props, hasMessages: true });
    assert.equal(open(), false);
    await env.rerender(props);
    assert.equal(open(), false);
  } finally {
    env.cleanup();
  }
});

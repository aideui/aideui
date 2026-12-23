import assert from "node:assert/strict";
import { act } from "react";
import { SetupGuide, TipsPanel } from "../src/components/ui/agent/onboarding";
import { WritingAssistant, type WritingDictation } from "../src/components/ui/agent/writing-assistant";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.getAttribute("aria-label") === label)!;

test("SetupGuide counts across groups and restores expanded groups after minimizing", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const render = (done: boolean) => act(async () => env.root.render(<SetupGuide groups={[
      { id: "a", title: "工作区", tasks: [{ id: "1", label: "名称", done: true }] },
      { id: "b", title: "团队", tasks: [{ id: "1", label: "邀请", done }] },
    ]} onToggle={(...args) => calls.push(args)} />));
    await render(false);
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "1");
    await click(button("团队"));
    await click(document.querySelectorAll("input")[1]);
    assert.deepEqual(calls, [["b", "1", true]]);
    await render(true);
    assert.match(button("团队").firstElementChild!.className, /line-through/);
    await click(button("最小化"));
    await click(button("新手引导2/2"));
    assert.equal(button("团队").getAttribute("aria-expanded"), "true");
    assert.equal(document.querySelectorAll("input:checked").length, 2);
  } finally { await env.cleanup(); }
});

test("SetupGuide distinguishes the next item and lets the host edit and close", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    const render = (done: boolean) => act(async () => env.root.render(<SetupGuide locale="en" groups={[
      { id: "a", title: "Workspace", tasks: [
        { id: "1", label: "Name", done },
        { id: "2", label: "Invite", done: false },
      ] },
    ]} onToggle={() => undefined} onEdit={() => calls.push("edit")} onClose={() => calls.push("close")} />));
    await render(false);
    assert.ok(document.querySelectorAll("label")[1].querySelector(".border-dashed"));
    await render(true);
    assert.equal(document.querySelector(".border-dashed"), null);
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuetext"), "1/2");
    await click(button("Edit"));
    const toggle = button("Minimize setup guide");
    toggle.focus();
    await click(toggle);
    assert.equal(document.activeElement, toggle);
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    await click(toggle);
    await click(button("Close setup guide"));
    assert.deepEqual(calls, ["edit", "close"]);
  } finally { await env.cleanup(); }
});

test("TipsPanel only counts confirmed actions and removes completed buttons", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    const render = (done: boolean) => act(async () => env.root.render(<TipsPanel tips={[
      { id: "tip", title: "简报", description: "每周", action: "订阅", done },
    ]} onAction={id => calls.push(id)} onClose={() => calls.push("close")} />));
    await render(false);
    await click(button("订阅 · 简报"));
    assert.match(document.querySelector('[role="status"]')!.textContent!, /0\/1/);
    await render(true);
    assert.ok(!button("订阅 · 简报"));
    assert.match(document.querySelector('[role="status"]')!.textContent!, /1\/1/);
    await click(button("关闭"));
    assert.deepEqual(calls, ["tip", "close"]);
  } finally { await env.cleanup(); }
});

test("TipsPanel keeps the counter and footer outside its scrollable actions", async () => {
  const env = setup();
  const actions: string[] = [];
  try {
    await act(async () => env.root.render(<TipsPanel locale="en" footerNote="Demo only" tips={[
      { id: "search", title: "Search", description: <>Press <kbd>⌘ K</kbd></>, action: "Try" },
      { id: "pro", title: "Upgrade", description: "Team features", action: "Plans", primary: true },
      { id: "done", title: "Invite", description: "Invite members", action: "Invite", done: true },
    ]} onAction={id => actions.push(id)} />));
    assert.equal(document.querySelector('header [role="status"]')?.textContent, "1/3 done");
    assert.equal(document.querySelector("ul kbd")?.textContent, "⌘ K");
    assert.equal(document.querySelector("footer")?.textContent, "Demo only");
    assert.equal(document.querySelectorAll("ul button").length, 2);
    assert.match(button("Plans").className, /bg-foreground/);
    await click(button("Plans"));
    assert.deepEqual(actions, ["pro"]);
    assert.equal(document.querySelector('[role="status"]')?.textContent, "1/3 done");
  } finally { await env.cleanup(); }
});

test("WritingAssistant replaces partial transcripts and sends only one final prompt", async () => {
  const env = setup();
  const sent: string[] = [];
  let session!: WritingDictation;
  let aborted = 0;
  try {
    await act(async () => env.root.render(<WritingAssistant suggestions={["润色"]} turns={[]} onSend={text => sent.push(text)}
      onDictate={events => {
        session = events;
        return { stop: () => events.finish("写邮件"), abort: () => { aborted++; } };
      }} />));
    await click(button("润色"));
    await click(button("开始听写"));
    const input = document.querySelector("textarea")!;
    await act(async () => { session.update("写"); session.update("写邮"); });
    assert.equal(input.value, "写邮");
    await press(input, "Enter");
    assert.deepEqual(sent, ["润色"]);
    const first = session;
    await click(button("结束听写"));
    await click(button("开始听写"));
    await act(async () => { first.finish("过期结果"); session.fail("未授权"); session.finish("错误后重复"); });
    assert.equal(document.querySelector('[role="alert"]')?.textContent, "未授权");
    assert.deepEqual(sent, ["润色", "写邮件"]);
    await click(button("开始听写"));
  } finally { await env.cleanup(); }
  assert.equal(aborted, 1);
  session.finish("卸载后回调");
  assert.deepEqual(sent, ["润色", "写邮件"]);
});

test("WritingAssistant keeps the draft when stopping fails and ignores late results", async () => {
  const env = setup();
  const sent: string[] = [];
  let session!: WritingDictation;
  let aborted = 0;
  try {
    await act(async () => env.root.render(<WritingAssistant suggestions={[]} turns={[]} onSend={text => sent.push(text)}
      onDictate={events => {
        session = events;
        return {
          stop: () => { throw new Error("session lost"); },
          abort: () => { aborted++; events.finish("过期结果"); },
        };
      }} />));
    await click(button("开始听写"));
    await act(async () => session.update("核对时间"));
    await click(button("结束听写"));
    assert.equal(aborted, 1);
    assert.match(document.querySelector('[role="alert"]')!.textContent!, /手动发送/);
    const input = document.querySelector("textarea")!;
    assert.equal(input.readOnly, false);
    assert.equal(input.value, "核对时间");
    assert.deepEqual(sent, []);
    await click(button("发送"));
    assert.deepEqual(sent, ["核对时间"]);
  } finally { await env.cleanup(); }
});

test("WritingAssistant cancels dictation and ignores late transcripts on new chat", async () => {
  const env = setup();
  let session: WritingDictation | undefined;
  let stopped = 0;
  let reset = 0;
  try {
    await act(async () => env.root.render(<WritingAssistant turns={[{id:"a",prompt:"润色",answer:"完成"}]} suggestions={[]}
      onSend={() => assert.fail("stale transcript")} onNewChat={() => reset++}
      onDictate={callbacks => { session = callbacks; return { stop() {}, abort() { stopped++; } }; }} />));
    await click(button("开始听写"));
    await act(async () => session?.update("草稿"));
    await click(button("新会话"));
    await act(async () => session?.finish("旧会话"));
    assert.equal(reset, 1);
    assert.equal(stopped, 1);
    assert.equal(document.querySelector("textarea")?.value, "");
    assert.equal(document.activeElement, document.querySelector("textarea"));
  } finally { await env.cleanup(); }
});

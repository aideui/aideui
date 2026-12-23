import assert from "node:assert/strict";
import { act } from "react";
import { ContextCompaction, ContextMap } from "../src/components/ui/agent/context-window";
import { ReactionBar } from "../src/components/ui/agent/reaction-bar";
import { VoiceSession } from "../src/components/ui/agent/voice-session";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.getAttribute("aria-label") === label)!;

test("ContextCompaction scales token slices, guards pending work and renders the supplied summary", async () => {
  const env = setup();
  let calls = 0;
  try {
    const render = (busy: boolean, done = false) => act(async () => env.root.render(
      <ContextCompaction title="核对" limit={1000} threshold={800} compacting={busy} onCompact={() => calls++}
        items={[{ id: "s", kind: "system", label: "系统", tokens: 100 },
          done ? { id: "r", kind: "summary", label: "差额", tokens: 50 } : { id: "m", kind: "user", label: "提问", tokens: 400 }]} />));
    await render(false);
    assert.match(document.body.textContent!, /剩余 500/);
    assert.ok(document.querySelector('span[style*="width: 40%"]'));
    await click(button("立即压缩"));
    await render(true);
    assert.ok(button("立即压缩").disabled);
    assert.equal(calls, 1);
    await render(false, true);
    assert.match(document.body.textContent!, /摘要 · 差额/);
    assert.match(document.body.textContent!, /剩余 850/);
    assert.doesNotMatch(document.body.textContent!, /提问/);
  } finally { await env.cleanup(); }
});

test("ContextCompaction keeps tool details reachable and restores focus on Escape", async () => {
  const env = setup();
  try {
    const apps = Array.from({ length: 14 }, (_, i) => "工具 " + i);
    await act(async () => env.root.render(<ContextCompaction title="工具" limit={1000} threshold={900}
      items={[{ id: "tools", kind: "tools", label: "工具清单", tokens: 100, apps }]} />));
    const trigger = button("工具定义 · 工具清单 · 100");
    await press(trigger, "Enter");
    const details = document.getElementById(trigger.getAttribute("aria-controls")!)!;
    assert.equal(details.querySelectorAll("li").length, 14);
    assert.equal(details.tabIndex, 0);
    await act(async () => details.focus());
    await press(details, "Escape");
    assert.equal(document.activeElement, trigger);
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.equal(document.getElementById(details.id), null);
  } finally { await env.cleanup(); }
});

test("ContextMap preserves weighted area and scopes removal and selection by agent", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<ContextMap agents={[
      { id: "a", name: "订单", limit: 1000, segments: [
        { id: "f", label: "订单明细", kind: "files", tokens: 300, removable: true },
        { id: "g", label: "规则", kind: "files", tokens: 100 },
        { id: "t", label: "工具", kind: "tools", tokens: 200 },
        { id: "s", label: "系统", kind: "system", tokens: 150 },
      ] },
      { id: "b", name: "报告", limit: 1000, segments: [] },
    ]} value="a" onChange={id => calls.push(id)} onRemove={(...args) => calls.push(args)} />));
    const tile = button("文件 400");
    assert.equal(Math.round(parseFloat(tile.style.width) * parseFloat(tile.style.height)), 4000);
    await act(async () => tile.focus());
    assert.match(document.body.textContent!, /订单明细/);
    assert.ok(!button("移出"));
    await click(tile);
    await click(button("移出"));
    await click(button("关闭详情"));
    await click(button("文件 · 400"));
    assert.ok(button("移出"));
    const select = document.querySelector("select")!;
    await act(async () => { select.value = "b"; select.dispatchEvent(new Event("change", { bubbles: true })); });
    assert.deepEqual(calls, [["a", "f"], "b"]);
    assert.ok(!button("关闭详情"));
  } finally { await env.cleanup(); }
});

test("ReactionBar keeps count-free actions accessible and reports the next pressed state", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<ReactionBar counts={{ like: 128, repost: 10, comment: 0 }} active={["repost"]} onToggle={(...args) => calls.push(args)} />));
    for (const label of ["点赞 128", "评论 0", "转发 10", "分享"]) await click(button(label));
    assert.deepEqual(calls, [["like", true], ["comment", true], ["repost", false], ["share", true]]);
    assert.equal(button("转发 10").getAttribute("aria-pressed"), "true");
  } finally { await env.cleanup(); }
});

test("VoiceSession totals latency, hides optional metrics and stops controls at interruption", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const render = (paused: boolean, ended = false) => act(async () => env.root.render(
      <VoiceSession title="客服" turn={2} phase={ended ? "interrupted" : "thinking"} user={{ name: "我", transcript: "提问", samples: [0.2, 0.4] }}
        assistant={{ name: "助手", transcript: "", samples: [] }} budgetMs={500} pauseMs={125}
        latency={[{ label: "合成", ms: 380 }, { label: "推理", ms: 150 }]} paused={paused}
        onPauseChange={next => calls.push(next)} onInterrupt={() => calls.push("stop")} />));
    await render(false);
    assert.match(document.body.textContent!, /超出 30 ms/);
    await click(button("会话设置"));
    await click(document.querySelectorAll("input")[0]);
    assert.doesNotMatch(document.body.textContent!, /提问/);
    await click(button("暂停"));
    await render(true);
    await click(button("继续"));
    await click(button("打断"));
    await render(false, true);
    assert.deepEqual(calls, [true, false, "stop"]);
    assert.ok(!button("打断"));
    assert.match(document.body.textContent!, /已打断/);
  } finally { await env.cleanup(); }
});

test("VoiceSession keeps audio controls host-owned and returns focus after editing its latency target", async () => {
  const env = setup();
  const actions: unknown[] = [];
  try {
    const render = (budgetMs: number) => act(async () => env.root.render(
      <VoiceSession title="账单" turn={5} phase="speaking" user={{ name: "小林", transcript: "提问", samples: [.5] }}
        assistant={{ name: "Atlas", transcript: "回答", samples: [0, .5] }} elapsedMs={97000} medianMs={630}
        pauseMs={625} latency={[{ label: "模型", ms: 625 }]} budgetMs={budgetMs} onBudgetChange={ms => actions.push(ms)}
        paused={false} onPauseChange={() => {}} onInterrupt={() => {}}
        onRecordingChange={enabled => actions.push(["record", enabled])} onNoiseReductionChange={enabled => actions.push(["noise", enabled])}
        noiseReduction onDownloadRecording={() => actions.push("download")} />));
    await render(800);
    assert.match(document.body.textContent!, /余量 175 ms.*01:37.*P50 630 ms/);
    const trigger = button("会话设置");
    trigger.focus();
    await click(trigger);
    const inputs = document.querySelectorAll<HTMLInputElement>('[role="dialog"] input');
    assert.equal(inputs.length, 4);
    await click(inputs[2]);
    await click(inputs[3]);
    await click(button("600 ms"));
    await render(600);
    assert.match(document.body.textContent!, /超出 25 ms/);
    await click(button("下载录音"));
    assert.deepEqual(actions, [["noise", false], ["record", true], 600, "download"]);
    await press(document.querySelector('[role="dialog"]')!, "Escape");
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.equal(document.activeElement, trigger);
  } finally { await env.cleanup(); }
});

test("ContextMap locks historical files and restores removal in the current view", async () => {
  const env = setup();
  const file = { id: "a", label: "file", kind: "files" as const, tokens: 200, removable: true };
  try {
    await act(async () => env.root.render(<ContextMap value="a" agents={[
      { id: "a", name: "agent", limit: 1000, before: [file], segments: [{ ...file, tokens: 100 }] },
    ]} individual onChange={() => {}} onRemove={() => {}} />));
    await click(button("压缩前"));
    await click(button("file 200"));
    assert.ok(!button("移出"));
    await click(button("压缩后"));
    await click(button("file 100"));
    assert.ok(button("移出"));
  } finally { await env.cleanup(); }
});

test("ReactionBar animates both toggle directions and only the changed digits", async () => {
  const env = setup();
  try {
    const render = (liked: boolean) => act(async () => env.root.render(
      <ReactionBar counts={{ like: liked ? 129 : 128 }} active={liked ? ["like"] : []} onToggle={() => {}} />));
    const calls: [string, number, string][] = [];
    let cancelled = 0;
    Object.defineProperty(window.Element.prototype, "animate", {
      value(this: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
        calls.push([this.textContent ?? "", Number(options.duration), String(frames[0].transform)]);
        return { cancel() { cancelled++; } };
      },
    });
    await render(false);
    assert.deepEqual(calls.splice(0).map(([digit]) => digit), ["1", "2", "8"]);
    await render(true);
    await render(true);
    await render(false);
    assert.deepEqual(calls, [
      ["", 320, "scale(1)"], ["9", 400, "translateY(70%)"],
      ["", 320, "scale(1)"], ["8", 400, "translateY(70%)"],
    ]);
    assert.equal(cancelled, 5);
  } finally { await env.cleanup(); }
});

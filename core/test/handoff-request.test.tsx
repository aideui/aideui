import assert from "node:assert/strict";
import { test } from "./helpers/test";
import { act } from "react";
import { HandoffRequest } from "../src/components/ui/agent/handoff-request";
import { click, setup } from "./helpers/dom";

const action = () => document.querySelector("button")!;
const announcement = () => document.querySelector('[role="status"]')!.textContent!;
function pending() {
  let finish!: () => void;
  const promise = new Promise<void>(resolve => { finish = resolve; });
  return { promise, finish };
}

test("HandoffRequest names the customer, clock and all agents including overflow", async () => {
  const env = setup();
  try {
    const agents = ["Claude", "ChatGPT", "Gemini", "Triage", "Billing", "Support"].map(name => ({ id: name, name }));
    await act(async () => env.root.render(<HandoffRequest locale="en" customer="Tyler Brooks"
      ticket={2846} waitingSince={new Date(Date.now() - 185_000)} agents={agents} />));
    const group = document.querySelector('[role="group"]')!;
    const labelId = group.getAttribute("aria-labelledby");
    assert.equal(labelId ? document.getElementById(labelId)?.textContent : group.getAttribute("aria-label"), "Tyler Brooks");
    assert.match(action().getAttribute("aria-label")!, /take over the live chat with Tyler Brooks/i);
    assert.match(group.textContent!, /\+2/);
    assert.match(group.textContent!, /Waiting for 3 minutes/i);
    assert.ok(group.querySelector("bdi")?.closest('[aria-hidden="true"]'));
    assert.match(group.textContent!, /Tried by .*Billing.*Support/i);
    assert.match(group.textContent!, /Ticket #2846/i);
  } finally { await env.cleanup(); }
});

test("HandoffRequest locks both actions until callbacks settle and announces changes", async () => {
  const env = setup();
  const join = pending();
  const leave = pending();
  const calls: string[] = [];
  try {
    await act(async () => env.root.render(<HandoffRequest customer="张三"
      onTakeOver={() => { calls.push("join"); return join.promise; }}
      onHandBack={() => { calls.push("leave"); return leave.promise; }} />));
    for (const [request, busyLabel, nextLabel, result] of [
      [join, "接入中", "将张三交还给智能体", "已接管"],
      [leave, "退出中", "接管与张三的在线聊天", "已交还"],
    ] as const) {
      await click(action());
      assert.equal(action().getAttribute("aria-busy"), "true");
      assert.ok(action().disabled);
      assert.ok(action().textContent?.includes(busyLabel));
      await click(action());
      await act(async () => request.finish());
      assert.ok(!action().disabled);
      assert.notEqual(action().getAttribute("aria-busy"), "true");
      assert.equal(action().getAttribute("aria-label"), nextLabel);
      assert.ok(announcement().includes(result));
    }
    assert.deepEqual(calls, ["join", "leave"]);
  } finally { await env.cleanup(); }
});

test("HandoffRequest keeps ownership after a failure and allows retry", async () => {
  const env = setup();
  let attempts = 0;
  try {
    await act(async () => env.root.render(<HandoffRequest customer="张三" defaultTaken
      onHandBack={async () => { if (++attempts === 1) throw new Error("offline"); }}
      onTakeOver={() => { throw new Error("offline"); }} />));
    await click(action());
    assert.match(announcement(), /交还失败/);
    assert.equal(action().getAttribute("aria-label"), "将张三交还给智能体");
    await click(action());
    assert.equal(attempts, 2);
    assert.doesNotMatch(announcement(), /失败/);
    await click(action());
    assert.match(announcement(), /接管失败/);
    assert.equal(action().getAttribute("aria-label"), "接管与张三的在线聊天");
    assert.ok(!action().disabled);
  } finally { await env.cleanup(); }
});

test("HandoffRequest respects controlled ownership and ignores a previous ticket's completion", async () => {
  const env = setup();
  const join = pending();
  let count = 0;
  try {
    const render = (taken: boolean) => act(async () => env.root.render(<HandoffRequest customer="张三" taken={taken}
      onTakeOver={() => { count++; }} />));
    await render(false);
    await click(action());
    assert.equal(count, 1);
    assert.equal(action().getAttribute("aria-label"), "接管与张三的在线聊天");
    await render(true);
    assert.equal(action().getAttribute("aria-label"), "将张三交还给智能体");

    const ticket = (id: number) => act(async () => env.root.render(<HandoffRequest customer="张三" ticket={id}
      onTakeOver={() => join.promise} />));
    await ticket(1);
    await click(action());
    assert.ok(action().disabled);
    await ticket(2);
    assert.ok(!action().disabled);
    await act(async () => join.finish());
    assert.equal(action().getAttribute("aria-label"), "接管与张三的在线聊天");
  } finally { await env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { ContextUsage } from "../src/components/ui/agent/agent-observe";
import { IntegrationPicker, IntegrationSettings } from "../src/components/ui/agent/integrations";
import { setup, type, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.getAttribute("aria-label") === label)!;

test("ContextUsage matrix groups files, uses cumulative cell counts and guards compaction", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    const render = (busy: boolean) => act(async () => env.root.render(
      <ContextUsage variant="matrix" limit={1000} segments={[
        { id: "a", label: "合同", tokens: 115, kind: "files", removable: true },
        { id: "b", label: "资料", tokens: 105, kind: "files" },
        { id: "c", label: "对话", tokens: 600, kind: "chat" },
      ]} onRemove={id => calls.push(id)} onCompact={() => calls.push("compact")} compacting={busy} onNewChat={() => calls.push("new")} />));
    await render(false);
    assert.equal(document.querySelectorAll(".aspect-square").length, 216);
    assert.equal(document.querySelectorAll(".aspect-square.bg-fg-grey-100").length, 39);
    assert.match(document.body.textContent!, /剩余 180/);
    assert.equal(document.querySelector("summary")?.textContent, "文件220");
    assert.ok(!button("移出上下文：资料"));
    assert.equal(document.querySelector("details")?.open, false);
    await click(document.querySelector("summary")!);
    assert.equal(document.querySelector("details")?.open, true);
    await click(button("移出上下文：合同"));
    await click(button("压缩"));
    await render(true);
    assert.equal(button("压缩中").disabled, true);
    await click(button("新对话"));
    assert.deepEqual(calls, ["a", "compact", "new"]);
  } finally { await env.cleanup(); }
});

test("IntegrationPicker navigates filtered rows, wraps, clears search and ignores empty results", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const base = { features: ["同步"], category: "工具", description: "详情" };
    await act(async () => env.root.render(<IntegrationPicker services={[
      { ...base, id: "a", name: "A", domain:"service.example", connected: false }, { ...base, id: "b", name: "B", connected: true },
    ]} onToggle={(...args) => calls.push(args)} />));
    const input = document.querySelector("input")!;
    await press(input, "ArrowUp");
    await press(input, "Enter");
    await press(input, "ArrowDown");
    await press(input, "Enter");
    await type(input, "service.example");
    assert.equal(document.querySelectorAll('[role=option]').length, 1);
    assert.match(document.querySelector('[role=option]')!.textContent!, /A/);
    await type(input, "nothing");
    await press(input, "Enter");
    assert.match(document.body.textContent!, /没有匹配/);
    await press(input, "Escape");
    assert.equal(input.value, "");
    await type(input, "xyz");
    await click(button("清空"));
    assert.equal(input.value, "");
    await type(input, "a");
    await press(input, "Enter");
    assert.deepEqual(calls, [["a", true], ["b", false], ["a", true]]);
  } finally { await env.cleanup(); }
});

test("IntegrationSettings validates the host, discards a generated key and saves only explicit changes", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    const saved = { site: "store.example.com", enabled: true, timezone: "UTC" };
    await act(async () => env.root.render(<IntegrationSettings name="Demo" count={128} connectedAt="已连接" timezones={["UTC","Europe/Berlin"]} timezoneLabels={{UTC:"世界协调时", "Europe/Berlin":"柏林"}} saved={saved}
      onGenerate={() => "demo"} onSave={(...args) => calls.push(args)} />));
    const host = document.querySelector<HTMLInputElement>("input[aria-invalid]")!;
    const key = document.querySelector<HTMLInputElement>("input[type=password]")!;
    assert.match(document.querySelector("header")!.textContent!, /128/);
    assert.equal(document.querySelector("select")!.value, "UTC");
    assert.equal(document.querySelector("option")!.textContent, "世界协调时");
    assert.ok(!button("保存"));
    await click(button("生成密钥"));
    assert.equal(key.value, "demo");
    for (const bad of ["https://example.com", "a..com", "a.example/path", "-a.test", "a@b.com"]) {
      await type(host, bad);
      assert.ok(button("保存").disabled);
    }
    await click(button("放弃修改"));
    assert.equal(key.value, "");
    assert.equal(host.value, saved.site);
    await click(document.querySelector('[role="switch"][aria-label="启用同步"]')!);
    assert.match(document.body.textContent!, /同步已暂停/);
    assert.equal(calls.length, 0);
    await click(button("保存"));
    assert.deepEqual(calls, [[{ ...saved, enabled: false }, undefined]]);
    const select = document.querySelector("select")!;
    await act(async () => {
      select.value = "Europe/Berlin";
      select.dispatchEvent(new Event("change", { bubbles:true }));
    });
    assert.equal(select.selectedOptions[0].textContent, "柏林");
    assert.equal(calls.length, 1);
    await click(button("保存"));
    assert.deepEqual(calls[1], [{ ...saved, timezone: "Europe/Berlin" }, undefined]);
  } finally { await env.cleanup(); }
});

test("ContextUsage preserves keyboard focus when removing the last file and exposes exact tokens", async () => {
  const env = setup();
  try {
    const render = (files: boolean) => act(async () => env.root.render(
      <ContextUsage variant="matrix" motion="none" filesOpen limit={200000} segments={[
        { id: "chat", label: "对话", tokens: 30408, kind: "chat" },
        ...(files ? [{ id: "a", label: "合同", tokens: 9400, kind: "files" as const, removable: true }] : []),
      ]} onRemove={() => {}} savedTokens={78192} />));
    await render(true);
    const remove = button("移出上下文：合同");
    await act(async () => remove.focus());
    assert.ok(document.querySelector('[title="30,408 tokens"]'));
    assert.equal(document.querySelector("strong")!.getAttribute("title"), "39,808 tokens");
    assert.match(document.querySelector("strong")!.parentElement!.textContent!, /文件/);
    await click(remove);
    await render(false);
    assert.equal(document.activeElement?.getAttribute("aria-label"), "上下文已用 15%，查看明细");
    assert.match(document.querySelector('[role="status"]')!.textContent!, /78.2K/);
  } finally { await env.cleanup(); }
});

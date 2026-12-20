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
    assert.equal(document.querySelectorAll(".aspect-square").length, 200);
    assert.equal(document.querySelectorAll(".aspect-square.bg-fg-grey-100").length, 36);
    assert.match(document.body.textContent!, /剩余 180/);
    assert.equal(document.querySelector("summary")?.textContent, "文件220");
    assert.ok(!button("移出上下文：资料"));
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
      { ...base, id: "a", name: "A", connected: false }, { ...base, id: "b", name: "B", connected: true },
    ]} onToggle={(...args) => calls.push(args)} />));
    const input = document.querySelector("input")!;
    await press(input, "ArrowUp");
    await press(input, "Enter");
    await press(input, "ArrowDown");
    await press(input, "Enter");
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
    await act(async () => env.root.render(<IntegrationSettings name="Demo" connectedAt="已连接" timezones={["UTC"]} saved={saved}
      onGenerate={() => "demo"} onSave={(...args) => calls.push(args)} />));
    const host = document.querySelector<HTMLInputElement>("input[aria-invalid]")!;
    const key = document.querySelector<HTMLInputElement>("input[type=password]")!;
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
  } finally { await env.cleanup(); }
});

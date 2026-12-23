import assert from "node:assert/strict";
import { act } from "react";
import { ThreatModel } from "../src/components/ui/agent/threat-model";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("ThreatModel overview opens an anchored risk dialog and restores focus on Escape", async () => {
  const env = setup();
  const calls: string[] = [];
  const render = (fixed = false) => act(async () => env.root.render(
    <ThreatModel overview zones={[
      { id: "internal", label: "企业内网", nodes: [{ id: "agent", label: "助手", kind: "agent" }] },
      { id: "vendor", label: "第三方", nodes: [{ id: "model", label: "模型", kind: "service" }] },
    ]} flows={[{ id: "send", from: "agent", to: "model", data: "订单", personalData: "raw", encrypted: true, fixed }]}
      onMarkFixed={id => calls.push(id)} />));
  try {
    await render();
    const trigger = document.querySelector<HTMLButtonElement>('button[aria-label*="订单"]')!;
    assert.equal(document.querySelector('[role="dialog"]'), null);
    assert.match(trigger.ariaLabel!, /待处理风险/);
    trigger.focus();
    await click(trigger);
    const dialog = document.querySelector('[role="dialog"]')!;
    assert.match(dialog.textContent!, /企业内网 → 第三方.*已加密.*个人信息未脱敏/);
    await click(dialog.querySelector("button")!);
    assert.deepEqual(calls, ["send"]);
    await render(true);
    assert.match(dialog.textContent!, /已标记修复/);
    await press(dialog, "Escape");
    assert.equal(trigger.getAttribute("aria-expanded"), "false");
    assert.equal(document.activeElement, trigger);
    await click(document.querySelector('button[aria-label^="模型"]')!);
    const nodeDialog = document.querySelector('[role="dialog"]')!;
    assert.ok(nodeDialog.querySelector('[aria-label="流入与流出"]'));
    assert.match(nodeDialog.textContent!, /信任边界第三方个人信息接收/);
    await click([...document.querySelectorAll("button")].find(button => button.textContent === "助手 → 模型 · 订单")!);
    assert.equal(trigger.getAttribute("aria-expanded"), "true");
    assert.match(document.querySelector('[role="dialog"]')!.textContent!, /已标记修复/);
  } finally { await env.cleanup(); }
});

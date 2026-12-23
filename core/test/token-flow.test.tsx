import assert from "node:assert/strict";
import { act } from "react";
import { TokenFlow } from "../src/components/ui/agent/token-flow";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("TokenFlow changes shares with the unit, reports model links and closes detail with Escape", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<TokenFlow title="账单" previous={{ tokens: 10000, cost: 4 }}
    routes={[
      { source: "资料", model: "A", outcome: "回答", tokens: 1000, pricePerK: 1 },
      { source: "工具", model: "B", outcome: "回答", tokens: 1000, pricePerK: 3 },
      { source: "工具", model: "B", outcome: "取消", tokens: 0, pricePerK: 3 },
    ]} />));
  const button = (name: string) => document.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const card = button("资料");
  const description = () => document.getElementById(card.getAttribute("aria-describedby")!)!.textContent!;
  assert.match(description(), /50%.*流向 A 1.0K/);
  assert.match(document.querySelector("output")!.textContent!, /上次 10.0K/);
  await click(button("USD"));
  assert.match(description(), /25%.*流向 A \$1.0000/);
  assert.match(document.querySelector("output")!.textContent!, /上次 \$4.0000/);
  await click(card);
  const detail = () => document.querySelector('[role="status"]');
  assert.match(detail()!.textContent!, /资料 → A → 回答/);
  assert.doesNotMatch(detail()!.textContent!, /工具/);
  await press(card, "Escape");
  assert.equal(detail(), null);
  assert.equal(card.getAttribute("aria-expanded"), "false");
  assert.match(button("取消").textContent!, /0%/);
});

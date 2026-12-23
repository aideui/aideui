import assert from "node:assert/strict";
import { act } from "react";
import { ChangeSummary, type MetricChange } from "../src/components/ui/agent/decision-summary";
import { setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(protocol + "test");

test("ChangeSummary staggers rows only in the live view and keeps direction separate from impact", async () => {
  const env = setup();
  const items: MetricChange[] = [
    { id: "active", label: "活跃用户", direction: "up", impact: "positive", description: "增长 6.1% 至 1.82 万人" },
    { id: "stable", label: "API", direction: "flat", description: "持平" },
    { id: "churn", label: "流失率", direction: "down", impact: "positive", description: "降至 2.1%" },
    { id: "tickets", label: "支持工单", direction: "up", impact: "negative", description: "增加 14%" },
  ];
  try {
    const render = (motion: "auto" | "none") => act(async () => env.root.render(
      <ChangeSummary motion={motion} period="本周" items={items} />
    ));
    await render("auto");
    const section = document.querySelector("section")!;
    assert.equal(document.getElementById(section.getAttribute("aria-labelledby")!)?.textContent, "近期变化");
    const rows = () => [...section.querySelectorAll<HTMLElement>("dl > div")];
    assert.deepEqual(rows().map(row => row.style.animationDelay), ["120ms", "190ms", "260ms", "330ms"]);
    assert.ok(rows().every(row => row.className.includes("forge-change-in_520ms")));
    assert.deepEqual(rows().map(row => row.querySelector("dt")!.className.includes("tracking-")), [true, false, true, true]);
    assert.ok(section.querySelector('[data-direction="down"][data-impact="positive"]'));
    assert.ok(section.querySelector('[data-direction="up"][data-impact="negative"]'));
    assert.ok(section.querySelector('[data-direction="flat"][data-impact="neutral"]'));
    await render("none");
    assert.ok(rows().every(row => !row.style.animationDelay && !row.className.includes("forge-change-in")));
    assert.equal(section.querySelectorAll("dt").length, 4);
  } finally { await env.cleanup(); }
});

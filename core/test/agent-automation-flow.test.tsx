import assert from "node:assert/strict";
import { act, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentTaskCard } from "../src/components/ui/agent/agent-task-card";
import { AgentIsland } from "../src/components/ui/agent/agent-island";
import { CacheFlow } from "../src/components/ui/agent/cache-flow";
import { ConfidenceGate } from "../src/components/ui/agent/confidence-gate";
import { MailCompose } from "../src/components/ui/agent/mail-compose";
import { ModelCascade } from "../src/components/ui/agent/model-cascade";
import { click, press, setup, type } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(protocol + "test");
const button = (label: string) => [...document.querySelectorAll("button")].find(b => b.textContent?.includes(label))!;
const item = { source: "Inbox", title: "Invoice", text: "Check", output: "42" };

test("island expands, keeps the latest three steps and restores focus on Escape", async () => {
  const env = setup();
  function Demo() {
    const [paused, set] = useState(false);
    return <AgentIsland name="Aide" status={paused ? "paused" : "working"} onPauseChange={set}
      steps={["A","B","C","D"].map(label => ({ id: label, label }))} />;
  }
  try {
    await act(async () => env.root.render(<Demo />));
    await click(button("D"));
    assert.equal(document.querySelector("ol")?.textContent, "BCD");
    await click(button("暂停"));
    await press(button("继续"), "Escape");
    assert.equal(document.activeElement, button("D"));
    assert.equal(document.querySelector("ol"), null);
  } finally { await env.cleanup(); }
});

test("confidence threshold includes ties and excludes unknown labels from accuracy", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<ConfidenceGate agent={{ name: "Aide", description: "AI" }}
      decisions={[{ ...item, id: "1", score: 0.84, correct: false }, { ...item, id: "2", score: 0.85, correct: true }, { ...item, id: "3", score: 0.96 }]} />));
    assert.match(document.body.textContent!, /自动化率67%准确率100%拦截错误1 \/ 1/);
    await type(document.querySelector("input")!, "0.84");
    assert.match(document.body.textContent!, /自动化率100%准确率50%拦截错误0 \/ 1/);
  } finally { await env.cleanup(); }
});

test("cascade sums visited tiers and computes an even median on the selected window", () => {
  const html = renderToStaticMarkup(<ModelCascade window={2} tiers={[
    { id: "a", name: "A", description: "", costPer1k: 1, latencyMs: 2 },
    { id: "b", name: "B", description: "", costPer1k: 8, latencyMs: 10 },
  ]} requests={["b","a","b"].map((tier,i) => ({ ...item, id: String(i), tier }))} />);
  assert.match(html, /\$5\.00/);
  assert.match(html, />7 ms</);
  assert.match(html, />38%</);
});

test("cascade keeps pending invoices out of model costs and shows the human fee per review", () => {
  const tiers = [
    { id: "a", name: "A", description: "", costPer1k: .02, latencyMs: .4 },
    { id: "b", name: "B", description: "", costPer1k: 9, latencyMs: 2100 },
    { id: "c", name: "C", description: "", costPer1k: 1400, latencyMs: 360000, human: true },
  ];
  const requests = Array.from({ length: 117 }, (_, i) => ({ ...item, id: String(i), tier: i < 101 ? "a" : i < 112 ? "b" : "c" }));
  const html = renderToStaticMarkup(<ModelCascade modelCostsOnly tiers={tiers} requests={requests} pending={{...item, id: "next"}} />);
  assert.match(html, /A 正在读取/);
  assert.match(html, /C 5 \/ 117/);
  assert.match(html, /\$1\.40 \/ 次/);
  assert.match(html, />\$1\.25</);
  const preview = renderToStaticMarkup(<ModelCascade preview modelCostsOnly tiers={tiers} requests={[...requests, {...item, id: "next", tier: "a"}]} />);
  assert.match(preview, />\$1\.24</);
  assert.doesNotMatch(preview, /<animate|正在读取/);
});

test("cache filters a source, weights hit rates and normalizes model shares", async () => {
  const env = setup();
  try {
    const sources = [{ id: "1", label: "API", rate: 25, hitRate: 0 }, { id: "2", label: "Web", rate: 75, hitRate: 1 }];
    const models = [{ id: "a", label: "A", share: 2, errorRate: 0.3 }, { id: "b", label: "B", share: 1, errorRate: 0 }];
    await act(async () => env.root.render(<CacheFlow title="Cache" ranges={["7d", "24h"].map(id => ({ id, label: id, sources, models, description: "" }))} />));
    assert.match(document.body.textContent!, /75\.0%/);
    assert.match(document.body.textContent!, /5\.00%/);
    await click(button("API"));
    assert.match(document.body.textContent!, /20\.00%/);
    await press(button("7d"), "ArrowRight");
    assert.equal(button("24h").getAttribute("aria-checked"), "true");
    assert.equal(button("API").getAttribute("aria-pressed"), "false");
  } finally { await env.cleanup(); }
});

test("mail only sends on explicit action, preserves edits and requires a recipient", async () => {
  const env = setup();
  const sent: string[] = [];
  const person = { id: "1", name: "Kim", email: "kim@example.com" };
  try {
    await act(async () => env.root.render(<MailCompose from={person} to={[person]} subject="test" lines={[["Hi ", { variable: "name" }]]}
      onSend={mail => sent.push(mail.subject + " " + mail.text)} onDiscard={() => undefined} />));
    await type(document.querySelector('input:not([type="file"])')!, "edited");
    assert.equal(sent.length, 0);
    await click(button("发送"));
    assert.deepEqual(sent, ["edited Hi {name}"]);
    await click(document.querySelector('[aria-label="移除Kim"]')!);
    assert.equal(button("发送").disabled, true);
    await click(button("丢弃"));
    assert.equal(document.querySelector<HTMLInputElement>('input:not([type="file"])')!.value, "");
  } finally { await env.cleanup(); }
});

test("mail retains structured variables and links after editing surrounding text", async () => {
  const env = setup();
  const person = { id: "1", name: "Kim", email: "kim@example.com" };
  try {
    await act(async () => env.root.render(<MailCompose from={person} to={[person]} subject="test"
      lines={[["Hi ", { variable: "name" }], [{ chip: "calendar", href: "https://example.com/calendar" }]]} />));
    await click(document.querySelector('[aria-label="正文"]')!);
    await type(document.querySelector("textarea")!, "Hello {name}\nSee calendar.");
    await act(async () => document.querySelector("textarea")!.blur());
    assert.equal(document.querySelector('[aria-label="正文"] span')?.textContent, "{name}");
    assert.equal(document.querySelector("a")?.href, "https://example.com/calendar");
  } finally { await env.cleanup(); }
});

test("agent task reports fractional progress, retries and restores toggle focus", async () => {
  const env = setup();
  const changes: boolean[] = [];
  try {
    await act(async () => env.root.render(<AgentTaskCard title="定价" priority="urgent" runtime={127} onOpenChange={next => changes.push(next)}
      menu={[{ id: "inspect", label: "查看记录" }]} agents={[{ id: "a", name: "设计" }]} subtasks={[
        { id: "1", label: "定稿", done: true, agent: "a", retry: "缺少折扣", retries: 2 },
        { id: "2", label: "核对", working: true, progress: .5, activity: ["检查配色"] },
      ]} />));
    const toggle = button("定价");
    await click(document.querySelector('[aria-label="更多操作"]')!);
    assert.equal(document.querySelector('[role="menuitem"]')?.textContent, "查看记录");
    await click(document.querySelector('[role="menuitem"]')!);
    assert.equal(toggle.getAttribute("aria-expanded"), "false");
    assert.match(toggle.getAttribute("aria-label")!, /75%.*紧急.*2 分 7 秒.*设计/);
    await click(toggle);
    assert.equal(document.querySelectorAll("li").length, 2);
    assert.match(document.querySelector("li")!.textContent!, /已完成.*设计.*重试 2 次.*缺少折扣/);
    assert.equal(document.querySelector("li button"), null);
    assert.equal(toggle.getAttribute("aria-expanded"), "true");
    await press(toggle, "Escape");
    assert.equal(document.activeElement, toggle);
    assert.deepEqual(changes, [true, false]);
    assert.equal(document.querySelector("ol"), null);
  } finally { await env.cleanup(); }
});

test("controlled task card delegates menus and keeps incomplete progress below 100", async () => {
  const env = setup();
  const actions: string[] = [];
  try {
    await act(async () => env.root.render(<AgentTaskCard open title="Test" locale="en" status="in-review"
      menu={[{ id: "copy", label: "Duplicate", onSelect: () => actions.push("copy") }]}
      onOpenChange={open => actions.push(String(open))}
      subtasks={[{ id: "1", label: "Check", working: true, progress: .999 }]} />));
    assert.match(document.body.textContent!, /99%.*In review/);
    await click(document.querySelector('[aria-label="More actions"]')!);
    await click(document.querySelector('[role="menuitem"]')!);
    await click(button("Test"));
    assert.deepEqual(actions, ["copy", "false"]);
    assert.equal(button("Test").getAttribute("aria-expanded"), "true");
  } finally { await env.cleanup(); }
});

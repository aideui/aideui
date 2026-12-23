import assert from "node:assert/strict";
import { act } from "react";
import { TaintFlow, TokenBudget, TokenFlow, TokenForecast, ToolActivity, ToolCallsNetwork } from "../src";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

function button(label: string) {
  const b = Array.from(document.querySelectorAll("button")).find(
    (e) => e.textContent === label || e.ariaLabel === label || e.getAttribute("aria-label") === label,
  );
  assert.ok(b, label);
  return b;
}

test("blocked flow does not propagate to the recipient", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TaintFlow
        title="Report"
        actors={["A", "B", "C"]}
        messages={[
          { id: "1", from: "A", to: "B", label: "first", detail: "source", untrusted: true },
          { id: "2", from: "B", to: "C", label: "second", detail: "stop", blocked: true },
          { id: "3", from: "C", to: "A", label: "third", detail: "later" },
        ]}
      />,
    ),
  );
  await click(button("C → A · third"));
  assert.match(document.querySelector('[role="status"]')!.textContent!, /正常/);
  await click(button("B → C · second"));
  assert.match(document.querySelector('[role="status"]')!.textContent!, /已拦截/);
});
test("taint flow identifies the first unsafe step and preserves prior blocks across clean receipts", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(
    <TaintFlow title="比较报价" actors={["网站", "助手", "邮箱"]} actorMeta={{ 网站: { external: true } }}
      messages={[
        { id: "1", from: "助手", to: "网站", label: "查询", detail: "价格" },
        { id: "2", from: "网站", to: "助手", label: "返回", detail: "外部内容", untrusted: true },
        { id: "3", from: "助手", to: "邮箱", label: "外发", detail: "未授权", blocked: true },
        { id: "4", from: "助手", to: "邮箱", label: "发送", detail: "隔离通道", propagate: false },
        { id: "5", from: "邮箱", to: "助手", label: "回执", detail: "成功" },
      ]} />,
  ));
  assert.match(document.querySelector("output")!.textContent!, /第 2 步起存在风险.*已拦截 1 次/);
  await click(button("助手 → 邮箱 · 发送"));
  assert.match(document.querySelector('[role="status"]')!.textContent!, /不可信/);
  await click(button("邮箱 → 助手 · 回执"));
  assert.match(document.querySelector('[role="status"]')!.textContent!, /正常/);
  await click(button("邮箱 → 助手 · 回执"));
  assert.equal(document.querySelector('[role="status"]'), null);
});

test("budget shows the mean and individual excess", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TokenBudget
        title="Budget"
        limit={100}
        runs={[
          { id: "a", tokens: 80, model: "A" },
          { id: "b", tokens: 150, model: "B" },
        ]}
      />,
    ),
  );
  assert.match(document.body.textContent!, /115/);
  await press(button("a · A · 80 tokens · 超出 0"), "ArrowRight");
  assert.match(document.querySelector("output")!.textContent!, /超出 50/);
});
test("budget keeps one keyboard entry, distinguishes exact limits and dismisses details", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(
    <TokenBudget title="预算" limit={250000} action={<a href="/usage">打开</a>}
      runs={[{ id: "1", tokens: 100000, model: "A" }, { id: "2", tokens: 250000, model: "B" }]} />,
  ));
  assert.match(document.body.textContent!, /175k.*限额 · 250k.*0 次超限/);
  assert.equal(document.querySelector("a")?.getAttribute("href"), "/usage");
  assert.equal(document.querySelector(".text-fg-red"), null);
  const first = button("1 · A · 100,000 tokens · 超出 0");
  const last = button("2 · B · 250,000 tokens · 超出 0");
  await press(first, "End");
  assert.equal(document.activeElement, last);
  assert.equal(first.tabIndex, -1);
  assert.equal(last.tabIndex, 0);
  await press(last, "Home");
  assert.equal(document.activeElement, first);
  await press(first, "Escape");
  assert.equal(document.querySelector("output")?.textContent, "");
});

test("flow switches units and totals only related routes", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TokenFlow
        title="Flow"
        routes={["A", "B"].map((source, i) => ({
          source,
          model: "M",
          outcome: "OK",
          tokens: 1000,
          pricePerK: i + 1,
        }))}
      />,
    ),
  );
  await click(button("USD"));
  await click(button("A"));
  assert.match(document.querySelector("output")!.textContent!, /\$3.0000/);
  assert.match(document.querySelector('[role="status"]')!.textContent!, /\$1.0000/);
  assert.doesNotMatch(document.querySelector('[role="status"]')!.textContent!, /B →/);
});
test("forecast crosses into bands with keyboard and switches history", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <TokenForecast
        title="Weeks"
        history={Array.from({ length: 40 }, (_, i) => ({ date: String(i), value: i }))}
        forecast={[{ date: "next", value: 50, likely: [45, 55], possible: [40, 60] }]}
      />,
    ),
  );
  const slider = () => document.querySelector<HTMLElement>('[role="slider"]')!;
  await press(slider(), "ArrowRight");
  assert.match(document.querySelector("output")!.textContent!, /45–55.*40–60/);
  await click(button("12 个月"));
  assert.equal(slider().getAttribute("aria-valuemax"), "41");
});
test("activity arrows move between tools on the same date", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <ToolActivity title="Tools" days={[{ date: "01", counts: { A: 3, B: 5 } }]} tools={["A", "B"]} />,
    ),
  );
  await press(button("01 · A · 3 次调用"), "ArrowDown");
  assert.equal(document.activeElement, button("01 · B · 5 次调用"));
});
test("activity keeps a single tab stop and announces missing counts across dates", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(
    <ToolActivity title="Tools" locale="en" action={<a href="/tools">Open</a>} tools={["A", "B"]}
      days={[{ date: "01", counts: { A: 1000, B: 5 } }, { date: "02", counts: { B: 8 } }]} />,
  ));
  assert.match(document.body.textContent!, /Today · 8.*1,013 calls.*2 days · 2 tools/);
  assert.equal(document.querySelector("a")?.getAttribute("href"), "/tools");
  const first = button("01 · A · 1000 calls");
  const next = button("02 · A · 0 calls");
  await press(first, "End");
  assert.equal(document.activeElement, next);
  assert.equal(document.querySelector("output")?.textContent, "02 · A · 0 calls");
  assert.equal(document.querySelectorAll('button[tabindex="0"]').length, 1);
  await press(next, "Home");
  assert.equal(document.activeElement, first);
  await press(first, "Escape");
  assert.equal(document.querySelector("output")?.textContent, "");
});

test("network filters retries and restores row focus on escape", async (t) => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () =>
    env.root.render(
      <ToolCallsNetwork
        title="Calls"
        calls={["Read", "Write"].map((name, i) => ({
          id: name,
          name,
          kind: "tool",
          agent: "A",
          bytes: 10,
          startMs: i,
          durationMs: 1,
          request: {},
          response: {},
          retries: i ? [{ status: 503 }] : [],
        }))}
      />,
    ),
  );
  await click(button("重试 1"));
  assert.equal(document.querySelectorAll("tbody tr").length, 1);
  const row = button("Write ↻1");
  await click(row);
  assert.match(document.querySelector("aside")!.textContent!, /503/);
  await press(button("关闭"), "Escape");
  assert.equal(document.querySelector("aside"), null);
  assert.equal(document.activeElement, row);
});

test("network time filters retain overlapping calls, reset with Escape and expose timing details", async t => {
  const env = setup();
  t.after(env.cleanup);
  const change = async (input: HTMLInputElement, value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => env.root.render(
    <ToolCallsNetwork title="Calls" calls={[
      { id: "a", name: "Read", agent: "A", kind: "tool", startMs: 0, durationMs: 100, bytes: 500, request: {}, response: {} },
      { id: "b", name: "Model", summary: "Review", agent: "B", kind: "llm", startMs: 300, durationMs: 700, bytes: 3000,
        tokens: 2100, request: { prompt: "summary" }, response: { status: 200 } },
    ]} />,
  ));
  assert.match(document.querySelector("footer")!.textContent!, /2.1K tokens/);
  const start = document.querySelector<HTMLInputElement>('input[aria-label="开始"]')!;
  await change(start, "50");
  assert.equal(document.querySelectorAll("tbody tr").length, 1);
  await press(start, "Escape");
  assert.equal(document.querySelectorAll("tbody tr").length, 2);
  await click(button("耗时"));
  await click(button("耗时"));
  assert.match(document.querySelector("tbody tr")!.textContent!, /Model/);
  await change(document.querySelector<HTMLInputElement>('input[type="search"]')!, "review");
  assert.equal(document.querySelectorAll("tbody tr").length, 1);
  await click(document.querySelector("tbody button")!);
  assert.match(document.querySelector("aside pre")!.textContent!, /summary/);
  await click(button("响应"));
  assert.match(document.querySelector("aside pre")!.textContent!, /200/);
  await click([...document.querySelectorAll("aside button")].find(b => b.textContent === "耗时")!);
  assert.match(document.querySelector("aside pre")!.textContent!, /"durationMs": 700/);
  await click(button("工具 1"));
  assert.equal(document.querySelector("aside"), null);
  assert.match(document.body.textContent!, /无匹配调用/);
});

test("forecast separates history, event growth and possible values, including empty history", async t => {
  const env = setup();
  t.after(env.cleanup);
  const history = [
    { date: "2026-01-05", value: 100, event: { label: "新模型", icon: "A", highlight: true } },
    { date: "2026-01-12", value: 180 },
  ];
  await act(async () => env.root.render(<TokenForecast title="项目" history={history}
    forecast={[{ date: "2026-01-19", value: 216, likely: [200, 220], possible: [190, 250] }]} />));
  assert.match(document.body.textContent!, /期末预测216\+20%新模型以来\+80%/);
  await click(button("新模型"));
  const slider = document.querySelector('[role="slider"]')!;
  assert.equal(slider.getAttribute("aria-valuenow"), "1");
  await press(slider, "End");
  assert.match(slider.getAttribute("aria-valuetext")!, /较可能 200–220.*可能 190–250/);
  await act(async () => env.root.render(<TokenForecast title="项目" history={[]} forecast={[]} />));
  assert.match(document.body.textContent!, /暂无历史用量/);
});

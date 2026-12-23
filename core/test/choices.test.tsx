import assert from "node:assert/strict";
import { act } from "react";
import { MessageActions } from "../src/components/ui/agent/agent-conversation";
import { ModelPicker } from "../src/components/ui/agent/model-picker";
import { PromptHistory } from "../src/components/ui/agent/prompt-history";
import { setup, type, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.getAttribute("aria-label") === label)!;

test("MessageActions guards busy retries, delegates speech and waits for explicit feedback", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<MessageActions retrying onRetry={() => calls.push("retry")} reading onReadChange={next => calls.push(next)}
      onFeedback={vote => calls.push(vote)} feedbackReasons={["原因一", "原因二"]} confirmReason onFeedbackReason={reason => calls.push(reason)} />));
    assert.ok(button("重新生成").disabled);
    await click(button("停止朗读"));
    await click(button("没帮助"));
    assert.ok(button("发送").disabled);
    await click(button("原因一"));
    await click(button("原因二"));
    assert.deepEqual(calls, [false, "down"]);
    await click(button("发送"));
    assert.deepEqual(calls, [false, "down", "原因二"]);
    await click(button("有帮助"));
    await click(button("没帮助"));
    assert.ok(button("发送").disabled);
  } finally { await env.cleanup(); }
});

test("ModelPicker previews on arrow keys, selects on click and delegates reasoning and search", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<ModelPicker value="a" models={[
      { id: "a", name: "A", description: "快", price: "$1", ratings: { speed: 5, quality: 3, cost: 1 } },
      { id: "b", name: "B", description: "稳", price: "$5", ratings: { speed: 2, quality: 5, cost: 5 } },
    ]} onChange={id => calls.push(id)} effort="medium" onEffortChange={next => calls.push(next)} onWebSearchChange={next => calls.push(next)} />));
    const options = document.querySelectorAll('[role="option"]');
    await press(options[0], "ArrowDown");
    assert.equal(document.activeElement, options[1]);
    assert.match(document.body.textContent!, /\$5/);
    assert.equal(options[0].getAttribute("aria-selected"), "true");
    assert.equal(calls.length, 0);
    await click(options[1]);
    await click(button("高"));
    await click(document.querySelector('[aria-label="扩展思考"]')!);
    await click(document.querySelector('[aria-label="联网搜索"]')!);
    assert.deepEqual(calls, ["b", "high", null, true]);
  } finally { await env.cleanup(); }
});

test("ModelPicker keeps collapsed effort controls inert and enables the middle level from the full switch row", async () => {
  const env = setup();
  const values: unknown[] = [];
  try {
    const render = (effort: "medium" | null) => act(async () => env.root.render(
      <ModelPicker value="auto" models={[{ id: "auto", name: "自动", description: "按任务选择" }]}
        onChange={() => assert.fail("settings must not select a model")} effort={effort} onEffortChange={next => values.push(next)} />
    ));
    await render(null);
    const group = document.querySelector('[role="radiogroup"]')!;
    const row = document.querySelector('[role="switch"]')!;
    assert.ok(group.closest("[inert]"));
    assert.equal(row.getAttribute("aria-checked"), "false");
    await click(row.querySelector("span")!);
    assert.deepEqual(values, ["medium"]);
    await render("medium");
    assert.equal(group.closest("[inert]"), null);
    assert.equal(button("中").getAttribute("aria-checked"), "true");
    assert.equal(row.getAttribute("aria-checked"), "true");
    await click(row);
    assert.deepEqual(values, ["medium", null]);
  } finally { await env.cleanup(); }
});

test("PromptHistory keeps old versions available and ignores composing Enter, blank and unchanged prompts", async () => {
  const env = setup();
  const calls: unknown[] = [];
  try {
    await act(async () => env.root.render(<PromptHistory title="邮件" items={[{ id: "row", current: "b", versions: [
      { id: "a", text: "初稿", answer: "旧答案" }, { id: "b", text: "改稿", answer: "新答案", files: ["计划", "示例.docx", "表格.xlsx"] },
    ] }]} onSelect={(...args) => calls.push(args)} onResend={(...args) => calls.push(args)} />));
    const metadata = document.getElementById(button("编辑：改稿").getAttribute("aria-describedby")!);
    assert.match(metadata!.textContent!, /计划\+2, 示例.docx, 表格.xlsx/);
    await click(button("查看回答：改稿"));
    assert.equal(document.querySelector("p")!.hidden, false);
    await click(button("编辑：改稿"));
    await press(document.querySelector("input")!, "Escape");
    assert.equal(document.querySelector("input"), null);
    assert.equal(document.activeElement, button("编辑：改稿"));
    await click(button("v1初稿"));
    assert.deepEqual(calls, [["row", "a"]]);
    await click(button("编辑：改稿"));
    const input = document.querySelector("input")!;
    await press(input, "Enter");
    await type(input, " ");
    await press(input, "Enter");
    await type(input, " 新问题 ");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true })); });
    assert.equal(calls.length, 1);
    await press(input, "Enter");
    assert.deepEqual(calls[1], ["row", "b", "新问题"]);
    assert.match(document.body.textContent!, /新答案/);
    assert.doesNotMatch(document.body.textContent!, /旧答案/);
  } finally { await env.cleanup(); }
});

test("MessageActions dismisses feedback with Escape without submitting", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<MessageActions onFeedback={() => undefined} confirmReason feedbackReasons={["重复"]} onFeedbackReason={() => assert.fail("unexpected submit")} />));
    await click(button("没帮助"));
    assert.equal(button("没帮助").getAttribute("aria-expanded"), "true");
    await click(button("重复"));
    await press(button("重复"), "Escape");
    assert.equal(document.activeElement, button("没帮助"));
    assert.equal(button("没帮助").getAttribute("aria-expanded"), "false");
    assert.equal(button("重复"), undefined);
  } finally { await env.cleanup(); }
});

test("ModelPicker keeps selection on Home and End and switches effort with arrows", async () => {
  const env = setup();
  const values: unknown[] = [];
  try {
    await act(async () => env.root.render(<ModelPicker value="a" models={["a","b","c"].map(id => ({ id, name: id, description: id }))}
      onChange={() => assert.fail("preview must not select")} effort="medium" onEffortChange={next => values.push(next)} />));
    const options = document.querySelectorAll('[role="option"]');
    await press(options[0], "End");
    assert.equal(document.activeElement, options[2]);
    await press(options[2], "Home");
    assert.equal(document.activeElement, options[0]);
    assert.equal(options[0].getAttribute("aria-selected"), "true");
    await press(button("中"), "ArrowLeft");
    assert.deepEqual(values, ["low"]);
    assert.equal(document.activeElement, button("低"));
  } finally { await env.cleanup(); }
});

test("MessageActions optionally accepts a comment and clears it on dismissal", async () => {
  const env = setup();
  const reports: string[] = [];
  try {
    await act(async () => env.root.render(<MessageActions confirmReason feedbackReasons={["太长","其他"]} feedbackDetailReason="其他"
      onFeedback={() => undefined} onFeedbackReason={value => reports.push(value)} />));
    const detail = () => document.querySelector<HTMLInputElement>('[aria-label="补充反馈"]')!;
    await click(button("没帮助"));
    await click(button("其他"));
    await type(detail(), "不应保留");
    await press(detail(), "Escape");
    assert.equal(document.activeElement, button("没帮助"));
    await click(button("没帮助"));
    await click(button("其他"));
    assert.equal(detail().value, "");
    await type(detail(), "  缺少日期  ");
    await press(detail(), "Enter");
    assert.deepEqual(reports, ["其他：缺少日期"]);
    assert.equal(document.activeElement, button("没帮助"));
    await click(button("有帮助"));
    await click(button("没帮助"));
    await click(button("其他"));
    await click(button("发送"));
    assert.deepEqual(reports, ["其他：缺少日期", "其他"]);
  } finally { await env.cleanup(); }
});

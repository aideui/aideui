import { DecisionCard, type DecisionPrompt } from "../src/components/ui/agent/decision-card";
import { ChangeSummary, DecisionInbox, type InboxDecision } from "../src/components/ui/agent/decision-summary";
import { BlockedOnYou } from "../src/components/ui/agent/blocked-on-you";
import { ApprovalGates, type GateRequest } from "../src/components/ui/agent/approval-gates";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { AgentInbox, AwaySummary, RunningNow } from "../src/components/ui/agent/agent-ops";
import { AgentPlan, AgentTrail, type PlanStep } from "../src/components/ui/agent/agent-run";
import { AgentCheckpoints, AutonomySelector, ChangeLedger, type LedgerEntry } from "../src/components/ui/agent/agent-governance";
import { AgentTree, ContextUsage, TraceWaterfall } from "../src/components/ui/agent/agent-observe";
import { Approval, ConfirmCard } from "../src/components/ui/agent/approval";
import { CitedAnswer } from "../src/components/ui/agent/cited-answer";
import { AttachmentList, PromptQueue, RunControls } from "../src/components/ui/agent/composer-parts";
import { ChoiceCard, Question } from "../src/components/ui/agent/question";
import { Composer, ComposerAction, ComposerInput, ComposerSend, ComposerToolbar } from "../src/components/ui/agent/composer";
import { ConversationList } from "../src/components/ui/agent/conversation-list";
import { InlineDiff, resolveInlineDiff } from "../src/components/ui/agent/inline-diff";
import { Reasoning, ThinkingIndicator } from "../src/components/ui/agent/thinking";
import { ToolCall, ToolCallGroup } from "../src/components/ui/agent/tool-call";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

async function mount(node: React.ReactNode) {
  const dom = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true, window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, HTMLInputElement: dom.window.HTMLInputElement, HTMLTextAreaElement: dom.window.HTMLTextAreaElement, KeyboardEvent: dom.window.KeyboardEvent, getComputedStyle: dom.window.getComputedStyle.bind(dom.window) });
  const root = createRoot(document.getElementById("root")!);
  await act(async () => root.render(node));
  return {
    click: async (selector: string) => act(async () => { document.querySelector<HTMLElement>(selector)!.click(); }),
    clickText: async (text: string) => act(async () => { [...document.querySelectorAll<HTMLElement>("button")].find(button => button.textContent?.trim() === text)!.click(); }),
    key: async (selector: string, key: string) => act(async () => { document.querySelector(selector)!.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })); }),
    html: () => document.body.innerHTML,
    unmount: async () => act(async () => root.unmount()),
  };
}

test("thinking states are driven by the host", () => {
  const thinking = renderToStaticMarkup(<Reasoning status="thinking" text="先读订单。" />);
  assert.ok(thinking.includes("思考中") && thinking.includes("先读订单。"), "open while thinking");
  const done = renderToStaticMarkup(<Reasoning status="done" duration={4200} steps={[{ id: "a", label: "读订单" }, { id: "b", label: "算金额" }]} />);
  assert.ok(done.includes("思考了 4.2 秒") && done.includes("2 步"));
  assert.ok(!done.includes("读订单"), "folded once done");
  assert.ok(renderToStaticMarkup(<ThinkingIndicator phases={["读取页面", "查询订单"]} />).includes("读取页面"));
});

test("tool calls show status, approval and grouped summary", () => {
  const html = renderToStaticMarkup(
    <ToolCallGroup count={2} status="error">
      <ToolCall name="search_orders" status="success" summary="12 条" duration={1300} args={{ q: "退款" }} />
      <ToolCall name="refund" status="error" error="余额不足" />
    </ToolCallGroup>,
  );
  for (const text of ["调用了 2 次工具", "search_orders", "12 条", "1.3 秒", "失败", "余额不足"]) assert.ok(html.includes(text), text);
  const asking = renderToStaticMarkup(<ToolCall name="refund" status="awaiting-approval" approvalReason="金额超过 500 元" onApprove={() => undefined} onDeny={() => undefined} />);
  for (const text of ["待确认", "金额超过 500 元", "允许", "拒绝"]) assert.ok(asking.includes(text), text);
});

test("Question answers with number keys and walks through several questions", async () => {
  let submitted: unknown;
  const view = await mount(<Question onSubmit={answers => { submitted = answers; }} questions={[
    { id: "range", title: "统计范围", options: [{ id: "week", label: "本周" }, { id: "month", label: "本月", recommended: true }] },
    { id: "format", title: "输出格式", options: [{ id: "table", label: "表格" }, { id: "chart", label: "图表" }], multiple: true },
  ]} />);
  try {
    assert.ok(view.html().includes("1 / 2") && view.html().includes("推荐"));
    await view.key('[role="group"]', "2");
    assert.ok(view.html().includes("2 / 2"), "a single choice moves on");
    await view.key('[role="group"]', "1");
    await view.key('[role="group"]', "2");
    await view.clickText("提交");
    assert.deepEqual(submitted, { range: { optionIds: ["month"] }, format: { optionIds: ["table", "chart"] } });
  } finally {
    await view.unmount();
  }
  const answered = renderToStaticMarkup(<Question onSubmit={() => undefined} answers={{ range: { optionIds: ["week"] } }} questions={[{ id: "range", title: "统计范围", options: [{ id: "week", label: "本周" }] }]} />);
  assert.ok(answered.includes("统计范围：") && answered.includes("本周"));
});

test("ChoiceCard keeps its single-question contract", async () => {
  const answers: unknown[] = [];
  const view = await mount(<ChoiceCard title="选哪个账号" options={[{ id: "u1", label: "张三" }, { id: "u2", label: "李四" }]} onAnswer={answer => answers.push(answer)} />);
  try {
    await view.clickText("李四");
    assert.deepEqual(answers, [{ optionId: "u2" }]);
  } finally {
    await view.unmount();
  }
  assert.ok(renderToStaticMarkup(<ChoiceCard title="选哪个账号" options={[]} answered="张三" onAnswer={() => undefined} />).includes("张三"));
});

test("Approval removes permission controls and preview when a request resolves", () => {
  const props = { title: "简报", icon: <span>信封</span>, permission: <input type="checkbox" />, preview: <p>收件人</p> };
  const pending = renderToStaticMarkup(<Approval {...props} risk="high" />);
  assert.match(pending, /outline-fg-red-200/);
  assert.match(pending, /信封/);
  assert.match(pending, /checkbox/);
  for (const state of ["approved", "denied", "expired"] as const) {
    const receipt = renderToStaticMarkup(<Approval {...props} state={state} />);
    assert.match(receipt, /role="status"/);
    assert.doesNotMatch(receipt, /checkbox|收件人|信封/);
  }
});

test("Approval offers scopes, asks why on deny and folds when resolved", async () => {
  const calls: unknown[] = [];
  const view = await mount(<Approval title="删除 3 条草稿" risk="high" scopes={["once", "session"]} askDenyReason onApprove={scope => calls.push(scope)} onDeny={reason => calls.push({ reason })} />);
  try {
    assert.ok(view.html().includes("高风险"));
    await view.clickText("本次对话都允许");
    await view.clickText("拒绝");
    assert.ok(view.html().includes("拒绝原因"), "deny asks for a reason first");
    await view.clickText("确认拒绝");
    assert.deepEqual(calls, ["session", { reason: undefined }]);
  } finally {
    await view.unmount();
  }
  assert.ok(renderToStaticMarkup(<Approval title="删除草稿" state="approved" result="已删除 3 条" />).includes("已允许"));
  assert.ok(renderToStaticMarkup(<ConfirmCard title="改角色" state="done" result="已保存" />).includes("已保存"));
  assert.ok(renderToStaticMarkup(<ConfirmCard title="改角色" state="cancelled" />).includes("已取消"));
});

test("CitedAnswer turns markers into chips and lists only cited sources", () => {
  const html = renderToStaticMarkup(<CitedAnswer text={"本月退款 12 笔[1]。主要原因是尺码[2]。\n\n其余正常。"} sources={[{ id: 1, title: "退款报表" }, { id: 2, title: "客服工单", href: "https://example.com/t" }, { id: 3, title: "没引用" }]} />);
  for (const text of ["退款报表", "客服工单", "来源 1：退款报表", "example.com"]) assert.ok(html.includes(text), text);
  assert.ok(!html.includes("[1]") && !html.includes("没引用"));
  assert.equal((html.match(/<p>/g) ?? []).length, 2);
});

test("composer parts: queue, run controls and attachments", () => {
  const queue = renderToStaticMarkup(<PromptQueue items={[{ id: "a", text: "再按地区拆一下" }, { id: "b", text: "导出 Excel", attachments: 2 }]} onRemove={() => undefined} />);
  assert.ok(queue.includes("排队中 2 条") && queue.includes("+2"));
  assert.equal(renderToStaticMarkup(<PromptQueue items={[]} />), "");
  const stopped = renderToStaticMarkup(<RunControls status="stopped" onResume={() => undefined} onRetry={() => undefined} />);
  assert.ok(stopped.includes("已停止") && stopped.includes("继续") && stopped.includes("重试"));
  const running = renderToStaticMarkup(<RunControls status="running" activity="核对发票" onStop={() => undefined} onSteer={() => undefined} />);
  assert.ok(running.includes("核对发票") && running.includes("插一句") && running.includes("停止"));
  const files = renderToStaticMarkup(<AttachmentList items={[{ id: "1", name: "合同.pdf", size: 2_400_000, kind: "document" }, { id: "2", name: "图.png", progress: 40 }, { id: "3", name: "坏.xlsx", error: "格式不支持" }]} onRemove={() => undefined} onRetry={() => undefined} />);
  for (const text of ["2.3 MB", "上传中 40%", "格式不支持", "重试上传 坏.xlsx"]) assert.ok(files.includes(text), text);
});

test("AgentPlan edits in review and retries from a failed step", async () => {
  function Editable() {
    const [steps, setSteps] = useState<PlanStep[]>([{ id: "a", title: "拉取订单" }, { id: "b", title: "生成报表" }]);
    return <AgentPlan steps={steps} onChange={setSteps} onApprove={() => undefined} />;
  }
  const view = await mount(<Editable />);
  try {
    await view.click('[aria-label="下移"]');
    const titles = [...document.querySelectorAll<HTMLInputElement>("li input")].map(input => input.value);
    assert.deepEqual(titles, ["生成报表", "拉取订单"]);
    await view.click('[aria-label="删除这一步"]');
    assert.equal(document.querySelectorAll("li input").length, 1);
  } finally {
    await view.unmount();
  }
  const running = renderToStaticMarkup(<AgentPlan mode="running" onRetryFrom={() => undefined} steps={[{ id: "a", title: "拉取订单", status: "done", duration: 1200 }, { id: "b", title: "生成报表", status: "failed" }]} />);
  assert.ok(running.includes("有失败") && running.includes("从这一步重试") && running.includes("1.2 秒"));
  const trail = renderToStaticMarkup(<AgentTrail title="月末对账" steps={[{ id: "a", title: "下载流水", status: "done" }, { id: "b", title: "核对", status: "running", activity: "第 3 张发票", substeps: [{ id: "x", title: "发票 1", status: "done" }] }, { id: "c", title: "提交", status: "waiting", waiting: <span>等你确认</span> }]} />);
  for (const text of ["等你确认", "第 3 张发票", "发票 1"]) assert.ok(trail.includes(text), text);
});

test("ChangeLedger undoes dependents together", async () => {
  const entries: LedgerEntry[] = [
    { id: "role", title: "张三改为管理员", fields: [{ label: "角色", before: "成员", after: "管理员" }] },
    { id: "perm", title: "给张三开财务权限", dependsOn: ["role"] },
    { id: "mail", title: "发出通知邮件", status: "irreversible" },
  ];
  const undone: unknown[] = [];
  const view = await mount(<ChangeLedger entries={entries} onUndo={(id, also) => undone.push([id, also])} />);
  try {
    assert.ok(view.html().includes("不可撤销") && view.html().includes("成员"));
    await view.clickText("撤销");
    assert.ok(view.html().includes("会一并撤销"), "dependents are named before undoing");
    await view.key('[role="alertdialog"] button', "Escape");
    assert.equal(document.activeElement?.textContent?.trim(), "撤销");
    assert.equal(undone.length, 0);
    assert.equal(document.querySelector('[role="alertdialog"]'), null);
    await view.clickText("撤销");
    await view.clickText("一起撤销 2 项");
    assert.deepEqual(undone, [["role", ["perm"]]]);
    assert.equal(document.querySelector('[role="alertdialog"]'), null);
  } finally {
    await view.unmount();
  }
  const points = renderToStaticMarkup(<AgentCheckpoints onRewind={() => undefined} checkpoints={[{ id: "1", label: "读取需求" }, { id: "2", label: "第一版方案", abandoned: true }, { id: "3", label: "第二版方案" }]} />);
  assert.ok(points.includes("已放弃") && points.includes("当前") && points.includes("回到这里"));
  const autonomy = renderToStaticMarkup(<AutonomySelector value="balanced" onChange={() => undefined} actions={[{ id: "a", label: "查询订单", risk: "low" }, { id: "b", label: "退款", risk: "high" }]} />);
  assert.ok(autonomy.includes("自己做") && autonomy.includes("先问你") && autonomy.includes('aria-pressed="true"'));
});

test("ops views: inbox filters, running pill and away summary", async () => {
  const tasks = [
    { id: "1", title: "核对 11 月发票", status: "running" as const, agent: "财务助手" },
    { id: "2", title: "退款审批", status: "needs-you" as const, summary: "金额 800 元" },
    { id: "3", title: "导出报表", status: "failed" as const },
  ];
  const view = await mount(<AgentInbox tasks={tasks} onApprove={() => undefined} onRetry={() => undefined} />);
  try {
    assert.ok(view.html().indexOf("退款审批") < view.html().indexOf("核对 11 月发票"), "what needs you comes first");
    await act(async () => { document.querySelectorAll<HTMLElement>('[role="tab"]')[4].click(); });
    assert.ok(view.html().includes("这里没有任务"));
  } finally {
    await view.unmount();
  }
  const pill = renderToStaticMarkup(<RunningNow tasks={tasks} />);
  assert.ok(pill.includes("1 个运行中") && pill.includes("1 个待你处理"));
  assert.equal(renderToStaticMarkup(<RunningNow tasks={[{ id: "x", title: "完成的", status: "done" }]} />), "");
  const away = renderToStaticMarkup(<AwaySummary awayFor={2 * 3600_000 + 15 * 60_000} items={[{ id: "a", title: "退款审批", kind: "needs-you", onAction: () => undefined }, { id: "b", title: "日报", kind: "done" }]} />);
  assert.ok(away.includes("你离开了 2 小时 15 分") && away.includes("需要你处理 1 项"));
});

test("observability: context, trace and tree roll up numbers", () => {
  const context = renderToStaticMarkup(<ContextUsage limit={128_000} cost={0.42} segments={[{ id: "s", label: "系统", tokens: 4000, kind: "system" }, { id: "f", label: "合同.pdf", tokens: 60_000, kind: "files", removable: true }]} onRemove={() => undefined} onCompact={() => undefined} />);
  for (const text of ["64K / 128K", "50%", "$0.42", "移出上下文：合同.pdf", "压缩早期对话"]) assert.ok(context.includes(text), text);
  const trace = renderToStaticMarkup(<TraceWaterfall spans={[{ id: "1", name: "规划", kind: "llm", start: 0, duration: 2000, tokens: 1500, cost: 0.01 }, { id: "2", name: "search", kind: "tool", start: 2000, duration: 1000, depth: 1 }]} />);
  assert.ok(trace.includes("3.0 秒") && trace.includes("1.5K") && trace.includes("$0.01"));
  const tree = renderToStaticMarkup(<AgentTree root={{ id: "lead", name: "主管", status: "running", cost: 0.1, children: [{ id: "a", name: "检索", status: "done", cost: 0.05 }, { id: "b", name: "写作", status: "running", cost: 0.2 }] }} />);
  assert.ok(tree.includes("$0.35"), "the root shows its branch total");
});

test("Composer parts send, fold the quick cards and switch to stop while streaming", async () => {
  const sent: unknown[] = [];
  const quick = [{ id: "report", label: "生成报表", kind: "docs" as const, placeholder: "要哪段时间？" }];
  const view = await mount(
    <Composer value=" 本周 " onSend={(text, action) => sent.push([text, action?.id])} quickActions={quick}>
      <ComposerInput />
      <ComposerToolbar><ComposerAction label="快捷操作" toggleQuickActions /><span className="ml-auto"><ComposerSend /></span></ComposerToolbar>
    </Composer>,
  );
  try {
    assert.ok(document.querySelector("[data-quick-open]"), "cards open on an empty chat");
    await view.clickText("生成报表");
    assert.equal(document.querySelector("textarea")!.getAttribute("placeholder"), "要哪段时间？");
    // React's input events need react-dom loaded after the DOM globals, so the draft is controlled here.
    assert.equal(document.querySelector<HTMLButtonElement>('[aria-label="发送消息"]')?.disabled, false, "send enabled");
    await view.key("textarea", "Enter");
    assert.deepEqual(sent, [["本周", "report"]]);
    assert.ok(!document.querySelector("[data-quick-open]"), "cards fold after sending");
  } finally {
    await view.unmount();
  }
  const streaming = renderToStaticMarkup(<Composer onSend={() => undefined} status="running" onStop={() => undefined}><ComposerInput /><ComposerSend /></Composer>);
  assert.ok(streaming.includes("停止生成"));
});

test("ConversationList groups by day, pins first and confirms deletes", async () => {
  const now = new Date(2026, 10, 17, 15).getTime();
  const items = [
    { id: "a", title: "退款分析", updatedAt: now - 3600_000 },
    { id: "b", title: "合同到期", updatedAt: now - 26 * 3600_000, unread: true },
    { id: "c", title: "季度报表", updatedAt: now - 40 * 86_400_000, pinned: true },
    { id: "d", title: "发票核对", updatedAt: now - 3 * 86_400_000, running: true },
  ];
  const html = renderToStaticMarkup(<ConversationList now={now} items={items} currentId="a" onSelect={() => undefined} />);
  const order = ["置顶", "季度报表", "今天", "退款分析", "昨天", "合同到期", "7 天内", "发票核对"].map(text => html.indexOf(text));
  assert.deepEqual([...order].sort((left, right) => left - right), order, "pinned, today, yesterday, this week");
  assert.ok(html.includes("有新回复") && html.includes('aria-current="true"'));
  const deleted: string[] = [];
  const view = await mount(<ConversationList now={now} items={items} onSelect={() => undefined} onDelete={id => deleted.push(id)} />);
  try {
    await view.click('[aria-label="删除"]');
    assert.ok(view.html().includes("删除「"), "asks first");
    await act(async () => { [...document.querySelectorAll<HTMLElement>("button")].find(button => button.textContent === "删除")!.click(); });
    assert.equal(deleted.length, 1);
  } finally {
    await view.unmount();
  }
});

test("InlineDiff resolves accepted and rejected edits into the final text", async () => {
  const segments = [
    { type: "same" as const, text: "本月退款" },
    { type: "change" as const, id: "1", before: "很多", after: "128 笔" },
    { type: "same" as const, text: "，主要因为" },
    { type: "change" as const, id: "2", before: "质量", after: "尺码" },
  ];
  assert.equal(resolveInlineDiff(segments, { 1: "accepted", 2: "rejected" }), "本月退款128 笔，主要因为质量");
  let applied = "";
  const view = await mount(<InlineDiff segments={segments} onApply={text => { applied = text; }} />);
  try {
    assert.ok(view.html().includes("0/2 已处理"));
    await view.clickText("全部接受");
    await act(async () => { [...document.querySelectorAll<HTMLElement>("button")].find(button => button.textContent?.startsWith("应用"))!.click(); });
    assert.equal(applied, "本月退款128 笔，主要因为尺码");
  } finally {
    await view.unmount();
  }
});

test("ThinkingIndicator cycles at the default interval", async (t: import("node:test").TestContext) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const phases = ["读取订单", "查询物流"];
  const { unmount } = await mount(<ThinkingIndicator phases={phases} loop />);
  const label = () => document.querySelector('[role="status"]')?.textContent;
  const advance = async (ms: number) => act(async () => { t.mock.timers.tick(ms); });
  try {
    assert.equal(document.querySelectorAll("svg path").length, 8);
    await advance(2199);
    assert.equal(label(), phases[0]);
    await advance(1);
    assert.equal(label(), phases[1]);
    await advance(2200);
    assert.equal(label(), phases[0]);
  } finally {
    await unmount();
  }
});

test("ThinkingIndicator respects a controlled phase, completion and restart", async () => {
  function Demo() {
    const [state, setState] = useState(0);
    return <><ThinkingIndicator phases={["读取", "整理"]} phase={state === 0 ? 1 : undefined} done={state === 1} doneLabel="已查到" />
      <button onClick={() => setState(value => value + 1)}>切换</button></>;
  }
  const { click, unmount } = await mount(<Demo />);
  const label = () => document.querySelector('[role="status"]')?.textContent;
  try {
    assert.equal(label(), "整理");
    await click("button");
    assert.equal(label(), "已查到");
    assert.equal(document.querySelector(".forge-text-shimmer"), null);
    await click("button");
    assert.equal(label(), "读取");
  } finally {
    await unmount();
  }
});

test("Approval expires once even if the host re-renders or ignores the notification", async (t: import("node:test").TestContext) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const calls: string[] = [];
  function Demo() {
    const [revision, setRevision] = useState(0);
    return <Approval title={`简报 ${revision}`} expiresIn={1}
      onApprove={() => calls.push("approved")}
      onEdit={() => { calls.push("edit"); setRevision(1); }}
      onExpire={() => { calls.push("expired"); setRevision(2); }} />;
  }
  const view = await mount(<Demo />);
  try {
    await act(async () => { t.mock.timers.tick(600); });
    await view.clickText("编辑");
    await act(async () => { t.mock.timers.tick(400); });
    assert.deepEqual(calls, ["edit", "expired"]);
    assert.match(document.body.textContent ?? "", /已过期/);
    assert.equal(document.querySelector("button"), null);
  } finally {
    await view.unmount();
  }
});

test("Approval catches up after missed background ticks", async (t: import("node:test").TestContext) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  const view = await mount(<Approval title="简报" expiresIn={60} />);
  try {
    await act(async () => { t.mock.timers.setTime(59000); t.mock.timers.tick(1000); });
    assert.match(document.body.textContent ?? "", /已过期/);
  } finally {
    await view.unmount();
  }
});

test("Approval preserves fractional time while hovered", async (t: import("node:test").TestContext) => {
  t.mock.timers.enable({ apis: ["setTimeout", "Date"], now: 0 });
  const view = await mount(<Approval title="简报" expiresIn={2} onApprove={() => assert.fail("Unexpected approval")} />);
  try {
    const card = document.querySelector('[role="group"]')!;
    await act(async () => {
      t.mock.timers.tick(700);
      card.dispatchEvent(new window.MouseEvent("pointerover", { bubbles: true }));
    });
    await act(async () => { t.mock.timers.tick(5000); });
    assert.match(document.body.textContent ?? "", /已暂停计时/);
    await act(async () => { card.dispatchEvent(new window.MouseEvent("pointerout", { bubbles: true })); });
    await act(async () => { t.mock.timers.tick(1299); });
    assert.match(document.body.textContent ?? "", /1 秒后过期/);
    await act(async () => { t.mock.timers.tick(1); });
    assert.match(document.body.textContent ?? "", /已过期/);
  } finally {
    await view.unmount();
  }
});

test("Approval locks immediately at zero and disables editing while working", () => {
  const locked = renderToStaticMarkup(<Approval title="简报" expiresIn={0} onApprove={() => undefined} />);
  assert.match(locked, /已过期/);
  assert.doesNotMatch(locked, /<button/);
  const working = renderToStaticMarkup(<Approval title="简报" state="working" onEdit={() => undefined} />);
  assert.match(working, /<button[^>]*disabled/);
});

test("AgentPlan reorders by handle, preserves text deletion and blocks blank steps", async () => {
  function Demo() {
    const [steps, setSteps] = useState<PlanStep[]>(["甲", "乙", "丙"].map(title => ({ id: title, title })));
    return <AgentPlan steps={steps} onChange={setSteps} onApprove={() => undefined} />;
  }
  const view = await mount(<Demo />);
  const rows = () => [...document.querySelectorAll<HTMLInputElement>("li input")];
  const titles = () => rows().map(input => input.value);
  try {
    await act(async () => {
      rows()[0].dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", altKey: true, bubbles: true }));
    });
    assert.deepEqual(titles(), ["乙", "甲", "丙"]);
    await view.key("button[draggable]", "ArrowDown");
    assert.ok(document.activeElement === document.querySelectorAll("button[draggable]")[1]);
    await act(async () => {
      const field = rows()[0];
      field.focus();
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,"value")!.set!.call(field,"临时标题");
      field.dispatchEvent(new window.Event("input",{bubbles:true}));
    });
    assert.equal(titles()[0],"临时标题");
    await view.key("li input", "Escape");
    assert.equal(titles()[0],"乙");
    await view.key("li input", "Delete");
    assert.equal(rows().length, 3);
    const drag = (element: Element, type: string) => {
      element.dispatchEvent(Object.assign(new window.Event(type, { bubbles: true, cancelable: true }), { dataTransfer: { setData() {} } }));
    };
    await act(async () => {
      drag(document.querySelector("button[draggable]")!, "dragstart");
      drag(rows()[2], "dragover");
      drag(rows()[2], "drop");
    });
    assert.deepEqual(titles(), ["甲", "丙", "乙"]);
    await view.key("button[draggable]", "Delete");
    assert.deepEqual(titles(), ["丙", "乙"]);
    assert.equal(document.activeElement, document.querySelector("button[draggable]"));
  } finally {
    await view.unmount();
  }
  const blank = renderToStaticMarkup(<AgentPlan steps={[{ id: "a", title: " " }]} onApprove={() => undefined} />);
  assert.match(blank, /disabled=""[^>]*>按计划执行/);
});

test("ApprovalGates keeps edits and decisions bound to the selected request", async () => {
  const calls: unknown[] = [];
  function Demo() {
    const [requests, set] = useState<GateRequest[]>([
      { id: "a", title: "邮件", message: "初稿", blockedStep: "发送" },
      { id: "b", title: "访问权限", fields: [{ label: "范围", after: "所有成员" }] },
    ]);
    return <ApprovalGates title="发布" requests={requests} onDecide={(id, decision, message) => {
      calls.push([id, decision, message]);
      set(items => items.map(item => item.id === id ? { ...item, decision, message } : item));
    }} />;
  }
  const view = await mount(<Demo />);
  try {
    await view.key('[aria-label="运行审批"]', "ArrowRight");
    assert.ok(document.querySelector('[aria-label="访问权限"]'));
    await view.key('[aria-label="运行审批"]', "ArrowLeft");
    await view.clickText("编辑");
    const input = document.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(input, "定稿");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await view.key("textarea", "ArrowRight");
    await view.clickText("保存并允许");
    assert.deepEqual(calls, [["a", "approved", "定稿"]]);
    await view.clickText("拒绝");
    assert.deepEqual(calls[1], ["b", "denied", undefined]);
    assert.equal(document.querySelectorAll("details").length, 2);
    assert.ok(document.querySelector("details")?.textContent?.includes("定稿"));
    assert.ok(document.body.textContent?.includes("已决定 2/2"));
  } finally {
    await view.unmount();
  }
});

test("BlockedOnYou accumulates parallel waits and closes only the approved interval", async () => {
  const decisions: string[] = [];
  function Demo() {
    const [end, setEnd] = useState<number>();
    return <BlockedOnYou now={60000} lanes={[{ id: "a", name: "A" }, { id: "b", name: "B" }]}
      blocks={[
        { id: "done", laneId: "a", title: "已确认", status: "waiting", start: 0, end: 20000 },
        { id: "review", laneId: "a", title: "确认发布？", status: "waiting", start: 20000, end },
        { id: "other", laneId: "b", title: "确认范围？", status: "waiting", start: 0 },
        { id: "future", laneId: "b", title: "未来", status: "waiting", start: 90000 },
      ]} onApprove={id => { decisions.push(id); setEnd(60000); }} />;
  }
  const view = await mount(<Demo />);
  try {
    assert.match(document.body.textContent ?? "", /2 项待确认 · 累计等待 2 分钟/);
    await view.click('button[aria-label*="确认发布"]');
    await view.clickText("批准");
    assert.deepEqual(decisions, ["review"]);
    assert.match(document.body.textContent ?? "", /1 项待确认 · 累计等待 2 分钟/);
    assert.equal(document.querySelectorAll('button[aria-label^="等待中"]').length, 1);
    assert.equal(document.querySelectorAll('button[aria-label^="已处理"]').length, 2);
    assert.ok(document.querySelector('button[aria-label*="确认范围"]'));
    await view.click('button[aria-label*="确认发布"]');
    assert.match(document.body.textContent ?? "", /答复 00:01/);
    assert.doesNotMatch(document.body.textContent ?? "", /批准/);
  } finally {
    await view.unmount();
  }
});

test("ChangeSummary keeps direction separate from impact and explains changes without icons", () => {
  const html = renderToStaticMarkup(<ChangeSummary period="本周" motion="none" items={[
    { id: "errors", label: "错误率", description: "下降两成", direction: "down", impact: "positive" },
    { id: "cost", label: "成本", description: "上升三成", direction: "up", impact: "negative" },
  ]} />);
  assert.match(html, /本周.*错误率.*aria-hidden="true".*text-fg-green-700.*下降两成.*成本.*text-fg-red-700.*上升三成/);
  assert.doesNotMatch(html, /forge-fade-up/);
  assert.match(renderToStaticMarkup(<ChangeSummary items={[]} locale="en" />), /No changes/);
});

test("DecisionInbox confirms the selected answer, moves focus, folds and reopens without motion", async (t: import("node:test").TestContext) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  function Demo() {
    const [items, setItems] = useState<InboxDecision[]>([
      { id: "a", question: "开放吗", options: ["开放", "暂缓"] },
      { id: "b", question: "续费吗", options: ["续费", "取消"] },
    ]);
    return <DecisionInbox items={items} motion="none" onAnswer={(id, answer) => setItems(rows =>
      rows.map(row => row.id === id ? { ...row, answer } : row))} />;
  }
  const view = await mount(<Demo />);
  try {
    await view.clickText("暂缓");
    assert.match(view.html(), /1 项待决定/);
    assert.equal(document.activeElement?.textContent, "续费");
    const receipt = document.querySelector("button[aria-expanded]")!;
    assert.equal(receipt.textContent, "已选择 · 暂缓");
    assert.equal(receipt.getAttribute("aria-expanded"), "true");
    await act(async () => { t.mock.timers.tick(850); });
    assert.equal(receipt.getAttribute("aria-expanded"), "false");
    await view.click("button[aria-expanded]");
    assert.equal(receipt.getAttribute("aria-expanded"), "true");
    await view.clickText("续费");
    assert.match(view.html(), /暂无待决事项/);
    assert.doesNotMatch(view.html(), /transition-\[grid-template-rows\]/);
  } finally {
    await view.unmount();
  }
});

test("DecisionCard scopes number keys, restores drafts and advances after an answer", async () => {
  const calls: unknown[] = [];
  function Demo() {
    const [pending, setPending] = useState<DecisionPrompt[]>([
      { id: "q1", title: "样式", options: [{ id: "first", label: "插图" }], allowText: true },
      { id: "q2", title: "权限", options: [{ id: "allow", label: "允许" }, { id: "deny", label: "拒绝" }] },
    ]);
    const [reveal, setReveal] = useState(0);
    return <><DecisionCard pending={pending} reveal={reveal} onAnswer={(id, answer) => {
      calls.push([id, answer]);
      setPending(items => items.filter(item => item.id !== id));
    }} /><button onClick={() => setReveal(value => value + 1)}>唤起</button></>;
  }
  const view = await mount(<Demo />);
  try {
    await view.key('[role="group"]', "ArrowDown");
    assert.equal(document.activeElement, document.querySelector('[role="option"]'));
    await view.key('[role="option"]', "ArrowDown");
    assert.equal(document.activeElement, document.querySelector("input"));
    await view.key("input", "ArrowUp");
    assert.equal(document.activeElement, document.querySelector('[role="option"]'));
    await view.key('[role="group"]', "2");
    const input = document.querySelector("input")!;
    assert.equal(document.activeElement, input);
    await view.key("input", "1");
    assert.equal(calls.length, 0);
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(input, "展示 3 个案例");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await view.key("input", "Escape");
    assert.equal(document.querySelector("input"), null);
    await view.clickText("唤起");
    assert.equal(document.querySelector("input")!.value, "展示 3 个案例");
    await view.click('[aria-label="下一题"]');
    assert.equal(document.activeElement?.getAttribute("aria-label"), "权限");
    await view.key('[role="group"]', "2");
    assert.deepEqual(calls, [["q2", { optionIds: ["deny"] }]]);
    assert.equal(document.activeElement?.getAttribute("aria-label"), "样式");
    await view.key("input", "Enter");
    assert.deepEqual(calls[1], ["q1", { optionIds: [], text: "展示 3 个案例" }]);
    assert.equal(document.querySelector('[role="group"]'), null);
  } finally {
    await view.unmount();
  }
});

test("AgentCheckpoints restores an abandoned branch and retains both histories", async () => {
  const points = [{ id: "a", label: "Start" }, { id: "b", parentId: "a", label: "First" }, { id: "c", parentId: "a", label: "Second" }];
  function Run() {
    const [history, setHistory] = useState(points);
    return <AgentCheckpoints locale="en" checkpoints={history} onRewind={parentId => setHistory([...history, { id: String(history.length), parentId, label: "Retry" }])} />;
  }
  const view = await mount(<Run />);
  try {
    assert.match(document.querySelector('[aria-current="step"]')!.textContent!, /Second/);
    await view.click('button[aria-label="Rewind · First"]');
    const items = document.querySelectorAll("li");
    assert.equal(items.length, 4);
    assert.doesNotMatch(items[1].textContent!, /Abandoned/);
    assert.match(items[2].textContent!, /Abandoned/);
    assert.match(items[3].textContent!, /Parent First/);
    assert.equal(items[3].getAttribute("aria-current"), "step");
    await view.key('button[aria-label="Rewind · Start"]', "Enter");
    assert.equal(document.querySelectorAll("li").length, 5);
    assert.match(document.querySelector('[aria-current="step"]')!.textContent!, /Parent Start/);
  } finally { await view.unmount(); }
});

test("Approval shortcuts require card focus and never grant standing permission or approve a denial", async () => {
  const calls: string[] = [];
  const view = await mount(<Approval title="简报" scopes={["session", "once"]} askDenyReason
    preview={<textarea />} onApprove={scope => calls.push(scope)} onDeny={() => calls.push("denied")} />);
  try {
    const send = async (selector: string, init: KeyboardEventInit) => act(async () => {
      const target = document.querySelector<HTMLElement>(selector)!;
      target.focus();
      target.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Enter", bubbles: true, ...init }));
    });
    await send("textarea", { metaKey: true });
    await send("section", { ctrlKey: true, repeat: true });
    await send("section", { metaKey: true, isComposing: true });
    await send("section", { key: "Escape" });
    await send("input", { ctrlKey: true });
    assert.deepEqual(calls, []);
    await send("input", { key: "Escape" });
    assert.equal(document.querySelector("input"), null);
    assert.equal(document.activeElement, document.querySelector("section"));
    await send("section", { metaKey: true });
    await send("section", { ctrlKey: true });
    assert.deepEqual(calls, ["once", "once"]);
    const standing = renderToStaticMarkup(<Approval title="简报" scopes={["always"]} onApprove={() => undefined} />);
    assert.doesNotMatch(standing, /Meta\+Enter/);
  } finally { await view.unmount(); }
});

test("ChangeLedger retains irreversible branches and never includes the root via a cycle", async () => {
  const entries: LedgerEntry[] = [
    { id: "price", title: "调价", dependsOn: ["discount"] },
    { id: "discount", title: "更新折扣", dependsOn: ["price"] },
    { id: "mail", title: "已发送的邮件", status: "irreversible", dependsOn: ["price"] },
    { id: "archive", title: "邮件存档", dependsOn: ["mail"] },
    { id: "past", title: "旧折扣", status: "undone", dependsOn: ["price"] },
  ];
  const undone: unknown[] = [];
  const view = await mount(<ChangeLedger entries={entries} onUndo={(id, also) => undone.push([id, also])} />);
  try {
    await view.clickText("撤销");
    const dialog = document.querySelector('[role="alertdialog"]')!;
    assert.match(dialog.textContent!, /将保留 · 已发送的邮件/);
    assert.doesNotMatch(dialog.textContent!, /邮件存档|旧折扣/);
    await view.clickText("一起撤销 2 项");
    assert.deepEqual(undone, [["price", ["discount"]]]);
  } finally {
    await view.unmount();
  }
});

test("AwaySummary limits by priority, preserves counts, expands and invokes the right row", async () => {
  const calls: string[] = [];
  const view = await mount(<AwaySummary awayFor={60000} limit={1} items={[
    { id: "a", title: "归档", kind: "done", actionLabel: "详情", onAction: () => calls.push("a") },
    { id: "b", title: "复核", kind: "needs-you" },
    { id: "c", title: "导出", kind: "failed" },
  ]} />);
  try {
    assert.ok(view.html().includes("复核") && view.html().includes("已完成 1 项"));
    assert.ok(!view.html().includes("归档"));
    await view.clickText("再看 2 项");
    await view.clickText("详情");
    assert.deepEqual(calls, ["a"]);
    await view.clickText("收起");
    assert.ok(!view.html().includes("归档"));
  } finally { await view.unmount(); }
});

test("AutonomySelector keeps high risk locked in every mode", () => {
  for (const value of ["ask", "balanced", "auto"] as const) {
    const html = renderToStaticMarkup(<AutonomySelector value={value} onChange={() => undefined}
      actions={[{id:"1", label:"发送", risk:"medium"}, {id:"2", label:"付款", risk:"high"}]} />);
    assert.ok(html.includes("始终确认"));
    const header = html.slice(0, html.indexOf("</header>"));
    assert.ok(header.includes({ ask: "所有操作都需确认", balanced: "低风险操作自动执行", auto: "高风险和已锁定的操作仍会询问" }[value]));
    assert.equal(html.match(/aria-checked="true"/g)?.length, 1);
    assert.ok(html.indexOf("付款") > html.indexOf("先问你"));
    assert.equal(html.indexOf("发送") < html.indexOf("先问你"), value === "auto");
  }
});

test("AgentTrail renders a waiting ring, a tool icon, and an inline decision", () => {
  const html = renderToStaticMarkup(<AgentTrail title="复核" steps={[
    {id:"s", title:"确认", status:"waiting", icon:<span>工具</span>, waiting:<button>提交</button>},
  ]} />);
  assert.ok(html.includes("border-dashed") && html.includes("工具") && html.includes("提交"));
});

test("checkpoint history exposes the task, failed step and alternate attempt without losing file counts", () => {
  const html = renderToStaticMarkup(<AgentCheckpoints task="Pricing" cost="$0.63" locale="en" checkpoints={[
    { id: "a", label: "Start" },
    { id: "b", label: "Tests", failed: true, files: 1 },
    { id: "c", parentId: "a", label: "Retry", files: 4, attempt: 2 },
  ]} />);
  for (const text of ["Pricing", "$0.63", "Failed", "1 file", "4 files", "Attempt 2", "Abandoned", "Parent Start"]) {
    assert.ok(html.includes(text), text);
  }
  assert.equal((html.match(/aria-current="step"/g) ?? []).length, 1);
});

test("Reasoning keeps extra sources accessible behind a reversible disclosure", async () => {
  const sources = Array.from({ length: 7 }, (_, i) => ({ title: "资料" + i, href: "/source/" + i }));
  const view = await mount(<Reasoning open status="thinking" steps={[{ id: "s", label: "搜索", sources }]} />);
  try {
    assert.equal(document.querySelectorAll("a").length, 4);
    await view.clickText("另有 3 项");
    assert.equal(document.querySelectorAll("a").length, 7);
    await view.clickText("收起来源");
    assert.equal(document.querySelectorAll("a").length, 4);
  } finally { await view.unmount(); }
});

test("gate revisions never grant access, Escape returns focus and navigation selects Approve", async () => {
  const decisions: string[]=[];
  const view=await mount(<ApprovalGates title="Run" requests={[
    {id:"a",title:"File",holds:["A","B"]},{id:"b",title:"Mail",message:"Draft"},
  ]} onDecide={()=>decisions.push("approved")} onRequestChanges={(id,note)=>decisions.push(id+note)}/>);
  try {
    await view.click("[data-edit]");
    await view.key("textarea","Escape");
    assert.equal(document.activeElement,document.querySelector("[data-edit]"));
    await view.click("[data-edit]");
    const field=document.querySelector("textarea")!;
    await act(async()=>{
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype,"value")!.set!.call(field,"narrow scope");
      field.dispatchEvent(new window.Event("input",{bubbles:true}));
    });
    await view.clickText("提交修改要求");
    assert.deepEqual(decisions,["anarrow scope"]);
    await view.key("textarea","Escape");
    await view.key("[data-edit]","ArrowRight");
    assert.equal(document.activeElement,document.querySelector("[data-approve]"));
  }finally{await view.unmount();}
});

test("autonomy uses a roving radio group and respects a pin after a level change",async()=>{
  function Demo(){
    const [level,set]=useState<"ask"|"balanced"|"auto">("balanced");
    return <AutonomySelector value={level} onChange={set} actions={[
      {id:"read",label:"Read",risk:"low"},{id:"send",label:"Send",risk:"medium"},{id:"pay",label:"Pay",risk:"high"},
    ]}/>;
  }
  const view=await mount(<Demo/>);
  try{
    await view.click("[data-lock=read]");
    assert.equal(document.activeElement,document.querySelector("[data-lock=read]"));
    await view.key("[aria-checked=true]","ArrowRight");
    assert.equal(document.activeElement?.textContent,"自动执行");
    assert.equal(document.querySelectorAll("[role=radio][tabindex='0']").length,1);
    assert.equal(document.querySelector("[data-lock=read]")?.closest("section")?.ariaLabel,"先问你");
    assert.equal(document.querySelector("[data-lock=send]")?.closest("section")?.ariaLabel,"自己做");
    await view.click("[data-lock=pay]");
    assert.equal(document.querySelector("[data-lock=pay]")?.getAttribute("aria-pressed"),"true");
  }finally{await view.unmount();}
});

test("away summary restores the first newly revealed action after folding",async()=>{
  const view=await mount(<AwaySummary awayFor={1000} limit={1} items={["a","b","c"].map(id=>({id,title:id,kind:"done",onAction:()=>{}}))}/>);
  try{
    await view.clickText("再看 2 项");
    assert.equal(document.activeElement,document.querySelector("[data-away-action=b]"));
    await view.key("[data-away-action=b]","Escape");
    assert.equal(document.activeElement,document.querySelector("[data-away-toggle]"));
    assert.equal(document.querySelector("li"),null);
    await view.click("[data-away-toggle]");
    assert.equal(document.activeElement,document.querySelector("[data-away-action=b]"));
  }finally{await view.unmount();}
});

test("autonomy keeps refund and payment locked with controlled pins across all keyboard levels",async()=>{
  const changes:string[][]=[];
  function Demo(){
    const [level,setLevel]=useState<"ask"|"balanced"|"auto">("balanced");
    const [pins,setPins]=useState<string[]>([]);
    return <AutonomySelector value={level} motion="none" onChange={setLevel} pinned={pins}
      onPinnedChange={next=>{changes.push(next);setPins(next);}} actions={[
        {id:"edit",label:"调整成员权限",risk:"medium"},
        {id:"refund",label:"退款",risk:"high"},{id:"pay",label:"付款",risk:"high"},
      ]}/>;
  }
  const view=await mount(<Demo/>);
  try{
    for(const key of ["End","Home","ArrowRight","End"]){
      await view.key("[aria-checked=true]",key);
      for(const id of ["refund","pay"]){
        const selector="[data-lock="+id+"]";
        await view.click(selector);
        const lock=document.querySelector(selector)!;
        assert.equal(lock.getAttribute("aria-disabled"),"true");
        assert.equal(lock.getAttribute("aria-pressed"),"true");
        assert.equal(lock.closest("section")?.ariaLabel,"先问你");
      }
    }
    assert.deepEqual(changes,[]);
    await view.click("[data-lock=edit]");
    assert.equal(document.activeElement,document.querySelector("[data-lock=edit]"));
    await view.click("[data-lock=edit]");
    assert.deepEqual(changes,[["edit"],[]]);
    assert.equal(document.querySelector("[data-lock=edit]")?.closest("section")?.ariaLabel,"自己做");
  }finally{await view.unmount();}
});

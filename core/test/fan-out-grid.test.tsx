import assert from "node:assert/strict";
import { act } from "react";
import { FanOutGrid, type FanOutGridProps } from "../src/components/ui/agent/fan-out-grid";
import { setup, click, press } from "./helpers/dom";
import { test } from "./helpers/test";

const tasks: FanOutGridProps["tasks"] = [
  { id: "1", label: "客户 1", state: "done" },
  { id: "2", label: "客户 2", state: "running" },
  { id: "3", label: "客户 3", state: "failed" },
  { id: "4", label: "客户 4", state: "retrying" },
];

test("FanOutGrid positions inspection at the focused task and keeps the focused id on updates", async () => {
  const env = setup();
  try {
    const render = (rows: typeof tasks) => act(async () => env.root.render(<FanOutGrid title="批处理" motion="none" cost={2} tasks={rows} />));
    await render(tasks);
    const cells = document.querySelectorAll<HTMLElement>('[role="group"] button');
    await press(cells[0], "ArrowRight");
    assert.match(document.querySelector('[role="tooltip"]')!.textContent!, /客户 2 · 执行中/);
    await render([{ ...tasks[1], state: "done" }, tasks[0]]);
    assert.equal(document.activeElement, cells[1]);
    assert.match(document.querySelector('[role="tooltip"]')!.textContent!, /客户 2 · 完成/);
    await press(cells[1], "Escape");
    assert.equal(document.querySelector('[role="tooltip"]'), null);
  } finally { await env.cleanup(); }
});

test("FanOutGrid exposes a reversible legend preview without losing the pinned state", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FanOutGrid title="批处理" cost={1.23} tasks={tasks} />));
    const done = document.querySelector('[data-state="done"]')!;
    const [first,second] = document.querySelectorAll<HTMLButtonElement>('[aria-pressed]');
    await click(first);
    assert.equal(first.getAttribute("aria-pressed"), "true");
    await act(async () => { second.dispatchEvent(new MouseEvent("mouseover", { bubbles:true })); });
    assert.ok(done.classList.contains("opacity-20"));
    await act(async () => { second.dispatchEvent(new MouseEvent("mouseout", { bubbles:true })); });
    assert.ok(!done.classList.contains("opacity-20"));
    await press(first,"Escape");
    assert.equal(first.getAttribute("aria-pressed"), "false");
  } finally { await env.cleanup(); }
});

test("FanOutGrid opens the inspected task and routes dialog retry to a single failed id", async () => {
  const env = setup();
  try {
    const retried: string[] = [];
    await act(async () => env.root.render(<FanOutGrid title="批处理" motion="none" cost={1.23} tasks={tasks} onRetry={id=>retried.push(id)} />));
    const failed = document.querySelector<HTMLButtonElement>('[data-state="failed"]')!;
    await click(failed);
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
    assert.equal(dialog.getAttribute("aria-label"),"客户 3");
    const retry = Array.from(dialog.querySelectorAll("button")).find(button => button.textContent === "重试")!;
    await click(retry);
    assert.deepEqual(retried, ["3"]);
    await click(dialog.querySelector('[aria-label="关闭弹窗"]')!);
    assert.equal(document.querySelector('[role="dialog"]:not([data-closed])'),null);
  } finally { await env.cleanup(); }
});

test("FanOutGrid describes a focused task, keeps its details in the dialog and returns batch retry focus", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<FanOutGrid title="线索" motion="none" cost={1.35} onRetry={() => {}}
      tasks={[{ ...tasks[0], label: "northwind.io", meta: "调研员 1 · 1.7s · $0.009", result: "B 轮 · 214 人" }, tasks[2]]}/>));
    const cells = document.querySelectorAll<HTMLButtonElement>('[role="group"] button');
    await act(async () => cells[0].focus());
    const tip = document.getElementById(cells[0].getAttribute("aria-describedby")!)!;
    assert.match(tip.textContent!, /1\.7s · \$0\.009/);
    assert.match(tip.textContent!, /214 人/);
    await click(cells[0]);
    assert.match(document.querySelector('[role="dialog"]')!.textContent!, /214 人/);
    await click(document.querySelector('[aria-label="关闭弹窗"]')!);
    const batch = [...document.querySelectorAll("button")].find(button => button.textContent === "重试失败项")!;
    await act(async () => batch.focus());
    await click(batch);
    assert.equal(document.activeElement, cells[1]);
  } finally { await env.cleanup(); }
});

import assert from "node:assert/strict";
import { act } from "react";
import { Tree } from "../src/components/ui/tree";
import { ToolAccessMap } from "../src/components/ui/agent/tool-access-map";
import { WorkflowRunTimeline } from "../src/components/ui/agent/workflow-run-timeline";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("type ahead cycles, matches prefixes and skips disabled nodes", async () => {
  const env = setup();
  try {
    const nodes = ["root", "read", "restore", "report"].map(id => ({ id, label: id, disabled: id === "restore" }));
    await act(async () => env.root.render(<Tree ariaLabel="files" nodes={nodes} />));
    const tree = document.querySelector("[role=tree]")!;
    await press(tree, "r");
    assert.equal(document.activeElement?.textContent, "read");
    await press(tree, "r");
    assert.equal(document.activeElement?.textContent, "report");
    await press(tree, "e");
    await press(tree, "a");
    assert.equal(document.activeElement?.textContent, "read");
  } finally { await env.cleanup(); }
});

test("compact tree changes folder icons and keeps the keyboard cursor on the collapsed folder", async () => {
  const env = setup();
  const selected: string[] = [];
  try {
    const nodes = [
      { id: "runs", label: "runs", icon: "closed", expandedIcon: "open", children: [
        { id: "report", label: "report.md", meta: "12 KB" },
        { id: "archive", label: "archive", disabled: true },
      ] },
    ];
    await act(async () => env.root.render(<Tree ariaLabel="工作区文件" nodes={nodes} guides size="sm" motion="none"
      selectedId="report" onSelect={id => selected.push(id)} />));
    const folder = document.querySelector<HTMLElement>('[data-tree-id="runs"]')!;
    const chevron = folder.querySelector(".forge-tree-chevron")!;
    assert.match(folder.textContent!, /closed/);
    await act(async () => folder.focus());
    await press(folder, "ArrowRight");
    assert.match(folder.textContent!, /open/);
    await press(folder, "ArrowRight");
    const report = document.querySelector<HTMLElement>('[data-tree-id="report"]')!;
    assert.equal(document.activeElement?.getAttribute("data-tree-id"), "report");
    assert.equal(report.getAttribute("aria-selected"), "true");
    await press(report, "Enter");
    await press(report, "End");
    await press(document.activeElement!, "Enter");
    assert.deepEqual(selected, ["report"]);
    await click(chevron);
    assert.equal(folder.getAttribute("aria-expanded"), "false");
    assert.equal(document.activeElement?.getAttribute("data-tree-id"), "runs");
    assert.equal(folder.tabIndex, 0);
    assert.match(folder.textContent!, /closed/);
    assert.equal(document.querySelector('[data-tree-id="report"]'), null);
  } finally { await env.cleanup(); }
});

test("tool access hides denied history and replays only the selected completed call", async () => {
  const env = setup();
  try {
    const ids: [string, string, string, string?][] = [];
    await act(async () => env.root.render(<ToolAccessMap agents={[{ id: "a", name: "dev", task: "build", model: "m", tools: [
      { id: "git", name: "Repo", allowed: true, calls: [{ id: "1", label: "fetch", input: "main", status: "failed" }, { id: "2", label: "run", status: "running" }] },
      { id: "db", name: "DB", allowed: false, calls: [{ id: "3", label: "query", result: "private", status: "success" }] },
    ] }]} onReplay={(...args) => ids.push(args)} />));
    assert.ok(document.querySelector<HTMLButtonElement>('[data-link-node="tool-db"]')?.disabled);
    await click(document.querySelector<HTMLButtonElement>('[data-link-node="tool-git"]')!);
    const replay = () => [...document.querySelectorAll<HTMLButtonElement>("aside button")].find(b => b.textContent === "重放")!;
    assert.ok(replay().disabled);
    await click([...document.querySelectorAll<HTMLButtonElement>('[aria-label="调用记录"] button')].find(b => b.textContent?.includes("fetch"))!);
    assert.ok(!replay().disabled);
    await click(replay());
    assert.deepEqual(ids, [["a", "git", "1"]]);
    await click(document.querySelector<HTMLButtonElement>("aside button")!);
    const field = document.querySelector<HTMLInputElement>("aside input")!;
    assert.equal(field.value, "main");
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!.call(field, "dev");
      field.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await click(document.querySelector<HTMLButtonElement>("aside form button")!);
    assert.deepEqual(ids[1], ["a", "git", "1", "dev"]);
    assert.doesNotMatch(document.body.innerText ?? document.body.textContent!, /private/);
    await click(document.querySelector<HTMLButtonElement>("aside button")!);
    await press(document.querySelector("aside input")!, "Escape");
    assert.equal(document.querySelector("aside input"), null);
    assert.equal(document.activeElement?.textContent, "修改输入");
    await press(document.activeElement!, "Escape");
    assert.equal(document.querySelector("aside"), null);
    assert.equal(document.activeElement?.getAttribute("data-link-node"), "tool-git");
    assert.equal(ids.length, 2);
  } finally { await env.cleanup(); }
});

test("tool access starts with the requested agent, reports unused tools and clears detail on agent switch", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<ToolAccessMap initialAgentId="writer" agents={[
      { id: "dev", name: "开发助手", model: "A", task: "开发", tools: [
        { id: "repo", name: "仓库", allowed: false, calls: [{ id: "secret", label: "保密", status: "running" }] },
      ] },
      { id: "writer", name: "写作助手", model: "B", task: "校对", tools: [
        { id: "repo", name: "仓库", allowed: true, context: "shop/web", calls: [] },
      ] },
    ]} />));
    const tool = () => document.querySelector<HTMLButtonElement>('[data-link-node="tool-repo"]')!;
    assert.match(tool().textContent!, /未使用/);
    await click(tool());
    assert.match(document.body.textContent!, /shop\/web.*暂无调用/);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "开发助手")!);
    assert.ok(tool().disabled);
    assert.doesNotMatch(document.body.innerHTML, /保密|暂无调用|shop\/web|运行中/);
    assert.match(document.querySelector('[role="status"]')!.textContent!, /0\/1 可用.*0 次调用/);
  } finally { await env.cleanup(); }
});

test("workflow trims phases to the displayed interval and opens the correct review", async () => {
  const env = setup();
  try {
    const ids: string[][] = [];
    await act(async () => env.root.render(<WorkflowRunTimeline start={10} end={30} now={20} tracks={[
      { id: "r", title: "report", phases: [
        { id: "old", label: "past", start: 0, end: 5, kind: "lookup" },
        { id: "a", label: "check", start: 5, end: 20, kind: "approval", needsReview: true },
      ] },
    ]} onReview={(...args) => ids.push(args)} />));
    assert.equal(document.querySelector('[title="past"]'), null);
    const phase = document.querySelector<HTMLButtonElement>('[title="check"]')!;
    assert.equal(phase.style.width, "50%");
    await click(phase);
    await click(document.querySelector<HTMLButtonElement>("aside button")!);
    assert.deepEqual(ids, [["r", "a"]]);
  } finally { await env.cleanup(); }
});

test("timeline keeps the selected stage as time advances and restores focus on Escape", async () => {
  const env = setup();
  try {
    const hour = 3600000;
    const start = Date.UTC(2026, 11, 14);
    const render = (elapsed: number) => act(async () => env.root.render(
      <WorkflowRunTimeline start={start} end={start + 96 * hour} now={start + elapsed * hour} motion="none" tracks={[
        { id: "1281", title: "#1281 北岸设计", plannedEnd: start + 72 * hour, phases: [
          { id: "run", label: "等待回复", start: start + 2 * hour, end: start + elapsed * hour, kind: "waiting" },
        ] },
        { id: "next", title: "下批 12 条线索", upcoming: true, phases: [
          { id: "plan", label: "获取线索", start: start + 82 * hour, end: start + 84 * hour, kind: "lookup" },
        ] },
      ]} />,
    ));
    await render(33);
    const row = document.querySelector<HTMLButtonElement>('button[aria-label*="运行中"]')!;
    assert.ok(document.querySelector('button[aria-label*="已计划"]'));
    assert.match(document.body.textContent!, /12-14 – 12-17 UTC/);
    await click(row);
    await render(34);
    assert.equal(row.getAttribute("aria-pressed"), "true");
    assert.match(document.querySelector("aside")!.textContent!, /12-15 10:00 UTC/);
    await press(document.querySelector("aside button")!, "Escape");
    assert.equal(document.querySelector("aside"), null);
    assert.equal(document.activeElement?.getAttribute("aria-label"), row.getAttribute("aria-label"));
  } finally { await env.cleanup(); }
});

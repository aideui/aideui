import assert from "node:assert/strict";
import { act } from "react";
import { AgentTimeSplit, BeliefTrail, BreakdownChart, CommitTrail } from "../src";
import { click, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("split normalizes durations and highlights the sixty proportionate ticks", async t => {
  const env = setup();
  t.after(env.cleanup);
  let opened = false;
  const render = (working: number) => act(async () => env.root.render(<AgentTimeSplit motion="none" title="Test" minutes={{ working, tools: 1, waiting: -2, idle: NaN }} onOpen={() => { opened = true; }} />));
  await render(2);
  assert.equal(document.querySelectorAll("[data-activity=working]").length, 40);
  assert.equal(document.querySelectorAll("[data-activity=tools]").length, 20);
  await click(document.querySelector("button")!);
  assert.ok(opened);
  await render(0);
  assert.equal(document.querySelectorAll("[data-activity=tools]").length, 60);
});

test("trail hides future sources, reports negative verdict and supports linked evidence", async t => {
  const env = setup();
  t.after(env.cleanup);
  const sources = [{ id: "a", title: "First", reason: "Confirmed", probability: .8, domain: "One" }, { id: "b", title: "Final", reason: "Rejected", domain: "Two", probability: .1, href: "/report" }];
  const render = (read: number) => act(async () => env.root.render(<BeliefTrail question="Ready?" locale="en" read={read} sources={sources} />));
  await act(async () => env.root.render(<BeliefTrail question="Ready?" locale="en" expected={4} prior={.7} sources={sources.slice(0, 1)} />));
  assert.equal(document.querySelectorAll("li").length, 5);
  assert.match(document.body.textContent!, /Reading 1\/4/);
  assert.match(document.body.textContent!, /\+10/);
  await render(1);
  assert.equal(document.querySelector("a"), null);
  assert.equal(document.querySelectorAll("circle").length, 1);
  await render(2);
  assert.equal(document.querySelector("a")?.getAttribute("href"), "/report");
  assert.match(document.body.textContent!, /No · 90%/);
  assert.match(document.body.textContent!, /-70/);
});

test("breakdown aggregates shared rows, hides segments and swaps axes", async t => {
  const env = setup();
  t.after(env.cleanup);
  const records = ["A", "A", "B"].map(group => ({ dimensions: { Group: group, State: "Ready", Team: "One" }, measures: { Count: 1, Hours: 3 } }));
  await act(async () => env.root.render(<BreakdownChart title="Test" records={records} />));
  const select = async (index: number, value: string) => act(async () => {
    const node = document.querySelectorAll("select")[index];
    node.value = value;
    node.dispatchEvent(new Event("change", { bubbles: true }));
  });
  assert.equal(document.querySelector("td")?.textContent, "2");
  await select(0, "Hours");
  assert.equal(document.querySelector("td")?.textContent, "6");
  await select(1, "Team");
  assert.equal(document.querySelectorAll("select")[2].value, "State");
  await select(1, "Group");
  await select(1, "State");
  assert.equal(document.querySelectorAll("select")[2].value, "Group");
  assert.equal(document.querySelector("td")?.textContent, "9");
  await click(document.querySelector("[aria-pressed]")!);
  assert.equal(document.querySelector("td")?.textContent, "3");
  assert.deepEqual(Array.from(document.querySelectorAll("tbody td"), cell => cell.textContent), ["3", "6", "3"]);
  const showAll = Array.from(document.querySelectorAll("button")).find(button => button.textContent === "全部显示");
  assert.ok(showAll);
  await click(showAll);
  assert.equal(document.querySelector("td")?.textContent, "9");
  assert.equal(document.activeElement, document.querySelector("[aria-pressed]"));
  await select(2, "");
  assert.equal(document.querySelectorAll("tbody td").length, 1);
  assert.equal(document.querySelector("td")?.textContent, "9");
  assert.equal(document.querySelector("[aria-pressed]"), null);
  await select(1, "Team");
  assert.equal(document.querySelectorAll("select")[2].value, "");
  await select(2, "Group");
  assert.equal(document.querySelectorAll("tbody td").length, 3);
});

test("commit history counts folded children and opens nested author details", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<CommitTrail motion="none" locale="en" branch="main" commits={[{ id: "a", message: "Merge", kind: "merge", author: "Team", time: "now",
    children: [{ id: "b", message: "Change", author: "Ada", time: "1m" }] }]} />));
  assert.match(document.body.textContent!, /2 commits/);
  await click(document.querySelector("button")!);
  await click(document.querySelectorAll("button")[1]);
  assert.match(document.body.textContent!, /Ada/);
  await click(document.querySelector("button")!);
  assert.doesNotMatch(document.body.textContent!, /Ada/);
});

test("folding a branch removes exiting children from keyboard navigation immediately", async t => {
  const env = setup();
  t.after(env.cleanup);
  const entry = { message: "Change", author: "Ada", time: "1m" };
  await act(async () => env.root.render(<CommitTrail branch="main" defaultExpanded={["a"]} commits={[
    { ...entry, id: "a", kind: "merge", children: [{ ...entry, id: "b" }] }, { ...entry, id: "c" },
  ]} />));
  const first = document.querySelector<HTMLButtonElement>('[data-commit="a"]')!;
  assert.ok(document.querySelector('[data-commit="b"]'));
  await click(first);
  assert.equal(first.getAttribute("aria-expanded"), "false");
  await act(async () => { first.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true })); });
  assert.equal(document.activeElement?.getAttribute("data-commit"), "c");
});

test("split keeps tiny activities, clamps ticks and apportions the whole percentage", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<AgentTimeSplit title="Parts" ticks={3} slices={
    [1000,1000,1000,1].map((ms,i) => ({ id:String(i), label:"S"+i, ms }))
  }/>));
  assert.equal(document.querySelectorAll("[data-activity]").length, 12);
  assert.equal(document.querySelectorAll("[data-activity='3']").length, 1);
  const shares = Array.from(document.querySelectorAll("button"), b => Number(b.textContent!.match(/(\d+)%/)![1]));
  assert.equal(shares.reduce((a,b) => a+b,0), 100);
});

test("commit arrows enter a merge, inspect a child and return to the parent", async t => {
  const env = setup();
  t.after(env.cleanup);
  const entry = { message: "嵌入中文字体", author: "林安", time: "43 分钟前" };
  await act(async () => env.root.render(<CommitTrail branch="main" motion="none" commits={[
    { ...entry, id: "a", kind: "merge", children: [{ ...entry, id: "b" }] }, { ...entry, id: "c", pending: true },
  ]} />));
  const parent = document.querySelector<HTMLButtonElement>('[data-commit="a"]')!;
  const press = (key: string) => act(async () => {
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });
  await act(async () => parent.focus());
  assert.match(document.body.textContent!, /2 次提交/);
  assert.equal(document.querySelector(".forge-text-shimmer"), null);
  await press("ArrowRight");
  await press("ArrowRight");
  assert.equal(document.activeElement?.getAttribute("data-commit"), "b");
  await press("ArrowRight");
  const copy = document.querySelector<HTMLButtonElement>('[aria-label="复制提交编号"]')!;
  await act(async () => copy.focus());
  await press("Escape");
  assert.equal(document.activeElement?.getAttribute("data-commit"), "b");
  await press("ArrowLeft");
  assert.equal(document.activeElement, parent);
  await press("ArrowLeft");
  assert.equal(parent.getAttribute("aria-expanded"), "false");
});

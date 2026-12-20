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
  assert.equal(document.querySelectorAll("tbody td").length, 2);
});

test("commit history counts folded children and opens nested author details", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<CommitTrail locale="en" branch="main" commits={[{ id: "a", message: "Merge", kind: "merge", author: "Team", time: "now",
    children: [{ id: "b", message: "Change", author: "Ada", time: "1m" }] }]} />));
  assert.match(document.body.textContent!, /2 commits/);
  await click(document.querySelector("button")!);
  await click(document.querySelectorAll("button")[1]);
  assert.match(document.body.textContent!, /Ada/);
  await click(document.querySelector("button")!);
  assert.doesNotMatch(document.body.textContent!, /Ada/);
});

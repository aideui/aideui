import assert from "node:assert/strict";
import { act } from "react";
import { AgentCursors } from "../src/components/ui/agent/agent-cursors";
import { AgentFindings } from "../src/components/ui/agent/agent-findings";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("cursor edits submit individual or pending IDs only and retain total cost", async () => {
  const env = setup();
  const calls: string[][] = [];
  try {
    const suggestions = ["a", "b", "c"].map(id => ({ id, agent: id, label: id, comment: id, before: "old", after: "new", cost: 0.15, accepted: id === "a" }));
    await act(async () => env.root.render(<AgentCursors title="Draft" layout="table" suggestions={suggestions} onAccept={ids => calls.push(ids)} />));
    assert.equal(document.querySelectorAll('[role="row"]').length, 3);
    assert.match(document.body.textContent!, /\$0\.45/);
    await click(document.querySelector('button[aria-label="采纳 c"]')!);
    await click(document.querySelector("header button")!);
    assert.deepEqual(calls, [["c"], ["b", "c"]]);
  } finally { await env.cleanup(); }
});

test("checks clamp progress and count alerts even when outside the feed limit", async () => {
  const env = setup();
  try {
    const row = { agentId: "a", source: "file", time: "now" };
    await act(async () => env.root.render(<AgentFindings limit={1} agents={[{id:"a", name:"A", task:"Test", completed:5, total:4}]}
      findings={[{...row,id:"1",title:"fresh",severity:"info"},{...row,id:"2",title:"old",severity:"critical"}]} />));
    assert.equal(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"), "4");
    assert.match(document.querySelector("header")!.textContent!, /严重 1/);
    assert.match(document.body.textContent!, /fresh/);
    assert.doesNotMatch(document.body.textContent!, /old/);
  } finally { await env.cleanup(); }
});

test("Inline document anchors preserve rejected content and exclude it from bulk acceptance", async () => {
  const env = setup();
  const accepted: string[][] = [];
  const rejected: string[] = [];
  try {
    const suggestions = ["date","heading"].map(id => ({ id, agent: id, label: id, comment: "Correction", before: "old", after: "new", cost: 0.2, rejected: id === "heading" }));
    await act(async () => env.root.render(<AgentCursors title="Doc" locale="en" suggestions={suggestions}
      renderDocument={edit => <article><h2>{edit("heading")}</h2><p>{edit("date")}</p></article>}
      onAccept={ids => accepted.push(ids)} onReject={id => rejected.push(id)} />));
    assert.equal(document.querySelector("article h2")?.textContent,"old");
    await click(document.querySelector("header button")!);
    assert.deepEqual(accepted,[["date"]]);
    await click(document.querySelector('article button')!);
    const reject = [...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === "Reject")!;
    await click(reject);
    assert.deepEqual(rejected,["date"]);
  } finally { await env.cleanup(); }
});

test("findings keep totals when filtering and forward the selected finding", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    const agents = ["A","B"].map(id => ({id, name:id, task:"Check", completed:3, total:8}));
    const findings = agents.map(a => ({id:a.id, agentId:a.id, severity:"warning" as const, title:"Finding "+a.id, source:"main", time:"Now"}));
    await act(async () => env.root.render(<AgentFindings locale="en" agents={agents} findings={findings} onOpen={f => calls.push(f.id)} />));
    await click(document.querySelector('button[aria-pressed]')!);
    assert.match(document.querySelector("header")!.textContent!,/Warning 2/);
    assert.doesNotMatch(document.body.textContent!,/Finding B/);
    await click(document.querySelector('ul[aria-live] button')!);
    assert.deepEqual(calls,["A"]);
    assert.equal(document.querySelector('[role="dialog"]'),null);
  } finally { await env.cleanup(); }
});

test("new findings move retained rows and refresh relative times without dropping focus", async () => {
  const env = setup();
  try {
    const agents = [{id:"a", name:"审计助手", model:"Opus", task:"已完成", completed:2, total:2}];
    const row = { id:"1", agentId:"a", title:"金额异常", severity:"critical" as const, source:"rate.ts", time:"刚刚" };
    await act(async () => env.root.render(<AgentFindings agents={agents} findings={[row]} />));
    const first = document.querySelector<HTMLButtonElement>("ul[aria-live] button")!;
    first.focus();
    await act(async () => env.root.render(<AgentFindings agents={agents} findings={[{...row,id:"2",title:"新增"}, {...row,time:"6 秒前"}]} />));
    assert.equal(document.activeElement, first);
    assert.match(first.textContent!, /6 秒前/);
    assert.equal(first.parentElement?.style.transform, "translateY(100%)");
    assert.equal(document.querySelector("button[aria-pressed]")?.getAttribute("title"),"审计助手 · Opus");
    assert.match(document.querySelector("header")!.textContent!,/2 \/ 2 项检查/);
  } finally { await env.cleanup(); }
});

test("cursor playback anchors partial edits and only accepts completed changes", async () => {
  const env = setup();
  const calls: string[][] = [];
  try {
    const suggestions = [0, .5, 1, 1].map((progress,i) => ({
      id: String(i), agent: "Editor " + i, cost: .18 * progress, progress, commentOnly: i === 3,
      label: "Review", comment: "Check", before: "old", after: "done",
    }));
    await act(async () => env.root.render(<AgentCursors title="Tasks" layout="table" suggestions={suggestions}
      renderTable={edit => <table><tbody><tr>{suggestions.map(s => <td key={s.id}>{edit(s.id)}</td>)}</tr></tbody></table>}
      onAccept={ids => calls.push(ids)} />));
    const cells = document.querySelectorAll("td");
    assert.equal(cells[0].textContent, "old");
    assert.equal(cells[1].querySelector("ins [aria-hidden]")?.textContent, "do");
    assert.equal(cells[2].querySelector("ins [aria-hidden]")?.textContent, "done");
    assert.match(document.querySelector("header")!.textContent!, /\$0\.45/);
    await click(document.querySelector("header button")!);
    assert.deepEqual(calls, [["2"]]);
    await click(cells[3].querySelector("button")!);
    await click([...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent === "解决批注")!);
    assert.deepEqual(calls, [["2"], ["3"]]);
    await click(document.querySelector('button[aria-label="跟随 Editor 1"]')!);
    assert.equal(cells[2].textContent, "old");
    assert.ok(cells[1].querySelector("button"));
  } finally { await env.cleanup(); }
});

test("plain cursor lists keep comments out of bulk edits and resolve them separately", async () => {
  const env = setup();
  const calls: string[][] = [];
  try {
    const base = { agent: "审阅员", label: "标题", comment: "核对日期", before: "通知", after: "计划", cost: 0.1 };
    await act(async () => env.root.render(<AgentCursors title="简报"
      suggestions={[{ ...base, id: "text" }, { ...base, id: "note", commentOnly: true }]}
      onAccept={ids => calls.push(ids)} onReject={() => {}} />));
    const note = document.querySelectorAll('[role="listitem"]')[1];
    assert.match(note.textContent!, /通知/);
    assert.doesNotMatch(note.textContent!, /计划|采纳|拒绝/);
    await click(document.querySelector("header button")!);
    await click(note.querySelector('button[aria-label="解决批注 标题"]')!);
    assert.deepEqual(calls, [["text"], ["note"]]);
  } finally { await env.cleanup(); }
});

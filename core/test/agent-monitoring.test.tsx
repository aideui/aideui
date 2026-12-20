import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DiffTimeline } from "../src/components/ui/agent/diff-timeline";
import { GuardrailFunnel, type GuardrailRange } from "../src/components/ui/agent/guardrail-funnel";
import { ProgressTracker } from "../src/components/ui/agent/progress-tracker";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("DiffTimeline previews without committing and accumulates repeated file edits at the playhead", async () => {
  const env = setup();
  const edits = [
    { at: 1, file: "a", removed: [], added: ["one"] },
    { at: 2, file: "b", removed: ["two"], added: [] },
    { at: 3, file: "a", removed: ["one"], added: ["three", "four"] },
  ];
  try {
    await act(async () => env.root.render(<DiffTimeline edits={edits} motion="none" autoPlay />));
    const slider = document.querySelector<HTMLElement>('[role="slider"]')!;
    const key = (key: string) => act(async () => { slider.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })); });
    const diff = () => document.querySelector("pre")!.textContent!;
    assert.match(document.querySelector("li")!.textContent!, /a\+3 −1/);
    await key("ArrowLeft");
    assert.equal(diff(), "− two");
    assert.match(document.querySelector("li")!.textContent!, /a\+1 −0/);
    slider.getBoundingClientRect = () => new DOMRect(0, 0, 300, 100);
    await act(async () => { slider.dispatchEvent(new window.MouseEvent("mousemove", { clientX: 100, bubbles: true })); });
    assert.equal(diff(), "+ one");
    await act(async () => { slider.dispatchEvent(new window.MouseEvent("mouseout", { bubbles: true })); });
    assert.equal(diff(), "− two");
    await key("ArrowRight");
    await key("ArrowRight");
    assert.equal(slider.getAttribute("aria-valuenow"), "3");
    await key("Home");
    assert.equal(document.querySelectorAll("li").length, 1);
    assert.match(renderToStaticMarkup(<DiffTimeline edits={edits.reverse()} />), /role="alert"/);
  } finally { await env.cleanup(); }
});

test("GuardrailFunnel preserves redacted requests, retries failed grants and deduplicates across ranges", async () => {
  const env = setup();
  const calls: string[] = [];
  const ranges: GuardrailRange[] = [100, 200].map(requests => ({
    id: String(requests), label: "Range " + requests, requests, stages: [
      { id: "pii", label: "Mask", kind: "redact", affected: 30, samples: [{ id: "1", summary: "Private", reason: "Hidden", allowOnce: true }] },
      { id: "tool", label: "Tools", kind: "tool", affected: 10, samples: [
        { id: "2", summary: "Refund", reason: "Limit", allowOnce: true },
        { id: "3", summary: "Delete", reason: "Denied" },
      ] },
    ],
  }));
  const buttons = (label: string) => Array.from(document.querySelectorAll("button")).filter(el => el.textContent!.startsWith(label));
  try {
    await act(async () => env.root.render(<GuardrailFunnel locale="en" ranges={ranges} onAllowOnce={async id => {
      calls.push(id);
      if (calls.length === 1) throw new Error("Denied");
    }} />));
    assert.match(document.body.textContent!, /Delivered9090.0%/);
    assert.equal(buttons("Allow once").length, 1);
    await click(buttons("Mask")[0]);
    assert.equal(buttons("Allow once").length, 0);
    await click(buttons("Tools")[0]);
    await click(buttons("Allow once")[0]);
    const retry = buttons("Retry approval")[0];
    await act(async () => { retry.click(); retry.click(); });
    await click(buttons("Range 200")[0]);
    assert.match(document.body.textContent!, /Delivered19095.0%/);
    assert.match(document.body.textContent!, /Allowed once/);
    assert.deepEqual(calls, ["2", "2"]);
    assert.equal(buttons("Allow once").length, 0);
    assert.match(renderToStaticMarkup(<GuardrailFunnel ranges={[{ ...ranges[0], requests: 2 }]} />), /role="alert"/);
  } finally { await env.cleanup(); }
});

test("ProgressTracker separates demo playback from manual change callbacks", async () => {
  const env = setup();
  const changes: string[][] = [];
  const items = [{ id: "a", label: "First" }, { id: "b", label: "Second" }];
  try {
    await act(async () => env.root.render(<ProgressTracker autoPlay items={items} onChange={ids => changes.push(ids)} />));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 1300)); });
    const boxes = document.querySelectorAll("input");
    assert.ok(boxes[0].checked);
    assert.deepEqual(changes, []);
    await act(async () => boxes[0].click());
    assert.equal(document.querySelector('[role="progressbar"]')!.getAttribute("aria-valuenow"), "0");
    assert.match(document.body.textContent!, /继续/);
    await act(async () => boxes[1].click());
    await act(async () => {
      for (const repeat of [false, true]) {
        const event = new window.KeyboardEvent("keydown", { key: " ", repeat, bubbles: true, cancelable: true });
        boxes[0].dispatchEvent(event);
        assert.ok(event.defaultPrevented);
      }
    });
    assert.deepEqual(changes, [[], ["b"], ["a", "b"]]);
    assert.doesNotMatch(renderToStaticMarkup(<ProgressTracker motion="none" items={items} autoPlay />), /<button/);
  } finally { await env.cleanup(); }
});

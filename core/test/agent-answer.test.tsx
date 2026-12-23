import assert from "node:assert/strict";
import { act } from "react";
import { CitedAnswer } from "../src/components/ui/agent/cited-answer";
import { CommandSearch } from "../src/components/ui/agent/command-search";
import { AIAnswer } from "../src/components/ui/agent/ai-answer";
import { AgentSteering } from "../src/components/ui/agent/agent-steering";
import { setup, click, press, type } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("AIAnswer expands sources, copies numbered references and forwards feedback, regeneration and follow-ups", async () => {
  const env = setup();
  const calls: unknown[] = [];
  const sources = [1, 2, 3, 4].map(id => ({ id, title: "Report " + id, domain: "Archive", href: "https://example.org/" + id }));
  const button = (name: string) => Array.from(document.querySelectorAll("button")).find(b => (b.ariaLabel || b.textContent) === name)!;
  try {
    await act(async () => env.root.render(<AIAnswer locale="en" question="Summary" text="Confirmed[1][4]. Unknown[9]." motion="none"
      sources={sources} onCopy={value => { calls.push(value); }} onFeedback={value => calls.push(value)}
      followUps={["Details"]} onFollowUp={value => calls.push(value)} onRegenerate={() => calls.push("retry")} />));
    assert.equal(document.querySelectorAll("a").length, 3);
    await click(button("More sources +1"));
    assert.equal(document.querySelectorAll("a").length, 4);
    assert.match(document.body.textContent!, /Unknown\[9\]/);
    await click(button("Copy answer and sources"));
    assert.match(String(calls.shift()), /Confirmed\[1\]\[4\][\s\S]+\[4\] · Report 4 · Archive · https:\/\/example.org\/4/);
    for (const label of ["Helpful", "Helpful", "Not helpful", "Details", "Regenerate"]) await click(button(label));
    assert.deepEqual(calls, ["up", null, "down", "Details", "retry"]);
  } finally { await env.cleanup(); }
});

test("AgentSteering separates queued and immediate notes, respects composition and never queues beyond the last step", async () => {
  const env = setup();
  const actions: unknown[] = [];
  const render = (current: number) => act(async () => env.root.render(
    <AgentSteering current={current} locale="en" paused={false} steps={[{ id: "a", label: "Read" }, { id: "b", label: "Write" }]}
      queue={[{ id: "q", text: "Check" }]} onQueue={note => actions.push(note)} onInterrupt={(note, id) => actions.push([note, id])}
      onPauseChange={value => actions.push(value)} onRemove={id => actions.push(id)} />));
  try {
    await render(0);
    const input = document.querySelector("textarea")!;
    await type(input, "draft");
    await act(async()=>{input.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",shiftKey:true,bubbles:true}));});
    assert.equal(input.value,"draft");
    await press(input,"Escape");
    assert.equal(input.value,"");
    await type(input, "  next  ");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, isComposing: true })); });
    assert.equal(actions.length, 0);
    await press(input, "Enter");
    await type(input, "immediate");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, metaKey: true })); });
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "Now")!);
    await click(document.querySelector('[aria-label="Remove · Check"]')!);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "Pause")!);
    await render(1);
    await type(input, "final");
    await press(input, "Enter");
    assert.deepEqual(actions, ["next", ["immediate", undefined], ["Check", "q"], "q", true, ["final", undefined]]);
    await render(2);
    assert.equal(document.querySelector("textarea"), null);
  } finally { await env.cleanup(); }
});

test("CitedAnswer unfolds only the selected passage, preserves orphan markers and marks literal matches", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<CitedAnswer hideSourceList text={"Notes\nC++ rose 1.5%[1]. Other[2]. Unknown[9]."}
      sources={[{ id: 1, title: "Report", quote: "C++ rose 1.5% (C++)", matches: ["C++", "1.5%"] }, { id: 2, title: "More", quote: "Other text" }]} />));
    const chips = document.querySelectorAll("button");
    assert.match(document.body.textContent!, /Notes[\s\S]+Unknown\[9\]/);
    await click(chips[0]);
    assert.deepEqual([...document.querySelectorAll("mark")].map(m => m.textContent), ["C++", "1.5%", "C++"]);
    await click(chips[1]);
    assert.equal(chips[0].getAttribute("aria-expanded"), "false");
    assert.equal(document.querySelector("mark")?.textContent, "Other");
    await click(chips[1]);
    assert.equal(document.querySelector("blockquote"), null);
  } finally { await env.cleanup(); }
});

test("CommandSearch menu scopes digits to visible suggestions, exits at Tab boundaries and clears before dismissing", async () => {
  const env = setup();
  const calls: string[] = [];
  try {
    await act(async () => env.root.render(<CommandSearch menuShortcuts items={["A", "B", "C", "D", "E", "F"].map(label => ({
      id: label, label, group: label === "F" ? "2" : "1",
    }))} onDismiss={() => calls.push("dismiss")} onSelect={item => calls.push(item.id)} />));
    const input = document.querySelector("input")!;
    const key = async (key: string, options: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true, ...options });
      await act(async () => { input.dispatchEvent(event); });
      return event.defaultPrevented;
    };
    assert.ok(await key("Tab"));
    await key("Enter");
    assert.equal(await key("Tab"), false);
    assert.ok(await key("Tab", { shiftKey: true }));
    await key("5", { metaKey: true });
    await key("1", { ctrlKey: true, isComposing: true });
    await type(input, "B");
    await key("1", { ctrlKey: true });
    await type(input, "F");
    assert.equal(await key("1", { metaKey: true }), false);
    await type(input, "none");
    await key("Escape");
    assert.equal(input.value, "");
    await key("Escape");
    assert.deepEqual(calls, ["F", "E", "B", "dismiss"]);
    await type(input, "C");
    await click(document.querySelector('[aria-label="清空搜索"]')!);
    assert.equal(document.activeElement, input);
    assert.equal(input.value, "");
    await click(document.querySelector('[aria-label="关闭命令菜单"]')!);
    assert.deepEqual(calls, ["F", "E", "B", "dismiss", "dismiss"]);
  } finally { await env.cleanup(); }
});

test("AIAnswer stops at the visible prefix and copies only its citations", async () => {
  const env = setup();
  let copied = "";
  let stops = 0;
  const sources = [1, 2].map(id => ({ id, title: "Report " + id, domain: "Archive" }));
  try {
    await act(async () => env.root.render(<AIAnswer locale="en" question="Summary" wordsPerSecond={8}
      text={"First[1] " + "middle ".repeat(150) + "Last[2]."} sources={sources}
      onStop={() => { stops++; }} onCopy={value => { copied = value; }} />));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 900)); });
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "Stop")!);
    assert.equal(stops, 1);
    await click(document.querySelector<HTMLButtonElement>('[aria-label="Copy answer and sources"]')!);
    assert.match(copied, /^First\[1\]/);
    assert.match(copied, /Report 1/);
    assert.doesNotMatch(copied, /Last|Report 2|\[2\]/);
  } finally { await env.cleanup(); }
});

test("CitedAnswer shares a preview between markers and chips and restores keyboard focus", async () => {
  const env = setup();
  let copied = "";
  const sources = [1, 2].map(id => ({ id, title: "Report " + id, domain: "Archive", quote: "Passage " + id }));
  try {
    await act(async () => env.root.render(<CitedAnswer locale="en" text="First[1]. Next[2]." sources={sources}
      onCopyQuote={value => { copied = value; }} />));
    const marker = document.querySelector<HTMLButtonElement>('[aria-label^="Source 1:"]')!;
    marker.focus();
    await click(marker);
    assert.equal(document.querySelectorAll("figure").length, 1);
    await click([...document.querySelectorAll("button")].find(b => b.textContent === "Copy quote")!);
    assert.equal(copied, "Passage 1");
    await press(marker, "Escape");
    assert.equal(document.activeElement, marker);
    assert.equal(document.querySelector("figure"), null);
    const chips = document.querySelectorAll<HTMLButtonElement>("ol button");
    await press(chips[0], "ArrowRight");
    assert.equal(document.activeElement, chips[1]);
    await click(chips[1]);
    assert.match(document.querySelector("figure")!.textContent!, /Passage 2/);
  } finally { await env.cleanup(); }
});

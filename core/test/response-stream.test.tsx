import assert from "node:assert/strict";
import { act } from "react";
import { ToolCall, ToolCallGroup } from "../src/components/ui/agent/tool-call";
import { ResponseStream } from "../src/components/ui/agent/response-stream";
import { Reasoning } from "../src/components/ui/agent/thinking";
import { ReasoningSummary } from "../src/components/ui/agent/reasoning-summary";
import { setup, type, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (label: string) => [...document.querySelectorAll("button")].find(node => node.textContent === label || node.ariaLabel === label)!;

test("ResponseStream preserves the exact prefix on stop and failure and only invokes focused controls once", async () => {
  const env = setup();
  const events: string[] = [];
  const render = (status: "running" | "stopped" | "failed" | "done", text: string) => act(async () => env.root.render(
    <ResponseStream question="Review" text={text} status={status} locale="en" onStop={() => events.push("stop")}
      onSteer={text => events.push("now:" + text)} onQueue={text => events.push("next:" + text)}
      onModeChange={mode => events.push(mode)} onRetry={() => events.push("retry")} onResume={() => events.push("resume")}
      onDismiss={() => events.push("dismiss")} />));
  try {
    await render("running", "Plan 🧑‍💻");
    assert.equal(document.querySelector("article")!.getAttribute("aria-label"),"Aide");
    assert.equal(document.querySelector("kbd")!.textContent,"Esc");
    const input = document.querySelector("input")!;
    await type(input, " now ");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", isComposing: true, bubbles: true })); });
    assert.equal(events.length, 0);
    await press(input, "Enter");
    await type(input, "next");
    await act(async () => { input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", altKey: true, bubbles: true })); });
    await click(button("Act"));
    await press(input, "Escape");
    assert.deepEqual(events, ["now:now", "next:next", "act", "stop"]);
    const visible = () => document.querySelector(".forge-streaming-body")!.textContent;
    await render("stopped", "Plan 🧑‍💻");
    assert.equal(visible(), "Plan 🧑‍💻");
    await click(button("Resume"));
    await render("running", "Plan 🧑‍💻 B");
    const suffix = document.querySelector(".forge-streaming-body")!.lastChild!;
    const previousClass = (suffix as HTMLElement).className;
    await render("failed", "Plan 🧑‍💻 B");
    assert.equal(document.querySelector(".forge-streaming-body")!.lastChild, suffix);
    assert.equal((suffix as HTMLElement).className, previousClass);
    assert.equal(visible(), "Plan 🧑‍💻 B");
    await click(button("Retry"));
    await render("running", "Plan 🧑‍💻 B.");
    await render("done", "Plan 🧑‍💻 B.");
    assert.equal(visible(), "Plan 🧑‍💻 B.");
    await click(button("Dismiss"));
    assert.deepEqual(events.slice(4), ["resume", "retry", "dismiss"]);
  } finally { await env.cleanup(); }
});

test("ReasoningSummary counts unique sources and highlights both matching model and step", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<ReasoningSummary locale="en" steps={["Read", "Write"].map((category, i) => ({
      id: String(i), category, model: "Model " + i, label: "Item " + i, durationMs: i ? 800 : 1200, sources: [{ title: "Manual" }],
    }))} />));
    assert.match(document.body.textContent!, /2.0s/);
    assert.match(document.body.textContent!, /Sources · 1/);
    const segment = document.querySelector<HTMLElement>('[title="Item 0 · 1.2s"]')!;
    await act(async () => segment.focus());
    assert.match(document.querySelector("summary.bg-fg-grey-100")!.textContent!, /Model 0/);
    assert.equal(document.querySelectorAll("li.bg-fg-grey-100").length, 2);
    await click(button("Steps · 2"));
    assert.equal(button("Steps · 2").getAttribute("aria-expanded"),"true");
    await click(button("Sources · 1"));
    assert.equal(button("Steps · 2").getAttribute("aria-expanded"),"false");
    assert.equal(button("Sources · 1").getAttribute("aria-expanded"),"true");
    await press(button("Sources · 1"),"Escape");
    assert.equal(button("Sources · 1").getAttribute("aria-expanded"),"false");
  } finally { await env.cleanup(); }
});

test("Reasoning retains the final source panel when collapseOnDone is disabled", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<Reasoning status="done" duration={2300} collapseOnDone={false}
      steps={[{ id: "s", label: "Search", sources: [{ domain: "Docs", title: "Reference", href: "/docs" }] }]} />));
    assert.equal(document.querySelector("button")?.getAttribute("aria-expanded"), "true");
    assert.equal(document.querySelector("a")?.title, "Reference");
    assert.equal(document.querySelector("a")?.target, "_blank");
    await click(document.querySelector("button")!);
    assert.equal(document.querySelector("button")?.getAttribute("aria-expanded"), "false");
  } finally { await env.cleanup(); }
});

test("ToolCall highlights JSON, copies untruncated data, clears copy feedback and opens on error", async () => {
  const env = setup();
  const result = { ids: Array.from({ length: 10 }, (_, i) => i) };
  let copied = "";
  const previous = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { copied = text; } } });
  try {
    await act(async () => env.root.render(<ToolCall locale="en" name="search" status="success" defaultOpen result={result} />));
    const pre = document.querySelector("pre")!;
    assert.ok(pre.querySelector("span"));
    assert.match(pre.textContent!, /…$/);
    await click(button("Copy Result"));
    assert.equal(copied, JSON.stringify(result, null, 2));
    assert.match(button("Copied").innerHTML, /fg-black/);
    await click(button("Show all"));
    assert.equal(pre.textContent, copied);
    await click(button("Show less"));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 1450)); });
    assert.ok(button("Copy Result"));
    await click(document.querySelector("button[aria-expanded]")!);
    await act(async () => env.root.render(<ToolCall locale="en" name="search" status="error" error="Offline" />));
    assert.equal(document.querySelector("button[aria-expanded]")?.getAttribute("aria-expanded"), "true");
    assert.match(document.body.textContent!, /Offline/);
  } finally {
    if (previous) Object.defineProperty(navigator, "clipboard", previous);
    else Reflect.deleteProperty(navigator, "clipboard");
    await env.cleanup();
  }
});


test("ToolCallGroup keeps a folded card stack closed on completion and exposes nested disclosures", async () => {
  const env = setup();
  const render = (status: "running" | "success") => act(async () => env.root.render(
    <ToolCallGroup variant="cards" count={2} defaultOpen status={status} motion="none">
      <ToolCall name="search_web" args={{ query: "CRM" }} result={{ count: 5 }} status="success" motion="none" />
      <ToolCall name="fetch_page" status={status} duration={1000} result={status === "success" ? { words: 2140 } : undefined} motion="none" />
    </ToolCallGroup>,
  ));
  try {
    await render("running");
    const group = document.querySelector("[data-tool-group] > button")!;
    assert.equal(group.getAttribute("aria-expanded"), "true");
    await click(group);
    await render("success");
    assert.equal(group.getAttribute("aria-expanded"), "false");
    await click(group);
    const triggers = document.querySelectorAll("[data-status] > button[aria-expanded]");
    assert.equal(triggers.length, 2);
    await click(triggers[0]);
    assert.match(document.querySelector("pre")!.textContent!, /CRM/);
    assert.equal(triggers[1].getAttribute("aria-expanded"), "false");
    await click(triggers[1]);
    assert.match(document.body.textContent!, /2140/);
    assert.equal(group.getAttribute("aria-expanded"), "true");
  } finally { await env.cleanup(); }
});

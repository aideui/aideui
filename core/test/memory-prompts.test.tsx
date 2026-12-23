import assert from "node:assert/strict";
import { act } from "react";
import { FeedbackMemory } from "../src/components/ui/agent/feedback-memory";
import { InlineDiff } from "../src/components/ui/agent/inline-diff";
import { PermissionRequest, type PermissionOutcome } from "../src/components/ui/agent/permission-request";
import { PromptLibrary } from "../src/components/ui/agent/prompt-library";
import { setup, click, press, type } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);
const button = (name: string) => [...document.querySelectorAll("button")].find(b => b.textContent === name || b.getAttribute("aria-label") === name)!;

test("FeedbackMemory expands older corrections, connects multiple entries to one rule and waits for a decision", async () => {
  const env = setup();
  const actions: string[] = [];
  try {
    await act(async () => env.root.render(<FeedbackMemory locale="en" limit={1}
      feedback={["a","b","c"].map(id => ({ id, author: "A", ruleId: "brief", text: id }))}
      rules={[{ id: "brief", text: "Shorter", state: "pending" }]} onDecide={(id, state) => actions.push(id + state)} />));
    assert.equal(document.querySelectorAll("[data-feedback]").length, 1);
    await click(button("+2 earlier"));
    assert.equal(document.querySelectorAll("svg path").length, 3);
    const note = document.querySelector<HTMLButtonElement>("[data-feedback]")!;
    await click(note);
    assert.equal(document.querySelector("[data-rule] button")?.getAttribute("aria-pressed"),"true");
    await press(note, "Escape");
    assert.equal(note.getAttribute("aria-pressed"),"false");
    assert.equal(actions.length, 0);
    await click(button("Keep"));
    await click(button("Forget"));
    assert.deepEqual(actions, ["briefkept", "briefforgotten"]);
  } finally { await env.cleanup(); }
});

test("InlineDiff restores individual decisions after a batch, announces status and keeps deleted-only edits reachable", async () => {
  const env = setup();
  try {
    await act(async () => env.root.render(<InlineDiff locale="en" segments={[
      { type: "change", id: "a", before: "old", after: "" }, { type: "change", id: "b", before: "b", after: "c" },
    ]} />));
    const [first, second] = document.querySelectorAll('[role="button"]');
    await click(button("Next change"));
    assert.equal(document.activeElement, first);
    await press(first, "Enter");
    assert.equal(document.activeElement?.getAttribute("aria-label"), "Accept");
    await press(document.activeElement!, "Escape");
    assert.equal(document.activeElement, first);
    assert.equal(button("Accept").tabIndex, -1);
    await press(first, "y");
    assert.match(document.querySelector("[role=status]")!.textContent!, /accepted 1\/2/);
    assert.ok(first.textContent);
    await click(button("Next change"));
    assert.equal(document.activeElement, second);
    await click(button("Reject all"));
    await click(button("Undo last"));
    assert.match(first.getAttribute("aria-label")!, /accepted/);
    assert.match(second.getAttribute("aria-label")!, /pending/);
    await click(button("Undo last"));
    assert.match(first.getAttribute("aria-label")!, /pending/);
  } finally { await env.cleanup(); }
});

test("PermissionRequest sends only explicit scope, respects busy and expiry and exposes revoke only while allowed", async () => {
  const env = setup();
  const actions: string[] = [];
  const render = (outcome: PermissionOutcome, busy = false) => act(async () => env.root.render(<PermissionRequest locale="en" busy={busy}
    requester="Assistant" reason="Review" effect="Read only" action="View report" outcome={outcome}
    onAllow={value => actions.push(value)} onDeny={() => actions.push("deny")} onRevoke={() => actions.push("revoke")} />));
  try {
    await render({ state: "pending" });
    await click(button("Allow"));
    await click(button("One hour"));
    assert.deepEqual(actions, ["once"]);
    await click(button("Allow"));
    await press(button("Always"), "Escape");
    await render({ state: "pending" }, true);
    await press(button("Allow"), "Escape");
    await render({ state: "allowed", duration: "hour", expiresAt: Date.now() + 3600000 });
    await click(button("Revoke"));
    await render({ state: "allowed", duration: "hour", expiresAt: Date.now() - 100 });
    assert.equal(button("Revoke"), undefined);
    assert.match(document.body.textContent!, /Expired/);
    assert.deepEqual(actions, ["once", "hour", "deny", "revoke"]);
  } finally { await env.cleanup(); }
});

test("PromptLibrary syncs duplicates, guards blank fields, isolates drafts and uses identical copy and send text", async () => {
  const env = setup();
  const actions: string[] = [];
  try {
    await act(async () => env.root.render(<PromptLibrary locale="en" prompts={[
      { id: "one", title: "One", template: "{name} and {name}", defaultValues: { name: "Lin" } }, { id: "two", title: "Two", template: "Hello {name}" },
    ]} onCopy={text => { actions.push(text); }} onUse={text => actions.push(text)} />));
    const fields = () => document.querySelectorAll<HTMLInputElement>('input[aria-label="name"]');
    assert.equal(fields()[1].value, "Lin");
    await type(fields()[0], "");
    assert.equal(fields()[1].value, "");
    assert.ok(button("Use prompt").disabled);
    await type(fields()[0], "  ");
    assert.ok(button("Use prompt").disabled);
    await type(fields()[1], " Rio ");
    assert.equal(fields()[0].value, " Rio ");
    const search = document.querySelector("input[type=search]")!;
    await press(search, "ArrowDown");
    assert.equal(button("Two").getAttribute("aria-pressed"), "true");
    await press(search, "ArrowDown");
    assert.equal(fields()[0].value, " Rio ");
    await click(button("Two"));
    assert.equal(fields()[0].value, "");
    await click(button("One"));
    await click(button("Copy"));
    await click(button("Use prompt"));
    assert.deepEqual(actions, ["Rio and Rio", "Rio and Rio"]);
    await type(document.querySelector("input[type=search]")!, "missing");
    assert.match(document.body.textContent!, /No matching templates/);
    assert.equal(button("Use prompt"), undefined);
  } finally { await env.cleanup(); }
});

test("reopening a declined request never allows it and shows the remaining recipient count", async ()=>{
  const env=setup();
  try {
    const actions:string[]=[];
    const render=(outcome:PermissionOutcome)=>act(async()=>env.root.render(<PermissionRequest requester="Mail" action="Send" reason="Follow-up"
      effect="Email" locale="en" riskLabel="External" preview={{label:"Recipients",total:40,items:[{label:"A"},{label:"B"}]}} outcome={outcome}
      onAllow={()=>actions.push("grant")} onDeny={()=>actions.push("deny")} onRevoke={()=>actions.push("revoke")} onRequestAgain={()=>actions.push("change")}/>));
    await render({state:"denied"});
    await click(button("Change"));
    await render({state:"pending"});
    assert.match(document.body.textContent!,/38 more/);
    assert.equal(button("Once").getAttribute("aria-pressed"),"true");
    await press(button("Once"), "ArrowRight");
    assert.equal(document.activeElement, button("One hour"));
    assert.equal(button("One hour").getAttribute("aria-pressed"), "true");
    assert.match(button("Allow").textContent!, /One hour/);
    await press(button("One hour"), "End");
    assert.equal(document.activeElement, button("Always"));
    await press(button("Always"), "Home");
    assert.equal(document.activeElement, button("Once"));
    await press(button("Once"), "ArrowLeft");
    assert.equal(button("Always").getAttribute("aria-pressed"), "true");
    assert.deepEqual(actions,["change"]);
  } finally {await env.cleanup();}
});

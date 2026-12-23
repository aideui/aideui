import assert from "node:assert/strict";
import { act } from "react";
import { EmailDraft, type DraftMessage } from "../src/components/ui/agent/email-draft";
import { setup, click, press } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const shortcut = (target: Element, options: KeyboardEventInit = {}) => act(async () => {
  target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, bubbles: true, cancelable: true, ...options }));
});

test("EmailDraft restricts the send shortcut to a settled draft and recovers after a rejected undo", async () => {
  const env = setup();
  const sent: DraftMessage[] = [];
  let attempts = 0;
  try {
    await act(async () => env.root.render(<EmailDraft subject="续订" attachments={["续订报价.pdf"]}
      tones={[{ id: "brief", label: "简短" }]}
      recipients={[{ id: "lin", name: "林晓", email: "lin@example.com" }, { id: "chen", name: "陈雨", email: "chen@example.com" }]}
      compose={person => person.name + "，请核对报价。"}
      onSend={message => { sent.push(message); }}
      onUndoSend={() => { if (++attempts === 1) throw Error("offline"); }} />));
    const picker = () => document.querySelector<HTMLButtonElement>('[aria-haspopup="listbox"]')!;
    await press(picker(), "ArrowDown");
    const options = document.querySelectorAll('[role="option"]');
    assert.equal(document.activeElement, options[0]);
    await press(options[0], "End");
    assert.equal(document.activeElement, options[1]);
    await shortcut(options[1]);
    assert.equal(sent.length, 0);
    await click(options[1]);
    assert.equal(document.activeElement, picker());
    await click(document.querySelector('[aria-label^="移除附件"]')!);
    const tone = document.querySelector('[aria-pressed="true"]')!;
    await shortcut(tone, { repeat: true });
    await shortcut(tone, { isComposing: true });
    assert.equal(sent.length, 0);
    await shortcut(tone, { ctrlKey: false, metaKey: true });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].body, "陈雨，请核对报价。");
    assert.deepEqual(sent[0].attachments, []);
    const undo = document.querySelector('[data-email-draft="sent"] button')!;
    await click(undo);
    assert.match(document.querySelector('[role="alert"]')!.textContent!, /撤销失败/);
    await click(undo);
    assert.equal(document.activeElement, picker());
    assert.match(picker().textContent!, /陈雨/);
  } finally { await env.cleanup(); }
});

test("EmailDraft exposes the quote action only while its label is present in the draft", async () => {
  const env = setup();
  let opened = 0;
  const action = () => [...document.querySelectorAll("button")].find(button => button.textContent === "查看报价");
  try {
    await act(async () => env.root.render(<EmailDraft subject="续订"
      tones={[{ id: "brief", label: "简短" }, { id: "formal", label: "正式" }]}
      recipients={[{ id: "lin", name: "林晓", email: "lin@example.com" }]}
      compose={(_, tone) => tone.id === "brief" ? "续订提醒。查看报价" : "请核对附件。"}
      bodyAction={{ label: "查看报价", onClick: () => { opened++; } }} onSend={() => {}} />));
    await click(action()!);
    assert.equal(opened, 1);
    assert.equal(document.querySelector("textarea"), null);
    await click(document.querySelector('[aria-pressed="false"]')!);
    assert.equal(action(), undefined);
    await click(document.querySelector('[aria-pressed="false"]')!);
    await click(document.querySelector('[aria-label="续订提醒。查看报价"]')!);
    assert.equal(document.querySelector("textarea")?.value, "续订提醒。查看报价");
    assert.equal(action(), undefined);
  } finally { await env.cleanup(); }
});

test("EmailDraft leaves composition to the IME, restores focus after Escape and offers retry on failure", async () => {
  const env = setup();
  let sends = 0;
  try {
    await act(async () => env.root.render(<EmailDraft motion="none" subject="续订"
      tones={[{ id: "brief", label: "简短" }]}
      recipients={[{ id: "lin", name: "林晓", email: "lin@example.com" }]}
      compose={() => "请核对附件。"}
      onSend={() => { sends++; throw Error("offline"); }} />));
    assert.ok(document.querySelector('[data-email-draft="review"][data-motion="none"]'));
    const picker = document.querySelector<HTMLButtonElement>('[aria-haspopup="listbox"]')!;
    await press(picker, "ArrowDown");
    await press(document.activeElement!, "Escape");
    assert.equal(document.activeElement, picker);
    assert.equal(document.querySelector('[role="listbox"]'), null);
    await click(document.querySelector('[aria-label="编辑正文"]')!);
    const area = document.querySelector("textarea")!;
    const input = new KeyboardEvent("keydown", { key: "Enter", ctrlKey: true, isComposing: true, bubbles: true, cancelable: true });
    await act(async () => { area.dispatchEvent(input); });
    assert.equal(input.defaultPrevented, false);
    assert.equal(sends, 0);
    await press(area, "Escape");
    assert.equal(document.activeElement?.getAttribute("aria-label"), "编辑正文");
    await act(async () => { (document.activeElement as HTMLElement).blur(); });
    await shortcut(document.querySelector("[aria-keyshortcuts]")!);
    assert.equal(sends, 1);
    assert.equal(document.activeElement, document.querySelector("[aria-keyshortcuts]"));
    assert.match(document.querySelector('[role="alert"]')!.textContent!, /发送失败/);
  } finally { await env.cleanup(); }
});

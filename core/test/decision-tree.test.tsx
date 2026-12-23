import assert from "node:assert/strict";
import { act, useState } from "react";
import { DecisionTree, type DecisionNode } from "../src/components/ui/agent/decision-tree";
import { setup, click } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("DecisionTree keeps choices and free text separate across queue entries", async () => {
  const env = setup();
  const answered: string[][] = [];
  const items: DecisionNode[] = ["one","two"].map(id => ({
    id, question: id, branches: [
      { id: "first", label: "First", consequence: "A", recommended: true },
      { id: "second", label: "Second", consequence: "B" },
    ],
  }));
  function Queue() {
    const [index, select] = useState(0);
    return <DecisionTree locale="en" nodes={[items[index]]} queue={{ index, count: 2, onChange: select }}
      onConfirm={path => answered.push(path)}/>;
  }
  const next = () => click(document.querySelector('[aria-label="Next"]')!);
  try {
    await act(async () => env.root.render(<Queue/>));
    await click(document.querySelector('[aria-keyshortcuts="2"]')!);
    await next();
    assert.match(document.querySelector('[role="status"]')!.textContent!, /First/);
    await click(document.querySelector('[aria-keyshortcuts="3"]')!);
    const input = document.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value")!.set!.call(input, "Keep this draft");
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    });
    await next();
    assert.equal(document.querySelector("textarea"),null);
    assert.match(document.querySelector('[role="status"]')!.textContent!, /Second/);
    await click(document.querySelector("button.forge-button")!);
    assert.deepEqual(answered,[["second"]]);
    await next();
    assert.equal(document.querySelector("textarea")!.value,"Keep this draft");
  } finally { await env.cleanup(); }
});

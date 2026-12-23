import assert from "node:assert/strict";
import { act } from "react";
import { ChangeLedger, type LedgerEntry } from "../src/components/ui/agent/agent-governance";
import { click, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("ChangeLedger preserves rows on prepend and blocks dependent redo until the price is restored", async () => {
  const env = setup();
  const price: LedgerEntry = { id:"price", title:"调整价格", time:"10:00" };
  const offer: LedgerEntry = { id:"offer", title:"更新报价", dependsOn:["price"] };
  const undo: string[][] = [];
  const redo: string[] = [];
  const render = (entries:LedgerEntry[]) => act(async () => env.root.render(
    <ChangeLedger entries={entries} motion="none" onUndo={(id,also) => undo.push([id,...also])} onRedo={id => redo.push(id)} />));
  const row = (id:string) => document.querySelector<HTMLElement>(`li[data-entry="${id}"]`)!;
  const action = (id:string) => row(id).querySelector<HTMLButtonElement>("button")!;
  try {
    await render([price]);
    const original = row("price");
    await render([offer,price]);
    assert.equal(row("price"),original);
    await click(action("price"));
    assert.equal(document.activeElement,document.querySelector('[role="alertdialog"] button'));
    await click(document.querySelector('[role="alertdialog"] button:last-child')!);
    assert.deepEqual(undo,[["price","offer"]]);
    await render([{...offer,status:"undone"},{...price,status:"undone"}]);
    assert.match(document.body.textContent!, /2 项已撤销/);
    assert.ok(action("offer").disabled);
    await click(action("price"));
    assert.deepEqual(redo,["price"]);
    await render([{...offer,status:"undone"},price]);
    assert.ok(!action("offer").disabled);
  } finally { await env.cleanup(); }
});

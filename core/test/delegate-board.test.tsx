import assert from "node:assert/strict";
import { act, useState } from "react";
import { DelegateBoard, type DelegateTask } from "../src/components/ui/agent/delegate-board";
import { click, press, setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

function Board() {
  const [tasks, update] = useState<DelegateTask[]>([
    { id: "scan", name: "Scan", minutes: 10, remainingMinutes: 6, agentId: "Research" },
    { id: "auth", name: "Auth", minutes: 20, remainingMinutes: 14, agentId: "Code" },
    { id: "sdk", name: "SDK", minutes: 8, agentId: "Code" },
    { id: "release", name: "Release", minutes: 12 },
    { id: "test", name: "Test", minutes: 20 },
    { id: "calls", name: "Calls", minutes: 15 },
    { id: "price", name: "Price", minutes: 10 },
    { id: "crm", name: "CRM", minutes: 18 },
  ]);
  return <DelegateBoard motion="none" tasks={tasks} onChange={update} startMinute={895}
    agents={["Research","Write","Code","Ops"].map((id,i) => ({ id, name: id, model: "M", perMinute: [0.08,0.03,0.06,0.01][i] }))}/>;
}

test("DelegateBoard accounts for work already completed when scheduling a queue", async () => {
  const env = setup();
  const task = (id: string) => document.querySelector<HTMLButtonElement>('[data-delegate-task="' + id + '"]')!;
  const agent = (index: number) => document.querySelector<HTMLButtonElement>('[data-delegate-agent="' + index + '"]')!;
  try {
    await act(async () => env.root.render(<Board />));
    assert.match(document.body.textContent!, /\$1\.80/);
    assert.match(agent(0).textContent!, /15:01/);
    assert.match(agent(2).textContent!, /15:17/);
    await press(task("release"), "Enter");
    await press(agent(0), "ArrowRight");
    assert.equal(document.activeElement, agent(1));
    assert.match(agent(1).textContent!, /\+\$0\.36/);
    await press(agent(1), "Enter");
    assert.match(document.body.textContent!, /\$2\.16/);
    await press(task("test"), "3");
    assert.match(document.body.textContent!, /\$3\.36/);
    await press(task("sdk"), "4");
    assert.match(document.body.textContent!, /\$2\.96/);
    await click(document.querySelector('[role="switch"]')!);
    assert.match(document.body.textContent!, /\$4\.80/);
    assert.equal(task("calls").closest("ul")?.getAttribute("aria-label"), "Research");
    assert.equal(task("price").closest("ul")?.getAttribute("aria-label"), "Ops");
    assert.equal(task("crm").closest("ul")?.getAttribute("aria-label"), "Write");
    assert.equal(document.querySelectorAll("ul [data-delegate-task]").length, 8);
    assert.match(agent(2).textContent!, /15:29/);
  } finally {
    await env.cleanup();
  }
});

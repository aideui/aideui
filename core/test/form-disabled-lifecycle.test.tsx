import assert from "node:assert/strict";
import { act } from "react";
import { agentControls, type AgentFieldControl, type AgentTableControl } from "../src/lib/agent-control";
import { Fieldset } from "../src/components/ui/forms/form";
import { NumberField } from "../src/components/ui/forms/number-field";
import { Combobox } from "../src/components/ui/forms/combobox";
import { Datepicker } from "../src/components/ui/forms/datepicker";
import { Transfer } from "../src/components/ui/forms/transfer";
import { DataTable } from "../src/components/ui/data-table";
import { click, flush, setup } from "./helpers/dom";
const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const FRUITS = [{ value: "apple", label: "苹果" }, { value: "pear", label: "梨" }];
const field = (kind: string) => agentControls().find(entry => entry.control.kind === kind)?.control as AgentFieldControl | undefined;
const button = (name: string) => [...document.querySelectorAll<HTMLButtonElement>("button")].find(node => node.getAttribute("aria-label") === name || node.textContent?.includes(name))!;

test("A handle read before a keyed remount does nothing; the new field's own handle and input still work", async () => {
  const env = setup(); const changes: (number | null)[] = [];
  const render = (key: string) => act(async () => env.root.render(<NumberField key={key} label="数量" defaultValue={1} onChange={value => changes.push(value)} />));
  try {
    await render("a");
    const old = field("number")!;
    const oldInput = document.querySelector("input")!;
    await render("b");
    await act(async () => old.set(5));
    await flush();
    assert.deepEqual(changes, [], "the old handle cannot reach the remounted field");
    assert.equal(field("number")!.value, 1);
    assert.equal(oldInput.isConnected, false);
    assert.equal(document.querySelector("input")!.value, "1", "the visible field keeps its value");

    await act(async () => field("number")!.set(7));
    await flush();
    assert.deepEqual(changes, [7]);
    assert.equal(document.querySelector("input")!.value, "7");
  } finally { await env.cleanup(); }
});

test("Table actions read before unmount do nothing afterwards", async () => {
  const env = setup(); const pages: number[] = []; const selections: string[][] = [];
  const table = (
    <DataTable
      title="成员"
      columns={[{ key: "name", header: "姓名", sortable: true, render: (row: { id: string }) => row.id }]}
      rows={[{ id: "u1" }, { id: "u2" }]}
      getRowKey={row => row.id}
      showCheckbox
      onSelectedRowKeysChange={keys => selections.push([...keys].map(String))}
      onSort={() => pages.push(-1)}
      showPagination
      currentPage={1}
      totalPages={3}
      onPageChange={page => pages.push(page)}
    />
  );
  try {
    await act(async () => env.root.render(table));
    const old = agentControls().find(entry => entry.control.kind === "table")!.control as AgentTableControl;
    await act(async () => env.root.render(<div />));
    await act(async () => { old.goToPage?.(2); old.select?.(["u1"]); old.sortBy?.("name"); });
    await flush();
    assert.deepEqual(pages, []);
    assert.deepEqual(selections, []);
    assert.equal(agentControls().length, 0);
  } finally { await env.cleanup(); }
});

test("Disabling closes an open Combobox list, and enabling does not reopen it", async () => {
  const env = setup();
  const render = (locked: boolean) => act(async () => env.root.render(<Combobox label="水果" options={FRUITS} motion="none" state={locked ? "disabled" : "idle"} />));
  const input = () => document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  const list = () => document.querySelector('[role="listbox"]');
  try {
    await render(false);
    await click(button("展开选项"));
    assert.equal(input().getAttribute("aria-expanded"), "true");
    assert.ok(list(), "the list is open");

    await render(true);
    await flush();
    assert.notEqual(input().getAttribute("aria-expanded"), "true");
    assert.equal(list(), null, "disabling closes the list");

    await render(false);
    await flush();
    assert.notEqual(input().getAttribute("aria-expanded"), "true");
    assert.equal(list(), null, "enabling leaves it closed");

    await click(button("展开选项"));
    assert.equal(input().getAttribute("aria-expanded"), "true", "the user can open it again");
  } finally { await env.cleanup(); }
});

test("Disabling closes an open Datepicker popup, and enabling does not reopen it", async () => {
  const env = setup();
  const render = (locked: boolean) => act(async () => env.root.render(<Datepicker label="日期" value={new Date(2026, 10, 3)} state={locked ? "disabled" : "idle"} />));
  const trigger = () => document.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')!;
  const popup = () => document.getElementById(trigger().getAttribute("aria-controls")!);
  try {
    await render(false);
    await click(trigger());
    assert.equal(trigger().getAttribute("aria-expanded"), "true");
    assert.ok(popup());

    await render(true);
    await flush();
    assert.equal(trigger().disabled, true);
    assert.equal(trigger().getAttribute("aria-expanded"), "false");
    assert.equal(popup(), null);

    await render(false);
    await flush();
    assert.equal(trigger().getAttribute("aria-expanded"), "false");
    assert.equal(popup(), null, "enabling leaves it closed");
  } finally { await env.cleanup(); }
});

test("Range label triggers report collapsed while disabled and stay closed after enabling", async () => {
  const env = setup();
  const render = (locked: boolean) => act(async () => env.root.render(
    <Datepicker mode="range" rangeLabels={["入住", "离店"]} rangeStart={new Date(2026, 10, 3)} rangeEnd={new Date(2026, 10, 5)} state={locked ? "disabled" : "idle"} />,
  ));
  const triggers = () => [button("入住"), button("离店")];
  const popup = () => document.getElementById(triggers()[0].getAttribute("aria-controls")!);
  try {
    await render(false);
    await click(triggers()[0]);
    assert.deepEqual(triggers().map(node => node.getAttribute("aria-expanded")), ["true", "true"]);
    assert.ok(popup());

    await render(true);
    await flush();
    assert.deepEqual(triggers().map(node => [node.disabled, node.getAttribute("aria-expanded")]), [[true, "false"], [true, "false"]]);
    assert.equal(popup(), null);

    await render(false);
    await flush();
    assert.deepEqual(triggers().map(node => node.getAttribute("aria-expanded")), ["false", "false"]);
    assert.equal(popup(), null);
  } finally { await env.cleanup(); }
});

test("A disabled calendarOnly Datepicker disables its month, year and navigation buttons", async () => {
  const env = setup(); const picked: Date[] = [];
  const render = (locked: boolean) => act(async () => env.root.render(<Datepicker calendarOnly locale="en" label="Day" value={new Date(2026, 10, 3)} onChange={date => picked.push(date)} state={locked ? "disabled" : "idle"} />));
  const group = () => document.querySelector('[role="group"]')!;
  try {
    await render(true);
    const buttons = [...group().querySelectorAll<HTMLButtonElement>("button")];
    assert.ok(buttons.length > 30);
    assert.deepEqual(buttons.filter(node => !node.disabled).map(node => node.getAttribute("aria-label") ?? node.textContent), [], "every action in the panel is disabled");
    await click(button("Next month"));
    assert.ok(group().textContent?.includes("November"), "the visible month does not move");

    await render(false);
    await click(button("Next month"));
    assert.ok(group().textContent?.includes("December"));
    await click(button("Dec 1, 2026"));
    assert.equal(picked.length, 1);
  } finally { await env.cleanup(); }
});

test("A disabled Transfer disables its search fields too", async () => {
  const env = setup();
  const render = (locked: boolean) => act(async () => env.root.render(
    <Fieldset legend="成员" disabled={locked}><Transfer items={FRUITS} defaultValue={["pear"]} motion="none" /></Fieldset>,
  ));
  const searches = () => [...document.querySelectorAll<HTMLInputElement>('input[type="search"]')];
  try {
    await render(true);
    assert.equal(searches().length, 2);
    assert.deepEqual(searches().map(input => input.disabled), [true, true]);
    await render(false);
    assert.deepEqual(searches().map(input => input.disabled), [false, false]);
  } finally { await env.cleanup(); }
});

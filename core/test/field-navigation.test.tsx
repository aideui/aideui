import assert from "node:assert/strict";
import { act, useState } from "react";
import { FormField, Pagination, SelectOption, TextField } from "../src";
import { click, flush, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("boundary pages keep the last page accessible and focus follows navigation", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Pages() {
    const [page, setPage] = useState(1);
    return <Pagination boundaries totalPages={52} currentPage={page} onPageChange={setPage} />;
  }
  await act(async () => env.root.render(<Pages />));
  const buttons = () => Array.from(document.querySelectorAll("button"));
  assert.deepEqual(buttons().map(b => b.textContent).filter(Boolean), ["1", "2", "3", "4", "5", "52"]);
  const next = buttons().at(-1)!;
  next.focus();
  await click(next);
  assert.equal(document.activeElement?.textContent, "2");
  await click(buttons().find(b => b.textContent === "52")!);
  assert.equal(buttons().at(-1)?.disabled, true);
  assert.equal(document.querySelector("[aria-current=page]")?.textContent, "52");
});

test("field label and count describe the underlying control", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<FormField name="name" label="Name" marker="required" count={{ current: 4, max: 40 }}>
    <TextField required defaultValue="Test" />
  </FormField>));
  const input = document.querySelector("input")!;
  assert.equal(input.labels?.[0]?.textContent, "Name*");
  assert.ok(input.getAttribute("aria-describedby")?.split(" ").some(id => document.getElementById(id)?.textContent === "4/40"));
});

test("closed select matches option labels and associates its error", async t => {
  const env = setup();
  t.after(env.cleanup);
  let value = "";
  await act(async () => env.root.render(<SelectOption label="Role" state="error" errorMessage="Choose" onChange={next => { value = next; }}
    options={[{ label: "Design", value: "one" }, { label: "Engineering", value: "two" }]} />));
  const trigger = document.querySelector<HTMLElement>("[role=combobox]")!;
  assert.equal(document.getElementById(trigger.getAttribute("aria-describedby")!)?.textContent, "Choose");
  await act(async () => trigger.focus());
  await flush();
  await press(trigger, "e");
  assert.equal(value, "two");
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
});

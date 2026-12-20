import assert from "node:assert/strict";
import { act, useState } from "react";
import { NotificationStack, NumberField, OtpInput } from "../src";
import { click, flush, press, setup, type } from "./helpers/dom";
import { test } from "./helpers/test";

test("stack exposes only the front notice and moves focus on dismissal", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo() {
    const [items, setItems] = useState(["A","B"].map(id => ({ id, title: id, description: id + " body" })));
    return <NotificationStack motion="none" items={items} onDismiss={id => setItems(items.filter(i => i.id !== id))} empty="Done" />;
  }
  await act(async () => env.root.render(<Demo />));
  assert.doesNotMatch(document.body.textContent!, /B body/);
  await click(document.querySelector("button")!);
  assert.equal(document.activeElement?.getAttribute("aria-label"), "关闭 B");
  await click(document.querySelector("button")!);
  assert.equal(document.activeElement?.textContent, "Done");
});

test("Page keys use large steps, preserve decimal precision and stop at the bounds", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<NumberField defaultValue={0.7} controls="end" step={0.1} largeStep={0.5} min={0} max={1.5} />));
  const input = document.querySelector<HTMLInputElement>("input:not([type=hidden])")!;
  for (const [key, value] of [["PageUp","1.2"],["PageUp","1.5"],["PageDown","1"],["ArrowDown","0.9"],["Home","0"],["PageDown","0"]]) {
    await press(input, key);
    assert.equal(input.value, value, key);
  }
});

test("compact OTP exposes autofill and verifies without mounting the egg animation", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<OtpInput variant="compact" clearOnError={false} motion="none" verify={code => code === "123456"} />));
  const input = document.querySelector<HTMLInputElement>(".forge-otp__field")!;
  assert.equal(input.autocomplete, "one-time-code");
  assert.equal(document.querySelectorAll(".forge-otp__square").length, 6);
  assert.equal(document.querySelector(".forge-otp__egg"), null);
  await type(input, "123456");
  await flush();
  assert.equal(document.querySelector(".forge-otp")?.getAttribute("data-status"), "ok");
  assert.equal(document.querySelector("[role=status]")?.textContent, "验证成功");
});

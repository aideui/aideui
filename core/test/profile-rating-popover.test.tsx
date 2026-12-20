import assert from "node:assert/strict";
import { act, useState } from "react";
import { DropdownMenu, ProfileMenu, RatingStars, RatingThumbs, Popover, Button } from "../src";
import { click, flush, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("profile items select and completed setup hides the next step", async t => {
  const env = setup();
  t.after(env.cleanup);
  let selected = false;
  function Demo() {
    const [completed, set] = useState(3);
    return <ProfileMenu name="Lena" email="lena@example.com"
      items={[{ label: "Settings", onSelect: () => { selected = true; } }]}
      setup={{ total: 5, completed, next: { label: "Add photo", onSelect: () => set(6) } }} />;
  }
  await act(async () => env.root.render(<Demo />));
  const progress = document.querySelector("[role=progressbar]")!;
  assert.equal(progress.getAttribute("aria-valuenow"), "3");
  await click(document.querySelector("button")!);
  assert.ok(selected);
  await click(document.querySelectorAll("button")[1]);
  assert.equal(progress.getAttribute("aria-valuenow"), "5");
  assert.equal(document.querySelectorAll("button").length, 1);
});

test("stars clip fractional ratings, clear on repeat only when enabled and reset preview on key input", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo({ clearable = false }) {
    const [value, set] = useState(3);
    return <><RatingStars value={4.5} showValue={false} locale="en" />
      <RatingStars value={value} onChange={set} clearable={clearable} /></>;
  }
  await act(async () => env.root.render(<Demo />));
  assert.ok(document.querySelector('[aria-label="4.5 of 5 stars"] [style*="50%"]'));
  const slider = document.querySelector("[role=slider]")!;
  const stars = slider.querySelectorAll(".forge-rating-star");
  await click(stars[2]);
  assert.equal(slider.getAttribute("aria-valuenow"), "3");
  await act(async () => env.root.render(<Demo clearable />));
  await click(stars[2]);
  assert.equal(slider.getAttribute("aria-valuenow"), "0");
  await act(async () => { stars[4].dispatchEvent(new MouseEvent("pointerover", { bubbles: true })); });
  assert.equal(slider.querySelectorAll("[data-filled=true]").length, 5);
  await press(slider, "ArrowRight");
  assert.equal(slider.querySelectorAll("[data-filled=true]").length, 1);
});

test("thumbs keep one tab stop and let the selected choice toggle off", async t => {
  const env = setup();
  t.after(env.cleanup);
  function Demo() {
    const [vote, set] = useState<"up" | "down" | null>(null);
    return <RatingThumbs value={vote} onChange={set} />;
  }
  await act(async () => env.root.render(<Demo />));
  const [up, down] = document.querySelectorAll("button");
  await press(up, "ArrowRight");
  assert.equal(document.activeElement, down);
  assert.equal(down.getAttribute("aria-pressed"), "true");
  await click(down);
  assert.equal(down.getAttribute("aria-pressed"), "false");
  assert.deepEqual([up.tabIndex, down.tabIndex], [-1, 0]);
});

test("Escape closes the schedule popover and returns keyboard focus", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<Popover motion="none" title="Schedule" trigger={<Button>Weekly</Button>}><button>Cancel</button></Popover>));
  const trigger = document.querySelector("button")!;
  await act(async () => trigger.focus());
  await click(trigger);
  await flush();
  const cancel = document.querySelector<HTMLButtonElement>("[role=dialog] button")!;
  await act(async () => cancel.focus());
  await press(cancel, "Escape");
  await flush();
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  assert.equal(document.activeElement === trigger, true);
});

test("avatar trigger exposes profile navigation without activating actions", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<ProfileMenu motion="none" name="Lena" email="lena@example.com"
    trigger={<button>Account</button>} items={["Settings", "Docs", "Apps"].map(label => ({ label, onSelect: () => assert.fail("unexpected action") }))} />));
  const trigger = document.querySelector("button")!;
  await click(trigger);
  const buttons = document.querySelectorAll<HTMLButtonElement>("[role=dialog] button");
  await press(buttons[0], "ArrowUp");
  assert.equal(document.activeElement?.textContent, "Apps");
  await press(buttons[2], "ArrowDown");
  assert.equal(document.activeElement?.textContent, "Settings");
  await press(buttons[0], "End");
  assert.equal(document.activeElement?.textContent, "Apps");
  await press(buttons[2], "Escape");
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
});

test("nested menu consumes Escape before the surrounding popover", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<Popover motion="none" title="Schedule" trigger={<button>Weekly</button>}>
    <DropdownMenu motion="none" trigger={<button>Frequency</button>} items={[{ label: "Daily" }]} />
  </Popover>));
  const trigger = document.querySelector("button")!;
  await click(trigger);
  const nested = document.querySelector("[role=dialog] button")!;
  await click(nested);
  await press(document.querySelector("[role=menuitem]")!, "Escape");
  assert.equal(nested.getAttribute("aria-expanded"), "false");
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  await press(nested, "Escape");
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
});

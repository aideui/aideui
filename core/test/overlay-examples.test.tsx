import assert from "node:assert/strict";
import { act } from "react";
import { DropdownMenu, EmptyState, Modal } from "../src";
import { click, flush, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("mobile sheet and framed empty state are opt-in", async t => {
  const env = setup();
  t.after(env.cleanup);
  const render = async (enabled: boolean) => {
    await act(async () => env.root.render(<Modal title="Edit" open onOpenChange={() => {}} mobileSheet={enabled} motion="none">
      <EmptyState title="No tasks" framed={enabled} action={<button>Create</button>} />
    </Modal>));
    await flush();
    const popup = document.querySelector('[role="dialog"]')!;
    assert.equal(popup.classList.contains("forge-modal-sheet"), enabled);
    assert.equal(popup.querySelector("p")!.parentElement!.classList.contains("border"), enabled);
    assert.match(popup.textContent!, /Create/);
  };
  await render(true);
  await render(false);
});

test("dropdown highlight follows typeahead and honors disabled motion", async t => {
  const env = setup();
  t.after(env.cleanup);
  await act(async () => env.root.render(<DropdownMenu glide motion="none" trigger={<button>Runs</button>}
    items={[{label:"Duplicate"},{label:"Move"},{label:"Remove",danger:true}]} />));
  await click(document.querySelector("button")!);
  const menu = document.querySelector<HTMLElement>('[role="menu"]')!;
  await press(menu, "m");
  assert.equal(menu.querySelector("[data-highlighted]")?.textContent, "Move");
  const marker = menu.querySelector<HTMLElement>(":scope > span[aria-hidden]")!;
  assert.equal(marker.hidden, false);
  assert.equal(marker.style.transitionDuration, "0ms");
  await press(document.activeElement!, "ArrowDown");
  assert.equal(menu.querySelector("[data-highlighted]")?.textContent, "Remove");
});

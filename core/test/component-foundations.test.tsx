import assert from "node:assert/strict";
import { act } from "react";
import { Avatar, AvatarGroup, Button, Label, NotificationBadge } from "../src";
import { click, setup } from "./helpers/dom";
import { test } from "./helpers/test";

test("avatar falls back to an agent mark, then initials if the mark is invalid", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  await act(async () => root.render(<Avatar alt="Agent" src="/missing.png" mark="101111101" status="busy" shape="square" />));
  const image = document.querySelector("img")!;
  assert.ok(image.classList.contains("rounded-lg"));
  await act(async () => { image.dispatchEvent(new window.Event("error")); });
  assert.equal(document.querySelectorAll('[aria-label="Agent"] .bg-current').length, 7);
  assert.ok(document.querySelector(".bg-fg-red"));
  await act(async () => root.render(<Avatar initials="AG" mark="000000000" online />));
  assert.ok(document.querySelector(".bg-fg-green-500"));
  assert.equal(document.body.textContent, "AG");
});

test("avatar groups count hidden and unloaded members without counting null children", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  const members = [<span key="a">A</span>, null, <span key="b">B</span>];
  await act(async () => root.render(<AvatarGroup max={1} overflowCount={98}>{members}</AvatarGroup>));
  assert.equal(document.body.textContent, "A+99");
  await act(async () => root.render(<AvatarGroup max={0} overflowCount={98}>{members}</AvatarGroup>));
  assert.equal(document.querySelector('[aria-hidden="true"]')?.textContent, "99+");
  assert.equal(document.querySelector(".sr-only")?.textContent, "+100");
  await act(async () => root.render(<AvatarGroup>{members}</AvatarGroup>));
  assert.equal(document.body.textContent, "AB");
});

test("badges limit numeric counts only and keep the accessible value", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  await act(async () => root.render(<>
    <NotificationBadge max={99}>{126}</NotificationBadge>
    <NotificationBadge max={99}>{99}</NotificationBadge>
    <NotificationBadge max={99}>126</NotificationBadge>
    <Label dot="live" variant="soft">Live</Label>
  </>));
  assert.equal(document.querySelector(".sr-only")?.textContent, "126");
  assert.equal(document.querySelector('[aria-hidden="true"]')?.textContent, "99+");
  assert.equal(document.querySelectorAll(".sr-only").length, 1);
  assert.ok(document.querySelector('[class*="animate-ping"]'));
});

test("ghost action blocks repeated submissions until loading finishes", async t => {
  const { root, cleanup } = setup();
  t.after(cleanup);
  let clicks = 0;
  for (const busy of [true, false]) {
    await act(async () => root.render(<Button variant="ghost" onClick={() => clicks++} loading={busy}>Save</Button>));
    const button = document.querySelector("button")!;
    assert.ok(button.classList.contains("bg-transparent"));
    assert.equal(button.hasAttribute("aria-busy"), busy);
    await click(button);
    assert.equal(clicks, busy ? 0 : 1);
  }
});

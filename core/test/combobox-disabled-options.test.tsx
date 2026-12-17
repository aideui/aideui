import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act, type ReactNode } from "react";
import { Combobox } from "../src/components/ui/forms/combobox";
import { agentControls } from "../src/lib/agent-control";
import { DisabledScope } from "../src/internal/disabled-scope";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

const options = [
  { value: "a", label: "Alpha" },
  { value: "locked", label: "Locked", disabled: true },
  { value: "b", label: "Beta" },
];

async function setup() {
  const dom = new JSDOM('<div id="root"></div>', { url: "http://localhost", pretendToBeVisual: true });
  Object.defineProperty(dom.window, "matchMedia", { value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
  dom.window.HTMLElement.prototype.animate = function () { return { cancel() {} } as unknown as Animation; };
  dom.window.HTMLElement.prototype.scrollIntoView = function () {};
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true, window: dom.window, document: dom.window.document,
    HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, Element: dom.window.Element,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
  });
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(document.getElementById("root")!);
  return {
    dom,
    render: (node: ReactNode) => act(async () => root.render(node)),
    key: (target: Element, key: string) => act(async () => {
      target.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    }),
    close: async () => { await act(async () => root.unmount()); dom.window.close(); },
  };
}
const click = (element: HTMLElement) => act(async () => element.click());
const remove = (label: string) => document.querySelector<HTMLButtonElement>(`[aria-label="移除 ${label}"]`)!;
const input = () => document.querySelector<HTMLInputElement>("input")!;

test("multiple Combobox keeps locked selections while enabled chips remain removable", async () => {
  const env = await setup();
  const calls: string[][] = [];
  try {
    await env.render(<Combobox multiple options={options} defaultValue={["a", "locked"]} onChange={value => calls.push(value)} />);
    assert.equal(remove("Locked").getAttribute("aria-disabled"), "true");
    await click(remove("Locked"));
    assert.equal(calls.length, 0, "locked chip click is a no-op");
    assert.ok(remove("Locked"));
    await click(remove("Alpha"));
    assert.deepEqual(calls, [["locked"]]);
    assert.equal(document.querySelector('[aria-label="移除 Alpha"]'), null);
  } finally { await env.close(); }
});

test("Backspace never removes a locked selection and removes an enabled last chip", async () => {
  const env = await setup();
  const calls: string[][] = [];
  try {
    await env.render(<Combobox multiple options={options} defaultValue={["a", "locked"]} onChange={(value: string[]) => calls.push(value)} />);
    await act(async () => input().focus());
    await env.key(input(), "Backspace");
    assert.equal(calls.length, 0, "Backspace on a locked last chip is a no-op");
    assert.ok(remove("Locked"));
    await env.render(<Combobox key="enabled" multiple options={options} defaultValue={["locked", "b"]} onChange={(value: string[]) => calls.push(value)} />);
    await act(async () => input().focus());
    await env.key(input(), "Backspace");
    assert.deepEqual(calls, [["locked"]]);
    assert.ok(remove("Locked"));
  } finally { await env.close(); }
});

test("controlled multiple Combobox ignores locked removal and a disabled parent blocks chip removal", async () => {
  const env = await setup();
  const calls: string[][] = [];
  try {
    await env.render(<Combobox multiple options={options} value={["locked", "b"]} onChange={(value: string[]) => calls.push(value)} />);
    await click(remove("Locked"));
    assert.equal(calls.length, 0);
    await env.render(
      <DisabledScope disabled>
        <Combobox multiple options={options} value={["a", "b"]} onChange={(value: string[]) => calls.push(value)} />
      </DisabledScope>,
    );
    const chip = remove("Alpha");
    if (chip) await click(chip);
    await env.key(input(), "Backspace");
    assert.equal(calls.length, 0, "disabled parent blocks chip removal and Backspace");
  } finally { await env.close(); }
});

test("single Combobox clear respects a disabled parent", async () => {
  const env = await setup();
  const calls: (string | null)[] = [];
  try {
    await env.render(
      <DisabledScope disabled>
        <Combobox options={options} value="a" onChange={value => calls.push(value)} />
      </DisabledScope>,
    );
    const clear = document.querySelector<HTMLButtonElement>('[aria-label="清除"]');
    if (clear) await click(clear);
    assert.deepEqual(calls, []);
  } finally { await env.close(); }
});

test("multiple Combobox preserves the agent's requested order for editable selections", async () => {
  const env = await setup();
  const calls: string[][] = [];
  try {
    await env.render(<Combobox multiple options={options} defaultValue={["a", "b"]} onChange={value => calls.push(value)} />);
    const control = agentControls().find(entry => entry.control.kind === "multiselect")?.control;
    assert.ok(control && control.kind === "multiselect");
    await act(async () => control.set(["b", "a"]));
    assert.deepEqual(calls, [["b", "a"]]);
  } finally { await env.close(); }
});

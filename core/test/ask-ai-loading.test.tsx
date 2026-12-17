import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { JSDOM } from "jsdom";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";

const nodeProtocol = "node:";
// Dynamic built-in name keeps the test bundle compatible with tsup's CJS output.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${nodeProtocol}test`);

import { AskAi } from "../src/components/ui/ask-ai";
import { PageHeader } from "../src/components/ui/page-header";
import { AGENT_ENTRY_CLASS } from "../src/components/ui/agent/agent-panel";
import { ASK_AI_ENTRY_CLASS } from "../src/internal/agent-panel-shell";
import { setAskAiPanelImporter, type AskAiPanelComponent } from "../src/internal/ask-ai-entry";
import { AskAiPanel } from "../src/internal/ask-ai-panel";

function installDom() {
  const dom = new JSDOM(
    "<!doctype html><html><body><div id=\"root\"></div></body></html>",
    { url: "http://localhost/" },
  );
  Object.assign(globalThis, {
    IS_REACT_ACT_ENVIRONMENT: true,
    self: dom.window,
    window: dom.window,
    document: dom.window.document,
    HTMLElement: dom.window.HTMLElement,
    Event: dom.window.Event,
    MouseEvent: dom.window.MouseEvent,
    KeyboardEvent: dom.window.KeyboardEvent,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    matchMedia: (query: string) => ({ matches: query.includes("reduce"), addEventListener() {}, removeEventListener() {} }),
  });
  Object.assign(dom.window, { matchMedia: globalThis.matchMedia });
  Object.assign(dom.window.HTMLElement.prototype, { attachEvent: () => undefined, detachEvent: () => undefined, scrollTo: () => undefined });
  return dom;
}

function deferred() {
  let resolvePanel!: (panel: AskAiPanelComponent) => void;
  let rejectPanel!: (error: Error) => void;
  const promise = new Promise<AskAiPanelComponent>((ok, fail) => { resolvePanel = ok; rejectPanel = fail; });
  return { promise, resolve: () => resolvePanel(AskAiPanel), reject: () => rejectPanel(new Error("offline")) };
}

const panel = () => document.querySelector<HTMLElement>('[data-forge-agent="panel"]');
const pending = () => document.querySelector<HTMLElement>('[data-forge-agent="pending"]');
const trigger = () => document.querySelector<HTMLButtonElement>('button[aria-label="AideUI Agent"]')!;

// Static, runtime imports reachable from a source file (type-only imports and import() are skipped).
function staticGraph(entry: string) {
  const seen = new Set<string>();
  const bare = new Set<string>();
  const pattern = /(?:^|\n)\s*(?:import|export)\s+(type\s+)?(?:[^;'"]*?\sfrom\s+)?["']([^"']+)["']/g;
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const [, typeOnly, specifier] of readFileSync(file, "utf8").matchAll(pattern)) {
      if (typeOnly) continue;
      if (!specifier.startsWith(".")) { bare.add(specifier); continue; }
      const base = resolve(dirname(file), specifier);
      const target = [".tsx", ".ts", "/index.tsx", "/index.ts"].map((suffix) => base + suffix).find(existsSync);
      if (target) visit(target);
    }
  };
  visit(resolve(process.cwd(), entry));
  return { files: [...seen].map((file) => file.slice(resolve(process.cwd(), "src").length + 1)), bare: [...bare] };
}

test("PageHeader, AppLayout and the AskAi entry import no panel or markdown code", () => {
  for (const entry of ["src/components/ui/ask-ai.tsx", "src/components/ui/page-header.tsx", "src/components/layouts/app-layout.tsx"]) {
    const { files, bare } = staticGraph(entry);
    assert.ok(files.includes("components/ui/ask-ai.tsx"), `${entry} reaches AskAi`);
    assert.equal(bare.includes("streamdown"), false, `${entry} imports streamdown`);
    assert.deepEqual(files.filter((file) => file.startsWith("components/ui/agent/") || file === "internal/ask-ai-panel.tsx"), [], `${entry} files`);
  }
  // Both launchers use the same lightweight shell.
  assert.equal(ASK_AI_ENTRY_CLASS, AGENT_ENTRY_CLASS);
});

test("The entry renders on the server and the panel loads on first open with status feedback", async () => {
  let calls = 0;
  const load = deferred();
  setAskAiPanelImporter(() => { calls++; return load.promise; });
  const askAi = { onSend: () => "回复" };
  const html = renderToStaticMarkup(createElement(PageHeader, { variant: "title", title: "Projects", askAi }));
  assert.match(html, /aria-label="AideUI Agent"/);
  assert.doesNotMatch(html, /data-forge-agent/);

  const dom = installDom();
  const root = createRoot(document.querySelector("#root")!);
  try {
    await act(async () => root.render(createElement("div", { "data-accent": "purple" }, createElement(AskAi, askAi))));
    assert.equal(calls, 0, "nothing loads before the entry is used");
    assert.ok(trigger().querySelector("svg"));

    await act(async () => trigger().click());
    assert.equal(calls, 1);
    assert.equal(panel(), null);
    assert.equal(trigger().getAttribute("aria-expanded"), "true");
    assert.equal(trigger().getAttribute("aria-busy"), "true");
    assert.equal(pending()?.getAttribute("aria-label"), "AideUI Agent");
    assert.match(pending()!.querySelector('[role="status"]')?.textContent ?? "", /正在加载/);

    await act(async () => load.resolve());
    assert.equal(pending(), null);
    assert.ok(panel()!.contains(document.activeElement));
    assert.equal(trigger().hasAttribute("aria-busy"), false);
    assert.equal(panel()!.closest("[data-accent]")?.getAttribute("data-accent"), "purple");

    await act(async () => panel()!.querySelector<HTMLButtonElement>('[aria-label="关闭"]')!.click());
    assert.equal(panel(), null);
    assert.equal(document.activeElement, trigger(), "focus returns to the entry");
    await act(async () => trigger().click());
    assert.ok(panel());
    assert.equal(calls, 1, "the panel loads once");
  } finally {
    await act(async () => root.unmount());
    setAskAiPanelImporter();
    dom.window.close();
  }
});

test("A failed load shows an alert, keeps focus while retrying and closes with Escape", async () => {
  let calls = 0;
  const retry = deferred();
  setAskAiPanelImporter(() => {
    calls++;
    if (calls === 1) return Promise.reject(new Error("offline"));
    if (calls === 2) return retry.promise;
    return Promise.resolve(AskAiPanel);
  });
  const dom = installDom();
  const root = createRoot(document.querySelector("#root")!);
  try {
    await act(async () => root.render(createElement(AskAi, { onSend: () => "回复" })));
    await act(async () => trigger().click());
    assert.ok(pending()!.querySelector('[role="alert"]'));
    assert.equal(trigger().hasAttribute("aria-busy"), false);

    const retryButton = [...pending()!.querySelectorAll("button")].find((item) => item.textContent === "重试")!;
    retryButton.focus();
    await act(async () => retryButton.click());
    assert.equal(calls, 2);
    assert.equal(retryButton.textContent, "正在重试…");
    assert.equal(retryButton.getAttribute("aria-disabled"), "true");
    assert.equal(document.activeElement, retryButton);
    await act(async () => retryButton.click());
    assert.equal(calls, 2, "no second request while retrying");

    await act(async () => retry.reject());
    assert.equal(retryButton.textContent, "重试");
    assert.ok(pending()!.querySelector('[role="alert"]'));

    await act(async () => retryButton.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    assert.equal(pending(), null);
    assert.equal(trigger().getAttribute("aria-expanded"), "false");
    assert.equal(document.activeElement, trigger(), "focus returns to the entry");

    await act(async () => trigger().click());
    assert.ok(panel(), "reopening after a failure loads again");
    assert.equal(calls, 3);
  } finally {
    await act(async () => root.unmount());
    setAskAiPanelImporter();
    dom.window.close();
  }
});

test("closing during the first load does not mount a late panel or steal focus", async () => {
  const load = deferred();
  setAskAiPanelImporter(() => load.promise);
  const dom = installDom();
  const root = createRoot(document.querySelector("#root")!);
  try {
    await act(async () => root.render(<AskAi onSend={() => "回复"} />));
    await act(async () => trigger().click());
    const close = pending()!.querySelector<HTMLButtonElement>('[aria-label="关闭"]')!;
    assert.equal(document.activeElement, close);
    await act(async () => close.click());
    await act(async () => load.resolve());
    assert.equal(panel(), null);
    assert.equal(pending(), null);
    assert.equal(document.activeElement, trigger());
    await act(async () => trigger().click());
    assert.ok(panel()!.contains(document.activeElement));
    await act(async () => document.activeElement!.dispatchEvent(new dom.window.KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    assert.equal(panel(), null);
    assert.equal(document.activeElement, trigger());
  } finally {
    await act(async () => root.unmount());
    setAskAiPanelImporter();
    dom.window.close();
  }
});

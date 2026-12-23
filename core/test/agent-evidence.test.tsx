import assert from "node:assert/strict";
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { SourceMap } from "../src/components/ui/agent/source-map";
import { StatCard } from "../src/components/ui/stat-card";
import { ToastProvider, useToast, type ToastApi } from "../src/components/ui/toast";
import { setup } from "./helpers/dom";

const protocol = "node:";
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { test } = require(`${protocol}test`);

test("source fields require exact unambiguous evidence and retain zero", () => {
  const html = renderToStaticMarkup(<SourceMap title="账单" text="A0 A0" fields={[
    { id: "a", type: "number", quote: "0", value: 0, offset: 1 },
    { id: "b", type: "string", quote: "A0", value: "ambiguous" },
    { id: "c", type: "string", quote: "x", value: "invented" },
    { id: "d", type: "string", quote: "A0", offset: 0, value: "code" },
  ]} />);
  assert.match(html, /已定位 2\/4/);
  assert.match(html, />0<\/span>/);
  assert.doesNotMatch(html, /ambiguous|invented/);
});

test("lower latency keeps the downward arrow with favorable coloring and links to detail", () => {
  const html = renderToStaticMarkup(<StatCard title="延迟" value={1} trend="6%" trendDirection="down" lowerIsBetter chart={<svg />} href="#latency" />);
  assert.match(html, /text-fg-green-500/);
  assert.match(html, /href="#latency"/);
});

test("promise toasts update one notification and forward the result", async () => {
  const env = setup();
  const legacy: ToastApi = { toast: () => "id", dismiss: () => {}, update: () => {} };
  assert.equal(legacy.toast({ title: "ok" }), "id");
  let api: ReturnType<typeof useToast>;
  function Probe() { api = useToast(); return null; }
  try {
    await act(async () => env.root.render(<ToastProvider stacked><Probe /></ToastProvider>));
    const messages = { loading: { title: "上传" }, success: { title: "完成", duration: 0 }, error: { title: "失败" } };
    let finish!: (n: number) => void;
    let result!: Promise<number>;
    await act(async () => { result = api.promise(new Promise<number>(r => { finish = r; }), messages); });
    const node = document.querySelector("[data-toast-id]");
    assert.match(node!.textContent!, /上传/);
    await act(async () => { finish(42); assert.equal(await result, 42); });
    assert.equal(document.querySelector("[data-toast-id]"), node);
    assert.match(node!.textContent!, /完成/);
    await act(async () => { await assert.rejects(api.promise(Promise.reject(new Error("offline")), messages), /offline/); });
    assert.match(document.body.textContent!, /失败/);
  } finally { await env.cleanup(); }
});

test("inline toasts stay local, stack newest first and leave the global portal intact", async () => {
  const env = setup();
  let local!: ToastApi;
  let global!: ToastApi;
  let undo = 0;
  function Probe({ inline }: { inline: boolean }) {
    const api = useToast();
    if (inline) local = api;
    else global = api;
    return null;
  }
  try {
    await act(async () => env.root.render(<>
      <section><ToastProvider inline stacked motion="none"><Probe inline /></ToastProvider></section>
      <ToastProvider motion="none"><Probe inline={false} /></ToastProvider>
    </>));
    await act(async () => {
      global.toast({ title: "全局", duration: 0 });
      local.toast({ title: "草稿已保存", description: "报告", duration: 9000 });
      local.toast({ title: "文件已删除", duration: 0, action: { label: "撤销", onClick: () => { undo++; } } });
    });
    const region = document.querySelector("section [role=region]")!;
    assert.ok(region.hasAttribute("data-stacked"));
    assert.equal(region.querySelectorAll("[data-toast-id]").length, 2);
    assert.match(region.querySelector("[data-toast-id]")!.textContent!, /文件已删除/);
    assert.doesNotMatch(region.textContent!, /全局/);
    assert.match(document.querySelector(".forge-toast-list.fixed")!.textContent!, /全局/);
    const action = [...region.querySelectorAll("button")].find(item => item.textContent === "撤销")!;
    await act(async () => action.click());
    assert.equal(undo, 1);
    assert.equal(region.querySelectorAll("[data-toast-id]:not([data-ending-style])").length, 1);
  } finally { await env.cleanup(); }
});

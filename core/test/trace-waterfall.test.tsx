import assert from "node:assert/strict";
import { act } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TraceWaterfall, type TraceSpan } from "../src/components/ui/agent/agent-observe";
import { click, press, setup } from "./helpers/dom";
import { test } from "./helpers/test";

const spans: TraceSpan[] = [
  { id: "main", name: "任务编排", kind: "agent", start: 0, duration: 82000 },
  { id: "group", name: "调研", kind: "agent", depth: 1, start: 8000, duration: 30000 },
  { id: "a", name: "检索", kind: "tool", depth: 2, start: 9000, duration: 7000, cost: .05, status: "error" },
  { id: "b", name: "汇总", kind: "llm", depth: 2, start: 19000, duration: 11000, tokens: 99700, cost: .44 },
  { id: "c", name: "发送通知", kind: "tool", depth: 1, start: 81000, duration: 900 },
];

test("TraceWaterfall keeps full totals, segments and keyboard navigation across nested folds", async t => {
  const env = setup();
  t.after(env.cleanup);
  const picked: string[] = [];
  await act(async () => env.root.render(<TraceWaterfall title="发布计划" spans={spans} defaultCollapsed={["group"]} onSelect={id => picked.push(id)} />));
  const rows = () => document.querySelectorAll<HTMLButtonElement>("[data-trace-row]");
  assert.equal(rows().length, 3);
  assert.match(rows()[1].textContent!, /调研.*\+2.*\$0.49/);
  assert.match(document.body.textContent!, /1 分 22 秒.*\$0.49.*99.7K.*模型调用1.*工具调用2.*错误1/);
  await press(rows()[1], "ArrowRight");
  assert.equal(rows().length, 5);
  assert.match(rows()[2].ariaLabel!, /检索.*失败/);
  await press(rows()[1], "End");
  assert.equal(document.activeElement, rows()[4]);
  await click(rows()[4]);
  assert.deepEqual(picked, ["c"]);
  await press(rows()[0], "ArrowLeft");
  assert.equal(rows().length, 1);
  assert.match(rows()[0].textContent!, /\+4.*\$0.49/);
  await press(rows()[0], "ArrowRight");
  assert.equal(rows().length, 5);
});

test("TraceWaterfall keeps read-only spans disabled and distinguishes unfinished calls", () => {
  const html = renderToStaticMarkup(<TraceWaterfall locale="en" now={5000} windowMs={2000} spans={[
    { id: "live", name: "Draft", kind: "llm", start: 2000, detail: "Orion" },
  ]} />);
  assert.match(html, /Live/);
  assert.match(html, /data-trace-row="true" disabled/);
  assert.match(html, /Draft.*Orion.*3.0s/);
  assert.match(html, /type="range"/);
});

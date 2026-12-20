"use client";
import { NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, TrendChart, cn } from "@aideui/core";
import { AgentScreen } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

const patches = [
  ["直接输出业务结论", "每条结论附上来源页码", "引用来源"],
  ["按原文保留数字", "金额统一换算为万元，并保留原始单位", "金额单位"],
  ["自行补充缺失值", "缺失信息明确标注待核实", "缺失处理"],
];
const projects = ["青山科技", "松谷医疗", "星澜能源", "云海智能", "远山材料"];
const cases = projects.flatMap((name, p) =>
  ["收入来源", "融资金额", "缺失成本", "项目阶段", "客户数量"].map((field, i) => ({
    name,
    field,
    expected: [
      "第 " + (p + 2) + " 页",
      320 + p * 80 + " 万元",
      "待核实",
      ["初筛", "立项", "尽调", "投决", "投后"][p],
      p + 3 + " 家",
    ][i],
    issue: i < 3 && p < 2 ? i : -1,
    latency: 680 + ((p * 331 + i * 163) % 1100),
  })),
);
const baseline = [69, 71, 72, 70, 74, 76, 75, 76];
function evaluate(i: number, choices: number[]) {
  const t = cases[i];
  const pass = t.issue === -1 || choices[t.issue] === 1;
  return {
    pass,
    actual: pass ? t.expected : ["未注明来源", String(parseInt(t.expected) * 10000), "0 万元"][t.issue],
    ms: t.latency + choices.filter((c) => c === 1).length * 28,
  };
}
const original = [0, 0, 0];
export default function Evals() {
  const mobile = useTemplateMobile();
  const [selection, select] = useState<number | null>(),
    [changes, update] = useState(original),
    [applied, apply] = useState(original);
  const [cursor, advance] = useState<number>(),
    [results, set] = useState(() => cases.map((_, i) => evaluate(i, original)));
  const [retries, retry] = useState<Record<number, number>>({});
  const [versions, save] = useState(baseline),
    [filter, choose] = useState("全部");
  const id = selection === undefined && !mobile ? 0 : selection;
  const current = id != null ? cases[id] : undefined;
  const running = cursor !== undefined;
  const completed = results.slice(0, cursor ?? cases.length);
  const passed = completed.filter((r) => r.pass).length,
    rate = completed.length ? Math.round((100 * passed) / completed.length) : 0;
  const changed = changes.some((c, i) => (c === 1) !== (applied[i] === 1));
  useEffect(() => {
    if (cursor === undefined) return;
    const timer = window.setTimeout(() => {
      const next = results.map((r, i) => (cursor === i ? evaluate(i, applied) : r));
      set(next);
      if (cursor === cases.length - 1) {
        advance(undefined);
        save((prev) => [...prev, Math.round((100 * next.filter((r) => r.pass).length) / next.length)]);
      } else advance(cursor + 1);
    }, 340);
    return () => window.clearTimeout(timer);
  }, [cursor, applied, results]);
  function run() {
    retry({});
    apply([...changes]);
    advance(0);
    choose("全部");
    select(null);
  }
  function state(i: number) {
    return cursor !== undefined && i >= cursor
      ? i === cursor
        ? "评测中"
        : "等待"
      : results[i].pass
        ? "通过"
        : "未通过";
  }
  const visible = cases.map((_, i) => i).filter((i) => filter === "全部" || state(i) === filter);
  return (
    <AgentScreen
      slug="evals"
      tools={
        <>
          <output>{running ? "正在评测 " + (cursor + 1) + " / 25" : "版本 v" + versions.length}</output>
          <Button disabled={running} size="sm" onClick={run}>
            运行评测
          </Button>
        </>
      }
      detailLabel="用例详情"
      onClose={current ? () => select(null) : undefined}
      detail={
        current &&
        id != null && (
          <div className="space-y-4 leading-6">
            <h3 className="font-semibold">
              {current.name} · {current.field}
            </h3>
            <p>期望 · {current.expected}</p>
            <p>{state(id)}</p>
            {id < completed.length && (
              <>
                <p>结果 · {results[id].actual}</p>
                <p>耗时 · {results[id].ms} ms</p>
                {!results[id].pass && <p>建议检查 · {patches[current.issue][2]}</p>}
              </>
            )}
            <Button
              size="sm"
              disabled={running || changed}
              onClick={() => {
                set(results.map((r, i) => (i === id ? evaluate(i, applied) : r)));
                retry({ ...retries, [id]: (retries[id] ?? 0) + 1 });
              }}
            >
              重跑此用例
            </Button>
            {retries[id] && (
              <p role="status">
                已重跑 {retries[id]} 次 · {state(id)}
              </p>
            )}
            {changed && <p className="text-xs text-fg-grey-600">请先运行整组评测以应用新提示词。</p>}
          </div>
        )
      }
    >
      <div className="space-y-5 p-4">
        <h2 className="font-semibold">尽调摘要 · 本地样本评测</h2>
        <div className="grid grid-cols-2 gap-3 @[610px]:grid-cols-4">
          {[
            ["通过率", completed.length ? rate + "%" : "—"],
            ["通过用例", passed + " / " + completed.length],
            [
              "平均耗时",
              completed.length
                ? (completed.reduce((n, r) => n + r.ms, 0) / completed.length / 1000).toFixed(2) + " 秒"
                : "—",
            ],
            ["模拟费用", "¥" + (completed.length * 0.06).toFixed(2)],
          ].map(([label, value]) => (
            <div key={label} className="border-t border-fg-grey-100 pt-3">
              <p className="text-xs text-fg-grey-600">{label}</p>
              <strong className="text-lg" data-metric={label}>
                {value}
              </strong>
            </div>
          ))}
        </div>
        <div className="grid gap-4 @[700px]:grid-cols-2">
          <div className="min-w-0">
            <h3 className="mb-2 font-medium">历史通过率（%）</h3>
            <TrendChart
              label="版本通过率"
              points={versions.map((value, i) => ({ label: "v" + (i + 1), value }))}
            />
          </div>
          <div className="space-y-3 text-xs">
            <h3 className="text-sm font-medium">审阅提示词改动</h3>
            {patches.map(([from, to, label], i) => (
              <div key={label} className="flex flex-wrap items-center gap-2 border-b border-fg-grey-100 pb-2">
                <div className="min-w-36 flex-1 leading-5">
                  <del className="block text-fg-grey-600">{from}</del>
                  <span>{to}</span>
                </div>
                {[1, -1].map((n) => (
                  <Button variant="unstyled"
                    key={n}
                    type="button"
                    disabled={running}
                    aria-label={(n === 1 ? "接受" : "拒绝") + label}
                    aria-pressed={changes[i] === n}
                    className="cursor-pointer rounded-md p-2 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-blue"
                    onClick={() => update(changes.map((v, j) => (i === j ? n : v)))}
                  >
                    {n === 1 ? "接受" : "拒绝"}
                  </Button>
                ))}
              </div>
            ))}
            <p>{changed ? "运行评测后应用已接受的改动" : "待审阅或拒绝的改动不应用"}</p>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <h3 className="font-medium">测试用例 · {visible.length}</h3>
          <NativeSelect
            className="rounded-lg bg-fg-grey-50 p-2"
            value={filter}
            aria-label="用例状态"
            onChange={(e) => {
              choose(e.target.value);
              select(null);
            }}
          >
            {["全部", "通过", "未通过"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
        </div>
        <div className="max-h-96 overflow-auto">
          <NativeTable caption="评估结果" className="w-full min-w-[550px] text-left text-xs">
            <thead className="sticky top-0 bg-background">
              <tr>
                {["输入", "期望", "结果", "状态", "耗时"].map((t) => (
                  <th key={t} className="p-2 font-medium text-fg-grey-600">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((i) => (
                <tr
                  key={i}
                  data-case={i}
                  onClick={() => select(i)}
                  className={cn(
                    "cursor-pointer border-t border-fg-grey-100 hover:bg-fg-grey-50",
                    id === i && "bg-fg-grey-100",
                  )}
                >
                  <td className="p-2">
                    <Button variant="unstyled" type="button" className="cursor-pointer py-1">
                      {cases[i].name} · {cases[i].field}
                    </Button>
                  </td>
                  <td className="p-2">{cases[i].expected}</td>
                  <td className="p-2">{i < completed.length ? results[i].actual : "—"}</td>
                  <td className={cn("p-2", state(i) === "未通过" && "text-fg-red")}>{state(i)}</td>
                  <td className="p-2">{i < completed.length ? results[i].ms + " ms" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </NativeTable>
        </div>
      </div>
    </AgentScreen>
  );
}

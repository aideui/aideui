"use client";
import { NativeTable } from "@aideui/core/components/ui/native-controls";
import { useEffect, useState } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import "./releases.css";
const versions = [
  ["v8", "引用原文并标明页码", "仅引用已核实的段落，并标明文件名和页码。"],
  ["v7", "加入引用", "回答后列出来源文件。"],
  ["v6", "缺失信息处理", "资料不足时，列出需要补充的材料。"],
  ["v5", "统一金额单位", "金额统一用万元展示。"],
  ["v4", "缩短摘要", "摘要控制在三句话内。"],
];
const stages = [5, 25, 50, 100];
const baseline = [96.1, 3.6, 4.8, 0.064, 1.5];
const labels = ["成功率", "转交比例", "延迟 P95", "每次费用", "规则拦截率"];
const limits = [95, 5, 5, 0.07, 2];
const unit = ["%", "%", " 秒", " 元", "%"];
function display(n: number, i: number) {
  return n.toFixed(i === 3 ? 3 : 1) + unit[i];
}
export default function Releases() {
  const mobile = useTemplateMobile();
  const [phase, change] = useState(0),
    [count, add] = useState(20),
    [paused, pause] = useState(false),
    [rolled, revert] = useState(false),
    [selected, choose] = useState<number | null>(),
    [confirm, ask] = useState(false);
  const current = selected === null ? undefined : mobile ? selected : (selected ?? 0);
  const complete = phase === stages.length - 1;
  const running = !rolled && !paused && !complete;
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => add((n) => Math.min(500, n + 10)), 1000);
    return () => window.clearInterval(timer);
  }, [running, phase]);
  const drift = 20 / count;
  const values = [97.6 - 6 * drift, 2.7 + 3 * drift, 4 + 2 * drift, 0.058 + 0.018 * drift, 1.1 + 1.6 * drift];
  const pass = values.map((n, i) => (i === 0 ? n >= limits[i] : n <= limits[i]));
  const ready = count >= 100 && pass.every(Boolean);
  const status = rolled ? "已回滚至 v7" : complete ? "已全量" : paused ? "已暂停" : "灰度中";
  const percent = rolled ? 0 : stages[phase];
  const detail =
    current === undefined ? null : (
      <div className="space-y-6">
        <h3 className="font-semibold">{versions[current][1]}</h3>
        <div className="space-y-2">
          <h4>发布阶段</h4>
          {stages.map((s, i) => (
            <div key={s} className="flex justify-between rounded-lg bg-fg-grey-50 p-2">
              <span>{s}%</span>
              <span>
                {current === 0
                  ? rolled
                    ? "已回滚"
                    : phase === i
                      ? "当前"
                      : phase > i
                        ? "已通过"
                        : "待发布"
                  : "历史阶段"}
              </span>
            </div>
          ))}
        </div>
        <h4 className="font-semibold">提示词差异</h4>
        <p className="rounded-lg bg-fg-red-50 p-3 leading-6 text-fg-red">
          − {versions[current + 1]?.[2] || "总结关键内容。"}
        </p>
        <p className="rounded-lg bg-fg-green-50 p-3 leading-6 text-fg-green-500">+ {versions[current][2]}</p>
      </div>
    );
  return (
    <AgentScreen
      slug="releases"
      detail={detail}
      detailLabel={"版本 " + versions[current ?? 0][0]}
      onClose={current === undefined ? undefined : () => choose(null)}
    >
      <div className="space-y-6 p-4 @2xl:p-6">
        <section className="space-y-4 rounded-xl border border-fg-grey-200 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto font-semibold">
              v8 · <output>{status}</output>
            </h2>
            {rolled ? (
              <Button
                size="sm"
                onClick={() => {
                  revert(false);
                  change(0);
                  pause(false);
                  add(20);
                }}
              >
                重新灰度
              </Button>
            ) : (
              <>
                {!complete && (
                  <Button variant="secondary" size="sm" onClick={() => pause(!paused)}>
                    {paused ? "恢复" : "暂停"}
                  </Button>
                )}
                <Button variant="unstyled" className="cursor-pointer px-2 text-fg-red" onClick={() => ask(!confirm)}>
                  回滚
                </Button>
                {!complete && (
                  <Button
                    size="sm"
                    disabled={!ready || !running || confirm}
                    onClick={() => {
                      change(phase + 1);
                      add(phase === 2 ? count : 20);
                    }}
                  >
                    推进至 {stages[phase + 1]}%
                  </Button>
                )}
              </>
            )}
          </div>
          {confirm && (
            <div className="flex flex-wrap items-center gap-3">
              <span>将全部流量恢复至 v7？</span>
              <Button variant="unstyled" onClick={() => ask(false)}>取消</Button>
              <Button variant="unstyled"
                className="text-fg-red"
                onClick={() => {
                  revert(true);
                  ask(false);
                }}
              >
                确认回滚
              </Button>
            </div>
          )}
          <div className="h-2 overflow-hidden rounded-full bg-fg-grey-100">
            <div
              data-stage
              className={cn(
                "h-full rounded-full bg-fg-blue motion-safe:transition-all",
                running && "agent-stage-scan",
              )}
              style={{ width: percent + "%" }}
            />
          </div>
          <div className="flex justify-between text-xs text-fg-grey-600">
            <span>v8 流量 {percent}%</span>
            <span>v7 流量 {100 - percent}%</span>
          </div>
          <p className="text-xs leading-5 text-fg-grey-600">
            本地模拟 · 本阶段 <span data-samples>{count}</span> 个样本。至少 100 个样本且五项指标达标才可推进。
          </p>
        </section>
        <div className="overflow-auto">
          <NativeTable caption="版本指标对比" className="w-full min-w-[520px] text-left tabular-nums">
            <thead>
              <tr>
                {["指标", "v7", "v8", "变化", "门槛"].map((t) => (
                  <th key={t} className="py-2">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {labels.map((label, i) => (
                <tr key={label} className="border-t border-fg-grey-100">
                  <td className="py-3">{label}</td>
                  <td>{display(baseline[i], i)}</td>
                  <td>{display(values[i], i)}</td>
                  <td>
                    {(values[i] - baseline[i]).toFixed(i === 3 ? 3 : 1)}
                    {i === 2 ? " 秒" : i === 3 ? " 元" : " pp"}
                  </td>
                  <td data-pass={pass[i]} className={pass[i] ? "text-fg-green-500" : "text-fg-red"}>
                    {pass[i] ? "✓" : "×"} {i === 0 ? "≥" : "≤"} {display(limits[i], i)}
                  </td>
                </tr>
              ))}
            </tbody>
          </NativeTable>
        </div>
        <section>
          <h3 className="mb-3 font-semibold">发布历史</h3>
          {versions.map(([id, label], i) => (
            <Button variant="unstyled"
              key={id}
              aria-label={"查看" + id}
              aria-pressed={current === i}
              onClick={() => choose(i)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg p-3 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
            >
              <strong>{id}</strong>
              <span className="mr-auto">{label}</span>
              <span className="text-xs text-fg-grey-600">
                {i === 0 ? status : i === 1 && percent < 100 ? "线上" : "历史"}
              </span>
            </Button>
          ))}
        </section>
      </div>
    </AgentScreen>
  );
}

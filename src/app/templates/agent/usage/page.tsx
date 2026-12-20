"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import { motion, useReducedMotion } from "motion/react";
const projects = ["青山科技", "松谷医疗", "星澜能源", "内部研究"];
const models = ["深度分析", "快速回复", "文档识别"];
const tasks = ["核对报表", "整理访谈", "识别附件"];
const base = Array.from({ length: 18 * 4 }, (_, i) => ({
  day: 1 + Math.floor(i / 4),
  project: i % 4,
  model: (i + Math.floor(i / 5)) % 3,
  cents: (i % 4 === 0 ? 600 : 180) + ((i * 137) % 215),
}));
const budget = 55000;
const money = (v: number) => "¥" + (v / 100).toFixed(2);
const sum = (data: typeof base) => data.reduce((n, r) => n + r.cents, 0);
const px = (i: number) => 12 + i * 16;
const py = (v: number) => 174 - (v / 75000) * 156;
export default function Usage() {
  const mobile = useTemplateMobile(),
    reduced = useReducedMotion();
  const [count, add] = useState(0),
    [day, choose] = useState(18),
    [byModel, group] = useState(false),
    [selection, select] = useState<number | null>();
  useEffect(() => {
    const timer = window.setInterval(() => add((n) => Math.min(n + 1, 60)), 20000);
    return () => window.clearInterval(timer);
  }, []);
  const data = [
    ...base,
    ...Array.from({ length: count }, (_, i) => ({ day: 18, project: i % 4, model: i % 3, cents: 42 })),
  ];
  const total = sum(data),
    forecast = (total / 18) * 30;
  const cumulative = Array.from({ length: 19 }, (_, i) => sum(data.filter((r) => r.day <= i)));
  const list = (byModel ? models : projects).map((name, i) => {
    const records = data.filter((r) => (byModel ? r.model : r.project) === i);
    return { name, records, value: sum(records) };
  });
  const id = selection === undefined && !mobile ? 0 : selection;
  const current = id != null ? list[id] : undefined;
  function switchTo(model: boolean, i?: number | null) {
    group(model);
    select(i);
  }
  return (
    <AgentScreen
      slug="usage"
      tools={
        <Button size="sm" variant="secondary" disabled={count >= 60} onClick={() => add(count + 1)}>
          模拟完成一次
        </Button>
      }
      detailLabel="用量详情"
      onClose={() => select(null)}
      detail={
        current && (
          <div className="space-y-4">
            <Mark name={current.name} tone={id! % 4} />
            <h3 className="font-medium">{current.name}</h3>
            <p className="text-xl font-semibold">
              {money(current.value)} · {Math.round((current.value * 100) / total)}%
            </p>
            <h4>每日费用</h4>
            <div className="flex h-24 items-end gap-1">
              {cumulative.slice(1).map((_, i) => {
                const v = sum(current.records.filter((r) => r.day === i + 1));
                return (
                  <span
                    key={i}
                    className="flex-1 rounded-t bg-fg-blue/60"
                    title={i + 1 + " 日 · " + money(v)}
                    style={{ height: Math.min(100, v / 20) + "%" }}
                  />
                );
              })}
            </div>
            <h4>按任务拆分</h4>
            {tasks.map((name, i) => {
              const rows = current.records.filter((r) => r.model === i);
              return (
                rows.length > 0 && (
                  <p key={name} className="flex justify-between text-xs">
                    {name} · {rows.length} 次<span>{money(sum(rows))}</span>
                  </p>
                )
              );
            })}
          </div>
        )
      }
    >
      <div className="mx-auto max-w-4xl space-y-5 p-4">
        <h2 className="font-medium">11 月用量 · 截至 18 日</h2>
        <div className="flex flex-wrap items-baseline gap-2">
          <motion.output
            key={count}
            initial={reduced ? false : { y: 7 }}
            animate={{ y: 0 }}
            className="text-2xl font-semibold tabular-nums"
            data-total={total}
          >
            {money(total)}
          </motion.output>
          <span className="text-xs text-fg-grey-600">已用预算 {((total / budget) * 100).toFixed(1)}%</span>
          {count > 0 && <span className="text-xs text-fg-blue">+¥0.42 · {tasks[(count - 1) % 3]}</span>}
        </div>
        <p>
          按当前速度，月底预计花费 {money(forecast)}，{forecast > budget ? "超出预算" : "剩余预算"}{" "}
          {money(Math.abs(budget - forecast))}。
        </p>
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span data-day="">
              {day} 日累计 {money(cumulative[day])}
            </span>
            <span>预算 {money(budget)}</span>
          </div>
          <svg
            aria-label="累计费用和月底预测"
            className="h-48 w-full cursor-crosshair touch-pan-y text-fg-blue"
            viewBox="0 0 504 190"
            preserveAspectRatio="none"
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              choose(
                Math.max(1, Math.min(18, Math.round((((e.clientX - box.left) * 504) / box.width - 12) / 16))),
              );
            }}
            onPointerDown={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              choose(
                Math.max(1, Math.min(18, Math.round((((e.clientX - box.left) * 504) / box.width - 12) / 16))),
              );
            }}
          >
            <path d={"M12 " + py(budget) + "H492"} stroke="currentColor" strokeDasharray="3 6" opacity=".6" />
            <polyline
              points={cumulative.map((v, i) => px(i) + "," + py(v)).join(" ")}
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
            />
            <path
              d={"M300 " + py(total) + " L492 " + py(forecast)}
              stroke="currentColor"
              fill="none"
              strokeDasharray="8 4"
              strokeWidth="2"
            />
            <path d={"M" + px(day) + " " + py(cumulative[day]) + " V174"} stroke="currentColor" opacity=".5" />
            <circle cx={px(day)} cy={py(cumulative[day])} r="4" fill="currentColor" />
          </svg>
          <div className="flex justify-between text-xs text-fg-grey-600">
            <span>11 月 1 日</span>
            <span>18 日</span>
            <span>30 日预测</span>
          </div>
          <NativeInput
            type="range"
            min="1"
            max="18"
            aria-label="查看日期"
            className="w-3/5 cursor-pointer"
            value={day}
            onChange={(e) => choose(+e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="mr-auto font-medium">费用去向 · {data.length} 次运行</h3>
          {["项目", "模型"].map((name, i) => (
            <Button variant="unstyled"
              key={name}
              type="button"
              aria-pressed={byModel === !!i}
              onClick={() => switchTo(!!i)}
              className="cursor-pointer rounded-lg px-3 py-2 aria-pressed:bg-fg-grey-100"
            >
              {name}
            </Button>
          ))}
        </div>
        <div>
          {list.map((r, i) => (
            <Button variant="unstyled"
              key={r.name}
              type="button"
              data-usage={i}
              data-cents={r.value}
              onClick={() => select(i)}
              aria-pressed={id === i}
              className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-3 text-left aria-pressed:bg-fg-grey-100"
            >
              <span className="w-16">{r.name}</span>
              <span className="flex-1 rounded-full bg-fg-grey-100">
                <span
                  className={cn(
                    "block h-1.5 rounded-full",
                    ["bg-fg-yellow-600", "bg-fg-blue", "bg-fg-green-500", "bg-fg-violet-500"][i],
                  )}
                  style={{ width: (r.value * 100) / total + "%" }}
                />
              </span>
              <span className="text-xs tabular-nums">
                {money(r.value)} · {Math.round((r.value * 100) / total)}%
              </span>
            </Button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 rounded-xl bg-fg-grey-50 p-3">
          <p className="text-xs">青山科技的费用最高，核对报表和识别附件的用量值得关注。</p>
          <Button size="sm" variant="secondary" onClick={() => switchTo(false, 0)}>
            打开提醒
          </Button>
        </div>
        <p className="text-xs text-fg-grey-600">费用为本地样本。每 20 秒模拟完成一次任务，最多增加 60 次。</p>
      </div>
    </AgentScreen>
  );
}

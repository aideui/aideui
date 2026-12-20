"use client";

import { useState } from "react";
import { RunWindow, TrendChart, UsageMeter, type TrendChartProps, type UsagePeriod } from "@aideui/core";

export function RunWindowDemo() {
  const [value, setValue] = useState({ start: 540, end: 600 });
  return <RunWindow title="重建检索索引" label="索引任务" className="max-w-xl" range={{ start: 510, end: 690 }}
    value={value} onChange={setValue} now={555} href="/agent/rate-limit-planner" />;
}

const daily = Array.from({ length: 30 }, (_, i) => ({
  label: (i + 1) + " 日", value: Math.round(380 + 60 * Math.sin(i * 1.6) + 30 * Math.cos(i * .7)),
  previous: Math.round(325 + 45 * Math.sin(i * .7) + i),
}));
const modes = { line: "折线", area: "面积", bar: "柱状" } as const;
const action = "cursor-pointer rounded-lg px-2 py-1 text-xs aria-pressed:bg-fg-grey-100";

export function TrendChartDemo() {
  const [variant, setVariant] = useState<TrendChartProps["variant"]>("area");
  const [days, setDays] = useState(7);
  const [active, setActive] = useState<number | null>(null);
  const points = daily.slice(-days);
  const total = points.reduce((a, b) => a + b.value, 0);
  const prior = points.reduce((a, b) => a + b.previous, 0);
  const shared = { activeIndex: active, onActiveIndexChange: setActive };
  return <section className="forge-surface-card grid w-full min-w-0 max-w-2xl grid-cols-1 gap-4 rounded-xl border border-fg-grey-200 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="text-sm">AI 费用 <strong>${total.toLocaleString("en-US")}</strong> · 较上期 {((total / prior - 1) * 100).toFixed(1)}%</div>
      <div className="flex flex-wrap gap-1">
        {(Object.keys(modes) as (keyof typeof modes)[]).map(mode => <button className={action} type="button" key={mode} aria-pressed={variant === mode} onClick={() => setVariant(mode)}>{modes[mode]}</button>)}
        {[7, 30].map(n => <button className={action} type="button" key={n} aria-pressed={days === n} onClick={() => { setActive(null); setDays(n); }}>{n} 天</button>)}
      </div>
    </div>
    <TrendChart {...shared} label="AI 费用" points={points} variant={variant} formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />
    <div className="grid grid-cols-3 gap-2">
      {["Tokens", "请求", "每千次费用"].map((name, i) => {
        const values = points.map((p, j) => ({ label: p.label, value: Math.round(p.value * (i ? 2 : 30) + Math.cos(j) * 110) }));
        const shown = i < 2 ? values : values.map((item, j) => ({ ...item, value: Math.round(points[j].value * 1000 / item.value) }));
        return <div key={name} className="grid min-w-0 gap-1 text-xs">
          <span>{name}</span><strong>{shown[active ?? shown.length - 1].value.toLocaleString("en-US")}</strong>
          <TrendChart {...shared} label={name} variant="sparkline" points={shown} />
        </div>;
      })}
    </div>
  </section>;
}

const periods: UsagePeriod[] = [
  { label: "本月", credits: 10000, amounts: [4130, 2160, 1720, 1190], limits: [4, 1.2, 5], days: 21 },
  { label: "上月", credits: 10000, amounts: [2200, 904, 714, 405], limits: [4, 1.2, 5], days: 30 },
  { label: "近 7 天", credits: 10000, amounts: [1640, 780, 215, 89], limits: [3, .8, 4], days: 7 },
].map(p => {
  const total = p.amounts.reduce((a, b) => a + b, 0);
  const weights = daily.slice(-p.days);
  const sum = weights.reduce((a, b) => a + b.value, 0);
  let used = 0;
  return {
    label: p.label, credits: p.credits,
    categories: ["对话", "搜索", "图片", "API"].map((name, i) => ({ name, used: p.amounts[i] })),
    daily: weights.map((day, i) => {
      const value = i === p.days - 1 ? total - used : Math.round(day.value / sum * total);
      used += value;
      return { label: day.label, value };
    }),
    limits: ["席位", "存储 GB", "项目"].map((name, i) => ({ name, used: p.limits[i], max: [10, 5, 5][i] })),
  };
});

export function UsageMeterDemo() {
  const [info, setInfo] = useState("");
  return <div className="grid w-full min-w-0 max-w-md grid-cols-1 gap-2">
    <UsageMeter title="工作区用量" subtitle="专业版 · 9 天后重置" periods={periods}
      onPeriodChange={() => setInfo("")}
      onUpgrade={period => setInfo(period.label + " · 可增加项目数或购买积分，演示不会扣费。")} />
    {info && <div role="status" className="flex items-center gap-2 text-xs">{info}<button type="button" className={action} onClick={() => setInfo("")}>关闭</button></div>}
  </div>;
}

"use client";
import { useEffect, useState } from "react";
import { Button, StatCard, TrendChart, cn } from "@aideui/core";

export interface SalesEntry {
  date: string;
  product: string;
  channel: string;
  revenue: number;
  orders: number;
  refunds: number;
}
export interface MetricsDashboardProps {
  entries?: SalesEntry[];
  onExport?: (rows: SalesEntry[]) => void;
}
const sample = Array.from({ length: 180 }, (_, i) =>
  Array.from({ length: 4 }, (_, j) => {
    const orders = 10 + ((i * 7 + j * 13) % 35) + Math.floor(i / 13);
    return {
      date: new Date(Date.UTC(2026, 5, 21 + i)).toISOString().slice(0, 10),
      product: ["轻量背包", "运动水杯", "旅行套装", "便携雨伞"][j],
      channel: ["线上商店", "门店", "合作渠道"][(i + j) % 3],
      orders,
      revenue: orders * [129, 49, 219, 59][j],
      refunds: (i + j) % 3,
    };
  }),
).flat();
const labels = ["销售收入", "订单数", "客单价", "退款率"];
function value(rows: SalesEntry[], i: number) {
  const revenue = rows.reduce((n, r) => n + r.revenue, 0);
  const orders = rows.reduce((n, r) => n + r.orders, 0);
  return [
    revenue,
    orders,
    orders ? revenue / orders : 0,
    orders ? rows.reduce((n, r) => n + r.refunds, 0) / orders : 0,
  ][i];
}
function format(i: number): Intl.NumberFormatOptions {
  if (i === 1) return {};
  if (i === 3) return { style: "percent", maximumFractionDigits: 1 };
  return {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: i === 0 ? 0 : 2,
    minimumFractionDigits: i === 0 ? 0 : 2,
  };
}
function csv(rows: SalesEntry[]) {
  const escape = (v: string | number) =>
    '"' +
    String(v)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replace(/"/g, '""') +
    '"';
  const content = [
    "日期,产品,渠道,收入,订单,退款",
    ...rows.map((r) => [r.date, r.product, r.channel, r.revenue, r.orders, r.refunds].map(escape).join(",")),
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + content], { type: "text/csv;charset=utf-8" }));
  a.download = "销售明细.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function MetricsDashboard({ entries = sample, onExport = csv }: MetricsDashboardProps) {
  const [days, range] = useState(30);
  const [selected, choose] = useState(0);
  const [compare, toggle] = useState(false);
  const [bars, switchChart] = useState(false);
  const [ready, start] = useState(false);
  const [point, inspect] = useState<number | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => start(true), 40);
    return () => clearTimeout(timer);
  }, []);
  const grouped = new Map<string, SalesEntry[]>();
  for (const r of entries) {
    const list = grouped.get(r.date) ?? [];
    list.push(r);
    grouped.set(r.date, list);
  }
  const dates = [...grouped.keys()].sort();
  const period = dates.slice(-days),
    previous = dates.slice(-2 * days, -days);
  const current = period.flatMap((day) => grouped.get(day) ?? []);
  const prior = previous.flatMap((day) => grouped.get(day) ?? []);
  const enough = previous.length === period.length && period.length > 0;
  function ranking(field: "product" | "channel") {
    const groups = new Map<string, SalesEntry[]>();
    for (const r of current) {
      const list = groups.get(r[field]) ?? [];
      list.push(r);
      groups.set(r[field], list);
    }
    const rows = [...groups]
      .map(([name, items]) => ({ name, n: value(items, selected) }))
      .sort((a, b) => b.n - a.n)
      .slice(0, 5);
    return (
      <article className="min-w-0 rounded-xl bg-background p-4">
        <h3 className="mb-3 flex justify-between gap-2 font-semibold">
          {field === "product" ? "热门产品" : "渠道排名"}
          <span className="text-xs font-normal text-fg-grey-600">{labels[selected]}</span>
        </h3>
        <ol className="space-y-2">
          {rows.map(({ name, n }) => (
            <li key={name} className="relative flex items-center justify-between gap-2 px-2 py-1.5">
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 rounded bg-fg-blue/10 motion-safe:transition-[width] motion-safe:duration-500"
                style={{ width: (rows[0].n ? Math.max(0, n / rows[0].n) * 100 : 0) + "%" }}
              />
              <span className="relative truncate">{name}</span>
              <strong className="relative tabular-nums">{n.toLocaleString("zh-CN", format(selected))}</strong>
            </li>
          ))}
        </ol>
      </article>
    );
  }
  return (
    <section aria-label="销售指标分析" className="mx-auto max-w-6xl space-y-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">销售概览</h2>
        <div className="flex flex-wrap items-center gap-1">
          {[7, 30, 90].map((n) => (
            <button
              key={n}
              type="button"
              className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-background aria-pressed:text-fg-blue"
              aria-pressed={days === n}
              onClick={() => {
                range(n);
                inspect(null);
              }}
            >
              近 {n} 天
            </button>
          ))}
          <Button variant="secondary" size="sm" disabled={!current.length} onClick={() => onExport(current)}>
            导出
          </Button>
        </div>
      </header>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {labels.map((label, i) => {
          const n = value(current, i),
            last = value(prior, i);
          return (
            <div
              key={label}
              className={cn("relative min-w-0 rounded-card", selected === i && "ring-2 ring-fg-blue")}
            >
              <StatCard
                title={label}
                density="compact"
                width="full"
                value={ready ? n : 0}
                animateValue
                numberFormat={format(i)}
                lowerIsBetter={i === 3}
                trend={enough && last ? Math.abs((n / last - 1) * 100).toFixed(1) + "%" : undefined}
                trendDirection={n >= last ? "up" : "down"}
                subtitle={enough ? "较上期" : "上期数据不足"}
              />
              <button
                type="button"
                aria-label={label}
                aria-pressed={selected === i}
                className="absolute inset-0 z-20 cursor-pointer rounded-card"
                onClick={() => {
                  choose(i);
                  inspect(null);
                }}
              />
            </div>
          );
        })}
      </div>
      <article className="min-w-0 space-y-4 rounded-xl bg-background p-4">
        <div className="flex flex-wrap items-center gap-2">
          <strong className="mr-auto">{labels[selected]}</strong>
          {["面积图", "柱状图"].map((name, i) => (
            <button
              type="button"
              key={name}
              className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-100"
              aria-pressed={bars === !!i}
              onClick={() => switchChart(!!i)}
            >
              {name}
            </button>
          ))}
          <label className="flex items-center gap-1">
            <input
              type="checkbox"
              checked={compare && enough}
              disabled={!enough}
              onChange={(e) => toggle(e.target.checked)}
            />
            对比上期
          </label>
        </div>
        <TrendChart
          label={labels[selected]}
          formatOptions={format(selected)}
          variant={bars ? "bar" : "area"}
          activeIndex={point}
          onActiveIndexChange={inspect}
          className="motion-safe:animate-[forge-fade-up_450ms_ease-out]"
          points={period.map((day, i) => ({
            label: day.slice(5),
            value: ready ? value(grouped.get(day) ?? [], selected) : 0,
            previous: compare && enough ? value(grouped.get(previous[i]) ?? [], selected) : undefined,
          }))}
        />
      </article>
      <div className="grid gap-4 md:grid-cols-2">
        {ranking("product")}
        {ranking("channel")}
      </div>
    </section>
  );
}

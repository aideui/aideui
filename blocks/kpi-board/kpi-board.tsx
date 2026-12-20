"use client";
import { useState } from "react";
import { StatCard, TrendChart, Button } from "@aideui/core";

export interface KpiDay {
  date: string;
  revenue: number;
  emails: number;
  refunds: number;
  sales: number;
  licenses: number;
}
export interface KpiBoardProps {
  /** Ascending daily observations, including the prior period. */
  days?: KpiDay[];
  product?: string;
  onRangeChange?: (days: number) => void;
}
const example = Array.from({ length: 180 }, (_, i) => {
  const licenses = 12 + (i % 9) + Math.floor(i / 15);
  const sales = licenses * 5 + ((i * 31) % 66);
  return {
    date: new Date(Date.UTC(2026, 5, 21 + i)).toISOString().slice(0, 10),
    revenue: sales + 12 + ((i * 13) % 46),
    emails: 1100 + i * 3 + ((i * 137) % 500),
    refunds: 1 + ((i * 3) % 7),
    sales,
    licenses,
  };
});
const metrics = ["revenue", "emails", "refunds", "sales", "licenses"] as const;
const labels = ["总收入", "邮件发送量", "退款笔数", "销售总览", "授权销量"];
export function KpiBoard({ days = example, product = "专业版", onRangeChange }: KpiBoardProps) {
  const [range, setRange] = useState(30);
  const [active, inspect] = useState<number | null>(null);
  const [detail, expand] = useState(false);
  const [scope, choose] = useState("全部产品");
  const current = days.slice(-range);
  const prior = days.slice(-range * 2, -range);
  const comparable = prior.length === current.length && prior.length > 0;
  function metric(i: number) {
    const key = metrics[i];
    const value = (d: KpiDay) => (key === "sales" && scope !== "全部产品" ? d.licenses : d[key]);
    const points = current.map((d, j) => ({
      label: d.date.slice(5),
      value: value(d),
      previous: comparable ? value(prior[j]) : undefined,
    }));
    const total = points.reduce((s, p) => s + p.value, 0);
    const base = points.reduce((s, p) => s + (p.previous ?? 0), 0);
    const label =
      i === 4 ? product + " · " + labels[i] : i === 3 && scope !== "全部产品" ? "授权销量对比" : labels[i];
    const format: Intl.NumberFormatOptions =
      key === "revenue" || (key === "sales" && scope === "全部产品")
        ? { style: "currency", currency: "CNY", maximumFractionDigits: 2 }
        : {};
    return (
      <StatCard
        key={key}
        title={label}
        width="full"
        density="compact"
        value={total}
        animateValue
        numberFormat={format}
        className={i === 3 ? "min-w-0 md:col-span-2" : "min-w-0"}
        trend={base ? Math.abs((total / base - 1) * 100).toFixed(1) + "%" : undefined}
        trendDirection={total >= base ? "up" : "down"}
        lowerIsBetter={key === "refunds"}
        subtitle={comparable ? "较上期" : "上期数据不足"}
        action={
          i === 3 ? (
            <select
              aria-label="销售范围"
              className="max-w-24 rounded-md bg-fg-grey-50 p-1 text-xs"
              value={scope}
              onChange={(e) => choose(e.target.value)}
            >
              <option>全部产品</option>
              <option>{product}</option>
            </select>
          ) : undefined
        }
        chart={
          <div className="space-y-2">
            <TrendChart
              label={label}
              variant={i === 3 ? "area" : "sparkline"}
              points={points}
              activeIndex={active}
              onActiveIndexChange={inspect}
              formatOptions={format}
            />
            {i !== 3 && !!points.length && (
              <div className="flex justify-between text-xs text-fg-grey-600">
                <span>{points[0].label}</span>
                <span>{points.at(-1)?.label}</span>
              </div>
            )}
            {i === 4 && (
              <>
                <p className="text-xs">
                  上期 {comparable ? base : "—"} · 本期 {total}
                </p>
                <Button variant="secondary" size="sm" aria-expanded={detail} onClick={() => expand(!detail)}>
                  {detail ? "收起明细" : "查看每日明细"}
                </Button>
              </>
            )}
          </div>
        }
      />
    );
  }
  return (
    <section aria-label="关键指标看板" className="mx-auto max-w-6xl space-y-4">
      <header className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">关键指标</h2>
        <select
          aria-label="统计区间"
          value={range}
          className="rounded-lg border border-fg-grey-200 bg-background p-2 text-sm"
          onChange={(e) => {
            const n = Number(e.target.value);
            setRange(n);
            inspect(null);
            onRangeChange?.(n);
          }}
        >
          {[7, 30, 90].map((n) => (
            <option key={n} value={n}>
              最近 {n} 天
            </option>
          ))}
        </select>
      </header>
      <div className="grid min-w-0 gap-3 md:grid-cols-3">{metrics.map((_, i) => metric(i))}</div>
      {detail && (
        <div className="max-h-72 overflow-auto rounded-xl bg-background p-3">
          <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
            <caption className="mb-3">{product} · 授权销量</caption>
            <thead className="sticky top-0 bg-background">
              <tr>
                <th>日期</th>
                <th>本期</th>
                <th>上期</th>
              </tr>
            </thead>
            <tbody>
              {current.map((d, j) => (
                <tr key={d.date} className="border-t border-fg-grey-100">
                  <td className="py-2">{d.date}</td>
                  <td>{d.licenses}</td>
                  <td>{comparable ? prior[j].licenses : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

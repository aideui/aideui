"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, TrendChart } from "@aideui/core";
import { AgentScreen } from "../_screen";
const channels = ["线上商店", "门店", "合作伙伴", "企业采购"];
const products = ["年度订阅", "团队席位", "月度订阅", "增值服务"];
const colors = ["text-fg-blue", "text-fg-violet-500", "text-fg-green-500", "text-fg-yellow-600"];
const money = (v: number) => "¥" + v.toLocaleString("zh-CN");
const days = Array.from({ length: 60 }, (_, i) => {
  const entries = channels.map((_, j) => {
    const product = (i + j) % 4,
      orders = 4 + ((i * 13 + j * 7) % 11);
    const gross = orders * [420, 275, 139, 99][product];
    const discount = Math.round((gross * ((i + j) % 5)) / 100),
      refund = (i + j) % 9 === 0 ? [420, 275, 139, 99][product] : 0;
    return { product, orders, gross, discount, refund, net: gross - discount - refund };
  });
  return { date: new Date(Date.UTC(2026, 9, 2 + i)).toISOString().slice(0, 10), entries };
});
const sum = (list: (typeof days)[number]["entries"], key: "orders" | "gross" | "discount" | "refund" | "net") =>
  list.reduce((n, r) => n + r[key], 0);
const storage = "aideui.analytics.saved-periods";
export default function Analytics() {
  const [period, change] = useState(7),
    [point, inspect] = useState<number | null>(null);
  const [reports, set] = useState<number[]>([]),
    [notice, notify] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const a: unknown = JSON.parse(localStorage.getItem(storage) || "[]");
        if (Array.isArray(a)) set([7, 14, 30].filter((i) => a.includes(i)));
      } catch {
        notify("无法读取浏览器内的报告");
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  function save() {
    const next = [period, ...reports.filter((i) => i !== period)];
    try {
      localStorage.setItem(storage, JSON.stringify(next));
      set(next);
      notify("已保存到当前浏览器");
    } catch {
      notify("无法保存，请导出 CSV");
    }
  }
  function select(n: number) {
    change(n);
    inspect(null);
    notify("");
  }
  const rows = days.slice(-period),
    prior = days.slice(-period * 2, -period),
    sales = rows.flatMap((d) => d.entries);
  const net = sum(sales, "net"),
    orders = sum(sales, "orders"),
    gross = sum(sales, "gross"),
    refund = sum(sales, "refund"),
    discount = sum(sales, "discount");
  const top = products
    .map((name, i) => ({
      name,
      value: sum(
        sales.filter((r) => r.product === i),
        "net",
      ),
    }))
    .sort((a, b) => b.value - a.value);
  const csv = [
    "日期,渠道,产品,订单,毛收入,折扣,退款,净收入",
    ...rows.flatMap((d) =>
      d.entries.map((r, j) =>
        [d.date, channels[j], products[r.product], r.orders, r.gross, r.discount, r.refund, r.net].join(","),
      ),
    ),
  ].join("\r\n");
  const max = Math.max(...sales.map((r) => r.net));
  const x = (i: number) => 10 + (480 * i) / (period - 1);
  return (
    <AgentScreen
      slug="analytics"
      tools={
        <>
          <NativeSelect
            aria-label="时间范围"
            value={period}
            onChange={(e) => select(+e.target.value)}
            className="rounded-lg bg-fg-grey-50 p-2 text-xs"
          >
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                近 {n} 天
              </option>
            ))}
          </NativeSelect>
          <a
            download={"revenue-" + period + ".csv"}
            className="rounded-lg border border-fg-grey-200 px-3 py-2 text-xs"
            href={"data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFF" + csv)}
          >
            导出 CSV
          </a>
          <Button size="sm" onClick={save}>
            保存报告
          </Button>
        </>
      }
    >
      <div className="mx-auto max-w-6xl space-y-5 p-4">
        <div className="flex flex-wrap gap-3 text-xs text-fg-grey-600">
          <span>
            {rows[0].date} 至 {rows.at(-1)?.date} · 样本数据
          </span>
          <output>{notice}</output>
          {reports.map((n) => (
            <Button variant="unstyled" className="cursor-pointer text-fg-blue" key={n} onClick={() => select(n)}>
              已存 · {n} 天
            </Button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 @[610px]:grid-cols-4">
          {[
            ["净收入", money(net)],
            ["订单", orders],
            ["客单价", money(Math.round(net / orders))],
            ["退款金额占比", ((refund / gross) * 100).toFixed(2) + "%"],
          ].map(([name, value]) => (
            <div key={name} className="space-y-1 border-t border-fg-grey-100 pt-3">
              <p className="text-xs text-fg-grey-600">{name}</p>
              <strong className="text-lg">{value}</strong>
            </div>
          ))}
        </div>
        <div className="grid gap-5 @[740px]:grid-cols-3">
          <div className="min-w-0 space-y-3 @[740px]:col-span-2">
            <h2 className="font-semibold">渠道净收入</h2>
            <div className="relative">
              <svg
                data-channels=""
                aria-label="各渠道每日净收入"
                viewBox="0 0 500 190"
                preserveAspectRatio="none"
                className="h-52 w-full cursor-crosshair touch-pan-y"
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  inspect(
                    Math.min(
                      period - 1,
                      Math.max(
                        0,
                        Math.round(((((e.clientX - r.left) * 500) / r.width - 10) / 480) * (period - 1)),
                      ),
                    ),
                  );
                }}
                onPointerLeave={() => inspect(null)}
              >
                {[0, 1, 2, 3].map((i) => (
                  <path
                    key={i}
                    d={"M10 " + (10 + i * 55) + "h480"}
                    className="text-fg-grey-100"
                    stroke="currentColor"
                  />
                ))}
                {channels.map((name, j) => (
                  <polyline
                    key={name}
                    className={colors[j]}
                    points={rows.map((d, i) => x(i) + "," + (175 - (d.entries[j].net / max) * 165)).join(" ")}
                    strokeWidth="2"
                    stroke="currentColor"
                    fill="none"
                  />
                ))}
                {point !== null && (
                  <path d={"M" + x(point) + " 8v168"} stroke="currentColor" strokeDasharray="4 3" />
                )}
              </svg>
              {point !== null && (
                <div
                  role="tooltip"
                  className="pointer-events-none absolute top-3 space-y-1 rounded-lg border border-fg-grey-100 bg-background p-3 text-xs shadow-md"
                  style={point < period / 2 ? { right: 8 } : { left: 8 }}
                >
                  {rows[point].date}
                  {channels.map((name, j) => (
                    <p key={name}>
                      {name} · {money(rows[point].entries[j].net)}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              {channels.map((name, i) => (
                <span className="flex items-center gap-1" key={name}>
                  <span className={"size-2 rounded-full bg-current " + colors[i]} />
                  {name}
                </span>
              ))}
            </div>
            <NativeInput
              aria-label="逐日查看渠道"
              className="w-full"
              type="range"
              min="0"
              max={period - 1}
              value={point ?? period - 1}
              onChange={(e) => inspect(+e.target.value)}
              onBlur={() => inspect(null)}
            />
          </div>
          <div className="space-y-3">
            <h2 className="font-semibold">收入拆分</h2>
            {[
              ["毛收入", gross],
              ["折扣", -discount],
              ["退款", -refund],
              ["净收入", net],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between border-b border-fg-grey-100 py-2">
                <span>{k}</span>
                <span data-money={v}>{money(Number(v))}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-5 @[740px]:grid-cols-3">
          <div className="space-y-3">
            <h2 className="font-semibold">产品净收入排名</h2>
            {top.map((t) => (
              <div key={t.name} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  {t.name}
                  <span data-product={t.value}>{money(t.value)}</span>
                </div>
                <div
                  className="h-1.5 rounded bg-fg-blue/60"
                  style={{ width: (t.value / top[0].value) * 100 + "%" }}
                />
              </div>
            ))}
          </div>
          {["订单数", "净收入"].map((title, i) => (
            <div key={title} className="min-w-0 space-y-2">
              <h2 className="font-semibold">{title} · 对比上期</h2>
              <TrendChart
                label={title}
                points={rows.map((d, j) => ({
                  label: d.date.slice(5),
                  value: sum(d.entries, i ? "net" : "orders"),
                  previous: sum(prior[j].entries, i ? "net" : "orders"),
                }))}
              />
            </div>
          ))}
        </div>
      </div>
    </AgentScreen>
  );
}

"use client";

import { useEffect, useState } from "react";
import { Modal, SourceMap, StatCard, ToastProvider, useToast, type SourceMapField } from "@aideui/core";

const fields: SourceMapField[] = [
  { id: "vendor", type: "string", value: "北岸设计", quote: "北岸设计" },
  { id: "invoice_no", type: "string", value: "INV-20418", quote: "INV-20418" },
  { id: "amount", type: "number", value: 4280, quote: "4,280.00 元" },
  { id: "due_date", type: "date", value: "2026-12-15", quote: "2026 年 12 月 15 日" },
  { id: "account_last4", type: "string", value: "7731", quote: "7731" },
  { id: "vendor_id", type: "string" },
  { id: "po_number", type: "string" },
];
const action = "rounded-lg border border-fg-grey-200 bg-background px-3 py-2 text-sm text-fg-black hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100";

export function SourceMapDemo() {
  const [count, setCount] = useState(fields.length);
  useEffect(() => {
    if (count >= fields.length) return;
    const timer = setTimeout(() => setCount(n => n + 1), 500);
    return () => clearTimeout(timer);
  }, [count]);
  return <div className="w-full space-y-4">
    <div className="flex justify-end"><button type="button" className={action} onClick={() => setCount(0)}>重新提取</button></div>
    <SourceMap title="收件箱 · 十一月服务费账单"
      text={"林经理，您好！\n\n附件是发票 INV-20418，金额为 4,280.00 元。请在 2026 年 12 月 15 日前汇至尾号为 7731 的账户。\n\n谢谢！\n北岸设计"}
      fields={fields.map((field, i) => ({ ...field, pending: i >= count }))} />
  </div>;
}

const metrics = [
  { title: "支出", values: [2700, 11600], format: { style: "currency", currency: "USD", notation: "compact" }, trend: [16.5, 8.2], data: [32, 29, 18, 25, 12, 10, 29] },
  { title: "令牌用量", values: [257700000, 962500000], format: { notation: "compact" }, trend: [8.2, 4.7], data: [28, 26, 24, 21, 23, 28, 30] },
  { title: "平均延迟", values: [1.18, 1.35], format: { style: "unit", unit: "second", unitDisplay: "narrow" }, trend: [-6.1, 3.2], data: [33, 26, 12, 16, 24, 19, 29] },
  { title: "错误率", values: [0.0035, 0.0029], format: { style: "percent" }, trend: [12.3, -5.7], data: [21, 10, 15, 27, 24, 28, 34] },
] as const;

export function StatCardDemo() {
  const [period, setPeriod] = useState(0);
  const [detail, inspect] = useState<{ title: string; values: string[] }>();
  const [point, hover] = useState<{ title: string; value: string }>();
  const [beside, setBeside] = useState(false);
  return <div className="@container w-full max-w-2xl space-y-3">
    <div className="flex flex-wrap items-center gap-2 text-sm text-fg-black">
      <strong className="mr-auto">模型用量</strong>
      {[7, 30].map((days, i) => <button key={days} type="button" className={action} aria-pressed={i === period} onClick={() => setPeriod(i)}>{days} 天</button>)}
      <button type="button" className={action} aria-pressed={beside} onClick={() => setBeside(!beside)}>图表居右</button>
    </div>
    <div className="grid gap-3 @min-[520px]:grid-cols-2">
      {metrics.map(({ title, values, format, trend, data }, i) => {
        const points = period ? data.map((n, j) => Math.round((n + data[(j + 2) % 7]) / 2)) : data;
        const formatter = new Intl.NumberFormat("en-US", { ...format, maximumFractionDigits: 2 });
        const samples = points.map((n, j) => "第 " + (j + 1) + " 段 · " + formatter.format(values[period] * n / points[6]));
        return <div key={title} className="relative" onMouseLeave={() => hover(undefined)}>
          <StatCard title={title} density="compact" width="full" value={values[period]} animateValue
          locale="en-US" numberFormat={{ ...format, minimumFractionDigits: 0, maximumFractionDigits: 2 }} trend={Math.abs(trend[period]) + "%"}
          trendDirection={trend[period] > 0 ? "up" : "down"} lowerIsBetter={i >= 2} subtitle={period ? "较上月" : "较上周"}
          chartPosition={beside ? "beside" : "below"} className="border border-fg-grey-200"
          chart={<svg viewBox="0 0 210 40" preserveAspectRatio="none" aria-hidden className={beside ? "h-9 w-16 text-fg-blue" : "h-10 w-full text-fg-blue"}>
            {i === 1 ? points.map((n, j) => <rect key={j} x={j * 30 + 6} y={40 - n} width={16} height={n} rx={3} fill="currentColor" />) :
              <polyline points={points.map((n, j) => `${j * 35},${40 - n}`).join(" ")} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
          </svg>} />
          <button type="button" className="absolute inset-0 rounded-xl" aria-label={title + "详情"}
            onMouseMove={e => {
              const chart = e.currentTarget.parentElement?.querySelector("svg[viewBox='0 0 210 40']")?.getBoundingClientRect();
              hover(chart && e.clientX >= chart.left && e.clientX < chart.right && e.clientY >= chart.top && e.clientY <= chart.bottom
                ? { title, value: samples[Math.floor((e.clientX - chart.left) * 7 / chart.width)] } : undefined);
            }}
            onClick={() => inspect({ title, values: samples })} />
          {point?.title === title && <span className="pointer-events-none absolute top-1 right-1 rounded bg-fg-black px-2 py-1 text-xs text-background">{point.value}</span>}
        </div>;
      })}
    </div>
    <Modal open={!!detail} title={detail?.title ?? ""} onOpenChange={v => { if (!v) inspect(undefined); }}>
      {detail?.values.map(value => <p key={value}>{value}</p>)}
    </Modal>
  </div>;
}

function ReportActions() {
  const { toast, promise } = useToast();
  const [deleted, setDeleted] = useState(false);
  function run(sync: boolean) {
    const work = new Promise<void>((resolve, reject) => setTimeout(() => {
      if (sync) reject(new Error("offline"));
      else resolve();
    }, 2500));
    void promise(work, {
      loading: { title: sync ? "正在同步…" : "正在上传…", description: "季度报告.pdf · 4.2 MB" },
      success: { title: "上传完成", description: "季度报告.pdf 已上传" },
      error: { title: "同步失败", description: "网络连接已断开，请稍后再试。" },
    }).catch(() => { /* The error notification already explains the simulated failure. */ });
  }
  return <div className="w-full max-w-sm space-y-4 text-sm text-fg-black">
    <div className="space-y-3 rounded-xl border border-fg-grey-200 bg-background p-4">
      <strong>{deleted ? "报告已移至回收站" : "第三季度经营报告"}</strong>
      <p className="text-xs text-fg-grey-700">财务部 · 2 分钟前编辑</p>
      {deleted ? <button type="button" className={action} onClick={() => setDeleted(false)}>恢复文件</button> :
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className={action} onClick={() => toast({ title: "草稿已保存", status: "success" })}>保存草稿</button>
          <button type="button" className={action} onClick={() => {
            setDeleted(true);
            toast({ title: "文件已删除", action: { label: "撤销", onClick: () => setDeleted(false) } });
          }}>删除文件</button>
          <button type="button" className={action} onClick={() => run(false)}>上传报告</button>
          <button type="button" className={action} onClick={() => run(true)}>同步</button>
        </div>}
    </div>
    <p className="text-center text-xs text-fg-grey-700">按 F6 聚焦通知，向右滑动关闭</p>
  </div>;
}

export function ToastProviderDemo() {
  return <ToastProvider stacked><ReportActions /></ToastProvider>;
}

"use client";

import { useState } from "react";
import { CompactBreakdown, ConflictRadar, KpiChart, ModelUsage, type ConflictFile } from "@aideui/core";

const channels = ["直接访问", "自然搜索", "社交媒体", "外部推荐", "邮件"];
const periods = [
  { label: "7 天", change: -3.4, values: [3800, 2070, 980, 1590, 640] },
  { label: "30 天", change: 8.1, values: [12439, 13543, 7213, 5374, 3827] },
  { label: "90 天", change: 12.7, values: [34280, 29032, 36580, 11380, 12501] },
].map(p => ({ ...p, items: channels.map((label, i) => ({ id: label, label, value: p.values[i] })) }));

export function CompactBreakdownDemo() {
  return <CompactBreakdown title="渠道收入" periods={periods} defaultPeriod="30 天" className="max-w-sm"
    formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />;
}

const files: ConflictFile[] = [
  { path: "src/checkout/payment.ts", changes: [
    { agent: "结账", summary: "统一在支付入口校验订单金额" },
    { agent: "支付", summary: "按支付渠道分别校验金额" },
  ] },
  { path: "src/checkout/receipt.tsx", changes: [{ agent: "结账", summary: "显示发票编号" }] },
  { path: "tests/checkout.spec.ts", changes: [
    { agent: "结账", summary: "模拟一次完整结账" },
    { agent: "重试", summary: "模拟超时后再次结账" },
  ] },
  { path: "src/lib/payment.ts", changes: [{ agent: "支付", summary: "更新渠道列表" }] },
  { path: "src/lib/retry.ts", changes: [{ agent: "重试", summary: "设置重试上限" }] },
  { path: "package.json", changes: [{ agent: "支付", summary: "升级支付依赖" }] },
];

export function ConflictRadarDemo() {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [merged, setMerged] = useState(false);
  const [waiting, setWaiting] = useState(false);
  return <div className="grid w-full min-w-0 grid-cols-1 gap-3">
    <ConflictRadar title="并行开发" files={files} agents={["结账", "支付", "重试"]} pending={waiting ? ["结账", "支付", "重试"] : []}
      disabled={merged} choices={choices} onChoose={(path, agent) => setChoices(prev => ({ ...prev, [path]: agent }))}
      onMerge={() => setMerged(true)} />
    <div className="flex flex-wrap justify-between gap-2 text-sm">
      <span role="status">{merged ? "已模拟合并两处改动" : "仅演示，不会修改仓库"}</span>
      <button type="button" className="cursor-pointer text-fg-blue" onClick={() => {
        if (merged) { setChoices({}); setMerged(false); }
        else setWaiting(!waiting);
      }}>{merged ? "重置" : waiting ? "结束等待" : "模拟等待"}</button>
    </div>
  </div>;
}

const series = [
  [4210, 4800, 3980, 4650, 5420, 5100, 6000],
  [3460, 3140, 4450, 4900, 3850, 4500, 4110],
  [1750, 2320, 1950, 1620, 2410, 2110, 2640],
  [1100, 960, 1580, 2210, 1700, 1030, 1410],
  [580, 810, 570, 660, 970, 1400, 1060],
].map((values, i) => ({ label: channels[i], values }));

export function KpiChartDemo() {
  return <KpiChart title="渠道收入" value={series.reduce((sum, item) => sum + item.values.reduce((a, b) => a + b, 0), 0)}
    change={7900} dates={Array.from({ length: 7 }, (_, i) => "3 月 " + (i + 3) + " 日")} series={series}
    className="max-w-xl" formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />;
}

const providers = [
  { name: "Anthropic", models: ["Sonnet", "Opus", "Haiku"], amounts: [2100, 1260, 700] },
  { name: "OpenAI", models: ["GPT-4.1", "GPT-4o", "o3"], amounts: [1500, 950, 250] },
  { name: "Google", models: ["Flash", "Pro"], amounts: [1150, 900] },
  { name: "xAI", models: ["Grok 3", "Grok 4"], amounts: [530, 420] },
];
const usage = providers.flatMap((provider, i) => provider.models.flatMap((model, j) =>
  ["搜索", "分析", "代码", "测试"].map((task, k) => {
    const weight = [40, 24, 23, 13][(k + i) % 4];
    const tokens = provider.amounts[j] * weight * 10;
    return { provider: provider.name, model, task, tokens, cost: tokens * (j + 1) / 500000, requests: Math.ceil(tokens / (500 + k * 250)) };
  })));

export function ModelUsageDemo() {
  return <ModelUsage title="本周" records={usage} previous={{ tokens: 7072464, cost: 26, requests: 10300 }} className="max-w-2xl" />;
}

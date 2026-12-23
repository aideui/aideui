"use client";

import { useEffect, useState } from "react";
import { CompactBreakdown, ConflictRadar, KpiChart, ModelUsage, type ConflictFile } from "@aideui/core";

const channels = ["直接访问", "自然搜索", "外部推荐", "社交媒体", "邮件"];
const periods = [
  { label: "7 天", change: 12.4, values: [4820, 3910, 2240, 1680, 940] },
  { label: "30 天", change: 8.1, values: [16500, 18400, 7400, 9800, 5500] },
  { label: "90 天", change: -3.2, values: [36100, 51200, 16900, 38600, 21400] },
].map(p => ({ ...p, items: channels.map((label, i) => ({ id: label, label, value: p.values[i] })) }));

const revenue = {
  title: "渠道收入", periods, totalLabel: "收入总额",
  formatOptions: { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol", maximumFractionDigits: 0 },
} as const;

export function CompactBreakdownPreview() {
  return <div inert className="w-[360px]"><CompactBreakdown {...revenue} motion="none" defaultPeriod="7 天" /></div>;
}

export function CompactBreakdownDemo() {
  const [period, setPeriod] = useState("7 天");
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (stopped) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const timers = periods.slice(1).map((p, i) => window.setTimeout(() => setPeriod(p.label), (i + 1) * 2200));
    const stop = () => timers.forEach(timer => window.clearTimeout(timer));
    media.addEventListener("change", stop);
    return () => { stop(); media.removeEventListener("change", stop); };
  }, [stopped]);
  return <div className="w-full max-w-[360px]" onPointerEnter={() => setStopped(true)} onFocus={() => setStopped(true)}>
    <CompactBreakdown {...revenue} period={period} onPeriodChange={next => { setStopped(true); setPeriod(next); }} />
  </div>;
}

const files: ConflictFile[] = [
  { path: "src/checkout/payment.ts", changes: [
    { agent: "结账", lines: [40, 68], summary: "等待扣款完成后，再显示结账收据" },
    { agent: "支付", lines: [52, 80], summary: "改用 PaymentIntents.confirm，并传入幂等键" },
    { agent: "重试", lines: [44, 58], summary: "扣款失败时最多重试三次，逐次延长间隔" },
  ] },
  { path: "src/checkout/receipt.tsx", changes: [{ agent: "结账", lines: [12, 30], summary: "显示发票编号" }, { agent: "重试", lines: [90, 104], summary: "恢复失败后重试" }] },
  { path: "tests/checkout.spec.ts", changes: [
    { agent: "结账", lines: [20, 44], summary: "检查支付完成后是否生成收据" },
    { agent: "重试", lines: [30, 52], summary: "新增前两次扣款失败后重试的测试" },
  ] },
  { path: "src/lib/stripe.ts", changes: [{ agent: "支付", lines: [1, 120], summary: "更新渠道列表" }] },
  { path: "src/lib/retry.ts", changes: [{ agent: "重试", lines: [1, 48], summary: "设置重试上限" }] },
  { path: "package.json", changes: [{ agent: "支付", lines: [18, 18], summary: "升级支付依赖" }] },
];

export function ConflictRadarDemo({ preview = false }: { preview?: boolean } = {}) {
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [merged, setMerged] = useState(false);
  const [stage, setStage] = useState(preview ? 5 : 0);
  const [stopped, setStopped] = useState(false);
  useEffect(() => {
    if (preview || stage === 5 || (stopped && stage >= 3)) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      if (document.hidden || (media.matches && stage >= 3)) return;
      timer = window.setTimeout(() => {
        if (!document.hidden) setStage(media.matches ? 3 : stage + 1);
      }, media.matches ? 0 : stage === 0 ? 2000 : 1700);
    };
    schedule();
    document.addEventListener("visibilitychange", schedule);
    media.addEventListener("change", schedule);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
      media.removeEventListener("change", schedule);
    };
  }, [preview, stage, stopped]);
  const agents = ["结账", "支付", "重试"];
  const progress = files.map((file, i) => ({
    ...file, changes: file.changes.filter((_, j) => i !== 1 || !j || stage > 0)
      .map(c => ({ ...c, writing: stage < 3 && ((i === 0 && c.agent === "支付" && stage < 2) ||
        (c.agent === "重试" && (i === 2 || i === (stage === 0 ? 0 : 1)))) })),
  }));
  const selection = {
    ...(stage >= 4 ? { [files[0].path]: "支付" } : {}),
    ...(stage >= 5 ? { [files[2].path]: "重试" } : {}),
    ...choices,
  };
  return <div inert={preview} className={preview ? "w-full max-w-[560px] [&_*]:animate-none! [&_*]:transition-none!" : "w-full max-w-[560px]"} onPointerDownCapture={() => setStopped(true)} onFocusCapture={() => setStopped(true)}>
    <ConflictRadar motion={preview ? "none" : "auto"} title="并行开发" files={progress} agents={agents} pending={stage < 3 ? agents.slice(stage) : []}
    descriptions={{ 结账: "Opus 5.5 · fix/flaky-checkout", 支付: "GPT-5 · chore/stripe-v2", 重试: "Grok 4 · feat/payment-retry" }}
    choices={selection} onChoose={(path, agent) => { setStopped(true); setChoices(prev => ({ ...prev, [path]: agent })); }}
    merged={merged} onMerge={() => setMerged(true)} onReset={() => { setStage(preview ? 5 : 0); setStopped(false); setMerged(false); setChoices({}); }} />
  </div>;
}

const series = [
  [4200,4700,3900,4600,5400,5100,5900],
  [3600,3300,4400,4800,4000,4500,4200],
  [1800,2300,2000,1500,2400,2200,2700],
  [1200,1100,1700,2100,1600,1300,1500],
  [600,900,700,800,1000,1400,1100],
].map((values, i) => ({ label: ["自然搜索","付费广告","外部推荐","邮件","直接访问"][i], values }));

export function KpiChartDemo({ preview = false }: { preview?: boolean } = {}) {
  const dates = Array.from({ length: 7 }, (_, i) => "3 月 " + (i + 3) + " 日");
  // Revenue covers every channel. The plot shows only the five leading sources.
  const chart = <KpiChart title="收入" value={96400} change={7900} motion={preview ? "none" : "auto"}
    dates={dates} dateLabels={dates.map((date,i)=>date+" · 周"+"一二三四五六日"[i])} series={series}
    numberLocale="en-US" formatOptions={{ style: "currency", currency: "USD", notation:"compact", minimumFractionDigits:0, maximumFractionDigits:1 }} />;
  return preview ? <div inert className="w-full max-w-[440px] [&_*]:animate-none! [&_*]:transition-none!">{chart}</div> : chart;
}

// Keep each model total exact. Task figures in the reference are independently rounded.
const providers = [
  {name:"Anthropic",models:["Claude Sonnet 5.5","Claude Opus 5.5","Claude Haiku 5.5"],
    tokens:[1007,846,1585,622],cents:[441,644,1071,409],requests:[388,325,610,238],
    modelTokens:[2180,1240,640],modelCents:[654,1860,51],modelRequests:[838,477,246]},
  {name:"OpenAI",models:["GPT-5.5","GPT-5.5 mini","GPT-5.5 Pro"],
    tokens:[1107,749,625,279],cents:[495,1183,811,17],requests:[426,288,241,107],
    modelTokens:[1520,930,310],modelCents:[1520,56,930],modelRequests:[585,358,119]},
  {name:"Google",models:["Gemini 3 Flash","Gemini 3 Pro"],
    tokens:[1256,492,0,232],cents:[267,344,0,9],requests:[483,189,0,89],
    modelTokens:[1160,820],modelCents:[46,574],modelRequests:[446,315]},
  {name:"xAI",models:["Grok 5","Grok 5 Fast"],
    tokens:[522,270,0,168],cents:[175,162,0,8],requests:[201,104,0,65],
    modelTokens:[540,420],modelCents:[324,21],modelRequests:[208,162]},
];
const usage = providers.flatMap(p=>["搜索","分析","代码","测试"].flatMap((task,k)=>{
  // Differences of cumulative shares preserve both row and column totals.
  function portion(amounts:number[],models:number[],j:number) {
    const total=models.reduce((a,b)=>a+b,0);
    const before=amounts.slice(0,k).reduce((a,b)=>a+b,0);
    const left=models.slice(0,j).reduce((a,b)=>a+b,0);
    const share=(n:number)=>Math.round(n*(left+models[j])/total)-Math.round(n*left/total);
    return share(before+amounts[k])-share(before);
  }
  return p.models.map((model,j)=>({provider:p.name,model,task,tokens:portion(p.tokens,p.modelTokens,j)*1000,
    cost:portion(p.cents,p.modelCents,j)/100,requests:portion(p.requests,p.modelRequests,j)}));
}));

function providerMark(provider:string) {
  return <svg aria-hidden="true" viewBox="0 0 20 20" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5">
    {provider==="Anthropic" ? Array.from({length:7},(_,i)=><path key={i} className="text-fg-orange-500" d="M10 1v18" transform={`rotate(${i*180/7} 10 10)`}/>) :
     provider==="OpenAI" ? Array.from({length:6},(_,i)=><path key={i} d="M6 12V7a4 4 0 0 1 8-1" transform={`rotate(${i*60} 10 10)`}/>) :
     provider==="Google" ? <path className="text-fg-violet-500" fill="currentColor" d="M10 2Q11 9 18 10Q11 11 10 18Q9 11 2 10Q9 9 10 2Z"/> :
     <path d="M3 17 17 3M14 4A7 7 0 0 0 4 14M6 16A7 7 0 0 0 16 6"/>}
  </svg>;
}

export function ModelUsageDemo({preview=false}:{preview?:boolean}={}) {
  return <ModelUsage title="本周" records={usage} providerIcon={providerMark} motion={preview?"none":"auto"} previous={{tokens:7072464,cost:61,requests:2800}}/>;
}

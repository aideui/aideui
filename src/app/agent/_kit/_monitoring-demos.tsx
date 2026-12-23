"use client";

import { useEffect, useState } from "react";
import { RunWindow, TrendChart, UsageMeter, type UsagePeriod } from "@aideui/core";

export function RunWindowDemo({ preview = false }: { preview?: boolean } = {}) {
  const [now, setNow] = useState(570);
  useEffect(() => {
    if (preview) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;
    const sync = () => {
      window.clearInterval(timer);
      if (preference.matches) return;
      // The sample clock advances one minute per second, cycling through this three-hour range.
      timer = window.setInterval(() => setNow(t => t >= 690 ? 510 : t + 1), 1000);
    };
    sync();
    preference.addEventListener("change", sync);
    return () => { preference.removeEventListener("change", sync); window.clearInterval(timer); };
  }, [preview]);
  const [value, setValue] = useState({ start: 540, end: 600 });
  return <RunWindow title="重建检索索引" label="索引任务" range={{ start: 510, end: 690 }}
    value={value} onChange={setValue} now={preview ? 570 : now} motion={preview ? "none" : "auto"} href="/agent/rate-limit-planner" />;
}

const daily = Array.from({ length: 30 }, (_, i) => ({
  label: (i + 1) + " 日", value: Math.round(380 + 60 * Math.sin(i * 1.6) + 30 * Math.cos(i * .7)),
  previous: Math.round(325 + 45 * Math.sin(i * .7) + i),
}));
const modes = { line: "折线", area: "面积", bar: "柱状" } as const;
function TrendSwitch<T extends string | number>({ label, choices, value, onChange, format }: {
  label: string; choices: T[]; value: T; onChange: (choice: T) => void; format: (choice: T) => string;
}) {
  return <div role="radiogroup" aria-label={label} className="flex gap-0.5">
    {choices.map((choice, i) => <button type="button" key={choice} role="radio" aria-checked={value === choice}
      tabIndex={value === choice ? 0 : -1}
      className="h-6 cursor-pointer rounded-md px-2 text-xs leading-5 font-medium tracking-[0.04em] text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-[160ms] hover:bg-fg-grey-50 aria-checked:bg-foreground/[0.065] aria-checked:text-fg-black"
      onClick={() => onChange(choice)}
      onKeyDown={e => {
        const n = choices.length;
        const next = e.key === "Home" ? 0 : e.key === "End" ? n - 1 :
          ["ArrowLeft", "ArrowUp"].includes(e.key) ? (i + n - 1) % n :
          ["ArrowRight", "ArrowDown"].includes(e.key) ? (i + 1) % n : undefined;
        if (next == null) return;
        e.preventDefault();
        e.currentTarget.parentElement?.querySelectorAll("button")[next]?.focus();
        onChange(choices[next]);
      }}>{format(choice)}</button>)}
  </div>;
}

const spend = [435,415,365,403,334,317,420,482,508,444,427,347,340,416,454,529,508,475,384,408,495,465,528,531,471,364,428,578,529,581];
const priorSpend = [378,343,270,284,343,321,370,382,343,263,305,408,363,389,415,365,243,282,414,375,389,451,437,275,289,435,390,357,414,448];
const tokenMillions = [40.3,36.8,37.5,31.8,31.9,39,40.4,44.6,40.8,36.6,30.1,33.4,42.8,42.6,49.6,50.2,43.7,31.7,35.4,46,41.1,46.6,52.7,49.1,34.2,39.3,55.8,48.2,47.5,53.6];
const requests = [20158,14618,16720,22439,20491,23412,26718,24961,17053,19262,27372,23557,23288,26978,26753,17546,19644,31312,29380,27110,30128,31250,19462,18924,30764,31325,28476,31142,35816,24310];
const compact: Intl.NumberFormatOptions = { notation: "compact", maximumFractionDigits: 1 };
const dollars: Intl.NumberFormatOptions = { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" };
const total = (values: number[]) => values.reduce((sum, n) => sum + n, 0);

export function TrendChartDemo({ preview = false }: { preview?: boolean } = {}) {
  const [variant, setVariant] = useState<keyof typeof modes>("area");
  const [days, setDays] = useState(7);
  const [active, setActive] = useState<number | null>(null);
  const points = spend.slice(0, days).map((value, i) => {
    const day = new Date(Date.UTC(2026, 2, 10 - days + i));
    const label = (day.getUTCMonth() + 1) + "月" + day.getUTCDate() + "日";
    return { label, detailLabel: label + " 周" + "日一二三四五六"[day.getUTCDay()], value, previous: priorSpend[i] };
  });
  const amount = total(points.map(p => p.value));
  const change = amount / total(points.map(p => p.previous)) - 1;
  const volume = total(requests.slice(0, days));
  const cost = points.map((p, i) => 1000 * p.value / requests[i]);
  const metrics = [
    { name: "Tokens", values: tokenMillions.map(n => n * 1e6), value: total(tokenMillions.slice(0, days)) * 1e6, format: compact },
    { name: "请求次数", values: requests, value: volume, format: compact },
    { name: "每千次请求费用", values: cost, value: 1000 * amount / volume, format: dollars },
  ];
  const shared = { activeIndex: preview ? null : active, onActiveIndexChange: setActive, motion: preview ? "none" : "auto" } as const;
  return <section inert={preview} className="forge-surface-card @container grid w-full min-w-0 max-w-[580px] grid-cols-1 gap-3 text-fg-black">
    <div className="rounded-[10px] bg-background px-4 pt-3.5 pb-3 shadow-xs ring-1 ring-inset ring-fg-grey-200">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="text-[13px] leading-5 font-medium text-fg-grey-700">AI 费用</h3>
          <div className="mt-0.5 flex items-center gap-2 text-2xl leading-8 font-medium tracking-[-0.02em] tabular-nums">
            {amount.toLocaleString("en-US", { ...dollars, ...compact }).replace(/K$/, "k")}
            <span className="rounded-[5px] bg-fg-green-500/[0.08] px-1.5 py-0.5 text-xs leading-4 tracking-normal text-fg-green-700">
              {change.toLocaleString("en-US", { style: "percent", signDisplay: "always", maximumFractionDigits: 1 })}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <TrendSwitch label="图表类型" choices={Object.keys(modes) as (keyof typeof modes)[]} value={variant}
            onChange={setVariant} format={mode => modes[mode]} />
          <TrendSwitch label="统计周期" choices={[7, 30]} value={days}
            onChange={n => { setActive(null); setDays(n); }} format={n => n + " 天"} />
        </div>
      </div>
      <TrendChart {...shared} label="AI 费用" points={points} variant={variant} formatOptions={{ ...dollars, maximumFractionDigits: 0 }} />
    </div>
    <div className="grid gap-3 @min-[440px]:grid-cols-3">
      {metrics.map(({ name, values, value, format }) => <div key={name} className="grid min-w-0 grid-cols-[1fr_1.5fr] items-center gap-3 rounded-[10px] bg-background px-3.5 py-3.5 shadow-xs ring-1 ring-inset ring-fg-grey-200 @min-[440px]:block @min-[440px]:pt-3">
        <div className="@min-[440px]:mb-3">
          <h4 className={name === "Tokens" ? "text-xs leading-4 text-fg-grey-700" : "text-xs leading-4 tracking-[0.04em] text-fg-grey-700"}>{name}</h4>
          <div className="mt-0.5 text-[15px] leading-6 font-medium tabular-nums">{value.toLocaleString("en-US", format).replace(/K$/, "k")}</div>
        </div>
        <TrendChart {...shared} label={name} locale="en" variant="sparkline" formatOptions={format}
          points={points.map((p, i) => ({ label: p.label, value: values[i] }))} />
      </div>)}
    </div>
  </section>;
}

const monthWeights = [249, 349, 325, 122, 206, 361, 392, 385, 392, 351, 153, 210, 329, 395, 454, 522, 410, 151, 169, 522, 489, 484];
const periods: UsagePeriod[] = [
  { label: "本月", amounts: [3980, 1640, 1120, 680], limits: [8, 3.2, 12], weights: monthWeights, slots: 30 },
  { label: "上月", amounts: [4260, 2670, 1580, 1490], limits: [7, 2.9, 10], weights: daily.map(day => day.value), slots: 30 },
  { label: "近 7 天", amounts: [1320, 660, 160], limits: [8, 3.2, 12], weights: monthWeights.slice(-7), slots: 7 },
].map(p => {
  const total = p.amounts.reduce((a, b) => a + b, 0);
  const sum = p.weights.reduce((a, b) => a + b, 0);
  let used = 0;
  return {
    label: p.label, credits: 10000,
    categories: (p.slots === 7 ? ["对话", "搜索", "API"] : ["对话", "搜索", "图片", "API"]).map((name, i) => ({ name, used: p.amounts[i] })),
    dailySlots: p.slots,
    daily: p.weights.map((weight, i) => {
      const value = i === p.weights.length - 1 ? total - used : Math.round(weight / sum * total);
      used += value;
      return { label: (p.slots === 7 ? i + 16 : i + 1) + " 日", value };
    }),
    limits: ["席位", "存储", "项目"].map((name, i) => ({ name, used: p.limits[i], max: [10, 5, Infinity][i], unit: i === 1 ? "GB" : undefined })),
  };
});

export function UsageMeterDemo({ preview = false }: { preview?: boolean } = {}) {
  const [info, setInfo] = useState("");
  return <div inert={preview || undefined} className="grid w-full min-w-0 max-w-[460px] grid-cols-1 gap-2">
    <UsageMeter motion={preview ? "none" : "auto"} title="工作区用量" subtitle="专业版 · 9 天后重置" periods={periods} threshold={.8}
      onPeriodChange={() => setInfo("")}
      onUpgrade={period => setInfo(period.label + " · 可增加席位或购买积分，演示不会扣费。")} />
    {info && <div role="status" className="flex items-center gap-2 text-[13px]">{info}
      <button type="button" className="shrink-0 cursor-pointer rounded-md px-2 py-1 hover:bg-fg-grey-100" onClick={() => setInfo("")}>关闭</button>
    </div>}
  </div>;
}

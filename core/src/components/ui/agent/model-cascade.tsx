"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ClockCircleLinear, FolderBoldDuotone } from "../../../icons";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import { panel, percent, well, type RoutingInput } from "./routing-parts";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ModelCascadeProps = {
  /** Tiers in execution order. Human costs are also supplied per thousand. */
  tiers: { id: string; name: string; description: string; latencyMs: number; costPer1k: number; human?: boolean }[];
  requests: (RoutingInput & { tier: string })[];
  /** An in-flight request is not yet included in the rolling totals. */
  pending?: RoutingInput & { tier?: string };
  /** Keep per-review fees visible but exclude them from model spending. */
  modelCostsOnly?: boolean;
  preview?: boolean;
  baseline?: string;
  window?: number;
  locale?: AgentLocale;
  className?: string;
};

const money = (value: number) => "$" + value.toFixed(value > 0 && value < 0.01 ? 4 : 2);
const time = (ms: number) => ms >= 60000 ? +(ms / 60000).toFixed(1) + " min" : ms >= 1000 ? +(ms / 1000).toFixed(1) + " s" : +ms.toFixed(1) + " ms";

const colors = ["text-fg-black", "text-fg-violet-600", "text-fg-red-500", "text-fg-green-700"];
const ease = "cubic-bezier(.32,.72,.24,1)";

function Mark({ index, busy }: { index: number; busy?: boolean }) {
  return <span aria-hidden className={cn("grid size-4 shrink-0 grid-cols-3 grid-rows-3 gap-[1.5px] p-0.5", colors[index % colors.length])}>
    {Array.from(index === 0 ? "111010101" : index === 1 ? "111010111" : "111111111", (bit, i) =>
      <span key={i} style={{ animationDelay: i * 120 + "ms" }} className={cn("rounded-[.5px]", bit === "1" && "bg-current", busy && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} />)}
  </span>;
}

function Swap({ revision, delay, children }: { revision?: string; delay: number; children: ReactNode }) {
  const node = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [layers, setLayers] = useState<{ revision?: string; current: ReactNode; old?: ReactNode }>({ revision, current: children });
  if (layers.revision !== revision) setLayers({ revision, current: children, old: layers.current });
  useLayoutEffect(() => {
    const layers = node.current?.children;
    if (reduced || !layers || layers.length < 2) return;
    const exit = layers[0].animate?.([{ opacity: 1 }, { opacity: 0, transform: "translateY(-6px)", filter: "blur(3px)" }], { duration: 260, delay, easing: "ease", fill: "both" });
    const enter = layers[1].animate?.([{ opacity: 0, transform: "translateY(6px)", filter: "blur(3px)" }, { opacity: 1, transform: "none", filter: "none" }], { duration: 460, delay: delay + 120, easing: ease, fill: "both" });
    if (exit) exit.onfinish = () => setLayers(state => state.revision === revision ? { ...state, old: undefined } : state);
    return () => { exit?.cancel(); enter?.cancel(); };
  }, [revision, delay, reduced]);
  return <div ref={node} className="relative min-w-0">
    {!reduced && layers.old && <div aria-hidden className="absolute inset-0 opacity-0">{layers.old}</div>}
    <div>{children}</div>
  </div>;
}

function NewPixel() {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    if (reduced) return;
    const slide = ref.current?.animate?.([{ opacity: 0, transform: "translateX(14px)", easing: ease }, { opacity: 1, offset: .7, easing: ease }, { opacity: 1, transform: "none" }], { duration: 560 });
    return () => slide?.cancel();
  }, [reduced]);
  return <span ref={ref} className="block size-full bg-current" />;
}

function NumberRoll({ value }: { value: string }) {
  return <span className="inline-flex items-center tabular-nums" dir="ltr">
    <span className="sr-only">{value}</span>
    {Array.from(value, (char, i) => /[0-9]/.test(char)
      ? <span key={value.length-i} aria-hidden className="h-[1.2em] overflow-hidden leading-[1.2]">
        <span className="flex flex-col motion-safe:transition-transform motion-safe:duration-[520ms]" style={{ transform: "translateY(-" + char + "0%)", transitionTimingFunction: ease }}>
          {Array.from("0123456789", digit => <span key={digit}>{digit}</span>)}
        </span>
      </span> : <span aria-hidden key={value.length-i}>{char}</span>)}
  </span>;
}

function Stat({ label, value, comparison, saved }: { label: string; value: string; comparison?: string; saved?: boolean }) {
  return <div className="flex min-h-[57.5px] min-w-0 flex-col justify-center rounded-lg bg-background px-2 text-fg-black shadow-sm ring-1 ring-inset ring-fg-grey-100 @min-[420px]:px-3">
    <span className="truncate text-[11px] leading-4 text-fg-grey-600" title={label}>{label}</span>
    <div className={cn("mt-1 flex flex-wrap items-center gap-x-1 text-[15px] font-medium leading-[22px]", saved && "text-fg-green-700")}>
      <NumberRoll value={value} />{comparison && <span className="text-xs font-normal text-fg-grey-600">{comparison}</span>}
    </div>
  </div>;
}

function Trace({ path, level, stop }: { path: string; level: number; stop: number }) {
  const node = useRef<SVGPathElement>(null);
  useLayoutEffect(() => {
    const trace = node.current;
    if (!trace?.getTotalLength) return;
    const length = trace.getTotalLength();
    const duration = stop <= 0 ? 1000 : level === 0 ? 609 : 391 / stop;
    const delay = level === 0 ? 0 : 609 + (level - 1) * duration;
    const animation = trace.animate?.([{ strokeDashoffset: "18" }, { strokeDashoffset: String(-length - 18) }],
      { duration, delay, easing: "cubic-bezier(.45,0,.25,1)", fill: "both" });
    return () => animation?.cancel();
  }, [path, level, stop]);
  return <path ref={node} d={path} stroke="currentColor" strokeDasharray="18 10000" strokeDashoffset="18" />;
}

function Wire({ level, count, stop, revision }: { level: number; count: number; stop: number; revision?: string }) {
  const reduced = useReducedMotion();
  const height = 30 + (count - 1) * 67;
  const d = "M0 " + height + "h12q12 0 12 -12V12Q24 0 36 0H48";
  const line = (path: string, x: number, y: number, vertical: boolean) => <>
    <path d={path} stroke="currentColor" strokeOpacity=".32" strokeDasharray={level ? "4 4" : undefined} />
    {revision !== undefined && !reduced && <Trace key={revision} path={path} level={level} stop={stop} />}
    <g stroke="currentColor" strokeOpacity=".55" strokeWidth="1.5" fill="var(--background)">
      <circle cx="0" cy={vertical ? 0 : height} r="3.5" /><circle cx={x} cy={y} r="3.5" />
    </g>
  </>;
  return <>
    {!level && <svg aria-hidden width="48" height={height} fill="none" className="pointer-events-none absolute -left-12 top-[26px] hidden overflow-visible @min-[640px]:block">{line(d,48,0,false)}</svg>}
    <svg aria-hidden width="1" height="22" fill="none" className={cn("pointer-events-none absolute -top-[22px] left-[26px] overflow-visible", !level && "@min-[640px]:hidden")}>{line("M0 0V22",0,22,true)}</svg>
  </>;
}

export function ModelCascade({ tiers, requests, pending, modelCostsOnly, preview, baseline, window = 120, locale = "zh", className }: ModelCascadeProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const data = requests.slice(-Math.max(1, window)).filter(r => tiers.some(tier => tier.id === r.tier));
  const current = pending ?? data.at(-1);
  const stop = pending ? Math.max(0, tiers.findIndex(tier => tier.id === pending.tier))
    : tiers.findIndex(tier => tier.id === data.at(-1)?.tier);
  const base = tiers.find(tier => tier.id === baseline) ?? [...tiers].reverse().find(tier => !tier.human);
  const groups = tiers.map(tier => data.filter(r => r.tier === tier.id));
  const costs = data.map(r => tiers.slice(0, tiers.findIndex(tier => tier.id === r.tier) + 1));
  const expense = costs.reduce((sum, route) => sum + route.reduce((n, tier) => n + (modelCostsOnly && tier.human ? 0 : tier.costPer1k), 0), 0) / (data.length || 1);
  const times = costs.map(route => route.reduce((n, tier) => n + tier.latencyMs, 0)).sort((a,b) => a - b);
  const median = (times[Math.floor(times.length / 2)] + times[Math.floor((times.length - 1) / 2)]) / 2;
  const columns = Math.max(46, Math.ceil(Math.max(0, ...groups.map(g => g.length)) / 4));
  const reading = (tiers[stop]?.name ?? "—") + t(" 正在读取", " is reading");
  const heading = "flex h-11 min-w-0 items-center gap-2.5 px-1.5 pt-1.5 pb-0.5 leading-4";
  const tag = "flex items-center gap-1 rounded-md bg-fg-black/[.055] px-1.5 text-[11px] leading-5 text-fg-grey-700";
  return <section className={cn("@container mx-auto w-full max-w-[772px]", className)}>
    <div className="grid gap-x-12 gap-y-[22px] @min-[640px]:grid-cols-[minmax(0,36fr)_minmax(0,58fr)]">
      <div className={cn(panel, "flex h-[200px] min-w-0 flex-col gap-2 self-center p-1.5 @min-[640px]:[grid-row:1/span_var(--rows)]")}
        style={{ "--rows": Math.max(1,tiers.length) } as React.CSSProperties}>
        <Swap revision={current?.id} delay={0}>
          <div className={heading}>
            <span className="grid size-7 shrink-0 place-items-center rounded-lg shadow-sm ring-1 ring-fg-grey-200">{current?.icon ?? <FolderBoldDuotone size={16} />}</span>
            <div className="min-w-0"><div className="truncate font-medium">{current?.source ?? "—"}</div><div className={cn("mt-0.5 text-xs leading-[18px] text-fg-grey-600",labelTracking(t("刚收到","Just came in")))}>{t("刚收到", "Just came in")}</div></div>
          </div>
        </Swap>
        <div className={cn(well, "h-24 px-3 py-2.5 text-xs leading-[18px]")}>
          <Swap revision={current?.id} delay={70}><p className="truncate font-medium" title={current?.title}>{current?.title ?? "—"}</p></Swap>
          <Swap revision={current?.id} delay={140}><p className="mt-1 line-clamp-3 text-fg-grey-700">{current?.text}</p></Swap>
        </div>
        <div className="rounded-lg px-2.5 py-2 shadow-sm ring-1 ring-inset ring-fg-grey-100">
          <Swap revision={current?.id + (pending ? "-reading" : "-done")} delay={210}>
            <div className="flex items-center gap-2">
              <Mark index={Math.max(0,stop)} busy={!!pending && !preview} />
              <code className="min-w-0 flex-1 truncate text-[11px]" title={pending ? reading : current?.output}>{pending ? reading : current?.output ?? "—"}</code>
              {!pending && <span className={cn("max-w-[42%] truncate rounded-[5px] bg-current/10 px-1.5 text-[11px] leading-[18px]",colors[stop % colors.length])}>{tiers[stop]?.name ?? "—"}</span>}
            </div>
          </Swap>
        </div>
      </div>
      {tiers.map((tier, i) => {
        const price = money(tier.costPer1k / (tier.human ? 1000 : 1)) + (tier.human ? t(" / 次", " each") : " / 1k");
        const share = percent(groups[i].length, data.length);
        const busy = !preview && i <= stop;
        return <div key={tier.id} className={cn(panel, "relative flex min-w-0 flex-col gap-2 p-1.5 @min-[640px]:col-start-2")}>
          <div className={cn("absolute inset-0 pointer-events-none", colors[i % colors.length])}><Wire level={i} count={tiers.length} stop={stop} revision={busy ? pending?.id : undefined} /></div>
          <div className={heading}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg bg-current/10",colors[i % colors.length])}><Mark index={i} busy={!!pending && busy} /></span>
            <div className="min-w-0 flex-1">
              <div className={cn("truncate font-medium", labelTracking(tier.name))} title={tier.name}>{tier.name}</div>
              <div className={cn("mt-0.5 truncate text-xs leading-[18px] text-fg-grey-600", labelTracking(tier.description))} title={tier.description}>{tier.description}</div>
            </div>
            <div className="hidden gap-1 @min-[410px]:flex">
              <span className={tag}><ClockCircleLinear size={12} /><span className="sr-only">{t("耗时", "Takes")}</span>{time(tier.latencyMs)}</span>
              <span className={tag}><span aria-hidden className="grid size-2.5 place-items-center rounded-full border text-[8px] leading-none">$</span><span className="sr-only">{t("成本", "Costs")}</span>{price}</span>
            </div>
            <div className="flex min-w-10 justify-end text-[15px] font-medium"><NumberRoll value={share} /></div>
          </div>
          <div className="px-2 text-xs text-fg-grey-700 @min-[410px]:hidden">{time(tier.latencyMs)} · {price}</div>
          <div className={cn(well, "grid h-[52px] grid-rows-4 content-start gap-y-0.5 px-2.5 py-2", colors[i % colors.length])}
            style={{ gridTemplateColumns: "repeat(" + columns + ", minmax(0, 1fr))" }} role="img" aria-label={tier.name + " " + groups[i].length + " / " + data.length}>
            {groups[i].map((r,j) => <span key={r.id} style={{ opacity: .3 + .7 * (j+1) / groups[i].length }} className="w-[78%]">
              {r === current && busy ? <NewPixel /> : <span className="block size-full bg-current" />}
            </span>)}
          </div>
        </div>;
      })}
      <div className="-mt-1 grid grid-cols-3 gap-1.5 @min-[640px]:col-start-2">
        <Stat label={modelCostsOnly ? t("模型费 / 千次", "Model cost per 1k") : t("每千次成本", "Cost per 1k")} value={data.length ? money(expense) : "—"} comparison={base && "vs " + money(base.costPer1k)} />
        <Stat label={t("中位耗时", "Median time")} value={data.length ? time(median) : "—"} comparison={base && "vs " + time(base.latencyMs)} />
        <Stat saved={!!base && expense < base.costPer1k && !!data.length} label={t("节省", "Saved")} value={base?.costPer1k && data.length ? percent(base.costPer1k - expense, base.costPer1k) : "—"} />
      </div>
      <span role="status" className="sr-only">{current && [current.title, pending ? reading : current.output, !pending && tiers[stop]?.name].filter(Boolean).join(" · ")}</span>
    </div>
  </section>;
}

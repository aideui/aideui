"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";
import { ArrowRightUpLinear, CheckCircleLinear, MagniferLinear } from "../../../icons";
import { AnimatedNumber } from "../../../internal/animated-number";
import type { MotionPreference } from "../../../lib/motion";

export type CacheFlowProps = {
  title: string;
  subtitle?: string;
  ranges: { id: string; label: string; description: string; previousHitRate?: number;
    sources: { id: string; label: string; icon?: ReactNode; rate: number; hitRate: number }[];
    models: { id: string; label: string; share: number; errorRate: number }[];
  }[];
  range?: string;
  defaultRange?: string;
  onRangeChange?: (id: string) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));
const rate = (n: number) => +n.toFixed(1) + " /s";

export function CacheFlow({ title, subtitle, ranges, range, defaultRange, onRangeChange, locale = "zh", motion = "auto", className }: CacheFlowProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [selected, select] = useState(defaultRange);
  const [source, follow] = useState<string>();
  const reduced = useReducedMotion(motion);
  const graph = useRef<SVGSVGElement>(null);
  const period = ranges.find(r => r.id === (range ?? selected)) ?? ranges[0];
  const inputs = period?.sources ?? [];
  const routes = period?.models ?? [];
  const others = (count: number) => t("其他 " + count + " 项", count + " others");
  const sources = inputs.length > 6 ? [...inputs].sort((a,b) => b.rate - a.rate) : inputs;
  if (sources.length > 6) {
    const tail = sources.splice(5);
    const rate = tail.reduce((sum,s) => sum + Math.max(0,s.rate), 0);
    const hitRate = tail.reduce((sum,s) => sum + Math.max(0,s.rate) * clamp(s.hitRate), 0) / (rate || 1);
    sources.push({ id: "__other_sources", label: others(tail.length), rate, hitRate });
  }
  const uniform = routes.every(m => m.share <= 0);
  const models = routes.length > 4 ? routes.map(m => ({ ...m, share: uniform ? 1 : Math.max(0,m.share) })).sort((a,b) => b.share - a.share) : routes;
  if (models.length > 4) {
    const tail = models.splice(3);
    const share = tail.reduce((sum,m) => sum + m.share, 0);
    const errorRate = tail.reduce((sum,m) => sum + m.share * clamp(m.errorRate), 0) / (share || 1);
    models.push({ id: "__other_models", label: others(tail.length), share, errorRate });
  }
  const focus = sources.find(s => s.id === source);
  const total = sources.reduce((sum, s) => sum + Math.max(0, s.rate), 0);
  const hits = sources.reduce((sum, s) => sum + Math.max(0, s.rate) * clamp(s.hitRate), 0);
  const requests = focus ? Math.max(0, focus.rate) : total;
  const ratio = focus ? clamp(focus.hitRate) : hits / (total || 1);
  const misses = requests * (1 - ratio);
  const weight = models.reduce((sum, m) => sum + Math.max(0, m.share), 0);
  const shares = models.map(m => weight ? Math.max(0, m.share) / weight : 1 / models.length);
  const errors = models.reduce((sum, m, i) => sum + misses * shares[i] * clamp(m.errorRate), 0);
  const delta = (ratio - (period?.previousHitRate ?? ratio)) * 100;
  useEffect(() => {
    const svg = graph.current;
    if (!svg || reduced || !svg.animate) return;
    const animations = [...svg.querySelectorAll("[data-flow]")].map(path => path.animate(
      [{ strokeDashoffset: Number(path.getAttribute("data-flow")) }, { strokeDashoffset: Number(path.getAttribute("data-flow")) - 64 }], { duration: 3500, iterations: Infinity }));
    let visible = true;
    const update = () => animations.forEach(a => visible && !document.hidden ? a.play() : a.pause());
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      update();
    });
    observer?.observe(svg);
    document.addEventListener("visibilitychange", update);
    update();
    return () => { animations.forEach(a => a.cancel()); observer?.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, [period, reduced, source]);
  const hit = t("缓存命中", "Cache hit");
  const miss = t("未命中", "Miss");
  const answered = t("已回复", "Answered");
  const failed = t("错误", "Errors");
  const tag = cn("absolute flex h-6 -translate-y-1/2 items-center gap-1 rounded-[7px] px-1.5 text-xs leading-6 font-medium [&>svg]:shrink-0",
    !reduced && "transition-opacity duration-[260ms]");
  const surface = "bg-background shadow-xs ring-1 ring-fg-black/[.06]";
  const button = cn("max-w-full cursor-pointer rounded-md px-2 text-xs font-medium hover:bg-fg-black/[.08] focus-visible:outline-2 focus-visible:outline-offset-2",
    !reduced && "transition-colors duration-[160ms]");
  // One common scale keeps every outgoing band as wide as its incoming traffic.
  const scale = 112 / (total || 1);
  const hitHeight = hits * scale;
  const missHeight = (total - hits) * scale;
  const missTop = 86 + hitHeight;
  const allErrors = models.reduce((sum, model, i) => sum + missHeight * shares[i] * clamp(model.errorRate), 0);
  const successHeight = hitHeight + missHeight - allErrors;
  const errorY = 212 - allErrors / 2;
  const gap = Math.min(38, (198 - missHeight) / Math.max(1, models.length - 1));
  let modelTop = 232 - missHeight - gap * (models.length - 1);
  let target = 34 + hitHeight;
  let errorTarget = errorY - allErrors / 2;
  let missStart = missTop;
  const lanes = models.map((model, i) => {
    const height = shares[i] * missHeight;
    const bad = height * clamp(model.errorRate);
    const lane = { model, top: modelTop, height, bad, target, errorTarget, missStart };
    modelTop += height + gap;
    missStart += height;
    target += height - bad;
    errorTarget += bad;
    return lane;
  });
  let start = 120 - (112 + (sources.length - 1) * 10) / 2;
  let hitY = 34;
  let missY = missTop;
  const origins = sources.map(s => {
    const height = Math.max(0, s.rate) * scale;
    const h = height * clamp(s.hitRate);
    const row = { s, top: start, height, h, hitY, missY, dim: !!focus && focus !== s };
    start += height + 10;
    hitY += h;
    missY += height - h;
    return row;
  });
  // Keep the labels tappable even when adjacent sources have negligible traffic.
  let last = 0;
  const centers = origins.map(({ top, height }, i) => {
    last = Math.min(226 - (origins.length - i - 1) * 26, Math.max(last + 26, top + height / 2));
    return last;
  });
  function path(key: string, label: string, x: number, y: number, x2: number, y2: number, height: number, dim: boolean, error = false) {
    if (height <= 0) return null;
    const mid = (x + x2) / 2;
    const rows = Math.max(1, Math.round(height / 6.5));
    const d = "M" + x + " " + y + " C" + mid + " " + y + " " + mid + " " + y2 + " " + x2 + " " + y2;
    return <g key={key} opacity={dim ? .12 : 1} className={cn(error ? "text-fg-red" : "text-foreground", !reduced && "transition-opacity duration-[260ms]")}>
      <title>{label + " · " + rate(height / scale)}</title>
      <path d={d} stroke="transparent" strokeWidth={Math.max(8, height)} />
      {Array.from({ length: rows }, (_, j) => {
        const phase = (Math.round(y * 3 + y2) + j * 23) % 64;
        return <g key={j} transform={"translate(0 " + ((j + .5) / rows - .5) * height + ")"} strokeWidth="3" stroke="currentColor" pointerEvents="none">
          <path d={d} strokeDasharray="2 4" opacity={error ? .28 : .09} />
          <path d={d} data-flow={phase} strokeDasharray="2 4 2 4 2 50" strokeDashoffset={phase} opacity=".72" />
        </g>;
      })}
    </g>;
  }
  function bar(x: number, top: number, height: number, dim = false, error = false) {
    return <rect x={x - 1.5} y={top} width={3} height={Math.max(3, height)} rx={1.5} fill="currentColor" opacity={dim ? .2 : 1}
      className={cn(error ? "text-fg-red" : "text-foreground", !reduced && "transition-opacity duration-[260ms]")} />;
  }
  function number(value: number, digits: number, suffix: string) {
    if (!Number.isFinite(value)) return "—";
    return <span dir="ltr" className="inline-flex items-baseline gap-0.5 tabular-nums">
      <span className="sr-only">{value.toFixed(digits) + suffix}</span>
      <span aria-hidden className="inline-flex"><AnimatedNumber value={value} motion={motion} locale={locale}
        formatOptions={{ minimumFractionDigits: digits, maximumFractionDigits: digits }} /></span>
      <span aria-hidden className="text-xs leading-4 font-normal text-fg-grey-700">{suffix}</span>
    </span>;
  }
  return <section aria-label={title} className={cn("forge-surface-card @container mx-auto flex w-full min-w-0 max-w-[772px] flex-col gap-3 rounded-xl bg-background px-4 pt-3.5 pb-4 text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200", className)}>
    <header className="flex min-h-7 flex-wrap items-center gap-2">
      <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-0.5">
        {Array.from("010111010", (bit,i) => <span key={i} className={cn("rounded-[1px]", bit === "1" && "bg-foreground")} />)}
      </span>
      <h3 className={cn("truncate font-medium", labelTracking(title))}>{title}</h3>
      {subtitle && <span className={cn("hidden truncate border-l border-fg-grey-200 pl-2 text-xs text-fg-grey-700 @min-[388px]:inline", labelTracking(subtitle))}>{subtitle}</span>}
      <div role="radiogroup" aria-label={t("统计周期", "Period")} className="ml-auto flex max-w-full flex-wrap gap-0.5">
        {ranges.map((r,i) => <button key={r.id} type="button" role="radio" aria-checked={r === period} tabIndex={r === period ? 0 : -1}
          className={cn(button, "min-h-6 text-fg-grey-700 aria-checked:bg-fg-black/[.05] aria-checked:text-fg-black", labelTracking(r.label))}
          onClick={() => { select(r.id); follow(undefined); onRangeChange?.(r.id); }}
          onKeyDown={event => {
            const step = ["ArrowRight","ArrowDown"].includes(event.key) ? 1 : ["ArrowLeft","ArrowUp"].includes(event.key) ? -1 : 0;
            if (!step && event.key !== "Home" && event.key !== "End") return;
            event.preventDefault();
            const next = event.key === "Home" ? 0 : event.key === "End" ? ranges.length - 1 : (i + step + ranges.length) % ranges.length;
            (event.currentTarget.parentElement?.children[next] as HTMLButtonElement)?.focus();
            select(ranges[next].id); follow(undefined); onRangeChange?.(ranges[next].id);
          }}>{r.label}</button>)}
      </div>
    </header>
    <div role="status">
      <div className="flex h-[34px] items-center gap-2 text-[22px] leading-[30px] font-medium">
        {number(requests ? 100 * ratio : NaN, 1, "%")}
        {!focus && requests > 0 && period?.previousHitRate !== undefined && <span className={cn("inline-flex items-center gap-0.5 rounded-[5px] px-1.5 text-xs leading-5", delta >= 0 ? "bg-fg-green-500/10 text-fg-green-700" : "bg-fg-red/10 text-fg-red")}>
          <ArrowRightUpLinear aria-hidden size={12} className={delta < 0 ? "rotate-90" : undefined} />
          <span className="sr-only">{delta < 0 ? "-" : "+"}</span>{Math.abs(delta).toFixed(1)} {t("个百分点", "pts")}
        </span>}
      </div>
      <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700 wrap-anywhere">{focus && focus.label + " · "}{period?.description}</p>
    </div>
    <div className="relative mt-0.5 h-60" dir="ltr" role="img" aria-label={[hit, (ratio * 100).toFixed(1) + "%", ...sources.map(s => s.label + " " + rate(s.rate)), miss, rate(misses), ...models.map((m,i) => m.label + " " + rate(misses * shares[i])), failed, rate(errors)].join(", ")}>
      <svg aria-hidden className="absolute size-full" viewBox="0 0 740 240" preserveAspectRatio="none" ref={graph} fill="none">
        {origins.map(({s, top, height, h, hitY, missY, dim}) => <g key={s.id}>
          {path("hit", s.label + " → " + hit, 112, top + h / 2, 280.67, hitY + h / 2, h, dim)}
          {path("miss", s.label + " → " + miss, 112, top + (height + h) / 2, 280.67, missY + (height - h) / 2, height - h, dim)}
          {path("answered", s.label + " → " + answered, 284.67, hitY + h / 2, 626, hitY + h / 2, h, dim)}
          {lanes.map(({ model, top: modelY, height: modelHeight, bad, target, errorTarget, missStart }) => {
            const fraction = missHeight ? (height - h) / missHeight : 0;
            const center = missHeight ? (missY - missTop + (height - h) / 2) / missHeight : 0;
            const ok = modelHeight - bad;
            const name = s.label + " → " + model.label;
            return <g key={model.id}>
              {path("model", name, 284.67, missStart + center * modelHeight, 453.33, modelY + center * modelHeight, modelHeight * fraction, dim)}
              {path("success", name + " → " + answered, 457.33, modelY + center * ok, 626, target + center * ok, ok * fraction, dim)}
              {path("error", name + " → " + failed, 457.33, modelY + ok + center * bad, 626, errorTarget + center * bad, bad * fraction, dim, true)}
            </g>;
          })}
          {bar(110, top, height, dim)}
        </g>)}
        {bar(282.67, 34, hitHeight)}{bar(282.67, missTop, missHeight)}
        {lanes.map(lane => <g key={lane.model.id}>{bar(455.33, lane.top, lane.height)}</g>)}
        {bar(628, 34, successHeight)}{bar(628, errorY - Math.max(3, allErrors) / 2, allErrors, false, true)}
      </svg>
      <div aria-hidden className="pointer-events-none">
        {origins.map(({s,dim},i) => <span key={s.id} className={cn(tag, surface, "right-[86.5%] max-w-[13.5%]", dim && "opacity-30")} style={{ top: centers[i] }}>
          {s.icon ?? <span className="@min-[620px]:hidden">{s.label[0]}</span>}<span className="hidden truncate @min-[620px]:inline">{s.label}</span>
        </span>)}
        <span style={{top: 14}} className={cn(tag, surface, "left-[38.2%] max-w-[38%] -translate-x-1/2", labelTracking(hit))}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"><ellipse cx="7" cy="3" rx="4" ry="1.6"/><path d="M3 3v8a4 1.6 0 0 0 8 0V3M3 7a4 1.6 0 0 0 8 0"/></svg>
          <span className="truncate">{hit}</span>
        </span>
        <span style={{top: missTop - 20}} className={cn(tag, surface, "left-[38.2%] -translate-x-1/2", labelTracking(miss))}>
          <MagniferLinear size={14} className="text-fg-grey-700" /><span className="hidden @min-[440px]:inline">{miss}</span>
        </span>
        {lanes.map(lane => <span key={lane.model.id} style={{ top: lane.top - 20 }} className={cn(tag, surface, "left-[61.53%] max-w-[22%] -translate-x-1/2", labelTracking(lane.model.label))}>
          <svg width="14" height="14" className="text-fg-grey-700" viewBox="0 0 14 14" fill="none" stroke="currentColor"><circle cx="7" cy="7" r="5.5"/><path d="M5 3v8m4-8v8"/></svg>
          <span className="hidden truncate @min-[440px]:inline">{lane.model.label}</span>
        </span>)}
        <span style={{ top: 34 + successHeight / 2 }} className={cn(tag, surface, "left-[86.25%] max-w-[13.75%]", labelTracking(answered))}><CheckCircleLinear size={14} className="text-fg-green-700"/><span className="hidden truncate @min-[560px]:inline">{answered}</span></span>
        <span style={{ top: errorY }} className={cn(tag,"left-[86.25%] max-w-[13.75%] bg-fg-red/10 text-fg-red", labelTracking(failed))}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"><circle cx="7" cy="7" r="5.5"/><path d="M7 4v4m0 1v1"/></svg>
          <span className="hidden truncate @min-[560px]:inline">{failed}</span>
        </span>
      </div>
    </div>
    <div role="group" aria-label={t("跟踪来源", "Follow source")} className="flex flex-wrap gap-1.5">
      {sources.map(s => <button type="button" key={s.id} title={s.label} aria-pressed={s === focus} onClick={() => follow(s === focus ? undefined : s.id)}
        className={cn(button, labelTracking(s.label), "flex h-[26px] items-center gap-1.5 bg-fg-black/[.05] aria-pressed:bg-foreground aria-pressed:text-background")}>{s.icon}<span className="truncate">{s.label}</span></button>)}
    </div>
    <dl className="grid grid-cols-1 gap-1.5 @min-[300px]:grid-cols-3">
      {[[t("请求", "Requests"), number(Math.round(requests), 0, " /s")],
        [t("转交模型", "To a model"), number(Math.round(misses), 0, " /s")],
        [failed, number(requests ? 100 * errors / requests : NaN, 2, "%")]].map(([name, value], i) =>
        <div key={i} className="flex min-h-[58px] min-w-0 flex-col justify-center rounded-lg px-3 ring-1 ring-inset ring-fg-grey-200">
          <dt className={cn("truncate text-xs leading-4 text-fg-grey-700", labelTracking(name))}>{name}</dt>
          <dd className="mt-0.5 text-[15px] leading-[22px] font-medium">{value}</dd>
        </div>)}
    </dl>
  </section>;
}

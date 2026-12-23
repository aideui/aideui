"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type TokenWeek = {
  date: string;
  value: number;
  event?: { icon: ReactNode; label: string; highlight?: boolean };
};
export type ForecastWeek = { date: string; value: number; likely: [number, number]; possible: [number, number] };
export type TokenForecastProps = {
  title: ReactNode;
  history: TokenWeek[];
  forecast: ForecastWeek[];
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};
const fmt = (v: number) => v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
function weekOf(date: string, locale: AgentLocale) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  const start = new Date(date + "T00:00:00Z");
  if (!Number.isFinite(start.getTime())) return date;
  const day = start.toLocaleDateString(locale === "zh" ? "zh-CN" : "en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return pick(locale, day + "当周", "Week of " + day);
}

function useForecastPlot(months: number, count: number, reduced: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(536);
  useLayoutEffect(() => {
    const plot = ref.current;
    if (!plot || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) resize(entry.contentRect.width);
    });
    observer.observe(plot);
    return () => observer.disconnect();
  }, [months, count]);

  useLayoutEffect(() => {
    const plot = ref.current;
    if (!plot?.animate || reduced) return;
    const animations: Animation[] = [];
    const play = (part: string, frames: Keyframe[], duration: number, delay: number, options?: KeyframeAnimationOptions) => {
      plot.querySelectorAll(`[data-part="${part}"]`).forEach((element, index) => {
        animations.push(element.animate(frames, { duration, fill: "backwards", easing: "cubic-bezier(.32,.72,.24,1)",
          delay: delay + (part === "dot" ? Math.min(index, 2) * 90 : 0), ...options }));
      });
    };
    const draw = [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }];
    const sweep = [{ clipPath: "inset(-20px 100% -20px 0)" }, { clipPath: "inset(-20px -20px -20px 0)" }];
    const pop = [{ opacity: 0, transform: "scale(.2)" }, { opacity: 1, transform: "none" }];
    play("past", draw, 1100, 120);
    play("area", sweep, 1300, 200);
    play("rule", [{ opacity: 0 }, { opacity: 1 }], 500, 900, { easing: "ease" });
    play("event", [{ opacity: 0, transform: "translateY(-6px)" }, { opacity: 1, transform: "none" }], 420, 1000);
    play("since", draw, 500, 1150);
    play("dot", pop, 320, 1500);
    play("end", pop, 360, 1650);
    play("forecast", sweep, 1000, 1750);
    play("halo", [{ opacity: .9, transform: "scale(.5)" }, { opacity: 0, transform: "scale(1.5)", offset: .7 },
      { opacity: 0, transform: "scale(1.5)" }], 2400, 2000, { easing: "ease-out", iterations: Infinity, fill: "none" });
    return () => animations.forEach(animation => animation.cancel());
  }, [months, count, reduced]);
  return { ref, width };
}

export function TokenForecast({ title, history, forecast, locale = "zh", motion = "auto", className }: TokenForecastProps) {
  const [months, set] = useState(6);
  const [date, inspect] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const past = history.slice(-Math.max(1, (months * 52) / 12 - forecast.length));
  const weeks = [...past, ...forecast];
  const last = past.at(-1),
    end = forecast.at(-1);
  const pattern = useId();
  const [eventDate, setEventDate] = useState<string>();
  const { ref, width } = useForecastPlot(months, past.length, useReducedMotion(motion));
  const plotWidth = width - 50;
  const peak = Math.max(1, ...past.map(w => w.value), ...forecast.map(w => Math.max(w.value, w.possible[1])));
  const unit = 10 ** Math.floor(Math.log10(peak / 7));
  const tick = Math.ceil(peak / 7 / unit) * unit;
  const x = (i: number) => 44 + i * plotWidth / Math.max(1, weeks.length - 1);
  const y = (v: number) => 282 - (v / (tick * 7)) * 248;
  const point = (v: number, i: number) => x(i) + "," + y(v);
  const pivot = past.findIndex(w => w.event?.highlight);
  const milestone = history.find(w => w.event?.highlight);
  const change = (a: number, b: number) => {
    const percent = Math.round((b / a - 1) * 100);
    return (percent > 0 ? "+" : "") + percent + "%";
  };
  const index = weeks.findIndex(w => w.date === date);
  const selected = weeks[index] ?? last;
  const details = selected && selected.date + " · " + fmt(selected.value) + " tokens" +
    ("likely" in selected ? " · " + text("较可能 ", "Likely ") + selected.likely.map(fmt).join("–") +
      " · " + text("可能 ", "Possible ") + selected.possible.map(fmt).join("–") : selected.event ? " · " + selected.event.label : "");
  const historyPoints = past.map((w, i) => point(w.value, i));
  const fan = (band: "likely" | "possible") => [
    historyPoints.at(-1),
    ...forecast.map((w, i) => point(w[band][1], past.length + i)),
    ...forecast.map((w, i) => point(w[band][0], past.length + i)).reverse(),
  ].join(" ");
  const current = past.length - 1;
  const firstLine = pivot >= 0 ? historyPoints.slice(0, pivot + 1) : historyPoints;
  const area = [point(0, 0), ...historyPoints, point(0, current)].join(" ");
  const openEvent = eventDate === selected?.date && selected && "event" in selected ? selected.event : undefined;
  const ahead = selected && "likely" in selected;
  const tipWidth = openEvent ? 150 : ahead ? 198 : 136;
  const anchor = x(index);
  const tipLeft = openEvent ? anchor - tipWidth / 2 : anchor + tipWidth + 14 > width ? anchor - tipWidth - 12 : anchor + 12;
  const showEvent = (date?: string) => { setEventDate(date); inspect(date); };
  const readAt = (node: HTMLElement, clientX: number) => {
    const r = node.getBoundingClientRect();
    const i = Math.round(((clientX - r.left) * width / r.width - 44) * (weeks.length - 1) / plotWidth);
    setEventDate(undefined);
    inspect(weeks[i]?.date);
  };
  const metric = "min-w-0 rounded-[9px] bg-foreground/[.035] px-3 py-2.5 text-xs dark:bg-foreground/[.05]";
  const amount = "mt-0.5 flex flex-wrap items-center gap-x-[5px] text-xl leading-7 font-medium tracking-[-.02em] tabular-nums";
  return (
    <section aria-label={typeof title === "string" ? title : undefined} className={cn("forge-surface-card @container w-full min-w-0 max-w-[568px] rounded-xl bg-background text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-3.5 pr-3.5 pl-[18px]">
        <h3 dir="auto" className="text-base leading-[22px] font-medium tracking-[-.012em] wrap-anywhere">{title}</h3>
        <div role="group" aria-label={text("时间范围", "Period")} className="flex gap-0.5">
          {[6, 12].map(n => <button key={n} type="button" aria-pressed={months === n}
            onClick={() => { set(n); inspect(undefined); setEventDate(undefined); }}
            className="h-[26px] cursor-pointer rounded-[7px] px-2.5 text-[12.5px] leading-[26px] font-medium text-fg-grey-700 hover:bg-fg-grey-50 focus-visible:outline-2 aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-black motion-safe:transition-colors">
            {n}{text(" 个月", " months")}
          </button>)}
        </div>
      </header>
      {!last ? <p className="p-4 text-fg-grey-700">{text("暂无历史用量", "No usage history")}</p> :
        <div className="px-4 pt-7 pb-4">
          <div className="overflow-x-auto overflow-y-hidden">
            <div ref={ref} key={months} className={cn("relative h-[308px]", months === 12 ? "min-w-[480px]" : "min-w-[304px]")}>
              <svg viewBox={`0 0 ${width} 308`} className="absolute size-full text-xs text-foreground/50" aria-hidden>
                <defs>
                  <pattern id={pattern} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
                    <rect width="2.5" height="7" fill="currentColor" opacity=".14" />
                  </pattern>
                  <linearGradient id={pattern + "-line"} gradientUnits="userSpaceOnUse" x1={44} x2={x(firstLine.length - 1)}>
                    <stop stopColor="currentColor" stopOpacity=".22" /><stop offset="1" stopColor="currentColor" />
                  </linearGradient>
                  <linearGradient id={pattern + "-tint"} x2="0" y2="1">
                    <stop stopColor="currentColor" stopOpacity=".16" /><stop offset="1" stopColor="currentColor" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id={pattern + "-fade"} x2="0" y2="1">
                    <stop stopColor="white" /><stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                  <mask id={pattern + "-past"}><rect x={44} width={plotWidth} y={34} height={248} fill={`url(#${pattern}-fade)`} /></mask>
                  <linearGradient id={pattern + "-fan"}>
                    <stop offset=".5" stopColor="white" /><stop offset=".66" stopColor="white" stopOpacity=".78" />
                    <stop offset=".85" stopColor="white" stopOpacity=".3" /><stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                  <mask id={pattern + "-ahead"}><rect x={x(current)} width={x(weeks.length - 1) - x(current)} height={282} fill={`url(#${pattern}-fan)`} /></mask>
                </defs>
                {Array.from({ length: 8 }, (_, n) => (
                  <g key={n} transform={`translate(0,${y(tick * n)})`}>
                    <path d={`M44 0H${width - 6}`} stroke="currentColor" opacity=".14" />
                    <text x="34" y="4" textAnchor="end" fill="currentColor">{fmt(tick * n)}</text>
                  </g>
                ))}
                <g data-part="area" className="[transform-box:fill-box]" mask={`url(#${pattern}-past)`}>
                  <polygon points={area} fill={`url(#${pattern}-tint)`} />
                  <polygon points={area} fill={`url(#${pattern})`} />
                </g>
                {end && <g data-part="forecast" className="[transform-box:fill-box]">
                  <g mask={`url(#${pattern}-ahead)`}>
                    <polygon points={fan("possible")} className="fill-foreground/[.055]" />
                    <polygon points={fan("likely")} className="fill-foreground/10" />
                  </g>
                  <polyline points={[historyPoints.at(-1), ...forecast.map((w, i) => point(w.value, past.length + i))].join(" ")}
                    stroke="currentColor" fill="none" strokeLinecap="round" strokeDasharray="2 5" strokeWidth="2" />
                </g>}
                {past.map((week, i) => week.event && <path key={week.date} data-part="rule" d={`M${x(i)} 28V282`} stroke="currentColor" opacity=".5" />)}
                <g data-part="rule" stroke="currentColor">
                  <path d={`M${x(current)} 30V282`} opacity=".5" />
                  <path d={`M${x(current) - 4.5} 19h9l-4.5 7z`} strokeWidth="1.5" fill="none" />
                </g>
                <g fill="none" strokeWidth="2.4" strokeLinejoin="round">
                  <polyline data-part="past" points={firstLine.join(" ")} pathLength={1} strokeDasharray="1" stroke={`url(#${pattern}-line)`} />
                  {pivot >= 0 && <polyline data-part="since" points={historyPoints.slice(pivot).join(" ")} pathLength={1} strokeDasharray="1" className="stroke-foreground" />}
                </g>
                {weeks.map((w, i) => {
                  const iso = /^\d{4}-\d{2}-\d{2}$/.test(w.date);
                  const label = iso ? new Date(w.date + "T00:00:00Z").toLocaleString(locale === "zh" ? "zh-CN" : "en-US", { month: "short", timeZone: "UTC" }) : w.date;
                  const show = iso ? w.date.slice(0, 7) !== weeks[i - 1]?.date.slice(0, 7) : i % Math.ceil(weeks.length / 6) === 0;
                  return <g key={w.date}>
                    {pivot >= 0 && i > pivot && i < current && <circle data-part="dot" cx={x(i)} cy={y(w.value)} r={2.4}
                      className="origin-center fill-background stroke-foreground [transform-box:fill-box]" strokeWidth="1.5" />}
                    {show && <text x={x(i)} y="301" textAnchor={i === weeks.length - 1 ? "end" : "middle"} fill="currentColor">{label}</text>}
                  </g>;
                })}
                <circle data-part="halo" cx={x(current)} cy={y(last.value)} r={7.5} className="origin-center fill-foreground/20 opacity-0 [transform-box:fill-box]" />
                <circle data-part="end" cx={x(current)} cy={y(last.value)} r={4} className="origin-center fill-foreground stroke-background [transform-box:fill-box]" strokeWidth={1.5} />
                {index >= 0 && !openEvent && <g>
                  <path d={`M${anchor} 34V282`} stroke="currentColor" />
                  <circle cx={anchor} cy={y(selected.value)} r={4} className="fill-background stroke-foreground" strokeWidth={2} />
                </g>}
              </svg>
              <div role="slider" tabIndex={0} aria-label={text("每周用量", "Weekly usage")}
                aria-valuemin={1} aria-valuemax={weeks.length} aria-valuenow={index < 0 ? past.length : index + 1}
                aria-valuetext={details} className="absolute inset-x-0 top-6 bottom-0 cursor-crosshair focus-visible:outline-2 focus-visible:-outline-offset-2"
                onPointerMove={e => readAt(e.currentTarget, e.clientX)}
                onClick={e => { if (e.detail) readAt(e.currentTarget, e.clientX); }}
                onPointerLeave={e => { if (!e.currentTarget.matches(":focus-visible")) inspect(undefined); }}
                onFocus={() => { setEventDate(undefined); inspect(last.date); }} onBlur={() => inspect(undefined)}
                onKeyDown={e => {
                  setEventDate(undefined);
                  if (e.key === "Escape") { inspect(undefined); return; }
                  const i = index < 0 ? past.length - 1 : index;
                  const next = e.key === "Home" ? 0 : e.key === "End" ? weeks.length - 1 :
                    e.key === "ArrowRight" || e.key === "ArrowUp" ? i + 1 :
                      e.key === "ArrowLeft" || e.key === "ArrowDown" ? i - 1 : undefined;
                  if (next === undefined) return;
                  e.preventDefault();
                  if (weeks[next]) {
                    inspect(weeks[next].date);
                    const scroller = e.currentTarget.parentElement?.parentElement;
                    if (scroller && scroller.scrollWidth > scroller.clientWidth) {
                      scroller.scrollLeft = x(next) / width * scroller.scrollWidth - scroller.clientWidth / 2;
                    }
                  }
                }} />
              {past.map((w, i) => w.event && <button key={w.date} data-part="event" type="button" aria-label={w.event.label}
                aria-describedby={pattern + "-event-" + i}
                style={{ left: x(i) }}
                className="absolute top-0 grid h-[22px] w-6 -translate-x-1/2 cursor-pointer place-items-center rounded-md bg-background font-medium text-foreground/75 shadow-xs ring-1 ring-fg-grey-200 hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2"
                onFocus={() => showEvent(w.date)} onBlur={() => showEvent()} onClick={() => showEvent(w.date)}
                onKeyDown={e => { if (e.key === "Escape") showEvent(); }}
                onMouseEnter={() => showEvent(w.date)} onMouseLeave={e => { if (!e.currentTarget.matches(":focus")) showEvent(); }}>
                {w.event.icon}
                <span id={pattern + "-event-" + i} className="sr-only">{weekOf(w.date, locale)}{w.value > 0 && " · " + change(w.value, last.value)}</span>
              </button>)}
              <output className={index < 0 ? "sr-only" : "pointer-events-none absolute z-10 grid gap-0.5 rounded-[9px] bg-background px-2.5 py-2 text-xs leading-[18px] tabular-nums shadow-md ring-1 ring-fg-grey-200 wrap-anywhere"}
                style={{ left: Math.max(4, Math.min(width - tipWidth - 4, tipLeft)), width: tipWidth,
                  top: openEvent ? 26 : Math.max(26, Math.min(ahead ? 180 : 220, y(selected.value) - 18)) }}>
                {index < 0 ? details : openEvent ? <>
                  <span className="font-medium">{openEvent.label}</span>
                  <span className="text-foreground/60">{weekOf(selected.date, locale)}</span>
                  {selected.value > 0 && <span className="mt-1 border-t border-foreground/10 pt-1">{text("至今 ", "Since ")}{change(selected.value, last.value)}</span>}
                </> : <>
                  <span className="text-foreground/60">{weekOf(selected.date, locale)}</span>
                  <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-foreground" />
                    <b className="text-sm font-medium">{fmt(selected.value)}</b>{ahead ? text("预测", "forecast") : "tokens"}</span>
                  {ahead && <span className="mt-1 grid gap-0.5 border-t border-foreground/10 pt-1">
                    {(["likely", "possible"] as const).map(band => <span key={band} className="flex items-center gap-1.5">
                      <span className={cn("size-2 rounded-xs", band === "likely" ? "bg-foreground/30" : "bg-foreground/10")} />
                      {band === "likely" ? text("较可能", "Likely") : text("可能", "Possible")}
                      <b className="ml-auto font-medium">{selected[band].map(fmt).join("–")}</b>
                    </span>)}
                  </span>}
                </>}
              </output>
            </div>
          </div>
          <div className="mt-6 grid gap-2 leading-4 @min-[490px]:grid-cols-3">
            <div className={metric}>
              <span className={cn("text-foreground/65", labelTracking(text("本周用量", "Used this week")))}>{text("本周用量", "Used this week")}</span>
              <div className={amount}>{fmt(last.value)} <span className="text-xs leading-5 font-normal tracking-normal text-foreground/55">tokens</span></div>
            </div>
            {end && <div className={metric}>
              <span className={cn("text-foreground/65", labelTracking(text("期末预测", "End forecast")))}>{text("期末预测", "End forecast")}</span>
              <div className={amount}>{fmt(end.value)}<span className="text-xs leading-5 font-normal tracking-normal text-foreground/55 after:content-['tokens']" />{last.value > 0 && <span className="rounded-[5px] bg-foreground/[.07] px-1.5 text-xs leading-5 tracking-normal text-foreground/80">{change(last.value, end.value)}</span>}</div>
            </div>}
            {milestone && milestone.value > 0 && <div className={metric}>
              <span className="text-foreground/65 wrap-anywhere">{milestone.event?.label}{text("以来", " · change")}</span>
              <div className={amount}>{change(milestone.value, last.value)}</div>
            </div>}
          </div>
        </div>}
    </section>
  );
}

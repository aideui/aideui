"use client";

import { useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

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
  className?: string;
};
const fmt = (v: number) => v.toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 2 });
export function TokenForecast({ title, history, forecast, locale = "zh", className }: TokenForecastProps) {
  const [months, set] = useState(6);
  const [date, inspect] = useState<string>();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const past = history.slice(-Math.max(1, (months * 52) / 12 - forecast.length));
  const weeks = [...past, ...forecast];
  const last = past.at(-1),
    end = forecast.at(-1);
  const max = Math.max(1, ...past.map((p) => p.value), ...forecast.map((p) => p.possible[1]));
  const split = history.findIndex((p) => p.event?.highlight);
  const pivot = split < 0 ? past.length - 1 : Math.max(0, split - history.length + past.length);
  const x = (i: number) => 48 + (i * 530) / Math.max(1, weeks.length - 1);
  const y = (v: number) => 230 - (v / max) * 178;
  const point = (v: number, i: number) => x(i) + "," + y(v);
  const i = Math.max(
    0,
    weeks.findIndex((w) => w.date === (date ?? last?.date)),
  );
  const selected = weeks[i];
  const fan = (band: "likely" | "possible") =>
    [
      point(last?.value ?? 0, past.length - 1),
      ...forecast.map((p, j) => point(p[band][1], past.length + j)),
      ...forecast.map((p, j) => point(p[band][0], past.length + j)).reverse(),
    ].join(" ");
  const event = history[split];
  return (
    <AgentCard
      title={title}
      className={cn("w-full", className)}
      action={
        <div className="flex text-xs">
          {[6, 12].map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={months === n}
              onClick={() => {
                set(n);
                inspect(undefined);
              }}
              className="cursor-pointer whitespace-nowrap rounded px-2 py-1 aria-pressed:bg-fg-grey-100"
            >
              {n}
              {text(" 个月", " months")}
            </button>
          ))}
        </div>
      }
    >
      {last && (
        <>
          <div className="overflow-x-auto">
            <div
              key={months}
              className="relative mx-auto motion-safe:animate-[forge-fade-up_320ms_ease-out]"
              style={{ minWidth: 480, maxWidth: 720, aspectRatio: "600 / 262" }}
            >
              <svg viewBox="0 0 600 262" className="absolute size-full text-xs" aria-hidden>
                {[0, 1, 2, 3, 4].map((n) => (
                  <g key={n} transform={"translate(0," + y((max * n) / 4) + ")"}>
                    <path d="M48 0H578" stroke="currentColor" className="text-fg-grey-200" />
                    <text fill="currentColor" x="2">
                      {fmt((max * n) / 4)}
                    </text>
                  </g>
                ))}
                <polygon
                  points={fan("possible")}
                  fill="currentColor"
                  className="text-fg-violet-400"
                  opacity=".12"
                />
                <polygon points={fan("likely")} fill="currentColor" className="text-fg-violet-400" opacity=".28" />
                <polyline
                  points={past
                    .slice(0, pivot + 1)
                    .map((p, j) => point(p.value, j))
                    .join(" ")}
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="2"
                />
                <polyline
                  points={past
                    .slice(pivot)
                    .map((p, j) => point(p.value, pivot + j))
                    .join(" ")}
                  className="text-fg-red-400"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="3"
                />
                <polyline
                  points={[last, ...forecast].map((p, j) => point(p.value, past.length - 1 + j)).join(" ")}
                  className="text-fg-violet-400"
                  stroke="currentColor"
                  fill="none"
                  strokeDasharray="4 4"
                  strokeWidth="2"
                />
                {weeks.map((p, j) => (
                  <g key={p.date}>
                    {(j === i || ("event" in p && p.event)) && (
                      <path d={"M" + x(j) + " 32V230"} stroke="currentColor" opacity=".35" />
                    )}
                    {j % Math.ceil(weeks.length / 6) === 0 && (
                      <text x={x(j)} y="251" textAnchor="middle" fill="currentColor">
                        {p.date.slice(-5)}
                      </text>
                    )}
                  </g>
                ))}
                <circle
                  cx={x(past.length - 1)}
                  cy={y(last.value)}
                  r="6"
                  className="text-fg-red-400 motion-safe:animate-pulse"
                  fill="currentColor"
                />
                <circle cx={x(i)} cy={y(selected.value)} r="3" fill="currentColor" />
              </svg>
              <div
                role="slider"
                tabIndex={0}
                aria-label={text("每周用量", "Weekly usage")}
                aria-valuemin={1}
                aria-valuemax={weeks.length}
                aria-valuenow={i + 1}
                aria-valuetext={selected.date + " · " + fmt(selected.value)}
                className="absolute inset-x-0 bottom-0 top-9 cursor-crosshair focus-visible:outline-offset-[-2px]"
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  const j = Math.round(((((e.clientX - r.left) * 600) / r.width - 48) * (weeks.length - 1)) / 530);
                  if (weeks[j]) inspect(weeks[j].date);
                }}
                onKeyDown={(e) => {
                  const next =
                    e.key === "ArrowRight" || e.key === "ArrowUp"
                      ? i + 1
                      : e.key === "ArrowLeft" || e.key === "ArrowDown"
                        ? i - 1
                        : e.key === "Home"
                          ? 0
                          : e.key === "End"
                            ? weeks.length - 1
                            : -1;
                  if (weeks[next]) {
                    e.preventDefault();
                    inspect(weeks[next].date);
                  }
                }}
              />
              {past.map(
                (w, j) =>
                  w.event && (
                    <button
                      key={w.date}
                      type="button"
                      aria-label={w.event.label}
                      style={{ left: x(j) / 6 + "%" }}
                      className="absolute top-1 size-7 -translate-x-1/2 cursor-pointer rounded-full border border-fg-grey-200 bg-background text-xs"
                      onFocus={() => inspect(w.date)}
                      onMouseEnter={() => inspect(w.date)}
                      onClick={() => inspect(w.date)}
                    >
                      {w.event.icon}
                    </button>
                  ),
              )}
            </div>
          </div>
          <output className="block rounded-lg bg-fg-grey-50 p-2 text-xs">
            {selected.date} · {fmt(selected.value)} tokens
            {"likely" in selected
              ? " · " +
                text("较可能 ", "Likely ") +
                selected.likely.map(fmt).join("–") +
                " · " +
                text("可能 ", "Possible ") +
                selected.possible.map(fmt).join("–")
              : selected.event && " · " + selected.event.label}
          </output>
          <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs">
            <span>
              {text("本周", "This week")} <strong>{fmt(last.value)}</strong>
            </span>
            {end && (
              <span>
                {text("期末预测", "Forecast")} <strong>{fmt(end.value)}</strong>
              </span>
            )}
            {event?.value > 0 && (
              <span>
                {event.event?.label} <strong>{Math.round(100 * (last.value / event.value - 1))}%</strong>
              </span>
            )}
          </div>
        </>
      )}
    </AgentCard>
  );
}

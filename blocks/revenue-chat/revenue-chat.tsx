"use client";

import { useState, useEffect, useRef, type PointerEvent } from "react";
import { Button, cn } from "@aideui/core";

type Mode = "同比趋势" | "区域拆分" | "营收预测";
export interface RevenueWeek {
  label: string;
  value: number;
  previous: number;
  forecast: number;
}
export interface RevenueChatProps {
  showSuggestions?: boolean;
  weeks?: RevenueWeek[];
  regions?: { name: string; value: number }[];
  onAsk?: (question: string, scope: string, mode: Mode) => Promise<string> | string;
}
const sample = [82, 85, 83, 89, 90, 94, 93, 97, 134, 103, 101, 106, 109].map((v, i) => ({
  label: "第 " + (27 + i) + " 周",
  value: v,
  previous: Math.round(v * 0.86) - (i === 8 ? 31 : 0),
  forecast: 84 + i * 2.8,
}));
const markets = [
  { name: "华东", value: 514 },
  { name: "华南", value: 332 },
  { name: "华北", value: 269 },
  { name: "西部", value: 151 },
];
const money = (n: number) =>
  (n < 0 ? "-¥" : "¥") + Math.abs(n).toLocaleString("zh-CN", { maximumFractionDigits: 1 }) + " 万";
const modes: Mode[] = ["同比趋势", "区域拆分", "营收预测"];
type Turn = { question: string; answer: string; scope: string };

export function RevenueChat({
  weeks = sample,
  regions = markets,
  showSuggestions = false,
  onAsk,
}: RevenueChatProps) {
  const [mode, change] = useState<Mode>("同比趋势");
  const [range, select] = useState<[number, number]>();
  const [point, inspect] = useState<number>();
  const [draft, edit] = useState("");
  const [history, append] = useState<Turn[]>([]);
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  const [length, reveal] = useState(0);
  const anchor = useRef<number | undefined>(undefined);
  const bars = mode === "区域拆分";
  const forecast = mode === "营收预测";
  const count = bars ? regions.length : weeks.length;
  const sum = weeks.reduce((n, w) => n + w.value, 0);
  const previous = weeks.reduce((n, w) => n + w.previous, 0);
  const max = Math.max(1, ...weeks.flatMap((w) => [w.value, w.previous, w.forecast]));
  const peak = weeks.reduce((best, w) => (!best || w.value > best.value ? w : best), weeks[0]);
  const summary = peak
    ? "本期营收 " + money(sum) + "，" + peak.label + " 达到峰值 " + money(peak.value) + "。"
    : "暂无周数据";
  const last = history.at(-1);
  const answer = last?.answer ?? summary;
  const typing = length < answer.length;
  useEffect(() => {
    if (!typing || busy) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      const timer = setTimeout(() => reveal(answer.length), 0);
      return () => clearTimeout(timer);
    }
    const start = performance.now();
    const timer = setInterval(() => {
      reveal(Math.min(Math.floor((performance.now() - start) / 28), answer.length));
    }, 28);
    return () => clearInterval(timer);
  }, [answer, typing, busy]);
  const x = (i: number) => 4 + (i * 92) / Math.max(1, weeks.length - 1);
  const y = (n: number) => 88 - (76 * n) / max;
  const path = (field: "value" | "previous" | "forecast") =>
    weeks.map((w, i) => x(i) * 6 + "," + y(w[field]) * 2).join(" ");
  const hovered = point !== undefined ? weeks[point] : undefined;
  const label = (i: number) => (bars ? regions[i]?.name : weeks[i]?.label);
  const scope = range ? label(range[0]) + (range[0] === range[1] ? "" : " 至 " + label(range[1])) : mode;
  function index(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.max(
      0,
      Math.min(
        weeks.length - 1,
        Math.round(((((e.clientX - box.left) * 100) / box.width - 4) * (weeks.length - 1)) / 92),
      ),
    );
  }
  function drag(i: number) {
    inspect(i);
    if (anchor.current !== undefined) select([Math.min(anchor.current, i), Math.max(anchor.current, i)]);
  }
  async function ask(suggestion?: { question: string; mode: Mode }) {
    const question = suggestion?.question ?? draft.trim();
    const queryMode = suggestion?.mode ?? mode;
    const queryBars = queryMode === "区域拆分";
    const queryForecast = queryMode === "营收预测";
    const queryRange = suggestion ? undefined : range;
    const queryScope = suggestion ? queryMode : scope;
    if (!question || busy) return;
    if (suggestion) {
      change(queryMode);
      select(undefined);
      inspect(undefined);
    }
    wait(true);
    fail(false);
    const from = queryRange?.[0] ?? 0,
      to = queryRange?.[1] ?? (queryBars ? regions.length : weeks.length) - 1;
    const current = weeks.slice(from, to + 1);
    const total = current.reduce((n, w) => n + w.value, 0);
    const base = current.reduce((n, w) => n + (queryForecast ? w.forecast : w.previous), 0);
    const local = queryBars
      ? queryScope + " 营收合计 " + money(regions.slice(from, to + 1).reduce((s, r) => s + r.value, 0)) + "。"
      : queryScope +
        " 营收 " +
        money(total) +
        "，" +
        (queryForecast ? "预测" : "上年同期") +
        " " +
        money(base) +
        "，差额 " +
        money(total - base) +
        "。";
    try {
      const result = onAsk
        ? await onAsk(question, queryScope, queryMode)
        : await new Promise<string>((resolve) => setTimeout(() => resolve(local), 550));
      append((h) => [...h, { question, scope: queryScope, answer: result }]);
      reveal(0);
      if (!suggestion) edit("");
      select(undefined);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  const form = (
    <form
      className="flex min-w-0 flex-wrap items-center gap-2 rounded-xl border border-fg-grey-200 bg-background p-2 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void ask();
      }}
    >
      {range && (
        <button
          type="button"
          className="cursor-pointer rounded-lg bg-fg-blue-50 p-1 text-xs text-fg-blue"
          aria-label="取消选区"
          onClick={() => select(undefined)}
        >
          {scope} ×
        </button>
      )}
      <input
        aria-label="营收问题"
        className="min-w-0 flex-1 basis-36 p-2"
        value={draft}
        onChange={(e) => edit(e.target.value)}
        placeholder={range ? "追问所选数据" : "询问营收数据"}
        disabled={busy}
      />
      <Button size="sm" color="blue" type="submit" disabled={busy || !draft.trim()}>
        提问
      </Button>
    </form>
  );
  return (
    <section
      aria-label="营收分析对话"
      className="mx-auto max-w-4xl space-y-4 rounded-xl bg-background p-4 text-sm sm:p-6"
    >
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="text-lg font-semibold">营收分析</h2>
        <div className="flex flex-wrap">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              disabled={busy}
              aria-pressed={mode === m}
              className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100"
              onClick={() => {
                change(m);
                select(undefined);
                inspect(undefined);
              }}
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      {!!history.length && (
        <details>
          <summary className="cursor-pointer text-fg-grey-600">对话记录 · {history.length}</summary>
          <p className="my-2">{summary}</p>
          {history.slice(0, -1).map((turn, i) => (
            <div key={i}>
              <strong>
                {turn.scope} · {turn.question}
              </strong>
              <p>{turn.answer}</p>
            </div>
          ))}
        </details>
      )}
      {last && (
        <p className="ml-auto w-fit max-w-full break-all rounded-xl bg-fg-grey-50 p-3">
          {last.scope} · {last.question}
        </p>
      )}
      <div role="status" className="flex min-h-10 items-center gap-2">
        <span aria-hidden className="grid grid-cols-3 gap-0.5">
          {Array.from({ length: 9 }, (_, i) => (
            <i
              key={i}
              style={{ animationDelay: i * 90 + "ms" }}
              className={cn("size-1 bg-fg-blue", (typing || busy) && "motion-safe:animate-pulse")}
            />
          ))}
        </span>
        <p className="break-words">
          {busy ? "正在分析…" : answer.slice(0, length)}
          {typing && !busy && <span className="motion-safe:animate-pulse">▍</span>}
        </p>
      </div>
      {count > 0 ? (
        <div
          className={cn(
            "space-y-4",
            typing && !busy ? "invisible" : "motion-safe:animate-[forge-fade-up_360ms_ease-out]",
          )}
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              ["本期营收", money(sum)],
              ["同比变化", previous ? ((sum / previous - 1) * 100).toFixed(1) + "%" : "—"],
              ["周均营收", weeks.length ? money(sum / weeks.length) : "—"],
            ].map(([title, value]) => (
              <div key={title} className="rounded-xl border border-fg-grey-200 p-3">
                <p className="text-xs text-fg-grey-600">{title}</p>
                <strong className="text-lg">{value}</strong>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-fg-grey-200 p-3">
            {bars ? (
              <div className="flex h-56 gap-2 overflow-x-auto">
                {regions.map((r, i) => (
                  <button
                    key={r.name}
                    type="button"
                    className="flex min-w-14 flex-1 cursor-pointer flex-col items-center justify-end gap-2 text-xs"
                    aria-pressed={range?.[0] === i}
                    onClick={() => select([i, i])}
                  >
                    {money(r.value)}
                    <span
                      className={cn(
                        "w-2/3 rounded-t bg-fg-blue-400",
                        range?.[0] === i && "ring-2 ring-fg-blue ring-offset-2",
                      )}
                      style={{ height: (70 * r.value) / Math.max(1, ...regions.map((r) => r.value)) + "%" }}
                    />
                    {r.name}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <strong>每周营收 · 万元</strong>
                  <span>实线 本期 · 虚线 {forecast ? "预测" : "上年同期"}</span>
                </div>
                <div
                  tabIndex={0}
                  role="slider"
                  aria-label="按周选择营收"
                  aria-valuemin={1}
                  aria-valuemax={count}
                  aria-valuenow={(point ?? 0) + 1}
                  aria-valuetext={hovered ? hovered.label + " " + money(hovered.value) : weeks[0].label}
                  className="relative h-56 touch-none cursor-crosshair select-none"
                  onPointerDown={(e) => {
                    if (!e.isPrimary || e.button !== 0) return;
                    if (e.currentTarget.hasPointerCapture?.(e.pointerId) || e.isTrusted)
                      e.currentTarget.setPointerCapture(e.pointerId);
                    anchor.current = index(e);
                    drag(anchor.current);
                  }}
                  onPointerMove={(e) => drag(index(e))}
                  onPointerUp={(e) => {
                    drag(index(e));
                    anchor.current = undefined;
                  }}
                  onPointerCancel={() => {
                    anchor.current = undefined;
                    select(undefined);
                  }}
                  onPointerLeave={() => {
                    if (anchor.current === undefined) inspect(undefined);
                  }}
                  onKeyDown={(e) => {
                    const i = point ?? 0;
                    if (e.key === "Escape") {
                      select(undefined);
                      return;
                    }
                    if (e.key === "Enter") {
                      select([i, i]);
                      return;
                    }
                    if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(e.key)) return;
                    e.preventDefault();
                    const next =
                      e.key === "Home"
                        ? 0
                        : e.key === "End"
                          ? count - 1
                          : Math.max(0, Math.min(count - 1, i + (e.key === "ArrowLeft" ? -1 : 1)));
                    inspect(next);
                    if (e.shiftKey) {
                      const start = range ? (i === range[0] ? range[1] : range[0]) : i;
                      select([Math.min(start, next), Math.max(start, next)]);
                    }
                  }}
                >
                  {range && (
                    <span
                      className="absolute inset-y-2 bg-fg-blue/10"
                      style={{ left: x(range[0]) - 1 + "%", width: x(range[1]) - x(range[0]) + 2 + "%" }}
                    />
                  )}
                  <svg className="absolute size-full" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden>
                    {[24, 100, 176].map((v) => (
                      <path key={v} d={"M24 " + v + "H576"} stroke="currentColor" className="text-fg-grey-200" />
                    ))}
                    <polygon
                      points={"24,176 " + path("value") + " 576,176"}
                      fill="currentColor"
                      className="text-fg-blue/10"
                    />
                    <polyline
                      points={path(forecast ? "forecast" : "previous")}
                      fill="none"
                      stroke="currentColor"
                      className="text-fg-grey-500"
                      strokeDasharray="4 4"
                    />
                    <polyline
                      points={path("value")}
                      fill="none"
                      stroke="currentColor"
                      className="text-fg-blue"
                      strokeWidth="2"
                    />
                  </svg>
                  {hovered && point !== undefined && (
                    <>
                      <i
                        className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg-blue"
                        style={{ left: x(point) + "%", top: y(hovered.value) + "%" }}
                      />
                      <output
                        className="absolute top-2 rounded-lg bg-background p-2 text-xs shadow-lg"
                        style={{
                          left: point < count / 2 ? "auto" : "2%",
                          right: point < count / 2 ? "2%" : "auto",
                        }}
                      >
                        {hovered.label}
                        <br />
                        {money(hovered.value)} / {money(forecast ? hovered.forecast : hovered.previous)}
                      </output>
                    </>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex justify-between text-xs">
                    {[0, Math.floor(count / 2), count - 1].map((j, k) => (
                      <span key={k}>{weeks[j].label}</span>
                    ))}
                  </div>
                </div>
              </>
            )}
            <p className="mt-3 text-xs text-fg-grey-600">
              {bars ? "选择区域后追问" : "拖选折线或按住 Shift 使用方向键选择周次"}
            </p>
            {range && <div className="mt-2 motion-safe:animate-[forge-fade-up_180ms_ease-out]">{form}</div>}
          </div>
        </div>
      ) : (
        <p>暂无数据</p>
      )}
      {showSuggestions && !range && (
        <div className="flex flex-wrap gap-2">
          {modes.map((item, i) => {
            const question = ["和去年同期相比如何？", "各区域营收合计多少？", "实际与预测差多少？"][i];
            return (
              <button
                type="button"
                key={item}
                disabled={busy}
                className="cursor-pointer rounded-full border border-fg-grey-200 px-3 py-1 text-xs hover:bg-fg-grey-50"
                onClick={() => void ask({ question, mode: item })}
              >
                {question}
              </button>
            );
          })}
        </div>
      )}
      {!range && form}
      {error && (
        <p role="alert" className="text-fg-red">
          分析失败，请重试。
        </p>
      )}
    </section>
  );
}

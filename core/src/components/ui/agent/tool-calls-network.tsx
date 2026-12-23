"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AltArrowDownLinear, ClockCircleLinear, CloseCircleLinear, CodeLinear, CommandLinear, CopyLinear,
  DocumentTextLinear, MagniferLinear, RoundTransferHorizontalLinear, StarsLinear,
} from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type NetworkCall = {
  id: string;
  name: string;
  agent: string;
  kind: "llm" | "tool";
  startMs: number;
  durationMs: number;
  bytes: number;
  tokens?: number;
  summary?: string;
  request: unknown;
  response: unknown;
  error?: boolean;
  retries?: unknown[];
  queuedMs?: number;
  waitMs?: number;
  running?: boolean;
  errorLabel?: string;
};
export type ToolCallsNetworkProps = {
  title: ReactNode;
  calls: NetworkCall[];
  live?: boolean;
  /** Follow the latest call in a moving waterfall window until the user selects a range. */
  windowMs?: number;
  locale?: AgentLocale;
  className?: string;
};

const seconds = (ms: number) => ms < 1000 ? Math.round(ms) + "ms" : Number((ms / 1000).toFixed(1)) + "s";
const time = (ms: number) => ms < 60000 ? seconds(ms) : Math.floor(ms / 60000) + "m " + String(Math.floor(ms % 60000 / 1000)).padStart(2, "0") + "s";
const compact = (n: number) => n >= 1000 ? Number((n / 1000).toFixed(1)) + "K" : String(n);
const size = (call: NetworkCall) => call.tokens != null ? compact(call.tokens) + " tok"
  : call.bytes < 1024 ? call.bytes + " B" : Number((call.bytes / 1024).toFixed(1)) + " KB";
const marks = [
  ["000111111", "text-fg-grey-600"], ["111111101", "text-fg-violet-500"], ["101101010", "text-fg-green-700"],
  ["101111010", "text-fg-yellow-700"], ["110101011", "text-fg-cyan-700"],
];

function AgentMark({ index, busy }: { index: number; busy?: boolean }) {
  const [bits, color] = marks[index % marks.length];
  return (
    <span aria-hidden className={cn("grid size-4 shrink-0 grid-cols-3 gap-[1.5px] p-px", color)}>
      {Array.from(bits, (bit, i) => <i key={i} style={{ animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms" }}
        className={cn("rounded-[0.5px]", bit === "1" && "bg-current", busy && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} />)}
    </span>
  );
}

function overviewLanes(calls: NetworkCall[]) {
  const ends = [-Infinity, -Infinity, -Infinity, -Infinity];
  return calls.map(call => {
    let lane = ends.slice(0, 2).indexOf(Math.min(ends[0], ends[1]));
    if (ends[lane] > call.startMs - 400) lane = ends[2] <= ends[3] ? 2 : 3;
    ends[lane] = call.startMs + call.durationMs;
    return lane;
  });
}
const keys = ["name", "agent", "bytes", "durationMs", "startMs"] as const;
type SortKey = typeof keys[number];
type Range = [number, number];

function CallIcon({ call, size }: { call: NetworkCall; size: number }) {
  if (call.name.startsWith("gemini")) return <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="currentColor" className="text-fg-violet-500"><path d="M8 0Q9 7 16 8Q9 9 8 16Q7 9 0 8Q7 7 8 0Z" /></svg>;
  if (call.name.startsWith("gpt")) return <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor">
    {Array.from({ length: 6 }, (_, i) => <path key={i} transform={"rotate(" + i * 60 + " 8 8)"} d="M6 8V4a3 3 0 0 1 5.6-1.4" />)}
  </svg>;
  if (call.name.startsWith("browser")) return <svg aria-hidden width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" className="text-fg-cyan-700">
    <circle cx="8" cy="8" r="6.5" /><ellipse cx="8" cy="8" rx="3" ry="6.5" /><path d="M1.5 8h13" />
  </svg>;
  if (call.kind === "llm") return <StarsLinear size={size} aria-hidden />;
  if (call.name.includes("shell")) return <CommandLinear size={size} aria-hidden />;
  if (call.name.includes("search")) return <MagniferLinear size={size} aria-hidden />;
  if (call.name.includes("page")) return <DocumentTextLinear size={size} aria-hidden />;
  return <CodeLinear size={size} aria-hidden />;
}

export function ToolCallsNetwork({ title, calls, live, windowMs, locale = "zh", className }: ToolCallsNetworkProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [filter, set] = useState(0);
  const [query, search] = useState("");
  const [sort, order] = useState<SortKey>("startMs");
  const [desc, reverse] = useState(false);
  const [id, open] = useState<string>();
  const [selection, zoom] = useState<Range>();
  const drag = useRef<{ mode: "start" | "end" | "move"; at: number; initial: Range } | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const end = calls.reduce((n, c) => Math.max(n, c.startMs + c.durationMs), 0);
  const span = windowMs && windowMs > 0 ? windowMs : 0;
  const total = span ? Math.ceil(Math.max(span * 2.5, end + span / 2) / 10000) * 10000 : Math.max(1, end);
  const initialStart = Math.max(0, end - span * 0.92);
  const range: Range = selection ?? (span ? [initialStart / total * 100, (initialStart + span) / total * 100] : [0, 100]);
  const from = (range[0] * total) / 100;
  const to = (range[1] * total) / 100;
  const groups = [
    calls, calls.filter(c => c.kind === "llm"), calls.filter(c => c.kind === "tool"),
    calls.filter(c => c.error), calls.filter(c => c.retries?.length),
  ];
  const needle = query.trim().toLowerCase();
  const rows = groups[filter].filter(c =>
    (!selection || (c.startMs <= to && c.startMs + c.durationMs >= from)) &&
    [c.name, c.agent, c.summary].join(" ").toLowerCase().includes(needle)
  ).sort((a, b) => (desc ? -1 : 1) * (a[sort] === b[sort] ? 0 : a[sort] < b[sort] ? -1 : 1));
  const current = calls.find(c => c.id === id);
  const latest = calls.at(-1)?.id;
  const agents = [...new Set(calls.map(c => c.agent))];
  const failures = rows.filter(c => c.error).length;
  const tokens = rows.reduce((n, c) => n + (c.tokens ?? 0), 0);
  const tickStep = total >= 60000 ? (total <= 90000 ? 15000 : total <= 120000 ? 20000 : Math.ceil(total / 60000) * 10000) : total / 5;
  const lanes = overviewLanes(calls);
  const titleId = useId();
  const legendId = useId();
  const phases = [text("排队", "Queued"), text("等待首个词元", "Waiting / TTFT"), text("流式输出", "Streaming"), text("工具执行", "Tool exec"), text("失败", "Failed")];
  const colors = ["h-px bg-foreground/35", "bg-fg-violet-600/30", "bg-fg-violet-600/15", "bg-fg-cyan-700/15", "bg-fg-red/20"];
  const now = (end - from) / (to - from) * 100;
  const labels = [text("全部", "All"), "LLM", text("工具", "Tools"), text("错误", "Errors"), text("重试", "Retries")];
  const columns = [text("名称", "Name"), text("智能体", "Agent"), text("大小", "Size"), text("耗时", "Time"), text("瀑布图", "Waterfall")];
  useEffect(() => {
    if (live && !id && !selection && list.current && !list.current.contains(document.activeElement) && sort === "startMs")
      list.current.scrollTop = desc ? 0 : list.current.scrollHeight;
  }, [latest, live, id, sort, desc, selection]);
  function close() {
    open(undefined);
    trigger.current?.focus();
  }
  function move(value: number) {
    const pointer = drag.current;
    if (!pointer) return;
    const [a, b] = pointer.initial;
    if (pointer.mode === "start") zoom([Math.max(0, Math.min(b - 1, value)), b]);
    else if (pointer.mode === "end") zoom([a, Math.min(100, Math.max(a + 1, value))]);
    else {
      const delta = Math.max(-a, Math.min(100 - b, value - pointer.at));
      zoom([a + delta, b + delta]);
    }
  }
  function percent(element: HTMLDivElement, x: number) {
    const rect = element.getBoundingClientRect();
    return (x - rect.left) / Math.max(1, rect.width) * 100;
  }
  return (
    <section className={cn("forge-surface-card @container relative w-full min-w-0 max-w-[756px] overflow-hidden rounded-[14px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200", className)}>
      <h3 id={titleId} className="sr-only">{title}</h3>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
        <div role="radiogroup" aria-label={text("显示调用", "Show calls")}
          className="flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-foreground/[0.043] p-0.5 text-xs leading-4">
          {labels.map((name, i) => (
            <button type="button" key={name} role="radio" aria-checked={filter === i} tabIndex={filter === i ? 0 : -1}
              onKeyDown={e => {
                const next = e.key === "Home" ? 0 : e.key === "End" ? labels.length - 1 :
                  ["ArrowLeft", "ArrowUp"].includes(e.key) ? (i + labels.length - 1) % labels.length :
                  ["ArrowRight", "ArrowDown"].includes(e.key) ? (i + 1) % labels.length : undefined;
                if (next == null) return;
                e.preventDefault();
                const target = e.currentTarget.parentElement?.querySelectorAll("button")[next];
                target?.focus();
                target?.click();
              }}
              className={cn("h-6 shrink-0 cursor-pointer rounded-md px-[9px] font-medium text-fg-grey-700 motion-safe:transition-[color,background-color,box-shadow] motion-safe:duration-[160ms] hover:text-fg-black focus-visible:-outline-offset-2 aria-checked:bg-background aria-checked:text-fg-black aria-checked:shadow-xs", labelTracking(name))}
              onClick={() => { open(undefined); set(i); }}>
              {name} <span className={cn("ml-px font-normal tracking-normal text-fg-grey-600 tabular-nums", i === 3 && groups[i].length > 0 && "text-fg-red")}>{groups[i].length}</span>
            </button>
          ))}
        </div>
        <label className="flex h-7 min-w-0 flex-1 basis-36 items-center gap-1.5 rounded-lg bg-foreground/[0.043] px-[9px] text-fg-grey-600 motion-safe:transition-shadow motion-safe:duration-[160ms] focus-within:ring-1 focus-within:ring-foreground @[550px]:max-w-60">
          <MagniferLinear size={16} aria-hidden />
          <input type="search" aria-label={text("筛选调用", "Filter calls")} placeholder={text("筛选调用", "Filter calls")}
            value={query} onChange={e => { open(undefined); search(e.target.value); }} className="min-w-0 flex-1 bg-transparent text-fg-black outline-none" />
        </label>
      </div>
      <div className="px-3 pb-2.5">
        <div role="group" tabIndex={0} aria-label={text("时间轴，拖动选择范围或按方向键平移", "Timeline, drag to select or use arrows to pan")}
          className="relative h-[52px] touch-none overflow-hidden rounded-lg bg-foreground/[0.03] ring-1 ring-inset ring-foreground/5 select-none"
          onKeyDown={e => {
            if (e.target !== e.currentTarget) return;
            if (e.key === "Escape") zoom(undefined);
            if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
            e.preventDefault();
            const shift = e.key === "ArrowRight" ? Math.min(5, 100 - range[1]) : Math.max(-5, -range[0]);
            open(undefined);
            zoom([range[0] + shift, range[1] + shift]);
          }}
          title={text("拖动时间窗或两端调整范围，双击重置", "Drag the window or its edges. Double-click to reset.")}
          onPointerDown={e => {
            if (e.button !== 0) return;
            open(undefined);
            const at = percent(e.currentTarget, e.clientX);
            const handle = 1000 / Math.max(1, e.currentTarget.clientWidth);
            const mode = at <= range[0] + handle && at <= (range[0] + range[1]) / 2 ? "start" : at >= range[1] - handle ? "end" : "move";
            drag.current = { mode, at, initial: range };
            e.currentTarget.setPointerCapture(e.pointerId);
            if (at < range[0] || at > range[1]) move(at);
          }}
          onPointerMove={e => { if (drag.current) move(percent(e.currentTarget, e.clientX)); }}
          onLostPointerCapture={() => { drag.current = null; }}
          onDoubleClick={() => zoom(undefined)}>
          {Array.from({ length: Math.ceil(total / tickStep) - 1 }, (_, i) =>
            <span aria-hidden key={i} className="absolute inset-y-0 border-l border-foreground/[0.06] pt-0.5 pl-1 text-[11px] leading-4 whitespace-nowrap text-fg-grey-600"
              style={{ left: (i + 1) * tickStep * 100 / total + "%" }}>{time(tickStep * (i + 1)).replace("m 00s", "m")}</span>
          )}
          {calls.map((c, j) => (
            <span aria-hidden key={c.id} className={cn("absolute h-[4.5px] min-w-px rounded-[1.5px] motion-safe:animate-[forge-ledger-fade_360ms_ease-out]", c.error ? "bg-fg-red/50" : c.kind === "tool" ? "bg-fg-cyan-700/[0.36] dark:bg-fg-cyan-500/50" : "bg-fg-violet-600/[0.42] dark:bg-fg-violet-400/60")}
              style={{ left: (100 * c.startMs) / total + "%", width: (100 * c.durationMs) / total + "%", top: 19 + lanes[j] * 7 }} />
          ))}
          <span aria-hidden className={cn(!selection && !span && "invisible", "absolute inset-y-0 cursor-grab rounded bg-foreground/[0.035] ring-1 ring-inset ring-foreground/15 motion-safe:animate-[forge-ledger-fade_360ms_ease-out] active:cursor-grabbing")}
            style={{ left: range[0] + "%", right: 100 - range[1] + "%" }} />
          {range.map((v, i) => (
            <div key={i} className="absolute inset-y-0 w-0" style={{ left: v + "%" }}>
              <input type="range" className="peer sr-only" aria-label={i ? text("结束", "End") : text("开始", "Start")}
                min={0} max={100} step={1} value={Math.round(v)} aria-valuetext={seconds(v * total / 100)}
                onKeyDown={e => { if (e.key === "Escape") zoom(undefined); }}
                onChange={e => {
                  open(undefined);
                  zoom(i ? [range[0], Math.max(range[0] + 1, +e.target.value)] : [Math.min(range[1] - 1, +e.target.value), range[1]]);
                }} />
              <span className="absolute inset-y-0 -left-2 w-4 cursor-ew-resize peer-focus-visible:bg-foreground/20 peer-focus-visible:ring-2" />
            </div>
          ))}
          {live && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-foreground/60" style={{ left: 100 * end / total + "%" }} />}
        </div>
      </div>
      <div className="relative h-[369px] border-t border-fg-grey-200">
        <div ref={list} className="h-full overflow-auto">
          <table aria-labelledby={titleId} className="w-full min-w-165 table-fixed border-collapse text-left text-xs leading-4 text-fg-grey-700 tabular-nums">
            <colgroup><col className="w-[32.7%]" /><col className="w-[16.66%]" /><col className="w-[9.79%]" /><col className="w-[8.2%]" /><col /></colgroup>
            <thead className="sticky top-0 z-10 bg-background shadow-[0_1px_0_var(--fg-grey-200)]">
              <tr>
                {columns.map((label, j) => (
                  <th key={label} aria-sort={keys[j] === sort ? (desc ? "descending" : "ascending") : "none"}
                    className={cn("relative h-7 pr-2.5 font-medium", j === 0 && "pl-9", (j === 2 || j === 3) && "text-right", keys[j] !== sort ? "text-fg-grey-600" : "text-fg-black", labelTracking(label))}>
                    <button type="button" aria-describedby={j === 4 ? legendId : undefined}
                      className="peer inline-flex h-5 cursor-pointer items-center gap-[3px] rounded-[5px] whitespace-nowrap motion-safe:transition-colors motion-safe:duration-[140ms] hover:text-fg-black"
                      onClick={() => { reverse(keys[j] === sort && !desc); order(keys[j]); }}>
                      {label}
                      {keys[j] === sort && <AltArrowDownLinear aria-hidden size={12} className={desc ? "" : "rotate-180"} />}
                    </button>
                    {j === 4 && <div role="tooltip" id={legendId} className="pointer-events-none invisible absolute top-6 right-3 grid min-w-[138px] gap-1.5 rounded-[10px] bg-background px-3 py-2.5 text-left font-normal tracking-normal whitespace-nowrap text-fg-grey-700 opacity-0 shadow-md ring-1 ring-fg-grey-200 motion-safe:transition-opacity motion-safe:duration-[160ms] peer-hover:visible peer-hover:opacity-100 peer-focus-visible:visible peer-focus-visible:opacity-100">
                      {phases.map((phase, i) => <span key={phase} className="flex items-center gap-2"><span className={cn("h-2.5 w-4 rounded-sm", colors[i])} />{phase}</span>)}
                    </div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c, index) => {
                const queueEnd = c.startMs + Math.min(c.durationMs, Math.max(0, c.queuedMs ?? 0));
                const start = Math.max(from, queueEnd);
                const stop = Math.min(to, c.startMs + c.durationMs);
                const wait = Math.max(0, Math.min(stop, queueEnd + (c.waitMs ?? 0)) - start);
                const width = (ms: number) => ms / (to - from) * 100 + "%";
                return (
                  <tr key={c.id} className={cn("cursor-pointer motion-safe:animate-[forge-fade-up_380ms_cubic-bezier(0.32,0.72,0.24,1)_backwards] motion-safe:transition-colors motion-safe:duration-[140ms] hover:bg-fg-grey-50", current === c && "bg-fg-grey-100")}
                    onKeyDown={e => {
                      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                      e.preventDefault();
                      const row = e.key === "ArrowDown" ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
                      row?.querySelector("button")?.focus();
                    }}
                    onClick={e => { trigger.current = e.currentTarget.querySelector("button"); open(c.id); }}>
                    <td className="h-7 pr-2.5 pl-[15px] text-[13px] leading-5 text-fg-black">
                      <button type="button" aria-expanded={current === c} title={[c.name, c.summary].filter(Boolean).join(" · ")}
                        className="flex w-full scroll-mt-7 cursor-pointer items-center gap-1.5 text-left">
                        <span aria-hidden className={cn("mr-[9px] size-1.5 shrink-0 rounded-full", c.error ? "bg-fg-red" : c.running ? "bg-foreground motion-safe:animate-[forge-pulse-dot_1400ms_ease-in-out_infinite]" : "bg-foreground/20")} />
                        <span className="mr-0.5 grid size-[18px] shrink-0 place-items-center rounded-[5px] bg-background shadow-xs ring-1 ring-inset ring-fg-grey-200"><CallIcon call={c} size={13} /></span>
                        <span className={cn("max-w-full truncate", c.running && "motion-safe:animate-[forge-shimmer_1400ms_linear_infinite] motion-safe:bg-linear-to-r motion-safe:from-fg-black motion-safe:via-fg-grey-500 motion-safe:to-fg-black motion-safe:bg-size-[200%_100%] motion-safe:bg-clip-text motion-safe:text-transparent")}>{c.name}</span>
                        {c.summary && <span className="min-w-0 flex-1 truncate text-xs leading-5 text-fg-grey-600">{c.summary}</span>}
                        {c.error && <span className="max-w-[40%] shrink-0 truncate rounded bg-fg-red/10 px-[5px] text-[11px] leading-4 text-fg-red">{c.errorLabel || text("失败", "Error")}</span>}
                        {!!c.retries?.length && " ↻" + c.retries.length}
                      </button>
                    </td>
                    <td className="pr-2.5">
                      <div className="flex items-center gap-1.5">
                        <AgentMark index={agents.indexOf(c.agent)} busy={c.running} />
                        <span className="truncate">{c.agent}</span>
                      </div>
                    </td>
                    <td className="truncate pr-2.5 text-right text-fg-grey-700">{size(c)}</td>
                    <td className={cn("truncate pr-2.5 text-right", c.error ? "text-fg-red" : "text-fg-grey-700")}>{seconds(c.durationMs)}</td>
                    <td className="pr-3">
                      <div className="relative flex h-7 items-center overflow-hidden" title={seconds(c.startMs) + " – " + seconds(c.startMs + c.durationMs)}>
                        {queueEnd > c.startMs && <span aria-hidden className="absolute h-px bg-foreground/30" style={{ left: width(c.startMs - from), width: width(queueEnd - c.startMs) }} />}
                        {start < stop && <div aria-hidden className={cn("absolute h-3 min-w-px origin-left overflow-hidden rounded ring-1 ring-inset motion-safe:animate-[forge-meter-fill_520ms_cubic-bezier(0.32,0.72,0.24,1)_backwards] motion-safe:transition-colors motion-safe:duration-[160ms]",
                          c.error ? "bg-fg-red/10 ring-fg-red/25" : c.kind === "llm" ? "bg-fg-violet-600/10 ring-fg-violet-600/25 dark:bg-fg-violet-400/20 dark:ring-fg-violet-400/40" : "bg-fg-cyan-700/[0.086] ring-fg-cyan-700/20 dark:bg-fg-cyan-500/15 dark:ring-fg-cyan-500/35")}
                          style={{ left: width(start - from), width: width(stop - start), animationDelay: index < 16 ? 60 + index * 22 + "ms" : undefined }}>
                          {c.running && <span className="absolute inset-0 bg-linear-to-r from-transparent via-fg-violet-500/30 to-transparent bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_1500ms_linear_infinite]" />}
                          {wait > 0 && <span className="block h-full bg-fg-violet-600/20 dark:bg-fg-violet-400/30" style={{ width: wait / (stop - start) * 100 + "%" }} />}
                        </div>}
                        {live && now >= 0 && now <= 100 && <span aria-hidden className="absolute inset-y-0 w-px bg-foreground/30" style={{ left: now + "%" }} />}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <div role="status" className="p-3 text-center text-fg-grey-700">{text("无匹配调用", "No matching calls")}</div>}
        </div>
        {current && <CallDetail key={current.id} call={current} retries={filter === 4} close={close} locale={locale} />}
      </div>
      <footer className="flex min-h-10 flex-wrap items-center gap-x-[13px] gap-y-1 border-t border-fg-grey-200 py-2 pr-3 pl-3.5 text-xs leading-4 text-fg-grey-600 tabular-nums">
        <span className="inline-flex items-center gap-1"><RoundTransferHorizontalLinear size={14} aria-hidden />{rows.length !== calls.length && rows.length + "/"}{calls.length} {text("次调用", "calls")}</span>
        <span className="inline-flex items-center gap-1"><CloseCircleLinear size={14} aria-hidden className={failures ? "text-fg-red" : ""} />{failures} {text("次失败", "failed")}</span>
        {calls.some(c => c.tokens != null) && <span className="inline-flex items-center gap-1"><StarsLinear size={14} aria-hidden />{compact(tokens)} tokens</span>}
        <span className="inline-flex items-center gap-1"><ClockCircleLinear size={14} aria-hidden />{time(end)}</span>
        {live && <span className="ml-auto inline-flex h-5 items-center gap-[5px] rounded-[5px] bg-foreground/[0.06] px-[7px] font-medium text-fg-black"><span className="size-1.5 rounded-full bg-foreground motion-safe:animate-[forge-pulse-dot_1400ms_ease-in-out_infinite]" />{text("实时", "Live")}</span>}
      </footer>
    </section>
  );
}

function CallDetail({ call, retries, close, locale }: { call: NetworkCall; retries: boolean; close: () => void; locale: AgentLocale }) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [page, show] = useState(retries ? 3 : 0);
  const [result, report] = useState("");
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { closeButton.current?.focus({ preventScroll: true }); }, []);
  const labels = [text("请求", "Request"), text("响应", "Response"), text("耗时", "Timing"), text("重试", "Retries")];
  const payload = JSON.stringify([call.request, call.response, {
    startMs: call.startMs, queuedMs: call.queuedMs, waitMs: call.waitMs, durationMs: call.durationMs, endMs: call.startMs + call.durationMs,
  }, call.retries ?? []][page], null, 2) ?? "—";
  return (
    <aside aria-label={call.name} onKeyDown={e => { if (e.key === "Escape") close(); }}
      className="absolute inset-y-0 right-0 z-20 flex w-full max-w-[440px] flex-col gap-2 border-l border-fg-grey-200 bg-background p-3 shadow-xl motion-safe:starting:translate-x-full motion-safe:transition-transform">
      <div className="flex items-center gap-2">
        <CallIcon call={call} size={20} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-medium">{call.name} <span className="font-normal text-fg-grey-700">{call.summary}</span></div>
          <div className="truncate text-fg-grey-700">{call.kind === "llm" ? "LLM" : text("工具", "Tool")} · {call.agent} · {size(call)} · {seconds(call.durationMs)}</div>
        </div>
        <span className={call.error ? "text-fg-red" : call.running ? "text-fg-black" : "text-fg-green-700"}>{call.error ? text("失败", "Failed") : call.running ? text("进行中", "Running") : text("完成", "Done")}</span>
        <button type="button" aria-label={text("关闭", "Close")} ref={closeButton} className="grid size-7 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100" onClick={close}>×</button>
      </div>
      <div className="flex max-w-full self-start overflow-x-auto rounded-md bg-fg-grey-100 p-0.5">
        {labels.map((label, i) => <button key={label} type="button" aria-pressed={i === page} onClick={() => { show(i); report(""); }}
          className={cn("h-6 shrink-0 cursor-pointer rounded-md px-2 text-xs text-fg-grey-700 aria-pressed:bg-background aria-pressed:text-fg-black", labelTracking(label))}>{label}</button>)}
      </div>
      <div className="relative min-h-0 flex-1 rounded-lg bg-fg-grey-50">
        <button type="button" aria-label={text("复制", "Copy")} className="absolute top-2 right-3 grid size-6 cursor-pointer place-items-center rounded hover:bg-fg-grey-100"
          onClick={async () => {
            try { await navigator.clipboard.writeText(payload); report(text("已复制", "Copied")); }
            catch { report(text("复制失败", "Copy failed")); }
          }}><CopyLinear size={14} aria-hidden /></button>
        <span role="status" className="absolute top-2 right-10 bg-fg-grey-50">{result}</span>
        <pre className="h-full overflow-auto p-2.5 pr-11 break-all whitespace-pre-wrap">{payload}</pre>
      </div>
    </aside>
  );
}

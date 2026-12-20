"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AgentCard } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type NetworkCall = {
  id: string;
  name: string;
  agent: string;
  kind: "llm" | "tool";
  startMs: number;
  durationMs: number;
  bytes: number;
  request: unknown;
  response: unknown;
  error?: boolean;
  retries?: unknown[];
};
export type ToolCallsNetworkProps = {
  title: ReactNode;
  calls: NetworkCall[];
  live?: boolean;
  locale?: AgentLocale;
  className?: string;
};
const seconds = (ms: number) => (ms / 1000).toFixed(2) + "s";
type SortKey = "name" | "agent" | "bytes" | "durationMs" | "startMs";

export function ToolCallsNetwork({ title, calls, live, locale = "zh", className }: ToolCallsNetworkProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const [filter, set] = useState(0);
  const [query, search] = useState("");
  const [sort, order] = useState<SortKey>("startMs");
  const [desc, reverse] = useState(false);
  const [id, open] = useState<string>();
  const [range, zoom] = useState([0, 100]);
  const list = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const end = Math.max(1, ...calls.map((c) => c.startMs + c.durationMs));
  const from = (range[0] * end) / 100,
    to = (range[1] * end) / 100;
  const groups = [
    calls,
    calls.filter((c) => c.kind === "llm"),
    calls.filter((c) => c.kind === "tool"),
    calls.filter((c) => c.error),
    calls.filter((c) => c.retries?.length),
  ];
  const rows = groups[filter]
    .filter(
      (c) =>
        c.startMs <= to &&
        c.startMs + c.durationMs >= from &&
        (c.name + " " + c.agent).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => (desc ? -1 : 1) * (a[sort] === b[sort] ? 0 : a[sort] < b[sort] ? -1 : 1));
  const current = calls.find((c) => c.id === id);
  const latest = calls.at(-1)?.id;
  const keys: SortKey[] = ["name", "agent", "bytes", "durationMs", "startMs"];
  useEffect(() => {
    if (live && !id && list.current && sort === "startMs")
      list.current.scrollTop = desc ? 0 : list.current.scrollHeight;
  }, [latest, live, id, sort, desc]);
  useEffect(() => {
    if (id) closeButton.current?.focus();
  }, [id]);
  function close() {
    open(undefined);
    trigger.current?.focus();
  }
  return (
    <AgentCard title={title} className={cn("w-full", className)}>
      <div className="relative overflow-hidden text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {[
            text("全部", "All"),
            "LLM",
            text("工具", "Tools"),
            text("错误", "Errors"),
            text("重试", "Retries"),
          ].map((name, i) => (
            <button
              type="button"
              key={name}
              aria-pressed={filter === i}
              className="cursor-pointer rounded px-2 py-1 aria-pressed:bg-fg-grey-100"
              onClick={() => set(i)}
            >
              {name} {groups[i].length}
            </button>
          ))}
          <input
            type="search"
            aria-label={text("筛选调用", "Filter calls")}
            placeholder={text("筛选调用", "Filter calls")}
            value={query}
            onChange={(e) => search(e.target.value)}
            className="min-w-0 flex-1 basis-32 rounded border border-fg-grey-200 px-2 py-1"
          />
        </div>
        <div className="relative mt-2 h-12 overflow-hidden rounded bg-fg-grey-50" aria-hidden>
          {calls.map((c, j) => (
            <span
              key={c.id}
              className={cn(
                "absolute h-1 rounded",
                c.error ? "bg-fg-red" : c.kind === "tool" ? "bg-fg-blue-400" : "bg-fg-violet-400",
              )}
              style={{
                left: (100 * c.startMs) / end + "%",
                width: (100 * c.durationMs) / end + "%",
                top: 4 + (j % 6) * 7,
              }}
            />
          ))}
          <span
            className="absolute inset-y-0 border-x border-fg-blue bg-fg-blue/10"
            style={{ left: range[0] + "%", right: 100 - range[1] + "%" }}
          />
        </div>
        <div className="my-2 flex items-center gap-1 tabular-nums">
          <span>{seconds(from)}</span>
          {range.map((v, i) => (
            <input
              type="range"
              key={i}
              className="min-w-0 flex-1"
              aria-label={i ? text("结束", "End") : text("开始", "Start")}
              min={0}
              max={100}
              value={v}
              aria-valuetext={seconds((v * end) / 100)}
              onChange={(e) =>
                zoom(
                  i
                    ? [range[0], Math.max(range[0] + 1, +e.target.value)]
                    : [Math.min(range[1] - 1, +e.target.value), range[1]],
                )
              }
            />
          ))}
          <span>{seconds(to)}</span>
        </div>
        <div ref={list} className="max-h-64 overflow-auto">
          <table className="w-full text-left tabular-nums" style={{ minWidth: 570 }}>
            <thead className="sticky top-0 z-10 bg-background">
              <tr>
                {[
                  text("名称", "Name"),
                  text("智能体", "Agent"),
                  text("大小", "Size"),
                  text("耗时", "Time"),
                  text("瀑布图", "Waterfall"),
                ].map((label, j) => (
                  <th
                    key={label}
                    aria-sort={keys[j] === sort ? (desc ? "descending" : "ascending") : "none"}
                    className="py-2"
                  >
                    <button
                      type="button"
                      className="cursor-pointer"
                      onClick={() => {
                        reverse(keys[j] === sort && !desc);
                        order(keys[j]);
                      }}
                    >
                      {label}
                      {keys[j] === sort && (desc ? " ↓" : " ↑")}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr
                  key={c.id}
                  className="cursor-pointer hover:bg-fg-grey-50"
                  onClick={(e) => {
                    trigger.current = e.currentTarget.querySelector("button");
                    open(c.id);
                  }}
                >
                  <td className="py-2">
                    <button type="button" className={cn("cursor-pointer", c.error && "text-fg-red")}>
                      {c.error && "! "}
                      {c.name}
                      {!!c.retries?.length && " ↻" + c.retries.length}
                    </button>
                  </td>
                  <td>{c.agent}</td>
                  <td>{(c.bytes / 1024).toFixed(1)} KB</td>
                  <td>{seconds(c.durationMs)}</td>
                  <td className="w-1/3">
                    <div
                      className={cn(
                        "h-2 min-w-px rounded",
                        c.error ? "bg-fg-red" : c.kind === "tool" ? "bg-fg-blue-400" : "bg-fg-violet-400",
                      )}
                      style={{
                        marginLeft: (100 * Math.max(0, c.startMs - from)) / (to - from) + "%",
                        width:
                          (100 * (Math.min(c.startMs + c.durationMs, to) - Math.max(from, c.startMs))) /
                            (to - from) +
                          "%",
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div role="status" className="p-3">
              {text("无匹配调用", "No matching calls")}
            </div>
          )}
        </div>
        {current && (
          <aside
            aria-label={current.name}
            onKeyDown={(e) => {
              if (e.key === "Escape") close();
            }}
            className="absolute inset-y-0 right-0 z-20 w-full max-w-sm overflow-auto rounded-lg border border-fg-grey-200 bg-background p-3 shadow-lg motion-safe:starting:translate-x-full motion-safe:transition-transform"
          >
            <div className="flex justify-between gap-2">
              <strong>{current.name}</strong>
              <button type="button" ref={closeButton} className="cursor-pointer text-fg-blue" onClick={close}>
                {text("关闭", "Close")}
              </button>
            </div>
            {[text("请求", "Request"), text("响应", "Response"), text("重试", "Retries")].map((label, i) => (
              <div key={label} className="mt-3">
                <strong>{label}</strong>
                <pre className="mt-1 whitespace-pre-wrap break-all rounded bg-fg-grey-50 p-2">
                  {JSON.stringify([current.request, current.response, current.retries ?? []][i], null, 2)}
                </pre>
              </div>
            ))}
          </aside>
        )}
      </div>
    </AgentCard>
  );
}

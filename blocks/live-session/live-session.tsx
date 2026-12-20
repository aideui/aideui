"use client";

import { useEffect, useState } from "react";
import { Button } from "@aideui/core";

export interface SessionStep {
  id: string;
  owner: string;
  task: string;
  message: string;
  tokens: number;
  time: string;
}
export interface LiveSessionProps {
  steps?: SessionStep[];
  initialCount?: number;
  intervalMs?: number;
  limit?: number;
  onSend?: (message: string, recipient?: string) => void;
}

const sample: SessionStep[] = [
  {
    id: "plan",
    owner: "协调员",
    task: "拆分调研任务",
    message: "请研究员核对套餐价格，编辑整理公开说明。",
    tokens: 4300,
    time: "14:01",
  },
  {
    id: "sources",
    owner: "研究员",
    task: "对比三种套餐",
    message: "基础版按席位付费，团队版提供共享空间，企业版需询价。",
    tokens: 6500,
    time: "14:02",
  },
  {
    id: "draft",
    owner: "编辑",
    task: "整理价格表",
    message: "已按月付和年付分别列出价格，保留企业版询价入口。",
    tokens: 3700,
    time: "14:03",
  },
  {
    id: "verify",
    owner: "研究员",
    task: "复核计费口径",
    message: "年付折扣已核对，税费须另计。",
    tokens: 4100,
    time: "14:04",
  },
  {
    id: "finish",
    owner: "协调员",
    task: "汇总交付",
    message: "对比表和引用来源已整理完毕，可以复核。",
    tokens: 3000,
    time: "14:05",
  },
];

export function LiveSession({
  steps = sample,
  initialCount = 2,
  intervalMs = 5200,
  limit = 200000,
  onSend,
}: LiveSessionProps) {
  const [count, advance] = useState(Math.min(initialCount, steps.length));
  const [paused, pause] = useState(false);
  const [selected, choose] = useState("全部");
  const [draft, edit] = useState("");
  const [posts, save] = useState<{ text: string; recipient?: string; at: number }[]>([]);
  const agents = [...new Set(steps.map((s) => s.owner))];
  const done = count >= steps.length;
  useEffect(() => {
    if (done || paused || intervalMs <= 0) return;
    const timer = setTimeout(() => advance((c) => c + 1), intervalMs);
    return () => clearTimeout(timer);
  }, [count, done, paused, intervalMs]);
  const mention = draft.match(/@([^@\s]*)$/);
  function submit() {
    const text = draft.trim();
    if (!text) return;
    const recipient = agents.find((a) => text.includes("@" + a));
    onSend?.(text, recipient);
    save([...posts, { text, recipient, at: count }]);
    edit("");
  }
  const visible = steps.slice(0, count);
  const parts = [
    ["系统提示", 4200],
    ["工具", 13200],
    ["文件", 12800],
    [
      "对话",
      visible.reduce((n, s) => n + s.tokens, 0) + posts.reduce((n, p) => n + Math.ceil(p.text.length / 2), 0),
    ],
    ["记忆", 3900],
  ] as const;
  const used = parts.reduce((n, p) => n + p[1], 0);
  const colors = ["bg-fg-blue-400", "bg-fg-violet-400", "bg-fg-green-500", "bg-fg-yellow-500", "bg-fg-red-400"];
  function user(at: number) {
    return posts.map(
      (p, i) =>
        p.at === at && (
          <li
            key={"post" + i}
            className="ml-auto max-w-[88%] rounded-xl bg-fg-grey-100 p-3"
            style={{ opacity: selected === "全部" || selected === "我" || p.recipient === selected ? 1 : 0.35 }}
          >
            <strong>我</strong>
            <p className="break-all">{p.text}</p>
          </li>
        ),
    );
  }
  return (
    <section
      aria-label="智能体协作会话"
      className="mx-auto grid max-w-6xl min-w-0 gap-4 text-sm md:grid-cols-[minmax(0,1fr)_18rem]"
    >
      <div className="flex min-w-0 flex-col rounded-xl bg-background p-4">
        <div className="flex flex-wrap items-center gap-1">
          {["全部", "我", ...agents].map((a) => (
            <button
              key={a}
              type="button"
              aria-pressed={selected === a}
              className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100"
              onClick={() => choose(a)}
            >
              {a}
            </button>
          ))}
          <span className="ml-auto text-xs text-fg-blue">{done ? "已完成" : paused ? "已暂停" : "协作中"}</span>
        </div>
        <ol
          aria-live="polite"
          className="my-4 max-h-96 flex-1 space-y-3 overflow-y-auto pr-2"
          ref={(el) => {
            if (el && el.dataset.total !== String(count + posts.length)) {
              el.dataset.total = String(count + posts.length);
              el.scrollTop = el.scrollHeight;
            }
          }}
        >
          {user(0)}
          {visible.map((s, i) => [
            <li
              key={s.id}
              className="rounded-xl border border-fg-grey-200 p-3 transition-opacity motion-safe:animate-[forge-fade-up_240ms_ease-out]"
              style={{ opacity: selected === "全部" || selected === s.owner ? 1 : 0.35 }}
            >
              <strong>{s.owner}</strong>
              <time className="ml-2 text-xs text-fg-grey-600">{s.time}</time>
              <p className="mt-1 leading-6">{s.message}</p>
            </li>,
            ...user(i + 1),
          ])}
        </ol>
        {mention && (
          <div className="mb-2 flex flex-wrap gap-2">
            {agents
              .filter((a) => a.includes(mention[1]))
              .map((a) => (
                <button
                  key={a}
                  type="button"
                  className="cursor-pointer text-fg-blue"
                  onClick={(e) => {
                    edit(draft.slice(0, mention.index) + "@" + a + " ");
                    e.currentTarget.closest("section")?.querySelector("input")?.focus();
                  }}
                >
                  @{a}
                </button>
              ))}
          </div>
        )}
        <div className="flex items-center gap-2">
          <input
            aria-label="团队消息"
            placeholder="输入消息，@ 点名智能体"
            value={draft}
            onChange={(e) => edit(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-fg-grey-200 p-2"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
          />
          <Button color="blue" disabled={!draft.trim()} onClick={submit}>
            发送
          </Button>
        </div>
      </div>
      <aside className="space-y-4">
        <article className="space-y-3 rounded-xl bg-background p-4">
          <div className="flex justify-between">
            <strong>
              团队计划 · {count}/{steps.length}
            </strong>
            {!done && (
              <button type="button" className="cursor-pointer text-fg-blue" onClick={() => pause(!paused)}>
                {paused ? "继续" : "暂停"}
              </button>
            )}
          </div>
          {steps.map((s, i) => (
            <p
              key={s.id}
              className="text-xs transition-opacity"
              style={{ opacity: selected === "全部" || selected === s.owner ? 1 : 0.35 }}
            >
              <span className={i < count ? "text-fg-blue" : "text-fg-grey-600"}>{i < count ? "✓" : "○"} </span>
              {s.task} · {s.owner}
            </p>
          ))}
          {!done && (
            <button
              type="button"
              onClick={() => advance(count + 1)}
              className="cursor-pointer text-xs text-fg-blue"
            >
              完成下一步
            </button>
          )}
        </article>
        <article className="space-y-2 rounded-xl bg-background p-4">
          <strong>共享上下文</strong>
          <output className={used > limit ? "block text-fg-red" : "block"}>
            {used.toLocaleString("en-US")} / {limit.toLocaleString("en-US")} ·{" "}
            {Math.round((used * 100) / Math.max(limit, 1))}%
          </output>
          <div className="grid grid-cols-[repeat(25,minmax(0,1fr))] gap-0.5" aria-hidden>
            {Array.from({ length: 200 }, (_, i) => {
              const k = parts.findIndex(
                (_, j) => parts.slice(0, j + 1).reduce((n, p) => n + p[1], 0) > (i * limit) / 200,
              );
              return <i key={i} className={"h-2 rounded-sm " + (colors[k] ?? "bg-fg-grey-100")} />;
            })}
          </div>
          {parts.map(([label, n], i) => (
            <div key={label} className="flex items-center gap-2 text-xs">
              <i className={"size-2 rounded-sm " + colors[i]} />
              {label}
              <span className="ml-auto tabular-nums">{n.toLocaleString("en-US")}</span>
            </div>
          ))}
        </article>
      </aside>
    </section>
  );
}

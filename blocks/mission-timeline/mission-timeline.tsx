"use client";
import { useState } from "react";
import { Button, cn } from "@aideui/core";

type Phase = "进行中" | "待确认" | "失败" | "已完成";
export interface MissionLane {
  id: string;
  name: string;
  model: string;
  tasks: { label: string; start: number; end: number }[];
  status: Phase;
  question?: string;
}
export interface MissionTimelineProps {
  lanes?: MissionLane[];
  /** Minutes since the beginning of the review period. */
  duration?: number;
  onAnswer?: (id: string, answer: "批准" | "退回" | "重试") => void;
}
const sample: MissionLane[] = [
  {
    id: "lead",
    name: "上线负责人",
    model: "Orion",
    status: "进行中",
    tasks: [
      { label: "制定计划", start: 1, end: 10 },
      { label: "协调发布", start: 11, end: 45 },
    ],
  },
  {
    id: "research",
    name: "研究员",
    model: "Echo",
    status: "已完成",
    tasks: [{ label: "核对价格", start: 6, end: 17 }],
  },
  {
    id: "writer",
    name: "编辑",
    model: "Luna",
    status: "进行中",
    tasks: [{ label: "撰写文案", start: 18, end: 45 }],
  },
  {
    id: "review",
    name: "发布助手",
    model: "Nova",
    status: "待确认",
    question: "是否合并新版定价页的修改？",
    tasks: [{ label: "合并修改", start: 29, end: 45 }],
  },
  {
    id: "support",
    name: "客服负责人",
    model: "Echo",
    status: "进行中",
    tasks: [{ label: "答复工单", start: 3, end: 45 }],
  },
  {
    id: "bill",
    name: "账务助手",
    model: "Orion",
    status: "失败",
    question: "账单导出超时，是否重新生成？",
    tasks: [{ label: "导出账单", start: 14, end: 23 }],
  },
  {
    id: "ops",
    name: "运营助手",
    model: "Luna",
    status: "待确认",
    question: "确认将新版套餐开放给全部客户？",
    tasks: [{ label: "启用套餐", start: 35, end: 45 }],
  },
];
const tint = {
  进行中: "bg-fg-blue-50 text-fg-blue",
  已完成: "bg-fg-grey-100 text-fg-grey-700",
  待确认: "bg-fg-yellow-50 text-fg-yellow-600",
  失败: "bg-fg-red-50 text-fg-red",
};
const filters = ["全部", "进行中", "待确认", "失败", "已完成"] as const;
export function MissionTimeline({ lanes = sample, duration = 45, onAnswer }: MissionTimelineProps) {
  const [filter, choose] = useState<(typeof filters)[number]>("全部");
  const [decisions, save] = useState<Record<string, Phase>>({});
  const [active, highlight] = useState<string>();
  const [open, toggle] = useState<string>();
  const [notice, announce] = useState("");
  const all = lanes.map((l) => ({ ...l, status: decisions[l.id] ?? l.status }));
  const rows = all.filter((l) => filter === "全部" || l.status === filter);
  const inbox = rows.filter((l) => l.status === "待确认" || l.status === "失败");
  const span = Math.max(1, duration);
  const pct = (m: number) => Math.max(0, Math.min(100, (m * 100) / span));
  const points = rows
    .flatMap((l) =>
      l.tasks.map((t, j) => ({
        lane: l,
        t,
        x: 10 + 5.8 * pct(t.start),
        y: 15 + filters.indexOf(j === l.tasks.length - 1 ? l.status : "已完成") * 13,
      })),
    )
    .sort((a, b) => a.x - b.x);
  return (
    <section aria-label="智能体任务时间轴" className="mx-auto max-w-6xl space-y-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">任务时间轴</h2>
        <div className="flex flex-wrap gap-1">
          {filters.map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={s === filter}
              onClick={() => {
                choose(s);
                highlight(undefined);
                toggle(undefined);
                announce("");
              }}
              className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-background aria-pressed:text-fg-blue"
            >
              {s} {all.filter((l) => s === "全部" || l.status === s).length}
            </button>
          ))}
        </div>
      </header>
      <article className="rounded-xl bg-background p-4">
        <div className="flex flex-wrap justify-between gap-2">
          <strong>自上次查看以来</strong>
          <span>
            {rows.length} 个智能体 · {inbox.length} 需处理
          </span>
        </div>
        <div className="overflow-x-auto">
          <div className="relative" style={{ minWidth: 580, aspectRatio: "600 / 100" }}>
            <svg aria-hidden className="absolute size-full text-fg-grey-400" viewBox="0 0 600 100">
              <path
                fill="none"
                stroke="currentColor"
                d={
                  "M0 90 " +
                  points
                    .map(({ x, y }, i) => {
                      const prev = points[i - 1],
                        mid = ((prev?.x ?? 0) + x) / 2;
                      return "C" + mid + " " + (prev?.y ?? 90) + " " + mid + " " + y + " " + x + " " + y;
                    })
                    .join(" ") +
                  " L600 90"
                }
              />
            </svg>
            {points.map(({ lane, t, x, y }) => (
              <button
                key={lane.id + t.start}
                type="button"
                aria-label={lane.name + " · " + t.label}
                className={cn(
                  "absolute grid size-5 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full",
                  tint[lane.status],
                )}
                style={{ left: x / 6 + "%", top: y + "%" }}
                onMouseEnter={() => highlight(lane.id)}
                onMouseLeave={() => highlight(undefined)}
                onFocus={() => highlight(lane.id)}
                onBlur={() => highlight(undefined)}
                onClick={() => toggle(lane.id)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") highlight(undefined);
                }}
              >
                <i className="size-1.5 rounded-full bg-current" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-between text-xs text-fg-grey-600">
          <span>{span} 分钟前</span>
          <output>{rows.find((l) => l.id === active)?.name ?? notice}</output>
          <span>现在</span>
        </div>
      </article>
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <article className="min-w-0 rounded-xl bg-background p-4">
          <strong>任务进度 · {rows.length}</strong>
          <div className="overflow-x-auto py-3">
            <div className="text-xs" style={{ minWidth: 540 }}>
              <div className="ml-28 flex justify-between text-fg-grey-600">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i}>{i === 3 ? "现在" : "−" + Math.round((span * (3 - i)) / 3) + " 分"}</span>
                ))}
              </div>
              {rows.map((l) => (
                <div
                  key={l.id}
                  data-lane={l.id}
                  className={cn(
                    "flex items-center border-b border-fg-grey-100 py-2 transition-opacity",
                    active && active !== l.id && "opacity-20",
                  )}
                >
                  <div className="w-28 shrink-0">
                    <strong>{l.name}</strong>
                    <div className="text-fg-grey-600">
                      {l.model} · {l.status}
                    </div>
                  </div>
                  <div className="relative h-8 flex-1">
                    {l.tasks.map((t, j) => (
                      <button
                        type="button"
                        key={t.start}
                        aria-label={l.name + " " + t.label + " " + t.start + "–" + t.end + " 分钟"}
                        className={cn(
                          "absolute inset-y-0 cursor-pointer truncate rounded-md px-1 text-left",
                          tint[j === l.tasks.length - 1 ? l.status : "已完成"],
                        )}
                        style={{ left: pct(t.start) + "%", width: Math.max(0, pct(t.end) - pct(t.start)) + "%" }}
                        onClick={() => {
                          toggle(l.id);
                          announce(t.label + " · " + (t.end - t.start) + " 分钟");
                        }}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {!rows.length && <p className="mt-4">暂无匹配任务</p>}
            </div>
          </div>
        </article>
        <aside className="space-y-2">
          <strong>需要你处理 · {inbox.length}</strong>
          {inbox.map((l) => (
            <div key={l.id} className="rounded-xl bg-background p-3 text-xs">
              <button
                type="button"
                className="w-full cursor-pointer text-left"
                aria-expanded={open === l.id}
                onClick={() => toggle(open === l.id ? undefined : l.id)}
              >
                <strong className="block">{l.tasks.at(-1)?.label}</strong>
                <span className={cn("mr-1 rounded", tint[l.status])}>{l.status}</span>
                {l.name}
              </button>
              {open === l.id && (
                <>
                  <p className="my-2">{l.question}</p>
                  <div className="flex gap-2">
                    {(l.status === "失败" ? (["重试"] as const) : (["批准", "退回"] as const)).map((answer) => (
                      <Button
                        key={answer}
                        size="sm"
                        variant={answer === "退回" ? "secondary" : "primary"}
                        onClick={() => {
                          onAnswer?.(l.id, answer);
                          save({ ...decisions, [l.id]: answer === "批准" ? "已完成" : "进行中" });
                          announce(l.name + " · 已" + answer);
                          toggle(undefined);
                          highlight(undefined);
                        }}
                      >
                        {answer}
                      </Button>
                    ))}
                  </div>
                </>
              )}
            </div>
          ))}
          {!inbox.length && <p>暂无待办</p>}
        </aside>
      </div>
    </section>
  );
}

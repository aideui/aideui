"use client";

import { useState } from "react";
import { Button } from "@aideui/core";

type State = "运行中" | "待确认" | "失败" | "已完成";
export interface MissionAgent {
  id: string;
  parent?: string;
  name: string;
  task: string;
  status: State;
  minute: number;
  question?: string;
  cost: number;
}
export interface MissionControlProps {
  agents?: MissionAgent[];
  onAnswer?: (id: string, answer: "批准" | "退回" | "重试") => void;
}

const sample: MissionAgent[] = [
  { id: "lead", name: "上线负责人", task: "发布新版价格页", status: "运行中", minute: 3, cost: 1.26 },
  {
    id: "research",
    parent: "lead",
    name: "研究员",
    task: "核对同类产品价格",
    status: "已完成",
    minute: 8,
    cost: 0.42,
  },
  { id: "writer", parent: "lead", name: "编辑", task: "完善套餐文案", status: "运行中", minute: 14, cost: 0.78 },
  {
    id: "release",
    parent: "lead",
    name: "发布助手",
    task: "合并核对清单",
    question: "是否合并 12 处文案修改？",
    status: "待确认",
    minute: 19,
    cost: 0.23,
  },
  { id: "support", name: "客服负责人", task: "更新常见问题", status: "运行中", minute: 29, cost: 0.96 },
  {
    id: "import",
    parent: "support",
    name: "同步助手",
    task: "导入客户反馈",
    question: "读取反馈时连接超时",
    status: "失败",
    minute: 37,
    cost: 0.17,
  },
  {
    id: "ops",
    name: "运营助手",
    task: "开启新套餐",
    question: "确认对现有客户开放新套餐？",
    status: "待确认",
    minute: 42,
    cost: 0.36,
  },
];
const states = ["全部", "运行中", "待确认", "失败", "已完成"] as const;
const color = {
  运行中: "text-fg-blue",
  已完成: "text-fg-green-500",
  失败: "text-fg-red",
  待确认: "text-fg-yellow-500",
};
const height = { 运行中: 54, 已完成: 75, 失败: 12, 待确认: 32 };

export function MissionControl({ agents = sample, onAnswer }: MissionControlProps) {
  const [changes, update] = useState<Record<string, State>>({});
  const [filter, choose] = useState<(typeof states)[number]>("全部");
  const [hover, highlight] = useState<string>();
  const [open, expand] = useState<string>();
  const [result, notify] = useState("");
  const all = agents.map((a) => ({ ...a, status: changes[a.id] ?? a.status }));
  const rows = all.filter((a) => filter === "全部" || a.status === filter).sort((a, b) => a.minute - b.minute);
  const needs = (a: MissionAgent) => a.status === "待确认" || a.status === "失败";
  const inbox = rows.filter(needs);
  const roots = all.filter((a) => !a.parent && rows.some((r) => r.id === a.id || r.parent === a.id));
  const end = Math.max(45, ...all.map((a) => a.minute));
  const x = (a: MissionAgent) => 10 + (a.minute / end) * 580;
  function actions(a: MissionAgent) {
    const options = a.status === "失败" ? (["重试"] as const) : (["批准", "退回"] as const);
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        {options.map((answer) => (
          <Button
            key={answer}
            color="blue"
            variant={answer === "退回" ? "secondary" : "primary"}
            onClick={() => {
              onAnswer?.(a.id, answer);
              update({ ...changes, [a.id]: answer === "批准" ? "已完成" : "运行中" });
              notify(a.name + " · 已" + answer);
              expand(undefined);
              highlight(undefined);
            }}
          >
            {answer}
          </Button>
        ))}
      </div>
    );
  }
  function card(a: MissionAgent) {
    return (
      <article
        key={a.id}
        className="min-w-0 rounded-xl border border-fg-grey-200 bg-background p-3 transition-opacity"
        style={{ opacity: hover && hover !== a.id ? 0.35 : 1 }}
      >
        <div className="flex flex-wrap justify-between gap-1">
          <strong>{a.name}</strong>
          <span className={color[a.status]}>{a.status}</span>
        </div>
        <p className="my-2">{a.task}</p>
        <span className="text-fg-grey-600">
          ${a.cost.toFixed(2)} · 第 {a.minute} 分钟
        </span>
        {needs(a) && (
          <>
            <p className="mt-2">{a.question}</p>
            {actions(a)}
          </>
        )}
      </article>
    );
  }
  return (
    <section aria-label="智能体调度台" className="mx-auto max-w-6xl space-y-4 text-sm">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">智能体调度台</h2>
        <div className="flex flex-wrap gap-1">
          {states.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={s === filter}
              className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-background aria-pressed:text-fg-blue"
              onClick={() => {
                choose(s);
                expand(undefined);
                highlight(undefined);
              }}
            >
              {s} {all.filter((a) => s === "全部" || s === a.status).length}
            </button>
          ))}
        </div>
      </header>
      <div className="rounded-xl bg-background p-4">
        <div className="flex flex-wrap justify-between gap-2">
          <strong>自上次查看以来</strong>
          <span>
            {rows.length} 个智能体 · {rows.filter((a) => a.status === "已完成").length} 已完成 · {inbox.length}{" "}
            需处理
          </span>
        </div>
        <div className="overflow-x-auto">
          <div className="relative my-2" style={{ minWidth: 540, aspectRatio: "600 / 100" }}>
            <svg viewBox="0 0 600 100" className="absolute size-full text-fg-grey-400" aria-hidden>
              <path
                d={
                  "M0 90 " +
                  rows
                    .map((a, i) => {
                      const prev = rows[i - 1],
                        mid = (x(a) + (prev ? x(prev) : 0)) / 2;
                      return (
                        "C" +
                        mid +
                        " " +
                        (prev ? height[prev.status] : 90) +
                        " " +
                        mid +
                        " " +
                        height[a.status] +
                        " " +
                        x(a) +
                        " " +
                        height[a.status]
                      );
                    })
                    .join(" ") +
                  " L600 90"
                }
                fill="none"
                stroke="currentColor"
              />
            </svg>
            {rows.map((a) => (
              <button
                type="button"
                key={a.id}
                aria-label={a.name + " · " + a.status}
                onMouseEnter={() => highlight(a.id)}
                onMouseLeave={() => highlight(undefined)}
                onFocus={() => highlight(a.id)}
                onBlur={() => highlight(undefined)}
                onClick={() => {
                  highlight(a.id);
                  expand(a.id);
                }}
                className={
                  "absolute grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full " +
                  color[a.status]
                }
                style={{ left: x(a) / 6 + "%", top: height[a.status] + "%" }}
              >
                <span className="size-2 rounded-full bg-current" />
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-between text-xs text-fg-grey-600">
          <span>{end} 分钟前</span>
          <output>{rows.find((a) => a.id === hover)?.task ?? result}</output>
          <span>现在</span>
        </div>
      </div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4 rounded-xl bg-background p-4 text-xs">
          <strong className="text-sm">团队分工 · {rows.length}</strong>
          {roots.map((a) => {
            const children = rows.filter((b) => b.parent === a.id);
            return (
              <div key={a.id} className="grid items-center gap-3 sm:grid-cols-2">
                {rows.includes(a) ? card(a) : <div className="text-fg-grey-600">所属团队 · {a.name}</div>}
                {!!children.length && (
                  <div className="space-y-2 border-l border-fg-grey-300 pl-3">{children.map(card)}</div>
                )}
              </div>
            );
          })}
          {!rows.length && <p>当前状态下没有智能体</p>}
        </div>
        <aside className="space-y-2 text-xs">
          <strong className="text-sm">需要你处理 · {inbox.length}</strong>
          {inbox.map((a) => (
            <div
              key={a.id}
              className="rounded-xl bg-background p-3"
              style={{ opacity: hover && hover !== a.id ? 0.35 : 1 }}
            >
              <button
                type="button"
                className="w-full cursor-pointer text-left"
                aria-expanded={open === a.id}
                onClick={() => expand(open === a.id ? undefined : a.id)}
              >
                <strong className="block">{a.task}</strong>
                <span className={color[a.status]}>{a.status}</span> · {a.name}
              </button>
              {open === a.id && (
                <>
                  <p className="mt-2">{a.question}</p>
                  {actions(a)}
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

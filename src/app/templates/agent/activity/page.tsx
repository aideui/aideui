"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import { useEffect, useRef, useState } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark, usePageKeys } from "../_screen";

const rows = [
  ["今天", "14:52", "邮件", "安排发送项目周报", "林遥", "草稿", "等待发送", 300],
  ["今天", "14:20", "表格", "更新青山科技的跟踪状态", "自动规则", "待核对", "已跟进", 0],
  ["今天", "13:45", "文档", "调整松谷医疗的报告标题", "陆宁", "访谈摘要", "访谈纪要", 480],
  ["今天", "11:12", "任务", "分派风险复核任务", "自动规则", "未分派", "风险助手", 600],
  ["今天", "10:08", "日历", "新建季度复盘会议", "林遥", "未排期", "周四 10:00", 900],
  ["昨天", "18:30", "云盘", "整理尽调附件", "自动规则", "收件箱", "尽调资料", 0],
  ["昨天", "16:40", "文档", "移动已归档的合同", "陆宁", "工作区", "归档区", 0],
  ["前天", "09:25", "任务", "标记月报为已完成", "自动规则", "待处理", "已完成", 0],
] as const;
const filters = ["全部", "成员授权", "自动执行", "已撤回"];
export default function Activity() {
  const [query, search] = useState("");
  const [filter, select] = useState(0);
  const [index, focus] = useState(0);
  const mobile = useTemplateMobile();
  const [selection, show] = useState<number | null>();
  const detail = selection === undefined ? (mobile ? undefined : 0) : (selection ?? undefined);
  const [undone, update] = useState<number[]>([]);
  const [elapsed, tick] = useState(0);
  const [notice, announce] = useState("");
  const start = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    start.current = Date.now();
    const timer = window.setInterval(() => tick(Math.floor((Date.now() - start.current) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const ids = rows
    .map((_, i) => i)
    .filter(
      (i) =>
        rows[i].join(" ").includes(query.trim()) &&
        (!filter ||
          (filter === 3
            ? undone.includes(i)
            : filter === 2
              ? rows[i][4] === "自动规则"
              : rows[i][4] !== "自动规则")),
    );
  const current = ids.includes(index) ? index : ids[0];
  const can = (i: number) => !undone.includes(i) && rows[i][7] > elapsed;
  function undo(i: number) {
    if (!can(i) || Date.now() - start.current >= rows[i][7] * 1000) return;
    update((prev) => [...prev, i]);
    announce(rows[i][3] + "已撤回");
  }
  function change(n: number) {
    select(n);
    show(null);
    announce("");
  }
  function move(next: number) {
    if (next === undefined) return;
    focus(next);
    if (detail !== undefined) show(next);
    list.current?.querySelector<HTMLButtonElement>('[data-log="' + next + '"]')?.focus();
  }
  usePageKeys((e) => {
    const k = e.key.toLowerCase();
    if (k === "/") {
      e.preventDefault();
      input.current?.focus();
      return;
    }
    if (k === "arrowleft" || k === "arrowright") {
      e.preventDefault();
      change((filter + (k === "arrowright" ? 1 : 3)) % 4);
      return;
    }
    if (current === undefined) return;
    if (["j", "k", "arrowdown", "arrowup"].includes(k)) {
      e.preventDefault();
      move(
        ids[
          Math.max(0, Math.min(ids.length - 1, ids.indexOf(current) + (["j", "arrowdown"].includes(k) ? 1 : -1)))
        ],
      );
    } else if (k === "u") {
      e.preventDefault();
      undo(current);
    } else if (
      k === "enter" &&
      (!(e.target instanceof Element) || !e.target.closest("button,a") || e.target.closest("[data-log]"))
    ) {
      e.preventDefault();
      show(current);
    }
  });
  const entry = detail === undefined ? undefined : rows[detail];
  return (
    <AgentScreen
      slug="activity"
      tools={
        <NativeInput
          ref={input}
          aria-label="搜索活动"
          placeholder="搜索活动  /"
          className="w-40 rounded-lg border border-fg-grey-200 px-3 py-1.5"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            show(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && current !== undefined) move(current);
            if (e.key === "Escape") {
              search("");
              e.currentTarget.blur();
            }
          }}
        />
      }
      detailLabel="活动详情"
      onClose={() => show(null)}
      detail={
        entry &&
        detail !== undefined && (
          <div className="space-y-4">
            <Mark name={entry[2]} />
            <h3 className="font-semibold">{entry[3]}</h3>
            <p>
              {entry[0]} {entry[1]} · {entry[2]}
            </p>
            <p>授权来源 · {entry[4]}</p>
            <p>变更前 · {entry[5]}</p>
            <p>当前状态 · {undone.includes(detail) ? entry[5] : entry[6]}</p>
            {can(detail) ? (
              <>
                <p className="text-xs text-fg-grey-600">还可撤回 {entry[7] - elapsed} 秒</p>
                <Button onClick={() => undo(detail)}>撤回操作</Button>
              </>
            ) : (
              <p>{undone.includes(detail) ? "已撤回" : "已过撤回期限"}</p>
            )}
          </div>
        )
      }
    >
      <div className="p-4" ref={list}>
        <div className="flex flex-wrap gap-2">
          {filters.map((label, i) => (
            <Button variant="unstyled"
              key={label}
              type="button"
              aria-pressed={i === filter}
              className="cursor-pointer rounded-lg px-3 py-1.5 aria-pressed:bg-fg-grey-100"
              onClick={() => change(i)}
            >
              {label}
            </Button>
          ))}
        </div>
        <p className="my-3 text-xs text-fg-grey-600">J / K 选择 · Enter 查看 · U 撤回 · ← → 筛选</p>
        <output
          key={notice}
          className="block text-xs text-fg-blue motion-safe:animate-[forge-fade-up_220ms_ease-out]"
        >
          {notice}
        </output>
        {!ids.length && <p className="py-12 text-center">没有符合条件的活动</p>}
        {ids.map((i, pos) => {
          const [day, time, app, label, owner] = rows[i];
          return (
            <div key={i}>
              {(!pos || rows[ids[pos - 1]][0] !== day) && (
                <h2 className="mt-4 rounded-md bg-fg-grey-50 px-3 py-2 text-xs font-medium">{day}</h2>
              )}
              <div
                className={cn(
                  "flex items-center gap-1 rounded-lg border-b border-fg-grey-100 pr-2 hover:bg-fg-grey-50",
                  current === i && "bg-fg-grey-100",
                )}
              >
                <Button variant="unstyled"
                  type="button"
                  data-log={i}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg p-3 text-left"
                  onFocus={() => focus(i)}
                  onClick={() => {
                    focus(i);
                    show(i);
                  }}
                >
                  <span className="text-xs text-fg-grey-600">{time}</span>
                  <Mark name={app} tone={i % 4} />
                  <span>
                    <span className={cn("transition-opacity", undone.includes(i) && "line-through opacity-60")}>
                      {label}
                    </span>
                    <span className="block text-xs text-fg-grey-600">
                      {app} · {owner}
                    </span>
                  </span>
                </Button>
                {can(i) ? (
                  <Button variant="unstyled"
                    type="button"
                    aria-label={"撤回" + label}
                    className="shrink-0 cursor-pointer p-1 text-xs text-fg-blue"
                    onClick={() => {
                      focus(i);
                      undo(i);
                    }}
                  >
                    撤回
                  </Button>
                ) : (
                  <span className="shrink-0 text-xs text-fg-grey-600">
                    {undone.includes(i) ? "已撤回" : "已过期"}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AgentScreen>
  );
}

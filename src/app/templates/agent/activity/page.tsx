"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import { useEffect, useRef, useState } from "react";
import { Button, cn } from "@aideui/core";
import {
  MagniferLinear,
  LetterLinear,
  ChartSquareLinear,
  DocumentTextLinear,
  ListCheckLinear,
  CalendarLinear,
  FolderLinear,
} from "@aideui/core/icons";
import { AgentScreen, usePageKeys } from "../_screen";

const rows = [
  ["今天", "14:52", "邮件", "安排发送项目周报", "林遥", "草稿", "等待发送", 300],
  ["今天", "14:20", "表格", "更新青山科技的跟踪状态", "自动规则", "待核对", "已跟进", 0],
  ["今天", "13:45", "文档", "调整松谷医疗的报告标题", "陆宁", "访谈摘要", "访谈纪要", 480],
  ["今天", "11:12", "任务", "分派风险复核任务", "自动规则", "未分派", "风险助手", 600],
  ["今天", "10:08", "日历", "新建季度复盘会议", "林遥", "未排期", "周四 10:00", 900],
  ["今天", "09:32", "表格", "同步季度收入数据", "自动规则", "待更新", "已更新", 0],
  ["昨天", "18:30", "云盘", "整理尽调附件", "自动规则", "收件箱", "尽调资料", 0],
  ["昨天", "16:40", "文档", "移动已归档的合同", "陆宁", "工作区", "归档区", 0],
  ["昨天", "09:25", "任务", "标记月报为已完成", "自动规则", "待处理", "已完成", 0],
] as const;
function SourceIcon({ app, large = false }: { app: (typeof rows)[number][2]; large?: boolean }) {
  const Icon = {
    邮件: LetterLinear,
    表格: ChartSquareLinear,
    文档: DocumentTextLinear,
    任务: ListCheckLinear,
    日历: CalendarLinear,
    云盘: FolderLinear,
  }[app];
  const color = {
    邮件: "text-fg-red",
    表格: "text-fg-green-700",
    文档: "text-fg-blue",
    任务: "text-fg-violet-600",
    日历: "text-fg-blue",
    云盘: "text-fg-yellow-700",
  }[app];
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-lg bg-background shadow-xs ring-1 ring-fg-grey-100",
        large ? "size-9" : "size-[26px]",
        color,
      )}
    >
      <Icon size={large ? 22 : 17} />
    </span>
  );
}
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
          (filter === 3 ? undone.includes(i) : filter === 2 ? rows[i][4] === "自动规则" : rows[i][4] !== "自动规则")),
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
        ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(current) + (["j", "arrowdown"].includes(k) ? 1 : -1)))],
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
        <>
          <div className="mr-auto flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] max-md:flex-1">
            {filters.map((label, i) => (
              <Button
                variant="unstyled"
                key={label}
                type="button"
                aria-label={label}
                aria-pressed={i === filter}
                className="shrink-0 cursor-pointer h-7 rounded-lg px-2 max-md:px-1.5 aria-pressed:bg-fg-grey-100"
                onClick={() => change(i)}
              >
                {label}
                <span className="ml-1.5 text-xs text-fg-grey-600 max-md:hidden">
                  {
                    [
                      rows.length,
                      rows.filter((r) => r[4] !== "自动规则").length,
                      rows.filter((r) => r[4] === "自动规则").length,
                      undone.length,
                    ][i]
                  }
                </span>
              </Button>
            ))}
          </div>
          <label className="relative flex h-7 shrink-0 items-center rounded-md bg-fg-black/[.04] max-md:focus-within:absolute max-md:focus-within:inset-x-3 max-md:focus-within:z-10 max-md:focus-within:bg-background">
            <MagniferLinear size={14} className="pointer-events-none absolute left-2 text-fg-grey-700" />
            <NativeInput
              ref={input}
              aria-label="搜索活动"
              placeholder="搜索活动  /"
              className="h-7 w-7 rounded-md bg-transparent pl-7 focus:w-full md:w-[220px] md:pr-2 md:focus:w-[220px]"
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
          </label>
        </>
      }
      detailLabel={entry?.[3] ?? "活动详情"}
      onClose={() => show(null)}
      detail={
        entry &&
        detail !== undefined && (
          <div className="space-y-5 px-1 pt-1">
            <div className="flex items-center gap-3">
              <SourceIcon app={entry[2]} large />
              <div>
                <h3 className="text-sm font-medium">{entry[3]}</h3>
                <p className="text-xs text-fg-grey-700">
                  {entry[2]} · {entry[4]}
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-[56px_1fr] gap-x-3 gap-y-2.5">
              <dt className="text-fg-grey-700">时间</dt>
              <dd>
                {entry[0]} {entry[1]}
              </dd>
              <dt className="text-fg-grey-700">任务</dt>
              <dd>{entry[3]}</dd>
              <dt className="text-fg-grey-700">授权来源</dt>
              <dd>{entry[4]}</dd>
            </dl>
            <section>
              <h4 className="mb-2 text-xs text-fg-grey-700">变更记录</h4>
              <div className="divide-y divide-fg-grey-100 rounded-xl shadow-xs ring-1 ring-fg-grey-100 [&>p]:p-3">
                <p>变更前 · {entry[5]}</p>
                <p>当前状态 · {undone.includes(detail) ? entry[5] : entry[6]}</p>
              </div>
            </section>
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
      <div className="px-2 py-2.5" ref={list}>
        <p className="sr-only">J / K 选择 · Enter 查看 · U 撤回 · ← → 筛选</p>
        <output key={notice} className="block text-xs text-fg-blue motion-safe:animate-[forge-fade-up_220ms_ease-out]">
          {notice}
        </output>
        {!ids.length && <p className="py-12 text-center">没有符合条件的活动</p>}
        {ids.map((i, pos) => {
          const [day, time, app, label, owner] = rows[i];
          return (
            <div key={i}>
              {(!pos || rows[ids[pos - 1]][0] !== day) && (
                <h2
                  className={cn(
                    "mb-1 flex h-8 items-center gap-2 rounded-[10px] bg-fg-black/[.04] px-3 text-xs font-medium",
                    pos > 0 && "mt-4",
                  )}
                >
                  {day}
                  <span className="rounded-md bg-background px-1.5 py-0.5 text-fg-grey-600">
                    {ids.filter((id) => rows[id][0] === day).length}
                  </span>
                </h2>
              )}
              <div
                className={cn(
                  "mb-0.5 flex min-h-14 items-center gap-1 rounded-lg pr-2 hover:bg-fg-grey-50",
                  current === i && "bg-fg-black/[.04]",
                )}
              >
                <Button
                  variant="unstyled"
                  type="button"
                  data-log={i}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left"
                  onFocus={() => focus(i)}
                  onClick={() => {
                    focus(i);
                    show(i);
                  }}
                >
                  <span className="max-md:sr-only w-[37px] shrink-0 text-xs tabular-nums text-fg-grey-600">{time}</span>
                  <SourceIcon app={app} />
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
                  <Button
                    variant="unstyled"
                    type="button"
                    aria-label={"撤回" + label}
                    className="h-7 w-10 md:w-[70px] shrink-0 cursor-pointer rounded-lg bg-background text-xs shadow-xs ring-1 ring-fg-grey-100"
                    onClick={() => {
                      focus(i);
                      undo(i);
                    }}
                  >
                    撤回
                  </Button>
                ) : (
                  <span className="shrink-0 text-xs text-fg-grey-600">{undone.includes(i) ? "已撤回" : "已过期"}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </AgentScreen>
  );
}

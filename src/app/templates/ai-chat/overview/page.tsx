"use client";
import { NativeTextArea } from "@aideui/core/components/ui/native-controls";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, cn } from "@aideui/core";
import { WorkspaceHeader } from "../_workspace";
import { useThreads } from "../_threads";

const days = Array.from({ length: 168 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 11, 17 - 167 + i)).toISOString().slice(0, 10),
  count: (i * 13 + Math.floor(i / 7) * 5 + i * i) % 17,
}));
const files = [
  ["首页改版方案", "首页采用双栏，移动端优先展示标题和行动按钮。"],
  ["关键词清单", "官网首页、产品功能、客户案例、开发者文档。"],
  ["导入验收记录", "重复文件已跳过，失败记录支持单独重试。"],
  ["性能周报", "列表首屏加载从 1.8 秒缩短至 1.2 秒。"],
  ["合同复核清单", "需确认自动续期条款和提前解约通知期限。"],
];
const card = "min-w-0 space-y-3 rounded-xl border border-fg-grey-200 bg-background p-4";
export default function Overview() {
  const [threads, setThreads] = useThreads();
  const router = useRouter();
  const [draft, edit] = useState("");
  const [day, pick] = useState(167);
  const [recent, expand] = useState(false);
  const [more, toggle] = useState(false);
  const [file, open] = useState<number>();
  const [usage, details] = useState(false);
  const base = "/templates/ai-chat";
  function send() {
    const text = draft.trim();
    if (!text) return;
    const id = "overview-" + Date.now();
    setThreads((prev) => [
      {
        id,
        conversationOnly: true,
        title: text.slice(0, 18),
        updated: "刚刚",
        turns: [
          { id: id + "-1", role: "user", text },
          {
            id: id + "-2",
            role: "assistant",
            paragraphs: ["已记录任务。你可以在创意团队中准备广告文案，或在多智能体执行中整理项目尽调报告。"],
          },
        ],
      },
      ...prev,
    ]);
    router.push(base + "?thread=" + id);
  }
  return (
    <section aria-label="工作台" className="@container flex min-w-0 flex-1 flex-col text-sm">
      <WorkspaceHeader title="工作台" />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-[880px] space-y-6 px-4 py-8 @[720px]:py-16">
          <h2 className="text-center text-2xl font-semibold">今天想完成什么？</h2>
          <form
            className="mx-auto max-w-2xl space-y-2 rounded-2xl border border-fg-grey-200 p-4 shadow-sm"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <NativeTextArea
              aria-label="新任务"
              className="w-full resize-none"
              placeholder="描述想完成的任务"
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            <div className="flex items-center justify-between gap-2">
              <Link href={base + "/agents"} className="text-fg-grey-600 hover:text-fg-blue">
                打开创意团队
              </Link>
              <Button type="submit" size="sm" disabled={!draft.trim()}>
                发送
              </Button>
            </div>
          </form>
          <div className="grid grid-cols-1 items-start gap-3 @[460px]:grid-cols-2 @[820px]:grid-cols-3">
            <div className={cn(card, "@[460px]:col-span-2")}>
              <h3 className="font-medium">每日活动</h3>
              <div
                className="grid grid-flow-col grid-rows-7 gap-0.5"
                onKeyDown={(e) => {
                  const delta = (
                    { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1 } as Record<string, number>
                  )[e.key];
                  if (!delta) return;
                  e.preventDefault();
                  const next = Math.max(0, Math.min(167, Number((e.target as HTMLElement).dataset.day) + delta));
                  pick(next);
                  e.currentTarget.querySelectorAll("button")[next].focus();
                }}
              >
                {days.map(({ date, count }, i) => (
                  <Button variant="unstyled"
                    type="button"
                    key={date}
                    data-day={i}
                    tabIndex={i === day ? 0 : -1}
                    aria-label={date + " · " + count + " 次操作"}
                    aria-pressed={day === i}
                    onFocus={() => pick(i)}
                    onMouseEnter={() => pick(i)}
                    onClick={() => pick(i)}
                    className={cn(
                      "h-3 min-w-0 cursor-pointer rounded-[2px] aria-pressed:ring-1 aria-pressed:ring-fg-black",
                      ["bg-fg-grey-100", "bg-fg-blue/20", "bg-fg-blue/40", "bg-fg-blue/65", "bg-fg-blue"][
                        Math.floor(count / 4)
                      ],
                    )}
                  />
                ))}
              </div>
              <output className="text-xs text-fg-grey-600">
                {days[day].date} · {days[day].count} 次操作
              </output>
            </div>
            <div className={card}>
              <h3 className="font-medium">最近会话</h3>
              {threads.slice(0, recent ? threads.length : 3).map((t) => (
                <Link
                  className="block truncate hover:text-fg-blue"
                  href={base + "?thread=" + encodeURIComponent(t.id)}
                  key={t.id}
                >
                  {t.title}
                </Link>
              ))}
              {threads.length > 3 && (
                <Button variant="unstyled"
                  type="button"
                  className="cursor-pointer text-xs text-fg-blue"
                  aria-expanded={recent}
                  onClick={() => expand(!recent)}
                >
                  {recent ? "收起会话" : "另有 " + (threads.length - 3) + " 个会话"}
                </Button>
              )}
            </div>
            <div className={card}>
              <h3 className="font-medium">额度用量</h3>
              <strong className="block text-xl tabular-nums">1,284 / 2,000</strong>
              <progress
                aria-label="已用额度"
                className="w-full accent-fg-blue [&::-webkit-progress-value]:bg-fg-blue"
                max={2000}
                value={1284}
              />
              <Button variant="unstyled"
                type="button"
                className="block cursor-pointer text-xs text-fg-blue"
                aria-expanded={usage}
                onClick={() => details(!usage)}
              >
                {usage ? "收起明细" : "查看用量"}
              </Button>
              {usage && <p>对话 840 · 工具 444 · 剩余 716</p>}
            </div>
            <div className={card}>
              <h3 className="font-medium">生成的文件</h3>
              {files.slice(0, more ? files.length : 3).map(([name], i) => (
                <Button variant="unstyled"
                  type="button"
                  className="block cursor-pointer text-left hover:text-fg-blue"
                  key={name}
                  onClick={() => open(file === i ? undefined : i)}
                  aria-expanded={file === i}
                >
                  {name}
                </Button>
              ))}
              <Button variant="unstyled"
                type="button"
                className="cursor-pointer text-xs text-fg-blue"
                onClick={() => {
                  toggle(!more);
                  open(undefined);
                }}
              >
                {more ? "收起文件" : "另有 2 个文件"}
              </Button>
              {file !== undefined && (
                <article className="rounded-lg bg-fg-grey-50 p-3">
                  <strong>{files[file][0]}</strong>
                  <p className="mt-2">{files[file][1]}</p>
                </article>
              )}
            </div>
            <div className={card}>
              <h3 className="font-medium">本月与上月同期</h3>
              {[
                ["会话", 36, 28],
                ["文件", 14, 11],
              ].map(([label, now, before]) => (
                <div key={label} className="flex items-center justify-between">
                  <span>{label}</span>
                  <strong className="text-xl tabular-nums">{now}</strong>
                  <span className="text-xs text-fg-grey-600">上月 {before}</span>
                </div>
              ))}
            </div>
          </div>
          <p className="text-center text-xs text-fg-grey-600">工作区样本数据 · 2026 年 12 月 17 日</p>
        </div>
      </div>
    </section>
  );
}

"use client";

import { NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useEffect, useRef, useState } from "react";
import { Button, cn } from "@aideui/core";
import { SidebarMinimalisticLinear } from "@aideui/core/icons";
import { useSidebar } from "../_shell";

const workers = [
  ["资料研究", "提取项目资料", "text-fg-blue"],
  ["财务分析", "核对收入与费用", "text-fg-green-500"],
  ["风险排查", "查询风险清单", "text-fg-violet-500"],
  ["报告撰写", "整理报告与来源", "text-fg-blue"],
];
const questions = [
  { worker: 1, text: "财务数据源尚未连接，是否连接本地样本？", action: "连接" },
  { worker: 2, text: "风险清单读取超时，是否重试？", action: "重试" },
];

export default function AgentRunPage() {
  const { sidebarOpen, setSidebarOpen } = useSidebar();
  const [draft, edit] = useState("整理项目尽调报告，列出财务和风险要点");
  const [task, start] = useState("");
  const [phase, setPhase] = useState(0);
  const [answers, save] = useState<string[]>([]);
  const [canvas, show] = useState(false);
  const chart = useRef<HTMLDivElement>(null);
  const chat = useRef<HTMLDivElement>(null);
  const question = phase === 2 ? questions[0] : phase === 4 ? questions[1] : undefined;
  const done = phase === 6;
  const running = phase > 0 && !done;
  useEffect(() => {
    if (!phase || question || phase === 6) return;
    const timer = window.setTimeout(() => setPhase(phase + 1), phase === 1 ? 2500 : 1800);
    return () => window.clearTimeout(timer);
  }, [phase, question]);
  useEffect(() => {
    const area = chart.current;
    const thread = chat.current;
    if (thread) thread.scrollTop = thread.scrollHeight;
    if (!area || !phase) return;
    const i = question?.worker ?? (phase === 5 || phase === 6 ? 3 : null);
    area.scrollTo({
      left: (i === null ? 416 : 104 + 208 * i) - area.clientWidth / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [phase, canvas, sidebarOpen, question]);

  function answer(value: string) {
    if (!question) return;
    save([...answers, value]);
    setPhase(phase + 1);
  }
  function prompt() {
    if (!question) return null;
    return (
      <div className="mt-3 rounded-xl border border-fg-yellow-200 bg-fg-yellow-50 p-3 text-xs leading-5">
        <p>{question.text}</p>
        <div className="mt-2 flex gap-2">
          <Button size="sm" onClick={() => answer(question.action)}>
            {question.action}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => answer("跳过")}>
            跳过
          </Button>
        </div>
      </div>
    );
  }
  function status(i: number) {
    if (question?.worker === i) return "等待确认";
    if (i === 1 || i === 2) {
      if (answers[i - 1] === "跳过") return "已跳过";
      if (phase < 2 * i + 2) return "执行中";
    }
    if (i === 0 && phase === 1) return "执行中";
    if (i === 3 && !done) return phase === 5 ? "执行中" : "等待资料";
    return "已完成";
  }
  return (
    <section aria-label="多智能体执行" className="@container flex min-w-0 flex-1 flex-col text-sm">
      <header className="flex shrink-0 items-center gap-3 border-b border-fg-grey-100 px-4 py-3">
        {!sidebarOpen && (
          <Button variant="unstyled"
            type="button"
            aria-label="展开侧栏"
            onClick={() => setSidebarOpen(true)}
            className="cursor-pointer p-1"
          >
            <SidebarMinimalisticLinear size={18} />
          </Button>
        )}
        <h1 className="flex-1 font-semibold">多智能体执行</h1>
        <div className="flex gap-1 @[820px]:hidden">
          {["对话", "智能体"].map((name, i) => (
            <Button variant="unstyled"
              type="button"
              key={name}
              aria-pressed={canvas === !!i}
              className="cursor-pointer rounded-lg px-2 py-1 aria-pressed:bg-fg-grey-100"
              onClick={() => show(!!i)}
            >
              {name}
              {question && canvas !== !!i && (
                <span aria-label="待确认" className="ml-1 inline-block size-2 rounded-full bg-fg-yellow-500" />
              )}
            </Button>
          ))}
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div
          className={cn(
            "min-w-0 flex-1 flex-col gap-4 border-r border-fg-grey-100 p-4 @[820px]:flex @[820px]:w-[380px] @[820px]:flex-none",
            canvas ? "hidden" : "flex",
          )}
        >
          <div ref={chat} aria-live="polite" className="min-h-0 flex-1 space-y-4 overflow-y-auto leading-6">
            <p className="text-xs text-fg-grey-600">本地样本 · 不连接外部系统</p>
            {task ? (
              <>
                <p className="ml-5 rounded-xl bg-fg-grey-100 p-3 [overflow-wrap:anywhere]">{task}</p>
                <p>我会并行查阅项目资料、核对财务和排查风险，再汇总成报告。</p>
                {answers.map((a, i) => (
                  <p key={i} className="text-fg-grey-600">
                    {workers[questions[i].worker][0]} · {a}
                  </p>
                ))}
                {done ? (
                  <div className="rounded-xl border border-fg-grey-200 p-3">
                    <h2 className="font-semibold">尽调摘要</h2>
                    <p>
                      项目以企业订阅为主。
                      {answers[0] === "跳过" ? "财务数据待补。" : "本期收入 320 万元，费用 240 万元。"}
                      {answers[1] === "跳过" ? "风险清单待补。" : "前三大客户贡献 62% 收入，需核实续约进度。"}
                    </p>
                  </div>
                ) : question ? (
                  prompt()
                ) : (
                  <p className="text-fg-grey-600">{phase === 5 ? "正在整理报告…" : "正在核对资料…"}</p>
                )}
              </>
            ) : (
              <p>发送尽调任务后，可以在智能体画布查看每一步，也可以在这里回答问题。</p>
            )}
          </div>
          <form
            className="rounded-xl border border-fg-grey-200 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() || running) return;
              start(draft.trim());
              edit("");
              save([]);
              setPhase(1);
            }}
          >
            <NativeTextArea
              aria-label="尽调任务"
              placeholder="输入尽调任务"
              className="w-full resize-none outline-none focus-visible:ring-1 focus-visible:ring-fg-blue"
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={running || !draft.trim()}>
                发送
              </Button>
            </div>
          </form>
        </div>
        <div
          ref={chart}
          className={cn("min-w-0 flex-1 overflow-auto bg-fg-grey-50 @[820px]:block", canvas ? "block" : "hidden")}
          style={{
            backgroundImage: "radial-gradient(var(--fg-grey-200) 1px, transparent 1px)",
            backgroundSize: "16px 16px",
          }}
        >
          {!task ? (
            <div className="grid h-full place-items-center text-fg-grey-600">等待尽调任务</div>
          ) : (
            <div className="relative mx-auto w-[832px] py-12 motion-safe:animate-[forge-fade-up_240ms_ease-out]">
              <div className="mx-auto w-48 rounded-xl border border-fg-grey-200 bg-background p-4 shadow-sm">
                <strong>任务编排</strong>
                <p className="mt-2 text-xs text-fg-grey-600">
                  {done ? "已生成摘要" : question ? "需要你确认" : "正在分配与汇总任务"}
                </p>
              </div>
              <svg aria-hidden width="832" height="88" className="block">
                {workers.map(([name, , color], i) => {
                  const path = "M416 0 V38 H" + (104 + i * 208) + " V88";
                  return (
                    <g key={name} className={color}>
                      <path
                        d={path}
                        fill="none"
                        stroke="currentColor"
                        opacity=".45"
                        strokeDasharray={question?.worker === i ? "5 4" : undefined}
                      />
                      {status(i) === "执行中" && (
                        <circle className="motion-reduce:hidden" r="4" fill="currentColor">
                          <animateMotion dur="2s" repeatCount="indefinite" path={path} />
                        </circle>
                      )}
                    </g>
                  );
                })}
              </svg>
              <div className="grid grid-cols-4 items-start">
                {workers.map(([name, description, color], i) => (
                  <article key={name} className="mx-auto w-48">
                    <div
                      className={cn(
                        "rounded-xl border border-fg-grey-200 bg-background p-3 shadow-sm",
                        question?.worker === i && "ring-2 ring-fg-yellow-300 shadow-lg shadow-fg-yellow-200/50",
                      )}
                    >
                      <div className="flex justify-between">
                        <strong>{name}</strong>
                        <span className={cn("text-xs", status(i) === "执行中" ? color : "text-fg-grey-600")}>
                          {status(i)}
                        </span>
                      </div>
                      <p className="mt-3 text-xs text-fg-grey-600">{description}</p>
                    </div>
                    {question?.worker === i && prompt()}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

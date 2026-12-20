"use client";
import { NativeInput, NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useState, useRef } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { AgentScreen } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import Link from "next/link";
const projects = ["青山科技", "松谷医疗", "星澜能源"];
const seed = [
  [
    "复核收入明细",
    0,
    2,
    "按哪个口径对照收入？",
    "合同签署额",
    "实际回款额",
    "已提取 12 份报表，发现两笔跨期回款。",
  ],
  ["整理尽调问题", 0, 1, "", "", "", "已汇集法务和财务反馈，正在合并重复项。"],
  ["导出周报", 0, 3, "", "", "", "本周新增三家客户，两份订单待交付。"],
  ["梳理临床节点", 1, 2, "如何排列临床里程碑？", "按时间", "按风险", "已核对入组计划和两份临床进展报告。"],
  ["核查专利清单", 1, 3, "", "", "", "共计 16 件授权专利，其中 2 件即将续费。"],
  ["整理电站分布", 2, 1, "", "", "", "正在汇集华东地区项目资料。"],
  ["检查项目预算", 2, 3, "", "", "", "建设支出与预算一致，运维成本较预算低 3%。"],
] as const;
type Task = {
  id: number;
  name: string;
  project: number;
  step: number;
  question?: string;
  choices?: string[];
  answer?: string;
  summary: string;
};
const initial: Task[] = seed.map(([name, project, step, question, a, b, summary], id) => ({
  name,
  id,
  project,
  step,
  question,
  choices: [a, b],
  summary,
}));
const status = (t: Task) =>
  t.step === 3 ? "已完成" : t.question && !t.answer ? "待决定" : t.step === 0 ? "已指派" : "进行中";
export default function Tasks() {
  const mobile = useTemplateMobile();
  const [tasks, set] = useState(initial),
    [selection, select] = useState<number | null>();
  const [mode, change] = useState("进行中"),
    [collapsed, fold] = useState<number[]>([]);
  const [creating, toggle] = useState(false),
    [draft, edit] = useState(""),
    [project, assign] = useState(0);
  const [documentTab, preview] = useState(false),
    [count, created] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const visible = tasks.filter((t) => (mode === "已完成") === (t.step === 3));
  const current = tasks.find((t) => t.id === (selection === undefined && !mobile ? 0 : selection));
  function focusTask(id: number | null) {
    select(id);
    preview(false);
  }
  function decide(t: Task, answer: string) {
    set(tasks.map((x) => (x.id === t.id ? { ...x, answer, step: 3 } : x)));
  }
  return (
    <AgentScreen
      slug="tasks"
      tools={
        <>
          {["进行中", "已完成"].map((label) => (
            <Button variant="unstyled"
              type="button"
              className="cursor-pointer rounded-md px-2 py-1 aria-pressed:bg-fg-grey-100"
              key={label}
              aria-pressed={mode === label}
              onClick={() => {
                change(label);
                focusTask(null);
              }}
            >
              {label}
            </Button>
          ))}
          <Button
            size="sm"
            onClick={() => {
              created(0);
              edit("");
              toggle(true);
            }}
          >
            新建任务
          </Button>
        </>
      }
      detailLabel="任务详情"
      onClose={() => focusTask(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            <h3 className="break-all font-semibold">{current.name}</h3>
            <p>
              {projects[current.project]} · {status(current)}
            </p>
            <div className="flex gap-3 border-b border-fg-grey-100">
              {["执行过程", "任务产出"].map((name, i) => (
                <Button variant="unstyled"
                  key={name}
                  type="button"
                  className="cursor-pointer pb-2 aria-pressed:border-b-2 aria-pressed:border-fg-blue"
                  aria-pressed={documentTab === !!i}
                  onClick={() => preview(!!i)}
                >
                  {name}
                </Button>
              ))}
            </div>
            {documentTab ? (
              <article className="space-y-3 break-all rounded-lg bg-fg-grey-50 p-4">
                <h4 className="font-medium">{current.name}.md</h4>
                <p>{current.summary}</p>
                {current.answer && <p>采用方案 · {current.answer}</p>}
                <p>{current.step === 3 ? "已归档" : "草稿 · 仍在整理"}</p>
              </article>
            ) : (
              <>
                {status(current) === "待决定" && (
                  <div className="space-y-2 rounded-lg bg-fg-grey-50 p-3">
                    <p>{current.question}</p>
                    {current.choices?.map((choice) => (
                      <Button size="sm" key={choice} variant="secondary" onClick={() => decide(current, choice)}>
                        {choice}
                      </Button>
                    ))}
                  </div>
                )}
                {current.answer && <output>已决定 · {current.answer}</output>}
                <ol className="space-y-2">
                  {["收集项目资料", "核对来源和口径", "整理结果"].map((step, i) => (
                    <li key={step} className={cn(i === current.step && "text-fg-blue")}>
                      {i < current.step ? "✓" : "○"} {step}
                    </li>
                  ))}
                </ol>
                <p>{current.summary}</p>
                <Button variant="unstyled"
                  type="button"
                  className="block cursor-pointer break-all text-left text-fg-blue"
                  onClick={() => preview(true)}
                >
                  查看产出 · {current.name}.md
                </Button>
                <Link
                  href="/templates/agent/orchestration"
                  className="block underline"
                  target="_blank"
                  rel="noopener"
                >
                  查看智能体编排 ↗
                </Link>
              </>
            )}
          </div>
        )
      }
    >
      <div className="p-4">
        {projects.map((name, i) => {
          const list = visible.filter((t) => t.project === i);
          const open = !collapsed.includes(i);
          return (
            list.length > 0 && (
              <div key={name} className="mb-5">
                <Button variant="unstyled"
                  type="button"
                  aria-expanded={open}
                  className="mb-1 cursor-pointer px-2 py-1 font-medium"
                  onClick={() => fold(open ? [...collapsed, i] : collapsed.filter((n) => n !== i))}
                >
                  {open ? "⌄" : "›"} {name} · {list.length}
                </Button>
                {open &&
                  list.map((t) => (
                    <Button variant="unstyled"
                      type="button"
                      data-work={t.id}
                      key={t.id}
                      aria-pressed={current?.id === t.id}
                      onClick={() => focusTask(t.id)}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-2 py-3 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
                    >
                      <svg
                        viewBox="0 0 20 20"
                        className={cn(
                          "size-4 shrink-0 -rotate-90",
                          t.step === 3 ? "text-fg-green-500" : t.question ? "text-fg-yellow-600" : "text-fg-blue",
                        )}
                        aria-hidden
                      >
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          strokeWidth="2"
                          fill="none"
                          stroke="currentColor"
                          opacity=".22"
                        />
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          strokeWidth="2"
                          fill="none"
                          stroke="currentColor"
                          pathLength={3}
                          strokeDasharray={t.step + " 3"}
                        />
                      </svg>
                      <span className="min-w-0 flex-1 truncate">
                        {t.name}
                        <span className="ml-3 hidden text-xs text-fg-grey-600 @[550px]:inline">{t.summary}</span>
                      </span>
                      <span
                        className={cn(
                          "text-xs",
                          status(t) === "待决定" ? "text-fg-yellow-600" : "text-fg-grey-600",
                        )}
                      >
                        {status(t)}
                      </span>
                      <span className="text-xs text-fg-grey-600">{t.step}/3</span>
                    </Button>
                  ))}
              </div>
            )
          );
        })}
      </div>
      <Modal title="新建任务" open={creating} onOpenChange={toggle} mobileSheet>
        <form
          className="space-y-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            const id = tasks.length;
            set([
              { id, project, name: draft.trim(), step: 0, summary: "已分配给研究助手，等待整理本地资料。" },
              ...tasks,
            ]);
            edit("");
            change("进行中");
            fold(collapsed.filter((i) => i !== project));
            created(count + 1);
            focusTask(null);
            input.current?.focus();
          }}
        >
          <NativeSelect
            aria-label="所属项目"
            value={project}
            onChange={(e) => assign(+e.target.value)}
            className="w-full rounded-md bg-fg-grey-50 p-2"
          >
            {projects.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </NativeSelect>
          <NativeInput
            ref={input}
            aria-label="任务名称"
            maxLength={120}
            placeholder="输入名称后按回车，可连续创建"
            value={draft}
            onChange={(e) => edit(e.target.value)}
            className="w-full rounded-md bg-fg-grey-50 p-3"
          />
          <output className="block">已创建 {count} 项本地任务</output>
          <div className="flex gap-2">
            <Button type="submit" disabled={!draft.trim()}>
              创建任务
            </Button>
            <Button type="button" variant="secondary" onClick={() => toggle(false)}>
              结束创建
            </Button>
          </div>
        </form>
      </Modal>
    </AgentScreen>
  );
}

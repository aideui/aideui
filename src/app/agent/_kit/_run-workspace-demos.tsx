"use client";

import { useEffect, useState } from "react";
import { AltArrowRightLinear, ClipboardListBoldDuotone, PauseLinear, PlayBoldDuotone } from "@aideui/core/icons";
import { RunningNow, Splitter, type RunningNowProps } from "@aideui/core";

const runs = [
  ["汇总流失访谈", "运行中", "1 分 12 秒", "第三季度流失的客户大多在调价后的两周内离开。访谈中反复提到五个问题：超额费用出乎意料、额度包规则不清、年度折扣取消、客服回复慢，以及闲置席位仍在计费。", "从 /research/churn 读取 18 份访谈笔记", "将访谈原话归纳为 5 个主题", "向 billing-api 查询第三季度调价记录", "撰写摘要中…"],
  ["起草第三季度定价备忘录", "已完成", "3 分 40 秒", "建议在调整价格前两周发出通知，列出各档方案的额度变化。", "读取价格表", "比对新旧方案", "生成备忘录"],
  ["标注 214 条支持工单", "已完成", "58 秒", "已标注 214 条工单，其中 91 条与账单有关。", "载入工单", "完成分类", "保存标签"],
  ["同步发票到账单服务", "失败", "12 秒", "账单服务连接超时，未写入任何发票。请检查连接后重试。", "读取发票索引", "连接超时"],
  ["每周用量报告", "已完成", "4 分 05 秒", "本周调用量增加 12%，周三出现峰值。", "汇总用量", "对照上周", "生成报告"],
];

const paneHeading = "flex h-9 items-center text-xs font-medium leading-[18px] tracking-[0.04em] text-fg-grey-700";

export function SplitterDemo() {
  const [index, select] = useState(0);
  const [logClosed, closeLog] = useState(false);
  const [title, , , output, ...logs] = runs[index];
  return (
    <section aria-label="智能体工作区" className="forge-surface-card h-[340px] w-full max-w-[580px] overflow-hidden rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200"
      onKeyDownCapture={event => {
        const target = event.target;
        if (event.key === "End" && target instanceof HTMLElement && target.getAttribute("aria-orientation") === "horizontal") {
          event.preventDefault();
          event.stopPropagation();
          closeLog(true);
        }
      }}>
      <Splitter defaultSize={34} keyboardStep={5} min={22} max={55} collapsible="start" handleLabel="调整任务列表宽度"
        className="[&>[role=separator]]:w-[0.5px] [&>[role=separator]>span:first-child]:w-[0.5px] [&>[role=separator]>span:last-child]:rounded-full">
        <div className="@container">
          <div className="flex h-9 items-center justify-between gap-1 px-1.5 text-xs leading-[18px] text-fg-grey-700 @[128px]:px-3.5">
            <span className="font-medium tracking-[0.04em]">任务</span><span>{runs.length}</span>
          </div>
          <ul className="flex flex-col gap-0.5 px-0.5 pb-1.5 @[128px]:px-1.5">
            {runs.map(([name, status, time], i) => (
              <li key={name}>
                <button type="button" title={name} aria-label={name+" · "+status+" · "+time} aria-pressed={i === index} onClick={() => select(i)}
                  className="flex min-h-12 w-full cursor-pointer items-center gap-1 rounded-md px-1 py-1 text-left hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:bg-fg-grey-100 @[128px]:gap-2.5 @[128px]:px-2">
                  <span aria-hidden className={"size-2.5 shrink-0 rounded-full border-2 " + (status === "失败" ? "border-fg-red" : status === "运行中" ? "border-fg-grey-300 border-t-foreground motion-safe:animate-[spin_900ms_linear_infinite]" : "border-fg-grey-500 bg-fg-grey-300")} />
                  <span className="min-w-0">
                    <span className="block @[150px]:truncate">{name}</span>
                    <span className="mt-0.5 block text-xs leading-[18px] text-fg-grey-700 @[150px]:truncate">
                      <span className={status === "失败" ? "tracking-[0.04em] text-fg-red" : "tracking-[0.04em]"}>{status}</span> · {time}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <Splitter orientation="vertical" defaultSize={62} keyboardStep={5} min={30} max={80} collapsible="end" handleLabel="调整输出高度"
          collapsed={logClosed} onCollapsedChange={closeLog}
          className="[&>[role=separator]]:h-[0.5px] [&>[role=separator]>span:first-child]:h-[0.5px] [&>[role=separator]>span:last-child]:hidden">
          <div className="px-3.5 pb-3.5" aria-live="polite">
            <p className={paneHeading}>输出</p>
            <h4 className="font-medium">{title}</h4>
            <p className="mt-1 text-fg-grey-800">{output}</p>
          </div>
          <div className="@container px-3.5 pb-3.5">
            <p className={paneHeading}>日志</p>
            <ol className="flex flex-col gap-0.5 font-mono text-xs leading-[18px] text-fg-grey-700">
              {logs.map((line, i) => <li key={line} className="flex flex-wrap gap-x-2.5 @[290px]:flex-nowrap" title={line}>
                <time className="shrink-0 text-fg-grey-600">{["14:02:07","14:02:19","14:02:44","14:03:01"][i]}</time>
                <span className="min-w-0 [overflow-wrap:anywhere] @[290px]:truncate">{line}</span>
              </li>)}
            </ol>
          </div>
        </Splitter>
      </Splitter>
    </section>
  );
}

export const runningTasks: RunningNowProps["tasks"] = [
  { id: "index", title: "资料入库", summary: "生成文档向量", status: "running", step: 2, total: 4 },
  { id: "refund", title: "退款审核", summary: "确认 240 元退款申请", status: "needs-you", step: 1, total: 3 },
  { id: "report", title: "每周报告", summary: "生成 4 张图表", status: "running", step: 1, total: 5 },
  { id: "deps", title: "依赖升级", summary: "运行 212 项测试", status: "running", paused: true, step: 1, total: 4 },
  { id: "leads", title: "线索补全", summary: "查询 420 条线索", status: "running", step: 0, total: 6 },
];

const taskProgress: Record<string, { step: number; summary: string }> = {
  index: { step: 3, summary: "写入文档索引" },
  report: { step: 3, summary: "核对每周数据" },
  leads: { step: 2, summary: "查找联系人职位" },
};

const advanceTasks = (tasks: RunningNowProps["tasks"]) => tasks.map(task =>
  task.paused || !taskProgress[task.id] ? task : { ...task, ...taskProgress[task.id] }
);

function RunningPreview() {
  const tasks = advanceTasks(runningTasks);
  return <div inert data-motion="none" className="forge-surface-card mx-auto w-full max-w-[340px] text-[13px] leading-5 text-fg-black">
    <div className="mb-0.5 flex justify-end"><RunningNow tasks={tasks} /></div>
    <div className="rounded-[10px] bg-background p-1 shadow-lg ring-1 ring-fg-grey-200">
      <div className="flex h-7 items-center gap-1.5 px-2 text-xs font-medium leading-[18px] text-fg-grey-700">后台任务 <span>{tasks.length}</span></div>
      {tasks.map(task => <div key={task.id} className="flex h-[52px] items-center gap-2.5 pr-1.5 pl-[9px]">
        <svg viewBox="0 0 14 14" className="size-3.5 shrink-0 -rotate-90" fill="none" stroke="currentColor" aria-hidden>
          <circle cx="7" cy="7" r="6" strokeWidth="1.5" />
          <circle cx="7" cy="7" r="2" strokeWidth="4" pathLength="1" strokeDasharray={`${(task.step ?? 0) / (task.total || 1)} 1`} />
        </svg>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium tracking-[0.04em]">{task.title}</span>
          <span className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700">{task.paused && "已暂停 · "}{task.summary}</span>
        </span>
        {task.status === "needs-you" ? <>
          <span className="shrink-0 rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-[18px]">待你处理</span>
          <span className="shrink-0 rounded-md px-2 py-1.5 text-xs ring-1 ring-inset ring-fg-grey-200">打开</span>
        </> : <>
          <span className="text-xs tabular-nums text-fg-grey-700">{task.step}/{task.total}</span>
          <span className="grid size-7 shrink-0 place-items-center text-fg-grey-600">{task.paused ? <PlayBoldDuotone size={14} /> : <PauseLinear size={14} />}</span>
        </>}
      </div>)}
      <div className="mt-1 flex h-9 items-center gap-2 border-t border-fg-grey-200 px-2 pt-1">
        <ClipboardListBoldDuotone size={14} />查看全部任务<AltArrowRightLinear className="ml-auto" size={12} />
      </div>
    </div>
  </div>;
}

export function RunningNowDemo({ preview = false }: { preview?: boolean } = {}) {
  const [tasks, setTasks] = useState(runningTasks);
  const [detail, show] = useState("");
  const [manual, setManual] = useState(false);
  useEffect(() => {
    if (preview || manual) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setTimeout(() => {
      if (!media.matches) setTasks(advanceTasks);
    }, 840);
    return () => window.clearTimeout(timer);
  }, [manual, preview]);
  if (preview) return <RunningPreview />;
  return (
    <div className="@container min-h-[440px] w-full max-w-[720px] text-[13px] leading-5 text-fg-black"
      onPointerDownCapture={() => setManual(true)} onKeyDownCapture={() => setManual(true)}>
      <header className="flex min-h-12 flex-wrap items-center justify-between gap-3 rounded-[10px] bg-background py-2 pr-2.5 pl-3.5 shadow-sm ring-1 ring-fg-grey-200">
        <span className="inline-flex items-center gap-1 text-[13px]">
          <svg aria-hidden viewBox="0 0 16 16" className="mr-1 size-4 rounded bg-foreground text-background" fill="currentColor">
            <path fillRule="evenodd" d="M4 6h2V4h6v6h-2v2H4zm2 0v4h4V6z"/>
          </svg>
          <span className="hidden tracking-[0.04em] text-fg-grey-700 @[360px]:inline">工作区</span><span className="hidden text-fg-grey-500 @[360px]:inline">/</span><span className="hidden font-medium tracking-[0.04em] @[336px]:inline">智能体</span>
        </span>
        <RunningNow defaultOpen tasks={tasks} onOpen={show} onOpenTasks={() => show("all")}
          onPausedChange={(id, paused) => setTasks(list => list.map(task => task.id === id ? { ...task, paused } : task))} />
      </header>
      {detail && <div className="mt-3 space-y-3 rounded-xl bg-background p-4 ring-1 ring-fg-grey-200 motion-safe:animate-[forge-review-in_240ms_ease-out]">
        <div className="flex justify-between"><strong>{detail === "all" ? "全部任务" : "任务详情"}</strong><button type="button" onClick={() => show("")}>关闭</button></div>
        {tasks.filter(task => detail === "all" || task.id === detail).map(task => (
          <p key={task.id}>{task.title} · {task.paused ? "已暂停" : task.summary}</p>
        ))}
      </div>}
    </div>
  );
}

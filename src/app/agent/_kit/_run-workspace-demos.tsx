"use client";

import { useState } from "react";
import { RunningNow, Splitter, type RunningNowProps } from "@aideui/core";

const runs = [
  ["汇总流失访谈", "运行中", "1 分 12 秒", "本季流失主要发生在价格调整后的两周内。客户反复提到用量限制不清晰、缺少提醒，以及年度折扣取消。", "读取 18 份访谈笔记", "归纳 5 个主题", "关联本季价格调整", "撰写摘要中…"],
  ["起草定价备忘录", "已完成", "3 分 40 秒", "建议在调整价格前两周发出通知，列出各档方案的额度变化。", "读取价格表", "比对新旧方案", "生成备忘录"],
  ["标注支持工单", "已完成", "58 秒", "已标注 214 条工单，其中 91 条与账单有关。", "载入工单", "完成分类", "保存标签"],
  ["同步发票", "失败", "12 秒", "账单服务连接超时，未写入任何发票。请检查连接后重试。", "读取发票索引", "连接超时"],
  ["每周用量报告", "已完成", "51 秒", "本周调用量增加 12%，周三出现峰值。", "汇总用量", "对照上周", "生成报告"],
];

export function SplitterDemo() {
  const [index, select] = useState(0);
  const [title, , , output, ...logs] = runs[index];
  return (
    <div className="h-96 w-full max-w-2xl overflow-hidden rounded-xl border border-fg-grey-200 bg-background text-sm text-fg-black">
      <Splitter defaultSize={35} min={26} max={60} collapsible="start" handleLabel="调整任务列表宽度">
        <div className="p-1.5">
          <div className="flex flex-wrap justify-between p-2 text-xs text-fg-grey-700">任务 <span>{runs.length}</span></div>
          {runs.map(([name, status, time], i) => (
            <button type="button" key={name} title={name} aria-pressed={i === index} onClick={() => select(i)}
              className="block w-full rounded-lg p-2 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100">
              <span className="block truncate font-medium">{name}</span>
              <span className="flex flex-wrap gap-x-1 text-xs text-fg-grey-700">
                <span className={status === "失败" ? "text-fg-red" : undefined}>{status}</span>{time}
              </span>
            </button>
          ))}
        </div>
        <Splitter orientation="vertical" defaultSize={60} min={30} max={78} collapsible="end" handleLabel="调整输出高度">
          <div className="space-y-2 p-3" aria-live="polite">
            <p className="text-xs text-fg-grey-700">输出</p>
            <h4 className="font-medium">{title}</h4>
            <p className="leading-6 text-fg-grey-800">{output}</p>
          </div>
          <div className="space-y-1 p-3 text-xs text-fg-grey-700">
            <p className="mb-2">日志</p>
            {logs.map((line, i) => <p key={line} className="flex flex-wrap gap-x-2"><span className="font-mono">14:02:{10 + 3 * i}</span>{line}</p>)}
          </div>
        </Splitter>
      </Splitter>
    </div>
  );
}

const initial: RunningNowProps["tasks"] = [
  { id: "index", title: "资料入库", summary: "生成文档向量", status: "running", step: 2, total: 4 },
  { id: "refund", title: "退款审核", summary: "确认 240 元退款申请", status: "needs-you" },
  { id: "report", title: "每周报告", summary: "生成 4 张图表", status: "running", step: 3, total: 5 },
  { id: "deps", title: "依赖升级", summary: "运行 212 项测试", status: "running", paused: true, step: 1, total: 4 },
  { id: "leads", title: "线索补全", summary: "查询 420 条线索", status: "running", step: 5, total: 6 },
];

export function RunningNowDemo() {
  const [tasks, setTasks] = useState(initial);
  const [detail, show] = useState("");
  return (
    <div className="min-h-[420px] w-full max-w-2xl text-sm text-fg-black">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-fg-grey-200 bg-background p-2">
        <span className="px-2 font-medium">工作区 / 智能体</span>
        <RunningNow tasks={tasks} onOpen={show} onOpenTasks={() => show("all")}
          onPausedChange={(id, paused) => setTasks(list => list.map(task => task.id === id ? { ...task, paused } : task))} />
      </div>
      {detail && <div className="mt-3 space-y-3 rounded-xl border border-fg-grey-200 p-4">
        <div className="flex justify-between"><strong>{detail === "all" ? "全部任务" : "任务详情"}</strong><button type="button" onClick={() => show("")}>关闭</button></div>
        {tasks.filter(task => detail === "all" || task.id === detail).map(task => (
          <p key={task.id}>{task.title} · {task.paused ? "已暂停" : task.summary}</p>
        ))}
      </div>}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import {
  AgentMonitor, AgentRecap, AgentTaskQueue, Button,
  type AgentMonitorProps, type MonitorStep, type QueueJob, type RecapEvent,
} from "@aideui/core";
import { DocumentTextLinear, FolderOpenLinear, ListCheckLinear, ChatRoundLineLinear } from "@aideui/core/icons";

const steps: MonitorStep[] = [
  { id: "issues", title: "汇总 14 条反馈", duration: 2700, icon: <ChatRoundLineLinear size={16} /> },
  { id: "diff", title: "比对上次发布以来的变更", duration: 4300, icon: <FolderOpenLinear size={16} /> },
  { id: "verify", title: "检查示例和变更记录", duration: 0, icon: <ListCheckLinear size={16} /> },
  { id: "report", title: "生成本地预览报告", duration: 0, icon: <DocumentTextLinear size={16} /> },
];

export function AgentMonitorDemo() {
  const [status, setStatus] = useState<AgentMonitorProps["run"]["status"]>("running");
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (status !== "running") return;
    const timer = window.setInterval(() => setSeconds(n => n + 1), 1000);
    return () => window.clearInterval(timer);
  }, [status]);
  const elapsed = { ...steps[2], duration: seconds * 1000 };
  const run: AgentMonitorProps["run"] = status === "approval" ? { status, step: steps[3], command: "pnpm run report -- --preview" }
    : status === "running" || status === "paused" ? { status, step: elapsed } : { status };
  const completed = [...steps.slice(0, 2), ...(["approval", "done"].includes(status) ? [elapsed] : []), ...(status === "done" ? [{ ...steps[3], duration: 1300 }] : [])];
  return <div className="w-full max-w-sm space-y-3">
    <AgentMonitor name="发布助手" model="工程项目 · 版本检查" run={run} total={4} completed={completed}
      cost={0.02 + seconds * 0.002 + (status === "done" ? 0.01 : 0)}
      onAction={action => setStatus(({ pause: "paused", resume: "running", approve: "done", reject: "cancelled", cancel: "cancelled" } as const)[action])} />
    <div className="flex flex-wrap items-center gap-2">
      {status === "running" && <Button size="sm" variant="tertiary" onClick={() => setStatus("approval")}>模拟检查完成</Button>}
      <Button size="sm" variant="tertiary" onClick={() => { setStatus("running"); setSeconds(0); }}>重新演示</Button>
      <span className="text-xs text-fg-grey-700">仅演示，不执行命令。</span>
    </div>
  </div>;
}

const events: RecapEvent[] = [
  { id: "answers", title: "答复 8 条咨询", detail: "平均首响 2 分钟", time: "19:05", position: 0.04, status: "done", icon: <ChatRoundLineLinear size={16} /> },
  { id: "archive", title: "归档过期工单", detail: "已归档 6 条记录", time: "20:10", position: 0.12, status: "done", canUndo: true, icon: <FolderOpenLinear size={16} /> },
  { id: "label", title: "标记新反馈", detail: "3 条反馈标记为高优先级", time: "22:32", position: 0.3, status: "done", canUndo: true, icon: <ListCheckLinear size={16} /> },
  { id: "refund", title: "退回重复扣款", detail: "订单 1024 重复扣款 240 元，原路退回一笔。", time: "03:14", position: 0.64, status: "needs-you", icon: <DocumentTextLinear size={16} /> },
  { id: "sync", title: "同步联系人", detail: "连接超时，尚有 12 位联系人待同步。", time: "04:28", position: 0.73, status: "failed", icon: <FolderOpenLinear size={16} /> },
  { id: "fix", title: "合并结算修复", detail: "21 项检查通过，等待合并到主分支。", time: "06:42", position: 0.89, status: "needs-you", actionLabel: "合并", icon: <ListCheckLinear size={16} /> },
];

export function AgentRecapDemo() {
  const [run, setRun] = useState(0);
  const [rows, setRows] = useState<(RecapEvent & { redo?: RecapEvent })[]>(events);
  const [message, setMessage] = useState("");
  return <div className="w-full min-w-0 space-y-3">
    <AgentRecap key={run} start="18:40" end="08:10" events={rows} onAction={(id, action) => {
      const item = rows.find(e => e.id === id)!;
      if (action === "undo") {
        setRows(prev => prev.map(e => e.id !== id ? e : {
          ...e, status: "needs-you", detail: "已撤销 · " + e.detail, actionLabel: "重做", redo: e,
        }));
        setMessage(item.title + " · 已撤销");
        return;
      }
      const detail = action === "retry" ? "重试成功，已同步 12 位联系人" : id === "fix" ? "已合并结算修复" : "已确认处理";
      setRows(prev => prev.map(e => e.id !== id ? e : e.redo ?? { ...e, detail, status: "done" }));
      setMessage(item.title + " · " + (item.redo ? "已重做" : detail));
    }} />
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-xs text-fg-grey-700" role="status">{message || "仅演示状态变化，不执行外部操作。"}</span>
      <Button size="sm" variant="tertiary" onClick={() => { setRows(events); setRun(n => n + 1); setMessage(""); }}>重置回顾</Button>
    </div>
  </div>;
}

const jobs: QueueJob[] = [
  { id: "order", title: "核对退货单 #4821", description: "比对收货照片和退货凭证，整理包裹破损情况。", duration: 0, tools: 4 },
  { id: "reply", title: "起草客服答复", description: "说明退货处理进度和预计到账时间。", duration: 42000, tools: 2 },
  { id: "report", title: "汇总本周工单", description: "按问题类型统计近七天的反馈。", duration: 92000, tools: 3 },
];

export function AgentTaskQueueDemo() {
  const [completed, setCompleted] = useState(7);
  const [queue, setQueue] = useState(jobs);
  const [duration, setDuration] = useState(0);
  const [current, ...waiting] = queue;
  useEffect(() => {
    if (!current) return;
    const timer = window.setInterval(() => setDuration(n => n + 1000), 1000);
    return () => window.clearInterval(timer);
  }, [current]);
  return <div className="w-full max-w-md space-y-4">
    <AgentTaskQueue agent="客服助手" current={current && { ...current, duration }} waiting={waiting}
      completedToday={completed} onRemove={id => setQueue(prev => prev.filter(job => job.id !== id))} onReorder={next => setQueue([current, ...next])} />
    <div className="flex flex-wrap gap-2">
      {current && <Button size="sm" variant="tertiary" onClick={() => { setQueue(waiting); setCompleted(n => n + 1); setDuration(0); }}>完成当前任务</Button>}
      <Button size="sm" variant="tertiary" onClick={() => { setQueue(jobs); setCompleted(7); setDuration(0); }}>重置队列</Button>
    </div>
  </div>;
}

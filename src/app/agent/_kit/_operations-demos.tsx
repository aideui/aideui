"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  AgentMonitor, AgentRecap, AgentTaskQueue, Button,
  type AgentMonitorProps, type MonitorStep, type QueueJob, type RecapEvent,
} from "@aideui/core";
import { DocumentTextLinear, FolderOpenLinear, ListCheckLinear, ChatRoundLineLinear } from "@aideui/core/icons";

type MonitorTask = MonitorStep & { start: number; task: string; cost: number };
const releaseTasks: MonitorTask[] = [
  { id:"issues", start:0, task:"收集 v3.2 的反馈", title:"汇总 14 条反馈", duration:2000, cost:0, icon:<ChatRoundLineLinear size={16} /> },
  { id:"diff", start:2, task:"比对提交记录", title:"比对 38 次提交", duration:3000, cost:.012, icon:<FolderOpenLinear size={16} /> },
  { id:"notes", start:5, task:"撰写发布说明", title:"草拟发布说明", duration:3000, cost:.032, icon:<DocumentTextLinear size={16} /> },
  { id:"preview", start:8, task:"构建预览", title:"预览构建完成", duration:3000, cost:.048, icon:<ListCheckLinear size={16} /> },
  { id:"publish", start:17, task:"发布 v3.2.0", title:"已发布 v3.2.0", duration:2000, cost:.069, icon:<FolderOpenLinear size={16} /> },
  { id:"announce", start:19, task:"通知发布频道", title:"已通知发布频道", duration:2000, cost:.082, icon:<ChatRoundLineLinear size={16} /> },
];
const supportTasks: MonitorTask[] = [
  { id:"thread", start:0, task:"阅读客户消息", title:"已阅读客户消息", duration:2000, cost:.004, icon:<ChatRoundLineLinear size={16} /> },
  { id:"policy", start:2, task:"查找退款政策", title:"已找到退款政策", duration:3000, cost:.007, icon:<DocumentTextLinear size={16} /> },
  { id:"locked", start:5, task:"查询订单表", title:"订单表被锁定", duration:2000, cost:.018, failed:true, detail:"读取订单表失败，等待解除锁定后重试。", icon:<FolderOpenLinear size={16} /> },
  { id:"order", start:13, task:"重新读取订单表", title:"匹配订单 #20931", duration:3000, cost:.032, icon:<FolderOpenLinear size={16} /> },
  { id:"reply", start:16, task:"撰写退款回复", title:"已回复客户", duration:3000, cost:.040, icon:<ChatRoundLineLinear size={16} /> },
  { id:"close", start:19, task:"关闭工单 #4821", title:"已关闭工单 #4821", duration:1000, cost:.050, icon:<ListCheckLinear size={16} /> },
];

function monitorFrame(time: number, override?: "paused" | "cancelled"): AgentMonitorProps {
  const support = time >= 27;
  const seconds = support ? time-27 : time;
  const tasks = support ? supportTasks : releaseTasks;
  const duration = support ? 20 : 21;
  const idle = seconds >= duration + (support ? 7 : 3);
  const completed = idle ? [] : tasks.filter(task => task.start + task.duration/1000 <= seconds);
  const next = tasks[completed.length];
  const waiting = next && seconds < next.start;
  const run: AgentMonitorProps["run"] = override === "cancelled" ? {status:"cancelled"}
    : idle ? {status:"idle"} : !next ? {status:"done"}
    : waiting && support ? {status:"failed"}
    : waiting ? {status:"approval", step:{ ...next, title:"准备发布", duration:500 }, command:"gh release create v3.2.0 --latest"}
    : { status:override ?? "running", step:{ ...next, title:next.task, failed:false, duration:(seconds-next.start)*1000 }};
  const finalCost = support ? .058 : .093;
  const cost = !next ? finalCost : waiting ? next.cost - .001*(next.start-seconds)
    : next.cost + ((tasks[completed.length+1]?.cost ?? finalCost)-next.cost)*(seconds-next.start)/(next.duration/1000);
  return {
    name:support ? "客服助手 · 工单 #4821" : "发布助手 · 网页应用 v3.2",
    model:support ? "GPT-5" : "Claude Opus 5.5",
    elapsedMs:Math.min(seconds,duration)*1000,
    total:support && seconds < 7 ? 5 : 6,
    summary:run.status === "idle" ? "暂无任务" : run.status === "cancelled" ? "本次演示已停止" : run.status === "failed" ? "订单表被锁定" : support ? "已退款并关闭工单" : "v3.2.0 · 14 项变更",
    visibleSteps:3, cost, run, completed,
  };
}

export function AgentMonitorPreview() {
  return <div inert className="w-full max-w-[340px]"><AgentMonitor {...monitorFrame(21)} motion="none" /></div>;
}

export function AgentMonitorDemo() {
  const [time, seek] = useState(0);
  const [override, setOverride] = useState<"paused" | "cancelled">();
  const [inspecting, inspect] = useState(false);
  const [version, reset] = useState(0);
  useEffect(() => {
    if (override || inspecting) return;
    const timer = window.setInterval(() => seek(n => (n+1)%57),1000);
    return () => window.clearInterval(timer);
  }, [override, inspecting, version]);
  const frame = monitorFrame(time,override);
  function restart(next: number) {
    setOverride(undefined);
    inspect(false);
    seek(next);
    reset(n => n+1);
  }
  return <div className="mx-auto w-full max-w-[340px] space-y-3">
    <AgentMonitor key={version} {...frame} onInspect={inspect} onRetry={() => restart(40)}
      onAction={action => {
        if (action === "approve") restart(17);
        else if (action === "resume") setOverride(undefined);
        else setOverride(action === "pause" ? "paused" : "cancelled");
      }} />
    <div className="flex flex-wrap items-center gap-2 text-xs leading-[18px] text-fg-grey-700 [&>button]:h-7 [&>button]:tracking-[0.04em] [&>button]:rounded-md [&>button]:border [&>button]:border-fg-grey-200 [&>button]:px-2 [&>button]:text-fg-black [&>button:hover]:bg-fg-grey-100">
      {frame.run.status === "running" && time < 11 && <button type="button" onClick={() => restart(11)}>模拟检查完成</button>}
      <button type="button" onClick={() => restart(0)}>重新演示</button>
      <span>仅演示，不执行命令</span>
    </div>
  </div>;
}

const events: RecapEvent[] = [
  { id: "answers", title: "答复客户咨询", count: 38, canUndo: true, detail: "平均首响 2 分钟", time: "19:05", dateTime: "2026-05-12T19:05", position: 25/810, status: "done", icon: <ChatRoundLineLinear size={13} className="text-fg-green-700" /> },
  { id: "archive", title: "归档过期工单", count: 6, detail: "已超过 30 天未更新", time: "20:10", dateTime: "2026-05-12T20:10", position: 90/810, status: "done", canUndo: true, icon: <FolderOpenLinear size={13} /> },
  { id: "label", title: "标记新反馈", count: 17, detail: "4 条反馈标记为高优先级", time: "22:30", dateTime: "2026-05-12T22:30", position: 230/810, status: "done", canUndo: true, icon: <ListCheckLinear size={13} className="text-fg-yellow-800" /> },
  { id: "refund", title: "退回重复扣款", summary: "订单 1024 · 重复扣款 240 元", detail: "订单 1024 重复扣款 240 元，原路退回一笔。", time: "02:14", dateTime: "2026-05-13T02:14", position: 454/810, status: "needs-you", icon: <DocumentTextLinear size={13} className="text-fg-green-700" /> },
  { id: "sync", title: "同步联系人", detail: "连接超时，尚有 12 位联系人待同步。", time: "03:02", dateTime: "2026-05-13T03:02", position: 502/810, status: "failed", icon: <FolderOpenLinear size={13} className="text-fg-green-700" /> },
  { id: "fix", title: "合并结算修复", summary: "21 项检查通过 · 等待合并", detail: "21 项检查通过，等待合并到主分支。", time: "04:37", dateTime: "2026-05-13T04:37", position: 597/810, status: "needs-you", actionLabel: "合并", icon: <ListCheckLinear size={13} /> },
];

export function AgentRecapDemo() {
  return <RecapScene />;
}

export function AgentRecapPreview() {
  return <RecapScene preview />;
}

function RecapScene({ preview = false }: { preview?: boolean }) {
  const [run, setRun] = useState(0);
  const [rows, setRows] = useState<(RecapEvent & { redo?: RecapEvent })[]>(events);
  const [message, setMessage] = useState("");
  return <div inert={preview || undefined} className={preview ? "w-full min-w-0 [&_*]:animate-none! [&_*]:transition-none!" : "w-full min-w-0 space-y-3 sm:-mb-12"}>
    <AgentRecap key={run} motion={preview ? "none" : "auto"} start="18:40" end="08:10" events={rows} onAction={(id, action) => {
      const item = rows.find(e => e.id === id)!;
      if (action === "undo") {
        setRows(prev => prev.map(e => e.id !== id ? e : e.lane && e.lane !== "done" ? events.find(initial=>initial.id===id)! : {
          ...e, lane: e.lane ?? e.status, result: "已撤销", status: "needs-you", detail: "已撤销 · " + e.detail, actionLabel: "重做", redo: e,
        }));
        setMessage(item.title + " · 已撤销");
        return;
      }
      const detail = action === "retry" ? "重试成功，已同步 12 位联系人" : id === "fix" ? "已合并结算修复" : "已确认处理";
      setRows(prev => prev.map(e => e.id !== id ? e : e.redo ?? { ...e, lane: e.lane ?? e.status, canUndo: true, result: action === "retry" ? "已修复" : id === "fix" ? "已合并" : "已批准", summary: id === "refund" ? e.summary : detail, detail, status: "done" }));
      setMessage(item.title + " · " + (item.redo ? "已重做" : detail));
    }} />
    {!preview && <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="min-w-0 text-xs leading-[18px] wrap-anywhere text-fg-grey-700" role="status">{message || "仅演示状态变化，不执行外部操作。"}</span>
      <Button size="sm" variant="tertiary" className="tracking-[0.04em]" onClick={() => { setRows(events); setRun(n => n + 1); setMessage(""); }}>重置回顾</Button>
    </div>}
  </div>;
}

const jobs: QueueJob[] = [
  { id: "order", title: "核对退货单 #4821", description: "核对退货照片。包裹确认破损后，原路退回 84.20 元，并告知顾客预计到账时间。", duration: 28000, tools: 4 },
  { id: "reply", title: "回复配送延误咨询", description: "订单已延误三天。查询最新物流记录，回复预计送达日期，并附上九折优惠码。", duration: 30000, tools: 2, icon:<ChatRoundLineLinear size={14}/> },
  { id: "address", title: "更改收货地址", description: "顾客在发货前搬家了。联系承运商更新地址，再发邮件确认。", duration: 40000, tools: 3, icon:<FolderOpenLinear size={14}/> },
  { id: "policy", title: "整理退款政策", description: "把六页退款条款整理成简短答复，供客服在对话中直接引用。", duration: 20000, tools: 1, icon:<DocumentTextLinear size={14}/> },
  { id: "cancel", title: "取消订阅", description: "按顾客要求在月底停止续费，保留账户数据并发送收据。", duration: 35000, tools: 3, icon:<ListCheckLinear size={14}/> },
];

const queueMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)");
function watchQueueMotion(update: () => void) {
  const query = queueMotion();
  query?.addEventListener("change",update);
  return () => query?.removeEventListener("change",update);
}

export function AgentTaskQueuePreview() {
  return <div inert className="w-[360px]"><AgentTaskQueue motion="none" defaultOpen agent="客服助手" current={{...jobs[0],duration:12000}}
    progress={12/28} waiting={jobs.slice(1,3)} completedToday={7} /></div>;
}

export function AgentTaskQueueDemo() {
  const reduced = useSyncExternalStore(watchQueueMotion, () => queueMotion()?.matches ?? false, () => true);
  const [manual, setManual] = useState<boolean>();
  const [completed, setCompleted] = useState(7);
  const [queue, setQueue] = useState(jobs);
  const [duration, setDuration] = useState(10000);
  const [held,hold]=useState(false);
  const current = queue[0];
  const waiting = queue.slice(1,3);
  const paused = manual ?? reduced;
  useEffect(() => {
    if (!current || held || paused) return;
    const timer = window.setTimeout(() => {
      if (duration < current.duration) setDuration(n=>n+1000);
      else {
        setQueue(prev=>prev.slice(1));
        setCompleted(n=>n+1);
        setDuration(0);
      }
    },1000);
    return () => window.clearTimeout(timer);
  }, [current,held,duration,paused]);
  return <div className="mx-auto w-full max-w-[360px]">
    <AgentTaskQueue agent="客服助手" motion={paused ? "none" : "auto"} onHoldChange={hold} progress={current && duration/current.duration} current={current && { ...current, duration }} waiting={waiting}
      completedToday={completed} onRemove={id => setQueue(prev => prev.filter(job => job.id !== id))} onReorder={next => setQueue([current, ...next, ...queue.slice(3)])} />
    <div className="mt-2 flex min-h-6 flex-wrap justify-end gap-x-3 gap-y-1 text-xs tracking-[0.04em] text-fg-grey-700 [&_button]:cursor-pointer [&_button]:rounded [&_button:focus-visible]:outline-2">
      {current && <button type="button" className="hover:text-fg-black" onClick={() => setManual(!paused)}>{paused ? "继续" : "暂停"}</button>}
      {current && <button type="button" className="hover:text-fg-black" onClick={() => { setQueue(queue.slice(1)); setCompleted(n => n + 1); setDuration(0); }}>完成当前任务</button>}
      <button type="button" className="hover:text-fg-black" onClick={() => { setQueue(jobs); setCompleted(7); setDuration(10000); setManual(undefined); }}>重置队列</button>
    </div>
  </div>;
}

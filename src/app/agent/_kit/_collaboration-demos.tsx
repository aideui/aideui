"use client";

import { useEffect, useRef, useState } from "react";
import { Button, CommentThread, CommentsPanel, ComputerUse, ContextRelay, type DiscussionComment } from "@aideui/core";

export function CommentThreadDemo() {
  const [open, setOpen] = useState(true);
  const [comments, setComments] = useState<DiscussionComment[]>([
    { id: "request", author: "林晓", time: "3 分钟前", text: "把报告中的“客户”统一改成“会员”。" },
    { id: "result", author: "Atlas", assistant: true, time: "1 分钟前", text: "已更新 3 处用词", details: "已修改摘要、续费说明和备注中的称呼。合同原文未改动。" },
  ]);
  const serial = useRef(0);
  if (!open) return <Button size="sm" onClick={() => setOpen(true)}>打开评论</Button>;
  return <CommentThread className="max-w-md" comments={comments} onClose={() => setOpen(false)} onReply={(text, mentioned) => {
    const id = String(++serial.current);
    const next: DiscussionComment[] = [{ id, text, author: "我", time: "刚刚" }];
    if (mentioned) next.push({ id: id + "-reply", author: "Atlas", time: "刚刚", assistant: true,
      text: text.includes("合同") ? "合同原文保持不变。" : "我只调整了报告中的称呼。",
      details: "修改范围为摘要、续费说明和备注。可以展开上一条记录核对。" });
    setComments(items => [...items, ...next]);
  }} />;
}

export function CommentsPanelDemo() {
  const [open, setOpen] = useState(true);
  const [copy, setCopy] = useState("客户续费提醒");
  const serial = useRef(0);
  const [items, setItems] = useState<DiscussionComment[]>([
    { id: "title", author: "林晓", time: "5 分钟前", text: "/edit 会员续费提醒" },
    { id: "question", author: "周安", time: "8 分钟前", text: "是否需要在标题里注明截止日期？" },
    { id: "deadline", author: "陈雨", time: "昨天", text: "/edit 会员续费提醒（周五截止）" },
  ]);
  return <div className="flex w-full max-w-md flex-col items-center gap-3">
    <p role="status" className="w-full rounded-xl bg-fg-grey-50 p-3 text-sm [overflow-wrap:anywhere]">示例标题 · {copy}</p>
    {open ? <CommentsPanel comments={items} onClose={() => setOpen(false)} onComment={text => {
      const id = String(++serial.current);
      setItems(previous => [{ id, text, author: "我", time: "刚刚" }, ...previous]);
    }} onResolve={(id, resolved) => setItems(previous => previous.map(item => item.id === id ? { ...item, resolved } : item))}
      onRunEdit={(id, instruction) => {
        setCopy(instruction);
        setItems(previous => previous.map(item => item.id === id ? { ...item, editState: "applied" } : item));
      }} /> : <Button size="sm" onClick={() => setOpen(true)}>打开评论面板</Button>}
    <p className="text-xs text-fg-grey-700">输入 /edit 和新标题，再点击执行修改。</p>
  </div>;
}

const form = [
  { id: "name", label: "工作区名称", action: "填写名称", example: "经营分析组" },
  { id: "team", label: "负责团队", action: "填写团队", example: "运营部" },
  { id: "region", label: "服务区域", action: "填写区域", example: "华东" },
  { id: "report", label: "默认报表", action: "选择报表", example: "月度经营报告" },
];

export function ComputerUseDemo() {
  const [manual, setManual] = useState(false);
  const [current, setCurrent] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => {
    if (manual || current >= form.length) return;
    const field = form[current];
    const timer = setTimeout(() => {
      setValues(previous => ({ ...previous, [field.id]: previous[field.id] ?? field.example }));
      setCurrent(current + 1);
    }, 3700);
    return () => clearTimeout(timer);
  }, [manual, current]);
  return <div className="flex w-full max-w-xl flex-col items-center gap-3">
    <ComputerUse title="表单助手" location="工作区 / 基本资料" current={current} manual={manual}
      fields={form.map(field => ({ ...field, value: values[field.id] ?? "" }))} onManualChange={setManual}
      onChange={(id, value) => setValues(previous => ({ ...previous, [id]: value }))} />
    {current === form.length && <Button size="sm" onClick={() => { setValues({}); setCurrent(0); }}>重新填写</Button>}
  </div>;
}

const tasks = [
  { id: "orders", label: "读取订单明细", source: "订单中心", tokens: 32000 },
  { id: "tickets", label: "归类客服工单", source: "售后中心", tokens: 46000 },
  { id: "reasons", label: "汇总退款原因", tokens: 22000 },
  { id: "compare", label: "比较各渠道退款率", tokens: 24000 },
  { id: "write", label: "整理改进建议", tokens: 18000 },
];

export function ContextRelayDemo() {
  const [completed, setCompleted] = useState(0);
  const [transferred, setTransferred] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || completed === tasks.length) return;
    const timer = setTimeout(() => {
      if (completed === 3 && !transferred) setTransferred(true);
      else setCompleted(completed + 1);
    }, 3000);
    return () => clearTimeout(timer);
  }, [completed, transferred, paused]);
  return <div className="flex w-full max-w-2xl flex-col items-center gap-3">
    <ContextRelay tasks={tasks} limit={100000} splitAt={3} completed={completed} transferred={transferred}
      note="已核对订单与工单，尺码问题占退款的 41%。请继续对比各渠道并提出改进建议。" />
    {completed === tasks.length ? <Button size="sm" onClick={() => { setCompleted(0); setTransferred(false); }}>重新演示</Button>
      : <Button size="sm" variant="secondary" onClick={() => setPaused(!paused)}>{paused ? "继续演示" : "暂停演示"}</Button>}
  </div>;
}

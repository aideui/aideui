"use client";

import { useEffect, useState } from "react";
import { AgentSequence, AgentStateMachine, AgentTiming, type SequenceMessage, type TimingLane } from "@aideui/core";

function usePlayhead(max: number, initial: number) {
  const [frame, tick] = useState(initial);
  const [paused, pause] = useState(false);
  const done = frame >= max;
  useEffect(() => {
    if (paused || done) return;
    const timer = setInterval(() => tick(v => Math.min(max, v + 1)), 1100);
    return () => clearInterval(timer);
  }, [paused, done, max]);
  const controls = <div className="mt-2 flex justify-end gap-3 text-xs">
    <button type="button" className="cursor-pointer text-fg-blue" onClick={() => {
      if (done) { tick(1); pause(false); } else pause(!paused);
    }}>{done ? "重播" : paused ? "继续" : "暂停"}</button>
    {!done && <button type="button" className="cursor-pointer text-fg-blue" onClick={() => tick(max)}>查看完整记录</button>}
  </div>;
  return { frame, controls };
}

const messages: SequenceMessage[] = [
  { id: "a", from: "user", to: "lead", label: "修复结算", at: 0, detail: "空购物车进入结算时崩溃。" },
  { id: "b", from: "lead", to: "lead", label: "制定计划", at: 1000, duration: 600 },
  { id: "c", from: "lead", to: "research", label: "定位原因", at: 2000, frame: "parallel" },
  { id: "d", from: "lead", to: "dev", label: "准备分支", at: 2000, frame: "parallel" },
  { id: "e", from: "research", to: "git", label: "搜索购物车", at: 3000, frame: "parallel" },
  { id: "f", from: "git", to: "research", label: "3 个匹配", at: 4000, frame: "parallel", reply: true, duration: 1000 },
  { id: "g", from: "research", to: "dev", label: "缺少空值检查", at: 5000, detail: "结算前应检查商品列表是否为空。" },
  { id: "h", from: "dev", to: "git", label: "推送失败", at: 6000, failed: true, duration: 700, detail: "远程分支已更新，需要先同步。" },
  { id: "i", from: "dev", to: "git", label: "同步并推送", at: 8000, frame: "retry", duration: 1400 },
  { id: "j", from: "git", to: "lead", label: "检查通过", at: 10000, reply: true },
  { id: "k", from: "lead", to: "user", label: "修复完成", at: 11000, reply: true },
];
export function AgentSequenceDemo() {
  const { frame, controls } = usePlayhead(messages.length, 5);
  return <div className="w-full min-w-0"><AgentSequence title="修复结算崩溃" messages={messages.slice(0, frame)} participants={[
    { id: "user", name: "你", detail: "提交结算故障。" }, { id: "lead", name: "主管", model: "Opus", detail: "协调调研与修复。" },
    { id: "research", name: "调研", model: "Gemini", detail: "搜索相关调用。" }, { id: "dev", name: "开发", model: "Codex", detail: "修改并推送补丁。" },
    { id: "git", name: "代码仓库", detail: "检索文件、运行检查。" },
  ]} />{controls}</div>;
}

export function AgentStateMachineDemo() {
  const [current, set] = useState("wait");
  const done = current === "done", halted = current === "halt";
  return <div className="w-full min-w-0"><AgentStateMachine title="代码助手 · Claude" current={current} onDecision={(_, ok) => set(ok ? "done" : "halt")}
    states={[
      { id: "plan", label: "制定计划", column: 0, row: 0, visits: 1, duration: 2400, detail: "确定回归范围。" },
      { id: "tool", label: "调用工具", column: 1, row: 0, visits: 2, duration: 5200, tool: "测试运行器", detail: "首次运行超时，第二次通过。" },
      { id: "check", label: "检查结果", column: 2, row: 0, visits: 1, duration: 1200, detail: "全部用例已通过。" },
      { id: "wait", label: "等待审批", column: 2, row: 1, visits: 1, duration: 3000, waiting: true, detail: "是否允许写入演示分支？" },
      { id: "done", label: "完成", column: 3, row: 1, visits: Number(done), duration: done ? 900 : 0, tool: "代码仓库" },
      { id: "halt", label: "已中止", column: 1, row: 1, visits: Number(halted), duration: 0 },
    ]} transitions={[
      { id: "a", from: "plan", to: "tool", count: 1, detail: "按计划启动检查。" },
      { id: "b", from: "tool", to: "tool", count: 1, detail: "超时后重试一次。" },
      { id: "c", from: "tool", to: "check", count: 1 }, { id: "d", from: "check", to: "wait", count: 1 },
      { id: "e", from: "wait", to: "done", count: Number(done) }, { id: "f", from: "wait", to: "halt", count: Number(halted) },
    ]} />
    {current !== "wait" && <button type="button" className="mt-2 cursor-pointer text-xs text-fg-blue" onClick={() => set("wait")}>重置演示</button>}
  </div>;
}

const lanes: TimingLane[] = [
  { id: "you", name: "你", intervals: [] },
  { id: "lead", name: "主管", intervals: [
    { id: "plan", start: 0, end: 5000, kind: "thinking", label: "规划" },
    { id: "find", start: 5000, end: 11000, kind: "tool", label: "搜索", detail: "检索结算错误日志。" },
    { id: "reply", start: 35000, end: 40000, kind: "thinking", label: "汇总" },
  ] },
  { id: "dev", name: "开发", intervals: [
    { id: "read", start: 11000, end: 16000, kind: "thinking", label: "分析" },
    { id: "edit", start: 16000, end: 23000, kind: "tool", label: "补丁", detail: "处理购物车为空的情况。" },
  ] },
  { id: "test", name: "测试", intervals: [{ id: "run", start: 23000, end: 29000, kind: "tool", label: "回归" }] },
  { id: "review", name: "评审", intervals: [{ id: "confirm", start: 29000, end: 35000, kind: "waiting", label: "等确认", detail: "等待用户确认回归结果。" }] },
];
export function AgentTimingDemo() {
  const { frame, controls } = usePlayhead(20, 6);
  return <div className="w-full min-w-0"><AgentTiming title="修复购物车总额" lanes={lanes} duration={40000} now={frame * 2000} handoffs={[
    { id: "a", from: "you", to: "lead", at: 0 }, { id: "b", from: "lead", to: "dev", at: 11000 },
    { id: "c", from: "dev", to: "test", at: 23000 }, { id: "d", from: "test", to: "review", at: 29000 },
    { id: "e", from: "review", to: "lead", at: 35000 },
  ]} />{controls}</div>;
}

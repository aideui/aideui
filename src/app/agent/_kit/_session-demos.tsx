"use client";

import { useEffect, useState } from "react";
import {
  Button, ContextCompaction, ContextMap, ReactionBar, VoiceSession,
  type ContextMapAgent, type ContextSlice, type ReactionKind,
} from "@aideui/core";

const log: ContextSlice[] = [
  { id: "system", kind: "system", label: "系统提示", tokens: 3200 },
  { id: "tools", kind: "tools", label: "14 个工具", tokens: 9800 },
  { id: "question", kind: "user", label: "为什么订单总额差了一分钱？", tokens: 400 },
  { id: "read", kind: "assistant", label: "正在核对明细和优惠规则", tokens: 600 },
  { id: "orders", kind: "files", label: "订单明细.csv", tokens: 64000 },
  { id: "rules", kind: "files", label: "优惠分摊规则.pdf", tokens: 59000 },
  { id: "result", kind: "assistant", label: "已定位逐行舍入导致的差额", tokens: 45000 },
];
function compacted(items: ContextSlice[]): ContextSlice[] {
  const retained = items.filter(item => item.kind === "system" || item.kind === "tools");
  const removed = items.filter(item => !retained.includes(item));
  const tokens = Math.min(1600, Math.floor(removed.reduce((total, item) => total + item.tokens, 0) / 3));
  const label = removed.some(item => item.id === "result")
    ? "已定位逐行舍入导致的一分钱差额，下一步核对优惠分摊。"
    : "订单金额相差一分钱，正在核对明细和优惠规则。";
  return [...retained, { id: "summary", kind: "summary", label, tokens }];
}

export function ContextCompactionDemo() {
  const [length, setLength] = useState(4);
  const [phase, setPhase] = useState<"running" | "compacting" | "done">("running");
  useEffect(() => {
    if (phase === "done") return;
    const timer = setTimeout(() => {
      if (phase === "compacting") setPhase("done");
      else {
        const next = length + 1;
        setLength(next);
        if (log.slice(0, next).reduce((n, item) => n + item.tokens, 0) >= 180000) setPhase("compacting");
      }
    }, phase === "compacting" ? 1100 : 4500);
    return () => clearTimeout(timer);
  }, [phase, length]);
  const items = log.slice(0, length);
  return (
    <div className="w-full max-w-lg space-y-3">
      <ContextCompaction title="核对订单总额" limit={200000} threshold={180000}
        items={phase === "done" ? compacted(items) : items}
        compacting={phase === "compacting"} onCompact={phase === "done" ? undefined : () => setPhase("compacting")} />
      {phase === "done" && <Button size="sm" onClick={() => { setLength(4); setPhase("running"); }}>重新演示</Button>}
    </div>
  );
}

const profiles: ContextMapAgent[] = [
  { id: "billing", name: "订单助手", limit: 200000, segments: [
    { id: "system", kind: "system", label: "账单校验指令", tokens: 6200 },
    { id: "tools", kind: "tools", label: "交易查询", tokens: 14800 },
    { id: "memory", kind: "memory", label: "分摊精度约定", tokens: 8600 },
    { id: "orders", kind: "files", label: "订单明细.csv", tokens: 17600, removable: true },
    { id: "rules", kind: "files", label: "优惠规则.pdf", tokens: 7900, removable: true },
    { id: "chat", kind: "chat", label: "历史问答", tokens: 9600 },
  ] },
  { id: "report", name: "研究助手", limit: 128000, segments: [
    { id: "system", kind: "system", label: "研究报告指令", tokens: 10800 },
    { id: "tools", kind: "tools", label: "检索工具", tokens: 12200 },
    { id: "report", kind: "files", label: "季度财报.pdf", tokens: 43600, removable: true },
    { id: "chat", kind: "chat", label: "历史问答", tokens: 15300 },
  ] },
];

export function ContextMapDemo() {
  const [agents, setAgents] = useState(profiles);
  const [agent, setAgent] = useState(profiles[0].id);
  function compact() {
    setAgents(rows => rows.map(row => row.id === agent ? { ...row, segments: row.segments.map(item =>
      item.kind === "chat" ? { ...item, tokens: 3200, label: "历史问答摘要" } : item) } : row));
  }
  useEffect(() => {
    const timer = setInterval(() => {
      setAgents(rows => rows.map(row => row.id !== agent ? row : { ...row, segments: row.segments.map(item =>
        item.kind === "chat" && item.tokens < 50000 ? { ...item, tokens: Math.min(50000, item.tokens + 5000), label: "历史问答与新增轮次" } : item) }));
    }, 6000);
    return () => clearInterval(timer);
  }, [agent]);
  return (
    <div className="w-full max-w-2xl space-y-3">
      <ContextMap agents={agents} value={agent} onChange={setAgent}
        onRemove={(id, segment) => setAgents(rows => rows.map(row => row.id === id ? { ...row, segments: row.segments.filter(item => item.id !== segment) } : row))} />
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={compact}>压缩旧对话</Button>
        <Button size="sm" variant="tertiary" onClick={() => setAgents(profiles)}>重置示例</Button>
      </div>
    </div>
  );
}

const initialCounts = { like: 128, comment: 24, repost: 9 };
export function ReactionBarDemo() {
  const [active, setActive] = useState<ReactionKind[]>([]);
  const [last, setLast] = useState("");
  const labels = { like: "点赞", comment: "评论", repost: "转发", share: "分享" };
  const count = (kind: keyof typeof initialCounts) => initialCounts[kind] + Number(active.includes(kind));
  return (
    <div className="max-w-full space-y-3 text-center">
      <ReactionBar active={active} counts={{ like: count("like"), comment: count("comment"), repost: count("repost") }}
        onToggle={(kind, next) => {
          setActive(items => next ? [...items, kind] : items.filter(key => key !== kind));
          setLast((next ? "已选择" : "已取消") + labels[kind]);
        }} />
      <p role="status" className="text-xs text-fg-grey-700">{last || "本地互动演示"}，不会对外发布。</p>
    </div>
  );
}

const delays = [
  { label: "端点检测", ms: 175 }, { label: "转写", ms: 70 }, { label: "推理", ms: 220 },
  { label: "合成", ms: 115 }, { label: "网络", ms: 45 },
];
const question = "我上个月已经改成按月付费，为什么这次仍然扣了一整年的费用？";
const answer = "续费扣款早于套餐变更生效时间。我可以帮你整理扣款明细和退款申请。";
const step = 90;
const firstEnd = 54;
const secondStart = firstEnd + 7;
const lastTick = secondStart + 76;

export function VoiceSessionDemo() {
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const done = tick >= lastTick;
  useEffect(() => {
    if (paused || interrupted || done) return;
    const timer = setInterval(() => setTick(value => Math.min(lastTick, value + 1)), step);
    return () => clearInterval(timer);
  }, [paused, interrupted, done]);
  const start = Math.max(0, tick - 70);
  function track(name: string, text: string, from: number, until: number) {
    const length = Math.floor(text.length * Math.max(0, Math.min(1, (tick - from) / (until - from))));
    return {
      name, transcript: text.slice(0, length),
      samples: Array.from({ length: 70 }, (_, i) => {
        const slot = start + i;
        return slot < tick && slot >= from && slot < until ? 0.14 + 0.8 * Math.abs(Math.sin(slot * 2.1) * Math.cos(slot * 0.39)) : 0;
      }),
    };
  }
  return (
    <div className="w-full max-w-xl space-y-3">
      <VoiceSession title="Atlas · 账单支持" turn={5} budgetMs={800} latency={delays} pauseMs={Math.max(0, Math.min(625, (tick - firstEnd) * step))}
        user={track("小林", question, 0, firstEnd)} assistant={track("Atlas", answer, secondStart, lastTick)}
        phase={interrupted ? "interrupted" : done ? "complete" : tick < firstEnd ? "listening" : tick < secondStart ? "thinking" : "speaking"}
        paused={paused} onPauseChange={setPaused} onInterrupt={() => { setPaused(false); setInterrupted(true); }} />
      {(done || interrupted) && <Button size="sm" onClick={() => { setTick(0); setInterrupted(false); }}>重新演示</Button>}
      <p className="text-xs text-fg-grey-700">模拟通话，波形与转写每 90 毫秒更新，不使用麦克风。</p>
    </div>
  );
}

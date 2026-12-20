"use client";

import { useEffect, useState } from "react";
import { FallbackChain, InferenceTrace, JudgeBracket, LatencyRange, type JudgeVerdict } from "@aideui/core";

function useReplay(limit: number, delay: number, initial = 0) {
  const [frame, seek] = useState(initial);
  const [paused, pause] = useState(false);
  const finished = frame >= limit;
  useEffect(() => {
    if (paused || finished) return;
    const timer = setInterval(() => seek(prev => Math.min(limit, prev + 1)), delay);
    return () => clearInterval(timer);
  }, [limit, delay, paused, finished]);
  function replay() { seek(0); pause(false); }
  const controls = <div className="mt-2 flex flex-wrap justify-end gap-3 text-xs text-fg-blue">
    <button type="button" className="cursor-pointer" onClick={finished ? replay : () => pause(!paused)}>{finished ? "重播" : paused ? "继续" : "暂停"}</button>
    {!finished && <><button type="button" className="cursor-pointer" onClick={() => { pause(true); seek(frame + 1); }}>下一步</button>
      <button type="button" className="cursor-pointer" onClick={() => seek(limit)}>查看完整记录</button></>}
  </div>;
  return { frame, finished, replay, controls };
}

const models = [
  { model: "Claude Opus", provider: "AWS Bedrock", reason: "限流 · 429" },
  { model: "GPT", provider: "Azure", reason: "请求超时" },
  { model: "Gemini Pro", provider: "Vertex", reason: "服务不可用" },
  { model: "Grok", provider: "xAI", reason: "网关超时" },
];
export function FallbackChainDemo() {
  const [fail, change] = useState(false);
  const { frame, finished, replay, controls } = useReplay(fail ? 8 : 6, 1200);
  return <div className="w-full min-w-0 max-w-3xl">
    <FallbackChain title="归纳支持工单" attempts={models.map((item, i) => {
      const done = frame >= (i + 1) * 2;
      return { ...item, id: item.model, status: done ? !fail && i === 2 ? "success" : "failed" : i === Math.floor(frame/2) && !finished ? "running" : "pending",
        cost: done && i === 2 && !fail ? .0012 : 0, duration: Math.min(2, Math.max(0, frame - i * 2)) * 800 };
    })} response="用户更新后无法登录，需要检查会话过期设置。" />
    <div className="flex flex-wrap items-end justify-between gap-2">
      <button type="button" className="cursor-pointer text-xs text-fg-blue" onClick={() => { change(!fail); replay(); }}>{fail ? "模拟成功" : "模拟全部失败"}</button>{controls}
    </div>
  </div>;
}

export function InferenceTraceDemo() {
  const { frame, finished, controls } = useReplay(24, 500, 2);
  const elapsed = frame * 250;
  const tokens = elapsed >= 2000 ? 1 + Math.min(15, frame - 8) * 8 : 0;
  return <div className="w-full min-w-0 max-w-xl">
    <InferenceTrace title="Llama 3.1 8B" subtitle="Q4_K_M · 本地推理演示" elapsed={elapsed} finished={finished} duration={6000} firstToken={2000} tokens={tokens}
      stages={[
        { id: "a", kind: "load", start: 0, end: 750, detail: "4.9 GB" },
        { id: "b", kind: "tokenize", start: 750, end: 900, detail: "1,740 tokens" },
        { id: "c", kind: "prefill", start: 900, end: 1700, detail: "1,740 tokens" },
        { id: "d", kind: "cache", start: 1700, end: 1800, detail: "1.4 GB" },
        { id: "e", kind: "decode", start: 1800, end: 5750, detail: tokens + " tokens" },
        { id: "f", kind: "stream", start: 2000, end: 6000, detail: tokens + " tokens" },
      ]} />{controls}
  </div>;
}

const answers = [
  ["幂等键", "为同一支付操作保留唯一请求标识，重复请求返回已有结果。"],
  ["重试保护", "遇到超时先查询交易状态，再决定是否重试。"],
  ["行锁", "更新同一订单时锁定记录，串行执行。"],
  ["禁用重试", "超时后停止重试，交由客服核对。"],
  ["回调去重", "记录已经处理的回调事件，跳过重复通知。"],
  ["状态机", "订单进入扣款中后，仅允许显式的成功或失败转移。"],
  ["按钮防抖", "短时间内忽略用户重复点击。"],
  ["事后退款", "发现重复扣款后发起退款。"],
].map(([name, answer], i) => ({ id: String(i), name, answer }));
const verdicts: JudgeVerdict[] = [
  { round: 0, match: 0, winner: "0", reason: "同一请求标识也能覆盖同时到达的重试。" },
  { round: 0, match: 1, winner: "2", reason: "保留自动恢复机会。" },
  { round: 0, match: 2, winner: "5", reason: "状态约束能覆盖扣款发起阶段。" },
  { round: 0, match: 3, winner: "6", reason: "减少前端重复发起。" },
  { round: 1, match: 0, winner: "0", reason: "可跨服务识别同一次操作。" },
  { round: 1, match: 1, winner: "5", reason: "后端也可以执行约束。" },
  { round: 2, match: 0, winner: "0", reason: "可以识别响应丢失后的重复请求，复用原结果。" },
];
export function JudgeBracketDemo() {
  const { frame, controls } = useReplay(7, 1500);
  return <div className="w-full min-w-0 max-w-3xl"><JudgeBracket title="评审 · 避免重复扣款" answers={answers} verdicts={verdicts.slice(0,frame)} />{controls}</div>;
}

const hours = [1600,1400,1800,1750,2000,2100,2300,2600,2800,3100,3300,2700,3800,2600,2200,2000,3100,2250,1800,1500,1900,2100,2700,1900].map((p95,i) => ({
  id: String(i), hour: String(i).padStart(2,"0") + ":00", p50: Math.round(p95 * .35), p95,
}));
export function LatencyRangeDemo() {
  const { frame, controls } = useReplay(8, 2400);
  const [details, show] = useState(false);
  return <div className="w-full min-w-0 max-w-lg">
    <LatencyRange title="支持助手延迟" target={2500} samples={hours.slice(0,16 + frame)} onOpen={() => show(!details)} />
    {details && <p role="status" className="mt-2 text-xs">最近 16 小时中有 {hours.slice(frame,16 + frame).filter(s => s.p95 > 2500).length} 小时的 P95 超过 2.5 秒。</p>}
    {controls}
  </div>;
}

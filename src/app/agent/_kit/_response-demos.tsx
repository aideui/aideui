"use client";

import { useEffect, useRef, useState } from "react";
import { Button, ReasoningSummary, ResponseStream, type QueuedPrompt, type RunStatus } from "@aideui/core";

const orders = { title: "订单列表", domain: "订单中心" };
const tickets = { title: "客服工单", domain: "客服中心" };
export function ReasoningSummaryDemo() {
  return <div className="w-full max-w-md"><ReasoningSummary steps={[
    { id: "orders", label: "查找月度订单", category: "检索", model: "检索模型", durationMs: 1500, sources: [orders] },
    { id: "tickets", label: "查找退款原因", category: "检索", model: "检索模型", durationMs: 1800, sources: [tickets] },
    { id: "group", label: "汇总尺码问题", category: "分析", model: "分析模型", durationMs: 2200, sources: [orders, tickets] },
    { id: "draft", label: "起草摘要", category: "写作", model: "写作模型", durationMs: 600 },
  ]} /></div>;
}

type Turn = { question: string; text: string };
const question = "如何降低下个月的退款率？";
const answer = "先检查退款率较高的两款外套。上月退款记录中，尺码不符占 41%。建议先补充肩宽、胸围和衣长数据，再展示不同身高的试穿效果。上线两周后，对比新旧版本的退款率和客服咨询量，确认改善幅度。";
const split = (text: string) => Array.from(new Intl.Segmenter("zh", { granularity: "word" }).segment(text), part => part.segment);

function StreamDemo({ modes = false }: { modes?: boolean }) {
  const [turn, setTurn] = useState<Turn>({ question, text: "" });
  const [history, setHistory] = useState<Turn[]>([]);
  const [pending, setPending] = useState(() => split(answer));
  const [queue, setQueue] = useState<QueuedPrompt[]>([]);
  const [status, setStatus] = useState<RunStatus>("running");
  const [mode, setMode] = useState<"chat" | "act">("chat");
  const [dismissed, setDismissed] = useState(false);
  const serial = useRef(0);
  useEffect(() => {
    if (status !== "running" || !pending.length) return;
    const timer = setTimeout(() => {
      setTurn(current => ({ ...current, text: current.text + pending[0] }));
      setPending(pending.slice(1));
      if (pending.length === 1) setStatus("done");
    }, 320);
    return () => clearTimeout(timer);
  }, [status, pending]);
  useEffect(() => {
    if (status !== "done" || !queue.length || dismissed) return;
    const timer = setTimeout(() => {
      const [next, ...rest] = queue;
      setHistory(items => [...items, turn]);
      setQueue(rest);
      setTurn({ question: next.text, text: "" });
      setPending(split(`关于“${next.text}”，建议按商品和渠道分别比较本月与上月的退款比例，并列出样本量。`));
      setStatus("running");
    }, 800);
    return () => clearTimeout(timer);
  }, [status, queue, turn, dismissed]);

  return <div className="flex w-full max-w-xl flex-col gap-3">
    {history.map((item, i) => <div key={i} className="space-y-1 rounded-xl bg-fg-grey-50 p-3 text-sm leading-6 [overflow-wrap:anywhere]">
      <p className="font-medium">{item.question}</p><p>{item.text}</p>
    </div>)}
    {!dismissed && <ResponseStream question={turn.question} text={turn.text} status={status} queue={queue}
      activity={mode === "chat" ? "正在回答" : "正在拟定操作 · 执行前确认"}
      onStop={() => setStatus("stopped")} onResume={() => setStatus("running")}
      onRetry={() => setStatus("running")} onDismiss={() => setDismissed(true)}
      mode={mode} onModeChange={modes ? setMode : undefined}
      onRemove={id => setQueue(items => items.filter(item => item.id !== id))}
      onQueue={text => {
        const item = { id: String(++serial.current), text };
        setQueue(items => [...items, item]);
      }}
      onSteer={note => {
        setTurn(current => ({ ...current, text: current.text + `\n\n按“${note}”调整。\n` }));
        setPending(split("优先处理尺码问题，补齐商品页的实测数据，两周后复查退款率。"));
      }} />}
    <div className="flex flex-wrap items-center gap-2">
      {!dismissed && status === "running" && <Button size="sm" variant="tertiary" color="grey" onClick={() => setStatus("failed")}>模拟断线</Button>}
      {dismissed && <Button size="sm" onClick={() => setDismissed(false)}>恢复视图</Button>}
      {(dismissed || status === "done") && <Button size="sm" variant="secondary" onClick={() => {
        setDismissed(false);
        setTurn({ question, text: "" });
        setHistory([]);
        setPending(split(answer));
        setQueue([]);
        setMode("chat");
        setStatus("running");
      }}>重新演示</Button>}
    </div>
  </div>;
}

export function ResponseStreamDemo() { return <StreamDemo />; }
export function RunControlsDemo() { return <StreamDemo modes />; }

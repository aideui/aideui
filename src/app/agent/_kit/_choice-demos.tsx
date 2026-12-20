"use client";

import { useEffect, useRef, useState } from "react";
import { MessageActions, ModelPicker, PromptHistory, type ModelChoice, type ModelEffort, type PromptHistoryItem, type MessageFeedback } from "@aideui/core";

const replies = [
  "新版支持共享工作区，同步时间缩短一半，并修复了导出异常。",
  "团队现在可以共享工作区，数据同步快了一倍，导出也恢复正常了。",
  "这次更新带来了共享工作区、更快的同步速度和导出修复。",
];

export function MessageActionsDemo() {
  const [count, setCount] = useState(1);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [status, setStatus] = useState("");
  const [votes, setVotes] = useState<Record<number, MessageFeedback>>({});
  const [reasons, setReasons] = useState<Record<number, string>>({});
  const speech = useRef<SpeechSynthesisUtterance | null>(null);
  const recording = useRef<HTMLAudioElement | null>(null);
  const replyIndex = index % replies.length;
  const text = replies[replyIndex];
  function stop() {
    cancelPlayback();
    setStatus("");
    setReading(false);
  }
  useEffect(() => { window.speechSynthesis?.getVoices(); }, []);
  function cancelPlayback() {
    const audio = recording.current;
    recording.current = null;
    audio?.pause();
    if (speech.current) {
      speech.current = null;
      window.speechSynthesis.cancel();
    }
  }
  useEffect(() => cancelPlayback, []);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => {
      setIndex(count);
      setCount(count + 1);
      setBusy(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, [busy, count]);
  function read(enabled: boolean) {
    if (!enabled) return stop();
    // Only the three fixed example replies have optional recordings.
    const base = process.env.NEXT_PUBLIC_MESSAGE_AUDIO;
    if (!base) return synthesize();
    const audio = new Audio(`${base}/${replyIndex}.wav`);
    recording.current = audio;
    setStatus("");
    setReading(true);
    audio.onplaying = () => {
      if (recording.current === audio) setStatus("正在朗读本版回答");
    };
    audio.onended = () => {
      if (recording.current !== audio) return;
      recording.current = null;
      setReading(false);
      setStatus("朗读结束");
    };
    const fallback = () => {
      if (recording.current !== audio) return;
      recording.current = null;
      audio.pause();
      synthesize();
    };
    audio.onerror = fallback;
    void audio.play().catch(fallback);
  }
  function synthesize() {
    if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
      setReading(false);
      setStatus("浏览器不支持朗读。");
      return;
    }
    const request = new SpeechSynthesisUtterance(text);
    const voice = window.speechSynthesis.getVoices().find(item => item.localService && /^zh[-_]CN/i.test(item.lang));
    if (voice) request.voice = voice;
    request.lang = "zh-CN";
    let started = false;
    request.onstart = () => {
      started = true;
      if (speech.current === request) setStatus("正在朗读本版回答");
    };
    request.onend = request.onerror = (event: SpeechSynthesisEvent) => {
      if (speech.current !== request) return;
      speech.current = null;
      setReading(false);
      setStatus(event.type === "error" || !started ? "朗读未能完成，请检查设备语音设置。" : "朗读结束");
    };
    setStatus("");
    speech.current = request;
    setReading(true);
    window.speechSynthesis.speak(request);
  }
  return (
    <section className="forge-surface-card w-full max-w-md space-y-3 rounded-2xl border border-fg-grey-200 bg-background p-4 text-sm text-fg-black">
      <p className="ml-auto w-fit rounded-xl bg-fg-grey-100 px-3 py-2">用一句话总结新版的变化。</p>
      <p className="text-xs text-fg-grey-700">Atlas</p>
      <p className="leading-6" aria-live="polite">{text}</p>
      <MessageActions key={index} copyText={text} reading={reading} onReadChange={busy ? undefined : read} retrying={busy}
        onRetry={() => { stop(); setStatus(""); setBusy(true); }}
        versions={{ current: index, total: count, onChange: next => { stop(); setStatus(""); setIndex(next); } }}
        feedback={votes[index] ?? null} onFeedback={value => { setStatus(""); setReasons({ ...reasons, [index]: "" }); setVotes({ ...votes, [index]: value }); }}
        feedbackReasons={reasons[index] ? [] : ["内容不准确", "太长", "没按要求回答", "其他"]} confirmReason onFeedbackReason={reason => setReasons({ ...reasons, [index]: reason })} />
      {reasons[index] && <p role="status" className="text-xs text-fg-grey-700">已记录本次反馈 · {reasons[index]}</p>}
      {status && <p role="status" className="text-xs text-fg-grey-700">{status}</p>}
    </section>
  );
}

const models: ModelChoice[] = [
  { id: "pro", name: "Atlas Pro", description: "复杂推理", ratings: { speed: 2, quality: 5, cost: 5 }, firstToken: "2.1 s", price: "$25 / 百万词元" },
  { id: "base", name: "Atlas", description: "日常工作", ratings: { speed: 4, quality: 4, cost: 3 }, firstToken: "0.9 s", price: "$8 / 百万词元" },
  { id: "mini", name: "Atlas Mini", description: "轻量快速", ratings: { speed: 5, quality: 3, cost: 1 }, firstToken: "0.3 s", price: "$1 / 百万词元" },
  { id: "auto", name: "自动", description: "按任务选择" },
];

export function ModelPickerDemo() {
  const [model, setModel] = useState("base");
  const [effort, setEffort] = useState<ModelEffort | null>(null);
  const [web, setWeb] = useState(false);
  const [open, setOpen] = useState(true);
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const name = models.find(item => item.id === model)?.name;
  return (
    <div className="w-full max-w-sm space-y-2">
      <form className="rounded-2xl border border-fg-grey-200 bg-background p-3 text-sm text-fg-black"
        onSubmit={event => {
          event.preventDefault();
          if (!text.trim()) return;
          setResult(`${name} · ${effort ? "扩展思考" : "普通模式"}${web ? " · 联网搜索" : ""} · 本地演示，未发送`);
          setText("");
        }}>
        <input className="mb-2 w-full bg-transparent" aria-label="提问" placeholder="输入问题…" value={text} onChange={event => setText(event.target.value)} />
        <div className="flex items-center justify-between">
          <button type="button" aria-expanded={open} className="rounded-lg bg-fg-grey-100 px-2 py-1" onClick={() => setOpen(!open)}>{name} {open ? "⌃" : "⌄"}</button>
          <button type="submit" disabled={!text.trim()} className="size-7 rounded-lg bg-fg-black text-white disabled:opacity-40" aria-label="发送">↑</button>
        </div>
      </form>
      {open && <ModelPicker models={models} value={model} onChange={id => { setModel(id); setOpen(false); }} effort={effort} onEffortChange={setEffort} webSearch={web} onWebSearchChange={setWeb} />}
      <p role="status" className="text-xs text-fg-grey-700">{result || "模型速度、质量与价格均为示例数据。"}</p>
    </div>
  );
}

export function PromptHistoryDemo() {
  const [items, setItems] = useState<PromptHistoryItem[]>([
    { id: "draft", current: "1", versions: [{ id: "1", text: "起草一封新版发布邮件", file: "发布计划.md", cost: "$0.04", answer: "主题 · 新版工作区现已上线" }] },
    { id: "subject", current: "2", versions: [
      { id: "1", text: "标题更简短些", cost: "$0.02", answer: "主题 · 新版上线" },
      { id: "2", text: "标题突出团队共享", cost: "$0.02", answer: "主题 · 和团队共享你的工作区" },
    ] },
    { id: "body", current: "1", versions: [{ id: "1", text: "补充免费版的使用说明", file: "发布邮件.docx", cost: "$0.02", answer: "免费版也可以邀请两位同事协作。" }] },
  ]);
  return <PromptHistory className="w-full max-w-xl" title="新版发布邮件" items={items} summary={`${items.length} 条 · ${items.reduce((sum, item) => sum + item.versions.length, 0)} 个版本`}
    onSelect={(id, current) => setItems(rows => rows.map(row => row.id === id ? { ...row, current } : row))}
    onResend={(id, source, text) => setItems(rows => rows.map(row => {
      if (row.id !== id) return row;
      const current = String(row.versions.length + 1);
      const file = row.versions.find(version => version.id === source)?.file;
      return { ...row, current, versions: [...row.versions, { id: current, text, file, cost: "$0.02", answer: `已从 v${source} 分叉，本地演示未调用模型。` }] };
    }))} />;
}

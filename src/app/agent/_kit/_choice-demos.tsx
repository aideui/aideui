"use client";

import { AltArrowDownLinear, ArrowUpLinear, LightbulbLinear } from "@aideui/core/icons";
import { useId, useEffect, useRef, useState } from "react";
import { MessageActions, ModelPicker, PromptHistory, type ModelChoice, type ModelEffort, type PromptHistoryItem, type MessageFeedback } from "@aideui/core";

const replies = [
  "2.4 版新增共享工作区，同步时间缩短一半，并修复了 Windows 上的导出异常。",
  "团队现在可以共享工作区，数据同步快了一倍，Windows 导出功能也恢复正常了。",
  "这次更新带来了共享工作区、更快的同步速度和导出修复。",
];

export function MessageActionsDemo({ preview = false }: { preview?: boolean } = {}) {
  const autoRetry = useRef(false);
  const [manual, setManual] = useState(false);
  const answer = useRef<HTMLSpanElement>(null);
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
  useEffect(() => { if (!preview) window.speechSynthesis?.getVoices(); }, [preview]);
  useEffect(() => {
    if (preview || manual || busy) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const timer = window.setTimeout(() => {
      if (media.matches) return;
      if (count === 1) { autoRetry.current = true; setBusy(true); }
      else { setIndex(0); setCount(1); }
    }, 2600);
    return () => window.clearTimeout(timer);
  }, [preview, manual, count, busy]);
  useEffect(() => {
    const el = answer.current;
    if (preview || !el?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const fade = busy
      ? el.animate([{ opacity: 1 }, { opacity: 0.4 }, { opacity: 1 }], { duration: 1000, easing: "ease-in-out", iterations: Infinity })
      : el.animate([{ opacity: 0, filter: "blur(3px)" }, { opacity: 1, filter: "none" }], { duration: 420, easing: "ease" });
    return () => fade.cancel();
  }, [busy, index, preview]);
  function takeOver() {
    setManual(true);
    if (autoRetry.current) {
      autoRetry.current = false;
      setBusy(false);
    }
  }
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
      autoRetry.current = false;
      setIndex(count);
      setCount(count + 1);
      setBusy(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, [busy, count]);
  function read(enabled: boolean) {
    if (busy) return;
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
    <section inert={preview} onPointerEnter={takeOver} onFocusCapture={takeOver} onClickCapture={takeOver}
      className={`forge-surface-card min-w-0 w-full max-w-[400px] rounded-[10px] bg-background text-[13px] leading-5 text-foreground shadow-xs ring-1 ring-fg-grey-200 ${preview ? "[&_*]:animate-none! [&_*]:transition-none!" : ""}`}>
      <div className="flex min-h-[156px] flex-col px-4 pt-4 pb-3.5">
        <p className="mb-3.5 ml-auto w-fit max-w-[85%] rounded-lg bg-foreground/[0.03] px-2.5 py-1.5 text-[13px] leading-5 text-pretty ring-1 ring-fg-grey-200">请用一句话总结 2.4 版发布说明中最重要的产品功能和性能变化。</p>
        <p className="flex items-center gap-1.5 text-xs text-fg-grey-700"><span className="size-2 rounded-[2px] bg-[color-mix(in_oklch,var(--fg-red-500),var(--fg-yellow-700))]" />Sonnet 5.5</p>
        <p className="mt-1 min-h-10 text-pretty" aria-live={manual ? "polite" : "off"} aria-busy={busy}><span key={index} ref={answer} className="block">{text}</span></p>
      </div>
      <footer className="border-t border-fg-grey-200 p-2">
      <MessageActions key={index} className="ml-0" copyText={text} reading={reading} onReadChange={read} readDisabled={busy} retrying={busy}
        onRetry={() => { stop(); setStatus(""); setBusy(true); }}
        versions={{ current: index, total: count, onChange: next => { stop(); setStatus(""); setIndex(next); } }}
        feedback={votes[index] ?? null} onFeedback={value => { setStatus(""); setReasons({ ...reasons, [index]: "" }); setVotes({ ...votes, [index]: value }); }}
        feedbackReasons={reasons[index] ? [] : ["内容不准确", "太长", "没按要求回答", "其他"]} confirmReason feedbackDetailReason="其他" onFeedbackReason={reason => setReasons({ ...reasons, [index]: reason })} />
      {reasons[index] && <p role="status" className="px-2 pt-2 text-xs leading-[18px] wrap-anywhere text-fg-grey-700">已记录本次反馈 · {reasons[index]}</p>}
      {status && <p role="status" className="px-2 pt-2 text-xs leading-[18px] wrap-anywhere text-fg-grey-700">{status}</p>}
      </footer>
    </section>
  );
}

const models: ModelChoice[] = [
  { id: "pro", name: "Opus 5.5", description: "复杂推理", ratings: { speed: 2, quality: 5, cost: 5 }, firstToken: "3.6s", price: "$25 / 百万词元" },
  { id: "base", name: "Sonnet 5.5", description: "日常工作", ratings: { speed: 4, quality: 4, cost: 3 }, firstToken: "2.3s", price: "$15 / 百万词元" },
  { id: "mini", name: "Haiku 5.5", description: "轻量快速", ratings: { speed: 5, quality: 3, cost: 1 }, firstToken: "0.4s", price: "$4 / 百万词元" },
  { id: "auto", name: "自动", description: "按任务选择" },
];

export function ModelPickerDemo({ preview = false }: { preview?: boolean } = {}) {
  const [model, setModel] = useState("base");
  const [effort, setEffort] = useState<ModelEffort | null>(null);
  const [web, setWeb] = useState(false);
  const [open, setOpen] = useState(true);
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || preview) return;
    const close = (event: PointerEvent) => {
      if (!host.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open, preview]);
  const name = models.find(item => item.id === model)?.name;
  return (
    <div ref={host} inert={preview} className="relative mx-auto min-h-[480px] w-full max-w-[360px]" onKeyDown={event => {
      if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); trigger.current?.focus(); }
    }}>
      <form className="rounded-[10px] bg-background px-2.5 pt-3.5 pb-2.5 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-black/10"
        onSubmit={event => {
          event.preventDefault();
          if (!text.trim()) return;
          setOpen(false);
          setResult(`${name} · ${effort ? "扩展思考" : "普通模式"}${web ? " · 联网搜索" : ""} · 本地演示，未发送`);
          setText("");
        }}>
        <input className="block h-[34px] w-full rounded bg-transparent px-1 pb-3.5 placeholder:text-fg-black/30" aria-label="提问" placeholder="输入问题…" value={text} onChange={event => setText(event.target.value)} />
        <div className="flex items-center justify-between">
          <button ref={trigger} type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
            aria-label={`模型：${name}${effort ? " · 扩展思考" : ""}`} className="flex h-7 items-center gap-1.5 rounded-md px-1.5 font-medium hover:bg-fg-black/[0.04] aria-expanded:bg-fg-black/[0.04] motion-safe:transition-colors motion-safe:duration-[160ms]"
            onKeyDown={event => {
              if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
              event.preventDefault();
              setOpen(true);
              setTimeout(() => host.current?.querySelector<HTMLElement>('[role=option][aria-selected=true]')?.focus(), 0);
            }}
            onClick={() => setOpen(!open)}>
            <span aria-hidden="true" className="grid size-[18px] place-items-center rounded-[5px] bg-background text-[10px] leading-none ring-1 ring-fg-black/10">{model === "auto" ? "✦" : name?.[0]}</span>
            <span key={model} className="motion-safe:transition-opacity motion-safe:duration-[320ms] starting:opacity-0">{name}</span>
            <span aria-hidden="true" className={`grid motion-safe:transition-[grid-template-columns,margin-left,opacity] motion-safe:duration-[360ms,360ms,280ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] ${effort ? "grid-cols-[1fr] opacity-100 motion-safe:delay-[0ms,0ms,80ms]" : "-ml-1.5 grid-cols-[0fr] opacity-0"}`}>
              <span className="overflow-hidden"><LightbulbLinear size={16} /></span>
            </span>
            <AltArrowDownLinear size={14} className={`text-fg-grey-700 motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] ${open ? "rotate-180" : ""}`} />
          </button>
          <button type="submit" disabled={!text.trim()} className="grid size-7 place-items-center rounded-md bg-fg-black text-background" aria-label="发送"><ArrowUpLinear size={16} /></button>
        </div>
      </form>
      <div id={id} role="dialog" aria-label="模型设置" inert={!open}
        className={`absolute top-[82px] right-2.5 left-2.5 z-10 origin-top-left motion-safe:transition-[opacity,transform] motion-safe:duration-[200ms,320ms] motion-safe:ease-[ease,cubic-bezier(.32,.72,.24,1)] ${open ? "opacity-100" : "pointer-events-none transform-[translateY(-8px)_scale(.96)] opacity-0"}`}>
        <ModelPicker models={models} value={model} onChange={id => { setModel(id); setOpen(false); trigger.current?.focus(); }} effort={effort} onEffortChange={setEffort} webSearch={web} onWebSearchChange={setWeb} />
      </div>
      <p role="status" className={open ? "sr-only" : "mt-3 text-xs text-fg-grey-700"}>{result || "模型速度、质量与价格均为示例数据。"}</p>
    </div>
  );
}

export function PromptHistoryDemo() {
  const [items, setItems] = useState<PromptHistoryItem[]>([
    { id: "draft", current: "1", versions: [{ id: "1", text: "起草一封新版发布邮件", files: ["发布计划", "发布邮件.docx", "定价.xlsx"], cost: "$0.04", answer: "主题 · 新版工作区现已上线" }] },
    { id: "subject", current: "1", versions: [
      { id: "1", text: "标题更简短些", cost: "$0.02", answer: "主题 · 新版上线" },
    ] },
    { id: "body", current: "1", versions: [{ id: "1", text: "补充免费版的使用说明", files: ["发布邮件.docx", "定价.xlsx"], cost: "$0.02", answer: "免费版也可以邀请两位同事协作。" }] },
  ]);
  return <PromptHistory title="新版发布邮件" items={items} summary={`${items.length} 条 · $${items.flatMap(item => item.versions).reduce((sum, v) => sum + Number(v.cost?.slice(1) ?? 0), 0).toFixed(2)}`}
    onSelect={(id, current) => setItems(rows => rows.map(row => row.id === id ? { ...row, current } : row))}
    onResend={(id, source, text) => setItems(rows => rows.map(row => {
      if (row.id !== id) return row;
      const current = String(row.versions.length + 1);
      const original = row.versions.find(version => version.id === source);
      return { ...row, current, versions: [...row.versions, { id: current, text, file: original?.file, files: original?.files, cost: "$0.02", answer: `已从 v${source} 分叉，本地演示未调用模型。` }] };
    }))} />;
}

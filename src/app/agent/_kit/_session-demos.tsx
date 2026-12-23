"use client";

import { useEffect, useState } from "react";
import {
  Avatar, Button, ContextCompaction, ContextMap, ReactionBar, VoiceSession,
  type ContextMapAgent, type ContextSlice, type ReactionKind,
} from "@aideui/core";

const log: ContextSlice[] = [
  { id: "system", kind: "system", label: "系统提示", tokens: 3200 },
  { id: "tools", kind: "tools", label: "14 个工具", tokens: 9800, appActions: ["search", "read", "run"], apps: ["代码检索","文件读取","运行测试","订单查询","明细核对","发票检索","日志","优惠规则","部署","排期","差异","退款","客服","文档"] },
  { id: "question", kind: "user", label: "为什么订单总额差了一分钱？", tokens: 400 },
  { id: "read", kind: "assistant", label: "正在核对明细和优惠规则", tokens: 600 },
  { id: "search", kind: "tool", action: "search", label: "检索代码 · 购物车总额", tokens: 6200 },
  { id: "orders", kind: "files", label: "src/cart/cart.ts", tokens: 18400 },
  { id: "read-pricing", kind: "tool", action: "read", label: "读取文件 · pricing.ts", tokens: 14100 },
  { id: "round", kind: "assistant", label: "当前逐行舍入，未对总额统一舍入", tokens: 1200 },
  { id: "spec", kind: "files", label: "src/cart/cart.test.ts", tokens: 22600 },
  { id: "test", kind: "tool", action: "run", label: "运行测试 · 48 项中 2 项失败", tokens: 26300 },
  { id: "failure", kind: "assistant", label: "两项失败都涉及折扣计算", tokens: 900 },
  { id: "rules", kind: "files", label: "src/cart/discounts.ts", tokens: 19800 },
  { id: "edit", kind: "tool", label: "编辑文件 · cart.ts", tokens: 8700 },
  { id: "pass", kind: "tool", action: "run", label: "运行测试 · 48 项全部通过", tokens: 27400 },
  { id: "result", kind: "assistant", label: "已改为对总额舍入，48 项测试全部通过", tokens: 1100 },
  { id: "tax", kind: "user", label: "税费也能用同样的舍入方式吗？", tokens: 300 },
  { id: "tax-reply", kind: "assistant", label: "可以，我来检查单独计算税费的文件", tokens: 700 },
  { id: "tax-file", kind: "files", label: "src/cart/tax.ts", tokens: 12200 },
];

const autoLength = log.findIndex(item => item.id === "tax");

export function ContextCompactionDemo({ preview = false }: { preview?: boolean } = {}) {
  const [length, setLength] = useState(2);
  const [phase, setPhase] = useState<"running" | "compacting" | "continuing" | "done">("running");
  useEffect(() => {
    if (preview || phase === "done") return;
    const timer = setTimeout(() => {
      if (phase === "compacting") {
        if (length < autoLength) setPhase("done");
        else { setLength(length + 1); setPhase("continuing"); }
      } else if (phase === "running" && length === autoLength) setPhase("compacting");
      else if (length < log.length) setLength(length + 1);
      else {
        setLength(2);
        setPhase("running");
      }
    }, phase === "compacting" ? 3000 : length === log.length ? 4000 : 1000);
    return () => clearTimeout(timer);
  }, [phase, length, preview]);
  const items = log.slice(0, preview ? 12 : length);
  const end = Math.min(autoLength - 2, Math.max(3, length - 2));
  const removed = items.slice(2, end);
  const before = removed.reduce((n, item) => n + item.tokens, 0);
  const summary: ContextSlice = {
    id: "summary", kind: "summary", before, count: removed.length,
    tokens: Math.min(3600, Math.floor(before / 3)),
    label: length >= autoLength ? "已修复总额舍入误差，全部测试通过" : "订单金额相差一分钱，正在核对明细和优惠规则。",
  };
  const compressed = phase === "done" || phase === "continuing";
  const card = <ContextCompaction motion={preview ? "none" : "auto"} title="核对订单总额" model="Claude Sonnet" limit={200000} threshold={160000}
    items={compressed ? [...items.slice(0, 2), summary, ...items.slice(end)] : items}
    compacting={phase === "compacting" ? removed.map(item => item.id) : false}
    onCompact={compressed ? undefined : () => { if (!preview) setPhase("compacting"); }}
    onReplay={compressed ? () => { setLength(2); setPhase("running"); } : undefined} />;
  return preview ? <div inert className="w-full max-w-[460px]">{card}</div> : card;
}

const profiles: ContextMapAgent[] = [
  { id: "billing", name: "订单助手", limit: 200000, segments: [
    { id: "system", kind: "system", label: "系统提示", tokens: 6200 },
    { id: "tools", kind: "tools", label: "工具定义", tokens: 14800 },
    { id: "memory", kind: "memory", label: "项目记忆", tokens: 9400 },
    { id: "rules", kind: "files", label: "checkout.spec.ts", tokens: 8200, removable: true },
    { id: "orders", kind: "files", label: "payment.ts", tokens: 17600, removable: true },
    { id: "chat", kind: "chat", label: "历史问答", tokens: 39000 },
    { id: "tests", kind: "other", label: "运行测试 · 20 次", tokens: 22400 },
    { id: "mock", kind: "files", label: "stripe.ts（模拟）", tokens: 11800, removable: true },
    { id: "search", kind: "other", label: "检索结果", tokens: 15600 },
    { id: "invoice", kind: "files", label: "receipt.tsx", tokens: 23800, removable: true },
    { id: "retest", kind: "other", label: "重新测试 · 20 次", tokens: 21200 },
  ] },
  { id: "code", name: "代码助手", limit: 500000, segments: [
    { id: "system", kind: "system", label: "代码审查指令", tokens: 6400 },
    { id: "tools", kind: "tools", label: "检索和测试工具", tokens: 18500 },
    { id: "source", kind: "files", label: "src/cart/cart.ts", tokens: 18400, removable: true },
    { id: "tests", kind: "files", label: "src/cart/cart.test.ts", tokens: 22600, removable: true },
    { id: "chat", kind: "chat", label: "审查记录", tokens: 37000 },
  ] },
  { id: "report", name: "研究助手", limit: 128000, segments: [
    { id: "system", kind: "system", label: "研究报告指令", tokens: 10800 },
    { id: "tools", kind: "tools", label: "检索工具", tokens: 12200 },
    { id: "report", kind: "files", label: "季度财报.pdf", tokens: 43600, removable: true },
    { id: "chat", kind: "chat", label: "历史问答", tokens: 15300 },
  ] },
];

const mapStart = [{ ...profiles[0], segments: profiles[0].segments.slice(0, 3) }, ...profiles.slice(1)];

function compactMap(row: ContextMapAgent): ContextMapAgent {
  return { ...row, before: row.segments, segments: row.segments.map(item =>
    item.kind === "chat" ? { ...item, tokens: 3200, label: "历史问答摘要" } : item) };
}

export function ContextMapDemo({ preview = false }: { preview?: boolean } = {}) {
  const [agents, setAgents] = useState(preview ? profiles : mapStart);
  const [agent, setAgent] = useState(profiles[0].id);
  const [compacting, setCompacting] = useState(false);
  const [paused, setPaused] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const current = agents.find(row => row.id === agent)!;
  const canCompact = !current.before && current.segments.some(item => item.kind === "chat");
  useEffect(() => {
    if (preview || paused || (inspecting && !compacting) || agent !== profiles[0].id || current.before) return;
    if (compacting) {
      const timer = setTimeout(() => {
        setAgents(([row, ...others]) => [compactMap(row), ...others]);
        setCompacting(false);
      }, 1100);
      return () => clearTimeout(timer);
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (document.hidden) return;
      if (!reduce.matches && current.segments.length === profiles[0].segments.length) {
        setCompacting(true);
        return;
      }
      setAgents(([row, ...others]) => {
        if (row.before) return [row, ...others];
        if (reduce.matches) return [profiles[0], ...others];
        const full = profiles[0].segments;
        const count = row.segments.length;
        // Keep chat in its final position while files and test results arrive.
        const visible = full.filter(item => item.kind !== "chat").slice(0, count);
        const segments = full.filter(item => item.kind === "chat" || visible.includes(item))
          .map(item => item.kind === "chat" && count + 1 < full.length
            ? { ...item, tokens: 11900 + (count - 3) * 3800 } : item);
        return [{ ...row, segments }, ...others];
      });
      if (reduce.matches) setPaused(true);
    }, current.segments.length === profiles[0].segments.length ? 3900 : 1000);
    return () => clearInterval(timer);
  }, [agent, compacting, current.before, current.segments.length, inspecting, paused, preview]);
  return <div className={preview ? "w-[680px] [&_*]:animate-none! [&_*]:transition-none!" : "w-full max-w-[680px]"} inert={preview}
    onFocusCapture={() => setInspecting(true)}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInspecting(false); }}>
    <ContextMap agents={agents} value={agent} onChange={id => { setCompacting(false); setAgent(id); }} individual compacting={compacting}
      onCompact={!preview && canCompact ? () => setAgents(rows => rows.map(row => row.id === agent ? compactMap(row) : row)) : undefined}
      onReset={preview ? undefined : () => { setAgent(profiles[0].id); setAgents(mapStart); setCompacting(false); setPaused(false); setInspecting(false); }}
      onRemove={(id, segment) => {
        if (id === profiles[0].id) { setCompacting(false); setPaused(true); }
        setAgents(rows => rows.map(row => row.id === id ? { ...row, segments: row.segments.filter(item => item.id !== segment) } : row));
      }} />
  </div>;
}

const initialCounts = { like: 128, comment: 24, repost: 9 };
export function ReactionBarDemo() {
  const [active, setActive] = useState<ReactionKind[]>([]);
  const [last, setLast] = useState("");
  const labels = { like: "点赞", comment: "评论", repost: "转发", share: "分享" };
  const count = (kind: keyof typeof initialCounts) => initialCounts[kind] + Number(active.includes(kind));
  return (
    <div className="@container flex w-full items-center justify-center">
      <ReactionBar className="@[292px]:[zoom:1.3]" active={active} counts={{ like: count("like"), comment: count("comment"), repost: count("repost"), share: active.includes("share") ? 1 : undefined }}
        onToggle={(kind, next) => {
          setActive(items => next ? [...items, kind] : items.filter(key => key !== kind));
          setLast((next ? "已选择" : "已取消") + labels[kind]);
        }} />
      <p role="status" className="sr-only">{last || "本地互动演示"}，不会对外发布。</p>
    </div>
  );
}

const stageIcons = [
  <><circle cx="8" cy="8" r="6" /><rect x="6.5" y="6.5" width="3" height="3" /></>,
  <path key="transcribe" d="M2.5 4h11m-11 4h8m-8 4H8" />,
  <><rect x="4" y="4" width="8" height="8" rx="1.5" /><path d="M6 2v2m4-2v2M6 12v2m4-2v2M2 6h2m-2 4h2m8-4h2m-2 4h2" /></>,
  <path key="voice" d="M2 6h2.5L8 3v10l-3.5-3H2zM10 6q2 2 0 4m2-6q4 4 0 8" />,
  <><circle cx="8" cy="8" r="6" /><ellipse cx="8" cy="8" rx="2.5" ry="6" /><path d="M2 8h12" /></>,
].map((shape, index) => <svg key={index} viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round">{shape}</svg>);
const delays = [[175, 70, 220, 115, 45], [180, 70, 210, 120, 45]].map(times =>
  times.map((ms, i) => ({ ms, label: ["端点检测", "转写", "推理", "合成", "网络"][i], icon: stageIcons[i] })));
const voiceLines = [
  ["为什么这次扣了一整年的费用？", "续费早于套餐变更，我来核对账单。"],
  ["谢谢，四月好像也扣了两次。", "查到四月有两笔扣款。第二笔是重复扣款，我来帮你处理。"],
  ["那帮我整理退款申请吧。", "已整理好申请，提交前请核对金额。"],
  ["我会在哪里看到进度？", "在账单页的退款记录中可以查看。"],
];
const step = 90;
const firstEnd = 24;
const secondStart = 31;
const replyEnd = 69;
const turnTicks = 80;
const endTick = (voiceLines.length - 1) * turnTicks + replyEnd;

function amplitude(slot: number, speaker: number, denoise: boolean) {
  if (slot < 0) return 0;
  const time = slot % turnTicks;
  const active = speaker === 0 ? time < firstEnd : time >= secondStart && time < replyEnd;
  return active ? .14 + .72 * Math.abs(Math.sin(slot * 2.1) * Math.cos(slot * .39))
    : denoise ? 0 : .13 * Math.abs(Math.cos(slot * .29));
}

// Local PCM test tones follow the displayed envelope. No capture or audio device is used.
function downloadTones(from: number, until: number, denoise: boolean) {
  const frequency = 8000;
  const frames = frequency * step / 1000;
  const length = (until - from) * frames;
  const buffer = new ArrayBuffer(44 + length * 2);
  const wav = new DataView(buffer);
  const tag = (offset: number, name: string) => [...name].forEach((c, i) => wav.setUint8(offset + i, c.charCodeAt(0)));
  tag(0, "RIFF");
  wav.setUint32(4, buffer.byteLength - 8, true);
  tag(8, "WAVEfmt ");
  wav.setUint32(16, 16, true);
  wav.setUint16(20, 1, true);
  wav.setUint16(22, 1, true);
  wav.setUint32(24, frequency, true);
  wav.setUint32(28, frequency * 2, true);
  wav.setUint16(32, 2, true);
  wav.setUint16(34, 16, true);
  tag(36, "data");
  wav.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) {
    const slot = from + Math.floor(i / frames);
    const phase = i * 2 * Math.PI / frequency;
    const tone = amplitude(slot, 0, denoise) * Math.sin(phase * 300) + amplitude(slot, 1, denoise) * Math.sin(phase * 500);
    wav.setInt16(44 + i * 2, Math.round(tone * 4000), true);
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  link.download = "voice-session-demo-tones.wav";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function VoiceExample({ preview = false }: { preview?: boolean }) {
  const [tick, setTick] = useState(replyEnd);
  const [paused, setPaused] = useState(false);
  const [interrupted, setInterrupted] = useState(false);
  const [denoise, setDenoise] = useState(true);
  const [budget, setBudget] = useState(800);
  const [clip, setClip] = useState<{ from: number; until?: number }>();
  const done = tick >= endTick;
  const finished = done || interrupted;
  const recording = !!clip && clip.until === undefined && !finished;
  useEffect(() => {
    if (preview || paused || finished) return;
    const timer = setInterval(() => setTick(value => Math.min(endTick, value + 1)), step);
    return () => clearInterval(timer);
  }, [preview, paused, finished]);
  const turn = Math.floor(tick / turnTicks);
  const time = tick % turnTicks;
  const previousReply = turn > 0 && time < secondStart;
  const samples = (speaker: number) => Array.from({ length: turnTicks }, (_, i) => {
    const slot = turn * turnTicks + i - (i >= time ? turnTicks : 0);
    return amplitude(slot, speaker, denoise);
  });
  const words = (speaker: number, progress: number) => {
    const text = voiceLines[turn][speaker];
    return text.slice(0, Math.ceil(text.length * Math.max(0, Math.min(1, progress))));
  };
  const reply = previousReply ? voiceLines[turn - 1][1] : words(1, (time - secondStart) / (replyEnd - secondStart));
  const speaking = time >= secondStart && time < replyEnd;
  const latencyIndex = Math.max(0, turn - Number(previousReply)) % delays.length;
  return <div inert={preview || undefined} className="w-full min-w-0 max-w-[480px] space-y-2">
    <VoiceSession motion={preview ? "none" : "auto"} title="账单支持" turn={5 + turn} budgetMs={budget} onBudgetChange={setBudget} latency={delays[latencyIndex]}
      pauseMs={Math.max(0, Math.min(625, (time - firstEnd) * step))} elapsedMs={105000 + (tick - replyEnd) * step} medianMs={turn ? 625 : 630}
      assistantFirst={previousReply} noiseReduction={denoise} onNoiseReductionChange={setDenoise}
      recording={recording} onRecordingChange={enabled => setClip(enabled ? { from: tick } : clip && { ...clip, until: tick })}
      onDownloadRecording={() => downloadTones(clip?.from ?? 0, clip?.until ?? tick, denoise)}
      user={{ name: "小林", avatar: <Avatar src="/images/blocks/people/lin-yue.jpg" size="xs" initials="林" />, transcript: words(0, time / firstEnd), samples: samples(0) }}
      assistant={{ name: "Atlas", transcript: reply, upcoming: speaking && !finished ? voiceLines[turn][1].slice(reply.length) : undefined, samples: samples(1) }}
      phase={interrupted ? "interrupted" : done ? "complete" : time < firstEnd || time >= replyEnd ? "listening" : time < secondStart ? "thinking" : "speaking"}
      paused={paused} onPauseChange={setPaused} onInterrupt={() => { setPaused(false); setInterrupted(true); }} />
    {!preview && <div className="flex flex-wrap items-center justify-between gap-2 text-xs leading-[18px] text-foreground/60">
      <p>模拟通话，不使用麦克风。下载文件仅含模拟音。</p>
      {finished && <Button size="sm" onClick={() => { setTick(0); setInterrupted(false); setClip(undefined); }}>重新演示</Button>}
    </div>}
  </div>;
}

export function VoiceSessionDemo({ preview = false }: { preview?: boolean } = {}) { return <VoiceExample preview={preview} />; }
export function VoiceSessionPreview() { return <VoiceExample preview />; }

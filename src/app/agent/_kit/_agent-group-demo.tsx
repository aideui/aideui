"use client";

import { useEffect, useState } from "react";
import { AgentGroup, type AgentGroupMember } from "@aideui/core";

const marks = {
  Claude: <g className="text-[color:color-mix(in_srgb,var(--fg-red-400)_70%,var(--fg-yellow-600))]" strokeWidth="2" strokeLinecap="round">
    {Array.from({ length: 12 }, (_, i) => <path key={i} d={i % 3 ? "M12 12 13 2" : "M12 12V4"} transform={`rotate(${30*i} 12 12)`} />)}
  </g>,
  Grok: <path strokeWidth="2.6" d="M3 16A10 10 0 0 1 16 3M21 8A10 10 0 0 1 8 21M2 22 22 2" />,
  ChatGPT: <g strokeWidth="1.8">
    {Array.from({ length: 6 }, (_, i) => <path key={i} transform={`rotate(${60*i} 12 12)`} d="M8 14V7a5.7 5.7 0 0 1 10.6-2.8L20 7M8 10l6-3.5" />)}
  </g>,
  Cursor: <path fill="currentColor" stroke="none" fillRule="evenodd" d="M12 0 23 6V18L12 24 1 18V6ZM3 7 12 21V12L21 7Z" />,
  Gemini: <path className="text-fg-violet-500" fill="currentColor" stroke="none" d="M12 0Q13 11 24 12Q13 13 12 24Q11 13 0 12Q11 11 12 0Z" />,
  Perplexity: <path className="text-fg-cyan-600" strokeWidth="1.8" d="M12 0V24M2 7H22V17H19M5 17H2V7M5 7V1L12 7L19 1V7M5 14L12 7L19 14V23L12 17L5 23Z" />,
  Mistral: <path className="text-[color:color-mix(in_srgb,var(--fg-red-400)_70%,var(--fg-yellow-600))]" fill="currentColor" stroke="none" d="M2 2H6V6H10V10H14V6H18V2H22V22H18V14H14V18H10V14H6V22H2Z" />,
};

function participant(name: keyof typeof marks) {
  return { name, icon: <svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" fill="none">{marks[name]}</svg> };
}

const lead = participant("Claude");
const tasks = [
  ["Grok", "采集竞品价格"],
  ["ChatGPT", "核对套餐名称"],
  ["Cursor", "接入年付切换"],
  ["Gemini", "绘制对比图"],
  ["Perplexity", "标注数据来源"],
  ["Mistral", "翻译成德语"],
] as const;

// The first lookup and final translation each occupy two 1.9 s ticks.
const steps = [
  ["qqqqqq", "Claude", "Grok", "把定价页上线工作拆成六项任务", 1],
  ["wqqqqq", "Claude", "Grok", "查一下最接近我们的五家竞品的价格", 2],
  ["wwqqqq", "Claude", "ChatGPT", "按品牌指南核对套餐名称", 1],
  ["dwqqqq", "Grok", "Claude", "已查到 14 个价格，本周有 3 个变动", 1],
  ["dwwqqq", "Claude", "Cursor", "接入月付和年付切换", 1],
  ["ddwqqq", "ChatGPT", "Claude", "名称冲突，API 套餐已使用 Pro", 1],
  ["ddwwqq", "Claude", "Gemini", "画一张我们和竞品的对比图", 1],
  ["dddwqq", "Cursor", "Claude", "切换已接入，42 项测试全部通过", 1],
  ["dddwwq", "Claude", "Perplexity", "为 Grok 查到的每个价格标注来源", 1],
  ["ddddwq", "Gemini", "Claude", "图表已上线，支持浅色和深色", 1],
  ["ddddww", "Claude", "Mistral", "把定稿的页面翻译成德语", 1],
  ["dddddw", "Perplexity", "Claude", "14 个价格均已标注来源", 2],
  ["dddddd", "Mistral", "Claude", "德语页面已就绪，请审核", 3],
] as const;

export function AgentGroupDemo({ preview = false }: { preview?: boolean } = {}) {
  const [expanded, setExpanded] = useState(true);
  const [frame, seek] = useState(preview ? 3 : 0);
  const [paused, pause] = useState(true);
  const [states, from, to, text, ticks] = steps[frame];
  const last = steps.length - 1;
  useEffect(() => {
    if (preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => pause(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [preview]);
  useEffect(() => {
    if (paused || preview) return;
    const timer = window.setTimeout(() => seek((frame + 1) % steps.length), ticks * 1900);
    return () => window.clearTimeout(timer);
  }, [frame, ticks, paused, preview]);
  const controls = <div className="mt-2 flex flex-wrap justify-end gap-3 text-[13px] text-fg-grey-800 [&>button]:cursor-pointer [&>button]:rounded [&>button]:tracking-[0.04em] [&>button:hover]:text-fg-black [&>button:focus-visible]:outline-2">
    {frame === last
      ? <button type="button" onClick={() => { seek(0); pause(false); setExpanded(true); }}>重播</button>
      : <>
        <button type="button" onClick={() => pause(!paused)}>{paused ? "继续" : "暂停"}</button>
        <button type="button" onClick={() => { pause(true); seek(frame + 1); }}>下一步</button>
        <button type="button" onClick={() => { pause(true); seek(last); }}>查看完整记录</button>
      </>}
  </div>;
  const members: AgentGroupMember[] = tasks.map(([name, task], index) => ({
    ...participant(name), id: name, task,
    status: states[index] === "w" ? "working" : states[index] === "d" ? "done" : "queued",
  }));
  return <div inert={preview || undefined} className="relative w-full min-w-0 max-w-[340px]">
    <AgentGroup title="定价页上线" lead={lead} members={members} message={{ from, to, text }}
      expanded={expanded} onExpandedChange={setExpanded} motion={preview ? "none" : undefined} />
    {!preview && <div className="absolute inset-x-0 top-full">{controls}</div>}
  </div>;
}

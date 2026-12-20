"use client";

import { useEffect, useState } from "react";
import { MeteringChart, ModelFit, ModelPull, ModelRouter, type ModelPullProps } from "@aideui/core";

const daily = [1810, 2130, 2710, 2700, 2930, 2090, 2250, 2460, 2530, 1720, 930, 3050, 2780, 1660, 2120, 2240, 1700, 1960, 2430, 2880, 900];
export function MeteringChartDemo() {
  const [tick, advance] = useState(0);
  const [paused, pause] = useState(false);
  const live = tick < 20 && !paused;
  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => advance(n => Math.min(20, n + 1)), 1250);
    return () => clearInterval(timer);
  }, [live]);
  return <div className="w-full min-w-0 max-w-xl">
    <MeteringChart title="API 调用 · 9 月" live={live} days={daily.map((initial, i) => {
      const n = initial + (i === daily.length - 1 ? tick * 50 : 0);
      const chat = Math.floor(n * (.42 + i % 4 * .05)), search = Math.floor(n * .3);
      return { id: String(i), date: (i+1) + " 日", volume: n * .82,
        categories: [{ label: "对话", events: chat }, { label: "检索", events: search }, { label: "工具", events: n-chat-search }] };
    })} />
    <div className="mt-2 flex justify-end gap-3 text-xs text-fg-blue">
      <button type="button" className="cursor-pointer" onClick={() => { if (tick === 20) { advance(0); pause(false); } else pause(!paused); }}>{tick === 20 ? "重播" : live ? "暂停" : "继续"}</button>
      {tick < 20 && <button type="button" className="cursor-pointer" onClick={() => { pause(true); advance(t => Math.min(20,t+1)); }}>下一步</button>}
    </div>
  </div>;
}

export function ModelFitDemo() {
  return <div className="w-full min-w-0 max-w-xl"><ModelFit title="本地工作站 · 示例" total={36} available={28}
    quantizations={["Q4","Q6","Q8","F16"]} initialQuantization="Q8" models={[
      { id: "a", name: "Llama 3.1", requirements: { Q4: 5, Q6: 7, Q8: 9, F16: 17 } },
      { id: "b", name: "Qwen 2.5", requirements: { Q4: 8, Q6: 12, Q8: 16, F16: 30 } },
      { id: "c", name: "Mistral Small", requirements: { Q4: 13, Q6: 19, Q8: 25, F16: 49 } },
      { id: "d", name: "Gemma 2", requirements: { Q4: 15, Q6: 23, Q8: 29, F16: 56 } },
      { id: "e", name: "DeepSeek R1", requirements: { Q4: 18, Q6: 27, Q8: 35, F16: 66 } },
      { id: "f", name: "Llama 3.3", requirements: { Q4: 39, Q6: 56, Q8: 75, F16: 142 } },
    ]} /><p className="mt-2 text-xs text-fg-grey-600">估算仅演示内存比较，未检测本机。竖线表示可用内存。</p></div>;
}

const files = [
  { name: "权重 1/3", size: 1.6e9 }, { name: "权重 2/3", size: 1.6e9 }, { name: "权重 3/3", size: 1.5e9 },
  { name: "分词器", size: 7e6 }, { name: "模板", size: 1800 }, { name: "许可证", size: 11300 },
];
export function ModelPullDemo() {
  const [tick, seek] = useState(1);
  const [failed, fail] = useState(false);
  const [ran, run] = useState(false);
  const [paused, pause] = useState(false);
  const stage: ModelPullProps["stage"] = failed ? "failed" : tick < 12 ? "pull" : tick < 14 ? "verify" : tick < 16 ? "load" : "ready";
  useEffect(() => {
    if (failed || paused || stage === "ready") return;
    const timer = setInterval(() => seek(n => Math.min(16, n+1)), 1000);
    return () => clearInterval(timer);
  }, [failed, paused, stage]);
  const ready = stage === "ready";
  return <div className="w-full min-w-0 max-w-xl">
    <ModelPull title="Qwen 2.5 Coder 7B · 演示" stage={stage} bytesPerSecond={paused ? 0 : 4e8}
      layers={files.map((file,i) => ({ ...file, id: String(i), received: i >= 3 ? file.size : Math.round(file.size * Math.min(1,Math.max(0,(tick-i*2)/8))) }))}
      error="网络中断，已保留下载进度" onRetry={() => { fail(false); pause(false); }} onRun={() => run(true)} />
    <div className="mt-2 flex flex-wrap justify-end gap-3 text-xs text-fg-blue">
      {ran && <span role="status">演示模型已启动</span>}
      {ready && <button type="button" className="cursor-pointer" onClick={() => { seek(0); run(false); pause(false); }}>重播</button>}
      {!ready && !failed && <>
        {stage === "pull" && <button type="button" className="cursor-pointer" onClick={() => fail(true)}>模拟中断</button>}
        <button type="button" className="cursor-pointer" onClick={() => pause(!paused)}>{paused ? "继续" : "暂停"}</button>
        <button type="button" className="cursor-pointer" onClick={() => { pause(true); seek(stage === "pull" ? 12 : stage === "verify" ? 14 : 16); }}>下一阶段</button>
      </>}
    </div>
  </div>;
}

export function ModelRouterDemo() {
  const [config, save] = useState("");
  return <div className="w-full min-w-0 max-w-lg">
    <ModelRouter title="模型路由 · 演示环境" initialPolicy="balanced" initialFallback="grok" routes={[
      { id: "opus", name: "Claude Opus", price: .0126, p95: 2160 },
      { id: "gpt", name: "GPT", price: .0048, p95: 1340 },
      { id: "flash", name: "Gemini Flash", price: .0007, p95: 640 },
      { id: "grok", name: "Grok Fast", price: .0019, p95: 1090 },
    ]} policies={[
      { id: "cost", label: "成本", weights: { opus: 5, gpt: 15, flash: 60, grok: 20 } },
      { id: "balanced", label: "均衡", weights: { opus: 17, gpt: 42, flash: 27, grok: 14 } },
      { id: "quality", label: "质量", weights: { opus: 60, gpt: 30, flash: 5, grok: 5 } },
    ]} onDeploy={async ({ policy, fallback }) => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      save(({ cost: "成本", balanced: "均衡", quality: "质量" }[policy]) + " · " + ({ opus: "Claude Opus", gpt: "GPT", flash: "Gemini Flash", grok: "Grok Fast" }[fallback]));
    }} />
    <p className="mt-2 text-xs text-fg-grey-600">仅模拟部署，价格为示例。{config && "上次策略与回退模型为 " + config}</p>
  </div>;
}

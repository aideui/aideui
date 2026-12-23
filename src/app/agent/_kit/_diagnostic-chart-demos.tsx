"use client";

import { useReplay } from "./_use-replay";
import { useEffect, useState } from "react";
import { FallbackChain, InferenceTrace, JudgeBracket, LatencyRange, type JudgeVerdict } from "@aideui/core";
import { ModelMark } from "./_model-mark";

const models = [
  { model: "Claude Opus 5.5", provider: "AWS Bedrock", reason: "限流 · 429" },
  { model: "GPT-6", provider: "Azure OpenAI", reason: "请求超时" },
  { model: "Gemini 3.8 Pro", provider: "Google Vertex", reason: "服务不可用" },
  { model: "Grok 4", provider: "xAI", reason: "网关超时" },
];

export function FallbackChainDemo({ preview = false }: { preview?: boolean } = {}) {
  const [fail, change] = useState(false);
  const [loop, setLoop] = useState(true);
  const { frame, finished, replay, controls, held } = useReplay(preview ? 0 : fail ? 105 : 93, 100);
  useEffect(() => {
    if (!finished || !loop || held || preview) return;
    const timer = setTimeout(replay, 4000);
    return () => clearTimeout(timer);
  }, [finished, held, loop, preview, replay]);
  const elapsed = preview ? 940 : (frame - 8) * 100;
  return <div inert={preview} className={preview ? "w-[740px] [&_*]:animate-none! [&_*]:transition-none!" : "w-full min-w-0 max-w-[740px] [&_button]:focus-visible:outline-2"} onClickCapture={() => setLoop(false)}>
    <FallbackChain durationScaleMs={5000} key={fail ? "exhausted" : "answered"} motion={preview || held ? "none" : "auto"} route="openrouter/auto" request="提炼这条工单的主要问题和下一步操作。用户反馈更新客户端后无法登录。" title="归纳支持工单" attempts={models.map((item, i) => {
      const start = [0,1600,6600,8500][i];
      const total = [1600,5000,1900,1200][i];
      const duration = Math.min(total, Math.max(0, elapsed - start));
      const progress = duration / total;
      return { ...item, id: item.model, icon: <ModelMark index={i}/>, progress,
        status: duration === total ? !fail && i === 2 ? "success" : "failed" : elapsed >= start && (preview || !finished) ? "running" : "pending",
        cost: [0,.0006,.0021,.0003][i] * progress, duration };
    })} collapseResponse responseTokens={412} response="用户更新后无法登录，需要检查会话过期设置。" />
    {!preview && <div className="flex flex-wrap items-end justify-between gap-2 [&_button]:tracking-[.04em] [&_button]:hover:text-foreground">
      <button type="button" className="cursor-pointer text-[13px] text-fg-grey-800" onClick={() => { change(!fail); replay(); }}>{fail ? "模拟成功" : "模拟全部失败"}</button>{controls}
    </div>}
  </div>;
}

export function InferenceTraceDemo({ preview = false }: { preview?: boolean } = {}) {
  const { frame, finished, controls, held } = useReplay(preview ? 0 : 113, 50, 0, undefined, true);
  const elapsed = finished ? 5630 : frame * 50;
  const tokens = elapsed < 1190 ? 0 : 1 + Math.floor((Math.min(elapsed,5600)-1190)*.0423);
  return <div inert={preview} className={preview ? "w-[580px] [&_*]:animate-none! [&_*]:transition-none!" : "relative w-full min-w-0 max-w-[580px]"}>
    <InferenceTrace title="Llama 3.1 8B" subtitle="Q4_K_M · MacBook Pro M3 Max"
      icon={<svg className="text-fg-blue-500 dark:text-fg-blue-400" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <path d="M9 9C7.4 6.1 6.2 4.7 4.8 4.7 2.7 4.7 1.3 8.3 1.8 11.2 2.2 13.9 4.4 14.2 6 12.1L10.5 6.1C13.2 2.8 15.8 6.2 16.2 10.1 16.7 14.5 13.6 14 12.3 12.3L7.7 7" />
      </svg>}
      motion={preview || held ? "none" : "auto"} elapsed={elapsed} finished={finished} duration={6000} firstToken={1190} tokens={tokens}
      tokensPerSecond={42.3 + .8 * Math.sin(elapsed / 400)}
      stages={[
        { id:"a", kind:"load", start:0, end:820, detail:"4.9 GB" },
        { id:"b", kind:"tokenize", start:820, end:842, detail:"1,240 tokens" },
        { id:"c", kind:"prefill", start:842, end:1190, detail:"1,240 tokens" },
        { id:"d", kind:"cache", start:842, end:5600, detail:"1.4 GB" },
        { id:"e", kind:"decode", start:1190, end:5600, detail:tokens+" tokens" },
        { id:"f", kind:"stream", start:1215, end:5630, detail:"至客户端" },
      ]} />
    {!preview && <div className="absolute top-full right-0 max-w-full [&_button]:rounded [&_button]:tracking-[.04em] [&_button]:hover:text-foreground [&_button]:focus-visible:outline-2">{controls}</div>}
  </div>;
}

const answers = [
  ["幂等键", "每次结账只生成一个幂等键。重试时 Stripe 返回首次扣款的结果，不重复发起扣款。\nstripe.paymentIntents.create(params, { idempotencyKey: checkout.id })"],
  ["重试保护", "首次请求仍在处理时复用原请求。\nif (pending.has(checkout.id)) return pending.get(checkout.id)\n未通过：回调早于客户端重试到达。"],
  ["行锁", "更新订单时锁定支付记录，同一笔订单只能串行处理。\nSELECT * FROM orders WHERE id = ? FOR UPDATE"],
  ["禁用重试", "发生超时后不再重试，把订单交给客服手动核对。\n未通过：暂时性网络故障后无法自动恢复。"],
  ["回调去重", "记录已经处理的 Stripe 事件，收到重复回调时不再次履约。\nif (await seen(event.id)) return 200"],
  ["状态机", "订单进入扣款中状态后，只允许转为成功或失败。\n限制：状态更新必须是原子操作。"],
  ["按钮防抖", "提交订单后禁用支付按钮，防止用户重复点击。\n未通过：无法拦截服务端自动重试。"],
  ["事后退款", "每晚检查重复扣款，自动退回第二笔款项。\n客户在次日早晨前仍会看到两笔扣款。"],
].map(([name, answer], i) => {
  const model = ["Sonnet","GPT-5","Gemini","Grok"][i % 4];
  const changes = ["+18 −4","+9 −1","+12 −3","+2 −9","+24 −3","+21 −6","+6 −1","+38 −0"];
  return { id: String(i), name, answer, icon:<ModelMark index={i % 4}/>,
    meta:model+" · "+changes[i]+" · "+[3,1,2,1,2,3,1,2][i]+" 个文件 · "+[42,41,42,39,42,42,38,42][i]+"/42 项测试" };
});
const verdicts: JudgeVerdict[] = [
  { round: 0, match: 0, scores: [9.1,6.2], judge: "Claude Opus 评审", winner: "0", reason: "同一请求标识也能覆盖同时到达的重试。" },
  { round: 0, match: 1, scores: [8.3,4.1], judge: "Claude Opus 评审", winner: "2", reason: "保留自动恢复机会。" },
  { round: 0, match: 2, scores: [8.7,7.2], judge: "Claude Opus 评审", winner: "4", reason: "回调去重能直接消除重复通知造成的二次处理。" },
  { round: 0, match: 3, scores: [3.8,5.1], judge: "Claude Opus 评审", winner: "7", reason: "退款可以补救由后台重试引起的重复扣款。" },
  { round: 1, match: 0, scores: [9.2,8.0], judge: "Claude Opus 评审", winner: "0", reason: "可跨服务识别同一次操作。" },
  { round: 1, match: 1, scores: [8.8,4.6], judge: "Claude Opus 评审", winner: "4", reason: "主动拦截重复事件可以避免事后补偿。" },
  { round: 2, match: 0, scores: [9.4,8.6], judge: "Claude Opus 评审", winner: "0", reason: "幂等键可以在发起第二笔扣款之前阻止重复收费。回调去重只能避免重复履约，无法阻止已经发生的第二笔扣款。" },
];
export function JudgeBracketDemo({ preview = false }: { preview?: boolean } = {}) {
  const [replayId, setReplayId] = useState(0);
  const [adopted, setAdopted] = useState("");
  const [started, start] = useState(false);
  const { frame, controls, held } = useReplay(preview ? 0 : verdicts.length, started ? 2000 : 4000, 0, () => {
    setReplayId(id => id + 1);
    setAdopted("");
    start(false);
  });
  useEffect(() => {
    if (preview || held || started) return;
    const timer = setTimeout(() => start(true), 2000);
    return () => clearTimeout(timer);
  }, [preview, held, started]);
  return <div inert={preview || undefined} className={preview ? "w-[680px] [&_*]:animate-none! [&_*]:transition-none!" : "relative mx-auto w-full min-w-0 max-w-[680px]"}>
    <JudgeBracket key={replayId} title={<><span className="tracking-[.04em]">评审</span> <span className="ml-1 font-normal text-fg-grey-700">修复支付重试导致的重复扣款</span></>}
      judging={!preview && started && !held && frame < verdicts.length ? "Claude Opus" : undefined}
      answers={answers} verdicts={preview ? verdicts : verdicts.slice(0, frame)} onUse={answer => setAdopted(answer.name)} />
    {adopted && <p role="status" className="mt-2 text-xs leading-[18px] text-fg-grey-700">已采用{adopted}，仅保留在本次演示中。</p>}
    {!preview && <div className="absolute top-full right-0 max-w-full [&_button]:rounded [&_button]:tracking-[.04em] [&_button]:hover:text-foreground [&_button]:focus-visible:outline-2">{controls}</div>}
  </div>;
}

const hours = [
  [781,2126], [644,1826], [721,1751], [733,1932], [692,1773], [760,2206],
  [971,2419], [1086,2705], [1174,3180], [1140,3176], [1129,3159], [1059,4300],
  [1011,2776], [859,2146], [737,1978], [662,2042], [753,1981], [654,1652],
  [638,1714], [700,1800], [800,1800], [700,1900], [800,1700], [600,1900],
  [600,1600], [800,1800],
].map(([p50,p95],i) => ({
  id: String(i), hour: String((i+4)%24).padStart(2,"0") + ":00", p50, p95,
}));
export function LatencyRangeDemo({ preview = false }: { preview?: boolean } = {}) {
  const { frame, controls } = useReplay(preview ? 0 : hours.length - 16, 2600);
  const [details, show] = useState(false);
  const visible = hours.slice(frame,16 + frame);
  const target = 2500;
  return <div inert={preview || undefined} className={preview ? "w-full min-w-0 max-w-[500px] [&_*]:animate-none! [&_*]:transition-none!" : "relative w-full min-w-0 max-w-[500px]"}>
    <LatencyRange title="支持助手延迟" target={target} samples={visible} motion={preview ? "none" : "auto"} expanded={details} onOpen={() => show(!details)} />
    {details && <div className="mt-2 rounded-lg border border-fg-grey-200 p-3 text-[13px]">
      <p role="status" className="leading-[18px]">最近 16 小时中有 {visible.filter(s => s.p95 > target).length} 小时的 P95 超过 2.5 秒。</p>
      <div role="region" aria-label="每小时响应延迟" tabIndex={0} className="mt-2 max-h-44 overflow-auto overscroll-contain rounded-md focus-visible:outline-accent focus-visible:-outline-offset-2">
        <table aria-label="延迟明细" className="w-full min-w-[276px] text-right tabular-nums [&_th]:whitespace-nowrap [&_th]:px-1 [&_td]:px-1">
          <thead className="sticky top-0 bg-background [&_th]:py-1 [&_th]:font-medium"><tr><th scope="col" className="text-left tracking-[0.04em]">时段</th><th scope="col">P50（毫秒）</th><th scope="col">P95（毫秒）</th></tr></thead>
          <tbody>{visible.map(s=><tr key={s.id} className="border-t border-fg-grey-100"><th scope="row" className="py-1 text-left font-normal">{s.hour}</th><td>{s.p50}</td><td className={s.p95>target?"text-fg-red":undefined}>{s.p95}</td></tr>)}</tbody>
        </table>
      </div>
    </div>}
    {!preview && <div className={details ? "[&_button]:tracking-[0.04em] [&_button]:hover:text-foreground" : "absolute inset-x-0 top-full [&_button]:tracking-[0.04em] [&_button]:hover:text-foreground"}>{controls}</div>}
  </div>;
}

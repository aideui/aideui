"use client";

import { ModelMark } from "./_model-mark";
import { useReplay } from "./_use-replay";
import { useEffect, useRef, useState } from "react";
import { AltArrowDownLinear, PlusLinear, ShieldCheckBold } from "@aideui/core/icons";
import { ReasoningSummary, ResponseStream, RunControls, type RunControlsProps, type QueuedPrompt, type RunStatus } from "@aideui/core";

const modelIcons = {
  "Claude Opus 5.5": <ModelMark index={0} monochrome />,
  "Grok 5": <ModelMark index={3} monochrome />,
  "GPT-5.5": <ModelMark index={1} monochrome />,
};
const orders = { title: "订单列表", domain: "订单中心" };
const tickets = { title: "客服工单", domain: "客服中心" };
export function ReasoningSummaryDemo({ preview = false }: { preview?: boolean } = {}) {
  const steps = [
    { id: "orders", label: "查找月度订单", category: "检索", model: "Claude Opus 5.5", durationMs: 1800, sources: [orders, { title: "商品尺码表", domain: "商品中心" }] },
    { id: "tickets", label: "查找退款原因", category: "检索", model: "Claude Opus 5.5", durationMs: 1500, sources: [tickets, { title: "退货明细", domain: "售后中心" }] },
    { id: "group", label: "汇总尺码问题", category: "分析", model: "Grok 5", durationMs: 2200, sources: [orders, tickets] },
    { id: "draft", label: "起草摘要", category: "写作", model: "GPT-5.5", durationMs: 1600 },
    { id: "verify", label: "对照原始订单核验结论", category: "核验", model: "GPT-5.5", durationMs: 2600, sources: [orders] },
    { id: "confirm", label: "核对工单中的占比", category: "核验", model: "GPT-5.5", durationMs: 1100, sources: [tickets] },
  ];
  const total = steps.reduce((sum,step) => sum + step.durationMs,0);
  const { frame, controls } = useReplay(total / 100, 100, preview ? total / 100 : 0);
  let elapsed = frame * 100;
  const visible = steps.map(step => {
    const durationMs = Math.min(step.durationMs, Math.max(0,elapsed));
    elapsed -= step.durationMs;
    return { ...step, durationMs };
  });
  return <div className="w-full max-w-[420px]"><ReasoningSummary steps={visible} plannedMs={total} modelIcons={modelIcons} />{!preview && controls}</div>;
}

type Turn = { question: string; text: string };
const question = "如何降低下个月的退款率？";
const answer = "先检查退款率较高的两款外套。上月退款记录中，尺码不符占 41%。建议先补充肩宽、胸围和衣长数据，再展示不同身高的试穿效果。上线两周后，对比新旧版本的退款率和客服咨询量，确认改善幅度。";
const split = (text: string) => Array.from(new Intl.Segmenter("zh", { granularity: "word" }).segment(text), part => part.segment);

const runQuestion = "下个月怎样降低两款外套的退款率？请结合上月的退货记录，给出具体的改进建议。";
const initialQueue = [{ id: "sample", text: "再列出需要补拍试穿照的商品" }];

function RunControlsPanel({ turn, history, queue, onRemove, ...props }: RunControlsProps & {
  turn: Turn; history: Turn[]; queue: QueuedPrompt[]; onRemove: (id: string) => void;
}) {
  const [permission, setPermission] = useState("ask");
  const log = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  useEffect(() => {
    const el = log.current;
    if (el && follow.current) el.scrollTop = el.scrollHeight;
  }, [history, turn, queue, props.status]);
  const running = props.status === "running";
  const preview = props.motion === "none";
  useEffect(() => {
    const el = log.current;
    if (!el || !running || preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pixels = Array.from(el.querySelectorAll<HTMLElement>("[data-pixel]"));
    const caret = el.querySelector<HTMLElement>("[data-caret]");
    const animations: Animation[] = [];
    function sync() {
      animations.splice(0).forEach(animation => animation.cancel());
      if (media.matches) return;
      for (const [index, target] of pixels.entries()) {
        animations.push(target.animate([{opacity:1, easing:"ease-in-out"}, {opacity:.2, easing:"ease-in-out"}, {opacity:1}], {
          delay: (Math.floor(index / 3) + index % 3) * 120, duration: 1200, iterations: Infinity, fill: "both",
        }));
      }
      if (caret) animations.push(caret.animate([{opacity:1, easing:"ease-in-out"}, {opacity:.25, easing:"ease-in-out"}, {opacity:1}], {duration:1000,iterations:Infinity}));
    }
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      animations.forEach(animation => animation.cancel());
    };
  }, [running, preview, history.length]);
  return <section aria-label="运行控制" tabIndex={0} onKeyDown={event => {
    if (running && event.key === "Escape" && event.keyCode !== 229 && !event.repeat && !event.nativeEvent.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      props.onStop?.();
    }
  }} inert={preview || undefined} data-motion={props.motion}
    className="forge-surface-card @container flex h-[390px] w-full min-w-0 max-w-[520px] flex-col rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200 [overflow-wrap:anywhere]">
    <div ref={log} tabIndex={0} role="region" aria-label="对话记录"
      onScroll={({ currentTarget: el }) => { follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 20; }}
      className="min-h-[124px] flex-1 overflow-y-auto rounded-t-[10px] px-4 pt-3 pb-0.5 @min-[400px]:pt-[22px] focus-visible:outline-2 focus-visible:-outline-offset-2">
      {history.map((item, index) => <div key={index} className="mb-4 space-y-1 border-b border-fg-grey-200 pb-4">
        <p className="font-medium">{item.question}</p><p className="whitespace-pre-wrap">{item.text}</p>
      </div>)}
      <div key={history.length} className="motion-safe:animate-[forge-review-in_420ms_cubic-bezier(.22,1,.36,1)]">
        <p className="ml-auto w-fit max-w-[82%] rounded-[14px] rounded-br bg-fg-grey-100 px-3 py-[7px] whitespace-pre-wrap ring-1 ring-inset ring-fg-grey-200">{turn.question}</p>
        <article className="mt-3.5">
          <header className="flex h-5 items-center gap-2 text-xs leading-[18px]">
            <span aria-hidden className="grid size-4 shrink-0 grid-cols-3 gap-[1.5px]">
              {Array.from({ length:9 }, (_,i) => <i key={i} data-pixel="" className="rounded-[1px] bg-foreground" />)}
            </span>
            <strong className="font-medium tracking-[0.04em]">售后助手</strong>
            {running && <span className="tracking-[0.04em] text-fg-grey-700">正在撰写</span>}
          </header>
          <p className="mt-1.5 min-h-[60px] pl-6 whitespace-pre-wrap @min-[400px]:min-h-24">{turn.text}{running && <span data-caret="" aria-hidden className="ml-1 inline-block h-3.5 w-[7px] rounded-[2px] bg-foreground align-middle" />}</p>
        </article>
        {running && <p className="mt-2.5 flex min-h-7 items-center gap-1 pl-6 text-xs leading-[18px] text-fg-grey-700 motion-safe:animate-[forge-tabs-content-in_240ms_ease]"><kbd className="rounded border border-fg-grey-200 bg-fg-grey-50 px-1 font-sans leading-4">Esc</kbd> 停止</p>}
      </div>
    </div>
    <div className="max-h-[266px] shrink-0 overflow-y-auto rounded-[10px] bg-fg-grey-100">
      {queue.length > 0 && <ol aria-label="排队中的消息" className="max-h-24 overflow-y-auto px-2 pt-1.5">
        {queue.map((item, index) => <li key={item.id} className="flex h-[30px] items-center gap-2 pr-0.5 pl-2 motion-safe:animate-[forge-review-in_360ms_cubic-bezier(.22,1,.36,1)]">
          <svg aria-hidden viewBox="0 0 16 16" className="size-3.5 shrink-0 text-fg-grey-700" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.4"><path d="M3 4h10M3 8h7M3 12h10" /></svg>
          <span title={item.text} className="min-w-0 flex-1 truncate">{item.text}</span>
          <span className="shrink-0 text-xs leading-[18px] text-fg-grey-700">{index === 0 ? "下一问" : index + 1}</span>
          <button type="button" className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md text-fg-grey-700 hover:bg-fg-grey-200 hover:text-fg-black motion-safe:transition-colors motion-safe:duration-[160ms]" aria-label={`移除 ${item.text}`} onClick={() => onRemove(item.id)}><PlusLinear size={14} className="rotate-45" /></button>
        </li>)}
      </ol>}
      <RunControls {...props} multiline className="bg-transparent outline-none data-[status=running]:[&_[data-slot=run-status]]:sr-only"
        modeExtra={<label className="relative flex h-7 items-center gap-1.5 rounded-[7px] px-2 text-[13px] text-fg-grey-700 hover:bg-fg-grey-200 focus-within:ring-1 focus-within:ring-foreground">
          <ShieldCheckBold size={14} />
          <select aria-label="执行权限" onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }} disabled={!running} value={permission} onChange={event => setPermission(event.target.value)} className="cursor-pointer appearance-none bg-background pr-4 tracking-[0.04em] text-fg-grey-700 outline-none">
            <option value="ask">操作前询问</option><option value="read">仅可读取</option>
          </select>
          <AltArrowDownLinear size={12} className="pointer-events-none absolute right-2" />
        </label>} />
    </div>
  </section>;
}

function StreamDemo({ modes = false }: { modes?: boolean }) {
  const [turn, setTurn] = useState<Turn>({ question: modes ? runQuestion : question, text: "" });
  const [history, setHistory] = useState<Turn[]>([]);
  const [pending, setPending] = useState(() => split(answer));
  const [queue, setQueue] = useState<QueuedPrompt[]>(modes ? initialQueue : []);
  const [status, setStatus] = useState<RunStatus>("running");
  const [mode, setMode] = useState<"chat" | "act">(modes ? "act" : "chat");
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

  const remove = (id: string) => setQueue(items => items.filter(item => item.id !== id));
  const controls: RunControlsProps = {
    status, mode, onModeChange: modes ? setMode : undefined,
    activity: mode === "chat" ? "正在回答" : "正在拟定操作",
    onStop: () => setStatus("stopped"), onResume: () => setStatus("running"),
    onRetry: () => setStatus("running"), onDismiss: () => setDismissed(true),
    onQueue: text => {
      const item = { id: String(++serial.current), text };
      setQueue(items => [...items, item]);
    },
    onSteer: note => {
      setTurn(current => ({ ...current, text: current.text + `\n\n按“${note}”调整。\n` }));
      setPending(split("优先处理尺码问题，补齐商品页的实测数据，两周后复查退款率。"));
    },
  };
  const demoAction = "cursor-pointer rounded-md px-2 py-1 text-[13px] text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black";
  return <div className="flex w-full max-w-[520px] flex-col gap-2">
    {!modes && history.map((item, i) => <div key={i} className="space-y-1 rounded-xl bg-fg-grey-50 p-3 text-sm leading-6 [overflow-wrap:anywhere]">
      <p className="font-medium">{item.question}</p><p>{item.text}</p>
    </div>)}
    {!dismissed && (modes
      ? <RunControlsPanel {...controls} turn={turn} history={history} queue={queue} onRemove={remove}
          progress={100 * turn.text.length / Math.max(1, turn.text.length + pending.join("").length)} />
      : <ResponseStream {...controls} question={turn.question} text={turn.text} queue={queue} onRemove={remove} />)}
    <div className="flex flex-wrap items-center justify-end gap-2">
      {!dismissed && status === "running" && <button type="button" className={demoAction} onClick={() => setStatus("failed")}>模拟断线</button>}
      {dismissed && <button type="button" className={demoAction} onClick={() => setDismissed(false)}>恢复视图</button>}
      {(dismissed || status === "done") && <button type="button" className={demoAction} onClick={() => {
        setDismissed(false);
        setTurn({ question: modes ? runQuestion : question, text: "" });
        setHistory([]);
        setPending(split(answer));
        setQueue(modes ? initialQueue : []);
        setMode(modes ? "act" : "chat");
        setStatus("running");
      }}>重新演示</button>}
    </div>
  </div>;
}

export function ResponseStreamDemo({ preview = false }: { preview?: boolean } = {}) {
  const [stopped, setStopped] = useState(false);
  if (!preview) return <StreamDemo />;
  return <ResponseStream question={question} text="先检查退款率较高的两款外套。上月退款记录中，尺码不符占 41%。"
    motion="none" status={stopped ? "stopped" : "running"} onStop={() => setStopped(true)} onResume={() => setStopped(false)} />;
}
export function RunControlsDemo({ preview = false }: { preview?: boolean } = {}) {
  if (!preview) return <StreamDemo modes />;
  return <RunControlsPanel motion="none" status="running" mode="act" progress={37}
    turn={{ question: runQuestion, text: answer.slice(0, 36) }} history={[]} queue={initialQueue}
    onRemove={() => {}} onModeChange={() => {}} onStop={() => {}} onSteer={() => {}} onQueue={() => {}} />;
}

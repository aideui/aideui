"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, Button, CommentThread, CommentsPanel, ComputerUse, ContextRelay, type DiscussionComment, type RelayTask } from "@aideui/core";

function useCommentVisibility() {
  const [open, setOpen] = useState(true);
  const root = useRef<HTMLDivElement>(null);
  const interacted = useRef(false);
  useEffect(() => {
    if (!interacted.current) return;
    root.current?.querySelector<HTMLElement>(open ? "input" : "button")?.focus({ preventScroll: true });
  }, [open]);
  return { open, root, setOpen(value: boolean) { interacted.current = true; setOpen(value); } };
}

export function CommentThreadDemo({ preview = false }: { preview?: boolean } = {}) {
  const { open, root, setOpen } = useCommentVisibility();
  const [comments, setComments] = useState<DiscussionComment[]>([
    { id: "request", author: "林悦", avatar: <Avatar src="/images/blocks/people/lin-yue.jpg" size="xs" initials="林" />, time: "3 分钟前", text: "/edit 请把定价页里所有面向用户的“客户”统一改成“会员”，保留原有排版。" },
    { id: "result", author: "Atlas", assistant: true, time: "1 分钟前", text: "修改完成", details: "已替换 3 个区块中的 12 处称呼\n保留“客户支持”的原有名称\n合同和法律声明未改动" },
  ]);
  const serial = useRef(0);
  const [pending, setPending] = useState<DiscussionComment[]>([]);
  const next = pending[0];
  useEffect(() => {
    if (!next) return;
    const timer = setTimeout(() => {
      setComments(items => [...items, next]);
      setPending(items => items.slice(1));
    }, 1600);
    return () => clearTimeout(timer);
  }, [next]);
  return <div ref={root} inert={preview || undefined} className="mx-auto w-full max-w-[420px]">{open ? <CommentThread motion={preview ? "none" : "auto"} thinking={!!next} comments={comments} onClose={() => setOpen(false)} onReply={(text, mentioned) => {
    const id = String(++serial.current);
    setComments(items => [...items, { id, text, author: "我", time: "刚刚" }]);
    if (mentioned) setPending(items => [...items, { id: id + "-reply", author: "Atlas", time: "刚刚", assistant: true,
      text: text.includes("合同") ? "合同原文保持不变。" : "已同步更新定价页的页面描述，保留了“客户支持”的原有名称。" }]);
  }} /> : <Button size="sm" color="black" className="tracking-[0.04em]" onClick={() => setOpen(true)}>打开评论</Button>}</div>;
}

export function CommentsPanelDemo({ preview = false }: { preview?: boolean } = {}) {
  const { open, root, setOpen } = useCommentVisibility();
  const [applied, setApplied] = useState<{ id: string; instruction: string }[]>([]);
  const serial = useRef(0);
  const [items, setItems] = useState<DiscussionComment[]>([
    { id: "title", author: "林悦", avatar: <Avatar size="xs" src="/images/blocks/people/lin-yue.jpg" initials="林" />,
      time: "3 分钟前", text: "/edit 请检查定价页的所有对外文案，把「客户」统一改为「会员」。" },
    { id: "question", author: "周元", avatar: <Avatar size="xs" src="/images/blocks/people/zhou-yuan.jpg" initials="周" />,
      time: "6 分钟前", text: "目前只有价格表写了新品折扣，首屏标题下也要加上折扣信息吗？" },
    { id: "mobile", author: "蒋雨桐", avatar: <Avatar size="xs" src="/images/blocks/people/jiang-yutong.jpg" initials="蒋" />,
      time: "12 分钟前", text: "新版插画在手机上看起来很清晰。" },
    { id: "faq", author: "顾承泽", avatar: <Avatar size="xs" src="/images/blocks/people/gu-chengze.jpg" initials="顾" />,
      time: "19 分钟前", text: "/edit 常见问题的每条回答缩短到两句话。" },
    { id: "deadline", author: "沈清和", avatar: <Avatar size="xs" src="/images/blocks/people/shen-qinghe.jpg" initials="沈" />,
      time: "27 分钟前", text: "周五前能上线吗？" },
  ]);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const active = timers.current;
    return () => active.forEach(timer => clearTimeout(timer));
  }, []);
  return <div ref={root} inert={preview || undefined} className={preview
    ? "mx-auto w-full min-w-0 max-w-[400px] [&_*]:animate-none! [&_*]:transition-none!"
    : "mx-auto flex w-full min-w-0 max-w-[400px] flex-col items-center gap-2"}>
    {open ? <CommentsPanel comments={items} onClose={() => setOpen(false)} onComment={text => {
      const id = String(++serial.current);
      setItems(previous => [{ id, text, author: "我", time: "刚刚" }, ...previous]);
    }} onResolve={(id, resolved) => setItems(previous => previous.map(item => item.id === id ? { ...item, resolved } : item))}
      onRunEdit={(id, instruction) => {
        setItems(previous => previous.map(item => item.id === id ? { ...item, editState: "running" } : item));
        const timer = setTimeout(() => {
          timers.current.delete(timer);
          setApplied(previous => [...previous, { id, instruction }]);
          setItems(previous => previous.map(item => item.id === id ? { ...item, editState: "applied" } : item));
        }, 850);
        timers.current.add(timer);
      }} onUndoEdit={id => {
        setApplied(previous => previous.filter(item => item.id !== id));
        setItems(previous => previous.map(item => item.id === id ? { ...item, editState: undefined } : item));
      }} /> : <Button size="sm" onClick={() => setOpen(true)}>打开评论面板</Button>}
    <p role="status" className="sr-only">{applied.length > 0 && "示例已应用的修改：" + applied.map(item => item.instruction).join("、")}</p>
  </div>;
}

const form = [
  { id: "name", label: "工作区名称", action: "填写名称", example: "经营分析组" },
  { id: "team", label: "负责团队", action: "填写团队", example: "运营部" },
  { id: "region", label: "服务区域", action: "填写区域", example: "华东" },
  { id: "report", label: "默认报表", action: "选择报表", example: "月度经营报告" },
];

const steps = [
  { id: "open", label: "打开设置", action: "打开设置页 · app.lumen.ai/setup", example: "" },
  ...form,
  { id: "confirm", label: "确认", action: "确认工作区配置", example: "" },
];

export function ComputerUsePreview() {
  return <div inert className="w-[600px] [&_*]:animate-none! [&_*]:transition-none!"><BrowserSetup preview /></div>;
}

export function ComputerUseDemo() {
  return <BrowserSetup />;
}

const prompts = [
  ["工作区叫什么名字？", "团队成员会在导航栏看到这个名称。"],
  ["由哪个团队负责？", "工作区的设置变更将通知这个团队。"],
  ["主要服务哪个区域？", "我们会优先展示这个区域的数据。"],
  ["打开工作区时显示哪份报表？", "以后可以在工作区设置中更改。"],
];

function BrowserSetup({ preview = false }: { preview?: boolean }) {
  const [manual, setManual] = useState(false);
  const [current, setCurrent] = useState(preview ? 1 : 0);
  const [typed, setTyped] = useState(preview ? form[0].example.length : 0);
  const [values, setValues] = useState<Record<string, string>>({});
  const done = current === steps.length;
  const opening = !manual && current === 0;
  const save = (id: string, value: string) => setValues(prev => ({ ...prev, [id]: value }));
  useEffect(() => {
    if (preview || manual || done) return;
    const field = steps[current];
    const timers: number[] = [];
    const filled = !!values[field.id]?.trim();
    if (!filled && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      Array.from(field.example).forEach((_, i) => {
        timers.push(window.setTimeout(() => setTyped(i + 1), 820 + i * 155));
      });
    } else if (!filled && field.example) {
      timers.push(window.setTimeout(() => setTyped(field.example.length), 0));
    }
    timers.push(window.setTimeout(() => {
      if (field.example && !filled) save(field.id, field.example);
      setTyped(0);
      setCurrent(current + 1);
    }, filled ? 360 : current === 0 ? 1600 : 2800));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [preview, manual, current, done, values]);
  const step = steps[current];
  const review = manual || done || current === steps.length - 1;
  const prompt = prompts[Math.max(0, current - 1)];
  const text = step && (values[step.id]?.trim() || step.example.slice(0, typed));
  const next = !!text && text.length === step.example.length;
  return <ComputerUse title="浏览器助手" model={<><span className="text-fg-yellow-700">✳</span> Opus 5.5</>}
    location="app.lumen.ai/setup" current={current} manual={manual}
    cursor={{ x: opening ? 84 : review ? 35 : next && !preview ? 49 : 12, y: opening ? 8 : review ? 76 : 56, click: preview ? undefined : current * 2 + Number(next) }}
    fields={steps.map(field => ({ ...field, action: field.action + (field.example ? " · " + field.example : ""), value: values[field.id] ?? "" }))}
    onManualChange={nextManual => {
      if (!nextManual) {
        const open = form.findIndex(f => !values[f.id]?.trim());
        setCurrent(open < 0 ? steps.length - 1 : open + 1);
      }
      setTyped(0);
      setManual(nextManual);
    }} onChange={save}>
    <div className="flex h-full text-[11px] leading-4 motion-safe:animate-[forge-ledger-fade_300ms_ease-out]">
      <div className="grid min-w-0 flex-1 grid-cols-1 place-items-center overflow-y-auto px-4 py-2">
        {review ? <div className="w-full min-w-0 max-w-[280px] space-y-1.5">
          <strong className="block text-center text-[13px] font-medium tracking-[.04em]">{done ? "工作区设置完成" : "工作区设置"}</strong>
          {form.map(f => <label key={f.id} className="flex items-center gap-2">
            <span className="w-16 shrink-0 tracking-[.04em] text-fg-grey-700">{f.label}</span>
            <input readOnly={!manual} className="h-6 min-w-0 flex-1 rounded border border-fg-grey-200 px-2 text-xs focus-visible:outline-2" value={values[f.id] ?? ""} onChange={e => save(f.id, e.target.value)} />
          </label>)}
          {done && <div className="text-center"><Button size="sm" onClick={() => { setValues({}); setCurrent(0); }}>重新填写</Button></div>}
        </div> : <div key={opening ? form[0].id : step.id} className="w-full max-w-[262px] pb-[23px] text-center motion-safe:animate-[forge-comment-in_320ms_ease-out_both]">
          <div className="mb-3 flex justify-center gap-0.5">{form.map(f => <i key={f.id} className={f.id === (opening ? form[0].id : step.id) ? "h-0.5 w-2 bg-foreground" : "h-0.5 w-2 bg-fg-grey-200"} />)}</div>
          <p className="text-sm font-medium [text-wrap:balance]">{prompt[0]}</p>
          <p className="mt-0.5 mb-3 text-xs leading-[18px] text-fg-grey-700">{prompt[1]}</p>
          <div className="relative isolate">
            <span aria-hidden className="pointer-events-none absolute -inset-x-3.5 -inset-y-2 -z-10 rounded-xl bg-linear-to-r from-fg-blue-500/15 via-fg-violet-500/10 to-fg-red-500/10 blur-md motion-safe:animate-[forge-skeleton-pulse_1.4s_ease-in-out_infinite]" />
            <div className="flex h-[26px] items-center gap-1 rounded-lg bg-background pr-1 pl-2 text-left ring-1 ring-fg-grey-200">
              <span className="min-w-0 flex-1 truncate">{text || <span className="text-fg-grey-600">{opening ? form[0].example : step.example}</span>}{!opening && !next && <i className="ml-0.5 inline-block h-2.5 w-px bg-foreground motion-safe:animate-pulse" />}</span>
              <span aria-hidden className="grid size-[17px] place-items-center rounded-[5px] ring-1 ring-fg-grey-200">+</span>
              <span aria-hidden className="grid size-[17px] place-items-center rounded-[5px] bg-foreground text-background opacity-40 data-[ready=true]:opacity-100 motion-safe:transition-opacity motion-safe:duration-[160ms]" data-ready={next}>→</span>
            </div>
          </div>
        </div>}
      </div>
      <div aria-hidden className="hidden w-[44%] overflow-hidden border-l-4 border-fg-grey-100 opacity-50 [mask-image:linear-gradient(black_58%,transparent)] @[440px]:flex">
        <div className="flex w-[31px] shrink-0 flex-col items-center gap-2 bg-fg-grey-50 pt-1">
          {Array.from({length:16}, (_,i) => <i key={i} className="size-1.5 rounded-sm bg-fg-grey-200" />)}
        </div>
        <div className="min-w-0 flex-1 space-y-4 px-2 pt-1 text-[10px]">
          <div className="space-y-2 rounded border border-fg-grey-100 p-2">
            <div className="h-1.5 w-10 rounded bg-fg-grey-200" />
            <div className="h-2.5 w-7 rounded bg-fg-grey-200" />
          </div>
          {form.map(f => <div key={f.id} className="space-y-1">
            <div className="h-1.5 w-10 rounded bg-fg-grey-200" />
            <div className="h-1 w-3/4 rounded bg-fg-grey-200" />
            <div className="mt-2 rounded border border-fg-grey-100 p-2">
              <span className="text-fg-grey-700">{values[f.id] || (f.id === step?.id && text) || f.label}</span>
              <div className="my-2 flex h-6 items-end gap-1">{[60,45,80,70,100,40,65,82].map((height,i) => <i key={i} className="w-2 rounded-sm bg-fg-grey-200" style={{height: height+"%"}} />)}</div>
              <div className="h-1 w-14 rounded bg-fg-grey-200" />
            </div>
          </div>)}
        </div>
      </div>
    </div>
  </ComputerUse>;
}

const tasks: RelayTask[] = [
  { id: "notion", label: "查看 Notion 定价页", source: "notion.com/pricing", tokens: 18000, tag: "定价",
    icon: <span className="grid size-3 place-items-center rounded-[2px] border font-serif text-[10px] leading-none font-bold">N</span> },
  { id: "linear", label: "阅读 Linear 更新日志", source: "linear.app/changelog", tokens: 26000, tag: "定价",
    icon: <span className="block size-3 rounded-full bg-fg-violet-500 [mask-image:repeating-linear-gradient(45deg,black_0_2px,transparent_2px_3px),linear-gradient(45deg,transparent_45%,black_45%)]" /> },
  { id: "reviews", label: "汇总 14 条 G2 评价", source: "g2.com · 14 页", tokens: 31000, kind: "reviews", tag: "评价", tagTone: "violet" },
  { id: "compare", label: "比较每席价格", source: "调研笔记", tokens: 22000, kind: "table", tag: "定价" },
  { id: "write", label: "为 Mia 撰写摘要", source: "report.md", tokens: 12000, tag: "给 Mia", tagTone: "cyan" },
];

const relay = {
  tasks, limit: 200000, initialTokens: 96000, noteTokens: 3100, model: "Claude Sonnet", splitAt: 3,
  note: "Notion 每席 10–15 美元，Linear 每席 8–14 美元。G2 评价认为定价清晰，只有最高档方案支持单点登录，请比较每席价格并为 Mia 撰写摘要。",
};

export function ContextRelayPreview() {
  return <div inert className="w-full max-w-[720px] [--relay-queue-height:auto]">
    <ContextRelay {...relay} completed={3} transferred readingNote usage={[174000, 9000]} motion="none" />
  </div>;
}

const relayStages = [
  { completed: 0, used: 96000, next: 0 },
  { completed: 1, used: 114000, next: 0 },
  { completed: 2, used: 140000, next: 0 },
  { completed: 3, used: 171000, next: 0 },
  { completed: 3, used: 174000, next: 9000 },
  { completed: 3, used: 174000, next: 9000 },
  { completed: 3, used: 174000, next: 9000 },
  { completed: 4, used: 174000, next: 31000 },
  { completed: 5, used: 174000, next: 43000 },
];

export function ContextRelayDemo() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const { completed, used, next } = relayStages[step];
  useEffect(() => {
    if (paused) return;
    const finished = step === relayStages.length - 1;
    if (finished && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setStep(finished ? 0 : step + 1), finished ? 5000 : 2000);
    return () => clearTimeout(timer);
  }, [step, paused]);
  return <ContextRelay {...relay} completed={completed} transferred={step >= 5} writingNote={step === 3}
    readingNote={step === 4 || step === 5} usage={[used, next]}
    paused={paused} onTogglePause={() => setPaused(!paused)} onReplay={() => setStep(0)} />;
}

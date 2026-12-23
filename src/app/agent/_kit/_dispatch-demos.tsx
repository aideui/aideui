"use client";

import { ModelMark } from "./_model-mark";
import { useEffect, useRef, useState } from "react";
import { DelegateBoard, FanOutGrid, HandoffRelay, HandoffRequest, HandoffSwimlanes, type DelegateTask, type FanOutGridProps, type HandoffStep } from "@aideui/core";
import { CodeLinear, DocumentTextLinear, LetterLinear, MagniferLinear, StarsLinear } from "@aideui/core/icons";

const action = "rounded-lg border border-fg-grey-200 px-3 py-2 text-xs text-fg-black hover:bg-fg-grey-50 disabled:opacity-50";
const agents = [
  { id: "research", name: "调研", model: "Opus 5.5", perMinute: 0.08, icon: <ModelMark index={0} /> },
  { id: "write", name: "写作", model: "Sonnet 5.5", perMinute: 0.03, icon: <ModelMark index={0} /> },
  { id: "code", name: "开发", model: "GPT-6 Sol", perMinute: 0.06, icon: <ModelMark index={1} /> },
  { id: "ops", name: "运营", model: "Gemini 3.8 Flash", perMinute: 0.01, icon: <ModelMark index={2} /> },
];
const initial: DelegateTask[] = [
  { id: "scan", name: "竞品调研", minutes: 10, remainingMinutes: 6, agentId: "research" },
  { id: "release", tools: <><DocumentTextLinear size={12}/><CodeLinear size={12}/></>, name: "撰写发布说明", minutes: 12 },
  { id: "auth", name: "重构登录认证", minutes: 20, remainingMinutes: 14, agentId: "code" },
  { id: "sdk", tools: <><StarsLinear size={12}/><CodeLinear size={12}/></>, name: "升级 Stripe SDK", minutes: 8, agentId: "code" },
  { id: "test", tools: <><CodeLinear size={12}/></>, name: "修复不稳定的结账测试", minutes: 20 },
  { id: "calls", tools: <><StarsLinear size={12}/><DocumentTextLinear size={12}/></>, name: "整理流失客户回访", minutes: 15 },
  { id: "price", tools: <><StarsLinear size={12}/></>, name: "更新定价页", minutes: 10 },
  { id: "crm", tools: <><MagniferLinear size={12}/></>, name: "清理重复客户", minutes: 18 },
];

export function DelegateBoardDemo({ preview = false }: { preview?: boolean } = {}) {
  const [tasks, update] = useState(initial);
  const [version, reset] = useState(0);
  const [open, show] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const board = <DelegateBoard key={version} className="max-w-[756px]" agents={agents} tasks={tasks} startMinute={895}
    motion={preview ? "none" : "auto"} onChange={update}
    actions={!preview && <div className="relative" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) show(false);
    }} onKeyDown={e => {
      if (e.key === "Escape") { show(false); e.currentTarget.querySelector("button")?.focus(); }
    }}>
      <button type="button" ref={menu} aria-label="演示操作" aria-expanded={open}
        className="size-6 cursor-pointer rounded-md hover:bg-fg-grey-100" onClick={() => show(!open)}>···</button>
      {open && <div className="absolute top-full right-0 z-20 grid w-28 gap-1 rounded-xl bg-background p-1 shadow-lg ring-1 ring-fg-grey-200">
        <button type="button" className={action} onClick={() => {
          update(prev => [...prev, { id: String(prev.length), name: "校对文档 " + (prev.length - 7), minutes: 5 }]);
          show(false);
          menu.current?.focus();
        }}>新增任务</button>
        <button type="button" className={action} onClick={() => { update(initial); reset(version + 1); show(false); requestAnimationFrame(() => menu.current?.focus()); }}>重置演示</button>
      </div>}
    </div>} />;
  return preview ? <div inert className="w-full max-w-[756px] [&_*]:animate-none! [&_*]:transition-none!">{board}</div> : board;
}

// Playback samples from one 240-lead batch. Time, completed, running, retrying, cost in cents, ETA.
const fanOutFrames: [number, number, number, number, number, number][] = [
  [2, 18, 14, 0, 31, 18], [3, 29, 13, 3, 48, 15], [4, 38, 11, 4, 60, 15],
  [5, 52, 16, 0, 74, 15], [6, 63, 11, 3, 88, 14], [7, 74, 14, 1, 101, 13],
  [8, 86, 14, 0, 118, 12], [9, 98, 14, 1, 135, 11], [10, 104, 14, 2, 143, 11],
  [11, 122, 14, 1, 164, 9.5], [12, 130, 12, 2, 173, 8.9], [13, 139, 14, 2, 186, 8.1],
  [14, 149, 15, 1, 199, 7.5], [15, 160, 15, 0, 214, 6.5], [16, 172, 15, 0, 227, 5.5],
  [17, 184, 16, 0, 243, 4.5], [18, 196, 11, 4, 262, 3.5], [19, 204, 11, 5, 274, 2.8],
  [20, 217, 15, 1, 290, 1.7], [21, 229, 7, 1, 305, .668], [22, 236, 1, 0, 307, .084],
  [22, 237, 0, 0, 307, 0], [24, 237, 0, 0, 307, .253], [26, 237, 0, 0, 309, 0],
];

export function FanOutGridDemo({ preview = false }: { preview?: boolean } = {}) {
  const [tick, set] = useState(preview ? 7 : 0);
  const [play, toggle] = useState<boolean>();
  const [retry, setRetry] = useState<Record<string, number>>({});
  const [reduced, setReduced] = useState(true);
  const end = fanOutFrames.length - 1;
  const [elapsed, done, inFlight, retrying, cents, eta] = fanOutFrames[tick];
  const running = !preview && (play ?? !reduced) && tick < end;
  useEffect(() => {
    if (preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [preview]);
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => set(tick + 1), Math.max(1, fanOutFrames[tick + 1][0] - elapsed) * 1000);
    return () => clearTimeout(timer);
  }, [running, tick, elapsed]);
  const failures = [61, 143, 208].filter(index => index < done);
  const settled = done + failures.length;
  // Preserve out-of-order completions seen in the sampled grid.
  const live = elapsed === 9 ? [95, 97, 99, 101, 102, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113]
    : elapsed === 11 ? [126, 116, 119, 120, 123, 124, 127, 130, 131, 132, 133, 134, 135, 136, 137]
    : elapsed === 21 ? [223, 233, 234, 235, 236, 237, 238, 239]
    : Array.from({ length: inFlight + retrying }, (_, index) => settled + index);
  const tasks: FanOutGridProps["tasks"] = Array.from({ length: 240 }, (_, i) => {
    let state: FanOutGridProps["tasks"][number]["state"] = "pending";
    if (failures.includes(i)) {
      if (retry[i] != null) state = retry[i] === tick ? "retrying" : "done";
      else state = elapsed === 26 ? "done" : elapsed === 24 ? "running" : "failed";
    } else if (live.includes(i)) state = live.indexOf(i) < retrying ? "retrying" : "running";
    else if (i < settled + live.length) state = "done";
    const label = i === 0 ? "northwind.io" : "线索 " + (i + 1);
    const meta = "调研员 " + (i % 16 + 1) + (state === "done" ? " · " + (1.7 + (i % 8) / 10).toFixed(1) + "s · $" + (.009 + (i % 7) / 1000).toFixed(3) : "");
    const result = state === "failed" ? "请求超时，可重试" : state === "done" ? (i === 0 ? "B 轮 · 214 人 · 已找到技术负责人" : "已补全公司与联系人信息") : undefined;
    return { id: String(i), label, state, meta, result };
  });
  return <div inert={preview} className={preview ? "w-full min-w-0 max-w-[756px] [&_*]:animate-none! [&_*]:transition-none!" : "relative w-full min-w-0 max-w-[756px]"}>
    <FanOutGrid motion={preview ? "none" : "auto"} title="补全 240 条客户线索" tasks={tasks} cost={Math.min(309, cents + Object.keys(retry).length * 2 / 3) / 100}
      paused={!running} elapsedSeconds={elapsed} secondsLeft={eta} onRetry={id => setRetry(prev => ({...prev,[id]:tick}))} />
    {!preview && <div className="absolute top-full right-0 flex flex-wrap justify-end gap-3 pt-2 text-xs leading-[18px] tracking-[0.04em] text-fg-grey-700 [&>button]:min-h-6 [&>button:enabled]:cursor-pointer [&>button:disabled]:opacity-50">
      <button type="button" disabled={tick === end} onClick={() => toggle(!running)}>{running ? "暂停" : "继续执行"}</button>
      <button type="button" disabled={running || tick === end} onClick={() => set(tick + 1)}>下一轮</button>
      <button type="button" onClick={() => { set(0); toggle(false); setRetry({}); }}>重置演示</button>
    </div>}
  </div>;
}

const supportAgents = [
  { id: "claude", name: "Claude", logo: <ModelMark index={0} /> },
  { id: "chatgpt", name: "ChatGPT", logo: <ModelMark index={1} /> },
  { id: "gemini", name: "Gemini", logo: <ModelMark index={2} /> },
  { id: "triage", name: "分诊助手" },
];

function simulateAssignment() {
  return new Promise<void>(resolve => window.setTimeout(resolve, 1000));
}

export function HandoffRequestDemo({ preview = false }: { preview?: boolean } = {}) {
  const host = useRef<HTMLDivElement>(null);
  const [start] = useState(() => Date.now() - 192000);
  useEffect(() => {
    if (preview) return;
    const root = host.current!;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    // Run the same local assignment once, unless the visitor takes control first.
    const timer = window.setTimeout(() => {
      if (!motion.matches) root.querySelector("button")?.click();
    }, 5000);
    const stop = () => window.clearTimeout(timer);
    root.addEventListener("pointerdown", stop);
    root.addEventListener("focusin", stop);
    root.addEventListener("click", stop);
    return () => {
      stop();
      root.removeEventListener("pointerdown", stop);
      root.removeEventListener("focusin", stop);
      root.removeEventListener("click", stop);
    };
  }, [preview]);
  return <div ref={host} className="w-full max-w-[360px]">
    <HandoffRequest customer="林晓" topic="账单" ticket={2846} channel="邮件" channelIcon={<LetterLinear size={13} />}
      waitingSince={preview ? 0 : start} previewAt={preview ? 192000 : undefined} agents={supportAgents}
      onTakeOver={simulateAssignment} onHandBack={simulateAssignment} />
  </div>;
}

export function HandoffRelayDemo({ preview = false }: { preview?: boolean } = {}) {
  const inbox = <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="shrink-0 rounded-md bg-foreground text-background ring-1 ring-background">
    <path d="M5 7v5m2.5-7v8M10 5v8m2.5-8v8M15 7v5M5 14q5 3 10 0" fill="none" stroke="currentColor" strokeLinecap="round"/>
  </svg>;
  const drive = <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" className="shrink-0 rounded-md bg-background ring-1 ring-fg-grey-100">
    <path d="M8 4h4l5 9h-4Z" className="fill-fg-yellow-600"/><path d="m8 4 2 4-4 7H3l-1-2Z" className="fill-fg-green-600"/><path d="M7 12h10l-2 4H5Z" className="fill-fg-black"/>
  </svg>;
  const draft = <span className="grid size-3.5 place-items-center rounded-sm border font-serif text-[11px] font-bold leading-none">N</span>;
  const route = <span aria-hidden="true" className="size-3 rounded-full bg-fg-violet-600 [mask-image:linear-gradient(135deg,black_48%,transparent_48%_55%,black_55%_65%,transparent_65%_72%,black_72%)]"/>;
  const channel = <svg aria-hidden viewBox="0 0 16 16" width="14" height="14" strokeWidth="2.7" strokeLinecap="round">
    <path d="M2 6h4M6 2v.2" className="stroke-fg-cyan-500"/><path d="M10 2v4M14 6h-.2" className="stroke-fg-green-500"/>
    <path d="M14 10h-4M10 14v-.2" className="stroke-fg-yellow-500"/><path d="M6 14v-4M2 10h.2" className="stroke-fg-red-500"/>
  </svg>;
  const approval = <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" className="text-fg-green-700" fill="none" stroke="currentColor" strokeWidth="1.5">
    <circle cx="8" cy="8" r="6"/><path d="m5 8 2 2 4-4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
  return <HandoffRelay autoPlay loop previewAt={preview ? 5.5 : undefined} title="从二季度工单中分析客户流失原因" result="已通过" agents={[
    { id: "triage", name: "分诊", role: "路由", model: "Haiku 5.5", mark: "000101111", activity: "识别请求类型", tools: inbox },
    { id: "research", name: "调研", role: "分析", model: "Opus 5.5", mark: "111111101", activity: "查找流失原因", tools: <>{inbox}{drive}</> },
    { id: "write", name: "写作", role: "撰稿", model: "GPT-5", mark: "111000111", activity: "撰写报告", tools: <>{draft}{drive}</> },
    { id: "review", name: "评审", role: "复核", model: "Gemini Pro", mark: "101010101", activity: "审核初稿", tools: channel },
  ]} events={[
    { agentId: "triage", label: "任务开始", note: "来自 Intercom", icon: inbox, seconds: 0, cost: 0.001 },
    { agentId: "triage", label: "解析请求意图", seconds: 0.5, cost: 0.002 },
    { agentId: "triage", label: "确定范围为客户流失分析", seconds: 0.9, cost: 0.004 },
    { agentId: "triage", label: "选择调研路径", icon: route, seconds: 1.4, cost: 0.006 },
    { agentId: "research", label: "归为调研任务", seconds: 1.8, cost: 0.006 },
    { agentId: "research", label: "查询二季度工单", icon: inbox, seconds: 3, cost: 0.06 },
    { agentId: "research", label: "匹配到 214 张工单", icon: inbox, seconds: 3.5, cost: 0.09 },
    { agentId: "research", label: "归纳流失主题", seconds: 4.1, cost: 0.14 },
    { agentId: "research", label: "选出 6 份资料", icon: drive, seconds: 4.6, cost: 0.196 },
    { agentId: "write", label: "已附 6 份资料", seconds: 5.1, cost: 0.196 },
    { agentId: "write", label: "拟定摘要提纲", icon: draft, seconds: 5.9, cost: 0.21 },
    { agentId: "write", label: "撰写 3 条关键原因", icon: draft, seconds: 6.6, cost: 0.25 },
    { agentId: "write", label: "补充引用来源", icon: drive, seconds: 7.1, cost: 0.28 },
    { agentId: "write", label: "附上初稿", icon: draft, seconds: 7.6, cost: 0.31 },
    { agentId: "review", label: "已附初稿", seconds: 8, cost: 0.31 },
    { agentId: "review", label: "核对引用", seconds: 9.1, cost: 0.33 },
    { agentId: "review", label: "合规检查通过", seconds: 9.6, cost: 0.35 },
    { agentId: "review", label: "发布到 #cx-insights", icon: channel, seconds: 10, cost: 0.36 },
    { agentId: "review", label: "已通过", icon: approval, note: "评审完成签核", seconds: 10.5, cost: 0.37 },
  ]} />;
}

const lanes = [
  { id:"me", name:"你", role:"负责人", kind:"person" as const }, { id:"plan", name:"规划", role:"拆解任务" },
  { id:"code", name:"开发", role:"编写代码" }, { id:"write", name:"写作", role:"文档与更新日志" },
  { id:"review", name:"评审", role:"审查合并请求" }, { id:"deploy", name:"Vercel", role:"部署", kind:"tool" as const,
    icon:<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><path d="M8 2L15 14H1Z"/></svg> },
];

export function HandoffSwimlanesDemo({ preview = false }: { preview?: boolean } = {}) {
  const [revision, reset] = useState(0);
  const [stage, advance] = useState(0);
  const [playing, play] = useState<boolean>();
  useEffect(() => {
    if (!preview && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = window.setTimeout(() => play(true), 0);
      return () => window.clearTimeout(id);
    }
  }, [preview]);
  useEffect(() => {
    if (preview || !playing || stage < 0) return;
    // Only this local simulation advances the approval automatically.
    const timer = window.setTimeout(() => advance((stage + 1)%7), stage === 4 || stage === 6 ? 5000 : 3000);
    return () => window.clearTimeout(timer);
  }, [stage, playing, preview]);
  const current = stage < 0 ? 4 : stage;
  const steps: HandoffStep[] = [
    { id:"plan", durationSeconds:3, lane:"plan", column:0, label:"拆解任务", description:"将账单修复拆分成代码修改和更新日志两项工作。", state:current === 0 ? "running" : "done" },
    { id:"code", durationSeconds:6, lane:"code", column:1, label:"修复发票舍入误差", description:"调整发票金额的舍入规则，并提交合并请求 #482。", after:["plan"], state:current === 0 ? "pending" : current < 3 ? "running" : "done" },
    { id:"write", durationSeconds:3, lane:"write", column:1, label:"起草更新日志", description:"说明本次账单金额计算方式的变化。", after:["plan"], state:current === 0 ? "pending" : current === 1 ? "running" : "done" },
    { id:"review", durationSeconds:3, lane:"review", column:2, label:"评审 PR #482", description:"检查舍入逻辑及相关测试用例。", after:["code"], state:current < 3 ? "pending" : current === 3 ? "running" : "done" },
    { id:"approve", durationSeconds:5, lane:"me", column:3, label:"审批发布", description:"合并请求 #482 和更新日志已就绪，可以一起发布。", approval:true, after:["write","review"],
      state:stage < 0 ? "rejected" : current < 4 ? "pending" : current === 4 ? "running" : "done" },
    { id:"deploy", durationSeconds:3, lane:"deploy", column:4, label:"部署到生产环境", description:"模拟将审批后的修复部署到生产环境。", after:["approve"], state:current < 5 ? "pending" : current === 5 ? "running" : "done" },
  ];
  const actionClass = "cursor-pointer rounded-md px-2 py-1 tracking-[0.04em] hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-accent motion-safe:transition-colors";
  return <div inert={preview || undefined} className={preview ? "w-full min-w-0 max-w-[804px] [&_*]:animate-none! [&_*]:transition-none!" :
    "w-full min-w-0 max-w-[804px] sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-4 sm:[&>div:first-child]:contents sm:[&_[data-swimlanes]]:col-span-2"}>
    <HandoffSwimlanes key={revision} title="发布账单修复" endLabel="已发布" lanes={lanes} steps={steps} motion={preview || playing === false ? "none" : "auto"}
      onDecision={preview ? undefined : (_, approved) => { if (!approved) play(false); advance(approved ? 5 : -1); }} />
    {!preview && <div className="mt-2 flex flex-wrap items-center gap-1 text-[13px] text-fg-grey-700">
      {stage < 0 && <span role="status" className="text-fg-red">已拒绝，未执行部署</span>}
      {stage >= 0 && <button type="button" className={actionClass} onClick={() => play(!playing)}>{playing ? "暂停" : "播放"}</button>}
      {stage >= 0 && stage < 6 && stage !== 4 && <button type="button" className={actionClass} onClick={() => { play(false); advance(stage + 1); }}>下一步</button>}
      <button type="button" className={actionClass} onClick={() => { play(false); advance(0); reset(n => n + 1); }}>重置演示</button>
      {stage === 4 && playing && <span className="ml-auto text-xs leading-[18px]">演示将在 5 秒后自动批准</span>}
    </div>}
  </div>;
}

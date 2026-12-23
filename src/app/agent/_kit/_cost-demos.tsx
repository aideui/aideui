"use client";

import { useEffect, useState } from "react";
import { BoxLinear, CodeLinear, DocumentTextLinear, LinkLinear, StarsLinear } from "@aideui/core/icons";
import { BillingSchedule, CostWaterfall, CriticalPath, ExperimentCard, type BillingPhase, type CostStep } from "@aideui/core";

const initialSchedule: BillingPhase = {
  start: "2026-01-01", months: "milestone",
  items: [{ id: "setup", name: "初始化服务", price: 4999, repeat: "once", timing: "advance" }],
};

function ScheduleExample({ value, update, preview=false }: { preview?: boolean; value: BillingPhase; update: (phase: BillingPhase) => void }) {
  return <BillingSchedule motion={preview ? "none" : "auto"} title="创建计费计划" className="mx-auto @[605px]/schedule:[zoom:1.08]" catalog={[
    { name: "工作区订阅", price: 99, repeat: "monthly", timing: "advance" },
    { name: "数据迁移", price: 500, repeat: "once", timing: "arrears" },
  ]} value={value} onChange={next => update(value.discount === undefined && next.discount === 0 ? { ...next, discount: 10 } : next)} />;
}

export function BillingSchedulePreview() {
  return <div inert className="@container/schedule w-[605px]">
    <ScheduleExample preview value={initialSchedule} update={() => {}} />
  </div>;
}

export function BillingScheduleDemo() {
  const [value, update] = useState(initialSchedule);
  return <div className="@container/schedule w-full max-w-[804px]">
    <ScheduleExample value={value} update={update} />
    <p className="sr-only">演示按美元计费，折扣按笔计算。里程碑按一期结算，阶段末补足最低承诺。</p>
  </div>;
}

const records: CostStep[] = [
    { id: "plan", name: "制定大纲", kind: "model", model: "Opus 5.5", cost: .044, input: 4140, output: 960, duration: 3000, request: "梳理模型 API 定价维度。", response: "比较输入、输出、缓存与批量请求价格。" },
    { id: "research", name: "调研助手", kind: "agent", model: "Gemini 3.8 Flash", cost: .034, input: 38360, output: 1260, duration: 8500, children: [
      { id: "prices", name: "网页搜索", kind: "tool", model: "2026 年 API 定价", cost: .01, input: 0, output: 0, duration: 1300, request: "2026 年模型 API 定价", response: "已找到四家供应商的公开价格页。" },
      { id: "cache", name: "网页搜索", kind: "tool", model: "缓存折扣", cost: .01, input: 0, output: 0, duration: 1100, request: "提示缓存与批量折扣", response: "已找到缓存读写费用说明。" },
      { id: "pages", name: "读取网页", kind: "tool", model: "9 页", cost: 0, input: 0, output: 0, duration: 2100, response: "已提取 9 页定价说明。" },
      { id: "sources", name: "汇总来源", kind: "model", model: "Gemini 3.8 Flash", cost: .014, input: 38360, output: 1260, duration: 3600, response: "已对齐各供应商的计价单位。" },
    ], request: "收集四家供应商的计费规则", response: "已整理定价表" },
    { id: "write", name: "撰写报告", kind: "model", model: "Opus 5.5", cost: .25, input: 21800, output: 5550, duration: 7500, request: "根据调研表撰写定价报告，先举一个典型调用的例子，再比较供应商。", response: "一次含 12 万词元的请求，输入、输出和缓存占比都会影响最终费用。" },
    { id: "review", name: "复核助手", kind: "agent", model: "Haiku 5.5", cost: .034, input: 26000, output: 700, duration: 3300, children: [
      { id:"facts",name:"核对数据",kind:"model", model:"Haiku 5.5",cost:.034,input:26000,output:700,duration:2000 },
      { id:"links",name:"检查链接",kind:"tool",model:"31 条",cost:0,input:0,output:0,duration:1100,error:"两条定价链接已失效，请核对后重试。" },
    ] },
    { id:"final",name:"修订报告",kind:"model",model:"Sonnet 5.5",cost:.102,input:24500,output:1900,duration:2800 },
    { id:"save",name:"保存报告",kind:"tool",model:"文档",cost:0,input:0,output:0,duration:875 },
];

const runProps = { title: "运行费用", task: "2026 年大模型 API 价格调研报告", defaultCollapsed: ["research"] };

export function CostWaterfallPreview() {
  return <div inert className="w-[756px]">
    <CostWaterfall {...runProps} motion="none" order="run" steps={[...records.slice(0,2), { ...records[2], running: true, duration: 7400, output: 5460, response: undefined }]} />
  </div>;
}

const lastTick = records.length * 10;
export function CostWaterfallDemo() {
  const [tick, advance] = useState(0);
  const [paused, pause] = useState(false);
  const finished = tick >= lastTick;
  useEffect(() => {
    if (finished || paused) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = setInterval(() => {
      if (!document.hidden) advance(n => reduce.matches ? lastTick : Math.min(lastTick, n + 1));
    }, 100);
    return () => clearInterval(timer);
  }, [finished, paused]);
  const visible = Math.ceil(tick/10);
  const progress = tick/10 - visible + 1;
  const steps = records.slice(0,visible).map((s,i) => i !== visible-1 || finished ? s :
    { ...s, running:true, cost:s.cost*progress, duration: Math.round(s.duration*progress), output:Math.round(s.output*progress), children:undefined, response:undefined, error:undefined });
  const playback = "min-h-7 cursor-pointer rounded-md px-2 tracking-[0.04em] hover:bg-fg-grey-100 hover:text-fg-black motion-safe:transition-colors";
  return <div className="w-full min-w-0 max-w-[756px] self-start sm:mt-10">
    <CostWaterfall {...runProps} steps={steps} order="run" />
    <div role="group" aria-label="演示播放" className="mt-2 flex justify-end gap-1 text-xs text-fg-grey-700">
      <button type="button" className={playback} onClick={() => { if (finished) { advance(0); pause(false); } else pause(!paused); }}>{finished ? "重播" : paused ? "继续" : "暂停"}</button>
      {!finished && <button type="button" className={playback} onClick={() => advance(lastTick)}>查看完整记录</button>}
    </div>
  </div>;
}

export function CriticalPathDemo({ preview = false }: { preview?: boolean } = {}) {
  const writer = <StarsLinear size={14} className="text-fg-yellow-700" />;
  const researcher = <StarsLinear size={14} className="text-fg-violet-600" />;
  const runner = <BoxLinear size={14} />;
  const timeline = <CriticalPath motion={preview ? "none" : "auto"} title="发布 v2.4" lanes step={500} hint="试试向左拖动翻译任务的末端，或按 Shift 加左右方向键" agentIcons={{
    规划: writer, 调研: researcher, 开发: writer, 静态检查: runner, 测试: runner, 文档: runner, 翻译: researcher, 截图: writer, 评审: writer,
  }} spans={[
    { id: "plan", agent: "规划", label: "拆分", duration: 9200 },
    { id: "assign", agent: "规划", label: "读取工单", duration: 4600, wait: 700, kind: "tool", icon: <LinkLinear size={12} /> },
    { id: "read", agent: "调研", label: "检索代码", duration: 11400, after: ["plan"], wait: 3000, kind: "tool", icon: <CodeLinear size={12} /> },
    { id: "spec", agent: "调研", label: "读取文档", duration: 5600, wait: 600, kind: "tool", icon: <DocumentTextLinear size={12} /> },
    { id: "code", agent: "开发", label: "修复代码", duration: 34500, after: ["read", "assign"], wait: 3300 },
    { id: "types", agent: "开发", label: "更新类型", duration: 6000, wait: 700 },
    { id: "lint", agent: "静态检查", label: "检查", duration: 4200, after: ["code"], wait: 3100, kind: "tool" },
    { id: "format", agent: "静态检查", label: "格式化", duration: 2800, wait: 600, kind: "tool" },
    { id: "check", agent: "测试", label: "类型检查", duration: 6400, after: ["code"], wait: 3400, kind: "tool", icon: <CodeLinear size={12} /> },
    { id: "test", agent: "测试", label: "运行测试", duration: 24800, after: ["code"], wait: 600, kind: "tool", icon: <CodeLinear size={12} /> },
    { id: "fetch", agent: "文档", label: "读取规范", duration: 6800, after: ["plan"], wait: 3000, kind: "tool", icon: <DocumentTextLinear size={12} /> },
    { id: "write", agent: "文档", label: "更新说明", duration: 28500, after: ["assign"], wait: 1000 },
    { id: "notes", agent: "文档", label: "发布说明", duration: 9400, wait: 800 },
    { id: "translate", agent: "翻译", label: "翻译", duration: 22000, after: ["write"], wait: 3200, detail: "本地化发布说明" },
    { id: "shots", agent: "截图", label: "页面快照", duration: 21200, after: ["translate", "code"], wait: 3100, kind: "tool", icon: <LinkLinear size={12} /> },
    { id: "review", agent: "评审", label: "审核", duration: 18600, after: ["shots", "test", "format"], wait: 3100 },
    { id: "verify", agent: "评审", label: "合并代码", duration: 3200, wait: 600, kind: "tool" },
    { id: "publish", agent: "评审", label: "发布", duration: 2100, wait: 600, kind: "tool" },
  ]} />;
  return preview ? <div inert className="w-full min-w-0">{timeline}</div> : timeline;
}

export function ExperimentCardDemo({ preview = false }: { preview?: boolean } = {}) {
  const [metric, select] = useState("conversion");
  const [interacted, stop] = useState(false);
  useEffect(() => {
    if (preview || interacted) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (preference.matches) return;
    const pause = () => stop(true);
    preference.addEventListener("change", pause);
    const timer = window.setTimeout(() => {
      select(metric === "conversion" ? "revenue" : metric === "revenue" ? "bounce" : "conversion");
    }, metric === "conversion" ? 7000 : 2000);
    return () => {
      window.clearTimeout(timer);
      preference.removeEventListener("change", pause);
    };
  }, [preview, interacted, metric]);
  const [winner, choose] = useState<string>();
  const [applied, apply] = useState("");
  return <div inert={preview || undefined} className={preview ? "min-h-[320px] w-full max-w-[340px] [&_*]:animate-none! [&_*]:transition-none!" : "min-h-[320px] w-full max-w-[340px]"} onClickCapture={() => stop(true)} onFocus={() => stop(true)} onPointerEnter={() => stop(true)}>
    <ExperimentCard motion={preview ? "none" : "auto"} open={preview ? true : undefined} defaultOpen metric={metric} onMetricChange={select} title="注册按钮文案" status="运行中" subtitle="第 9 天 / 共 14 天" metrics={[
    { id: "conversion", label: "转化率", format: { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 } },
    { id: "revenue", label: "收入", format: { style: "currency", currency: "USD", currencyDisplay: "narrowSymbol" } },
    { id: "bounce", label: "跳出率", lowerIsBetter: true, format: { style: "percent", maximumFractionDigits: 1 } },
  ]} variants={[
    { id: "A", label: "开始试用", values: { conversion: .042, revenue: 18.40, bounce: .413 } },
    { id: "B", label: "免费体验", values: { conversion: .047, revenue: 19.10, bounce: .382 } },
    { id: "C", label: "零元开始", values: { conversion: .04, revenue: 21.60, bounce: .439 } },
  ]} winner={winner} onWinnerChange={id => { choose(id); apply(""); }} onClearWinner={() => { choose(undefined); apply(""); }}
    action={{ label: "采用方案", onClick: variant => apply(variant.label) }}/>
    {applied && <p role="status" className="mt-3 text-center text-xs leading-[18px] text-fg-grey-700">已在本地示例中采用「{applied}」</p>}
  </div>;
}

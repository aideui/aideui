"use client";

import { useEffect, useState } from "react";
import { InboxBoldDuotone, CheckCircleBold, CloseCircleLinear, CodeLinear, DocumentTextLinear, FolderOpenLinear, BoxLinear, ClockCircleLinear, EyeLinear, CheckCircleLinear } from "@aideui/core/icons";
import { AgentTimeSplit, BeliefTrail, BreakdownChart, CommitTrail, type BeliefSource, type CommitEntry } from "@aideui/core";

function timeSplitMinutes(step: number) {
  // The reference starts at 46h00m, then tools and waiting grow before work resumes.
  if (step < 3) return { working:1510, tools:390+step*3, waiting:641+step*6, idle:219 };
  step -= 3;
  const cycles=Math.floor(step/10);
  const phase=step%10;
  return {
    working:1510+cycles*70+(phase ? 28+7*Math.min(6,phase-1) : 0),
    tools:399+step*3,
    waiting:659+cycles*18+Math.max(0,phase-7)*6,
    idle:219,
  };
}

export function AgentTimeSplitPreview() {
  return <div inert className="w-full max-w-[500px]"><AgentTimeSplit title="客服助手 · 本周" motion="none" minutes={timeSplitMinutes(2)}
    href="/agent/workflow-run-timeline" /></div>;
}

export function AgentTimeSplitDemo() {
  const [step, advance] = useState(0);
  const [paused, pause] = useState(false);
  useEffect(()=>{
    const media=window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const sync=()=>{if(media?.matches)pause(true);};
    sync();
    media?.addEventListener("change",sync);
    return ()=>media?.removeEventListener("change",sync);
  },[]);
  useEffect(()=>{
    if(paused)return;
    const timer=setInterval(()=>advance(value=>(value+1)%50),1350);
    return ()=>clearInterval(timer);
  },[paused]);
  return <div className="relative mx-auto w-full min-w-0 max-w-[500px]">
    <AgentTimeSplit title="客服助手 · 本周" live={!paused && step%10===4}
      minutes={timeSplitMinutes(step)} href="/agent/workflow-run-timeline" />
    <button type="button" className="absolute top-full right-0 mt-2 cursor-pointer rounded px-1.5 py-1 text-xs leading-[18px] tracking-[0.04em] text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-2"
      onClick={()=>pause(value=>!value)}>{paused ? "继续更新" : "暂停更新"}</button>
  </div>;
}

const trails: { question: string; sources: BeliefSource[] }[] = [
  { question: "周五可以发布吗？", sources: [
    { id: "a", icon: <DocumentTextLinear size={14} className="text-fg-black" />, title: "发布计划", domain: "计划与实际", reason: "里程碑已按期完成。", probability: .66, href: "/agent/plan-vs-actual" },
    { id: "b", icon: <CheckCircleLinear size={14} className="text-fg-green-700" />, title: "回归结果", domain: "测试记录", reason: "批量导出仍有失败。", probability: .38 },
    { id: "c", icon: <CodeLinear size={14} className="text-fg-black" />, title: "修复记录", domain: "提交历史", reason: "修复已合并，单元测试通过。", probability: .72, href: "/agent/commit-trail" },
    { id: "d", icon: <EyeLinear size={14} className="text-fg-violet-600" />, title: "灰度回放", domain: "运行记录", reason: "两轮回放均未复现问题。", probability: .92, href: "/agent/workflow-run-timeline" },
    { id: "h", icon: <ClockCircleLinear size={14} className="text-fg-yellow-700" />, title: "值班安排", domain: "排班表", reason: "周五有专人负责观察指标。", probability: .95 },
    { id: "i", icon: <FolderOpenLinear size={14} className="text-fg-black" />, title: "回滚预案", domain: "演练报告", reason: "切回旧版本需要额外十分钟。", probability: .88 },
  ] },
  { question: "需要新增客服席位吗？", sources: [
    { id: "e", icon: <DocumentTextLinear size={14} className="text-fg-black" />, title: "工单量", domain: "客服周报", reason: "待处理工单增加了两成。", probability: .68 },
    { id: "f", icon: <ClockCircleLinear size={14} className="text-fg-yellow-700" />, title: "耗时分布", domain: "周报", reason: "等待时间主要来自审批。", probability: .34, href: "/agent/agent-time-split" },
    { id: "g", icon: <BoxLinear size={14} className="text-fg-black" />, title: "排班表", domain: "运营记录", reason: "晚班还可处理 40 条工单。", probability: .12 },
  ] },
  { question: "月底能完成迁移吗？", sources: [
    { id: "j", icon: <BoxLinear size={14} className="text-fg-black" />, title: "数据盘点", domain: "运维记录", reason: "归档数据比预期多一倍。", probability: .35 },
    { id: "k", icon: <CodeLinear size={14} className="text-fg-violet-600" />, title: "试迁移", domain: "演练报告", reason: "并行复制使耗时缩短过半。", probability: .65 },
    { id: "l", icon: <CheckCircleLinear size={14} className="text-fg-green-700" />, title: "对账结果", domain: "验收报告", reason: "仍有三笔差异待处理。", probability: .5 },
  ] },
];

export function BeliefTrailPreview() {
  return <div inert className="w-[620px]"><BeliefTrail question={trails[0].question} sources={trails[0].sources} motion="none" /></div>;
}

export function BeliefTrailDemo() {
  const [topic, setTopic] = useState(0);
  const [round, replay] = useState(0);
  function restart(index:number) {
    setTopic(index);
    setRead(0);
    replay(value=>value+1);
  }
  const [read, setRead] = useState(0);
  const trail = trails[topic];
  useEffect(() => {
    if (read >= trail.sources.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const finish = setTimeout(() => setRead(trail.sources.length), 0);
      return () => clearTimeout(finish);
    }
    const timer = setTimeout(() => setRead(n => n + 1), read ? 1200 : 1000);
    return () => clearTimeout(timer);
  }, [read, trail, round]);
  return <div className="grid w-full min-w-0 max-w-[804px] justify-items-center gap-5">
    <div role="group" aria-label="判断主题" className="relative mx-auto flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-lg bg-fg-grey-100 p-0.5 text-xs tracking-[0.04em] [&_button:focus-visible]:outline-2">
      {["发布计划", "客服排班", "数据迁移"].map((name, i) => <button key={name} type="button" aria-pressed={topic === i}
        className="h-6 cursor-pointer rounded-md px-2 text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-200 aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:shadow-sm" onClick={() => restart(i)}>{name}</button>)}
      <button type="button" className="ml-1 cursor-pointer px-1 text-fg-grey-700" onClick={() => restart(topic)}>重播</button>
    </div>
    <BeliefTrail key={round} question={trail.question} sources={trail.sources} read={read} />
  </div>;
}

const records = [[3, 6, 6, 8, 3], [1, 7, 12, 11, 5], [1, 9, 12, 7, 5], [0, 1, 6, 4, 2], [7, 14, 23, 25, 27], [0, 1, 3, 1, 2]]
  .flatMap((row, i) => row.map((value, j) => ({
    dimensions: { 状态: ["积压", "待办", "进行中", "评审", "完成", "已取消"][i], 优先级: ["紧急", "高", "中", "低", "未定"][j], 团队: ["研发", "设计", "运营"][(i + j) % 3] },
    measures: { 任务数: value, 工时: value * (5 - j) },
  })));

function BreakdownExample({preview=false}:{preview?:boolean}) {
  return <BreakdownChart motion={preview ? "none" : "auto"} className="mx-auto" title="迭代 24" records={records} icons={{ 状态: {
    积压: <InboxBoldDuotone size={14} className="text-fg-grey-700" />, 待办: <span className="size-3 rounded-[3px] border border-fg-grey-600" />,
    进行中: <ClockCircleLinear size={14} className="text-fg-blue-500" />, 评审: <EyeLinear size={14} className="text-fg-violet-700" />,
    完成: <CheckCircleBold size={14} className="text-fg-blue-500" />, 已取消: <CloseCircleLinear size={14} className="text-fg-grey-700" />,
  } }} />;
}

export function BreakdownChartPreview() {
  return <div inert className="w-[560px] [&_button]:min-h-7 [&_select]:min-h-7"><BreakdownExample preview /></div>;
}

export function BreakdownChartDemo() {
  return <div className="w-full min-w-0 max-w-[804px]"><BreakdownExample /></div>;
}

const commits: CommitEntry[] = [
  { id: "b71e832", message: "为退款请求添加幂等键", author: "周宁", coAuthor: "开发助手", files: 3, added: 34, removed: 6, time: "11 分钟前", kind: "feature", details: "同一笔退款重复提交时，返回已有的处理结果。" },
  { id: "2c43a6d", message: "在 `queue.ts` 重试失败的回调", author: "开发助手", files: 3, added: 72, removed: 11, kind: "fix", time: "14 分钟前", details: "最多重试五次，间隔从 2 秒递增至 32 秒，并加入随机延迟。仍未送达的回调将转入死信队列。" },
  { id: "481cbed", message: "更新 `package.json` 版本号", author: "发布助手", files: 2, added: 14, removed: 3, details: "更新版本号，关闭 3.1 里程碑。", time: "26 分钟前", kind: "release" },
  { id: "87b12dc", message: "合并 `invoice-pdf` 到 `main`", author: "周宁", time: "38 分钟前", kind: "merge", children: [
    { id: "318fb0c", files: 4, added: 286, removed: 22, details: "列宽按最长金额计算，说明文字在单元格内自动换行。", message: "发票明细改为表格", author: "周宁", time: "41 分钟前" },
    { id: "a1c9f30", files: 3, added: 98, removed: 31, coAuthor: "开发助手", message: "嵌入中文字体", author: "林安", time: "43 分钟前" },
    { id: "4c7ed83", files: 2, added: 41, removed: 0, message: "在 `routes.ts` 接入导出路由", author: "周宁", time: "46 分钟前" },
  ] },
  { id: "3013a76", files: 2, added: 18, removed: 9, details: "按比例计费时采用银行家舍入法，避免月中升级时多扣一分钱。", message: "修正 `proration.ts` 金额舍入", author: "林安", time: "44 分钟前", kind: "fix" },
  { id: "02832db", message: "合并 `tax-rates` 到 `main`", author: "周宁", time: "48 分钟前", kind: "merge", children: [
    { id: "03fd8b1", files: 3, added: 121, removed: 17, message: "核对区域税率", author: "周宁", time: "49 分钟前" },
    { id: "c326a58", files: 4, added: 164, removed: 8, message: "更新地区税率表", author: "林安", time: "51 分钟前" },
  ] },
];

export function CommitTrailPreview() {
  return <div inert className="w-full max-w-[440px]">
    <CommitTrail branch="main" branches={["main", "invoice-pdf", "tax-rates"]} onBranchChange={() => {}}
      commits={commits} defaultExpanded={["87b12dc"]} motion="none" />
  </div>;
}

export function CommitTrailDemo() {
  const [branch, setBranch] = useState("main");
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timers = [2000, 5000, 8000, 11000].map((ms, i) => window.setTimeout(() => setTick(i + 1), ms));
    const stop = () => timers.forEach(timer => window.clearTimeout(timer));
    const finish = () => { if (media.matches) { stop(); setTick(4); } };
    finish();
    media.addEventListener("change", finish);
    return () => { stop(); media.removeEventListener("change", finish); };
  }, []);
  const history = branch === "main" ?
    commits.slice(2 - Math.ceil(tick / 2)).map((entry, i) => {
      if (!i && tick % 2) return { ...entry, pending: true };
      if (tick === 2 && !i) return { ...entry, time: "11 分钟前" };
      return entry;
    }) :
    commits[branch === "invoice-pdf" ? 3 : 5].children ?? [];
  return <div className="flex w-full max-w-[804px] justify-center sm:px-6">
    <CommitTrail branch={branch} branches={["main", "invoice-pdf", "tax-rates"]} onBranchChange={setBranch}
      refs={{ "invoice-pdf": "发票导出 · 3 次提交", "queue.ts": "src/webhooks/queue.ts" }}
      commits={history} defaultExpanded={["87b12dc"]} />
  </div>;
}

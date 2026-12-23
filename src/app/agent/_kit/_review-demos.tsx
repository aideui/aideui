"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Modal, AgentCursors, AgentFindings, type AgentFinding, type CursorSuggestion } from "@aideui/core";

const edits: CursorSuggestion[] = [
  { id: "title", label: "标题", agent: "编辑", activity: "精简标题", cost: 0.18, before: "通知", after: "计划", comment: "突出用户收到的内容。" },
  { id: "data", label: "节省时间", agent: "分析师", activity: "核实试用数据", cost: 0.24, before: "约四成", after: "38%", comment: "按上周试用数据修正。" },
  { id: "hero", label: "封面", agent: "设计师", activity: "调整封面比例", cost: 0.23, before: "2:1", after: "3:1", comment: "减少首屏占用。" },
  { id: "date", label: "开放日期", agent: "开发者", activity: "统一日期格式", cost: 0.16, before: "11 月第二周", after: "11 月 10 日", comment: "发布计划已确定具体日期。" },
  { id: "rollout-note", label: "开放计划", agent: "开发者", cost: 0, before: "", after: "", commentOnly: true, comment: "候补用户和所有用户的开放日期不同，邀请邮件要分两批发送吗？" },
];

const tableEdits: CursorSuggestion[] = [
  { id: "owner", label: "负责人", agent: "分析师", activity: "分配负责人", cost: 0.15, before: "—", after: "周安", comment: "周安负责发布答疑。" },
  { id: "status", label: "录制进度", agent: "运营", activity: "更新进度", cost: 0.14, before: "待办", after: "进行中", comment: "已收到第一版样片。" },
  { id: "due", label: "发送日期", agent: "计划助手", activity: "核对日期", cost: 0.18, before: "11/12", after: "11/10", comment: "与正式开放时间保持一致。" },
  { id: "post", label: "任务名称", agent: "审阅助手", activity: "审阅任务", cost: 0.06, before: "撰写发布文案", after: "撰写发布文案", commentOnly: true, comment: "初稿已交，请核对发布日期。" },
];

export function AgentCursorsDemo() {
  return <CursorScene />;
}

export function AgentCursorsPreview() {
  return <CursorScene preview />;
}

function CursorScene({ preview = false }: { preview?: boolean }) {
  const [table, setTable] = useState(false);
  const [revision, setRevision] = useState(0);
  const [accepted, setAccepted] = useState<string[]>([]);
  const [extra, add] = useState<string[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const newRow = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (extra.length) newRow.current?.focus();
  }, [extra.length]);
  const [zoom, setZoom] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // In a background frame, image decoding may wait for visibility after the file has loaded.
  const watchCover = useCallback((image: HTMLImageElement | null) => {
    if (!image) return;
    const ready = () => {
      if (image.naturalWidth > 0) setLoaded(true);
      else setFailed(true);
    };
    if (image.complete) ready();
    else image.addEventListener("load", ready, { once: true });
    return () => image.removeEventListener("load", ready);
  }, []);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(reducedQuery).matches, () => false);
  const [tick, setTick] = useState(0);
  const frame = preview ? 31 : reduced ? 78 : tick;
  useEffect(() => {
    if (preview || reduced) return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const next = Math.floor((Date.now() - start) / 100);
      setTick(next);
      if (next >= 78) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [preview, reduced, revision, table]);

  const suggestions = (table ? tableEdits : edits).map((s, index) => {
    const start = (table ? [3, 5, 0, 23] : [24, 4, 17, 28, 27])[index];
    const duration = table ? 32 : s.id === "title" ? 52 : s.commentOnly ? 1 : 24;
    const done = accepted.includes(s.id) || rejected.includes(s.id);
    const progress = done ? 1 : Math.max(0, Math.min(1, (frame - start) / duration));
    return { ...s, progress, cost: s.cost * progress, accepted: accepted.includes(s.id), rejected: rejected.includes(s.id) };
  });
  const cover = "/images/showcase/task-board.png";
  return <div inert={preview || undefined} className="mx-auto w-full min-w-0 max-w-[700px] space-y-1.5 inert:[&_*]:animate-none! inert:[&_*]:transition-none!">
    <div role="group" aria-label="视图" className="flex flex-wrap gap-1.5 text-[13px] tracking-[0.04em]">
      {["文档", "表格"].map((label,i) => <button type="button" key={label} className="h-7 cursor-pointer rounded-md bg-fg-black/[0.06] hover:text-fg-black focus-visible:outline-2 motion-safe:transition-[color,background-color,box-shadow] motion-safe:duration-[160ms] px-2.5 text-fg-grey-700 aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:ring-1 aria-pressed:ring-fg-grey-200" aria-pressed={table === !!i} onClick={() => { if (table !== !!i) { setTick(0); setTable(!!i); } }}>{label}</button>)}
      {!preview && <button type="button" className="ml-auto cursor-pointer rounded px-1 text-xs text-fg-grey-700 hover:text-fg-black focus-visible:outline-2" onClick={() => { setTick(0); setAccepted([]); setRejected([]); add([]); setRevision(revision + 1); }}>重播建议</button>}
    </div>
    <AgentCursors key={revision + String(table)} title="产品 / 发布简报" layout={table ? "table" : "document"}
      renderTable={edit => <div className="min-w-[36rem]">
        <h4 className="mb-3 text-xl font-medium tracking-[0.04em]">团队简报 · 发布任务</h4>
        <div className="rounded-xl ring-1 ring-fg-grey-200">
          <table className="w-full table-fixed text-left text-[13px] [&_td]:h-10 [&_td]:px-3 [&_th]:h-10 [&_th]:px-3 [&_th]:font-normal [&_th]:tracking-[0.04em] [&_tr]:border-b [&_tr]:border-fg-grey-200">
            <thead className="text-xs text-fg-grey-700"><tr><th className="w-[38%]">任务</th><th>负责人</th><th>截止日期</th><th>状态</th></tr></thead>
            <tbody>
              <tr><td>{edit("post")}</td><td>编辑</td><td>11/03</td><td><span className="rounded bg-fg-black/[0.08] px-1.5 py-0.5 text-xs text-fg-black">进行中</span></td></tr>
              <tr><td>录制演示视频</td><td>设计师</td><td>11/05</td><td>{edit("status")}</td></tr>
              <tr><td>发送邀请邮件</td><td>运营</td><td>{edit("due")}</td><td>待办</td></tr>
              <tr><td>线上答疑</td><td>{edit("owner")}</td><td>11/14</td><td><span className="rounded bg-fg-yellow-500/10 px-1.5 py-0.5 text-xs text-fg-yellow-700">构思中</span></td></tr>
              {extra.map((text,i) => <tr key={i}><td><input ref={i === extra.length - 1 ? newRow : undefined} aria-label={"新增任务 " + (i+1)} className="w-full bg-transparent" placeholder="任务名称" value={text} onChange={e => add(extra.map((item,j) => i === j ? e.target.value : item))} /></td><td>待定</td><td>—</td><td>待办</td></tr>)}
            </tbody>
          </table>
          <button type="button" className="h-10 w-full cursor-pointer px-3 text-left text-[13px] tracking-[0.04em] focus-visible:outline-2 text-fg-grey-700 hover:bg-fg-grey-50" onClick={() => add([...extra,""])}>＋ 添加任务</button>
        </div>
      </div>}
      renderDocument={edit => <article className="text-[13.5px] leading-[22px] text-fg-grey-800">
        <h4 className="mb-3 text-xl font-medium text-fg-black">团队简报 2.0 · 发布{edit("title")}</h4>
        <p className="mb-4">团队每周有{edit("data")}的时间用来同步进度。简报自动汇总本周的关键变化，项目负责人无需再逐条整理。</p>
        <div className="mb-[26px] grid gap-6 @min-[540px]:grid-cols-[50%_1fr]">
          <button type="button" aria-label="放大简报封面" aria-haspopup="dialog" disabled={!loaded || failed || frame < 26}
            onClick={() => setZoom(true)} className="relative h-[88px] cursor-zoom-in overflow-clip rounded-lg bg-fg-black/[0.08] disabled:cursor-default">
            {!failed && <Image src={cover} alt="AideUI 项目任务板" fill unoptimized loading="eager"
              ref={watchCover} onError={() => setFailed(true)}
              className={`object-cover object-top grayscale motion-safe:transition-[opacity,scale] motion-safe:duration-[620ms] ${loaded && frame >= 26 ? "scale-100 opacity-100" : "scale-95 opacity-0"}`} />}
            {failed ? "封面加载失败" : (!loaded || frame < 26) && <span role="status" className={preview ? "absolute inset-0 bg-fg-black/[0.06]" : "absolute inset-0 bg-linear-to-r from-transparent via-fg-black/[0.04] to-transparent bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_1.6s_ease-in-out_infinite]"}><span className="sr-only">封面加载中</span></span>}
          </button>
          <p>封面比例从{edit("hero")}调整为横幅，展示本周项目进度。负责人打开邮件就能看到哪些任务已完成，哪些决定还需要自己拍板。</p>
        </div>
        <div className="relative mb-2">
          <h5 className="text-[14.5px] font-medium tracking-[0.04em] text-fg-black">开放计划</h5>
          <span className="absolute top-0 left-20 z-10 @min-[540px]:top-3.5 @min-[540px]:-left-[26px]">{edit("rollout-note")}</span>
        </div>
        <div className="mb-4 rounded-lg bg-fg-black/[0.04] px-3.5 py-3 font-mono text-xs leading-[19px] ring-1 ring-inset ring-fg-grey-200">
          <p>{"const rollout = {"}</p>
          <p className="pl-4">waitlist: &quot;11 月 3 日&quot;,</p>
          <p className="pl-4">everyone: &quot;{edit("date")}&quot;,</p>
          <p>{"};"}</p>
        </div>
        <p className="mb-[26px]">发布周安排一篇短文、一段演示视频和一封邀请邮件。</p>
        <h5 className="text-[14.5px] font-medium tracking-[0.04em] text-fg-black">本次发布</h5>
        <ul className="mt-2 list-disc space-y-1 pl-5"><li>每周自动汇总各项目进度</li><li>提醒负责人跟进停滞的任务</li></ul>
      </article>}
      suggestions={suggestions}
      onReject={id => setRejected(prev => [...prev,id])}
      onAccept={ids => setAccepted(prev => [...prev,...ids])} />
    {zoom && <Modal title="简报封面" open={zoom} onOpenChange={setZoom} width="w-[860px]">
      <Image src={cover} alt="AideUI 项目任务板" width={1920} height={873} loading="eager" unoptimized className="h-auto w-full" />
    </Modal>}
  </div>;
}

const sunburst = <svg viewBox="0 0 16 16" width={16} height={16} className="text-fg-yellow-700" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
  {Array.from({length:7}, (_,i) => <path key={i} d="M8 1V15" transform={"rotate("+i*180/7+" 8 8)"} />)}
</svg>;
const agents = [
  { id: "audit", name: "审计助手", model: "Opus 5.5", icon: sunburst, tasks: ["追踪退款调用链","核对退款权限","检查升级流程","比对角色权限清单"], total: 24 },
  { id: "test", name: "测试助手", model: "GPT-6", icon: <span className="text-base">◎</span>, tasks: ["遍历边界金额","重放失败用例","缩小异常输入范围","模拟汇率过期"], total: 18 },
  { id: "proof", name: "验证助手", model: "Gemini 3.8 Pro", icon: <span className="text-base">✦</span>, tasks: ["检查账目总额","校验余额一致性","核对分账明细","检查循环次数上限"], total: 12 },
  { id: "perf", name: "性能助手", model: "Sonnet 5.5", icon: sunburst, tasks: ["统计重复读取","分析存储占用","评估循环开销"], total: 10 },
];
const findings: (Omit<AgentFinding,"time"> & { at: number })[] = [
  { id: "1", agentId: "perf", severity: "info", title: "费率可缓存", source: "rate.ts:12", at: -40 },
  { id: "2", agentId: "audit", severity: "critical", title: "退款缺少权限检查", source: "refund.ts:42", at: 2 },
  { id: "3", agentId: "test", severity: "warning", title: "零金额缺少提示", source: "form.ts:85", at: 5 },
  { id: "4", agentId: "perf", severity: "info", title: "循环内重复读取费率", source: "rate.ts:61", at: 7 },
  { id: "5", agentId: "audit", severity: "warning", title: "退款金额未设上限", source: "refund.ts:31", at: 10 },
  { id: "6", agentId: "proof", severity: "critical", title: "分账合计与余额不一致", source: "balance.ts:204", at: 12 },
  { id: "7", agentId: "test", severity: "warning", title: "未检查汇率有效期", source: "exchange.ts:57", at: 15 },
  { id: "8", agentId: "perf", severity: "info", title: "循环次数取决于输入长度", source: "batch.ts:89", at: 19 },
];
const reducedQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(change: () => void) {
  const media = window.matchMedia(reducedQuery);
  media.addEventListener("change",change);
  return () => media.removeEventListener("change",change);
}

function findingsFrame(second: number) {
  const elapsed = Math.max(0, second - 1);
  const rates = [24/23, .78, .47, .59];
  return {
    agents: agents.map(({tasks,...agent}, i) => {
      const completed = second === 25 ? agent.total : Math.min(agent.total, Math.round(elapsed*rates[i]));
      return { ...agent, completed, task: completed === agent.total ? "已完成" : tasks[Math.floor(completed/agent.total*tasks.length)] };
    }),
    findings: findings.filter(item => item.at <= second).reverse().map(({at,...item}) => ({
      ...item, time: second-at < 5 ? "刚刚" : second-at+" 秒前",
    })),
  };
}

export function AgentFindingsPreview() {
  return <div inert className="w-full min-w-0">
    <AgentFindings {...findingsFrame(24)} motion="none" />
  </div>;
}

export function AgentFindingsDemo() {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(reducedQuery).matches, () => true);
  const [position, setStep] = useState(0);
  const step = reduced ? 25 : position;
  const [paused, setPaused] = useState(false);
  const [run, restart] = useState(0);
  useEffect(() => {
    if (paused || reduced) return;
    const timer = window.setTimeout(() => setStep((step + 1) % 26), 1000);
    return () => window.clearTimeout(timer);
  }, [step, paused, reduced]);
  return <div className="mx-auto w-full min-w-0 max-w-[640px] space-y-3 sm:mt-5">
    <AgentFindings key={run} motion={paused || reduced ? "none" : "auto"} {...findingsFrame(step)} />
    {!reduced && <div className="flex flex-wrap gap-2 text-[13px] tracking-[0.04em] text-fg-black [&>button]:cursor-pointer [&>button]:h-8 [&>button]:rounded-md [&>button]:border [&>button]:border-fg-grey-200 [&>button]:bg-background [&>button]:px-3 [&>button:hover]:bg-fg-grey-100">
      <button type="button" onClick={() => setPaused(!paused)}>{paused ? "继续检查" : "暂停检查"}</button>
      <button type="button" onClick={() => { restart(n => n+1); setStep(0); setPaused(false); }}>重新检查</button>
    </div>}
  </div>;
}

"use client";

import { useEffect, useRef, useState } from "react";
import { AltArrowLeftLinear, AltArrowRightLinear } from "@aideui/core/icons";
import { ParallelAttempts, RateLimitPlanner, RerankList, RunTransit, type PlannedRun } from "@aideui/core";

function useReplay(end: number, delay: number, start = 0, preview = false) {
  const [tick, setTick] = useState(start);
  const [paused, pause] = useState(false);
  useEffect(() => {
    if (preview || paused || tick >= end) return;
    const id = setTimeout(() => setTick(n => Math.min(n + 1, end)), delay);
    return () => clearTimeout(id);
  }, [tick, end, delay, paused, preview]);
  return { tick, paused, pause, seek: setTick };
}

const action = "cursor-pointer rounded-md px-2 py-1 text-sm text-fg-grey-700 hover:text-fg-black hover:bg-fg-grey-100";

function AttemptIcon({name}: {name:"opus"|"gpt"|"gemini"}) {
  return <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden>
    {name==="opus" && Array.from({length:13},(_,i)=><path key={i} transform={`rotate(${i*360/13} 10 10)`} d="M9 10 9 1 11 2 10 10Z" fill="#dc7754"/>)}
    {name==="gpt" && Array.from({length:6},(_,i)=><path key={i} transform={`rotate(${i*60} 10 10)`} d="M7 11V5a4 4 0 0 1 7 0l1 2" fill="none" stroke="currentColor" strokeWidth="1.3"/>)}
    {name==="gemini" && <path d="M10 1Q11 9 19 10Q11 11 10 19Q9 11 1 10Q9 9 10 1" fill="#486bff"/>}
  </svg>;
}

const models = [
  {model:"Opus 5.5", icon:<AttemptIcon name="opus"/>,strategy:"按退避策略重试",cost:.31,score:78,seconds:156,result:"20 次全通过，每次多耗时 1.4 秒"},
  {model:"GPT-6 Sol",icon:<AttemptIcon name="gpt"/>,strategy:"模拟支付接口",cost:.27,score:94,seconds:126,result:"20 次全通过，测试套件提速 30%"},
  {model:"Gemini 3.8 Pro",icon:<AttemptIcon name="gemini"/>,strategy:"等待网络请求结束",cost:.18,seconds:104,result:"20 次有 3 次失败"},
];

export function ParallelAttemptsDemo({preview=false}:{preview?:boolean} = {}) {
  const { tick, seek } = useReplay(78,100,preview ? 69 : 51,preview);
  const [selected,setSelected] = useState<string>();
  return <div className="grid w-full min-w-0 max-w-[720px] grid-cols-1 gap-2">
    <ParallelAttempts motion={preview?"none":"auto"} task="修复偶发失败的结账测试" selected={selected ?? (tick===78?models[1].model:undefined)} onSelect={setSelected}
      attempts={models.map(model=>{
        const elapsedSeconds=Math.min(model.seconds,tick*2);
        const progress=Math.round(100*elapsedSeconds/model.seconds);
        return {...model,id:model.model,progress:model.score===undefined?Math.round(progress*.62):progress,elapsedSeconds:progress===100?elapsedSeconds:undefined,cost:model.cost*progress/100,
          failed:progress===100 && model.score===undefined,
          status:progress===100?model.result:progress<40?"修改代码":"运行测试 "+Math.max(1,Math.floor((progress-47)/2.65))+"/20"};
      })}/>
    {!preview && <div className="flex flex-wrap justify-between gap-2 text-[13px] text-fg-grey-700">
      <span role="status">{selected && "已采用 "+selected}</span>
      <button className="cursor-pointer hover:underline" type="button" onClick={()=>{setSelected(undefined);seek(tick===78?0:78);}}>{tick===78?"重播":"完成评分"}</button>
    </div>}
  </div>;
}

const initial: PlannedRun[] = [
  { id: "mail", label: "邮件分类", start: 480, duration: 285, rate: 46000 },
  { id: "leads", label: "线索调研", start: 675, duration: 360, rate: 82000 },
  { id: "report", label: "撰写报告", start: 930, duration: 390, rate: 74000 },
  { id: "review", label: "代码审查", start: 1110, duration: 240, rate: 36000 },
];

export function RateLimitPlannerDemo({ preview = false }: { preview?: boolean } = {}) {
  const [runs, setRuns] = useState(initial);
  const sequence = useRef(initial.length);
  return <div className="grid w-full min-w-0 max-w-[760px] grid-cols-1 gap-2">
    <RateLimitPlanner runs={runs} limit={120000} onChange={setRuns} forecastPercent={12}
      onRemove={id => setRuns(rows => rows.filter(run => run.id !== id))}
      onAdd={() => {
        const id = String(++sequence.current);
        setRuns(rows => [...rows, { id, label: "任务 " + id, start: 600, duration: 150, rate: 52000 }]);
      }} />
    {!preview && <button type="button" className={action + " justify-self-end"} onClick={() => setRuns(initial)}>恢复排程</button>}
  </div>;
}

const chunks = [
  { id: "1", title: "创建密钥", excerpt: "在工作区设置中创建密钥，完成后复制并妥善保存。", similarity: .97, relevance: .31 },
  { id: "2", title: "轮换操作指南", excerpt: "先部署新密钥并验证请求成功，再撤销原密钥。", similarity: .94, relevance: .96 },
  { id: "3", title: "版本记录", excerpt: "新版本支持两把密钥同时生效，重叠期最长一天。", similarity: .91, relevance: .88 },
  { id: "4", title: "高峰期切换", excerpt: "先让少量实例切换到新凭据，再逐步更新其余实例。", similarity: .85, relevance: .93 },
  { id: "5", title: "安全说明", excerpt: "密钥由管理员分配，只展示末尾四位。", similarity: .81, relevance: .42 },
  { id: "6", title: "故障处理", excerpt: "发现鉴权失败时检查各实例所用版本。", similarity: .76, relevance: .73 },
];

const questions = [
  { query: "如何在不中断服务的情况下轮换密钥？", chunks },
  { query: "为什么我的银行卡被扣了两次款？", chunks: [
    ["账单 › 支付方式", "可以在账单设置中添加银行卡，也可以使用发票付款。", .88, .22],
    ["账单 › 预授权", "银行可能同时显示预授权和实际扣款，预授权通常在七天内解除。", .83, .93],
    ["价格说明", "支持按月或按年付款。", .81, .05],
    ["月初出现两笔扣款", "其中一笔为预授权，四号已经自动解除。", .78, .85, "thread"],
    ["退款", "退款将在五到十个工作日内原路退回。", .76, .58],
    ["账单 › 按比例计费", "月中升级时会收取当前周期剩余天数的差价。", .71, .79],
  ].map(toChunk) },
  { query: "如何找回已归档的项目？", chunks: [
    ["项目归档", "归档项目不会出现在进行中列表。", .97, .68],
    ["数据保留", "归档不会删除项目中的文件。", .92, .42],
    ["工作区 › 恢复项目", "在归档列表中选择项目，点击恢复即可重新打开。", .89, .98],
    ["权限", "恢复项目需要项目管理员权限。", .87, .91],
    ["永久删除", "删除的项目无法从归档列表中找回。", .83, .71],
    ["搜索", "在筛选条件中勾选已归档即可查找历史项目。", .76, .90],
  ].map(toChunk) },
];
function toChunk([title,excerpt,similarity,relevance,source]: (string | number)[], index: number) {
  return { id: String(index), source: source === "thread" ? "thread" as const : "document" as const, title: String(title), excerpt: String(excerpt), similarity: Number(similarity), relevance: Number(relevance) };
}

export function RerankListDemo({ preview = false }: { preview?: boolean } = {}) {
  const [page, setPage] = useState(1);
  const item = questions[page];
  const { tick, paused, pause, seek } = useReplay(item.chunks.length, 940, preview ? 5 : 0, preview);
  const showNav = !preview && (paused || tick === item.chunks.length);
  const pauseButton = useRef<HTMLDivElement>(null);
  const change = (next: number) => {
    setPage((next + questions.length) % questions.length);
    pause(false);
    seek(0);
    requestAnimationFrame(() => pauseButton.current?.querySelector<HTMLButtonElement>("header button")?.focus({ preventScroll: true }));
  };
  return <div ref={pauseButton} className="w-full min-w-0 max-w-[528px]">
    <RerankList key={page} {...item} evaluated={tick} keep={3} paused={paused} motion={preview ? "none" : "auto"} onPauseChange={pause} />
    <div inert={!showNav} className={`overflow-hidden motion-safe:transition-[height,opacity] motion-safe:duration-[320ms] ${showNav ? "h-[30px] opacity-100" : "h-0 opacity-0"} ${showNav && !paused ? "motion-safe:delay-[720ms]" : ""}`}>
      <div className="relative flex items-center justify-center gap-2 pt-1 pb-0.5 text-xs leading-5 text-fg-grey-700 tabular-nums">
        <button type="button" aria-label="上一题" className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100" onClick={() => change(page-1)}><AltArrowLeftLinear size={14} /></button>
        <span>{page+1} / {questions.length}</span>
        <button type="button" aria-label="下一题" className="grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100" onClick={() => change(page+1)}><AltArrowRightLinear size={14} /></button>
        <button type="button" className="absolute right-0 h-6 cursor-pointer rounded-md px-2 tracking-[0.04em] hover:bg-fg-grey-100" onClick={() => change(page)}>重播</button>
      </div>
    </div>
  </div>;
}

export function RunTransitDemo({ preview = false }: { preview?: boolean } = {}) {
  const { tick, paused, pause, seek } = useReplay(60, 1000, preview ? 40 : 15, preview);
  return <div inert={preview} className="grid w-full min-w-0 max-w-[500px] grid-cols-1 gap-2">
    <RunTransit motion={preview ? "none" : "auto"} title="客户资料迁移" from={{ name: "Postgres", region: "prod-eu-1" }} to={{ name: "Supabase", region: "eu-central-1" }}
      progress={Math.round(tick / 60 * 100)} remaining={60 - tick} state={paused ? "failed" : tick === 60 ? "completed" : "running"}
      href="/agent/workflow-run-timeline" />
    {!preview && <div className="flex justify-end gap-2">
      {tick < 60 && <button className={action} type="button" onClick={() => pause(!paused)}>{paused ? "重试" : "模拟失败"}</button>}
      <button className={action} type="button" onClick={() => { pause(false); seek(tick === 60 ? 0 : 60); }}>{tick === 60 ? "重播" : "完成迁移"}</button>
    </div>}
  </div>;
}

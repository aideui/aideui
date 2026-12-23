"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AgentFlameGraph, AgentMetroMap, AgentOverlapMap, AgentQueue, type AgentQueueJob, type FlameSpan, type MetroStop } from "@aideui/core";

function span(label: string, startMs: number, ms: number, tokens = 0, cost = 0, children?: FlameSpan[]): FlameSpan {
  return { id: label, label, startMs, ms, tokens, cost, children,
    kind: label.startsWith("模型") ? "model" : children ? "agent" : "tool" };
}

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(change: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change",change);
  return () => media.removeEventListener("change",change);
}

export function AgentFlameGraphDemo() {
  return <FlameScene />;
}

export function AgentFlameGraphPreview() {
  return <div inert className="w-full max-w-[756px]"><FlameContent elapsed={16250} preview /></div>;
}

function FlameScene() {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [position, advance] = useState(0);
  useEffect(() => {
    if (reduced) return;
    const start = Date.now();
    const timer = window.setInterval(() => {
      const frame = Date.now() - start;
      advance(Math.min(41000,frame));
      if (frame >= 41000) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [reduced]);
  return <FlameContent elapsed={reduced ? 41000 : position} />;
}

function FlameContent({ elapsed, preview = false }: { elapsed: number; preview?: boolean }) {
  const [retry, setRetry] = useState(false);
  const running = elapsed < 41000;
  const total = 93000 + elapsed;
  const count = Math.round(Math.min(1, elapsed / 13000) * 8800);
  const spend = .11 * count / 8800;
  const completion = Math.max(0,(elapsed - 31000) / 10000);
  const finalTokens = Math.round(completion * 36800);
  const root = span("发布助手",0,total,136800+count+finalTokens,2.5+spend+.51*completion,[
    span("模型 · 规划",300,3900,6200,.61,[span("查询任务",1100,1200)]),
    span("任务规划",4500,16500,26400,.38,[
      span("模型 · 分工",300,6400,14800,.21,[span("读取计划",2200,1600),span("读取依赖",4100,1400)]),
      span("模型 · 审阅",7100,9000,11600,.17,[span("同步计划",6000,1600)]),
    ]),
    span("调研",21500,30500,66400,.90,[
      span("检索代码",500,3500),
      span("模型 · 分析",4300,7200,18400,.29,[span("读取索引",3700,1100),span("读取文档",5100,1300)]),
      span("资料整理",11800,11700,41900,.58,[
        span("查找来源",300,1800),
        span("模型 · 摘要",2400,6100,40100,.58,[span("抓取正文",1500,1400),span("检查链接",3200,1400)]),
        span("链接检查",8700,2800,1800,.005,[span("模型 · 校验",200,2400,1800,.005,[span("获取文件",800,1200)])]),
      ]),
      span("汇总来源",23800,1900),span("模型 · 归档",26000,4100,6100,.02),
    ]),
    span("开发",52500,total-52500,37800+count+finalTokens,.61+spend+.49*completion,[
      span("模型 · 补丁",500,11000,30900,.58,[span("读取变更",2000,1400),span("检索引用",4000,2000),span("更新文件",8000,2000)]),
      span("创建分支",11700,1200),span("准备环境",13100,6400),
      span("测试",20000,51500,6900+count,.03+spend,[
        { ...span(retry ? "回归通过" : "回归失败",500,7000), id:"test",failed:!retry },
        span("修复",7800,25700,6900+count,.03+spend,[
          span("复现",200,14500,7500,.03,[
            span("模型 · 复查",200,3800,2600,.01,[span("执行回放",700,2800)]),
            span("二分查找",4300,10000,4900,.02,[
              span("模型 · 断言",200,3000,2100,.01,[span("运行用例",900,1800)]),
              span("分片 1",3500,3100,1400,.005,[span("模型 · 分片 1",100,2800,1400,.005,[span("检查分片 1",600,2000)])]),
              span("分片 2",6800,3000,1400,.005,[span("模型 · 分片 2",100,2700,1400,.005,[span("检查分片 2",600,1900)])]),
            ]),
          ]),
          span("模型 · 定位变更",15000,6700,8200,.11,[span("读取历史",1100,1200),span("写入变更",4700,1600)]),
          span("验证补丁",22000,3500),
        ]),
        span("执行测试",33800,7600),
        span("代码检查",41800,9400),
      ]),
      span("模型 · 发布确认",71500,10000,finalTokens,.49*completion),
    ]),
  ]);
  // Reveal each call when its actual start is reached. Keep IDs stable through reflow.
  function reveal(node: FlameSpan, available: number): FlameSpan {
    const ms = Math.min(node.ms,available);
    return { ...node, ms, running: running && ms === available,
      children: node.children?.filter(child => (child.startMs ?? 0) < ms)
        .map(child => reveal(child,ms - (child.startMs ?? 0))) };
  }
  return <AgentFlameGraph title="发布 v2.4" root={reveal(root,total)} onRetry={preview ? undefined : () => setRetry(true)}
    motion={preview ? "none" : "auto"} />;
}

const network: MetroStop[] = [
  { id: "question", label: "问题", x: 4.47, y: 11.40 },
  { id: "search", label: "检索", x: 14.61, y: 11.40 },
  { id: "read", label: "文档", x: 24.74, y: 11.40 },
  { id: "brief", label: "需求", x: 4.47, y: 50.00, below: true },
  { id: "split", label: "分工", x: 14.61, y: 50.00, side:"above-left", detail:"规划助手把修复任务交给开发助手，写作助手同步准备版本说明。" },
  { id: "branch", label: "分支", x: 24.74, y: 30.70 },
  { id: "fix", label: "开发", x: 34.87, y: 30.70, below: true },
  { id: "test", label: "测试", x: 45.00, y: 30.70 },
  { id: "track", label: "跟进", x: 34.87, y: 50.00, below: true },
  { id: "notes", label: "撰写", x: 24.74, y: 69.30, below: true },
  { id: "shots", label: "截图", x: 34.87, y: 69.30 },
  { id: "proof", label: "校对", x: 45.00, y: 69.30, side: "right" },
  { id: "help", label: "帮助文章", x: 55.00, y: 88.60, below: true },
  { id: "translate", label: "翻译", x: 65.13, y: 88.60 },
  { id: "publish", label: "发布文档", x: 75.26, y: 88.60, below: true },
  { id: "review", label: "评审", x: 55.00, y: 50.00, side:"above-right", detail:"汇合代码修改和文档，交给质检助手验证。" },
  { id: "e2e", label: "端到端", x: 75.26, y: 69.30, below: true },
  { id: "qa", label: "压测", x: 85.39, y: 69.30, below: true },
  { id: "stage", label: "预发布", x: 65.13, y: 50.00, below: true },
  { id: "sign", label: "签核", x: 85.39, y: 50.00, side: "right", status: "waiting", detail: "确认发布 v2.4 到演示环境。" },
  { id: "prod", label: "发布", x: 95.53, y: 30.70 },
];
const metroRoutes = [
  { id: "lead", label: "规划助手", model: "Claude Opus 5.5", stops: ["brief", "split", "track", "review", "stage", "sign", "prod"], times:[0,2,4,15,17,19,24] },
  { id: "dev", label: "开发助手", model: "GPT-5.5 Codex", stops: ["split", "branch", "fix", "test", "review"], times:[2,4,7,9,11] },
  { id: "writer", label: "写作助手", model: "Gemini 3 Pro", stops: ["split", "notes", "shots", "proof", "review"], times:[2,4,7,9,13] },
  { id: "research", label: "调研助手", model: "Claude Sonnet 5.5", stops: ["question", "search", "read", "fix"], times:[0,2,4,7] },
  { id: "qa", label: "质检助手", model: "GPT-5.5", stops: ["review", "e2e", "qa", "sign"], times:[13,15,17,19] },
  { id: "support", label: "支持助手", model: "Gemini 3 Flash", stops: ["proof", "help", "translate", "publish"], times:[9,11,13,15] },
];

function metroFrame(frame: number) {
  return metroRoutes.map(({times,...line}) => {
    const i = times.filter(time => time<=frame).length-1;
    return {...line, idle:i<0, at:line.stops[Math.max(i,0)], running:i>=0 && (i<times.length-1 || (line.id === "dev" && frame === times[i]))};
  });
}

export function AgentMetroMapPreview() {
  return <div inert className="w-[804px]"><AgentMetroMap title="发布 v2.4" motion="none" stops={network.map(s => ({...s,status:undefined}))} lines={metroFrame(11)} /></div>;
}

export function AgentMetroMapDemo() {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [decision, decide] = useState<MetroStop["status"]>("waiting");
  const [elapsed, advance] = useState(0);
  const [focused, focus] = useState(false);
  useEffect(() => {
    if (reduced || focused) return;
    const timer = window.setInterval(() => advance(t => decision === "waiting" ? (t+1)%30 : Math.min(t+1,24)),1000);
    return () => window.clearInterval(timer);
  },[reduced,focused,decision]);
  const frame = reduced ? decision === "approved" ? 24 : 19 : elapsed;
  const stops = network.map(s => s.id === "sign" ? { ...s, status:frame >= 24 && decision === "waiting" ? undefined : decision } : s);
  const lines = metroFrame(frame);
  return <div className="w-full min-w-0" onFocusCapture={() => focus(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) focus(false); }}>
    <AgentMetroMap title="发布 v2.4" stops={stops} lines={lines} onDecision={(_,ok) => {
      decide(ok ? "approved" : "rejected");
      if (ok && frame>=19) advance(24);
    }} />
  </div>;
}

const overlapPeople = [
  ["林悦","Codex"], ["周宁","Claude Code"], ["陈言","Claude Code"], ["贺明","Gemini CLI"], ["李晗","Claude Code"],
  ["唐佳","Gemini CLI"], ["李晗","Codex"], ["王睿","Claude Code"], ["叶青","Codex"], ["孙敏","Claude Code"],
];
function OverlapLogo({ model }: { model:string }) {
  if (model === "Claude Code") return <svg aria-hidden width="14" height="14" viewBox="0 0 12 12" stroke="currentColor" className="text-fg-red-400" strokeWidth="1.2" strokeLinecap="round">
    {Array.from({length:12}, (_,i) => <path key={i} d={i%2 ? "M6 6V1.5" : "M6 6V.6"} transform={"rotate("+(30*i+8)+" 6 6)"} />)}
  </svg>;
  if (model === "Gemini CLI") return <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="currentColor" className="text-fg-blue-500">
    <path d="M8 0Q9 7 16 8Q9 9 8 16Q7 9 0 8Q7 7 8 0Z" />
  </svg>;
  return <svg aria-hidden width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" className="text-fg-black" strokeWidth="1.25">
    {Array.from({length:6}, (_,i) => <path key={i} transform={"rotate("+i*60+" 8 8)"} d="M6 8V4a3 3 0 0 1 5.6-1.4" />)}
  </svg>;
}

function OverlapScene({ preview = false }: {preview?:boolean}) {
  return <AgentOverlapMap title="协作冲突" motion={preview ? "none" : "auto"} agents={overlapPeople.map(([name,model],i) => {
    return { name, model, id:String(i), side: i < 5 ? "left" : "right", logo:<OverlapLogo model={model} /> };
  })} conflicts={[
    { id: "file", agents:["0","5","6"], severity:"decision", label:"同一文件", detail:"三位助手都在修改 billing/invoice.ts，请确定合并顺序。" },
    { id: "sync", agents:["1","5"], severity:"warning", label:"未同步", detail:"周宁已更新价格编号，唐佳的助手仍使用旧编号。" },
    { id: "limit", agents:["0","1"], severity:"decision", label:"规则冲突", detail:"周宁将专业版上限调至 50 席，林悦的通知邮件仍写着 25 席。" },
    { id: "rounding", agents:["3","5"], severity:"decision", label:"计算冲突", detail:"贺明的助手逐行取整，唐佳的助手在汇总发票后取整。" },
    { id: "colors", agents:["2","6"], severity:"info", label:"同一文件", detail:"李晗和陈言的助手都修改了 tokens/colors.css。" },
    { id: "config", agents:["2","7"], severity:"info", label:"同一文件", detail:"王睿和陈言的助手都修改了 tailwind.config.ts。" },
    { id: "plans", agents:["1","4"], severity:"warning", label:"重复任务", detail:"李晗和周宁的助手都在制作套餐对比表。" },
    { id: "guide", agents:["3","8"], severity:"warning", label:"重复任务", detail:"叶青和贺明的助手都在撰写按量计费指南。" },
  ]} />;
}
export function AgentOverlapMapDemo() { return <OverlapScene />; }
export function AgentOverlapMapPreview() { return <div inert className="w-[720px]"><OverlapScene preview /></div>; }

type Work = AgentQueueJob & { cancelled?:boolean; created:number; started?:number; ended?:number; ticks:number };
type QueueState = { jobs:Work[]; tick:number; depth:number[]; limited:boolean[] };

// One sample per second, with tenths of a second for animated jobs.
const historyDepth = [
  5,12,13,14,15,16,15,15,14,12,12,11,8,9,7,7,6,4,5,3,3,2,2,0,
  0,4,4,2,2,0,0,0,1,2,3,10,11,12,13,14,13,13,13,11,10,10,8,7,
  7,6,5,5,4,3,4,2,1,2,1,5,5,3,3,3,4,4,5,6,8,15,16,17,
  18,19,20,19,17,16,16,15,13,13,11,12,11,9,9,7,6,7,4,5,3,4,4,4,
  2,
];
const jobLabels = ["更新路线图","索引文档","汇总客户反馈","检查链接","生成会议摘要","修复构建","整理问题清单","起草回复"];
function createJob(i:number,created:number):Work {
  if (i === 140) return {id:String(i),created,status:"waiting",title:"向支持组发送摘要",kind:"tool",source:"Slack",ticks:14};
  if (i === 141) return {id:String(i),created,status:"waiting",title:"归类 12 封客服邮件",kind:"model",source:"Gmail",ticks:21};
  const title = jobLabels[i%jobLabels.length];
  const model = [2,4,7].includes(i%jobLabels.length);
  return { id:String(i),created,status:"waiting",title,kind:model ? "model" : "tool",
    ticks:14+i%16,high:i%11 === 0,detail:"任务 #"+i+" · "+title };
}

function startQueue(): QueueState {
  const past = Array.from({length:134},(_,i):Work => {
    const ended = i<57 ? -1190+i*10 : -594+Math.floor((i-57)*7.7);
    const started = ended - 20;
    return {...createJob(i,started-(i%13+1)*10),started,ended,status:i%53 === 0 ? "failed" : "done"};
  });
  const live:Work[] = [
    {id:"134",title:"更新路线图",status:"running",kind:"tool",worker:1,started:-1,created:-20,progress:5,ticks:20,detail:"把已排期事项写入项目路线图。"},
    {id:"135",title:"索引 240 份文档 · 5/5",status:"running",kind:"tool",source:"pgvector",worker:2,started:-4,created:-24,progress:28,ticks:14,detail:"将最后 48 份文档写入检索索引。"},
    {id:"136",title:"索引 240 份文档 · 4/5",status:"running",kind:"tool",source:"pgvector",worker:3,started:-13,created:-31,progress:86,ticks:15,detail:"处理第 145 至 192 份文档。"},
    {id:"137",title:"起草重点客户回复",status:"running",kind:"model",worker:4,started:-5,created:-8,progress:24,ticks:21,high:true,detail:"结合服务记录为重点客户起草回复。"},
    {id:"138",title:"创建 PR #500",status:"waiting",kind:"tool",created:-16,ticks:17,detail:"为登录页修复创建合并请求。"},
    {id:"139",title:"评估销售线索",status:"waiting",kind:"model",created:-11,ticks:23,detail:"根据最近的沟通记录评估采购意向。"},
  ];
  return {jobs:[...past,...live],tick:0,depth:historyDepth,limited:historyDepth.map((_,i) => i<6 || i>=31 && i<40 || i>=65 && i<74)};
}

function advanceQueue(state:QueueState,workers:number,paused:boolean):QueueState {
  const tick = state.tick+1;
  const limited = tick%320 >= 230;
  const jobs = state.jobs.map((job):Work => {
    if (limited || job.status !== "running") return job;
    const progress = (job.progress ?? 0) + 100/job.ticks;
    return progress >= 99.99 ? {...job,status:Number(job.id)%23 === 0 ? "failed" : "done",ended:tick,progress:100} : {...job,progress};
  });
  if (jobs.length < 270 && tick%7 === 0) jobs.push(createJob(jobs.length,tick));
  const waiting = jobs.filter(j => j.status === "waiting").sort((a,b) => Number(!!b.high)-Number(!!a.high));
  const occupied = new Set(jobs.filter(j => j.status === "running").map(j => j.worker));
  for (let worker = 1; !paused && !limited && worker <= workers && waiting.length && occupied.size < workers; worker++) {
    if (occupied.has(worker)) continue;
    const next = waiting.shift()!;
    jobs[jobs.indexOf(next)] = {...next,status:"running",started:tick,progress:0,worker};
    occupied.add(worker);
  }
  return {jobs,tick,
    limited:tick%10 ? state.limited : [...state.limited.slice(-96),limited],
    depth:tick%10 ? state.depth : [...state.depth.slice(-96),waiting.length]};
}

export function AgentQueuePreview() {
  return <div inert className="w-[756px]"><QueueScene preview /></div>;
}

export function AgentQueueDemo() {
  return <QueueScene />;
}

function QueueScene({preview=false}:{preview?:boolean}) {
  const [workers,setWorkers] = useState(4);
  const [paused,setPaused] = useState(false);
  const [state,update] = useState(startQueue);
  const finished = state.jobs.length === 270 && state.jobs.every(j => j.ended !== undefined);
  const draining = paused && state.jobs.some(job => job.status === "running");
  useEffect(() => {
    if (preview || (paused && !draining) || finished) return;
    const timer = setInterval(() => update(prev => advanceQueue(prev,workers,paused)),100);
    return () => clearInterval(timer);
  },[preview,paused,workers,finished,draining]);
  const waits = state.jobs.flatMap(job => job.started === undefined ? [] : [(job.started-job.created)/10]).sort((a,b)=>a-b);
  const limited = state.tick%320;
  return <AgentQueue title="智能体作业" workers={workers} onWorkersChange={setWorkers} paused={paused} onPausedChange={setPaused}
    motion={preview ? "none" : "auto"}
    onCancel={id => update(prev => ({ ...prev,jobs:prev.jobs.map(job => job.id === id ? { ...job,status:"done",cancelled:true,ended:prev.tick } : job) }))}
    onMoveToFront={id => update(prev => {
      const first = prev.jobs.find(job => job.id === id && job.status === "waiting");
      return first ? { ...prev,jobs:[{ ...first,high:true },...prev.jobs.filter(job => job !== first)] } : prev;
    })}
    onReplay={finished ? () => { update(startQueue()); setWorkers(4); setPaused(false); } : undefined}
    workerIcons={["Claude Code","Codex","Gemini CLI","Claude Code","Codex","Claude Code"].map((model,i) => <OverlapLogo key={i} model={model} />)}
    workerNames={["Sonnet 5.5","GPT-6 Sol","Gemini 3.8 Flash","Haiku 5","Codex","Opus 5.5"]}
    limitedFor={finished || limited<230 ? 0 : Math.ceil((320-limited)/10)} limitedHistory={state.limited}
    jobs={state.jobs.filter(job => !job.cancelled).map(job => ({...job,
      icon:job.source === "pgvector" ? <svg aria-hidden width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.3" className="text-fg-blue-700">
        <ellipse cx="8" cy="4" rx="4.5" ry="2"/><path d="M3.5 4v8a4.5 2 0 0 0 9 0V4M3.5 8a4.5 2 0 0 0 9 0"/>
      </svg> : job.icon,
      attempt:1,maxAttempts:3,waited:((job.started ?? state.tick)-job.created)/10,seconds:((job.ended ?? state.tick)-(job.started ?? job.created))/10}))}
    depth={state.depth} waitP95={waits[Math.ceil(waits.length*.95)-1] ?? 0}
    throughput={state.jobs.filter(j => !j.cancelled && j.ended !== undefined && j.ended>state.tick-600).length} />;
}

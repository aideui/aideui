"use client";

import { useEffect, useRef, useState } from "react";
import { AgentGraph, AgentHandoff, AgentLanes, type AgentGraphNode, type LaneBlock } from "@aideui/core";
import { CardBold, ChartSquareLinear, ChatRoundLineLinear, CodeLinear, DocumentTextLinear, FolderOpenLinear, MagniferLinear, StarsLinear, UserLinear, UsersGroupRoundedLinear } from "@aideui/core/icons";

const action = "rounded-lg border border-fg-grey-200 bg-background px-3 py-2 text-xs text-fg-black hover:bg-fg-grey-100";
const nodes: AgentGraphNode[] = [
  { id: "me", name: "你", kind: "user", icon: <UserLinear size={16} />, x: 29, y: 18.7 },
  { id: "lead", name: "调度助手", detail: "Opus 5.5", kind: "agent", icon: <StarsLinear size={24} />, x: 50, y: 50 },
  { id: "writer", name: "撰稿助手", detail: "Sonnet 5.5", kind: "agent", icon: <DocumentTextLinear size={20} />, x: 37.3, y: 35.4 },
  { id: "research", name: "调研助手", detail: "Sonnet 5.5", kind: "agent", icon: <MagniferLinear size={20} />, x: 62.7, y: 35.4 },
  { id: "code", name: "开发助手", detail: "GPT-6 Sol", kind: "agent", icon: <CodeLinear size={20} />, x: 37.3, y: 64.6 },
  { id: "data", name: "分析助手", detail: "Gemini 3.8 Pro", kind: "agent", icon: <ChartSquareLinear size={20} />, x: 62.7, y: 64.6 },
  { id: "notes", name: "Notion", kind: "tool", icon: <FolderOpenLinear size={16} />, x: 62.7, y: 13.5 },
  { id: "chat", name: "Slack", kind: "tool", icon: <ChatRoundLineLinear size={16} />, x: 9, y: 35.4 },
  { id: "web", name: "搜索", kind: "tool", icon: <MagniferLinear size={16} />, x: 85, y: 35.4 },
  { id: "repo", name: "GitHub", kind: "tool", icon: <CodeLinear size={16} />, x: 26, y: 82 },
  { id: "crm", name: "HubSpot", kind: "tool", icon: <UsersGroupRoundedLinear size={16} />, x: 85, y: 64.6 },
  { id: "db", name: "数据库", kind: "tool", icon: <ChartSquareLinear size={16} />, x: 62.7, y: 86 },
  { id: "stripe", name: "Stripe", kind: "tool", icon: <CardBold size={16} />, x: 10, y: 64.6 },
];
const connections = [
  ["me","lead"], ["lead","writer"], ["lead","research"], ["lead","code"], ["lead","data"],
  ["writer","chat"], ["writer","notes"], ["research","notes"], ["research","web"], ["writer","me"], ["lead","chat"],
  ["code","repo"], ["code","stripe"], ["data","crm"], ["data","db"],
].map(([from, to]) => ({ from, to }));
const events: [string,string,string,number,number][] = [
  ["me","lead","准备发布新套餐",3,4],
  ["lead","research","整理同类套餐对比",9,12],
  ["data","db","统计各套餐使用量",14,15],
  ["research","web","检索竞品资料",17,16],
  ["code","stripe","接入套餐结算",22,20],
  ["notes","research","已保存对比结果",25,22],
  ["crm","data","已汇总客户升级记录",28,24],
  ["writer","me","确认发布公告",30,26],
  ["writer","me","等待确认公告",31,26],
  ["repo","code","结算测试未通过",32,27],
  ["code","repo","修复结算测试",34,29],
  ["repo","code","测试通过",35,30],
  ["code","lead","已提交修复",37,32],
  ["lead","me","套餐发布材料已整理",38,33],
];

function graphFrame(step: number, confirmed: string[] = []) {
  const index = step % events.length;
  const [from,to,label,,cents] = events[index];
  const cycle = Math.floor(step/events.length);
  // Charge each event's increment to the assistant handling the call.
  const usage = new Map<string, { cents: number; calls: number }>();
  events.forEach(([source, target,, count, amount], i) => {
    const owner = nodes.some(n => n.kind === "agent" && n.id === source) ? source : target;
    const totals = usage.get(owner) ?? { cents: 0, calls: 0 };
    const repeats = cycle + Number(i <= index);
    totals.cents += (amount - (events[i-1]?.[4] ?? 0)) * repeats;
    const expired = Math.max(0, Math.floor((step - 60 - i) / events.length) + 1);
    totals.calls += (count - (events[i-1]?.[3] ?? 0)) * (repeats - expired);
    usage.set(owner, totals);
  });
  const requests = (n: AgentGraphNode): AgentGraphNode => {
    if (n.kind !== "agent") return n;
    const needsYou = !confirmed.includes(n.id) && (n.id === "writer" && (index === 7 || index === 8) || n.id === "data" && index === 6);
    const error = n.id === "code" && index === 9;
    const done = index >= ({lead:13,writer:9,research:5,data:6,code:12}[n.id] ?? 13);
    const status = error ? "error" : needsYou ? "idle" : done ? "done" : index === 0 && n.id !== "lead" ? "idle" : "working";
    const tasks: Record<string,string> = {
      lead: done ? "已汇总发布材料" : "等待四名助手的结果",
      writer: needsYou ? "是否将公告发到发布频道？" : done ? "公告已整理" : "撰写套餐发布公告",
      research: done ? "对比结果已写入 Notion" : "整理同类套餐对比",
      code: done ? "修复已提交" : error ? "结算测试未通过" : index >= 10 ? "修复并重新检查结算逻辑" : "搭建套餐页与结算流程",
      data: needsYou ? "等待确认客户摘要" : done ? "客户摘要已交给调度助手" : "统计各套餐使用量与升级人数",
    };
    const totals = usage.get(n.id);
    return {...n, needsYou, status, activity: tasks[n.id],
      cost: "$"+((totals?.cents ?? 0)/100).toFixed(2),
      callsPerMinute: totals?.calls ?? 0 };
  };
  const activeNodes = nodes.filter(n => n.id !== "stripe" || index >= 4).map(n =>
    n.id === "stripe" && index === 13 ? {...n, leaving:true} : requests(n));
  return {
    nodes: activeNodes,
    connections: connections.filter(link => activeNodes.some(n => n.id === link.to)),
    event: {id: step,from,to,label},
    callsPerMinute: Array.from(usage.values()).reduce((sum, item) => sum + item.calls, 0),
    cost: "$"+((cycle*33+cents)/100).toFixed(2),
  };
}

export function AgentGraphPreview() {
  return <div inert className="w-full min-w-0"><AgentGraph {...graphFrame(8)} event={undefined} motion="none" /></div>;
}

export function AgentGraphDemo() {
  const [run, restart] = useState(0);
  const [step, advance] = useState(0);
  const [playing, play] = useState(true);
  const [review, show] = useState<string>();
  const [inspecting, inspect] = useState<string>();
  const scene = useRef<HTMLDivElement>(null);
  const reviewing = useRef(false);
  useEffect(() => {
    if (review) {
      scene.current?.querySelector<HTMLButtonElement>("[data-request] button")?.focus();
    } else if (reviewing.current && inspecting) {
      const dialog = scene.current?.querySelector('[role="dialog"]');
      (dialog?.querySelector<HTMLButtonElement>("[data-graph-review]") ?? dialog?.querySelector("button"))?.focus();
    }
    reviewing.current = !!review;
  }, [review, inspecting]);
  const [confirmed, confirm] = useState<string[]>([]);
  useEffect(() => {
    if (!playing || inspecting || review) return;
    const timer = window.setTimeout(() => advance(n => n + 1), 1000);
    return () => window.clearTimeout(timer);
  }, [playing, inspecting, review, step]);
  return <div ref={scene} className="mx-auto w-full min-w-0 max-w-[756px] space-y-3 text-[13px] leading-5 text-fg-black [&>div>button]:tracking-[0.04em] [&>div>button]:cursor-pointer [&>div>button:focus-visible]:outline-2">
    <div className="flex flex-wrap gap-2">
      <button type="button" className={action} onClick={() => play(!playing)}>{playing ? "暂停" : "播放"}</button>
      <button type="button" className={action} disabled={!!review} onClick={() => { play(false); if (inspecting) { restart(run+1); inspect(undefined); } advance(step + 1); }}>下一事件</button>
      <button type="button" className={action} onClick={() => { restart(n => n + 1); play(false); advance(0); inspect(undefined); show(undefined); confirm([]); }}>重置</button>
    </div>
    <AgentGraph key={run} {...graphFrame(step,confirmed)} onInspect={id => { inspect(id); show(undefined); }} onReview={show} />
    {review && <div role="group" aria-label="确认请求" data-request="" onKeyDown={e => {
      if (e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); show(undefined); }
    }} className="flex flex-wrap items-center gap-2 rounded-lg border border-fg-grey-200 p-3">
      <p className="mr-auto">{review === "data" ? "确认分析助手生成的客户摘要？" : "确认将套餐公告发到发布频道？"}</p>
      <button type="button" className={action} onClick={() => show(undefined)}>稍后</button>
      <button type="button" className={action} onClick={() => { confirm([...confirmed,review]); show(undefined); }}>{review === "data" ? "确认摘要" : "确认公告"}</button>
    </div>}
  </div>;
}

const people = [
  { id: "research", name: "调研助手", model: "Research", role: "查找来源，核对事实并提炼要点。", task: "准备版本更新说明", cost: "$1.24" },
  { id: "writer", name: "撰稿助手", model: "Writer", role: "根据材料和产品语气撰写初稿。", cost: "$0.57" },
  { id: "review", name: "审核助手", model: "Reviewer", role: "发布前逐条检查表述与依据。", cost: "$0.36" },
];

export function AgentHandoffDemo() {
  return <HandoffScene />;
}

export function AgentHandoffPreview() {
  return <div inert className="w-full max-w-[804px]"><HandoffScene preview /></div>;
}

function HandoffScene({ preview = false }: { preview?: boolean }) {
  const tasks = [{ id: "docs", title: "整理迁移文档" }, { id: "notes", title: "核对版本号" }, { id: "source", title: "补充引用" }];
  const [assigned, setAssignments] = useState<Record<string, string>>({});
  const [restored, restore] = useState<Record<string, string[]>>({});
  const [step, advance] = useState(0);
  useEffect(() => {
    if (preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = Date.now();
    const timer = window.setInterval(() => {
      const seconds = media.matches ? 43 : Math.floor((Date.now()-start)/1000);
      advance(seconds);
      if (seconds >= 43) window.clearInterval(timer);
    }, 500);
    return () => window.clearInterval(timer);
  }, [preview]);

  const jobs = [
    { title:"回复流失客户", file:"reply-brief.md", time:step },
    { title:"撰写发布公告", file:"launch-brief.md", time:step-27 },
  ];
  function packets(review: boolean) {
    return jobs.filter(j => j.time >= (review ? 11 : 6)).reverse().map(({title,file,time}) => {
      const passing = time === (review ? 11 : 6);
      const sent = review ? ["回复初稿","语气规范","两条引用"] : [file,"12 份资料","备选方案","3 条用户反馈"];
      return { id:file+(review ? "-review" : "-draft"),title, sent, received: time >= 16 ? sent.slice(0,-1) : sent,
        passing, status: passing ? "正在交接" : time >= 16 ? undefined : time >= 12 ? "审核助手正在核对" : "撰稿助手正在起草" };
    });
  }
  const transfers = [
    { from:"research", to:"writer", packets:[
      ...packets(false),
      { id:"refund", title:"退款回复模板", sent:["50 条回复","退款政策"], received:["50 条回复","退款政策"] },
      { id:"api", title:"接口更新说明", sent:["endpoints.yaml","3 个示例","迁移指南"], received:["endpoints.yaml","3 个示例"] },
      { id:"faq", title:"新手引导邮件", sent:["新手指南","使用难点"], received:["新手指南","使用难点"] },
    ] },
    { from:"writer", to:"review", packets:[
      ...packets(true),
      { id:"draft", title:"退款回复模板", sent:["回复草稿","语气规范"], received:["回复草稿","语气规范"] },
      { id:"notes", title:"接口更新说明", sent:["第二版草稿","3 个示例"], received:["第二版草稿","3 个示例"] },
      { id:"article", title:"新手引导邮件", sent:["邮件初稿","原始工单","产品说明"], received:["邮件初稿"] },
    ] },
  ];
  const roles = [
    "查找可靠来源，核对关键事实，再整理出写作要点。",
    "根据调研材料撰写初稿，沿用团队的产品用语。",
    "发布前逐条对照原始资料，核实文中的每个说法。",
  ];
  return <AgentHandoff motion={preview ? "none" : "auto"} compactQueue waiting={tasks.filter(w => !assigned[w.id])}
    className={preview ? "[&_*]:animate-none! [&_*]:transition-none!" : undefined}
    onAssign={(id, target) => setAssignments(prev => ({ ...prev, [id]: target }))}
    onRestore={(id, item) => restore(prev => ({ ...prev, [id]: [...(prev[id] ?? []), item] }))}
    agents={people.map((a,i) => {
      const working = jobs.find(j => j.time >= [1,7,12][i] && j.time < [5,10,16][i]);
      const cost = [124,57,30][i] + jobs.filter(j => j.time >= [3,8,14][i] && (!i || j.file === "launch-brief.md")).length;
      const assignedTitles = tasks.filter(w => assigned[w.id] === a.id).map(w => w.title);
      return { ...a, role:roles[i], model:["Opus 5.5","GPT-5","Gemini Pro"][i], cost:"$"+(cost/100).toFixed(2),
        activity:working && ["查阅资料","撰写初稿","核对依据"][i],
        task:[working?.title, ...assignedTitles, !working && a.task].filter(Boolean).join(" · ") || undefined };
    })}
    transfers={transfers.map(route => ({ ...route, packets:route.packets.map(p => ({ ...p,
      received:[...p.received, ...(restored[p.id] ?? [])] })) }))} />;
}

const lanes = [...people, { id:"ops", name:"运营助手" }].map((agent,i) => ({
  ...agent, model:["Opus 5.5","Sonnet 5.5","GPT-6 Sol","Gemini 3.8 Flash"][i],
  icon:[<MagniferLinear key="search" size={14} />,<DocumentTextLinear key="doc" size={14} />,
    <CodeLinear key="review" size={14} />,<StarsLinear key="ops" size={14} />][i],
}));
const minute = 60000;

export function AgentLanesDemo() {
  return <LanesScene />;
}

export function AgentLanesPreview() {
  return <div inert className="w-full max-w-[760px]"><LanesScene preview /></div>;
}

function LanesScene({ preview = false }: { preview?: boolean }) {
  const [revision,reset] = useState(0);
  const [time,seek] = useState(30);
  const root = useRef<HTMLDivElement>(null);
  const [playing,play] = useState(true);
  const [decision,decide] = useState<{ ok:boolean; at:number }>();
  const clock = preview ? 37 : time;
  const ended = clock >= 47;
  const control = action + " cursor-pointer tracking-[0.04em] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-40";
  useEffect(() => {
    if (!playing || preview || ended) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const timer = window.setInterval(() => {
      if (reduced.matches) return;
      seek(previous => decision ? Math.min(47,previous + .25) : previous >= 37 ? 30 : Math.min(37,previous + .25));
    }, 250);
    return () => window.clearInterval(timer);
  },[playing,preview,decision,revision,ended]);
  const handed = clock >= 34;
  const blocks: LaneBlock[] = [
    { id:"price", laneId:"research", title:"竞品定价", start:3*minute, end:14*minute, status:"done",
      tools:<><MagniferLinear size={12}/><DocumentTextLinear size={12}/></>,description:"已整理竞品的订阅价格与团队套餐，交给撰稿助手。" },
    { id:"visit", laneId:"research", title:"用户访谈", start:21*minute, status:"running",
      tools:<><DocumentTextLinear size={12}/><ChatRoundLineLinear size={12}/></>,description:"正在汇总试用团队对定价页的反馈。" },
    { id:"page", laneId:"writer", title:"起草定价页", start:15*minute, fromId:"price", status:handed ? "done" : "running", end:handed ? 34*minute : undefined,
      tools:<><StarsLinear size={12}/><DocumentTextLinear size={12}/></>,description:handed ? "定价页草稿已交给审核助手。" : "根据竞品价格起草新套餐说明。" },
    { id:"pr", laneId:"review", title:"PR #482 账单", start:minute, end:11*minute, status:"done",tools:<CodeLinear size={12}/> },
    { id:"copy", laneId:"review", title:"审核定价文案", start:34*minute, fromId:"page", status:"running",tools:<DocumentTextLinear size={12}/> },
    { id:"sync", laneId:"ops", title:"同步客户资料", start:3*minute, end:9.5*minute, status:"failed",
      tools:<UsersGroupRoundedLinear size={12}/>, description:"客户系统连接已超时，未写入新数据。" },
    { id:"rotate", laneId:"ops", title:"轮换 API 密钥", start:18*minute, status:decision ? decision.ok ? "running" : "failed" : "waiting",
      end:decision && !decision.ok ? decision.at*minute : undefined,tools:<><CardBold size={12}/><CodeLinear size={12}/></>,
      description:decision ? decision.ok ? "已批准，正在轮换密钥并重新连接任务。" : "已驳回，继续使用原密钥。" : "轮换生产环境的 Stripe 和 OpenAI 密钥？任务将在约 30 秒后重新连接。" },
  ];
  return <div ref={root} className="mx-auto w-full min-w-0 max-w-[760px]">
    <AgentLanes key={revision} lanes={lanes} now={clock*minute} duration={30*minute} blocks={blocks}
      motion={preview ? "none" : "auto"}
      onSelect={() => play(false)}
      onDecision={(_,ok) => { decide({ok,at:clock}); play(false); }}
      windowControls={!preview && <>
        <button type="button" className={control} disabled={ended} onClick={() => play(!playing)}>{ended ? "已结束" : playing ? "暂停" : "继续"}</button>
        <button type="button" className={control} disabled={ended} onClick={() => { play(false); seek(n => Math.min(47,n+1)); }}>推进一分钟</button>
        <button type="button" className={control} onClick={() => {
          reset(n => n+1); seek(30); decide(undefined); play(true);
          requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>("header button")?.focus());
        }}>重置</button>
      </>} />
    <span role="status" className="sr-only">{decision && (decision.ok ? "已批准密钥轮换" : "已驳回密钥轮换")}</span>
  </div>;
}

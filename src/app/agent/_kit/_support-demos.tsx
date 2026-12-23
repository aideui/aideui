"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Avatar, AgentRouter, AgentWorkbench, CollaborationStream, type CollaborationMessage } from "@aideui/core";
import { CalendarLinear, FolderOpenLinear, LetterLinear } from "@aideui/core/icons";

const action = "rounded-lg border border-fg-grey-200 px-3 py-2 text-xs text-fg-black hover:bg-fg-grey-50";
const requests = [
  {id:"4821",sender:"沈琳 · 邮件",channel:"mail" as const,subject:"订单 #4821 退款",body:"同一笔订单扣了两次款，请帮我退回其中一笔。",confidence:.94,destination:"billing",tags:["退款"]},
  {id:"4822",sender:"周成 · 聊天",channel:"chat" as const,subject:"重置密码后无法登录",body:"重置链接可以打开，但用新密码仍然无法登录。",confidence:.9,destination:"tech",tags:["登录","紧急"],alerts:["紧急"]},
  {id:"4824",sender:"启明科技 · 工单",channel:"ticket" as const,subject:"300 个席位报价",body:"需要 300 个席位的年度报价，包含单点登录。",confidence:.92,destination:"sales",tags:["报价"]},
  {id:"4823",sender:"田恬 · 邮件",channel:"mail" as const,subject:"删除我的全部数据",body:"请删除我的账号和所有关联记录，并告知处理结果。",confidence:.48,destination:"tech",tags:["隐私"]},
];
const routed = [
  {id:"invoice",sender:"王凯 · 聊天",channel:"chat" as const,subject:"修改发票地址",body:"请修改下个月账单的开票地址。",confidence:.96,destination:"billing",tags:["发票"]},
  {id:"error",sender:"自动告警 · 工单",channel:"ticket" as const,subject:"接口返回 502",body:"导出请求持续返回 502。",confidence:.88,destination:"tech",tags:["故障","API"],alerts:["故障"]},
];
const routingSteps = [
  [0,"queued",3000],[0,"routing",2000],[1,"queued",4000],[1,"routing",2000],
  [2,"queued",4000],[2,"routing",2000],[3,"queued",4000],[3,"routing",2000],[3,"review",5000],
] as const;

export function AgentRouterPreview() {
  return <div inert className="w-full max-w-[760px]"><RouterScene preview /></div>;
}

export function AgentRouterDemo() {
  return <RouterScene />;
}

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(change: () => void) {
  const media = window.matchMedia(motionQuery);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}

function RouterScene({preview = false}:{preview?:boolean}) {
  const [step,seek] = useState(preview ? 4 : 5);
  const [first,initial] = useState(true);
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [manual,play] = useState<boolean>();
  const playing = manual ?? !reduced;
  const [inspecting,inspect] = useState(false);
  const [overrides,assign] = useState<Record<string,string>>({});
  const [columns,switchView] = useState(false);
  const [index,phase,delay] = routingSteps[step];
  useEffect(() => {
    if (preview || inspecting || !playing) return;
    const timer = window.setTimeout(() => {
      initial(false);
      seek((step+1)%routingSteps.length);
    },first ? 650 : delay);
    return () => window.clearTimeout(timer);
  },[preview,first,step,delay,playing,inspecting]);
  const request = requests[index];
  const agents = [["billing","账务","Claude Sonnet"],["tech","技术支持","GPT-5"],["sales","销售","Gemini 2.5 Flash"]] as const;
  const history = [...requests.slice(0,index+(overrides[request.id] ? 1 : 0)).reverse(),...routed].map(r=>({
    ...r,destination:overrides[r.id] ?? r.destination,reason:overrides[r.id] ? "已人工改派" : "根据请求主题和内容分派",
    processing:(r.id==="4824" || (r.id==="4822" && index===2)) && !overrides[r.id],
  }));
  return <AgentRouter title="支持收件箱" count={history.length} model="Claude Haiku" request={request} confidence={request.confidence} destination={request.destination}
    motion={preview || reduced ? "none":"auto"}
    phase={phase} history={history} layout={columns ? "columns":"lanes"} assignedTo={overrides[request.id]} onInspectChange={inspect}
    onReroute={(id,to)=>{assign(prev=>({...prev,[id]:to}));play(false);}}
    controls={!preview && <>
      <button type="button" className={action} onClick={()=>play(!playing)}>{playing ? "暂停":"继续"}</button>
      <button type="button" className={action} onClick={()=>{
        if (index===requests.length-1) assign({});
        play(false); initial(false); seek(((index+1)%requests.length)*2);
      }}>{index===requests.length-1 ? "重置演示":"下一条请求"}</button>
      <button type="button" className={action} aria-pressed={columns} onClick={()=>switchView(!columns)}>{columns ? "上下布局":"左右布局"}</button>
    </>}
    agents={agents.map(([id,name,model])=>{
      const assigned = history.filter(r=>r.destination===id);
      const match = request.destination===id;
      const scope = {billing:"支付和退款",tech:"登录和故障",sales:"套餐和报价"}[id];
      const working = phase!=="review" && assigned[0] && assigned[0].id===history[0].id && index>0;
      const activity = working ? {billing:"正在核对扣款明细",tech:"正在核对重置链接",sales:"正在准备企业报价"}[id] : "等待任务";
      return {id,name,model,score:match ? request.confidence : (1-request.confidence)/2,
        reason:match ? (request.confidence<.8 ? "删除账号和数据需人工确认" : "请求涉及"+scope) : "未明确涉及"+scope,
        queue:assigned.length+(id==="tech" ? working ? 2 : 1 : 0), working,activity};
    })}/>;
}

const steps = [
  { label: "阅读林悦的请求" },
  { label: "读取第四季度预算表", file: "第四季度预算.xlsx" },
  { label: "查看周远下周日程", toolId: "calendar" },
  { label: "预订周二 10:30 – 11:00", toolId: "calendar" },
  { label: "向周远共享第四季度预算表", file: "第四季度预算.xlsx", toolId: "drive" },
  { label: "向周远发送会议邀请", toolId: "mail" },
];

export function AgentWorkbenchPreview() {
  return <div inert className="w-[804px]"><WorkbenchScene preview/></div>;
}

export function AgentWorkbenchDemo() {
  return <WorkbenchScene/>;
}

function WorkbenchScene({preview=false}:{preview?:boolean}) {
  const [count, set] = useState(preview ? steps.length : 1);
  const [inspecting,inspect] = useState(false);
  const [manual,play] = useState<boolean>();
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const playing = manual ?? !reduced;
  const complete = count>steps.length;
  useEffect(()=>{
    if(preview || complete || !playing || inspecting)return;
    const timer=window.setTimeout(()=>set(n=>n+1),[0,900,1200,1800,1400,1750,2250][count]);
    return ()=>window.clearTimeout(timer);
  },[preview,complete,playing,inspecting,count]);
  return <div className="relative mx-auto w-full min-w-0 max-w-[804px]">
    <AgentWorkbench subtitle="使用你的办公账户" requester="林悦" avatar={<Avatar src="/images/blocks/people/lin-yue.jpg" size="sm" initials="林" />}
      model="Claude Sonnet 4.5" approvalPolicy="发送邮件前" startedAt="09:41" motion={preview || reduced || !playing || inspecting ? "none" : "auto"} onInspectChange={inspect}
      prompt="请在下周找半小时和周远开会，提前把第四季度预算表发给他，方便他在会前核对。" assistant="办公助手" steps={steps.slice(0, count)} complete={complete}
      files={[{ name: "第四季度预算.xlsx", detail: "48 KB" }, { name: "启动会简报.docx", detail: "6 页" }, { name: "供应商合同.pdf", detail: "12 页" }]}
      tools={[
        { id: "mail", name: "邮箱", when:complete?"刚刚":"2 小时前", icon: <LetterLinear color="var(--fg-red)" size={16} />, scope: "读取与发送 · 林悦", activity: complete ? "已向周远发送会议邀请" : count === 6 ? "正在向周远发送邀请" : "已发送周报" },
        { id: "calendar", name: "日历", when:count>3?"刚刚":"昨天", icon: <CalendarLinear color="var(--fg-violet-500)" size={16} />, scope: "查询与预订 · 工作", activity: count > 4 ? "已预订周二 10:30 – 11:00" : count === 4 ? "预订周二 10:30 – 11:00" : count===3 ? "查询下周日程" : "查看本周安排" },
        { id: "drive", name: "云盘", when:count>5?"刚刚":"周一", icon: <FolderOpenLinear color="var(--fg-green-600)" size={16} />, scope: "读取与共享 · 财务", activity: count > 5 ? "已向周远共享预算表" : count === 5 ? "向周远共享第四季度预算表" : "找到第三季度报告" },
      ]} />
    {!preview && <div className="mt-3 flex justify-end gap-3 text-xs text-fg-grey-700 [&_button]:min-h-7 [&_button]:rounded [&_button]:px-1 [&_button]:tracking-[0.04em] [&_button]:hover:bg-fg-grey-100 sm:absolute sm:right-0">
      {!complete && <button type="button" onClick={()=>play(!playing)}>{playing?"暂停":"继续"}</button>}
      <button type="button" onClick={()=>{play(complete && !reduced);set(complete ? 1 : count+1);}}>{complete?"重置演示":"下一步"}</button>
    </div>}
  </div>;
}

const members = [
  { id: "me", name: "你", pattern: "111111111", color: "var(--fg-black)" },
  { id: "research", name: "调研助手", pattern: "111010101", color: "var(--fg-violet-500)" },
  { id: "writer", name: "写作助手", pattern: "111000111", color: "var(--fg-cyan-600)" },
  { id: "lead", name: "协调助手", pattern: "000111111", color: "var(--fg-black)" },
  { id: "coder", name: "编程助手", pattern: "101101010", color: "var(--fg-yellow-600)" },
].map(({ id, name, pattern, color }) => ({ id, name, icon: <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 16 16" fill={color}>
  {Array.from(pattern, (bit, i) => <rect key={i} style={{animationDelay:(i%3+Math.floor(i/3))*120+"ms"}} fillOpacity={bit==="1" ? 1 : .15} width="3.3" height="3.3" rx=".6" x={1.5 + i % 3 * 4.8} y={1.5 + Math.floor(i / 3) * 4.8} />)}
</svg> }));

function StreamDetails({ facts, items }: { facts: string[][]; items: string[][] }) {
  return <div className="space-y-2.5">
    <dl className="flex flex-wrap gap-x-5 gap-y-1">{facts.map(([key, value]) => <div key={key}>
      <dt className="mb-0.5 text-xs leading-[18px] tracking-[0.04em] text-fg-grey-700">{key}</dt><dd>{value}</dd>
    </div>)}</dl>
    <ul className="space-y-0.5 border-t border-fg-grey-200 pt-2">{items.map(([key, value]) => <li key={key} className="flex min-h-[26px] flex-wrap items-center gap-x-2 gap-y-0.5">
      <span className="grid size-5 shrink-0 place-items-center rounded-[5px] bg-fg-grey-100"><FolderOpenLinear size={14}/></span><span className="text-[12.5px]">{key}</span><span className="text-xs leading-5 text-fg-grey-700">{value}</span>
    </li>)}</ul>
  </div>;
}

const copyRequest = "给免费版、专业版和团队版各写一句简短的介绍。";
const table = <pre className="overflow-auto text-xs leading-6">{"套餐,每席每月（元）\n免费版,0\n专业版,68\n团队版,128"}</pre>;
const copy = "免费版：不限席位。\n专业版：为个人工作提速。\n团队版：三人起，共享全部功能。";
const history: CollaborationMessage[] = [
  { id: "brief", from: "me", to: "lead", time: "14:02", body: "周五前上线定价页，按席位收费，保留免费版。团队版暂定每月 98 元。" },
  { id: "start1", from: "lead", to: "research", kind: "spawn", time: "14:03", body: "" },
  { id: "start2", from: "lead", to: "writer", kind: "spawn", time: "14:03", body: "" },
  { id: "prices", from: "research", to: "lead", time: "14:04", quote: "调研 Linear、Notion 和 Figma 的每席价格和免费版限制。",
    body: "Linear 每席 10 美元，Notion 12 美元，Figma 15 美元。三家都保留免费版。", files: ["检索记录 × 6", "定价表.csv"],
    previews: { "定价表.csv": table, "检索记录 × 6": "核对了三个产品的定价页和帮助文档，共 6 条记录。" },
    details: <StreamDetails facts={[["模型","Gemini 3.8 Flash"],["用量","41.2k"],["费用","$0.02"],["耗时","1 分 48 秒"]]}
      items={[["网页搜索","6 次检索"],["Notion","Plus 每席 12 美元"],["Figma","专业版每席 15 美元"],["Linear","基础版每席 10 美元"]]} /> },
  { id: "seats", from: "writer", to: "lead", time: "14:04", quote: copyRequest, body: "这几家的免费版有人数上限吗？我想突出我们的免费版不限席位。" },
  { id: "limit", from: "research", to: "writer", time: "14:05", body: "都不限席位。Notion 最多邀请 10 位访客，Linear 最多建 250 条问题。" },
  { id: "copy", from: "writer", to: "lead", time: "14:06", quote: copyRequest, body: "三档套餐的文案已写好，免费版注明了不限席位。", files: ["套餐文案.md"], previews: { "套餐文案.md": copy } },
  { id: "start3", from: "lead", to: "coder", kind: "spawn", time: "14:06", body: "" },
  { id: "handoff", from: "lead", to: "coder", kind: "handoff", time: "14:06", body: "文案、价格和 Figma 设计稿都在这里，请按桌面版布局开发。", files: ["src/billing/", "套餐文案.md", "定价表.csv", "定价页设计稿"],
    previews: { "套餐文案.md": copy, "定价表.csv": table, "定价页设计稿": "桌面版 · 三档套餐并排展示", "src/billing/": "Pricing.tsx\nPlans.tsx" },
    details: <StreamDetails facts={[["来自","协调助手"],["交给","编程助手"],["上下文","18.4k tokens"]]} items={[["定价页设计稿","Figma · 3 个画板"],["套餐文案.md","Notion · 上线文案"],["feat/pricing-page","GitHub · 开发分支"]]} /> },
  { id: "shorten", from: "coder", to: "writer", time: "14:09", body: "团队版的介绍放进卡片后多出了两行，能再缩短一些吗？" },
  { id: "short", from: "writer", to: "coder", time: "14:09", body: "改成「三人起，共享全部功能」。" },
];
const question: CollaborationMessage = { id: "ask", from: "coder", to: "me", kind: "question", replyTo: "brief", time: "14:11",
  body: "需求里团队版每月 98 元，定价表里写的是 128 元。Stripe 测试环境里两个价格都已配置，上线用哪一个？",
  details: <StreamDetails facts={[["模型","Opus 5.5"],["等待","2 分钟"],["暂停","部署"]]} items={[["price_team_98","Stripe · 每席 98 元"],["price_team_128","Stripe · 每席 128 元"]]} /> };
const review: CollaborationMessage = { id: "review", from: "lead", to: "all", time: "14:12", body: "定价页已部署到预览环境，可以开始评审了。", files: ["PR #482"], previews: { "PR #482": "feat/pricing-page → main\n等待价格确认和代码评审" } };

const conversation = [...history, question, review];
// Keep completed messages mounted while the next agent writes.
const playback = conversation.flatMap((message, index) => {
  const delivered = { messages: conversation.slice(0, index + 1), delay: message.kind === "handoff" ? 1800 : 710 };
  if (message.from === "me" || message.kind === "spawn" || message.kind === "handoff") return [delivered];
  const typing: CollaborationMessage = {
    id: "typing-" + message.id, from: message.from, to: message.to, typing: true, time: "", body: "",
  };
  return [{ messages: [...conversation.slice(0, index), typing], delay: 670 }, delivered];
});

export function CollaborationStreamPreview() {
  return <div inert className="w-[756px]"><CollaborationStream motion="none" live members={members} messages={conversation} broadcast="all" onSend={() => {}} /></div>;
}

export function CollaborationStreamDemo() {
  const reduced = useSyncExternalStore(subscribeMotion, () => window.matchMedia(motionQuery).matches, () => false);
  const [phase, setPhase] = useState(0);
  const [sent, set] = useState<CollaborationMessage[]>([]);
  const [paused, setPaused] = useState(false);
  const last = playback.length - 1;
  const done = reduced || phase >= last || sent.length > 0;
  useEffect(() => {
    if (done || paused) return;
    const timer = window.setTimeout(() => setPhase(phase + 1), playback[phase].delay);
    return () => window.clearTimeout(timer);
  }, [phase, done, paused]);
  const messages = done ? [...conversation, ...sent] : playback[phase].messages;
  return <div className="relative mx-auto w-full max-w-[804px] sm:px-6">
    {!done && <div className="absolute bottom-full end-0 flex gap-3 pb-1 text-xs text-fg-grey-700 sm:end-6">
      <button type="button" className="h-7 cursor-pointer rounded tracking-[0.04em] hover:text-fg-black" onClick={() => setPaused(value => !value)}>{paused ? "继续播放" : "暂停播放"}</button>
      <button type="button" className="h-7 cursor-pointer rounded tracking-[0.04em] hover:text-fg-black" onClick={event => {
        event.currentTarget.parentElement?.nextElementSibling?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true });
        setPhase(last);
      }}>显示全部消息</button>
    </div>}
    <CollaborationStream motion={paused || reduced ? "none" : "auto"} members={members} messages={messages} broadcast="all" live={!done && !paused} onSend={(to, body, replyTo) => {
      const time = new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
      set(prev => [...prev, { id: String(prev.length + 1), from: "me", to, body, replyTo, time }]);
    }} />
  </div>;
}

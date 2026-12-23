"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AgentLoop, AgentMailroom, AgentOrgChart, type MailroomItem, type OrgPerson } from "@aideui/core";
import { ChartSquareLinear, CodeLinear, DocumentTextLinear, MagniferLinear, UserCheckLinear } from "@aideui/core/icons";

const button = "rounded-lg border border-fg-grey-200 px-3 py-2 text-xs text-fg-black enabled:hover:bg-fg-grey-100 disabled:opacity-50";
const stages = [
  { id: "plan", name: "规划", model: "Opus 5.5", icon: <DocumentTextLinear size={16} /> },
  { id: "build", name: "开发", model: "GPT-5.1 Codex", icon: <CodeLinear size={16} /> },
  { id: "qa", name: "测试", model: "Gemini Pro", icon: <ChartSquareLinear size={16} /> },
  { id: "review", name: "评审", model: "Sonnet 5.5", icon: <UserCheckLinear size={16} /> },
  { id: "security", name: "安全", model: "Haiku 5.5", icon: <MagniferLinear size={16} /> },
];
const visits = [
  { stageId: "plan", task: "拆解优惠券需求", seconds: 66, tokens: 15000 },
  { stageId: "build", task: "实现结账抵扣", seconds: 120, tokens: 56000 },
  { stageId: "qa", task: "窄屏提示超出边界", seconds: 45, tokens: 14000 },
  { stageId: "build", task: "修复窄屏换行", seconds: 40, tokens: 26000 },
  { stageId: "qa", task: "抵扣金额相差一分", seconds: 47, tokens: 14000 },
  { stageId: "build", task: "统一抵扣金额精度", seconds: 32, tokens: 20000 },
  { stageId: "qa", task: "运行 6 项浏览器测试", seconds: 75, tokens: 22000 },
  { stageId: "review", task: "要求补充过期提示", seconds: 36, tokens: 12000 },
  { stageId: "build", task: "补充过期提示和测试", seconds: 62, tokens: 28000 },
  { stageId: "qa", task: "6 项测试全部通过", seconds: 70, tokens: 18000 },
  { stageId: "review", task: "通过，另有两条建议", seconds: 63, tokens: 12000 },
  { stageId: "security", task: "检查抵扣权限与依赖", seconds: 64, tokens: 11000 },
];
const returns = [
  { from: "qa", to: "build", reason: "测试失败" },
  { from: "review", to: "build", reason: "要求修改" },
  { from: "security", to: "build", reason: "安全风险" },
];

function CheckoutPreview({ mobile, failed }: { mobile: boolean; failed: boolean }) {
  return <span aria-hidden className={mobile ? "w-[45px]" : "w-[84%]"}>
    <span className="block h-[78px] overflow-hidden rounded-t-lg bg-background ring-1 ring-fg-grey-200">
      <span className="flex gap-0.5 border-b border-fg-grey-200 p-1">{[0,1,2].map(i => <span key={i} className="size-1 rounded-full bg-fg-grey-200" />)}</span>
      <span className={mobile ? "flex flex-col gap-1 p-1.5" : "flex gap-2 p-1.5"}>
        <span className="flex min-w-8 flex-[1.3] flex-col gap-1">
          <span className="h-1 w-2/3 rounded bg-fg-grey-200" /><span className={mobile ? "h-3 rounded bg-fg-grey-100" : "h-6 rounded bg-fg-grey-100"} />
          <span className="h-1 rounded bg-fg-grey-200" /><span className="h-1 w-4/5 rounded bg-fg-grey-200" />
        </span>
        <span className={mobile ? "flex flex-col gap-0.5" : "flex min-w-0 flex-1 flex-col gap-1.5"}>
          {!mobile && <span className="h-1 w-2/3 rounded bg-fg-grey-200" />}<span className="h-2 rounded border border-fg-grey-200" />
          <span className={failed ? "h-2 rounded bg-fg-grey-200 outline outline-offset-2 outline-fg-red-500" : "h-2 rounded bg-fg-grey-200"} />
        </span>
      </span>
    </span>
  </span>;
}

function loopFrame(index: number, progress: number) {
  const complete = index >= visits.length;
  const active = visits[index];
  const history = visits.slice(0,index);
  const artifacts = ["结账页 · 375px", "结账页 · 1440px", "优惠券抵扣", "构建日志", "安全扫描"].map((name,i) => {
    const ready = index >= [3,3,3,2,12][i];
    const failed = ready && (i === 0 && index < 5 || i === 2 && index < 7);
    const status = failed ? "fail" as const : ready ? "pass" as const : "pending" as const;
    const details = ["375px 窄屏下，优惠券提示已正确换行。", "1440px 桌面布局验证通过。", "抵扣金额与账单合计一致。", "构建成功，已生成结账页面。", "已核对抵扣权限与金额上限。"];
    return {
      id: String(i), name, status, stageId: ["qa","qa","qa","build","security"][i],
      kind: i < 3 ? "截图" : i === 3 ? "日志" : "报告",
      icon: i < 3 ? <ChartSquareLinear size={13} /> : i === 3 ? <CodeLinear size={13} /> : <MagniferLinear size={13} />,
      preview: !ready ? null : i < 3 ? <CheckoutPreview mobile={!i} failed={failed} />
        : <span className="h-[78px] w-[84%] truncate rounded-t-md bg-background p-2 font-mono text-[10px] leading-[14px] text-fg-grey-700">
          {i === 3 ? <>vite build<br/>✓ 412 模块<br/>checkout.js<br/>✓ 3.8s</> : <>✓ 抵扣权限<br/>✓ 金额上限<br/>✓ 依赖检查</>}
        </span>,
      detail: failed ? (i === 0 ? "窄屏下优惠券提示超出边界。" : "抵扣金额和账单相差一分钱。") : ready ? details[i] : "对应步骤结束后将生成这项交付物。",
    };
  });
  return {
    title:"开发流程", subtitle:"商城 · feat/coupons", returns, artifacts, complete,
    stages: stages.map((stage,i) => ({...stage, tools:[["Linear","Notion"],["GitHub","Vercel"],["Chrome","Vercel"],["GitHub"],["Sentry","GitHub"]][i]})),
    visits: active ? [...history,{ ...active, progress, tokens:Math.round(active.tokens*progress), seconds:Math.round(active.seconds*progress) }] : history,
  };
}

export function AgentLoopPreview() {
  return <div inert className="w-full max-w-[838px]"><AgentLoop {...loopFrame(6,.8)} motion="none" /></div>;
}

const checkpoints = [0,3,6,9,12,15,18,21,24,26,28,30,33];
const loopMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function watchLoopMotion(notify: () => void) {
  const media = loopMotion();
  media.addEventListener("change",notify);
  return () => media.removeEventListener("change",notify);
}
export function AgentLoopDemo() {
  const [time, seek] = useState(20);
  const [manualPause, pause] = useState<boolean>();
  const reduced = useSyncExternalStore(watchLoopMotion, () => loopMotion().matches, () => true);
  const paused = manualPause ?? reduced;
  const [inspecting, inspect] = useState(false);
  const index = checkpoints.findLastIndex(start => start <= time);
  const progress = index === visits.length ? 1 : (time - checkpoints[index]) / (checkpoints[index+1] - checkpoints[index]);
  useEffect(() => {
    if (paused || inspecting) return;
    const timer = window.setInterval(() => seek(value => (value + .25) % 39), 250);
    return () => window.clearInterval(timer);
  }, [paused, inspecting]);
  function go(next: number) {
    pause(true);
    seek(checkpoints[next]);
  }
  return <AgentLoop {...loopFrame(index,progress)} onInspect={inspect} actions={
    <div role="group" aria-label="演示控制" className="flex items-center gap-1 text-fg-black [&>button]:cursor-pointer [&>button]:rounded [&>button]:tracking-[0.04em] [&>button:focus-visible]:outline-2 [&>button]:px-1.5 [&>button]:leading-5 [&>button:hover]:bg-fg-grey-100 [&>button:disabled]:opacity-40">
      <button type="button" aria-label="上一步" title="上一步" disabled={!index} onClick={() => go(index-1)}>‹</button>
      <button type="button" onClick={() => pause(!paused)}>{paused ? "播放" : "暂停"}</button>
      <button type="button" aria-label="下一步" title="下一步" disabled={index === visits.length} onClick={() => go(index+1)}>›</button>
      <button type="button" onClick={() => go(0)}>回到开始</button>
    </div>
  } />;
}

const teams = [
  { id:"billing", name:"账务组", additionalCount:9 },
  { id:"support", name:"支持组", additionalCount:14 },
  { id:"sales", name:"销售组", additionalCount:6 },
];
const requests: Omit<MailroomItem,"status">[] = [
  { id:"duplicate",subject:"三月重复扣款",sender:"方宁",channel:"ticket",age:"1 分钟",teamId:"billing",agent:"退款助手",
    message:"三月账单里有两笔相同的订阅费用，请帮忙核对。",reason:"同一订阅出现两笔扣款。" },
  { id:"vat",subject:"需要第一季度的增值税发票",sender:"北风工作室",channel:"mail",age:"3 分钟",teamId:"billing",agent:"发票助手",
    message:"请开具第一季度的增值税发票，并发到财务邮箱。",reason:"请求开具发票。" },
  { id:"password",subject:"未收到重置邮件",sender:"陶然",channel:"ticket",age:"4 分钟",teamId:"support",agent:"账号助手",
    message:"申请了两次密码重置，收件箱和垃圾邮件里都没有。",reason:"无法通过邮件恢复账号。" },
  { id:"pause",subject:"能否暂停订阅？",sender:"陈远",channel:"mail",age:"5 分钟",
    message:"我们想暂停订阅两个月，之后再恢复，可以不用取消订阅吗？",reason:"涉及账单和服务设置，归属待确认。" },
  { id:"export",subject:"导出大文件时闪退",sender:"#故障告警",channel:"chat",age:"6 分钟",teamId:"support",agent:"故障排查",
    message:"导出超过一万条记录的文件时，应用会直接退出。",reason:"导出功能异常。" },
  { id:"quote",subject:"40 个席位如何报价？",sender:"周明",channel:"ticket",age:"刚刚",teamId:"sales",agent:"新客户",
    message:"准备采购 40 个席位，能否提供一份企业版报价？",reason:"新团队咨询批量采购。" },
  { id:"renew",subject:"我们的套餐下周到期",sender:"顾萱",channel:"mail",age:"刚刚",teamId:"sales",agent:"续约助手",
    message:"套餐下周到期，想确认续约时是否可以增加席位。",reason:"现有客户咨询续约。" },
  { id:"locked",subject:"更换双重验证后无法登录",sender:"林霜",channel:"mail",age:"刚刚",teamId:"support",agent:"账号助手",
    message:"换了手机后收不到双重验证通知，暂时无法登录。",reason:"需要恢复账号访问。" },
];
const history: MailroomItem[] = [
  { id:"invoice",age:"20 分钟",agent:"发票助手",message:"请帮我更正上个月的发票地址。",subject:"发票地址有误",sender:"#账务运营",channel:"chat",status:"assigned",teamId:"billing",reason:"发票信息更正。" },
  { id:"import",age:"12 分钟",agent:"故障排查",subject:"导入 CSV 后缺行",sender:"ENG-2171",channel:"ticket",status:"assigned",teamId:"support",reason:"数据导入异常。" },
  { id:"refund",subject:"取消席位后如何退款？",sender:"孙玥",channel:"mail",status:"assigned",teamId:"billing",age:"1 小时",agent:"退款助手",reason:"已取消的席位需要退款。" },
  { id:"login",subject:"单点登录后回到登录页",sender:"江晨",channel:"ticket",status:"assigned",teamId:"support",age:"40 分钟",agent:"账号助手",reason:"登录流程异常。" },
  { id:"demo",age:"35 分钟",agent:"新客户",subject:"预约团队演示",sender:"星河实验室",channel:"ticket",status:"assigned",teamId:"sales",reason:"新客户预约演示。" },
];

export function AgentMailroomPreview() {
  return <div inert className="w-full max-w-[756px]"><MailroomScene preview /></div>;
}

export function AgentMailroomDemo() {
  return <MailroomScene />;
}

function MailroomScene({ preview = false }: { preview?: boolean }) {
  const [step,seek] = useState(8);
  const [manualPlay,play] = useState<boolean>();
  const reduced = useSyncExternalStore(watchLoopMotion, () => loopMotion().matches, () => true);
  const playing = manualPlay ?? !reduced;
  const control = button + " cursor-pointer tracking-[0.04em] focus-visible:outline-2 disabled:cursor-not-allowed";
  const [inspecting,inspect] = useState(false);
  const [manual,assign] = useState<{ id:string; teamId:string; step:number }>();
  const [revision,reset] = useState(0);
  const index = Math.floor(step/2);
  const delivering = step % 2 === 1;
  const current = requests[index];
  useEffect(() => {
    if (preview || inspecting || !playing) return;
    const delay = [1000,1000,1000,2000,1000,1000,2000,1000,1000,2000,640,1000,2000,1000,1000,2000,4000][step];
    const timer = window.setTimeout(() => seek(step === requests.length*2 ? 0 : step+1),delay);
    return () => window.clearTimeout(timer);
  }, [step,playing,preview,inspecting,revision]);

  const completed = requests.slice(0,index).reverse().map((item):MailroomItem =>
    item.id === manual?.id ? { ...item, status:"assigned",teamId:manual.teamId,agent:"人工分派",reason:"你已确认接收团队。" }
      : { ...item,status:item.teamId ? "assigned" : "review" });
  const items: MailroomItem[] = [
    ...requests.slice(index+1,index+5).reverse().map((item):MailroomItem => ({...item,teamId:undefined,agent:undefined,reason:undefined,status:"inbox"})),
    ...completed,...history,
  ];
  if (current) items.unshift({ ...current,status:"reading",delivering,
    teamId:delivering ? current.teamId : undefined,agent:delivering ? current.agent : undefined,reason:delivering ? current.reason : undefined });
  return <AgentMailroom key={revision} teams={teams} items={items} movedId={preview ? undefined : manual?.step === step ? manual.id : current?.id}
    motion={preview ? "none" : "auto"}
    onInspectChange={inspect}
    onAssign={(id,teamId) => { assign({id,teamId,step}); play(false); }}
    controls={!preview && <>
      <button type="button" className={control} onClick={() => play(!playing)}>{playing ? "暂停" : "自动分派"}</button>
      <button type="button" className={control} disabled={!current} onClick={() => { play(false); seek(step+1); }}>下一步</button>
      <button type="button" className={control} onClick={() => { play(false); seek(0); assign(undefined); reset(n => n+1); }}>重置</button>
    </>} />;
}

const root: OrgPerson = {
  id:"lead",name:"林悦",avatar:"/images/blocks/people/lin-yue.jpg",role:"运营负责人",reports:[
    { id:"support",name:"周远",avatar:"/images/blocks/people/zhou-yuan.jpg",role:"支持主管",agents:[
      { id:"triage",name:"工单分诊",model:"Haiku 4.5",tools:["Linear","Slack","Notion"],status:"working",task:"按优先级整理新工单" },
      { id:"refund",name:"退款复核",model:"Sonnet 4.5",tools:["Stripe","Slack"],status:"waiting",task:"订单 #48213 重复扣款",request:"是否为订单 #48213 退款 640 元？" },
    ] },
    { id:"engineering",name:"苏婉清",avatar:"/images/blocks/people/su-wanqing.jpg",role:"研发主管",agents:[
      { id:"review",name:"代码评审",model:"GPT-5",tools:["GitHub","Linear","Vercel","Slack"],status:"working",task:"检查结算页的代码变更",agents:[
        { id:"tests",name:"自动测试",model:"Gemini 2.5",tools:["GitHub Actions","Vercel"],status:"working",task:"运行结算页回归测试" },
        { id:"release",name:"文档撰写",model:"Sonnet 4.5",tools:["Notion","Figma","GitHub"],status:"idle",task:"整理本次发布说明" },
      ] },
    ] },
  ],
};

export function AgentOrgChartPreview() {
  return <div inert className="w-full max-w-[804px]"><OrgChartScene preview /></div>;
}

export function AgentOrgChartDemo() {
  return <OrgChartScene />;
}

function OrgChartScene({ preview = false }: { preview?: boolean }) {
  const [second,tick] = useState(5);
  const reduced = useSyncExternalStore(watchLoopMotion, () => loopMotion().matches, () => true);
  const [inspecting,inspect] = useState(false);
  const [resolved,resolve] = useState<Record<string,string>>({});
  const [notified,notify] = useState<Record<string,string>>({});
  const [feedback,announce] = useState("");
  useEffect(() => {
    if (preview || inspecting || reduced) return;
    const timer = window.setInterval(() => tick(value => (value+1)%22),1000);
    return () => window.clearInterval(timer);
  },[inspecting,preview,reduced]);

  type Assistant = NonNullable<OrgPerson["agents"]>[number];
  function activity(agent: Assistant): Assistant {
    let status = agent.status;
    let request = agent.request;
    if (agent.id === "triage") status = second >= 14 && second < 18 ? "idle" : "working";
    if (agent.id === "release") status = second >= 2 && second < 14 ? "working" : "idle";
    if (agent.id === "refund" && second >= 10 && second < 20) {
      status = "working";
      request = undefined;
    }
    if (agent.id === "tests" && second >= 5 && second < 14) {
      status = "waiting";
      request = "有一项测试结果不稳定，重新运行还是跳过？";
    }
    if (notified[agent.id]) {
      status = "waiting";
      request = notified[agent.id];
    }
    if (resolved[agent.id]) {
      status = "working";
      request = resolved[agent.id];
    }
    return {...agent,status,request,agents:agent.agents?.map(activity)};
  }
  const reports = root.reports?.map(owner => ({ ...owner, agents:owner.agents?.map(activity) }));
  return <div className="mx-auto w-full min-w-0 max-w-[804px]">
    <AgentOrgChart title="运营团队" motion={preview ? "none" : "auto"} root={{ ...root,reports }} onInspectChange={inspect}
      onResolve={(id,reply) => {
        const result = reply ? "已回复 · "+reply : id === "refund" ? "已批准退款复核" : "已批准重新运行测试";
        resolve(previous => ({...previous,[id]:result}));
        announce(result);
      }}
      onEscalate={(id,ownerId) => {
        const name = reports?.find(person => person.id === ownerId)?.name;
        const result = "已转交"+name+"，等待负责人处理。";
        notify(previous => ({...previous,[id]:result}));
        announce(result);
      }} />
    {feedback && <p role="status" className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-fg-black wrap-anywhere">{feedback}
      <button type="button" className={button + " cursor-pointer tracking-[0.04em] focus-visible:outline-2"} onClick={() => { notify({}); resolve({}); announce(""); tick(5); }}>重置演示</button>
    </p>}
  </div>;
}

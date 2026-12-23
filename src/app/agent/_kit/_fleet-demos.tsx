"use client";

import { useEffect, useRef, useState } from "react";
import { ChartSquareLinear, ChatRoundLinear, CodeLinear, DocumentTextLinear, ListCheckLinear, StarsLinear, SunLinear, WidgetLinear } from "@aideui/core/icons";
import { AgentFleet, AgentIssueStack, Button, type AgentIssue, type FleetAgent } from "@aideui/core";

const tools = { chat: ChatRoundLinear, doc: DocumentTextLinear, code: CodeLinear, chart: ChartSquareLinear, check:ListCheckLinear };
function member(id: string, name: string, model: string, task: string, status: FleetAgent["status"], cost: number, seconds: number,
  icons: (keyof typeof tools)[], steps: string[], children?: FleetAgent[]): FleetAgent {
  const Icon = model.startsWith("GPT") ? WidgetLinear : model.startsWith("Gemini") ? StarsLinear : SunLinear;
  return { id, name, model, task, status, cost, duration: seconds*1000, steps, children,
    avatar: <Icon size={15} className={model.startsWith("GPT") ? "text-fg-black" : model.startsWith("Gemini") ? "text-fg-violet-600" : "text-fg-yellow-700"} />,
    tools: icons.map(key => { const Tool = tools[key]; return <Tool key={key} size={11} />; }),
  };
}
const fleet = [
  member("launch","发布负责人","Opus 5.5","周五上线新定价页","running",.56,850,["chat","doc","code"],[],[
    member("research","调研助手","Sonnet 5.5","对比五家竞品定价","done",.31,420,["doc","chart"],["筛选同类产品","读取价格表","对比年付折扣","汇总竞品定价"]),
    member("writer","文案助手","Sonnet 5.5","团队版是否保留试用？","needs-you",.18,730,["doc","chat"],["拟定三档套餐名称","调整页面文案","确认团队版试用规则"]),
    member("developer","开发助手","GPT-6 Sol","开发页面并接入计费接口","running",.86,670,["code","chart","check"],["搭建套餐表","接入计费接口","校验年付折扣","联调结算流程"],[
      member("tester","测试助手","GPT-6 Mini","运行结算测试","running",.14,190,["code","check"],["准备测试订单","核对试用时长","验证续费金额"]),
    ]),
  ]),
  member("support","客服负责人","Sonnet 5.5","处理队列中的 48 张工单","running",.14,1570,["chat","check"],[],[
    member("intake","分流助手","Gemini 3.8 Flash","按产品和紧急程度分流","done",.04,300,["chat"],["读取工单","识别产品","标注紧急程度"]),
    member("reply","账单助手","Sonnet 5.5","回复 19 条发票咨询","running",.56,1210,["chat","doc"],["整理咨询","核对发票","复核金额","起草回复"]),
    member("bugs","缺陷助手","GPT-6 Mini","复现用户报告的问题","running",.39,1090,["code","chat"],["合并重复问题","准备环境","复现问题"]),
    member("sort","转接助手","Sonnet 5.5","转交需要人工跟进的工单","queued",0,0,["chat"],["安排人工跟进"]),
  ]),
  member("release","交付负责人","GPT-6 Sol","发布移动端 2.4 版本","running",.33,2290,["code","chat"],[],[
    member("notes","版本助手","Sonnet 5.5","从 42 次提交整理变更记录","done",.09,240,["code","doc"],["获取提交","归类改动","撰写发布说明"]),
    member("build","构建助手","GPT-6 Mini","iOS 构建签名超时","failed",.06,180,["code"],["打包应用","签名并上传构建"]),
    member("screens","截图助手","Gemini 3.8 Flash","生成八种语言的商店截图","done",.15,480,["chart"],["载入界面","生成截图","检查多语言版式"]),
  ]),
  member("market","市场负责人","Gemini 3.8 Pro","撰写竞品周报","done",.21,2520,["doc","chat"],[],[
    member("metrics","采集助手","Gemini 3.8 Flash","读取 12 家竞品的更新日志","done",.08,840,["doc"],["获取更新日志","筛选本周改动"]),
    member("survey","分析助手","Sonnet 5.5","汇总 300 条新增评价","done",.34,1380,["chart"],["去除重复评价","标注主题","提取关键反馈"]),
    member("report","报告助手","Opus 5.5","将调研结果整理为两页简报","done",.19,660,["doc"],["撰写周报","复核数据"]),
  ]),
];

export function AgentFleetPreview() {
  return <div inert className="w-full max-w-[616px]"><AgentFleet motion="none" agents={fleet} defaultAgentId="release" onTaskAction={() => {}} /></div>;
}

export function AgentFleetDemo() {
  const [seconds, tick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick(prev => prev+1),1000);
    return () => clearInterval(timer);
  },[]);
  const [target, setTarget] = useState("");
  const [answer, setAnswer] = useState("");
  const [sent, setSent] = useState("");
  const [changes, setChanges] = useState<Record<string, Pick<FleetAgent, "task" | "status">>>({});
  function apply(a: FleetAgent): FleetAgent {
    const result: FleetAgent = { ...a, ...changes[a.id], children:a.children?.map(apply) };
    if (a.id === "writer" && sent) return { ...result, task: "已收到回复 · " + sent, status: "running" };
    if (result.status === "running" || result.status === "needs-you") result.duration += seconds*1000;
    if (result.status === "running") {
      const rate = a.id === "release" || a.id === "tester" ? .006 : a.id === "developer" ? .024 : .012;
      result.cost += seconds*rate;
    }
    return result;
  }
  return <div className="w-full min-w-0 space-y-3">
    <AgentFleet defaultAgentId="release" cycleMs={target ? undefined : 4000} agents={fleet.map(apply)} onAnswer={setTarget} onTaskAction={(id, action) => {
      setTarget("");
      const task = { retry: "正在重新构建移动端版本", dismiss: "已忽略构建失败", approve: "已批准保留试用", reject: "已拒绝保留试用" }[action];
      setChanges(prev => ({ ...prev, [id]: { task, status: action === "retry" ? "running" : "done" } }));
    }} />
    {Object.keys(changes).length > 0 && <Button size="sm" variant="tertiary" onClick={() => setChanges({})}>重置任务</Button>}
    {target && <form className="mx-auto flex max-w-[616px] flex-wrap gap-2 tracking-[0.04em]" onKeyDown={event => { if (event.key === "Escape") setTarget(""); }} onSubmit={e => {
      e.preventDefault();
      if (!answer.trim()) return;
      setSent(answer.trim());
      setTarget("");
      setAnswer("");
    }}>
      <input autoFocus aria-label="回复文案助手" placeholder="回复文案助手" className="min-w-0 flex-1 rounded-md border border-fg-grey-200 bg-background px-3 text-sm tracking-normal" value={answer} onChange={e => setAnswer(e.target.value)} />
      <Button type="submit" size="sm" disabled={!answer.trim()}>发送回复</Button>
      <Button type="button" size="sm" variant="tertiary" onClick={() => setTarget("")}>取消</Button>
    </form>}
    {sent && <Button size="sm" variant="tertiary" onClick={() => setSent("")}>重置回复</Button>}
  </div>;
}

const issues: AgentIssue[] = [
  { id: "session", kind: "登录", title: "修复密钥轮换后新用户登录失败的问题", description: "签名密钥轮换后，新注册用户无法创建会话。排查助手已定位到缓存未刷新，正在验证修复方案。", priority: "高", users: 78, agent: "排查助手", status: "修复中", time: "4 分钟前", pullRequest: { label: "#412", href: "#issue-session" } },
  { id: "export", kind: "账单", title: "在账单页增加 CSV 导出", description: "客户需要批量下载发票。导出功能将支持按日期范围和币种筛选。", priority: "中", users: 0, diff: { added: 214, removed: 12 }, agent: "开发助手", status: "开发中", time: "18 分钟前", pullRequest: { label: "feat/csv-export", href: "#issue-export" } },
  { id: "upgrade", kind: "升级", title: "将应用升级至 React 19.2", description: "把表单提交迁移到 Actions，移除旧的兼容代码并复核错误提示。", priority: "中", users: 0, diff: { added: 96, removed: 131 }, agent: "维护助手", status: "测试中", time: "32 分钟前", pullRequest: { label: "#415", href: "#issue-upgrade" } },
  { id: "guide", kind: "文档", title: "更新 v2.4 的 API 文档", description: "已补齐新增接口的参数、响应示例和迁移说明，等待审阅。", priority: "低", users: 0, diff: { added: 540, removed: 310 }, agent: "文档助手", status: "待审阅", time: "1 小时前", pullRequest: { label: "#405", href: "#issue-guide" } },
  { id: "retry", kind: "限流", title: "调研助手遇到接口限流后反复重试", description: "外部工具返回限流响应后仍在连续调用。正在加入退避等待并限制重试次数。", priority: "紧急", users: 0, agent: "监控助手", status: "处理中", time: "刚刚", pullRequest: { label: "fix/tool-backoff", href: "#issue-retry" } },
  { id: "price", kind: "计费", title: "改为汇总后统一舍入发票金额", description: "逐行舍入会使发票合计与实际扣款相差一分钱。已补充多行账单的回归用例。", priority: "中", users: 207, agent: "计费助手", status: "验证中", time: "2 小时前", pullRequest: { label: "#409", href: "#issue-price" } },
];

function IssueStackExample({ preview = false }: { preview?: boolean }) {
  const [variant, setVariant] = useState<"stack" | "cycle">("stack");
  const [issue, setIssue] = useState<AgentIssue>();
  const example = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (issue) close.current?.focus({preventScroll:true});
  },[issue]);
  function dismiss() {
    setIssue(undefined);
    example.current?.querySelector<HTMLButtonElement>('article[aria-hidden="false"] [data-issue-open]')?.focus();
  }
  return <div ref={example} inert={preview || undefined} className="flex w-full min-w-0 flex-col items-center gap-6">
    <div role="group" aria-label="卡片布局" className="flex gap-0.5 rounded-lg bg-fg-black/5 p-0.5">
      {(["stack", "cycle"] as const).map(mode => <button type="button" key={mode} className="h-6 w-14 cursor-pointer rounded-md text-xs tracking-[0.04em] text-fg-grey-700 focus-visible:outline-2 aria-pressed:bg-background aria-pressed:text-fg-black aria-pressed:shadow-xs aria-pressed:ring-1 aria-pressed:ring-fg-grey-200" aria-pressed={mode === variant} onClick={() => setVariant(mode)}>{mode === "stack" ? "堆叠" : "循环"}</button>)}
    </div>
    <AgentIssueStack variant={variant} issues={issues} defaultAutoPlay={false} onOpen={setIssue} onChange={() => setIssue(undefined)} motion={preview ? "none" : "auto"} />
    {issue && <div role="region" aria-label="变更详情" onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); dismiss(); } }} className="mt-3 w-full max-w-90 rounded-lg border border-fg-grey-200 p-3 text-[13px] leading-5 wrap-anywhere text-fg-black">
      <button ref={close} type="button" className="float-right size-6 cursor-pointer rounded text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-2" aria-label="关闭变更详情" onClick={dismiss}>×</button>
      <strong className="font-medium">{issue.pullRequest?.label} · {issue.title}</strong>
      <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{issue.description}</p>
      <p className="mt-2 text-xs leading-[18px]">{issue.agent} · {issue.status} · {issue.time}</p>
    </div>}
  </div>;
}

export function AgentIssueStackPreview() {
  return <IssueStackExample preview />;
}

export function AgentIssueStackDemo() {
  return <IssueStackExample />;
}

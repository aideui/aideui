"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  CaseModel, ExtractionReview, FlowBuilder,
  type BuilderStep, type CaseStage, type ExtractionDocument,
} from "@aideui/core";

import { ClockCircleLinear, DocumentTextLinear, FolderLinear, PauseLinear, PlayBoldDuotone, RestartCircleLinear } from "@aideui/core/icons";

const stages: CaseStage[] = [
  { title: "受理", tasks: [
    { id: "read", title: "读取报案材料", owner: "受理助手", requires: ["claim"] },
    { id: "policy", title: "核对保障范围", owner: "保单助手", requires: ["read", "policy-doc"] },
  ], milestone: { id: "covered", title: "保障确认" } },
  { title: "评估", tasks: [
    { id: "damage", title: "评估损坏程度", owner: "定损助手", requires: ["covered", "photos"] },
    { id: "price", title: "估算维修费", owner: "报价助手", requires: ["damage"] },
    { id: "visit", title: "现场查勘", owner: "查勘员", requires: ["price"], optional: true, manual: true },
  ], milestone: { id: "assessed", title: "定损完成" } },
  { title: "结案", tasks: [
    { id: "approve", title: "复核赔付金额", owner: "理赔专员", requires: ["assessed"], manual: true },
    { id: "record", title: "登记结案记录", owner: "归档助手", requires: ["approve"] },
  ], milestone: { id: "settled", title: "案件结清" } },
];
const cases = [
  { id: "6821", claim: "运输途中外壳破裂，已有报案记录。", policy: "设备运输险 · 在保", completed: [] },
  { id: "6822", claim: "显示器面板出现裂痕。", policy: "设备综合险 · 在保", completed: ["read", "policy"] },
  { id: "6819", claim: "相机镜头损坏，已收到维修报价。", policy: "器材险 · 在保", completed: ["read", "policy", "damage", "price"] },
];

const createRun = (item: typeof cases[number]) => ({
  completed: [...item.completed] as string[], planned: [] as string[], elapsed: item.completed.length > 0 ? 8 : 0,
  seconds: {} as Record<string, number>, paused: false,
});
const labels = { claim: "报案材料", "policy-doc": "保单", photos: "照片" };

function advance(run: ReturnType<typeof createRun>) {
  const elapsed = run.elapsed + 1;
  const ready = new Set([...run.completed, "claim", "policy-doc"]);
  if (elapsed >= 7) ready.add("photos");
  for (const stage of stages) {
    if (stage.tasks.every(task => (task.optional && !run.planned.includes(task.id)) || ready.has(task.id))) ready.add(stage.milestone.id);
  }
  const task = stages.flatMap(stage => stage.tasks).find(t => !t.manual && !ready.has(t.id) && t.requires?.every(key => ready.has(key)));
  if (!task) return elapsed <= 7 ? { ...run, elapsed } : run;
  const seconds = (run.seconds[task.id] ?? 0) + 1;
  return { ...run, elapsed, seconds: { ...run.seconds, [task.id]: seconds },
    completed: seconds >= 4 ? [...run.completed, task.id] : run.completed };
}

export function CaseModelPreview() {
  return <div inert className="w-full max-w-[756px]"><ClaimExample preview /></div>;
}

export function CaseModelDemo() {
  return <div className="w-full min-w-0 max-w-[804px]"><ClaimExample /></div>;
}

function ClaimExample({ preview = false }: { preview?: boolean }) {
  const uid = useId();
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState(() => cases.map(createRun));
  const [document, setDocument] = useState<keyof typeof labels>();
  const [inspecting, setInspecting] = useState<string>();
  const item = cases[index];
  const run = records[index];
  const documents = Object.entries(labels).map(([id, label]) => ({ id, label, received: id !== "photos" || run.elapsed >= 7 }));
  const panel = useRef<HTMLDivElement>(null);
  const prior = useRef(index);
  useLayoutEffect(() => {
    const changed = prior.current !== index;
    prior.current = index;
    if (preview || !changed || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const swap = panel.current?.animate?.(
      [{ opacity: 0, filter:"blur(4px)", transform: "translateY(4px)" }, {offset:.7, filter:"blur(0px)"}, { opacity: 1, filter:"none", transform: "none" }],
      { duration: 560, easing: "cubic-bezier(.45,0,.2,1)" },
    );
    return () => swap?.cancel();
  }, [index,preview]);
  const finished = run.completed.includes("record");
  const waiting = (run.completed.includes("price") && !run.completed.includes("approve"));
  const held = preview || run.paused || !!inspecting || !!document || finished || waiting;
  useEffect(() => {
    if (held) return;
    const timer = setInterval(() => setRecords(prev => prev.map((row, i) => i === index ? advance(row) : row)), 1000);
    return () => clearInterval(timer);
  }, [index, held]);
  const update = (next: typeof run) => setRecords(prev => prev.map((row, i) => i === index ? next : row));
  const select = (next: number) => {
    setIndex(next);
    setInspecting(undefined);
    setDocument(undefined);
  };
  const last = stages.flatMap(stage => stage.tasks).find(t => t.id === run.completed.at(-1));
  return <div data-motion={preview ? "none" : "auto"} className="forge-surface-card @container mx-auto w-full min-w-0 max-w-[756px] text-xs">
    <div className="flex flex-wrap items-end justify-between gap-x-2">
      <div role="tablist" aria-label="理赔案件" className="flex h-[41.5px] w-full min-w-0 items-end @[610px]:w-auto">
        {cases.map((c, i) => <button type="button" key={c.id} id={uid + "-" + i} role="tab" title={c.claim} aria-label={"案件 #" + c.id}
          tabIndex={i === index ? 0 : -1} aria-selected={i === index} aria-controls={uid}
          className={`relative flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-t-xl px-2 text-[13px] leading-[18px] ring-1 ring-fg-grey-200 ring-inset motion-safe:transition-[height,background-color,color] motion-safe:duration-[420ms,380ms,380ms] motion-safe:ease-[cubic-bezier(.45,0,.2,1)] @[610px]:min-w-[125px] ${index === i ? "z-10 h-[41.5px] bg-background font-medium text-fg-black" : "h-8 bg-fg-grey-50 text-fg-grey-700"}`}
          onClick={() => select(i)} onKeyDown={e => {
            const next = { ArrowRight: (i + 1) % cases.length, ArrowLeft: (i + cases.length - 1) % cases.length, Home: 0, End: cases.length - 1 }[e.key];
            if (next === undefined) return;
            e.preventDefault();
            select(next);
            e.currentTarget.ownerDocument.getElementById(uid + "-" + next)?.focus();
          }}>
          <span className={`grid size-6 shrink-0 place-items-center rounded-[7px] ${["bg-fg-grey-100 text-fg-black", "bg-fg-violet-50 text-fg-violet-700", "bg-fg-red-50 text-fg-red-700"][i]}`}><FolderLinear size={14} /></span>
          <span className="truncate"><span className="hidden @[400px]:inline">案件 </span>#{c.id}</span>
        </button>)}
      </div>
      <div className="flex h-[41.5px] max-w-full flex-1 items-center justify-end gap-1 pb-1 @[610px]:pr-3">
        <ul aria-label="案件材料" className="flex min-w-0 items-center gap-1">
          {documents.map(doc => <li key={doc.id+":"+doc.received} className="min-w-0">
            <button type="button" disabled={!doc.received} aria-expanded={document === doc.id} title={doc.label}
              aria-label={doc.label + (doc.received ? " · 已收到" : " · 等待同步")}
              className="flex h-[21px] max-w-full cursor-pointer items-center gap-1 rounded-md border border-fg-grey-100 px-1.5 text-xs leading-[18px] tracking-[0.04em] hover:bg-fg-grey-100 disabled:cursor-default disabled:border-dashed disabled:text-fg-grey-700 motion-safe:transition-[opacity,transform,filter] motion-safe:duration-[420ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)] motion-safe:enabled:starting:opacity-0 motion-safe:enabled:starting:blur-[3px] motion-safe:enabled:starting:transform-[translateY(3px)_scale(.96)]"
              onClick={() => setDocument(document === doc.id ? undefined : doc.id as keyof typeof labels)}>
              {doc.received ? <DocumentTextLinear size={12} className="shrink-0 text-fg-black" /> : <ClockCircleLinear size={12} className="shrink-0" />}<span className="truncate">{doc.label}</span>
            </button>
          </li>)}
        </ul>
        <button type="button" className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[140ms]" aria-label={run.paused ? "继续演示" : "暂停演示"} onClick={() => update({ ...run, paused: !run.paused })}>{run.paused ? <PlayBoldDuotone size={14} /> : <PauseLinear size={14} />}</button>
        <button type="button" className="grid size-6 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[140ms]" aria-label="重置当前案件" onClick={() => { select(index); update(createRun(item)); }}><RestartCircleLinear size={14} /></button>
      </div>
    </div>
    {document && <p className="bg-fg-grey-100 p-3 leading-[18px] text-fg-grey-800">{document === "photos" ? "现场照片已同步，可进行定损评估。" : document === "claim" ? item.claim : item.policy}</p>}
    <div ref={panel} role="tabpanel" id={uid} aria-labelledby={uid + "-" + index}>
      <CaseModel key={item.id} motion={preview ? "none" : "auto"} className="rounded-tl-none"
        stages={stages.map(stage => ({ ...stage, tasks: stage.tasks.map(task => ({ ...task, seconds: preview && task.id === "read" ? 1 : run.seconds[task.id] })) }))}
        documents={documents} completed={run.completed} planned={run.planned} onInspect={setInspecting}
        onAction={(id, action) => {
          const key = action === "plan" ? "planned" : "completed";
          update({ ...run, [key]: [...new Set([...run[key], id])] });
        }} />
    </div>
    <p className="sr-only" role="status">仅本地演示，不处理真实理赔。案件 {item.id}。{run.paused ? "已暂停" : finished ? "已结案" : waiting ? "等待人工确认" : "进行中"}。{last && last.title + "已完成。"}{run.elapsed >= 7 && "照片已同步"}</p>
  </div>;
}

const documents: ExtractionDocument[] = [
  { id: "ticket", title: "台灯破损", channel: "Intercom", subject: "订单到货时已损坏", metadata: "Sam Ortega · 订单售后 · 2 分钟前",
    icon: <svg viewBox="0 0 16 16"><rect x="1" y="1" width="14" height="14" rx="3" fill="currentColor" /><path d="M4 5v4m2-5v6m2-6v6m2-6v6m2-5v4m-8 2q4 3 8 0" stroke="var(--background)" fill="none" /></svg>,
    text: "你好，订单 #48213 今天送到了，里面的玻璃台灯从中间裂开了。麻烦帮我办理退款，我不需要再补发一件。\n\n可以通过这个邮箱联系我 sam.ortega@example.com。", fields: [
      { id: "order", type: "string", label: "订单号", value: "48213", quote: "#48213" },
      { id: "product", type: "string", label: "产品", value: "玻璃台灯", quote: "玻璃台灯" },
      { id: "issue", type: "enum", label: "问题", value: "损坏", quote: "从中间裂开了" },
      { id: "request", type: "boolean", label: "要求退款", value: "是", quote: "办理退款" },
      { id: "email", type: "string", label: "邮箱", value: "sam.ortega@example.com", quote: "sam.ortega@example.com" },
      { id: "amount", type: "number", label: "订单总额", value: "189.00", quote: "", source: "订单", trail: ["按工单中的订单号查询", 'orders.find("48213")', "订单系统返回实付金额 189.00 元"] },
      { id: "tier", type: "enum", label: "客户等级", value: "金卡", quote: "", source: "CRM", trail: ["通过邮箱查找客户", 'contacts.find("sam.ortega@…")', "Sam Ortega 自 2023 年起为金卡会员"] },
    ] },
  { id: "invoice", title: "发票 INV-20418", channel: "Gmail", subject: "维修费发票", metadata: "启明维修中心 · 今天 10:30",
    icon: <svg viewBox="0 0 16 16" fill="none" strokeWidth="3"><path d="M2 13V4l6 5 6-5v9" stroke="var(--fg-red)" /><path d="M2 7v6" stroke="currentColor"/><path d="M14 7v6" stroke="var(--fg-green-700)"/></svg>,
    text: "维修单号 WX-2581\n收款方 启明维修中心\n供应商编号 V-1182\n合计 820.00 元（含税）", fields: [
      { id: "order", type: "string", label: "维修单号", value: "WX-2581", quote: "WX-2581" },
      { id: "vendor", type: "string", label: "收款方", value: "启明维修中心", quote: "启明维修中心" },
      { id: "total", type: "number", label: "合计", value: "820.00", quote: "820.00 元" },
      { id: "vendor_id", type: "string", label: "供应商编号", value: "V-1128", quote: "V-1182", status: "wrong", correction: "V-1182", avoided: 6 },
    ] },
  { id: "contract", title: "Acme 服务协议 v3", channel: "PDF", subject: "服务协议（第三版）", metadata: "Acme · 第 3 条",
    icon: <DocumentTextLinear size={16} className="text-fg-red-700" />,
    text: "乙方应在签收后 30 日内完成安装。\n\n服务期为两年，自验收之日起计算。客户使用成长版方案。", fields: [
      { id: "days", type: "number", label: "安装期限", value: "30 天", quote: "30 日" },
      { id: "period", type: "string", label: "服务期", value: "2 年", quote: "两年" },
      { id: "plan", type: "enum", label: "方案", value: "基础版", quote: "成长版", status: "wrong", correction: "成长版", avoided: 3 },
    ] },
];

export function ExtractionReviewDemo({ preview = false }: { preview?: boolean } = {}) {
  const [docs, setDocs] = useState(documents);
  const [revision, setRevision] = useState(0);
  if (preview) {
    return <div inert className="mx-auto w-full max-w-[756px] [&_*]:animate-none! [&_*]:transition-none! [&_section>div:last-child]:hidden">
      <ExtractionReview documents={documents} animate={false} />
    </div>;
  }
  return <div className="@container/review relative mx-auto w-full min-w-0 max-w-[804px]">
    <div className="@[768px]/review:px-6 @[768px]/review:py-10">
      <ExtractionReview key={revision} animate documents={docs} onReview={(docId, id, correction) => setDocs(prev => prev.map(doc => doc.id !== docId ? doc : {
          ...doc, fields: doc.fields.map(f => f.id === id ? { ...f, status: correction === null ? "verified" : "wrong", correction: correction ?? undefined } : f),
      }))} />
    </div>
    <button type="button" aria-label="重置审核" title="重置审核" className="mt-2 ml-auto grid size-7 place-items-center rounded-md text-fg-grey-600 hover:bg-fg-grey-100 focus-visible:outline-accent @[768px]/review:absolute @[768px]/review:right-2 @[768px]/review:bottom-2" onClick={() => { setDocs(documents); setRevision(n => n + 1); }}>
      <RestartCircleLinear size={16} />
    </button>
  </div>;
}

const flow: BuilderStep[] = [
  { id:"lookup", kind:"agent", title:"调研企业", detail:"Claude · 网页搜索", description:"查找官网、行业和团队规模" },
  { id:"size", title:"判断团队规模", detail:"员工人数 > 200", description:"分配给销售团队或引导自助开通", branches:[
    { name:"企业客户", steps:[
      { id:"notify", kind:"message", title:"通知销售", detail:"Slack · #new-accounts", description:"发送企业资料摘要" },
      { id:"deal", kind:"record", title:"创建商机", detail:"CRM · 新线索", description:"将调研结果附在商机记录中" },
    ] },
    { name:"自助开通", steps:[
      { id:"hello", kind:"email", title:"发送欢迎邮件", detail:"Gmail · 客户成功团队", description:"结合客户行业介绍产品" },
      { id:"wait", kind:"wait", title:"等待", detail:"2 天", description:"为新用户留出体验时间" },
      { id:"tips", kind:"email", title:"发送使用技巧", detail:"Gmail · 入门指南", description:"介绍三个常用功能" },
    ] },
  ] },
];

export function FlowBuilderDemo({ preview = false }: { preview?: boolean } = {}) {
  const [steps, setSteps] = useState(flow);
  const [revision, setRevision] = useState(0);
  const builder = <FlowBuilder motion={preview ? "none" : "auto"} key={revision} title="新用户入驻" trigger={{ id:"signup", title:"新用户注册", detail:"注册表单", description:"用户在官网提交注册信息" }}
    steps={steps} defaultChoices={{size:1}} defaultCompleted={!preview && revision === 0} onChange={setSteps}
    actions={!preview && <button type="button" aria-label="重置流程" title="重置流程" className="grid size-7 place-items-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-accent"
      onClick={() => { setSteps(flow); setRevision(n => n + 1); }}><RestartCircleLinear size={16}/></button>} />;
  return preview ? <div inert className="w-full max-w-[620px] [&_[role=region]]:[scrollbar-width:none] [&_*]:animate-none! [&_*]:transition-none!">{builder}</div> : builder;
}

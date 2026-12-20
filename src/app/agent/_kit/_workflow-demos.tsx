"use client";

import { useState } from "react";
import {
  Button, CaseModel, ExtractionReview, FlowBuilder,
  type BuilderStep, type CaseStage, type ExtractionDocument,
} from "@aideui/core";

const stages: CaseStage[] = [
  { title: "受理", tasks: [
    { id: "read", title: "读取报案材料", owner: "受理助手" },
    { id: "policy", title: "核对保障范围", owner: "保单助手", requires: ["read"] },
  ], milestone: { id: "covered", title: "保障确认" } },
  { title: "评估", tasks: [
    { id: "damage", title: "评估损坏程度", owner: "定损助手", requires: ["covered"] },
    { id: "price", title: "估算维修费", owner: "报价助手", requires: ["damage"] },
    { id: "visit", title: "现场查勘", owner: "查勘员", requires: ["covered"], optional: true, manual: true },
  ], milestone: { id: "assessed", title: "定损完成" } },
  { title: "结案", tasks: [
    { id: "approve", title: "复核赔付金额", owner: "理赔专员", requires: ["assessed"], manual: true },
    { id: "record", title: "登记结案记录", owner: "归档助手", requires: ["approve"] },
  ], milestone: { id: "settled", title: "案件结清" } },
];
const cases = [
  { id: "6821", claim: "运输途中外壳破裂，已提交照片。", policy: "设备运输险 · 在保", completed: [] },
  { id: "6822", claim: "显示器面板出现裂痕。", policy: "设备综合险 · 在保", completed: ["read", "policy"] },
  { id: "6819", claim: "相机镜头损坏，已收到维修报价。", policy: "器材险 · 在保", completed: ["read", "policy", "damage", "price"] },
];

export function CaseModelDemo() {
  const [index, setIndex] = useState(0);
  const [records, setRecords] = useState(() => cases.map(c => ({ completed: c.completed as string[], planned: [] as string[] })));
  const [document, setDocument] = useState<"claim" | "policy">();
  const item = cases[index];
  return <div className="w-full min-w-0 space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      {cases.map((c, i) => <Button key={c.id} size="sm" variant={index === i ? "primary" : "tertiary"} aria-pressed={i === index} onClick={() => setIndex(i)}>案件 #{c.id}</Button>)}
      <Button size="sm" variant="tertiary" onClick={() => setDocument(document === "claim" ? undefined : "claim")}>报案材料</Button>
      <Button size="sm" variant="tertiary" onClick={() => setDocument(document === "policy" ? undefined : "policy")}>保单</Button>
    </div>
    {document && <p className="rounded-lg bg-fg-grey-50 p-3 text-sm">{item[document]}</p>}
    <CaseModel stages={stages} {...records[index]} onAction={(id, action) => {
      const key = action === "plan" ? "planned" : "completed";
      setRecords(prev => prev.map((row, i) => i === index ? { ...row, [key]: [...row[key], id] } : row));
    }} />
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="tertiary" onClick={() => setRecords(prev => prev.map((row, i) => i === index ? { completed: item.completed, planned: [] } : row))}>重置当前案件</Button>
      <span className="text-xs text-fg-grey-700">仅本地演示，不处理真实理赔。</span>
    </div>
  </div>;
}

const documents: ExtractionDocument[] = [
  { id: "ticket", title: "售后工单", text: "你好，订单 4821 昨天送到。\n\n我买的玻璃台灯在运输中损坏了，能帮我换货吗？", fields: [
    { id: "order", type: "编号", label: "订单号", value: "4821", quote: "4821" },
    { id: "product", type: "文本", label: "产品", value: "玻璃台灯", quote: "玻璃台灯" },
    { id: "issue", type: "分类", label: "问题", value: "损坏", quote: "运输中损坏" },
    { id: "request", type: "分类", label: "诉求", value: "退款", quote: "换货" },
  ] },
  { id: "invoice", title: "维修发票", text: "维修单号 WX-2581\n\n收款方 启明维修中心\n\n合计 820.00 元（含税）", fields: [
    { id: "order", type: "编号", label: "维修单号", value: "WX-2581", quote: "WX-2581" },
    { id: "vendor", type: "文本", label: "收款方", value: "启明维修中心", quote: "启明维修中心" },
    { id: "total", type: "金额", label: "合计", value: "280.00", quote: "820.00 元", status: "wrong", correction: "820.00" },
  ] },
  { id: "contract", title: "服务协议", text: "乙方应在签收后 30 日内完成安装。\n\n服务期为两年，自验收之日起计算。", fields: [
    { id: "days", type: "时长", label: "安装期限", value: "30 天", quote: "30 日" },
    { id: "period", type: "时长", label: "服务期", value: "2 年", quote: "两年" },
  ] },
];

export function ExtractionReviewDemo() {
  const [docs, setDocs] = useState(documents);
  const [revision, setRevision] = useState(0);
  return <div className="w-full min-w-0 space-y-3">
    <ExtractionReview key={revision} documents={docs} onReview={(docId, id, correction) => setDocs(prev => prev.map(doc => doc.id !== docId ? doc : {
      ...doc, fields: doc.fields.map(f => f.id === id ? { ...f, status: correction === null ? "verified" : "wrong", correction: correction ?? undefined } : f),
    }))} />
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="tertiary" onClick={() => { setDocs(documents); setRevision(n => n + 1); }}>重置审核</Button>
      <span className="text-xs text-fg-grey-700">错误样例仅保留在本页。</span>
    </div>
  </div>;
}

const flow: BuilderStep[] = [
  { id: "lookup", title: "补充企业信息", detail: "查询官网和团队规模" },
  { id: "size", title: "团队超过 200 人？", branches: [
    { name: "企业客户", steps: [{ id: "schedule", title: "安排产品演示" }, { id: "assign", title: "分配客户经理" }] },
    { name: "自助开通", steps: [{ id: "guide", title: "准备入门指南" }, { id: "trial", title: "创建试用空间" }] },
  ] },
  { id: "record", title: "记录入驻进度" },
];

export function FlowBuilderDemo() {
  const [steps, setSteps] = useState(flow);
  const [revision, setRevision] = useState(0);
  return <div className="w-full min-w-0 space-y-3">
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="tertiary" onClick={() => { setSteps(flow); setRevision(n => n + 1); }}>重置流程</Button>
      <span className="text-xs text-fg-grey-700">选择分支后试运行，仅演示路径，不执行外部操作。</span>
    </div>
    <FlowBuilder key={revision} title="新用户入驻" trigger={{ id: "signup", title: "收到注册表单", detail: "新团队注册成功" }} steps={steps} onChange={setSteps} />
  </div>;
}

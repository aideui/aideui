"use client";

import { useState } from "react";
import { Button, FeedbackMemory, PermissionRequest, PromptLibrary, type FeedbackRule, type PermissionOutcome } from "@aideui/core";

const feedback = [
  { id: "1", author: "林晓", text: "请列出数据来源。", ruleId: "sources", time: "周一" },
  { id: "2", author: "陈雨", text: "先讲风险，再说亮点。", ruleId: "order", time: "周二" },
  { id: "3", author: "林晓", text: "数字后面标出原始页码。", ruleId: "sources", time: "周三" },
  { id: "4", author: "陈雨", text: "风险请放第一段。", ruleId: "order", time: "昨天" },
  { id: "5", author: "周安", text: "摘要再短一点。", ruleId: "length", time: "今天" },
  { id: "6", author: "林晓", text: "金额统一用万元。", ruleId: "money", time: "刚刚" },
];
const initialRules: FeedbackRule[] = [
  { id: "order", text: "先写风险，再写亮点", state: "kept", category: "结构", uses: 12 },
  { id: "sources", text: "标注资料与页码", state: "kept", category: "引用", uses: 8 },
  { id: "length", text: "精简摘要", state: "pending", category: "风格" },
  { id: "money", text: "以万元列示金额", state: "pending", category: "财务" },
];

export function FeedbackMemoryDemo() {
  const [rules, setRules] = useState(initialRules);
  return <div className="flex w-full max-w-2xl flex-col items-center gap-3">
    <FeedbackMemory limit={4} feedback={feedback} rules={rules}
      onDecide={(id, state) => setRules(items => items.map(item => item.id === id ? { ...item, state } : item))} />
    <Button size="sm" variant="tertiary" color="grey" onClick={() => setRules(initialRules)}>重置示例</Button>
  </div>;
}

export function PermissionRequestDemo() {
  const [outcome, setOutcome] = useState<PermissionOutcome>({ state: "pending" });
  const [round, setRound] = useState(0);
  return <div className="flex w-full max-w-lg flex-col items-center gap-3">
    <PermissionRequest key={round} requester="经营分析助手" action="读取 11 月订单明细"
      reason="为核对月报中的退款金额，需要按订单汇总退款记录。"
      effect="仅查看订单编号、金额与退款状态。不会修改订单或联系客户。"
      outcome={outcome} onAllow={duration => setOutcome(duration === "hour"
        ? { state: "allowed", duration, expiresAt: Date.now() + 3600000 } : { state: "allowed", duration })}
      onDeny={() => setOutcome({ state: "denied" })} onRevoke={() => setOutcome({ state: "revoked" })} />
    {outcome.state !== "pending" && <Button size="sm" onClick={() => { setRound(id => id + 1); setOutcome({ state: "pending" }); }}>重新请求</Button>}
  </div>;
}

export function PromptLibraryDemo() {
  const [message, setMessage] = useState("");
  return <div className="flex w-full max-w-2xl flex-col gap-3">
    <PromptLibrary prompts={[
      { id: "summary", title: "季度摘要", category: "报告", template: "整理{项目}的{季度}经营摘要，列出风险与下一步行动。" },
      { id: "review", title: "数据核对", category: "财务", template: "核对{报表}中的{指标}，指出差异并标注原始页码。" },
      { id: "meeting", title: "会议纪要", category: "协作", template: "整理{会议}的决议，按负责人列出待办。" },
      { id: "reply", title: "跟进邮件", category: "邮件", template: "给{收件人}写一封关于{主题}的跟进邮件，请{收件人}在周五前回复。" },
    ]} onUse={setMessage} />
    {message && <p role="status" className="self-end rounded-xl bg-fg-grey-100 p-3 text-sm [overflow-wrap:anywhere]">本地消息 · {message}</p>}
  </div>;
}

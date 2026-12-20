"use client";

import { useState } from "react";
import { Avatar, AgentRouter, AgentWorkbench, CollaborationStream, type CollaborationMessage } from "@aideui/core";
import { CalendarLinear, DocumentTextLinear, FolderOpenLinear, LetterLinear, MagniferLinear, UserLinear } from "@aideui/core/icons";

const action = "rounded-lg border border-fg-grey-200 px-3 py-2 text-xs text-fg-black hover:bg-fg-grey-50";
const requests = [
  { id: "4821", sender: "沈琳 · 工单", subject: "订单退款", body: "请原路退回订单 4821 的款项。", confidence: 0.94, destination: "billing" },
  { id: "4822", sender: "周成 · 在线咨询", subject: "无法登录", body: "重置密码后仍无法登录。", confidence: 0.91, destination: "tech" },
  { id: "4823", sender: "田恬 · 邮件", subject: "变更服务", body: "下个月想换个方案，可以联系我吗？", confidence: 0.52, destination: "sales" },
  { id: "4824", sender: "赵琪 · 邮件", subject: "企业报价", body: "请提供 50 个席位的年付价格。", confidence: 0.97, destination: "sales" },
];
export function AgentRouterDemo() {
  const [index, set] = useState(0);
  const request = requests[index];
  const agents = [["billing", "账务", "Claude Sonnet", 2], ["tech", "技术支持", "GPT-5", 2], ["sales", "销售", "Gemini Flash", 0]] as const;
  return <div className="w-full min-w-0 space-y-4">
    <AgentRouter title="支持中心" count={3 + index} model="Claude Haiku" request={request} confidence={request.confidence} destination={request.destination}
      agents={agents.map(([id, name, model, count]) => {
        const assigned = requests.slice(0, index + 1).filter(r => r.destination === id && r.confidence >= 0.8);
        const match = request.destination === id;
        const scope = { billing: "支付和退款", tech: "登录和故障", sales: "套餐和报价" }[id];
        return { id, name, model, score: match ? request.confidence : (1 - request.confidence) / 2,
          reason: match ? (request.confidence < .8 ? "变更意图不明确，转人工确认" : "请求涉及" + scope) : "未明确涉及" + scope,
          queue: count + assigned.length, activity: assigned.at(-1)?.subject ?? "等待任务" };
      })} />
    <button type="button" className={action} onClick={() => set((index + 1) % requests.length)}>{index === requests.length - 1 ? "重置演示" : "下一条请求"}</button>
  </div>;
}

const steps = [
  { label: "阅读林悦的请求" },
  { label: "读取预算表", file: "预算.xlsx", toolId: "drive" },
  { label: "查看周远下周日程", toolId: "calendar" },
  { label: "发送预算与邀请", toolId: "mail" },
];
export function AgentWorkbenchDemo() {
  const [count, set] = useState(3);
  return <div className="w-full min-w-0 space-y-4">
    <AgentWorkbench requester="林悦" avatar={<Avatar src="/images/blocks/people/lin-yue.jpg" size="sm" initials="林" />}
      prompt="下周和周远约半小时，会前把季度预算发给他。" assistant="办公助手" steps={steps.slice(0, count)} complete={count > steps.length}
      files={[{ name: "预算.xlsx", detail: "68 KB" }, { name: "启动会.docx", detail: "8 页" }, { name: "合同.pdf", detail: "12 页" }]}
      tools={[
        { id: "mail", name: "邮箱", icon: <LetterLinear size={16} />, scope: "读写邮件", activity: count > 4 ? "邀请已送达" : count === 4 ? "正在发送" : "已发送周报" },
        { id: "calendar", name: "日历", icon: <CalendarLinear size={16} />, scope: "查询空闲时间", activity: count > 3 ? "周三 10:00 可用" : count === 3 ? "查询下周日程" : "等待查询" },
        { id: "drive", name: "云盘", icon: <FolderOpenLinear size={16} />, scope: "只读", activity: count > 2 ? "已读取预算表" : count === 2 ? "读取预算表" : "等待请求" },
      ]} />
    <button type="button" className={action} onClick={() => set(count > 4 ? 1 : count + 1)}>{count > 4 ? "重置演示" : "下一步"}</button>
  </div>;
}

const members = [
  { id: "me", name: "你", icon: <UserLinear size={16} /> },
  { id: "research", name: "调研助手", icon: <MagniferLinear size={16} /> },
  { id: "writer", name: "写作助手", icon: <DocumentTextLinear size={16} /> },
];
const history: CollaborationMessage[] = [
  { id: "1", from: "research", to: "writer", kind: "handoff", time: "14:04", quote: "对比三个方案的月费。", body: "基础版免费，专业版每月 68 元，团队版每月 128 元。", files: ["定价表.csv", "检索记录 × 6"] },
  { id: "2", from: "writer", to: "me", kind: "question", time: "14:05", body: "是否需要在摘要中注明人数上限？" },
  { id: "3", from: "research", to: "writer", time: "14:06", body: "基础版最多邀请 10 人，团队版不限人数。" },
];
export function CollaborationStreamDemo() {
  const [messages, set] = useState(history);
  return <CollaborationStream members={members} messages={messages} live onSend={(to, body) => {
    const time = new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
    set(prev => [...prev, { id: String(prev.length + 1), from: "me", to, body, time }]);
  }} />;
}

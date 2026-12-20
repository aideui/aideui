"use client";

import { useState } from "react";
import { AgentFleet, AgentIssueStack, Button, type AgentIssue, type FleetAgent } from "@aideui/core";

function member(id: string, name: string, task: string, status: FleetAgent["status"], cost: number, children?: FleetAgent[]): FleetAgent {
  return { id, name, task, status, cost, children, model: children ? "通用模型" : "轻量模型", duration: Math.round(cost * 1200000), taskCount: 2 };
}
const fleet = [
  member("launch", "发布负责人", "周五上线新定价页", "running", 0.72, [
    member("research", "调研助手", "整理竞品定价", "done", 0.31),
    member("writer", "文案助手", "团队版是否保留试用？", "needs-you", 0.18),
    member("developer", "开发助手", "接入计费接口", "running", 0.29, [
      member("tester", "测试助手", "核对试用时长", "running", 0.12),
    ]),
  ]),
  member("support", "客服负责人", "处理消息队列", "running", 0.24, [
    member("intake", "分流助手", "标记问题类型", "running", 0.15),
    member("reply", "答复助手", "起草退款说明", "running", 0.17),
  ]),
  member("release", "交付负责人", "准备移动端版本", "running", 0.43, [
    member("build", "构建助手", "构建超时", "failed", 0.21),
    member("notes", "版本助手", "整理变更记录", "done", 0.09),
  ]),
  member("market", "市场负责人", "复盘试用转化", "done", 0.31, [
    member("metrics", "分析助手", "汇总近四周数据", "done", 0.1),
  ]),
];

export function AgentFleetDemo() {
  const [target, setTarget] = useState("");
  const [answer, setAnswer] = useState("");
  const [sent, setSent] = useState("");
  const [changes, setChanges] = useState<Record<string, Pick<FleetAgent, "task" | "status">>>({});
  function apply(a: FleetAgent): FleetAgent {
    if (changes[a.id]) return { ...a, ...changes[a.id] };
    return a.id === "writer" && sent ? { ...a, task: "已收到回复 · " + sent, status: "running" } : { ...a, children: a.children?.map(apply) };
  }
  return <div className="w-full min-w-0 space-y-3">
    <AgentFleet agents={fleet.map(apply)} onAnswer={setTarget} onTaskAction={(id, action) => {
      setTarget("");
      const task = { retry: "正在重新构建移动端版本", dismiss: "已忽略构建失败", approve: "已批准保留试用", reject: "已拒绝保留试用" }[action];
      setChanges(prev => ({ ...prev, [id]: { task, status: action === "retry" ? "running" : "done" } }));
    }} />
    {Object.keys(changes).length > 0 && <Button size="sm" variant="tertiary" onClick={() => setChanges({})}>重置任务</Button>}
    {target && <form className="flex flex-wrap gap-2" onSubmit={e => {
      e.preventDefault();
      if (!answer.trim()) return;
      setSent(answer.trim());
      setTarget("");
      setAnswer("");
    }}>
      <input autoFocus aria-label="回复文案助手" placeholder="回复文案助手" className="min-w-0 flex-1 rounded-xl border border-fg-grey-200 bg-background px-3 text-sm" value={answer} onChange={e => setAnswer(e.target.value)} />
      <Button type="submit" size="sm" disabled={!answer.trim()}>发送回复</Button>
      <Button type="button" size="sm" variant="tertiary" onClick={() => setTarget("")}>取消</Button>
    </form>}
    {sent && <Button size="sm" variant="tertiary" onClick={() => setSent("")}>重置回复</Button>}
  </div>;
}

const issues: AgentIssue[] = [
  { id: "session", kind: "缺陷", title: "修复新用户登录失败", description: "密钥轮换后，新注册用户无法创建会话。已定位到缓存未刷新。", priority: "高", users: 78, agent: "排查助手", status: "修复中", time: "4 分钟前" },
  { id: "invite", kind: "改进", title: "补充邀请过期提示", description: "邀请链接失效时说明原因，并提供重新申请入口。", priority: "中", users: 24, agent: "交互助手", status: "待审阅", time: "9 分钟前" },
  { id: "price", kind: "缺陷", title: "统一年付金额的小数位", description: "订单页和账单页的舍入规则不同，已补充边界样例。", priority: "高", users: 39, agent: "计费助手", status: "测试中", time: "12 分钟前" },
  { id: "guide", kind: "文档", title: "更新团队版说明", description: "在试用规则中补充成员席位的计费方式。", priority: "低", users: 12, agent: "文案助手", status: "待审阅", time: "20 分钟前" },
  { id: "export", kind: "性能", title: "缩短大报表导出时间", description: "改为分批写入，降低导出时的峰值内存。", priority: "中", users: 57, agent: "性能助手", status: "验证中", time: "24 分钟前" },
  { id: "mail", kind: "缺陷", title: "避免重复提醒", description: "同一天多次更新到期日时只发送最后一次提醒。", priority: "中", users: 18, agent: "通知助手", status: "已修复", time: "32 分钟前" },
];

export function AgentIssueStackDemo() {
  const [variant, setVariant] = useState<"stack" | "cycle">("stack");
  const [current, setCurrent] = useState(issues[0].id);
  const index = issues.findIndex(item => item.id === current);
  return <div className="w-full min-w-0 space-y-3">
    <div className="flex justify-center gap-2">
      {(["stack", "cycle"] as const).map(mode => <Button key={mode} size="sm" aria-pressed={mode === variant} variant={mode === variant ? "primary" : "tertiary"} onClick={() => setVariant(mode)}>{mode === "stack" ? "堆叠" : "循环"}</Button>)}
    </div>
    <AgentIssueStack variant={variant} onChange={setCurrent} issues={issues.map((issue, i) => ({ ...issue, pullRequest: { label: "#" + (412 - i), href: "#change-summary" } }))} />
    <p id="change-summary" className="text-center text-xs text-fg-grey-700">变更 #{412 - index} · {issues[index].title} · {issues[index].status}</p>
  </div>;
}

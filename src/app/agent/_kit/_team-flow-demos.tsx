"use client";

import { useEffect, useState } from "react";
import { AgentLoop, AgentMailroom, AgentOrgChart, type MailroomItem, type OrgPerson } from "@aideui/core";
import { ChartSquareLinear, CodeLinear, DocumentTextLinear, MagniferLinear, UserCheckLinear } from "@aideui/core/icons";

const button = "rounded-lg border border-fg-grey-200 px-3 py-2 text-xs text-fg-black enabled:hover:bg-fg-grey-100 disabled:opacity-50";
const stages = [
  { id: "plan", name: "规划", icon: <DocumentTextLinear size={16} /> },
  { id: "build", name: "开发", icon: <CodeLinear size={16} /> },
  { id: "qa", name: "测试", icon: <ChartSquareLinear size={16} /> },
  { id: "review", name: "评审", icon: <UserCheckLinear size={16} /> },
  { id: "security", name: "安全", icon: <MagniferLinear size={16} /> },
];
const visits = [
  { stageId: "plan", task: "拆解优惠券需求", seconds: 10, tokens: 1500 },
  { stageId: "build", task: "实现结账抵扣", seconds: 24, tokens: 2800 },
  { stageId: "qa", task: "移动端布局异常", seconds: 8, tokens: 750 },
  { stageId: "build", task: "修复窄屏换行", seconds: 10, tokens: 620 },
  { stageId: "qa", task: "通过 32 项测试", seconds: 7, tokens: 460 },
  { stageId: "review", task: "补充过期提示", seconds: 9, tokens: 730 },
  { stageId: "build", task: "加入过期提示", seconds: 11, tokens: 820 },
  { stageId: "qa", task: "通过 34 项测试", seconds: 6, tokens: 360 },
  { stageId: "review", task: "评审通过", seconds: 5, tokens: 480 },
  { stageId: "security", task: "复核抵扣权限", seconds: 8, tokens: 650 },
];
const returns = [
  { from: "qa", to: "build", reason: "测试失败" },
  { from: "review", to: "build", reason: "修改意见" },
  { from: "security", to: "build", reason: "风险退回" },
];

export function AgentLoopDemo() {
  const [count, seek] = useState(4);
  const artifacts = ["结账页 · 375", "结账页 · 1440", "优惠券", "构建日志", "安全检查"].map((name, i) => {
    const ready = count >= [4, 5, 7, 2, 10][i];
    const details = ["窄屏优惠券提示已换行。", "桌面结账区域通过布局检查。", "过期优惠券会显示失效原因。", "开发构建成功，已生成结账页面。", "已核对抵扣权限与金额上限。"];
    return {
      id: String(i), name, stageId: ["qa", "qa", "build", "build", "security"][i],
      preview: !ready ? "待生成" : i < 2 ? <span className={`space-y-1 rounded border border-fg-grey-200 bg-background p-1 ${i ? "w-20" : "w-9"}`}>
        <span className="block h-1 w-2/3 bg-fg-grey-300" /><span className="block h-3 bg-fg-grey-100" /><span className="block h-1.5 bg-fg-blue" />
      </span> : <span className="text-xs">{["", "", "优惠 −¥20", "Build OK", "检查通过"][i]}</span>,
      detail: ready ? details[i] : "尚未执行到生成这项交付物的步骤。",
    };
  });
  return <div className="w-full space-y-3">
    <AgentLoop title="结账页优惠券" stages={stages} returns={returns} artifacts={artifacts} visits={visits.slice(0, count)} complete={count === visits.length} />
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={count === 1} onClick={() => seek(count - 1)}>上一步</button>
      <button type="button" className={button} disabled={count === visits.length} onClick={() => seek(count + 1)}>下一步</button>
      <button type="button" className={button} onClick={() => seek(1)}>回到开始</button>
    </div>
  </div>;
}

const teams = [{ id: "billing", name: "账务组" }, { id: "support", name: "支持组" }, { id: "sales", name: "销售组" }];
const messages: MailroomItem[] = [
  { id: "duplicate", subject: "重复扣款", sender: "方宁", channel: "mail", status: "reading" },
  { id: "pause", subject: "能否暂停服务？", reason: "涉及订阅暂停和后续扣款，需核对服务周期。", sender: "陈远", channel: "chat", status: "inbox" },
  { id: "password", subject: "没有收到重置邮件", sender: "陶然", channel: "ticket", status: "inbox" },
  { id: "quote", subject: "需要企业报价", sender: "周明", channel: "mail", status: "inbox" },
  { id: "invoice", subject: "发票地址有误", sender: "孙琪", channel: "mail", status: "assigned", teamId: "billing" },
  { id: "import", subject: "导入时缺行", sender: "许一", channel: "ticket", status: "assigned", teamId: "support" },
  { id: "demo", subject: "团队演示预约", sender: "胡林", channel: "chat", status: "assigned", teamId: "sales" },
];
const routing: Record<string, string> = { duplicate: "billing", password: "support", quote: "sales" };

export function AgentMailroomDemo() {
  const [items, setItems] = useState(messages);
  const [moved, setMoved] = useState("duplicate");
  const [playing, play] = useState(false);
  const [revision, reset] = useState(0);
  const reading = items.find(item => item.status === "reading");
  const next = items.find(item => item.status === "inbox");
  const work = reading ?? next;
  function assign(id: string, teamId: string) {
    setItems(list => list.map(item => item.id === id ? { ...item, status: "assigned", teamId } : item));
    setMoved(id);
  }
  function advance(item: MailroomItem) {
    const teamId = routing[item.id];
    setItems(list => list.map(m => {
      if (m.id !== item.id) return m;
      if (m.status === "inbox") return { ...m, status: "reading" };
      if (!teamId) return { ...m, status: "review", reason: "可能涉及计费或服务设置，请选择接收团队。" };
      return { ...m, status: "assigned", teamId };
    }));
    setMoved(item.id);
  }
  useEffect(() => {
    if (!playing || !work) return;
    const timer = setTimeout(() => advance(work), 1400);
    return () => clearTimeout(timer);
  }, [playing, work]);
  return <div className="w-full space-y-3">
    <AgentMailroom key={revision} teams={teams} items={items} movedId={moved} onAssign={assign} />
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={!work} onClick={() => play(!playing)}>{playing && work ? "暂停" : "自动分派"}</button>
      <button type="button" className={button} disabled={!work} onClick={() => { play(false); if (work) advance(work); }}>下一步</button>
      <button type="button" className={button} onClick={() => { play(false); setItems(messages); setMoved("duplicate"); reset(revision + 1); }}>重置</button>
    </div>
  </div>;
}

const root: OrgPerson = {
  id: "lead", name: "林悦", avatar: "/images/blocks/people/lin-yue.jpg", role: "运营负责人", reports: [
    { id: "support", name: "周远", avatar: "/images/blocks/people/zhou-yuan.jpg", role: "支持主管", agents: [
      { id: "triage", name: "工单分诊", model: "分类助手", status: "working" },
      { id: "refund", name: "退款复核", model: "账务助手", status: "waiting", request: "退款金额超过自动处理上限，请负责人复核。" },
    ] },
    { id: "engineering", name: "苏婉清", avatar: "/images/blocks/people/su-wanqing.jpg", role: "研发主管", agents: [
      { id: "review", name: "代码评审", model: "开发助手", status: "working" },
      { id: "tests", name: "自动测试", model: "质量助手", status: "working" },
      { id: "release", name: "发布检查", model: "部署助手", status: "idle" },
    ] },
  ],
};

export function AgentOrgChartDemo() {
  const [resolution, resolve] = useState("");
  const [owner, notify] = useState("");
  return <div className="w-full space-y-3">
    <AgentOrgChart title="运营团队" root={resolution ? { ...root, reports: root.reports?.map(p => ({ ...p,
      agents: p.agents?.map(a => a.id === "refund" ? { ...a, status: "working" as const, request: resolution } : a),
    })) } : root} onResolve={(_, reply) => resolve(reply ? "已回复 · " + reply : "已批准退款复核")} onEscalate={owner ? undefined : (_, id) => notify(root.reports?.find(p => p.id === id)?.name ?? "")} />
    {(owner || resolution) && <p role="status" className="text-sm text-fg-black">{resolution || `退款复核已转交${owner}，等待负责人处理。`}<button type="button" className={button} onClick={() => { notify(""); resolve(""); }}>重置演示</button></p>}
  </div>;
}

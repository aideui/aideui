"use client";

import { useState } from "react";
import { IntegrationPicker, IntegrationSettings, type IntegrationService } from "@aideui/core";

function mark(letter: string, color: string) {
  return <span className={`flex size-full items-center justify-center rounded-[inherit] font-semibold text-white ${color}`}>{letter}</span>;
}

const catalog: IntegrationService[] = [
  { id: "linear", name: "Linear", icon: mark("L", "bg-fg-violet-700"), category: "项目管理", connected: true, description: "将对话中的需求转成任务，跟踪团队进展。", features: ["从消息创建任务", "同步任务状态", "关联客户反馈"] },
  { id: "notion", name: "Notion", icon: mark("N", "bg-fg-grey-700"), category: "团队知识库", connected: true, description: "把团队文档带入对话。", features: ["查找页面", "归档会议纪要"] },
  { id: "stripe", name: "Stripe", icon: mark("S", "bg-fg-blue-700"), category: "收付款", connected: true, description: "查询客户的订阅和账单。", features: ["核对付款记录", "查看退款进度"] },
  { id: "figma", name: "Figma", icon: mark("F", "bg-fg-violet-700"), category: "设计协作", connected: false, description: "跟踪设计稿的变更。", features: ["预览画板", "整理评审意见"] },
  { id: "hubspot", name: "HubSpot", icon: mark("H", "bg-fg-yellow-700"), category: "客户管理", connected: false, description: "汇总销售线索。", features: ["查看联系人", "跟踪商机"] },
  { id: "shopify", name: "Shopify", icon: mark("S", "bg-fg-green-700"), category: "电商", connected: false, description: "在会话里了解店铺运营情况。", features: ["查询订单", "查看商品库存"] },
  { id: "airtable", name: "Airtable", icon: mark("A", "bg-fg-cyan-700"), category: "数据表", connected: false, description: "用数据表回答业务问题。", features: ["查询记录", "整理报表"] },
];

export function IntegrationPickerDemo() {
  const [services, setServices] = useState(catalog);
  const [detail, setDetail] = useState<string>();
  const selected = services.find(item => item.id === detail);
  return <div className="w-full max-w-2xl space-y-3">
    <IntegrationPicker onExplore={id => setDetail(id === detail ? undefined : id)} services={services} onToggle={(id, connected) =>
    setServices(items => items.map(item => item.id === id ? { ...item, connected } : item))} />
    {selected && <p role="status" className="text-sm text-fg-grey-700">{selected.name} · {selected.category} · {selected.connected ? "已连接，可在对话中使用。" : "请先启用连接。"}仅在本地模拟，不会访问外部数据。</p>}
  </div>;
}

export function IntegrationSettingsDemo() {
  const [config, setConfig] = useState({ enabled: true, site: "store.example.com", timezone: "Asia/Shanghai" });
  const [message, setMessage] = useState("仅供演示，请勿输入真实密钥。");
  return (
    <div className="w-full max-w-lg space-y-2">
      <IntegrationSettings name="Shopify 店铺" connectedAt="已于 3 月 4 日 09:12 连接" saved={config}
        icon={<span aria-hidden="true" className="rounded-lg bg-fg-green-400 px-2 py-1 text-sm text-fg-black">S</span>}
        timezones={["Asia/Shanghai", "Europe/Berlin", "America/Los_Angeles", "UTC"]}
        onGenerate={() => "demo-" + crypto.randomUUID()}
        onSave={(next, key) => { setConfig(next); setMessage(key ? "已模拟替换密钥，未保存密钥内容。" : "配置已保存至本次演示。"); }} />
      <p role="status" className="text-center text-xs text-fg-grey-700">{message}</p>
    </div>
  );
}

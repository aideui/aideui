"use client";

import { useState, type ReactNode } from "react";
import { AideUILogoMark } from "../../_components/aideui-logo-mark";
import { IntegrationPicker, IntegrationSettings, type IntegrationService } from "@aideui/core";

function shop() {
  return <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true">
    <path d="M8 9C8 0 16 0 16 9" fill="none" stroke="currentColor" strokeWidth="1.5"/>
    <path d="M6 7L17 5L19 8L21 21L4 20Z" fill="currentColor"/>
    <path d="M14 10C9 9 9 12 12 13S14 17 9 16" fill="none" stroke="var(--shop-letter, #fff)" strokeWidth="1.8"/>
  </svg>;
}

function mark(color:string, shape:ReactNode) {
  return <span aria-hidden="true" className={`grid size-full place-items-center rounded-[inherit] ${color}`}>
    <svg className="w-3/5" viewBox="0 0 24 24" fill="currentColor">{shape}</svg>
  </span>;
}

const catalog: IntegrationService[] = [
  { id:"linear", domain:"linear.app", name:"Linear", category:"项目管理", connected:true,
    icon:mark("bg-[#5e6ad2] text-white", <><circle cx="12" cy="12" r="11"/><path d="M0 4L20 24M0 9L15 24M0 14L10 24" stroke="#5e6ad2" strokeWidth="1.7"/></>),
    description:"把对话中的需求转成 Linear 任务，让团队在两边都能看到最新进展。",
    features:["从任意消息创建任务","双向同步任务状态","将任务关联到客户"] },
  { id:"notion", domain:"notion.so", name:"Notion", category:"文档与知识库", connected:true,
    icon:mark("bg-background text-foreground", <g stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" fill="none"><path d="M2 3L17 2L22 6V21L6 22L2 18ZM2 3L6 7L22 6M6 7V22"/><path d="M10 19V10L17 18V9M9 10H11M16 9H18M9 19H11" strokeWidth="2"/></g>),
    description:"在对话中查阅团队知识库，把讨论结论整理到 Notion 页面。",
    features:["查找文档和页面","归档会议纪要","更新团队知识库"] },
  { id:"stripe", domain:"stripe.com", name:"Stripe", category:"收付款", connected:true,
    icon:mark("bg-[#635bff] text-white", <path d="M19 2V8C15 6 9 5 10 8C11 10 20 10 20 16C20 23 12 25 5 22V16C9 18 15 19 14 16C13 14 4 14 4 8C4 2 11 -1 19 2"/>),
    description:"直接查阅 Stripe 里的客户订阅和费用明细，及时处理账单问题。",
    features:["核对付款记录","查看退款进度","查询订阅状态"] },
  { id:"figma", domain:"figma.com", name:"Figma", category:"设计协作", connected:false,
    icon:mark("bg-fg-grey-100", <><path fill="#f24e1e" d="M12 1H8.3a3.7 3.7 0 0 0 0 7.4H12Z"/><path fill="#ff7262" d="M12 1h3.7a3.7 3.7 0 1 1 0 7.4H12Z"/><path fill="#a259ff" d="M12 8.4H8.3a3.7 3.7 0 0 0 0 7.4H12Z"/><circle cx="15.7" cy="12.1" r="3.7" fill="#1abcfe"/><path d="M12 15.8H8.3a3.7 3.7 0 1 0 3.7 3.7Z" fill="#0acf83"/></>),
    description:"在团队对话里分享 Figma 设计稿，跟踪版本变化和评审意见。",
    features:["预览画板","整理评审意见","查找最新设计稿"] },
  { id:"hubspot", domain:"hubspot.com", name:"HubSpot", category:"客户管理", connected:false,
    icon:mark("bg-[#ff795c] text-white", <><path d="M4 4L14 14L8 21M17 4V11" fill="none" stroke="currentColor" strokeWidth="2.5"/><circle cx="4" cy="4" r="2.4"/><circle cx="8" cy="21" r="2"/><circle cx="17" cy="4" r="2"/><circle cx="17" cy="14" r="4.3" fill="none" stroke="currentColor" strokeWidth="2.5"/></>),
    description:"汇总客户信息与沟通记录，跟踪每条销售线索的下一步行动。",
    features:["查看联系人","跟踪商机","同步沟通记录"] },
  { id:"shopify", domain:"shopify.com", name:"Shopify", category:"电商", connected:false,
    icon:<span className="grid size-full place-items-center rounded-[inherit] bg-[#95bf47] p-[12%] text-white [--shop-letter:#659827]">{shop()}</span>,
    description:"在会话里查看 Shopify 店铺的订单、商品库存和发货进度。",
    features:["查询订单","查看商品库存","跟踪发货状态"] },
  { id:"airtable", domain:"airtable.com", name:"Airtable", category:"数据表", connected:false,
    icon:mark("bg-fg-grey-100", <><path fill="#ffbf00" d="M1 7L12 2L23 7L12 11Z"/><path fill="#18bfff" d="M13 13L23 9V18L13 22Z"/><path fill="#f82b60" d="M1 9L11 13L1 18Z"/></>),
    description:"查找 Airtable 数据表里的业务记录，整理最新的统计报表。",
    features:["查询记录","整理报表","更新数据表"] },
  { id:"webflow", domain:"webflow.com", name:"Webflow", category:"网站", connected:false,
    icon:mark("bg-[#146ef5] text-white", <path d="M1 6H14L10 10H1ZM24 6V18H18V13L13 18H7L19 6ZM1 12H8L2 18H1Z"/>),
    description:"查阅网站内容和页面信息，了解 Webflow 的发布进度。",
    features:["查找页面","整理发布记录","查看内容变更"] },
  { id:"vercel", domain:"vercel.com", name:"Vercel", category:"开发工具", connected:false,
    icon:mark("bg-black text-white", <path d="M12 3L23 21H1Z"/>),
    description:"在对话里查看 Vercel 项目的构建结果和生产环境部署状态。",
    features:["查找预览地址","定位构建错误","查看部署记录"] },
  { id:"clickup", domain:"clickup.com", name:"ClickUp", category:"项目管理", connected:false,
    icon:mark("bg-background", <g fill="none" strokeWidth="4"><path d="M3 14Q12 26 21 14" stroke="#8b5cf6"/><path d="M4 10L12 3L20 10" stroke="#fb5578"/></g>),
    description:"把对话中的待办事项发到 ClickUp 项目列表，跟进团队进度。",
    features:["创建任务","查看截止日期","更新任务状态"] },
];

export function IntegrationPickerDemo({ preview = false }: { preview?: boolean } = {}) {
  const [services, setServices] = useState(catalog);
  const [detail, setDetail] = useState<string>();
  const selected = services.find(item => item.id === detail);
  return <div inert={preview || undefined} className={preview
    ? "w-full max-w-[660px] [&_*]:animate-none! [&_*]:transition-none!"
    : "w-full max-w-[660px] space-y-3"}>
    <IntegrationPicker motion={preview ? "none" : "auto"} hostIcon={<AideUILogoMark className="size-6 [--fg-blue-500:var(--fg-grey-600)]"/>}
      onNavigate={() => setDetail(undefined)} onExplore={id => setDetail(id === detail ? undefined : id)} services={services} onToggle={(id, connected) =>
        setServices(items => items.map(item => item.id === id ? { ...item, connected } : item))} />
    {selected && <p role="status" className="text-xs leading-[18px] text-fg-grey-700">{selected.name} · {selected.category} · {selected.connected ? "已连接，可在对话中使用。" : "请先启用连接。"}仅在本地模拟，不会访问外部数据。</p>}
  </div>;
}

// Offsets for the example connection date, 4 March 2026.
const zones = {
  "America/Los_Angeles": "(GMT −08:00) 洛杉矶",
  "America/New_York": "(GMT −05:00) 纽约",
  "America/Sao_Paulo": "(GMT −03:00) 圣保罗",
  "Europe/London": "(GMT +00:00) 伦敦",
  "Europe/Berlin": "(GMT +01:00) 柏林",
  "Europe/Amsterdam": "(GMT +01:00) 阿姆斯特丹",
  "Europe/Warsaw": "(GMT +01:00) 华沙",
  "Europe/Athens": "(GMT +02:00) 雅典",
  "Asia/Dubai": "(GMT +04:00) 迪拜",
  "Asia/Kolkata": "(GMT +05:30) 孟买",
  "Asia/Shanghai": "(GMT +08:00) 上海",
  "Asia/Singapore": "(GMT +08:00) 新加坡",
  "Asia/Tokyo": "(GMT +09:00) 东京",
  "Australia/Sydney": "(GMT +11:00) 悉尼",
  UTC: "UTC",
};

export function IntegrationSettingsDemo({ preview = false }: { preview?: boolean } = {}) {
  const [config, setConfig] = useState({ enabled: true, site: "lumen-studio.com", timezone: "Europe/Berlin" });
  const [message, setMessage] = useState("仅供演示，请勿输入真实密钥。");
  return (
    <div inert={preview || undefined} className={preview ? "w-full max-w-[560px] [&_*]:animate-none! [&_*]:transition-none!" : "w-full max-w-[560px] space-y-2"}>
      <IntegrationSettings motion={preview ? "none" : "auto"} name="Shopify 店铺" count={128} connectedAt="已于 2026 年 3 月 4 日 09:12 连接" saved={config}
        icon={<span aria-hidden="true" className="size-8 text-[#78a63d] [--shop-letter:var(--background)]">{shop()}</span>}
        timezones={Object.keys(zones)} timezoneLabels={zones}
        onGenerate={() => "demo-" + crypto.randomUUID()}
        onSave={(next, key) => { setConfig(next); setMessage(key ? "已模拟替换密钥，未保存密钥内容。" : "配置已保存至本次演示。"); }} />
      {!preview && <p role="status" className="text-center text-[13px] leading-[18px] text-fg-grey-700">{message}</p>}
    </div>
  );
}

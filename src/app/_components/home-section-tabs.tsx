"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";

const loading = () => <p className="home-template-loading" role="status">正在加载模板…</p>;

const pages = [
  { name: "analytics", title: "数据分析", Template: dynamic(() => import("../templates/(dashboards)/dashboards/analytics/page"), { loading }) },
  { name: "project-2", title: "项目管理", Template: dynamic(() => import("../templates/(dashboards)/dashboards/project-2/page"), { loading }) },
  { name: "finance-1", title: "财务概览", Template: dynamic(() => import("../templates/(dashboards)/dashboards/finance-1/page"), { loading }) },
  { name: "ecommerce-3", title: "订单工作台", Template: dynamic(() => import("../templates/(dashboards)/dashboards/ecommerce-3/page"), { loading }) },
  { name: "crm", title: "客户分析", Template: dynamic(() => import("../templates/(dashboards)/dashboards/crm/page"), { loading }) },
];

export function HomePageTabs() {
  const [active, setActive] = useState(0);
  const { Template } = pages[active];
  return (
    <div className="home-pages">
      <div className="home-segment" role="tablist" aria-label="模板示例">
        {pages.map((item, index) => (
          <button key={item.name} type="button" role="tab" aria-selected={index === active} aria-controls="home-pages-panel" onClick={() => setActive(index)}>
            {item.title}
          </button>
        ))}
      </div>
      <div id="home-pages-panel" role="tabpanel" className="home-pages-frame">
        <div className="home-pages-live"><Template /></div>
      </div>
    </div>
  );
}

const tools = [
  { title: "Skill", body: "组件清单和页面规范。", command: "curl -fsSL https://www.forgeui.org/install-skill.sh | bash", href: "/docs/ui-for-agents" },
  { title: "MCP", body: "查组件参数和整页源码。", command: "claude mcp add --transport http forge https://www.forgeui.org/api/mcp", href: "/docs/mcp" },
  { title: "AGENTS.md", body: "放项目根目录，不装插件也能用。", command: "curl -fsSL https://www.forgeui.org/agents-md > AGENTS.md", href: "/docs/agents-md" },
  { title: "DESIGN.md", body: "一页纸的视觉规则。", command: "curl -fsSL https://www.forgeui.org/DESIGN.md > DESIGN.md", href: "/docs/design-md" },
];

export function HomeToolTabs() {
  const [active, setActive] = useState(0);
  const tool = tools[active];
  return (
    <div className="home-tools">
      <div className="home-segment" role="tablist" aria-label="接入方式">
        {tools.map((item, index) => (
          <button key={item.title} type="button" role="tab" aria-selected={index === active} aria-controls="home-tools-panel" onClick={() => setActive(index)}>
            {item.title}
          </button>
        ))}
      </div>
      <div id="home-tools-panel" role="tabpanel" className="home-tools-panel">
        <code><span aria-hidden="true">$ </span>{tool.command}</code>
        <p>{tool.body} <Link href={tool.href}>说明</Link></p>
      </div>
    </div>
  );
}

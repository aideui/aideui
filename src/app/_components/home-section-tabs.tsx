"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useState } from "react";
import { asset } from "@/lib/asset";

const pages = [
  { name: "agent-run", title: "任务会话" },
  { name: "ai-workspace-overview", title: "智能体工作台" },
  { name: "workflow-builder", title: "工作流编排" },
  { name: "kanban-board", title: "项目看板" },
  { name: "transactions-table", title: "交易流水" },
  { name: "order-form", title: "分步表单" },
];

export function HomePageTabs() {
  const [active, setActive] = useState(0);
  const page = pages[active];
  return (
    <div className="home-pages">
      <div className="home-segment" role="tablist" aria-label="页面示例">
        {pages.map((item, index) => (
          <button key={item.name} type="button" role="tab" aria-selected={index === active} aria-controls="home-pages-panel" onClick={() => setActive(index)}>
            {item.title}
          </button>
        ))}
      </div>
      <Link href={`/blocks/${page.name}`} id="home-pages-panel" role="tabpanel" className="home-pages-frame">
        <img src={asset(`/images/home/block-${page.name}.webp`)} alt={`${page.title}页面`} loading="lazy" />
      </Link>
    </div>
  );
}

const tools = [
  { title: "Skill", body: "组件清单、页面规范和审计清单，编码助手按需读取。", command: "curl -fsSL https://www.forgeui.org/install-skill.sh | bash", href: "/docs/ui-for-agents" },
  { title: "MCP", body: "查组件参数、页面组件源码和模板。", command: "claude mcp add --transport http forge https://www.forgeui.org/api/mcp", href: "/docs/mcp" },
  { title: "AGENTS.md", body: "放在项目根目录的使用规则，不装插件也能用。", command: "curl -fsSL https://www.forgeui.org/agents-md > AGENTS.md", href: "/docs/agents-md" },
  { title: "DESIGN.md", body: "一页纸的视觉规则：颜色、字色层级、圆角和状态。", command: "curl -fsSL https://www.forgeui.org/DESIGN.md > DESIGN.md", href: "/docs/design-md" },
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

import Link from "next/link";
import blockRegistry from "@/blocks/registry.json";
import type { ReactNode } from "react";
import { ArrowRightLinear } from "@aideui/core/icons";
import { IcpFiling } from "./icp-filing";
import { HomeAgentCompare } from "./home-agent-compare";
import { HomeAgentKit } from "./home-agent-kit";
import { AGENT_ENTRIES } from "../agent/_kit/_agent-meta";
import { HomeCopyPrompt } from "./home-copy-prompt";
import { HomePageTabs, HomeToolTabs } from "./home-section-tabs";
import { changelogHref } from "../docs/_changelog";
import { coreVersion } from "../docs/_versions";
import { AideUILogoMark } from "./aideui-logo-mark";

function SectionHeading({ eyebrow, title, muted, children }: { eyebrow: string; title: string; muted: string; children?: ReactNode }) {
  return (
    <div className="home-section-heading">
      <div>
        <p className="home-eyebrow">{eyebrow}</p>
        <h2 className="home-section-title">
          {title}
          <span>{muted}</span>
        </h2>
      </div>
      {children && <div className="home-section-lead">{children}</div>}
    </div>
  );
}

function MoreLink({ href, children, external }: { href: string; children: ReactNode; external?: boolean }) {
  const content = <>{children}<ArrowRightLinear size={14} color="currentColor" aria-hidden="true" /></>;
  return external
    ? <a href={href} target="_blank" rel="noreferrer" className="home-more-link">{content}</a>
    : <Link href={href} className="home-more-link">{content}</Link>;
}

const footerColumns = [
  { title: "产品", links: [{ label: "组件", href: "/components" }, { label: "页面组件", href: "/blocks" }, { label: "模板", href: "/templates" }, { label: "AideUI Starter", href: "https://github.com/aideui/starter" }] },
  { title: "文档", links: [{ label: "快速开始", href: "/docs/quick-start" }, { label: "使用指南", href: "/guides" }, { label: "文章", href: "/articles" }, { label: "详细安装", href: "/docs/installation" }, { label: "故障排查", href: "/docs/troubleshoot" }, { label: "更新日志", href: "/docs/changelog" }] },
  { title: "给编码助手", links: [{ label: "Skill", href: "/docs/ui-for-agents" }, { label: "MCP 服务器", href: "/docs/mcp" }, { label: "AGENTS.md", href: "/docs/agents-md" }, { label: "DESIGN.md", href: "/docs/design-md" }, { label: "LLMs.txt", href: "/docs/llms-txt" }] },
  { title: "社区", links: [{ label: "GitHub", href: "https://github.com/aideui/aideui" }, { label: "反馈问题", href: "https://github.com/aideui/aideui/issues" }, { label: "npm", href: "https://www.npmjs.com/package/@aideui/core" }] },
];

export function HomeSections() {
  return (
    <>
      <section className="home-section">
        <SectionHeading eyebrow="AideUI Agent" title="接上 AideUI Agent，" muted="改页面又快又准。">
          组件把状态交给助手，少走弯路，改完自己核对。
        </SectionHeading>
        <HomeAgentCompare />
        <div className="home-link-row">
          <code className="home-install">npm i @aideui/agent</code>
          <MoreLink href="/agent">了解 AideUI Agent</MoreLink>
        </div>
      </section>

      <section className="home-section">
        <SectionHeading eyebrow="智能体组件" title="AI 功能的界面，" muted="已经替你做好。">
          对话、思考、工具调用、确认，{AGENT_ENTRIES.length} 个组件开箱即用。
        </SectionHeading>
        <HomeAgentKit />
        <div className="home-link-row">
          <MoreLink href="/agent">浏览全部智能体组件</MoreLink>
          <MoreLink href="/agent/scenarios">看完整场景</MoreLink>
        </div>
      </section>

      <section className="home-section">
        <SectionHeading eyebrow="组件与整页" title="从一个组件，" muted="到一整套后台。">
          60 多个组件、{blockRegistry.length} 个整页、8 套模板，一套规范。
        </SectionHeading>
        <HomePageTabs />
        <div className="home-link-row">
          <MoreLink href="/blocks">浏览全部 {blockRegistry.length} 个页面组件</MoreLink>
          <MoreLink href="/templates">查看 8 套业务模板</MoreLink>
          <MoreLink href="https://github.com/aideui/starter" external>AideUI Starter</MoreLink>
        </div>
      </section>

      <section className="home-section home-section-last">
        <SectionHeading eyebrow="给编码助手" title="让编码助手，" muted="照着规范写页面。">
          Claude Code、Codex、Cursor 装好就会用。
          <HomeCopyPrompt />
        </SectionHeading>
        <HomeToolTabs />
      </section>

      <footer className="home-footer">
        <div className="home-footer-top">
          <div className="home-footer-brand">
            <Link href="/" className="home-footer-logo">
              <AideUILogoMark className="size-7" />
              <span>AideUI</span>
            </Link>
            <p>中文后台的 React 组件库，从组件到整页，一套规范到底。</p>
            <Link href={changelogHref(coreVersion)} className="home-footer-version">
              <span aria-hidden="true" />core {coreVersion} 更新说明
            </Link>
          </div>
          {footerColumns.map((column) => (
            <div key={column.title} className="home-footer-column">
              <p>{column.title}</p>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith("http")
                      ? <a href={link.href} target="_blank" rel="noreferrer">{link.label}</a>
                      : <Link href={link.href}>{link.label}</Link>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="home-footer-bottom">
          <span className="home-footer-legal">
            <span>© 2026 AideUI · MIT License</span>
            <IcpFiling className="home-footer-icp" />
          </span>
          <a href="https://github.com/aideui/aideui" target="_blank" rel="noreferrer" aria-label="GitHub" className="home-footer-icon">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.57.11.78-.25.78-.55 0-.27-.01-1.18-.02-2.14-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.27-5.24-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.17a10.93 10.93 0 0 1 5.73 0c2.18-1.48 3.14-1.17 3.14-1.17.63 1.58.23 2.75.12 3.04.73.8 1.17 1.82 1.17 3.07 0 4.4-2.69 5.37-5.26 5.65.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .3.2.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" /></svg>
          </a>
        </div>
      </footer>
    </>
  );
}

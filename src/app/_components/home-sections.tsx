/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightLinear } from "@forge-ui-official/core/icons";
import { asset } from "@/lib/asset";
import { HomeCopyPrompt } from "./home-copy-prompt";
import { HomePageTabs, HomeToolTabs } from "./home-section-tabs";
import { changelogHref } from "../docs/_changelog";
import { coreVersion } from "../docs/_versions";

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

const stats = [
  { value: "3 次", before: "原来 16 次", label: "工具调用" },
  { value: "12k", before: "原来 31k", label: "输入 token" },
  { value: "5/5", before: "原来 4/5", label: "表单一次改对" },
  { value: "5/5", before: "原来 0/3", label: "表格按内容勾选" },
];

const pageLines = [
  ["e12", "数字输入「预算」", "当前 5000，范围 0～1000000"],
  ["e13", "滑块「优先级」", "当前 30，范围 0～100，步长 10"],
  ["e14", "下拉框「城市」", "当前「深圳」，可选：北京｜上海｜广州｜深圳"],
  ["e15", "日期「交付日期」", "未填，格式 YYYY-MM-DD"],
];

const footerColumns = [
  { title: "产品", links: [{ label: "组件", href: "/components" }, { label: "页面组件", href: "/blocks" }, { label: "模板", href: "/templates" }, { label: "Forge Starter", href: "https://github.com/forge-ui/forge-starter" }] },
  { title: "文档", links: [{ label: "快速开始", href: "/docs/quick-start" }, { label: "使用指南", href: "/guides" }, { label: "文章", href: "/articles" }, { label: "详细安装", href: "/docs/installation" }, { label: "故障排查", href: "/docs/troubleshoot" }, { label: "更新日志", href: "/docs/changelog" }] },
  { title: "给编码助手", links: [{ label: "Skill", href: "/docs/ui-for-agents" }, { label: "MCP 服务器", href: "/docs/mcp" }, { label: "AGENTS.md", href: "/docs/agents-md" }, { label: "DESIGN.md", href: "/docs/design-md" }, { label: "LLMs.txt", href: "/docs/llms-txt" }] },
  { title: "社区", links: [{ label: "GitHub", href: "https://github.com/forge-ui/forge" }, { label: "反馈问题", href: "https://github.com/forge-ui/forge/issues" }, { label: "npm", href: "https://www.npmjs.com/package/@forge-ui-official/core" }] },
];

export function HomeSections() {
  return (
    <>
      <section className="home-section">
        <SectionHeading eyebrow="Forge Agent" title="组件自己告诉助手怎么改，" muted="一句话改完一整页。">
          页面里的助手直接读组件的状态，用组件自己的 onChange 设值，每一项都读回核对。表单、表格、日期、级联、树选择都已接入。
        </SectionHeading>
        <div className="home-stats">
          {stats.map((stat) => (
            <div key={stat.label} className="home-stat-item">
              <p className="home-stat-label">{stat.label}</p>
              <p className="home-stat-value">{stat.value}</p>
              <p className="home-stat-before">{stat.before}</p>
            </div>
          ))}
          <p className="home-stats-note">同一模型（qwen3.8-flash）、同一任务，接入组件直连前后对比，5 次取中位数。</p>
        </div>
        <div className="home-agent-grid">
          <div className="home-agent-card home-agent-card-wide">
            <pre className="home-code">
              <span className="home-code-muted">read_page()</span>
              {pageLines.map(([id, name, state]) => (
                <span key={id}><b>{id}</b> {name}：{state}</span>
              ))}
            </pre>
            <p><strong>读的是组件。</strong>每个控件报出名字、当前值、范围和格式，助手照着填，日期、数字、选项都对得上。</p>
          </div>
          <div className="home-agent-card">
            <div className="home-agent-ask">
              <p>要点「提交审批」吗？</p>
              <span>改好的 6 项会提交给财务。</span>
              <div><b>提交</b><i>先不提交</i></div>
            </div>
            <p><strong>提交前先问你。</strong>提交、删除、付款这类按钮，助手停下来等你点头。</p>
          </div>
          <div className="home-agent-card">
            <pre className="home-code">
              <span className="home-code-muted">set_fields(6 项)</span>
              <span>✓ 预算 已设为 12000</span>
              <span>✓ 交付日期 已设为 2026-12-15</span>
              <span>✓ 标签 已设为 复投、重点</span>
              <span className="home-code-warn">✗ 截止时间 14:05 不在可选时间上</span>
            </pre>
            <p><strong>一次改好，逐项核对。</strong>设完立刻读回，不对的写清楚原因。</p>
          </div>
          <div className="home-agent-card home-agent-card-wide">
            <pre className="home-code">
              <span><b>$</b> npm i @forge-ui-official/agent</span>
              <span className="home-code-muted">{"// app/layout.tsx"}</span>
              <span>{"<ForgeAgent endpoint=\"/api/agent\" operate />"}</span>
            </pre>
            <p><strong>两行接入。</strong>Forge 组件开箱就能被操作，自己写的组件用 useAgentControl 一样接进来。</p>
          </div>
        </div>
        <MoreLink href="/agent">了解 Forge Agent</MoreLink>
      </section>

      <section className="home-section">
        <SectionHeading eyebrow="组件与整页" title="从一个组件，" muted="到一整套后台。">
          60 多个组件、70 个页面组件、8 套多页模板，共用一套 token。每个页面组件都是完整源码，一行 shadcn 命令装进项目。
        </SectionHeading>
        <HomePageTabs />
        <div className="home-link-row">
          <MoreLink href="/blocks">浏览全部 70 个页面组件</MoreLink>
          <MoreLink href="/templates">查看 8 套业务模板</MoreLink>
          <MoreLink href="https://github.com/forge-ui/forge-starter" external>Forge Starter</MoreLink>
        </div>
      </section>

      <section className="home-section home-section-last">
        <SectionHeading eyebrow="给编码助手" title="让编码助手，" muted="照着 Forge 的规范写页面。">
          装好之后，Claude Code、Codex、Cursor 写页面前会先查 Forge 里有什么，再按规范组合。
          <HomeCopyPrompt />
        </SectionHeading>
        <HomeToolTabs />
      </section>

      <footer className="home-footer">
        <div className="home-footer-top">
          <div className="home-footer-brand">
            <Link href="/" className="home-footer-logo">
              <img src={asset("/images/forge-logo-v2.svg")} alt="" className="size-7" />
              <span>Forge</span>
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
          <span>© 2026 Forge UI · MIT License</span>
          <a href="https://github.com/forge-ui/forge" target="_blank" rel="noreferrer" aria-label="GitHub" className="home-footer-icon">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.57.11.78-.25.78-.55 0-.27-.01-1.18-.02-2.14-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.27-5.24-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.17a10.93 10.93 0 0 1 5.73 0c2.18-1.48 3.14-1.17 3.14-1.17.63 1.58.23 2.75.12 3.04.73.8 1.17 1.82 1.17 3.07 0 4.4-2.69 5.37-5.26 5.65.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .3.2.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" /></svg>
          </a>
        </div>
      </footer>
    </>
  );
}

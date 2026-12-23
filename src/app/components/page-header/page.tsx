"use client";
import { useState } from "react";
import Link from "next/link";

import { DemoPageHeader } from "./ask-ai-example";
import { Breadcrumbs } from "@aideui/core";
import { PlayCircleBold, WidgetLinear } from "@aideui/core/icons";
import { PageHeading, Section, SubSection } from "../_shared";
import { ApiBlock, DocExample, ExampleGrid } from "../_doc-blocks";
import { CodeBlock, InlineCode, type ApiTableRow } from "../_api-table";

const CODE_IMPORT = `import { PageHeader, Breadcrumbs } from "@aideui/core";`;

const CODE_HEADER_SEARCH = `<PageHeader
  askAi={{ onSend: (message, request) => askYourAiService(message, request) }}
  variant="search"
  searchPlaceholder="搜索内容…"
  notifications={3}
  messages={1}
  showProfile
  profile={{
    name: "林晓",
    role: "管理员",
    avatar: "https://i.pravatar.cc/40?img=5",
  }}
/>`;

const CODE_HEADER_TITLE = `<PageHeader
  askAi={{ onSend: (message, request) => askYourAiService(message, request) }}
  variant="title"
  title="项目"
  showBackButton
  showDatePicker
  datePickerLabel="Mar 2026"
  primaryAction={{ label: "新建项目", onClick: () => {} }}
/>`;

const CODE_RUNPATH = `"use client";
import { useState } from "react";
import { Breadcrumbs } from "@aideui/core";
import { PlayCircleBold, WidgetLinear } from "@aideui/core/icons";

export default function RunPathDemo() {
  const path = ["北辰", "智能体", "支持助手", "运行记录", "运行 #4821 · 汇总第三季度客服工单并排查导出超时"];
  const [current, setCurrent] = useState(path.length - 1);
  return <div className="@container w-full min-w-0 max-w-[460px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-inset ring-fg-grey-100">
    <div className="flex min-h-12 items-center gap-1.5 border-b border-fg-grey-100 px-3 @[360px]:px-4">
      <WidgetLinear size={14} aria-hidden className="shrink-0 text-fg-grey-600" />
      <Breadcrumbs ariaLabel="运行路径" color="black" maxItems={3} itemsAfterCollapse={2} maxItemWidth={260}
        className="min-w-0 flex-1 gap-1 @[360px]:gap-2 [&>span]:gap-1 @[360px]:[&>span]:gap-2 [&>span:not(:last-child)]:shrink-0 [&_button]:text-[13px] [&_button]:font-normal [&_button]:tracking-[0.04em] [&_button]:text-fg-grey-700 [&_button]:hover:text-foreground [&_button]:focus-visible:outline-foreground [&_[aria-current]]:text-[13px] [&_[aria-current]]:tracking-normal"
        items={path.slice(0, current + 1).map((label, i) => ({ label, onClick: () => setCurrent(i) }))} />
    </div>
    <div className="flex min-h-[136px] items-start gap-2 px-4 pt-4 pb-3" aria-live="polite">
      <PlayCircleBold size={16} aria-hidden className="mt-0.5 shrink-0 text-fg-grey-600" />
      <div className="min-w-0 wrap-anywhere">
        <p className="font-medium">{path[current]}</p>
        {current === path.length - 1
          ? <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-600">4 分钟前完成 · 调用了 23 次工具</p>
          : <button type="button" className="mt-2 block cursor-pointer text-xs leading-[18px] underline underline-offset-2 focus-visible:outline-foreground"
              onClick={() => setCurrent(path.length - 1)}>查看运行 #4821</button>}
      </div>
    </div>
  </div>;
}`;

function RunPathDemo() {
  const path = ["北辰", "智能体", "支持助手", "运行记录", "运行 #4821 · 汇总第三季度客服工单并排查导出超时"];
  const [current, setCurrent] = useState(path.length - 1);
  return <div className="@container w-full min-w-0 max-w-[460px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-inset ring-fg-grey-100">
    <div className="flex min-h-12 items-center gap-1.5 border-b border-fg-grey-100 px-3 @[360px]:px-4">
      <WidgetLinear size={14} aria-hidden className="shrink-0 text-fg-grey-600" />
      <Breadcrumbs ariaLabel="运行路径" color="black" maxItems={3} itemsAfterCollapse={2} maxItemWidth={260}
        className="min-w-0 flex-1 gap-1 @[360px]:gap-2 [&>span]:gap-1 @[360px]:[&>span]:gap-2 [&>span:not(:last-child)]:shrink-0 [&_button]:text-[13px] [&_button]:font-normal [&_button]:tracking-[0.04em] [&_button]:text-fg-grey-700 [&_button]:hover:text-foreground [&_button]:focus-visible:outline-foreground [&_[aria-current]]:text-[13px] [&_[aria-current]]:tracking-normal"
        items={path.slice(0, current + 1).map((label, i) => ({ label, onClick: () => setCurrent(i) }))} />
    </div>
    <div className="flex min-h-[136px] items-start gap-2 px-4 pt-4 pb-3" aria-live="polite">
      <PlayCircleBold size={16} aria-hidden className="mt-0.5 shrink-0 text-fg-grey-600" />
      <div className="min-w-0 wrap-anywhere">
        <p className="font-medium">{path[current]}</p>
        {current === path.length - 1
          ? <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-600">4 分钟前完成 · 调用了 23 次工具</p>
          : <button type="button" className="mt-2 block cursor-pointer text-xs leading-[18px] underline underline-offset-2 focus-visible:outline-foreground"
              onClick={() => setCurrent(path.length - 1)}>查看运行 #4821</button>}
      </div>
    </div>
  </div>;
}

const CODE_BREADCRUMB_USAGE = `<Breadcrumbs
  items={[
    { label: "首页", href: "/" },
    { label: "项目", href: "/templates/project-template/projects" },
    { label: "项目详情" },
  ]}
/>`;

const CODE_BREADCRUMB_COLLAPSE = `<Breadcrumbs
  maxItems={4}
  itemsBeforeCollapse={1}
  itemsAfterCollapse={2}
  items={[
    { label: "首页", href: "/" },
    { label: "模板", href: "/templates" },
    { label: "电商看板", href: "/templates/dashboards/ecommerce-1" },
    { label: "订单", href: "/templates/ecommerce/orders" },
    { label: "订单详情", href: "/templates/ecommerce/orders/1" },
    { label: "发票" },
  ]}
/>`;

const HEADER_PROPS: ApiTableRow[] = [
  { attr: "askAi", type: "AskAiProps", defaultValue: "—", description: "两种 Header / AppLayout 共用的 AideUI Agent 入口，点开是右侧 AgentPanel。必填 onSend；可选 suggestions、sessions 与 messages / composer 槽位。未配置时隐藏。" },
  { attr: "variant", type: "'search' | 'title'", defaultValue: "'title'", description: "两种布局：search（全局 header 带搜索 + 通知 + profile）与 title（页面标题 + 返回 + actions）。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "主色（影响通知徽标等）。" },
  { attr: "searchPlaceholder", type: "string", defaultValue: "—", description: "search 变体：搜索框占位。" },
  { attr: "onSearch", type: "(value: string) => void", defaultValue: "—", description: "搜索提交回调。" },
  { attr: "notifications / messages", type: "number", defaultValue: "—", description: "通知 / 消息数量（> 0 时显示红色徽标）。" },
  { attr: "showProfile", type: "boolean", defaultValue: "true", description: "search 变体：是否显示右上角 profile 槽。" },
  { attr: "profile", type: "{ name, role, avatar }", defaultValue: "—", description: "profile 数据对象。" },
  { attr: "title", type: "string", defaultValue: "—", description: "title 变体：页面标题文案。" },
  { attr: "showBackButton", type: "boolean", defaultValue: "true", description: "title 变体：是否显示左侧返回箭头。" },
  { attr: "showDatePicker", type: "boolean", defaultValue: "true", description: "title 变体：是否显示日期 picker 按钮。" },
  { attr: "showFilters", type: "boolean", defaultValue: "true", description: "title 变体：是否显示 filter 按钮。" },
  { attr: "primaryAction / secondaryAction", type: "{ label, onClick, icon? }", defaultValue: "—", description: "右侧主 / 次按钮。" },
  { attr: "children", type: "ReactNode", defaultValue: "—", description: "自定义内容槽。" },
];

const BREADCRUMB_PROPS: ApiTableRow[] = [
  { attr: "maxItemWidth", type: "number", defaultValue: "—", description: "可见路径项的最大宽度（像素）。截断时保留完整标题。" },
  { attr: "items", type: "{ label, href?, onClick? }[]", defaultValue: "—", description: "面包屑链路。最后一项自动渲染为灰色当前页。" },
  { attr: "color", type: "'purple' | 'blue' | 'black'", defaultValue: "'blue'", description: "非末项链接颜色。" },
  { attr: "maxItems", type: "number", defaultValue: "—", description: "折叠阈值，不是最多显示几项：路径项数超过它时，显示首部 itemsBeforeCollapse 项 +「…」+ 尾部 itemsAfterCollapse 项，「…」点开是被折叠项的下拉菜单。折叠藏不掉任何项时照常全部显示；不传则全部显示。" },
  { attr: "itemsBeforeCollapse", type: "number", defaultValue: "1", description: "折叠时「…」前面保留的项数。非法值（NaN、Infinity）按 1，负数按 0，小数向下取整。" },
  { attr: "itemsAfterCollapse", type: "number", defaultValue: "1", description: "折叠时「…」后面保留的项数。至少 1，非法值按 1，小数向下取整，当前页始终可见。" },
  { attr: "expandLabel", type: "string", defaultValue: "'显示更多路径'", description: "「…」按钮的无障碍名称。" },
  { attr: "ariaLabel", type: "string", defaultValue: "'面包屑导航'", description: "nav 的无障碍名称。" },
  { attr: "className", type: "string", defaultValue: "—", description: "额外 className。" },
];

const longBreadcrumbItems = [
  { label: "首页", href: "/" },
  { label: "模板", href: "/templates" },
  { label: "电商看板", href: "/templates/dashboards/ecommerce-1" },
  { label: "订单", href: "/templates/ecommerce/orders" },
  { label: "订单详情", href: "/templates/ecommerce/orders/1" },
  { label: "发票" },
];

const breadcrumbItems = [
  { label: "首页", href: "/" },
  { label: "项目", href: "/templates/project-template/projects" },
  { label: "项目详情" },
];

export default function PageHeaderCasePage() {
  return (
    <div className="flex flex-col gap-10">
      <PageHeading
        title="页面顶栏"
        hint="搜索顶栏和页面标题是两种布局。面包屑只负责当前位置，不再单独摆一套颜色。"
      />

      <Section title="用法" description="应用级顶栏放搜索、通知和个人信息。">
        <SubSection title="导入" stack>
          <CodeBlock code={CODE_IMPORT} />
        </SubSection>
        <SubSection title="最小示例" stack>
          <DocExample id="pageheader" title="PageHeader" summary="搜索顶栏和页面标题是两种布局。" code={`${CODE_HEADER_SEARCH}\n${CODE_HEADER_TITLE}`} minHeight={160}>
            <div className="flex w-full flex-col gap-4">
              <DemoPageHeader
                variant="search"
                searchPlaceholder="搜索内容…"
                notifications={3}
                messages={1}
                showProfile
                profile={{ name: "林晓", role: "管理员", avatar: "https://i.pravatar.cc/40?img=5" }}
              />
              <DemoPageHeader
                variant="title"
                title="项目"
                showBackButton
                showDatePicker
                datePickerLabel="Mar 2026"
                primaryAction={{ label: "新建项目", onClick: () => {} }}
              />
            </div>
          </DocExample>
        </SubSection>
      </Section>

      <Section title="例子" description="面包屑标出从首页到当前页的路径。">
        <ExampleGrid minItemWidth={420}>
          <DocExample id="runpath" apiId="breadcrumbs" title="运行路径" summary="展开省略号返回中间层级。长标题最多显示 260 像素，悬停可查看全名。" code={CODE_RUNPATH} minHeight={240}>
            <RunPathDemo />
          </DocExample>
          <DocExample id="breadcrumbs" title="Breadcrumbs" summary="最后一项是当前页，前面的项可以返回。" code={CODE_BREADCRUMB_USAGE}>
            <Breadcrumbs items={breadcrumbItems} />
          </DocExample>
          <DocExample id="breadcrumbs-collapse" apiId="breadcrumbs" title="Breadcrumbs 折叠" summary="路径超过 maxItems 时，中间项收进「…」，点开下拉菜单可直达。" code={CODE_BREADCRUMB_COLLAPSE}>
            <Breadcrumbs maxItems={4} itemsBeforeCollapse={1} itemsAfterCollapse={2} items={longBreadcrumbItems} />
          </DocExample>
        </ExampleGrid>

        <SubSection title="AideUI Agent 入口" stack>
          <CodeBlock code={`<PageHeader
  title="项目概览"
  askAi={{
    suggestions: ["这个页面可以做什么？", "下一步该做什么？"],
    onSend: async (message, request) => ({
      text: await askYourAiService(message, request),
      links: [
        { label: "查看项目", href: "/projects" },
        { label: "查看任务", href: "/tasks" },
      ],
    }),
  }}
/>`} />
          <p className="text-sm text-fg-grey-700">给现有 PageHeader 传入 askAi 配置即可，AppLayout 支持同名配置。点击入口在右侧打开 AgentPanel：空对话显示问候和快捷提问，回复流式出现，可以停止和重试。onSend 兼容 string 或 <code>{"{ text, links? }"}</code>（同步或 Promise），每条回复最多显示两个有效链接；signal 可传给 fetch。</p>
        </SubSection>

        <SubSection title="会话与槽位" stack>
          <CodeBlock code={`<AskAi
  onSend={(message, request) => askYourAiService(message, request)}
  sessions={[{ id: "s1", title: "上周的探索" }]}
  currentSessionId={currentId}
  onNewSession={startNew}
  onSelectSession={openSession}
  messages={<YourTranscript />}
  composer={<ChatInputBar multiline sendOnEnter onSend={send} />}
/>`} />
          <p className="text-sm text-fg-grey-700">历史会话只吃 props：<InlineCode>sessions</InlineCode> / <InlineCode>currentSessionId</InlineCode> / <InlineCode>onNewSession</InlineCode> / <InlineCode>onSelectSession</InlineCode>，core 不读 localStorage、不调网络。自己有运行时的应用用 <InlineCode>messages</InlineCode> / <InlineCode>composer</InlineCode> 替换默认对话区和输入框；完整的智能体组件见 <Link className="font-semibold text-fg-black underline" href="/agent">AideUI Agent</Link>。</p>
        </SubSection>

      </Section>

      <Section title="API">
        <ApiBlock id="pageheader" title="PageHeader" rows={HEADER_PROPS} />
        <ApiBlock id="breadcrumbs" title="Breadcrumbs" rows={BREADCRUMB_PROPS} />
      </Section>
    </div>
  );
}

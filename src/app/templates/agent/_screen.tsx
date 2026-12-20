"use client";
import { Button } from "@aideui/core";
import Link from "next/link";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Drawer, cn } from "@aideui/core";
import {
  SidebarMinimalisticLinear,
  FolderLinear,
  ClockCircleLinear,
  ChatRoundLineLinear,
  WidgetLinear,
  LetterBoldDuotone,
} from "@aideui/core/icons";
import { useTemplateMobile } from "../_shared/use-template-mobile";

const pages = [
  ["hq", "团队总览", WidgetLinear],
  ["inbox", "决策收件箱", LetterBoldDuotone],
  ["agents", "智能体团队", ChatRoundLineLinear],
  ["database", "公司库", FolderLinear],
  ["activity", "活动记录", ClockCircleLinear],
  ["inbox-board", "任务看板", WidgetLinear],
  ["memory", "记忆", ChatRoundLineLinear],
  ["permissions", "权限", FolderLinear],
  ["schedules", "计划任务", ClockCircleLinear],
  ["skills", "技能", WidgetLinear],
  ["tasks", "任务列表", FolderLinear],
  ["thread", "协作会话", ChatRoundLineLinear],
  ["tool-calls", "工具调用", WidgetLinear],
  ["orchestration", "智能体编排", WidgetLinear],
  ["app-shell", "工作空间", SidebarMinimalisticLinear],
  ["notifications", "通知设置", LetterBoldDuotone],
  ["preferences", "个人偏好", WidgetLinear],
  ["workflow-builder", "工作流编辑器", WidgetLinear],
  ["executions", "运行时间线", ClockCircleLinear],
  ["guardrails", "安全规则", WidgetLinear],
  ["investigation", "事件排查", WidgetLinear],
  ["roadmap", "交付路线图", ClockCircleLinear],
  ["run-detail", "运行明细", ClockCircleLinear],
  ["step-inspector", "步骤检查", FolderLinear],
  ["usage", "用量分析", WidgetLinear],
  ["handoffs", "交接泳道", ChatRoundLineLinear],
  ["analytics", "营收分析", WidgetLinear],
  ["app-shell-flat", "扁平工作空间", SidebarMinimalisticLinear],
  ["crm", "客户管线", FolderLinear],
  ["evals", "评测看板", ClockCircleLinear],
  ["folder", "文件夹详情", FolderLinear],
  ["files", "文件总览", FolderLinear],
  ["integrations", "应用集成", WidgetLinear],
  ["kanban", "优先级看板", WidgetLinear],
  ["onboarding", "工作区引导", ChatRoundLineLinear],
  ["onboarding-tone", "助手语气", ChatRoundLineLinear],
  ["onboarding-brand", "品牌名称", FolderLinear],
  ["onboarding-ready", "助手确认", WidgetLinear],
  ["onboarding-website", "知识来源", FolderLinear],
  ["schedule", "会议日程", ClockCircleLinear],
  ["settings-general", "通用设置", WidgetLinear],
  ["settings-models", "模型设置", WidgetLinear],
  ["settings-profile", "个人资料", ChatRoundLineLinear],
  ["settings-teams", "成员与团队", WidgetLinear],
  ["settings-subscription", "套餐与账单", WidgetLinear],
  ["settings-privacy", "隐私设置", FolderLinear],
  ["settings-security", "安全设置", WidgetLinear],
  ["prompt-explorer", "提示词探索", ChatRoundLineLinear],
  ["brand-regions", "区域表现", WidgetLinear],
  ["model-usage", "模型用量", WidgetLinear],
  ["releases", "灰度发布", WidgetLinear],
  ["workload", "工作负载", ClockCircleLinear],
] as const;
export function AgentLinks({ active }: { active?: string }) {
  const settings = active?.startsWith("settings-");
  const links = settings
    ? pages.filter(([slug]) => slug.startsWith("settings-") || slug === "preferences" || slug === "notifications")
    : pages;
  return (
    <nav aria-label={settings ? "设置" : "智能体工作区"} className="space-y-1 text-sm">
      {links.map(([slug, label, Icon]) => (
        <Link
          key={slug}
          href={"/templates/agent/" + slug}
          aria-current={active === slug ? "page" : undefined}
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-fg-grey-700 hover:bg-fg-grey-100 aria-[current=page]:bg-fg-grey-200 aria-[current=page]:font-medium aria-[current=page]:text-fg-black"
        >
          <Icon size={17} />
          {label}
        </Link>
      ))}
    </nav>
  );
}

export function AgentScreen({
  slug,
  children,
  tools,
  detail,
  onClose,
  detailLabel = "详情",
}: {
  slug: string;
  children: ReactNode;
  tools?: ReactNode;
  detail?: ReactNode;
  onClose?: () => void;
  detailLabel?: string;
}) {
  const [drawer, toggle] = useState(false);
  const mobile = useTemplateMobile();
  const title = pages.find((p) => p[0] === slug)?.[1];
  const nav = (
    <>
      <Link href="/templates/agent" className="mb-5 flex items-center gap-2 px-3 font-semibold">
        <ChatRoundLineLinear size={18} />
        AideUI Agent
      </Link>
      <AgentLinks active={slug} />
    </>
  );
  return (
    <div className="flex h-dvh overflow-hidden bg-background text-sm text-fg-black">
      <aside className="hidden w-52 shrink-0 overflow-auto border-r border-fg-grey-100 bg-fg-grey-50 px-3 py-5 lg:block">
        {nav}
      </aside>
      <Drawer open={drawer} onOpenChange={toggle} side="left" title="工作区" closeLabel="关闭导航">
        <div className="p-4">{nav}</div>
      </Drawer>
      <main className="flex min-w-0 flex-1">
        <section aria-label={title} className="flex min-w-0 flex-1 flex-col">
          <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-fg-grey-100 px-4 py-3">
            <Button variant="unstyled"
              type="button"
              aria-label="打开导航"
              className="cursor-pointer lg:hidden"
              onClick={() => toggle(true)}
            >
              <SidebarMinimalisticLinear size={18} />
            </Button>
            <h1 className="mr-auto font-semibold">{title}</h1>
            {tools}
          </header>
          <div className="flex min-h-0 flex-1">
            <div className="@container min-w-0 flex-1 overflow-auto">{children}</div>
            {onClose &&
              (mobile ? (
                <Drawer
                  open={!!detail}
                  onOpenChange={(v) => {
                    if (!v) onClose();
                  }}
                  title={detailLabel}
                  closeLabel="关闭详情"
                >
                  <div className="p-4 text-sm">{detail}</div>
                </Drawer>
              ) : (
                <aside
                  aria-label={detailLabel}
                  className="w-[32%] min-w-64 max-w-sm shrink-0 overflow-auto border-l border-fg-grey-100 p-4"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <h2 className="font-medium">{detailLabel}</h2>
                    {detail && (
                      <Button variant="unstyled"
                        type="button"
                        aria-label="关闭详情"
                        className="cursor-pointer px-2 text-lg"
                        onClick={onClose}
                      >
                        ×
                      </Button>
                    )}
                  </div>
                  {detail || <p className="mt-36 text-center text-fg-grey-600">选择一项查看详情</p>}
                </aside>
              ))}
          </div>
        </section>
      </main>
    </div>
  );
}
export function usePageKeys(handle: (event: KeyboardEvent) => void) {
  const ref = useRef(handle);
  useEffect(() => {
    ref.current = handle;
  });
  useEffect(() => {
    function listen(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        document.querySelector('[role="dialog"]')
      )
        return;
      if (e.target instanceof Element && e.target.closest("input,textarea,select,[contenteditable=true]")) return;
      ref.current(e);
    }
    document.addEventListener("keydown", listen);
    return () => document.removeEventListener("keydown", listen);
  }, []);
}
export const colors = ["text-fg-blue", "text-fg-green-500", "text-fg-violet-500", "text-fg-yellow-600"];
export function Mark({ name, tone = 0 }: { name: string; tone?: number }) {
  const seed = Array.from(name).reduce((n, c) => Math.imul(n ^ c.codePointAt(0)!, 16777619), 2166136261);
  return (
    <svg
      aria-hidden
      viewBox="0 0 7 7"
      className={cn("size-8 shrink-0 rounded-lg bg-fg-grey-50 p-1", colors[tone])}
    >
      {Array.from({ length: 25 }, (_, i) => {
        const x = i % 5,
          y = Math.floor(i / 5);
        return (seed >>> (y * 3 + Math.min(x, 4 - x))) & 1 || i === 12 ? (
          <rect key={i} x={x + 1} y={y + 1} width="1" height="1" fill="currentColor" />
        ) : null;
      })}
    </svg>
  );
}

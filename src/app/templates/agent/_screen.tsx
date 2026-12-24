"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { Button } from "@aideui/core";
import Link from "next/link";
import { Fragment, useState, useEffect, useRef, type ReactNode } from "react";
import { Drawer, cn } from "@aideui/core";
import { MagniferLinear, SidebarMinimalisticLinear } from "@aideui/core/icons";
import { useTemplateMobile } from "../_shared/use-template-mobile";

import { pages } from "../_shared/screen-links";
const personal = ["settings-profile", "preferences", "notifications", "settings-privacy"];
const workspace = [
  "settings-general",
  "settings-teams",
  "settings-models",
  "settings-security",
  "settings-subscription",
];
const isSetting = (id: string) => personal.includes(id) || workspace.includes(id);
const primary = ["thread", "inbox", "tasks", "memory"];
const operations = ["schedules", "activity", "usage", "permissions"];
function menuFor(id: string): string[][] {
  if (isSetting(id)) return [personal, workspace];
  if (primary.includes(id)) return [primary, ["settings-general"]];
  if (operations.includes(id) || ["agents", "skills", "inbox-board", "run-detail"].includes(id)) {
    const first = [...primary];
    if (id === "agents" || id === "run-detail") first.splice(2, 0, id);
    if (id === "inbox-board") first[1] = id;
    return [first, [...(!operations.includes(id) ? ["skills"] : []), ...operations, "settings-general"]];
  }
  if (["files", "folder", "integrations"].includes(id))
    return [
      ["thread", "files", "integrations"],
      ["folder", "database", "tasks", "activity"],
    ];
  if (["orchestration", "tool-calls"].includes(id))
    return [
      ["orchestration", "run-detail", "agents", "tool-calls"],
      ["database", "files", "settings-general"],
    ];
  if (["crm", "schedule", "hq", "kanban", "analytics", "onboarding"].includes(id))
    return [
      ["hq", "inbox", "notifications", id === "hq" ? "agents" : id, "crm"].filter((v, i, a) => a.indexOf(v) === i),
      ["folder", "tasks", "workflow-builder"],
    ];
  if (["prompt-explorer", "brand-regions"].includes(id))
    return [["hq", "prompt-explorer", "brand-regions", "thread", "tasks"]];
  return [
    ["hq", "agents", "executions", id, "guardrails", "workflow-builder"]
      .filter((v, i, a) => a.indexOf(v) === i)
      .slice(0, 5),
  ];
}
function detailSize(id: string) {
  if (["permissions", "activity"].includes(id)) return 388;
  if (id === "thread") return 408;
  if (["agents", "executions", "guardrails", "inbox-board", "run-detail"].includes(id)) return 348;
  return 368;
}

export function AgentLinks({ active }: { active?: string }) {
  const [query, search] = useState("");
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = list.current;
    const item = box?.querySelector('[aria-current="page"]');
    if (!box || !item || query.trim()) return;
    const bounds = box.getBoundingClientRect(),
      row = item.getBoundingClientRect();
    if (row.bottom > bounds.bottom || row.top < bounds.top)
      box.scrollTop += row.top - bounds.top - (bounds.height - row.height) / 2;
  }, [active, query]);
  const settings = active && isSetting(active);
  const groups = active && !query.trim() ? menuFor(active) : [pages.map(([id]) => id)];
  return (
    <nav aria-label={settings ? "设置" : "智能体工作区"} className="flex min-h-0 flex-1 flex-col text-sm">
      <label className="mb-3 flex h-[30px] shrink-0 items-center gap-2 rounded-lg bg-background px-2 text-[13px] text-fg-grey-700 shadow-xs ring-1 ring-fg-black/[.045] focus-within:ring-foreground">
        <MagniferLinear size={14} />
        <NativeInput
          type="search"
          aria-label="搜索页面"
          placeholder="搜索页面…"
          value={query}
          onChange={(e) => search(e.target.value)}
          className="min-w-0 flex-1 bg-transparent text-fg-black"
        />
      </label>
      <div ref={list} className="min-h-0 overflow-auto">
        {groups.map((ids, index) => (
          <Fragment key={index}>
            {(index > 0 || (settings && !query.trim())) && (
              <h2 className="mt-2.5 flex h-[26px] items-center px-2 text-xs text-fg-grey-700">
                {settings
                  ? index
                    ? "工作区"
                    : "个人"
                  : ["folder", "files", "integrations"].includes(active ?? "")
                    ? "项目"
                    : "工作区"}
              </h2>
            )}
            {ids.map((id) => {
              const page = pages.find(([slug]) => slug === id);
              if (!page) return null;
              const [slug, label, Icon] = page;
              if (!(slug + label).includes(query.trim().toLowerCase())) return null;
              return (
                <Link
                  key={slug}
                  href={"/templates/agent/" + slug}
                  aria-current={active === slug ? "page" : undefined}
                  className="flex items-center h-[30px] gap-2.5 rounded-lg px-2 text-[13px] tracking-[0.04em] text-fg-grey-800 motion-safe:transition-colors hover:bg-fg-grey-100 aria-[current=page]:bg-fg-black/[.055] aria-[current=page]:font-medium aria-[current=page]:text-fg-black"
                >
                  <Icon size={17} />
                  {label}
                </Link>
              );
            })}
          </Fragment>
        ))}
        <p className="hidden px-3 py-2 text-xs text-fg-grey-600 only:block">没有匹配的页面</p>
      </div>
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
  const setup = slug.startsWith("onboarding-");
  const settings = isSetting(slug);
  const [collapsed, collapse] = useState(slug === "step-inspector");
  const [drawer, toggle] = useState(false);
  const mobile = useTemplateMobile();
  const title = pages.find((p) => p[0] === slug)?.[1];
  const nav = (
    <>
      <div className="mb-3 flex h-7 shrink-0 items-center justify-between px-2">
        <Link href="/templates/agent" className="flex items-center gap-2 font-medium">
          <span className="grid size-5 place-items-center rounded-md bg-foreground text-xs text-background">A</span>
          {settings ? "设置" : "AideUI"}
        </Link>
        <Button
          variant="unstyled"
          aria-label="收起导航"
          className="hidden cursor-pointer p-1 lg:block"
          onClick={() => collapse(true)}
        >
          <SidebarMinimalisticLinear size={17} />
        </Button>
      </div>
      <AgentLinks active={slug} />
    </>
  );
  return (
    <div
      className={cn(
        "flex h-dvh overflow-hidden text-[13px] leading-5 text-fg-black",
        setup ? "bg-background" : "bg-fg-grey-50 lg:py-2 lg:pr-2",
      )}
    >
      {!setup &&
        (!collapsed ? (
          <aside className="-my-2 hidden w-[272px] shrink-0 flex-col pl-2.5 pr-2 pt-2.5 pb-2 lg:flex">
            {nav}
            <Link
              href="/templates#screens"
              className="mt-auto flex h-[34px] shrink-0 items-center gap-2 rounded-lg px-2 hover:bg-fg-grey-100"
            >
              <Mark name="林晓" />
              林晓<span className="ml-auto text-xs text-fg-grey-700">全部屏幕</span>
            </Link>
          </aside>
        ) : (
          <aside className="hidden w-12 shrink-0 justify-center pt-2 lg:flex">
            <Button
              variant="unstyled"
              aria-label="展开导航"
              className="h-7 cursor-pointer"
              onClick={() => collapse(false)}
            >
              <SidebarMinimalisticLinear size={17} />
            </Button>
          </aside>
        ))}
      <Drawer open={drawer} onOpenChange={toggle} side="left" title="工作区" closeLabel="关闭导航">
        <div className="p-4">{nav}</div>
      </Drawer>
      <main className="flex min-w-0 flex-1 overflow-hidden lg:gap-1">
        <section
          aria-label={title}
          className={cn(
            "flex min-w-0 flex-1 flex-col overflow-hidden bg-background",
            !setup &&
              "max-md:m-1.5 max-md:rounded-[11px] max-md:border max-md:border-fg-grey-100 lg:rounded-xl lg:border lg:border-fg-grey-100 lg:shadow-xs",
          )}
        >
          <header
            className={cn(
              "flex shrink-0 flex-wrap items-center gap-3 px-3 py-1.5",
              setup ? "min-h-14 border-b border-fg-grey-100 px-6" : "min-h-12",
              settings && "lg:hidden",
            )}
          >
            <Button
              variant="unstyled"
              type="button"
              aria-label="打开导航"
              className="cursor-pointer lg:hidden"
              onClick={() => toggle(true)}
            >
              <SidebarMinimalisticLinear size={18} />
            </Button>
            <h1
              className={cn(
                "font-medium tracking-[0.04em] lg:ml-2",
                slug === "activity" ? "max-md:sr-only" : "mr-auto",
              )}
            >
              {title}
            </h1>
            {tools}
          </header>
          <div
            className={cn(
              "@container min-h-0 min-w-0 flex-1 overflow-auto",
              settings && !["settings-general", "settings-teams"].includes(slug) && "lg:[scrollbar-gutter:stable]",
            )}
          >
            {settings ? (
              <div
                className={cn(
                  "mx-auto px-4 pb-12 pt-5 lg:px-8 lg:pt-[46px]",
                  ["settings-subscription", "settings-teams"].includes(slug) ? "max-w-[880px]" : "max-w-[760px]",
                )}
              >
                <h1
                  className={cn(
                    "mb-1 hidden text-2xl font-semibold leading-8 lg:block",
                    slug === "settings-subscription" && "max-w-[316px]",
                  )}
                >
                  {title}
                </h1>
                {children}
              </div>
            ) : (
              children
            )}
          </div>
          {setup && (
            <footer className="hidden h-12 shrink-0 items-center justify-between border-t border-fg-grey-100 px-6 text-xs text-fg-grey-700 lg:flex">
              <span>© 2026 AideUI</span>
              <Link href="/templates">返回模板</Link>
            </footer>
          )}
        </section>
        {onClose &&
          detail &&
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
              style={{ width: detailSize(slug) }}
              className="flex max-w-[40%] shrink-0 flex-col overflow-hidden border-l border-fg-grey-100 bg-background lg:rounded-xl lg:border lg:shadow-xs"
            >
              <div className="flex h-12 shrink-0 items-center justify-between px-3">
                <h2 className="font-medium">{detailLabel}</h2>
                {detail && (
                  <Button
                    variant="unstyled"
                    type="button"
                    aria-label="关闭详情"
                    className="cursor-pointer px-2 text-lg"
                    onClick={onClose}
                  >
                    ×
                  </Button>
                )}
              </div>
              <div className="min-h-0 flex-1 overflow-auto px-3.5 py-4">{detail}</div>
            </aside>
          ))}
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
    <svg aria-hidden viewBox="0 0 7 7" className={cn("size-8 shrink-0 rounded-lg bg-fg-grey-50 p-1", colors[tone])}>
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

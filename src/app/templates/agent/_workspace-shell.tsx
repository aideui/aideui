"use client";
import { NativeInput, NativeSelect, NativeTable, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { Button, Drawer, cn } from "@aideui/core";
import { useTemplateCompact } from "../_shared/use-template-mobile";
import {
  FolderLinear,
  PenNewSquareLinear,
  WidgetLinear,
  ClockCircleLinear,
  DocumentTextLinear,
  MagniferLinear,
  SidebarMinimalisticLinear,
} from "@aideui/core/icons";
import { Mark } from "./_screen";

const sources = ["项目摘要", "财务明细", "尽调提纲", "项目文件夹", "计算示例.ts", "收入图.svg"];
const tools = [
  ["笔记", DocumentTextLinear],
  ["浏览器", WidgetLinear],
  ["资料库", FolderLinear],
] as const;
type Tab = { id: number; title: string; body: string };
const blank = (id: number): Tab => ({ id, title: "新标签", body: "" });
function Divider({ left = false, width, change }: { left?: boolean; width: number; change: (w: number) => void }) {
  const drag = useRef<{ x: number; w: number } | null>(null);
  const min = left ? 180 : 280,
    max = left ? 310 : 520;
  const resize = (value: number) => change(Math.min(max, Math.max(min, value)));
  const reset = () => change(left ? 272 : 348);
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={left ? "调整侧栏" : "调整工作区"}
      aria-orientation="vertical"
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      className="relative z-10 -mx-1 w-2 shrink-0 cursor-col-resize touch-none rounded-full hover:bg-fg-blue/20 focus-visible:bg-fg-blue/20"
      onDoubleClick={reset}
      onKeyDown={(e) => {
        if (e.key === "Enter") reset();
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          resize(width + (e.key === "ArrowLeft" ? -16 : 16) * (left ? 1 : -1));
        }
      }}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width };
      }}
      onPointerMove={(e) => {
        if (drag.current) resize(drag.current.w + (e.clientX - drag.current.x) * (left ? 1 : -1));
      }}
      onPointerUp={() => (drag.current = null)}
      onLostPointerCapture={() => (drag.current = null)}
    />
  );
}
export function WorkspaceShell({ flat = false, variant }: { flat?: boolean; variant?: "floating" | "island" }) {
  const island = variant === "island";
  const panel =
    variant &&
    "overflow-hidden rounded-xl ring-1 ring-fg-black/[.045] " + (island ? "bg-fg-grey-50" : "bg-background shadow-sm");
  const [query, search] = useState("");
  const compact = useTemplateCompact();
  const [left, sizeLeft] = useState(272),
    [right, sizeRight] = useState(348);
  const [nav, toggle] = useState(true),
    [pane, display] = useState(true),
    [drawer, show] = useState<"nav" | "pane">();
  const [tabs, set] = useState([blank(1)]),
    [selected, select] = useState(1);
  const next = useRef(2);
  const selectedTab = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tab = selectedTab.current;
    const strip = tab?.parentElement;
    if (!tab || !strip) return;
    const item = tab.getBoundingClientRect(),
      bounds = strip.getBoundingClientRect();
    if (item.right > bounds.right) strip.scrollLeft += item.right - bounds.right;
    else if (item.left < bounds.left) strip.scrollLeft -= bounds.left - item.left;
  }, [selected, compact, drawer, pane, right]);
  const [project, choose] = useState("青山科技"),
    [menu, expand] = useState(false),
    [theme, paint] = useState(""),
    [english, language] = useState(false);
  const active = tabs.find((t) => t.id === selected)!;
  function create(title = "新标签") {
    const id = next.current++;
    set([...tabs, { ...blank(id), title }]);
    select(id);
    if (compact) show("pane");
    else display(true);
  }
  function close(id: number) {
    const rest = tabs.filter((t) => t.id !== id);
    if (!rest.length) rest.push(blank(next.current++));
    set(rest);
    if (selected === id) select(rest[Math.max(0, tabs.findIndex((t) => t.id === id) - 1)].id);
  }
  function update(patch: Partial<Tab>) {
    set(tabs.map((t) => (t === active ? { ...t, ...patch } : t)));
  }
  const sidebar = (
    <div
      className={cn("flex h-full flex-col overflow-auto p-2.5", !variant && !flat && "pr-2", flat && "bg-fg-grey-50")}
    >
      <div className="mb-3 flex h-7 shrink-0 items-center justify-between px-1.5">
        <Link href="/templates/agent" className="flex items-center gap-2 font-medium">
          <span className="grid size-5 place-items-center rounded-md bg-foreground text-xs text-background">A</span>
          AideUI
        </Link>
        <Button variant="unstyled" aria-label="收起侧栏" onClick={() => (compact ? show(undefined) : toggle(false))}>
          <SidebarMinimalisticLinear size={17} />
        </Button>
      </div>
      <label className="mb-3 flex h-[30px] shrink-0 items-center gap-2 rounded-lg border border-fg-grey-100 bg-background px-2 shadow-xs">
        <MagniferLinear size={15} />
        <NativeInput
          aria-label="搜索项目"
          type="search"
          className="min-w-0 flex-1 bg-transparent"
          placeholder="搜索项目…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      {(
        [
          ["thread", "协作会话", PenNewSquareLinear],
          ["files", "文件夹", FolderLinear],
          ["integrations", "集成", WidgetLinear],
        ] as const
      ).map(([path, label, Icon]) => (
        <Link
          key={path}
          href={"/templates/agent/" + path}
          className="flex h-[30px] shrink-0 items-center gap-2 rounded-lg px-2 tracking-[0.04em] hover:bg-fg-black/[.05]"
        >
          <Icon size={16} />
          {label}
        </Link>
      ))}
      <h2 className="mt-2.5 flex h-[26px] shrink-0 items-center px-2 text-xs text-fg-grey-700">项目</h2>
      <div>
        {["青山科技", "松谷医疗", "星澜能源", "行业研究"]
          .filter((name) => name.includes(query.trim()))
          .map((name) => (
            <Button
              variant="unstyled"
              type="button"
              key={name}
              aria-pressed={project === name}
              onClick={() => {
                choose(name);
                show(undefined);
              }}
              className="flex h-[30px] w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left hover:bg-fg-black/[.035] aria-pressed:bg-fg-black/[.055]"
            >
              <FolderLinear size={16} />
              {name}
            </Button>
          ))}
        <p className="hidden p-2 text-xs text-fg-grey-600 only:block">没有匹配的项目</p>
      </div>
      <div className="mt-auto">
        <div className="flex flex-wrap gap-3 px-2 py-2 text-xs text-fg-grey-700">
          <Link href="/templates/agent/tasks">任务列表</Link>
          <Link className="flex items-center gap-1" href="/templates/agent/schedules">
            <ClockCircleLinear size={13} />
            计划任务
          </Link>
          <Link href="/templates/agent/workflow-builder">工作流编辑器</Link>
        </div>
        {menu && (
          <div className="mb-2 space-y-3 rounded-xl border border-fg-grey-100 bg-background p-3">
            <label className="flex justify-between">
              外观
              <NativeSelect
                aria-label="外观"
                className="bg-background"
                value={theme}
                onChange={(e) => paint(e.target.value)}
              >
                <option value="">跟随站点</option>
                <option value="light">浅色</option>
                <option value="dark">深色</option>
              </NativeSelect>
            </label>
            <Button variant="unstyled" type="button" className="cursor-pointer" onClick={() => language(!english)}>
              回复语言 · {english ? "English" : "中文"}
            </Button>
            <Link className="block" href="/templates/agent/preferences">
              个人偏好
            </Link>
            <Link className="block" href="/templates/agent/notifications">
              通知设置
            </Link>
          </div>
        )}
        <Button
          variant="unstyled"
          type="button"
          aria-expanded={menu}
          onClick={() => expand(!menu)}
          className="flex w-full cursor-pointer items-center gap-2"
        >
          <Mark name="林青" tone={2} />
          林青 · 账号
        </Button>
      </div>
    </div>
  );
  const workspace = (
    <div className="flex h-full flex-col overflow-auto px-4 pb-4">
      <div
        className={cn(
          "mb-4 -mx-3 flex h-12 shrink-0 items-center gap-1",
          flat && "sticky top-0 z-10 border-b border-fg-grey-100 bg-background",
        )}
      >
        <div className="flex flex-1 gap-1 overflow-auto">
          {tabs.map((t) => (
            <div
              key={t.id}
              ref={t === active ? selectedTab : undefined}
              className={cn(
                "flex h-8 min-w-[149px] shrink-0 items-center justify-between rounded-md",
                t === active && "bg-fg-grey-100",
              )}
            >
              <Button
                variant="unstyled"
                type="button"
                data-tab={t.id}
                aria-pressed={t === active}
                onClick={() => select(t.id)}
                className="cursor-pointer p-2"
              >
                {t.title}
              </Button>
              <Button
                variant="unstyled"
                type="button"
                aria-label={"关闭" + t.title}
                onClick={() => close(t.id)}
                className="cursor-pointer px-2"
              >
                ×
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="unstyled"
          type="button"
          aria-label="新建标签"
          className="cursor-pointer p-2"
          onClick={() => create()}
        >
          ＋
        </Button>
      </div>
      {active.title === "新标签" ? (
        <>
          <label className="flex h-[34px] shrink-0 items-center gap-2 rounded-[10px] bg-background px-3 shadow-xs ring-1 ring-fg-grey-100">
            <MagniferLinear size={16} />
            <NativeInput
              type="search"
              aria-label="搜索来源"
              placeholder="搜索来源…"
              className="min-w-0 flex-1 bg-transparent"
              value={active.body}
              onChange={(e) => update({ body: e.target.value })}
            />
          </label>
          <h3 className="mt-[22px] h-6 shrink-0 text-xs leading-4 text-fg-grey-700">工具</h3>
          <div className="shrink-0 p-1 overflow-hidden rounded-xl bg-background shadow-xs ring-1 ring-fg-grey-100">
            {tools.map(([title, Icon]) => (
              <Button
                variant="unstyled"
                type="button"
                key={title}
                className="flex h-10 w-full cursor-pointer rounded-lg items-center gap-2 px-3 text-left hover:bg-fg-grey-50"
                onClick={() => update({ title, body: "" })}
              >
                <Icon size={16} />
                {title}
              </Button>
            ))}
          </div>
        </>
      ) : active.title === "笔记" ? (
        <NativeTextArea
          aria-label="笔记内容"
          className="min-h-52 rounded-lg bg-fg-grey-50 p-3"
          placeholder="记录项目要点"
          value={active.body}
          onChange={(e) => update({ body: e.target.value })}
        />
      ) : active.title === "浏览器" ? (
        <>
          <NativeInput
            type="search"
            aria-label="搜索本地资料"
            placeholder="搜索本地资料"
            value={active.body}
            onChange={(e) => update({ body: e.target.value })}
            className="rounded-md bg-fg-grey-50 p-2"
          />
          <p>仅预览本地示例资料</p>
        </>
      ) : (
        active.title !== "资料库" && (
          <article className="space-y-3 leading-6">
            <h3 className="font-semibold">{active.title}</h3>
            {active.title === "项目文件夹" ? (
              <div className="space-y-2">
                {sources
                  .filter((t) => t !== active.title)
                  .map((t) => (
                    <Button
                      variant="unstyled"
                      key={t}
                      type="button"
                      className="block cursor-pointer text-fg-blue"
                      onClick={() => create(t)}
                    >
                      打开 · {t}
                    </Button>
                  ))}
              </div>
            ) : active.title === "计算示例.ts" ? (
              <pre className="overflow-auto rounded-lg bg-fg-grey-50 p-3 text-xs">
                <code>{"const income = [320, 380];\nconst total = income.reduce(\n  (a, b) => a + b, 0\n);"}</code>
              </pre>
            ) : active.title === "收入图.svg" ? (
              <svg
                role="img"
                aria-label="季度收入，第一季度 320 万元，第二季度 380 万元"
                viewBox="0 0 280 200"
                className="w-full"
              >
                <path d="M10 162H270" stroke="currentColor" />
                {[320, 380].map((v, i) => (
                  <g key={v}>
                    <rect
                      x={35 + 120 * i}
                      y={162 - v * 0.34}
                      width="90"
                      height={v * 0.34}
                      rx="6"
                      fill="currentColor"
                      className="text-fg-blue"
                    />
                    <text x={80 + 120 * i} y={155 - v * 0.34} textAnchor="middle" fill="currentColor">
                      {v} 万元
                    </text>
                    <text x={80 + 120 * i} y="184" textAnchor="middle" fill="currentColor">
                      第{i + 1}季度
                    </text>
                  </g>
                ))}
              </svg>
            ) : active.title === "财务明细" ? (
              <NativeTable caption="季度收入" className="w-full text-left">
                <thead>
                  <tr>
                    <th>季度</th>
                    <th>收入（万元）</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>第一季度</td>
                    <td>320</td>
                  </tr>
                  <tr>
                    <td>第二季度</td>
                    <td>380</td>
                  </tr>
                </tbody>
              </NativeTable>
            ) : (
              <p>
                {active.title === "项目摘要"
                  ? "上半年收入合计 700 万元，第二季度环比增长 18.75%。"
                  : "核对合同、回款和应收账龄，列明尚未核实的项目。"}
              </p>
            )}
          </article>
        )
      )}
      <h3 className="mt-[22px] h-6 shrink-0 text-xs leading-4 text-fg-grey-700">建议来源</h3>
      <div className="shrink-0 p-1 overflow-hidden rounded-xl bg-background shadow-xs ring-1 ring-fg-grey-100">
        {sources
          .filter(
            (s) =>
              !["新标签", "浏览器"].includes(active.title) ||
              s.toLowerCase().includes(active.body.trim().toLowerCase()),
          )
          .map((title) => (
            <Button
              variant="unstyled"
              key={title}
              type="button"
              className="flex min-h-12 w-full cursor-pointer rounded-lg items-center gap-2 px-3 text-left hover:bg-fg-grey-50"
              onClick={() => create(title)}
            >
              {title === "项目文件夹" ? <FolderLinear size={16} /> : <DocumentTextLinear size={16} />}
              {title}
            </Button>
          ))}
        <p className="hidden p-3 text-xs text-fg-grey-600 only:block">没有匹配的来源</p>
      </div>
    </div>
  );
  return (
    <main
      data-theme={theme || undefined}
      className={cn(
        "h-dvh text-[13px] leading-5 text-fg-black",
        island ? "bg-background" : "bg-fg-grey-50",
        compact && !flat && !variant && "p-1.5",
      )}
    >
      <section className="flex h-full min-w-0">
        {!compact && nav && (
          <>
            <aside
              style={{ width: variant ? left - 8 : left }}
              className={cn("shrink-0", panel, variant && "my-2 ml-2")}
            >
              {sidebar}
            </aside>
            <Divider left width={left} change={sizeLeft} />
          </>
        )}
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col",
            variant ? "bg-transparent" : "bg-background",
            variant ? "" : flat ? "" : "xl:my-2 rounded-xl border border-fg-grey-100",
            !pane && !flat && "xl:mr-2",
          )}
        >
          <header
            className={cn(
              "flex items-center justify-between gap-2 px-3 h-12",
              flat && "h-12 border-b border-fg-grey-100",
            )}
          >
            <Button variant="secondary" size="sm" onClick={() => (compact ? show("nav") : toggle(!nav))}>
              侧栏
            </Button>
            <h1 className="font-medium">{project}</h1>
            <Button variant="secondary" size="sm" onClick={() => (compact ? show("pane") : display(!pane))}>
              工作区
            </Button>
          </header>
          <div className={cn("flex min-h-0 flex-1 overflow-auto", flat && "border-x border-fg-grey-100")}>
            <div className="m-auto space-y-4 p-6 text-center">
              <div className="flex justify-center">
                <Mark name={project} />
              </div>
              <h2 className="font-medium">{english ? "Explore project materials" : "查看项目资料"}</h2>
              <p className="text-fg-grey-600">
                {english ? "Open a sample in the workspace" : "在工作区并排查看示例文档与表格"}
              </p>
              <Button onClick={() => create("项目摘要")}>打开项目摘要</Button>
            </div>
          </div>
        </div>
        {!compact && pane && (
          <>
            <Divider width={right} change={sizeRight} />
            <aside
              className={cn(
                "shrink-0",
                panel || "bg-background",
                !flat && "my-2 ml-1 mr-2",
                !flat && !variant && "rounded-xl border border-fg-grey-100",
              )}
              style={{ width: flat ? right + 12 : right }}
            >
              {workspace}
            </aside>
          </>
        )}
        <Drawer
          open={compact && !!drawer}
          onOpenChange={(v) => {
            if (!v) show(undefined);
          }}
          title={drawer === "nav" ? "侧栏" : "工作区"}
          side={drawer === "nav" ? "left" : "right"}
          closeLabel="关闭面板"
        >
          <div data-theme={theme || undefined} className="h-full bg-background text-fg-black">
            {drawer === "nav" ? sidebar : workspace}
          </div>
        </Drawer>
      </section>
    </main>
  );
}

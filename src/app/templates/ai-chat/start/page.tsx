"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Button,
  Drawer,
  Popover,
  Modal,
  ModelPicker,
  Composer,
  ComposerHeader,
  PromptSuggestions,
  CommandSearch,
  IntegrationPicker,
  PromptLibrary,
  ComposerInput,
  ComposerToolbar,
  ComposerSend,
  ComposerAction,
  AttachmentList,
  cn,
} from "@aideui/core";
import { NativeInput, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import {
  AltArrowDownLinear,
  CheckCircleLinear,
  ClockCircleLinear,
  CloseCircleLinear,
  FileTextLinear,
  FolderLinear,
  HamburgerMenuLinear,
  ListCheckLinear,
  MagniferLinear,
  MicrophoneLinear,
  MoonLinear,
  PaperclipLinear,
  PenNewSquareLinear,
  PlusLinear,
  SidebarMinimalisticLinear,
  StarsLinear,
  SunLinear,
  WidgetLinear,
} from "@aideui/core/icons";
import { PROJECTS } from "../_data";
import { TaskOrb } from "./_orb";

import { Workspace, icons, colors, routes, type Task, type Project, type Skill } from "./_workspace";
import { Detail, Metrics } from "./_detail";
const originalProjects: Project[] = [...PROJECTS.map((p) => p.name), "工程效率"].map((name, i) => ({
  name,
  lead: ["林遥", "陆宁", "唐琪", "林遥"][i],
  target: ["12 月 20 日", "12 月 26 日", "1 月 8 日", "1 月 15 日"][i],
  description: [
    "跟踪官网转化漏斗和支付稳定性",
    "优化数据导出速度与可靠性",
    "复核合同模板与交付条款",
    "追踪团队交付质量与效率",
  ][i],
}));
const projects = originalProjects.map((p) => p.name);
const actions = [
  ["整理需求", "整理一份需求清单", "确认目标人群、核心路径和验收标准。"],
  ["制定计划", "制定下一周执行计划", "周一对齐目标，周三检查进度，周五完成验收。"],
  ["生成文档", "生成项目说明文档", "先记录项目目标和负责人，再按里程碑安排交付。"],
  ["准备复盘", "准备复盘提纲", "核对计划与实际差异，整理原因并明确下一次行动。"],
];
const examples = [
  [
    "排查昨夜的服务异常",
    "汇总夜间告警，定位主要异常",
    "凌晨 2 点起，导出接口出现 12 次超时，均为大批量请求。建议先缩小单批导出量。",
    1,
  ],
  ["本周工程周报", "整理本周数据，供周一晨会使用", "合并了 47 个变更，完成 31 次部署。交付周期缩短了 0.6 天。", 3],
  [
    "检查部署后的支付错误",
    "核对发布前后的支付失败率",
    "失败率从 0.4% 升至 1.2%，建议暂停扩大流量，等待负责人确认。",
    0,
  ],
  ["审查合并请求 #418", "检查新版本的变更", "发现两处缺失的空值检查，建议补齐异常输入的测试。", 3],
  ["修复导出测试", "分析偶发的导出失败", "测试在文件生成前读取了结果，建议改用完成事件。", 1],
  ["分析注册量下降的原因", "排查注册漏斗", "当前仅有访问数据，还需要注册表单的提交记录。", 0],
  ["更新合同模板", "核对付款条款", "已列出付款周期、发票要求和验收日期三处待核对内容。", 2],
  [
    "项目计划表",
    "列出调研和验收的负责人",
    "周二 · 林遥完成需求调研并整理问题清单。\n周五 · 陆宁按清单逐项验收，记录遗留问题。",
    0,
  ],
  ["会议纪要", "整理改版评审会的决议", "周二完成首轮调研，周五评审交付成果。林遥负责收集反馈，陆宁负责验收。", 0],
] as const;
const initial: Task[] = examples.map(([title, question, answer, i], n) => ({
  title,
  project: projects[i],
  id: 214 - n,
  time: ["9:02", "周一 8:30", "9:14", "8:51", "8:40", "8:12", "昨天", "周二", "周一"][n],
  skill: n < 2 ? ["夜间异常排查", "工程周报"][n] : undefined,
  status: n === 2 ? "待确认" : n === 5 ? "已暂停" : "已完成",
  turns: [{ question, answer, scope: "示例资料" }],
}));
const models = [
  { id: "Sonnet 5.5", name: "Sonnet 5.5", description: "通用任务与写作" },
  { id: "快速", name: "快速", description: "适合简短问答" },
  { id: "深度", name: "深度", description: "适合复杂规划" },
];
const nav = [
  ["新任务", PenNewSquareLinear],
  ["任务", ListCheckLinear],
  ["项目", FolderLinear],
  ["产物", FileTextLinear],
  ["技能", StarsLinear],
  ["连接器", WidgetLinear],
] as const;
const row =
  "flex h-8 w-full shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-2 text-left text-[13px] hover:bg-fg-black/[.045] focus-visible:outline-2";
const icon =
  "grid size-7 shrink-0 cursor-pointer place-items-center rounded-md text-fg-grey-700 hover:bg-fg-black/[.06] hover:text-foreground";
const sources = ["云盘", "日历", "邮箱", "代码仓库", "错误监控", "文档中心"];
const initialSkills: Skill[] = actions.map(([name, prompt, description]) => ({ name, prompt, description }));
const storageKey = "aideui.assistant.workspace.v2";
const defaults = { lastId: 214, tasks: initial, projects: originalProjects, skills: initialSkills, apps: ["云盘"] };
function restore(): typeof defaults {
  try {
    const saved = JSON.parse(window.sessionStorage.getItem(storageKey) || "null");
    if (
      saved &&
      Number.isSafeInteger(saved.lastId) &&
      ["tasks", "projects", "skills", "apps"].every((k) => Array.isArray(saved[k]))
    )
      return saved;
  } catch {}
  return defaults;
}

export default function Start() {
  const [data, setData] = useState(defaults);
  const { tasks, projects, skills, apps } = data;
  const connect = (apps: string[]) => setData({ ...data, apps });
  const [path, setPath] = useState("");
  const [section, key] = path.split("/");

  const detail = section === "project" ? projects[Number(key)] : undefined;
  const task = section === "task" ? tasks.find((t) => t.id === Number(key)) : undefined;
  const page = section === "project" ? 2 : section === "task" && !task ? 1 : routes.indexOf(section);
  const index = task ? tasks.indexOf(task) : -1;
  const project = section === "new" ? projects[Number(key)]?.name : "";
  const [name, rename] = useState(""),
    [description, describe] = useState("");
  const [skill, setSkill] = useState("");
  const [ready, setReady] = useState(false);
  const [draft, edit] = useState("");
  const [network, searchWeb] = useState(false);
  const [model, pick] = useState(models[0].id);
  const [drawer, show] = useState(false),
    [folded, fold] = useState(false),
    [dark, theme] = useState<boolean>();
  const [dialog, setDialog] = useState(""),
    [menu, toggle] = useState(false);
  const [files, attach] = useState<string[]>([]);
  const composerRef = useRef<HTMLDivElement>(null),
    end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function sync() {
      setPath(window.location.hash.slice(1));
      edit("");
      attach([]);
      setSkill("");
      setDialog("");
      show(false);
      toggle(false);
    }
    const id = window.requestAnimationFrame(() => {
      setData(restore());
      sync();
      setReady(true);
    });
    window.addEventListener("popstate", sync);
    return () => {
      window.cancelAnimationFrame(id);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    if (ready)
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(data));
      } catch {}
  }, [data, ready]);
  const slash = draft === "/";
  // Floating panels render into body. Keep them in the same theme and restore it on exit.
  useEffect(() => {
    if (dark === undefined) return;
    const root = document.documentElement;
    const previous = root.dataset.theme;
    root.dataset.theme = dark ? "dark" : "light";
    return () => {
      if (previous === undefined) delete root.dataset.theme;
      else root.dataset.theme = previous;
    };
  }, [dark]);
  function open(name: string) {
    rename(name === "保存为技能" ? (task?.title ?? "") : "");
    describe(name === "保存为技能" ? (task?.turns[0].question ?? "") : "");
    show(false);
    setDialog(name);
  }
  function close() {
    open("");
    show(false);
    toggle(false);
  }
  function go(next: string) {
    close();
    const repeat = next.startsWith("repeat/") ? task : undefined;
    if (repeat) {
      const i = projects.findIndex((p) => p.name === repeat.project);
      next = i < 0 ? "" : "new/" + i;
    }
    if (next !== path)
      window.history.pushState(null, "", window.location.pathname + window.location.search + (next ? "#" + next : ""));
    setPath(next);
    edit(repeat?.turns[0].question ?? "");
    attach([]);
    setSkill(repeat?.skill ?? "");
  }
  function update(value: Task) {
    setData({ ...data, tasks: [value, ...tasks.filter((item) => item.id !== value.id)] });
  }
  function run(s: Skill) {
    const i = projects.findIndex((p) => p === detail || p.name === s.project);
    go(i < 0 ? "" : "new/" + i);
    setSkill(s.name);
    edit(s.prompt);
    requestAnimationFrame(() => composerRef.current?.querySelector("textarea")?.focus());
  }
  function suggest(text: string) {
    close();
    if (page > 0) go("");
    edit(text);
    requestAnimationFrame(() => composerRef.current?.querySelector("textarea")?.focus());
  }
  function submit() {
    const question = draft.trim();
    if (!question) return;
    const answer =
      actions.find((a) => a[1] === question)?.[2] ??
      initial.find((t) => t.title === question || t.turns[0].question === question)?.turns[0].answer ??
      (task && question === "请解释这项任务的结论。" ? task.turns[0].answer : undefined) ??
      "已记录「" + question + "」。请补充负责人、交付时间和验收标准。";
    const scope = [...apps, network ? "联网检索（模拟）" : "本地资料", model, ...files].join(" · ");
    const turn = { question, answer, scope };
    if (task) {
      update({
        ...task,
        status: task.status === "待确认" ? task.status : "已完成",
        time: "刚刚",
        turns: [...task.turns, turn],
      });
      edit("");
      attach([]);
      setSkill("");
      requestAnimationFrame(() => end.current?.scrollIntoView?.({ block: "end" }));
    } else {
      const id = Math.max(214, data.lastId, ...tasks.map((t) => t.id)) + 1;
      setData({
        ...data,
        lastId: id,
        tasks: [
          { id, title: question, project: project || "个人空间", time: "刚刚", skill, status: "已完成", turns: [turn] },
          ...tasks,
        ],
      });
      go("task/" + id);
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (dialog || drawer || menu) return;
      if ((e.metaKey || e.ctrlKey) && ["j", "k"].includes(e.key.toLowerCase())) {
        e.preventDefault();
        setDialog(e.key.toLowerCase() === "k" ? "搜索" : "问助手");
      }
      if (
        e.key === "[" &&
        !e.metaKey &&
        !e.ctrlKey &&
        !(e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement)
      )
        fold((v) => !v);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [dialog, drawer, menu]);
  const actionList = skills.map(({ name: label, prompt: text }) => (
    <Button
      key={label}
      variant="unstyled"
      className={row}
      onClick={() => {
        suggest(text);
        setSkill(label);
      }}
    >
      <StarsLinear size={15} />
      {label}
      <span className="ml-auto truncate text-xs text-fg-grey-600">{text}</span>
    </Button>
  ));
  const taskRow = (item: Task, i: number) => {
    const StatusIcon = item.status === "已完成" ? CheckCircleLinear : ClockCircleLinear;
    return (
      <Button
        key={i}
        variant="unstyled"
        className={cn(row, index === i && "bg-background shadow-xs")}
        onClick={() => go("task/" + item.id)}
      >
        <StatusIcon
          aria-label={item.status}
          size={15}
          className={cn(
            "shrink-0",
            item.status === "待确认"
              ? "text-fg-yellow-800"
              : item.status === "已暂停"
                ? "text-fg-red"
                : "text-fg-grey-600",
          )}
        />
        <span className="truncate">{item.title}</span>
      </Button>
    );
  };
  const projectRows = projects.map(({ name }, i) => {
    const Icon = icons[i % icons.length];
    return (
      <Button
        key={name}
        variant="unstyled"
        className={cn(row, detail?.name === name && "bg-background shadow-xs")}
        onClick={() => go("project/" + i)}
      >
        <span className={colors[i % colors.length]}>
          <Icon size={15} />
        </span>
        <span className="truncate">{name}</span>
        {tasks.some((t) => t.project === name && t.status !== "已完成") && (
          <span className="ml-auto size-1.5 rounded-full bg-fg-yellow-400" />
        )}
      </Button>
    );
  });
  const brand = (
    <span aria-hidden className="grid size-4 grid-cols-2 gap-1">
      {["bg-foreground", "bg-fg-grey-300", "bg-fg-grey-300", "bg-fg-yellow-400"].map((c, i) => (
        <span key={i} className={cn("rounded-full", c)} />
      ))}
    </span>
  );
  const sidebar = (
    <div className="flex h-full flex-col text-fg-grey-900">
      <div className="flex h-[60px] shrink-0 items-center gap-1.5 px-2">
        <Popover
          align="start"
          trigger={
            <Button variant="unstyled" className="mr-auto flex items-center gap-2 px-1.5 font-medium text-foreground">
              <span className="grid size-[18px] place-items-center rounded-md bg-foreground text-xs text-background">
                A
              </span>
              AideUI <AltArrowDownLinear size={12} />
            </Button>
          }
        >
          <Link className={row} href="/templates#screens">
            模板目录
          </Link>
          <Link className={row} href="/templates/ai-chat">
            AI 对话
          </Link>
        </Popover>
        <Button variant="unstyled" aria-label="搜索" className={icon} onClick={() => open("搜索")}>
          <MagniferLinear size={15} />
        </Button>
        <Button
          variant="unstyled"
          aria-label="收起侧栏"
          className={icon}
          onClick={() => {
            show(false);
            fold(true);
          }}
        >
          <SidebarMinimalisticLinear size={15} />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2">
        {nav.map(([name, Icon], i) => (
          <Button
            key={name}
            variant="unstyled"
            className={cn(
              row,
              (section === routes[i] || (!i && section === "new")) &&
                "bg-background text-foreground shadow-xs ring-1 ring-fg-black/[.04]",
            )}
            onClick={() => go(routes[i])}
          >
            <Icon size={15} />
            {name}
          </Button>
        ))}
        <h2 className="mt-6 flex h-6 items-center px-2 text-xs text-fg-grey-700">
          项目
          <Button
            aria-label="新建项目"
            variant="unstyled"
            className="ml-auto grid size-6 place-items-center hover:text-foreground"
            onClick={() => open("新建项目")}
          >
            <PlusLinear size={13} />
          </Button>
        </h2>
        {projectRows}
        <h2 className="mt-6 flex h-6 items-center px-2 text-xs text-fg-grey-700">任务</h2>
        {tasks.slice(0, 7).map(taskRow)}
      </div>
      <div className="flex h-12 shrink-0 items-center border-t border-fg-black/[.07] px-2.5">
        <Button variant="unstyled" className={cn(row, "min-w-0 flex-1")} onClick={() => open("问助手")}>
          {brand}问助手<kbd className="ml-auto text-xs text-fg-grey-600">⌘J</kbd>
        </Button>
        <Button
          variant="unstyled"
          aria-label="切换主题"
          className={icon}
          onClick={() => theme(!(dark ?? document.documentElement.dataset.theme === "dark"))}
        >
          {dark ? <SunLinear size={15} /> : <MoonLinear size={15} />}
        </Button>
      </div>
    </div>
  );
  const artifact = dialog.startsWith("产物/") ? tasks.find((t) => t.id === Number(dialog.slice(3))) : undefined;
  const creating = dialog === "新建项目";
  const duplicate = (creating ? projects : skills).some((s) => s.name === name.trim());
  const composer = (
    <div
      ref={composerRef}
      className="relative w-full rounded-[20px] bg-fg-black/[.04] p-1 focus-within:bg-fg-black/[.075]"
    >
      <Composer
        value={draft}
        onValueChange={(value) => {
          edit(value);
          if (value === "/") toggle(true);
        }}
        onSend={() => {
          if (!menu && !slash) submit();
        }}
        keepOnSend
        placeholder={task ? "告诉助手接下来做什么，或输入 / 选择操作" : "交给助手一项任务，或输入 / 选择操作"}
        onFiles={(incoming) => {
          attach((old) => [...old, ...incoming.map((f) => f.name)]);
          toggle(false);
          if (slash) edit("");
        }}
        className="[&_.forge-composer-surface]:gap-2 [&_.forge-composer-surface]:p-2.5 [&_.forge-composer-surface]:outline-none"
      >
        {(files.length > 0 || project) && (
          <ComposerHeader className="max-h-28 overflow-y-auto items-start">
            {project && (
              <Button
                variant="unstyled"
                className="flex items-center gap-1 rounded-lg bg-fg-grey-100 p-1"
                onClick={() => {
                  const text = draft;
                  const saved = files;
                  go("");
                  edit(text);
                  attach(saved);
                }}
              >
                {project}
                <CloseCircleLinear size={14} />
              </Button>
            )}
            {!!files.length && (
              <AttachmentList
                items={files.map((name, i) => ({ name, id: String(i) }))}
                onRemove={(id) => attach(files.filter((_, n) => n !== Number(id)))}
              />
            )}
          </ComposerHeader>
        )}
        <ComposerInput label="任务描述" rows={2} maxRows={6} className="min-h-14 px-1.5 pt-1 text-[13px] leading-5" />
        <ComposerToolbar className="gap-1 [&_.forge-composer-send]:size-7 [&_.forge-composer-plus]:size-7">
          <Popover
            open={menu}
            onOpenChange={(v) => {
              toggle(v);
              if (!v && slash) edit("");
            }}
            align="start"
            side="top"
            width="286px"
            className="p-1"
            trigger={
              <Button type="button" variant="unstyled" className={icon} aria-label="操作和附件">
                <PlusLinear size={16} />
              </Button>
            }
          >
            {actionList}
            <ComposerAction label="添加文件" showLabel pickFiles icon={<PaperclipLinear size={15} />} />
            <Button variant="unstyled" className={row} aria-pressed={network} onClick={() => searchWeb(!network)}>
              联网检索<span className="ml-auto">{network ? "已开启" : "关闭"}</span>
            </Button>
            <Button
              variant="unstyled"
              className={row}
              onClick={() => {
                toggle(false);
                if (slash) edit("");
                open("连接器");
              }}
            >
              连接应用
            </Button>
          </Popover>
          <ComposerAction label="语音输入" icon={<MicrophoneLinear size={16} />} onClick={() => open("语音输入")} />
          <div className="ml-auto" />
          <Popover
            align="end"
            side="top"
            width="300px"
            className="p-0"
            trigger={
              <Button
                variant="unstyled"
                className="mr-2 flex h-7 items-center gap-1.5 rounded-md px-1 hover:bg-fg-grey-50"
                aria-label={"模型 " + model}
              >
                <span className="text-lg text-fg-red-500">✳</span>
                {model}
                <AltArrowDownLinear size={11} />
              </Button>
            }
          >
            {(dismiss) => (
              <ModelPicker
                models={models}
                value={model}
                onChange={(v) => {
                  pick(v);
                  dismiss();
                }}
                webSearch={network}
                onWebSearchChange={searchWeb}
              />
            )}
          </Popover>
          <ComposerSend />
        </ComposerToolbar>
      </Composer>
    </div>
  );
  return (
    <div
      data-theme={dark === undefined ? undefined : dark ? "dark" : "light"}
      className="flex h-dvh overflow-hidden bg-fg-black/[.045] text-[13px] leading-5 text-foreground"
    >
      {!folded && <aside className="hidden w-[252px] shrink-0 md:block">{sidebar}</aside>}
      <Drawer open={drawer} onOpenChange={show} side="left" title="工作区" closeLabel="关闭侧栏">
        <div className="h-full">{sidebar}</div>
      </Drawer>
      <main
        className={cn(
          "relative flex min-w-0 flex-1 flex-col overflow-hidden bg-background md:my-2 md:mr-2 md:rounded-xl md:shadow-sm md:ring-1 md:ring-fg-black/[.04]",
          folded && "md:ml-2",
        )}
      >
        <div className="flex h-11 shrink-0 items-center gap-3 border-b border-fg-grey-100 px-3 md:hidden">
          <Button variant="unstyled" aria-label="打开侧栏" className={icon} onClick={() => show(true)}>
            <HamburgerMenuLinear size={16} />
          </Button>
          {brand}
        </div>
        {folded && (
          <Button
            variant="unstyled"
            aria-label="展开侧栏"
            className={cn(icon, "absolute left-2 top-2 z-10 hidden md:grid")}
            onClick={() => fold(false)}
          >
            <SidebarMinimalisticLinear size={16} />
          </Button>
        )}
        {page > 0 ? (
          <Workspace
            key={path}
            {...{ page, detail, projects, tasks, skills, go, open, folded, run, apps, connect, sources }}
          />
        ) : !task ? (
          <div className="flex min-h-0 flex-1 overflow-auto px-6 pt-[74px] pb-6 sm:pt-3">
            <section className="m-auto w-full min-w-0 max-w-[632px]">
              <h1 className="sr-only">助手首页</h1>
              <TaskOrb active={!!draft} />
              {composer}
              <PromptSuggestions
                suggestions={actions.slice(0, 3).map((a) => a[1])}
                size="sm"
                onSelect={suggest}
                className="mt-3.5 [&>div]:flex-col [&>div]:items-center [&>div]:justify-center [&>div]:gap-0 sm:[&>div]:flex-row [&_button]:h-8 [&_button]:border-none [&_button]:px-3 [&_button]:text-fg-grey-800"
              />
            </section>
          </div>
        ) : (
          <>
            <Detail
              key={task.id}
              {...{ task, folded, open, go, suggest, update }}
              back={() => {
                const i = projects.findIndex((p) => p.name === task.project);
                go(i < 0 ? "tasks" : "project/" + i);
              }}
            >
              <div ref={end} />
            </Detail>
            <div className="mx-auto w-full max-w-[712px] shrink-0 p-5 pt-2">{composer}</div>
          </>
        )}
      </main>
      <Modal
        open={!!dialog}
        onOpenChange={(v) => {
          if (!v) close();
        }}
        title={artifact?.title ?? dialog}
        mobileSheet
      >
        <div className="max-h-[64dvh] space-y-1 overflow-y-auto p-4 text-[13px]">
          {dialog === "搜索" && (
            <CommandSearch
              autoFocus
              placeholder="搜索任务或项目"
              emptyLabel="没有匹配的任务"
              onDismiss={close}
              onSelect={(item) => go(item.id)}
              items={[
                ...projects.map((p, i) => ({
                  id: "project/" + i,
                  label: p.name,
                  group: "项目",
                  icon: <FolderLinear size={16} />,
                })),
                ...tasks.map((t) => ({
                  id: "task/" + t.id,
                  label: t.title,
                  group: "任务",
                  keywords: [t.project, "FN-" + t.id],
                  hint: t.project,
                })),
              ]}
            />
          )}
          {["新建项目", "新建技能", "保存为技能"].includes(dialog) && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim() || duplicate) return;
                if (creating) {
                  setData({
                    ...data,
                    projects: [
                      ...projects,
                      {
                        name: name.trim(),
                        description: description.trim() || "暂无描述",
                        lead: "林遥",
                        target: "待定",
                      },
                    ],
                  });
                  go("project/" + projects.length);
                } else {
                  setData({
                    ...data,
                    skills: [
                      {
                        name: name.trim(),
                        prompt: description.trim() || name.trim(),
                        description: description.trim() || name.trim(),
                        project: task?.project || "个人空间",
                      },
                      ...skills,
                    ],
                  });
                  go("skills");
                }
              }}
            >
              <label className="block">
                名称
                <NativeInput
                  aria-label="名称"
                  autoFocus
                  maxLength={60}
                  required
                  className="mt-2 w-full rounded-lg border border-fg-grey-200 bg-transparent p-2"
                  value={name}
                  onChange={(e) => rename(e.target.value)}
                />
              </label>
              {duplicate && (
                <p role="alert" className="text-fg-red">
                  名称已存在
                </p>
              )}
              <label className="block">
                {creating ? "项目说明" : "技能指令"}
                <NativeTextArea
                  aria-label={creating ? "项目说明" : "技能指令"}
                  className="mt-2 w-full rounded-lg border border-fg-grey-200 bg-transparent p-2"
                  value={description}
                  onChange={(e) => describe(e.target.value)}
                />
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="secondary" onClick={close}>
                  取消
                </Button>
                <Button type="submit" disabled={!name.trim() || duplicate}>
                  {creating ? "创建项目" : "保存技能"}
                </Button>
              </div>
            </form>
          )}
          {artifact && (
            <>
              <p className="mb-4 text-fg-grey-700">
                {artifact.project} · {artifact.time}
              </p>
              {artifact.turns.map((turn, i) => (
                <p className="break-all py-2" key={i}>
                  {turn.answer}
                </p>
              ))}
              {artifact.id === 213 && <Metrics />}
              <Button variant="secondary" onClick={() => go("task/" + artifact.id)}>
                打开原任务
              </Button>
            </>
          )}
          {dialog === "上下文" && task && (
            <>
              {task.turns.map((turn, i) => (
                <div className="break-all py-2" key={i}>
                  <p>{turn.question}</p>
                  <p className="text-fg-grey-700">
                    {task.project} · {turn.scope} · 本地模拟
                  </p>
                </div>
              ))}
            </>
          )}
          {dialog === "删除任务" && task && (
            <>
              <p className="mb-4 break-all">确定从当前会话删除「{task.title}」及其产物？</p>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" onClick={close}>
                  取消
                </Button>
                <Button
                  onClick={() => {
                    setData({ ...data, tasks: tasks.filter((t) => t !== task) });
                    go("tasks");
                  }}
                >
                  确认删除
                </Button>
              </div>
            </>
          )}
          {dialog === "连接器" && (
            <IntegrationPicker
              services={sources.map((name, i) => ({
                name,
                id: name,
                category: i < 3 ? "办公" : "研发",
                connected: apps.includes(name),
                description: ["查看项目文件", "核对排期", "整理来信", "审阅合并请求", "分析异常记录", "查找团队文档"][
                  i
                ],
                features: ["读取示例资料", "用于任务上下文"],
              }))}
              onToggle={(id, enabled) => connect(enabled ? [...apps, id] : apps.filter((s) => s !== id))}
            />
          )}
          {dialog === "语音输入" && (
            <Button variant="secondary" onClick={() => suggest(draft + "请帮我汇总本周工程进展。")}>
              插入示例语音转写
            </Button>
          )}
          {dialog === "问助手" && (
            <PromptLibrary
              prompts={skills.map((s, i) => ({
                id: String(i),
                title: s.name,
                template: s.prompt,
                category: s.project || "团队技能",
              }))}
              onUse={(text, prompt) => {
                suggest(text);
                setSkill(prompt.title);
              }}
            />
          )}
          <p className="mt-4 text-xs text-fg-grey-700">本地演示，模型与连接器使用模拟数据。附件仅保留文件名。</p>
        </div>
      </Modal>
    </div>
  );
}

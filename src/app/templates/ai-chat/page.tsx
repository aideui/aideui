"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AgentCodeBlock,
  AgentMessage,
  Button,
  Composer,
  ComposerInput,
  ComposerModelMenu,
  ComposerSend,
  ComposerToolbar,
  Conversation,
  Drawer,
  MessageActions,
  Reasoning,
  ThinkingIndicator,
  ToolCall,
  ToolCallGroup,
  cn,
  type ComposerStatus,
  useToast,
} from "@aideui/core";
import { CodeLinear, DocumentTextLinear, FolderLinear, LightbulbLinear, ShareLinear, SidebarMinimalisticLinear, StarsLinear } from "@aideui/core/icons";
import { useTemplateCompact } from "../_shared/use-template-mobile";
import { discardDraft, projectDraft } from "./_draft";
import { BASE, IconAction, useSidebar } from "./_shell";
import { useThreads } from "./_threads";
import { FILE_CHANGES, MODELS, PROJECTS, REPLY, TERMINAL_LINES, type Turn } from "./_data";

// Allocate once per send so React can replay state updaters without changing IDs.
let sendSequence = 0;
function nextSendId() {
  return `${Date.now().toString(36)}-${++sendSequence}`;
}

type PanelTab = "changes" | "preview" | "terminal";

const SUGGESTIONS = [
  { icon: <CodeLinear size={18} />, title: "改一个页面", text: "把官网案例页改成三列卡片，移动端单列" },
  { icon: <DocumentTextLinear size={18} />, title: "读一份文档", text: "总结这份招标文件的技术要求和评分项" },
  { icon: <LightbulbLinear size={18} />, title: "排查一个问题", text: "样本列表滚动卡顿，帮我找出原因" },
  { icon: <StarsLinear size={18} />, title: "写一份方案", text: "给医院客户写一份数据脱敏的实施方案" },
];

export default function AiChatTemplatePage() {
  const params = useSearchParams();
  const ids = params.getAll("thread");
  const requested = params.get("new") ? null : ids.length > 1 ? "" : ids[0] ?? "hero";
  const { sidebarOpen, setSidebarOpen } = useSidebar();
  const [threads, setThreads] = useThreads();
  const router = useRouter();
  const { toast } = useToast();
  const compact = useTemplateCompact();
  const [docked, setDocked] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const panelOpen = compact ? drawerOpen : docked;
  const setPanelOpen = compact ? setDrawerOpen : setDocked;
  if (!compact && drawerOpen) setDrawerOpen(false);
  const [panelTab, setPanelTab] = useState<PanelTab>("changes");
  const [activeFile, setActiveFile] = useState(FILE_CHANGES[0].path);
  const [model, setModel] = useState("deep");
  const incomingProject = PROJECTS.find((item) => item.id === params.get("project"))?.id ?? null;
  const incomingDraft = requested === null ? projectDraft(incomingProject, params.get("draft")) : "";
  const incomingKey = params.toString();
  const [projectId, setProjectId] = useState<string | null>(incomingProject);
  const [draft, setDraft] = useState(incomingDraft);
  const [seenKey, setSeenKey] = useState(incomingKey);
  if (seenKey !== incomingKey) {
    setSeenKey(incomingKey);
    setProjectId(incomingProject);
    setDraft(incomingDraft);
  }
  const timers = useRef(new Map<string, number[]>());

  const thread = threads.find((item) => item.id === requested);
  const status: ComposerStatus = thread?.turns.some(turn => turn.role === "assistant" && turn.streaming) ? "running" : "idle";
  const project = PROJECTS.find((item) => item.id === thread?.projectId);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach(group => group.forEach(timer => window.clearTimeout(timer)));
      activeTimers.clear();
      setThreads(items => items.map(item => item.turns.some(turn => turn.role === "assistant" && turn.streaming)
        ? { ...item, turns: item.turns.map(turn => turn.role === "assistant" && turn.streaming
            ? { ...turn, streaming: false, paragraphs: turn.paragraphs.length ? turn.paragraphs : ["演示已停止。"] }
            : turn) }
        : item));
    };
  }, [setThreads]);

  const updateTurns = (threadId: string, update: (turns: Turn[]) => Turn[]) =>
    setThreads((previous) => previous.map((item) => (item.id === threadId ? { ...item, turns: update(item.turns), updated: "刚刚" } : item)));

  const reply = (threadId: string, text: string) => {
    if (timers.current.has(threadId)) return;
    const sendId = nextSendId();
    const replyId = `reply-${sendId}`;
    updateTurns(threadId, (turns) => [...turns, { id: `user-${sendId}`, role: "user", text }, { id: replyId, role: "assistant", paragraphs: [], streaming: true }]);
    const group: number[] = [];
    timers.current.set(threadId, group);
    const steps: Array<[number, (turn: Extract<Turn, { role: "assistant" }>) => Extract<Turn, { role: "assistant" }>]> = [
      [1400, (turn) => ({ ...turn, thoughtSeconds: 1, tools: REPLY.tools.slice(0, 1) })],
      [2300, (turn) => ({ ...turn, tools: REPLY.tools, paragraphs: REPLY.paragraphs.slice(0, 1) })],
      [3200, (turn) => ({ ...turn, paragraphs: REPLY.paragraphs, changes: ["app/(site)/page.tsx"], streaming: false })],
    ];
    steps.forEach(([delay, apply]) => {
      group.push(
        window.setTimeout(() => {
          updateTurns(threadId, (turns) => turns.map((turn) => (turn.id === replyId && turn.role === "assistant" ? apply(turn) : turn)));
          if (delay === 3200) timers.current.delete(threadId);
        }, delay),
      );
    });
  };

  const startThread = (text: string) => {
    if (!text.trim()) return;
    discardDraft(params.get("draft"));
    setDraft("");
    const id = `new-${nextSendId()}`;
    setThreads((previous) => [{ id, title: text.slice(0, 18), projectId: projectId ?? undefined, updated: "刚刚", turns: [] }, ...previous]);
    reply(id, text);
    router.replace(`${BASE}?thread=${encodeURIComponent(id)}`);
  };

  const stop = () => {
    if (!thread) return;
    timers.current.get(thread.id)?.forEach(timer => window.clearTimeout(timer));
    timers.current.delete(thread.id);
    updateTurns(thread.id, (turns) => turns.map((turn) => (turn.role === "assistant" && turn.streaming ? { ...turn, streaming: false, paragraphs: turn.paragraphs.length ? turn.paragraphs : ["已停止。"] } : turn)));
  };

  const openChanges = (path: string) => {
    setActiveFile(path);
    setPanelTab("changes");
    setPanelOpen(true);
  };


  if (!thread && requested !== null) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center gap-4">
        <h1 className="text-lg font-semibold">未找到指定对话</h1>
        <p className="text-sm text-fg-grey-700">请检查链接，离开模板后新增的演示对话会重置。</p>
        <Button onClick={() => router.replace(BASE)}>返回对话</Button>
      </section>
    );
  }
  if (!thread) {
    return (
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center px-4">
          {!sidebarOpen && (
            <IconAction label="展开侧栏" onClick={() => setSidebarOpen(true)}>
              <SidebarMinimalisticLinear size={18} />
            </IconAction>
          )}
        </header>
        <div className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center-safe overflow-y-auto gap-8 px-6 pb-24">
          <div className="flex flex-col items-center gap-2 text-center">
            <h1 className="text-[28px] font-semibold tracking-fg">下午好，林晓</h1>
            <p className="text-sm text-fg-grey-700">今天想先做哪件事？</p>
          </div>
          <div className="flex flex-col gap-3">
            <ChatComposer threadKey="new" placeholder="描述你要做的事，或输入 / 调用插件" value={draft} onValueChange={setDraft} onSend={startThread} status={status} onStop={stop} model={model} onModelChange={setModel} />
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-fg-grey-700">放进项目</span>
              {PROJECTS.map((item) => (
                <Button variant="unstyled"
                  key={item.id}
                  type="button"
                  onClick={() => setProjectId((current) => (current === item.id ? null : item.id))}
                  className={cn("flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors", projectId === item.id ? "border-fg-black bg-fg-black text-white" : "border-fg-grey-200 text-fg-grey-900 hover:border-fg-grey-400")}
                >
                  <FolderLinear size={14} />
                  {item.name}
                </Button>
              ))}
              <span className="ml-auto text-xs text-fg-grey-700">演示环境，不调用 AI</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {SUGGESTIONS.map((item) => (
              <Button variant="unstyled" key={item.title} type="button" onClick={() => startThread(item.text)} className="flex items-start gap-3 rounded-2xl border border-fg-grey-200 p-4 text-left transition-colors hover:bg-fg-grey-50">
                <span className="mt-0.5 text-fg-grey-700">{item.icon}</span>
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="text-sm font-medium">{item.title}</span>
                  <span className="text-xs leading-5 text-fg-grey-700">{item.text}</span>
                </span>
              </Button>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const showWorkspace = !thread.conversationOnly || thread.turns.some(turn => turn.role === "assistant" && turn.changes?.length);
  const workspace = <WorkspacePanel tab={panelTab} onTabChange={setPanelTab} activeFile={activeFile} onFileChange={setActiveFile} />;
  return (
    <>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 shrink-0 items-center gap-3 px-4 py-2">
          {!sidebarOpen && (
            <IconAction label="展开侧栏" onClick={() => setSidebarOpen(true)}>
              <SidebarMinimalisticLinear size={18} />
            </IconAction>
          )}
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2 text-sm">
            {project && <span className="hidden max-w-full [overflow-wrap:anywhere] text-fg-grey-700 sm:inline">{project.name}</span>}
            {project && <span className="hidden text-fg-grey-400 sm:inline">/</span>}
            <h1 className="min-w-0 [overflow-wrap:anywhere] font-medium">{thread.title}</h1>
          </div>
          {showWorkspace && <IconAction label={panelOpen ? "收起工作区" : "打开工作区"} active={panelOpen} onClick={() => setPanelOpen((open) => !open)}>
            <SidebarMinimalisticLinear size={18} className="-scale-x-100" />
          </IconAction>}
          <Button size="sm" variant="secondary" color="grey" iconLeft={<ShareLinear size={16} />} onClick={async () => {
            try {
              await navigator.clipboard.writeText(thread.turns.map(turn => turn.role === "user" ? turn.text : turn.paragraphs.join("\n")).join("\n\n"));
              toast({ title: "已复制对话内容", status: "success" });
            } catch {
              toast({ title: "无法访问剪贴板，请手动复制", status: "error" });
            }
          }}>
            复制对话
          </Button>
        </header>

        <div className="min-h-0 flex-1">
          <Conversation followKey={thread.turns} className="h-full">
            <div className="mx-auto flex w-full max-w-[720px] flex-col gap-8 px-6 pb-10 pt-4">
              {thread.turns.map((turn, index) =>
                turn.role === "user" ? (
                  <AgentMessage key={turn.id} role="user">
                    {turn.text}
                  </AgentMessage>
                ) : (
                  <AssistantTurn key={turn.id} turn={turn} onOpenChanges={openChanges}
                    onRetry={status === "idle" && thread.turns[index - 1]?.role === "user" ? () => {
                      const previous = thread.turns[index - 1];
                      if (previous?.role === "user") reply(thread.id, previous.text);
                    } : undefined} />
                ),
              )}
            </div>
          </Conversation>
        </div>

        <div className="mx-auto w-full max-w-[720px] px-6 pb-4">
          <ChatComposer threadKey={thread.id} placeholder="描述要改的地方，或输入 / 调用插件" onSend={(text) => reply(thread.id, text)} status={status} onStop={stop} model={model} onModelChange={setModel} />
          {showWorkspace && <p className="mt-2 text-center text-xs text-fg-grey-700">改动会先放进工作区，确认后再提交</p>}
        </div>
      </section>

      {showWorkspace && (compact ? (
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen} title="工作区" closeLabel="收起工作区">
          {workspace}
        </Drawer>
      ) : docked && workspace)}
    </>
  );
}

function ChatComposer({ threadKey, placeholder, value, onValueChange, onSend, status, onStop, model, onModelChange }: { threadKey: string; value?: string; onValueChange?: (value: string) => void; placeholder: string; onSend: (text: string) => void; status: ComposerStatus; onStop: () => void; model: string; onModelChange: (id: string) => void }) {
  return (
    <Composer key={threadKey} value={value} onValueChange={onValueChange} onSend={onSend} status={status} onStop={onStop} placeholder={placeholder} hasMessages={threadKey !== "new"}>
      <ComposerInput rows={2} />
      <ComposerToolbar>
        <ComposerModelMenu models={MODELS} model={model} onModelChange={onModelChange} />
        <span className="flex-1" />
        <ComposerSend />
      </ComposerToolbar>
    </Composer>
  );
}

function AssistantTurn({ turn, onOpenChanges, onRetry }: { onRetry?: () => void; turn: Extract<Turn, { role: "assistant" }>; onOpenChanges: (path: string) => void }) {
  const changes = useMemo(() => FILE_CHANGES.filter((file) => turn.changes?.includes(file.path)), [turn.changes]);
  const waiting = turn.streaming && !turn.tools && turn.paragraphs.length === 0;
  return (
    <AgentMessage
      role="assistant"
      actions={turn.streaming ? undefined : <MessageActions copyText={turn.paragraphs.join("\n")} onRetry={onRetry} />}
    >
      {waiting ? (
        <ThinkingIndicator phases={["正在读取项目", "正在规划改动"]} />
      ) : (
        <>
          {turn.thoughtSeconds !== undefined && <Reasoning status="done" duration={turn.thoughtSeconds * 1000} text="先确认首页结构和现有组件，再决定改动范围。" />}
          {turn.tools && (
            <ToolCallGroup count={turn.tools.length} status={turn.streaming ? "running" : "success"} defaultOpen={false}>
              {turn.tools.map((tool) => (
                <ToolCall key={tool.id} variant="row" size="sm" name={tool.name} title={tool.title} summary={tool.summary} status="success" />
              ))}
            </ToolCallGroup>
          )}
          {turn.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
          {turn.bullets && (
            <ul className="flex list-disc flex-col gap-1.5 pl-5 marker:text-fg-grey-400">
              {turn.bullets.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          )}
          {changes.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-fg-grey-200">
              <div className="flex items-center justify-between bg-fg-grey-50 px-4 py-2.5 text-xs text-fg-grey-700">
                <span>{changes.length} 个文件已修改</span>
                <DiffStat added={changes.reduce((sum, file) => sum + file.added, 0)} removed={changes.reduce((sum, file) => sum + file.removed, 0)} />
              </div>
              {changes.map((file) => (
                <Button variant="unstyled"
                  key={file.path}
                  type="button"
                  onClick={() => onOpenChanges(file.path)}
                  className="flex w-full items-center justify-between gap-4 border-t border-fg-grey-200 px-4 py-2.5 text-left font-mono text-xs transition-colors hover:bg-fg-grey-50"
                >
                  <span className="truncate">{file.path}</span>
                  <DiffStat added={file.added} removed={file.removed} />
                </Button>
              ))}
            </div>
          )}
        </>
      )}
    </AgentMessage>
  );
}

function WorkspacePanel({ tab, onTabChange, activeFile, onFileChange }: { tab: PanelTab; onTabChange: (tab: PanelTab) => void; activeFile: string; onFileChange: (path: string) => void }) {
  const file = FILE_CHANGES.find((item) => item.path === activeFile) ?? FILE_CHANGES[0];
  const tabs: Array<{ id: PanelTab; label: string }> = [
    { id: "changes", label: `改动 ${FILE_CHANGES.length}` },
    { id: "preview", label: "预览" },
    { id: "terminal", label: "终端" },
  ];
  return (
    <aside className="flex h-[calc(100dvh-7rem)] w-full min-w-0 max-w-[640px] shrink-0 flex-col xl:h-auto xl:w-[46%] xl:min-w-[420px] xl:border-l border-fg-grey-200">
      <div className="flex h-14 shrink-0 items-center gap-1 px-3">
        {tabs.map((item) => (
          <Button variant="unstyled"
            key={item.id}
            type="button"
            onClick={() => onTabChange(item.id)}
            className={cn(
              "h-8 rounded-lg px-3 text-sm transition-colors",
              tab === item.id ? "bg-fg-grey-100 font-medium text-fg-black" : "text-fg-grey-700 hover:text-fg-black",
            )}
          >
            {item.label}
          </Button>
        ))}
      </div>

      {tab === "changes" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex flex-col px-3 pb-3">
            {FILE_CHANGES.map((item) => (
              <Button variant="unstyled"
                key={item.path}
                type="button"
                onClick={() => onFileChange(item.path)}
                className={cn(
                  "flex h-9 items-center justify-between gap-4 rounded-lg px-3 text-left font-mono text-xs transition-colors",
                  item.path === file.path ? "bg-fg-grey-100 text-fg-black" : "text-fg-grey-700 hover:bg-fg-grey-50",
                )}
              >
                <span className="truncate">{item.path}</span>
                <DiffStat added={item.added} removed={item.removed} />
              </Button>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-auto px-3 pb-3">
            <AgentCodeBlock key={file.path} filename={file.path} diff={file.diff} view="diff" />
          </div>
        </div>
      )}

      {tab === "preview" && (
        <div className="flex min-h-0 flex-1 flex-col px-3 pb-3">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-fg-grey-200">
            <div className="flex h-9 shrink-0 items-center gap-2 border-b border-fg-grey-200 bg-fg-grey-50 px-3">
              <span className="h-2.5 w-2.5 rounded-full bg-fg-grey-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-fg-grey-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-fg-grey-300" />
              <span className="ml-2 flex-1 truncate rounded-md bg-background px-2 py-0.5 text-xs text-fg-grey-700">localhost:3000</span>
            </div>
            <div className="grid flex-1 grid-cols-2 items-center gap-6 overflow-hidden p-8">
              <div className="flex flex-col gap-3">
                <span className="text-xl font-bold leading-snug tracking-fg">让产业数据成为可调用的 AI 生产力</span>
                <span className="text-xs text-fg-grey-700">从采集、治理到交付，一个平台完成。</span>
                <div className="flex gap-2">
                  <span className="rounded-full bg-fg-blue-500 px-3 py-1.5 text-xs font-medium text-white">预约演示</span>
                  <span className="rounded-full border border-fg-grey-200 px-3 py-1.5 text-xs font-medium">查看案例</span>
                </div>
              </div>
              <div className="flex aspect-[4/3] flex-col gap-2 rounded-xl border border-fg-grey-200 bg-fg-grey-50 p-3">
                <span className="h-2 w-1/3 rounded-full bg-fg-grey-200" />
                <span className="flex-1 rounded-lg bg-background" />
                <span className="h-2 w-2/3 rounded-full bg-fg-grey-200" />
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "terminal" && (
        <div className="min-h-0 flex-1 overflow-auto px-3 pb-3">
          <pre className="rounded-2xl bg-fg-grey-50 p-4 font-mono text-xs leading-6 text-fg-grey-900">{TERMINAL_LINES.join("\n")}</pre>
        </div>
      )}

      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-fg-grey-200 px-4 py-3">
        <span className="text-xs text-fg-grey-700">分支 feat/hero-two-column</span>
        <span className="text-xs text-fg-grey-700">只读演示，不会更改代码</span>
      </div>
    </aside>
  );
}

function DiffStat({ added, removed }: { added: number; removed: number }) {
  return (
    <span className="flex shrink-0 gap-2 font-mono text-xs">
      <span className="text-fg-green-500">+{added}</span>
      <span className="text-fg-red">−{removed}</span>
    </span>
  );
}

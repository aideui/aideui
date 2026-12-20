"use client";

import { useRef, useState } from "react";
import {
  Button, MemoryGraph, MemoryPanel, ProjectTaskCard,
  type MemoryItem, type ProjectTaskCardProps,
} from "@aideui/core";
import { CalendarLinear, ChatRoundLineLinear, CodeLinear, DocumentTextLinear, FolderOpenLinear, LetterLinear, ListCheckLinear, PenLinear, UserLinear } from "@aideui/core/icons";

export function MemoryGraphDemo() {
  const [files, add] = useState<string[]>([]);
  const [connected, connect] = useState(false);
  const [forgotten, forget] = useState<string[]>([]);
  const [disabled, disable] = useState<string[]>([]);
  const toggle = (id: string) => disable(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const [tool, setTool] = useState("design");
  return <div className="w-full min-w-0 space-y-3">
    <MemoryGraph agent="项目助手" activeTool={tool} onSelectTool={setTool}
      onFiles={list => add(prev => [...prev, ...list.map(f => f.name)])}
      onConnect={connected ? undefined : () => { connect(true); setTool("tasks"); }}
      disabledMemories={disabled} disabledTools={disabled} onToggleTool={toggle} onToggleMemory={toggle}
      onForget={id => forget(prev => [...prev, id])}
      memories={[
        ...files.map((name, i) => ({ id: "file-" + i, fact: name, context: "仅保留文件名", source: "本地示例" })),
        { id: "launch", fact: "新版计划 12 月 4 日上线", context: "来自启动会纪要", source: "启动会.docx", icon: <DocumentTextLinear size={15} /> },
        { id: "short", fact: "优先给出简短答复", context: "两次对话中提到", source: "聊天反馈", icon: <ChatRoundLineLinear size={15} /> },
        { id: "job", fact: "负责产品设计", context: "来自团队资料", source: "个人介绍", icon: <UserLinear size={15} /> },
        { id: "budget", fact: "本季设计预算 4.8 万元", context: "来自项目计划", source: "季度预算.xlsx", icon: <FolderOpenLinear size={15} /> },
      ].filter(m => !forgotten.includes(m.id))}
      tools={[
        ...(connected ? [{ id: "tasks", name: "任务看板", access: "只读 · 示例项目", activity: "查看待办", time: "刚刚" }] : []),
        { id: "calendar", name: "日历", access: "只读 · 项目排期", activity: "查看上线日期", time: "2 天前", icon: <CalendarLinear size={15} /> },
        { id: "docs", name: "文档库", access: "只读 · 设计规范", activity: "查阅排版要求", time: "1 小时前", icon: <DocumentTextLinear size={15} /> },
        { id: "code", name: "代码库", access: "只读 · 前端项目", activity: "核对变更 #482", time: "42 分钟前", icon: <CodeLinear size={15} /> },
        { id: "mail", name: "邮件", access: "只读 · 项目邮件", activity: "查找反馈", time: "3 分钟前", icon: <LetterLinear size={15} /> },
        { id: "design", name: "设计稿", access: "只读 · 工作区", activity: "核对新用户引导页", time: "刚刚", icon: <PenLinear size={15} /> },
      ]} />
    <p className="text-xs text-fg-grey-700">选择工具查看调用路径，示例未连接外部服务。</p>
  </div>;
}

const memories: MemoryItem[] = [
  { id: "a", text: "代码示例优先使用 TypeScript", category: "偏好", source: "对话 · 10 月 12 日" },
  { id: "b", text: "先给结论，再补充细节", category: "偏好", source: "手动添加 · 10 月 2 日", paused: true },
  { id: "c", text: "设计间距以 4 像素为单位", category: "偏好", source: "设计规范 · 9 月 18 日" },
  { id: "d", text: "负责企业产品设计", category: "工作", source: "个人介绍 · 9 月 7 日" },
  { id: "e", text: "周一上午安排项目例会", category: "工作", source: "日历 · 9 月 2 日" },
  { id: "f", text: "与研发团队共用看板", category: "工作", source: "项目文档 · 8 月 20 日" },
  { id: "g", text: "新用户引导页本周走查", category: "项目", source: "启动会 · 10 月 11 日" },
  { id: "h", text: "季度预算已确认", category: "项目", source: "会议记录 · 10 月 8 日" },
];

export function MemoryPanelDemo() {
  const [items, setItems] = useState(memories);
  const [enabled, setEnabled] = useState(true);
  const [revision, setRevision] = useState(0);
  const id = useRef(0);
  return <div className="w-full max-w-md space-y-3">
    <MemoryPanel key={revision} items={items} enabled={enabled} onEnabledChange={setEnabled} onChange={setItems}
      onAdd={(text, category) => {
        const item = { id: String(++id.current), text, category, source: "手动添加 · 刚刚" };
        setItems(prev => [item, ...prev]);
      }} />
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="tertiary" onClick={() => { setItems(memories); setEnabled(true); setRevision(n => n + 1); }}>重置示例</Button>
      <span className="text-xs text-fg-grey-700">仅管理本页样例，刷新后恢复。</span>
    </div>
  </div>;
}

const tasks = [
  { id: "welcome", title: "欢迎页", member: "林晓", done: true },
  { id: "setup", title: "工作区设置", member: "方宁", done: true },
  { id: "invite", title: "邀请成员", member: "陈悦", done: true },
  { id: "list", title: "首次使用清单", member: "方宁", done: false },
  { id: "mail", title: "跟进邮件", member: "林晓", done: false },
];

export function ProjectTaskCardDemo() {
  const [rows, setRows] = useState(tasks);
  const [status, setStatus] = useState<ProjectTaskCardProps["status"]>("running");
  const [open, setOpen] = useState(false);
  return <div className="w-full max-w-sm space-y-3">
    <ProjectTaskCard title="新用户引导流程" due="10 月 24 日到期" tasks={rows}
      status={status} onStatusChange={setStatus} onOpen={() => setOpen(!open)}
      onToggle={id => setRows(prev => prev.map(item => item.id === id ? { ...item, done: !item.done } : item))} />
    {open && <div className="space-y-2 rounded-xl bg-fg-grey-50 p-3 text-sm">
      <h4 className="flex items-center gap-2 font-medium"><ListCheckLinear size={16} />项目详情 · 已完成 {rows.filter(item => item.done).length}/{rows.length}</h4>
      {rows.map(item => <p key={item.id}>{item.title} · {item.member} · {item.done ? "已完成" : "待处理"}</p>)}
      <Button size="sm" variant="tertiary" onClick={() => setOpen(false)}>关闭详情</Button>
    </div>}
    <p className="text-xs text-fg-grey-700">悬停查看任务，点击标题固定展开，点击成员筛选。</p>
  </div>;
}

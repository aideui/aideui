"use client";

import { useEffect, useRef, useState } from "react";
import {
  MemoryGraph, MemoryPanel, ProjectTaskCard,
  type MemoryItem, type ProjectTaskCardProps,
} from "@aideui/core";
import { useReplay } from "./_use-replay";
import { ChatRoundLineLinear, DocumentTextLinear, FolderOpenLinear, ListCheckLinear } from "@aideui/core/icons";

function GraphIcon({ name }: { name:"code"|"linear"|"docs"|"design"|"deploy" }) {
  return <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    {name==="code" && <path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.57.11.78-.25.78-.55 0-.27-.01-1.18-.02-2.14-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.27-1.67-1.27-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.24 3.34.95.1-.74.4-1.24.72-1.53-2.55-.29-5.24-1.27-5.24-5.66 0-1.25.45-2.27 1.18-3.07-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.17a10.93 10.93 0 0 1 5.73 0c2.18-1.48 3.14-1.17 3.14-1.17.63 1.58.23 2.75.12 3.04.73.8 1.17 1.82 1.17 3.07 0 4.4-2.69 5.37-5.26 5.65.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .3.2.67.79.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>}
    {name==="linear" && <path className="text-fg-violet-500" d="M2 8A11 11 0 0 0 1.3 11L13 22.7A11 11 0 0 0 16 22ZM1.5 14A11 11 0 0 0 10 22.5ZM3 6.4L17.6 21L20 19L5 4ZM6.4 3A11 11 0 0 1 21 17.6Z"/>}
    {name==="docs" && <><rect x="3" y="3" width="18" height="18" rx="2" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M7 18V6H10L15 14V6H17V18H14L9 10V18Z"/></>}
    {name==="design" && <><path className="text-fg-red-500" d="M12 0H8a4 4 0 0 0 0 8H12Z"/><path className="text-fg-orange-500" d="M12 0H16a4 4 0 0 1 0 8H12Z"/><path className="text-fg-violet-500" d="M12 8H8a4 4 0 0 0 0 8H12Z"/><circle className="text-fg-cyan-600" cx="16" cy="12" r="4"/><path className="text-fg-green-600" d="M12 16H8a4 4 0 1 0 4 4Z"/></>}
    {name==="deploy" && <path d="M12 2 24 22H0Z"/>}
  </svg>;
}

export function MemoryGraphDemo({ preview = false }: { preview?: boolean } = {}) {
  const [files, add] = useState<string[]>([]);
  const [connected, connect] = useState(false);
  const [forgotten, forget] = useState<string[]>([]);
  const [disabled, disable] = useState<string[]>([]);
  const toggle = (id: string) => disable(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const [tool, setTool] = useState<string>();
  const cycle = useRef<HTMLDivElement>(null);
  const [manual, setManual] = useState(false);
  const { frame, controls, pause, finished, held, replay } = useReplay(preview ? 0 : 15, 1000, 0, () => {
    setManual(false);
    setTool(undefined);
  });
  useEffect(() => {
    const el = cycle.current;
    if (!finished || held || preview || manual || !el?.animate || el.closest("[inert]")) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const fade = el.animate([{opacity:1},{opacity:0}],{duration:400,easing:"ease"});
    fade.onfinish = () => {
      if (media.matches) return;
      replay();
      el.animate([{opacity:0},{opacity:1}],{duration:400,easing:"ease"});
    };
    return () => { fade.onfinish = null; fade.cancel(); };
  }, [finished, held, preview, manual, replay]);
  const [source, selected] = frame < 3 ? ["short","linear"] : frame < 5 ? ["draft","design"]
    : frame < 7 ? ["draft",undefined] : frame < 9 ? ["revision","docs"] : frame < 11 ? ["revision",undefined]
    : frame < 14 ? ["job","code"] : ["budget",undefined];
  const choose = (id:string) => { pause(true); setTool(id); };
  return <div inert={preview || undefined} className={preview
    ? "w-full min-w-0 max-w-[760px] [&_*]:animate-none! [&_*]:transition-none!"
    : "w-full min-w-0 max-w-[760px]"}>
    <div ref={cycle} data-memory-cycle="" onClickCapture={()=>setManual(true)}>
    <MemoryGraph agent="项目助手" activeTool={tool ?? selected} activeMemory={source} onSelectTool={choose}
      onFiles={list => add(prev => [...prev, ...list.map(f => f.name)])}
      onConnect={connected ? undefined : () => { connect(true); choose("tasks"); }}
      disabledMemories={disabled} disabledTools={disabled} onToggleTool={toggle} onToggleMemory={toggle}
      onForget={id => forget(prev => [...prev, id])}
      memories={[
        { id:"short", fact:"优先给出简短答复", context:"两次对话中提到", source:"聊天反馈", learned:"9 月 5 日记录", uses:63, icon:<ChatRoundLineLinear size={16} className="text-fg-cyan-600"/> },
        { id:"job", fact:"负责 Lumen 的产品设计", context:"来自团队资料", source:"个人介绍.pdf", learned:"9 月 1 日记录", uses:12, icon:<DocumentTextLinear size={16} className="text-fg-red-500"/> },
        { id:"launch", outdated:frame>=8, fact:"新版计划 12 月 4 日上线", context:frame>=8?"已过期 · 来自启动会纪要":"来自启动会纪要", source:"启动会.docx", learned:"10 月 20 日记录", uses:9, icon:<DocumentTextLinear size={16}/> },
        { id:"budget", fact:"第四季度设计预算 4.8 万欧元", context:"来自项目计划", source:"季度预算.xlsx", learned:"10 月 2 日记录", uses:4, icon:<FolderOpenLinear size={16} className="text-fg-green-600"/> },
        ...(frame>=4 ? [{ id:"draft", fact:"偏好深色设计稿", context:"来自评审意见", source:"新版设计.fig", icon:<GraphIcon name="design"/> }] : []),
        ...(frame>=8 ? [{ id:"revision", fact:"新版改为 12 月 11 日上线", context:"排期更新", source:"站会纪要.md", icon:<DocumentTextLinear size={16}/> }] : []),
        ...files.map((name, i) => ({ id: "file-" + i, fact: name, context: "仅保留文件名", source: "本地示例" })),
      ].filter(m => !forgotten.includes(m.id))}
      tools={[
        {id:"code",name:"GitHub",access:"读写 · lumen/web",activity:"创建合并请求 #482",time:"42 分钟前",calls:318,icon:<GraphIcon name="code"/>},
        {id:"linear",name:"Linear",access:"只读 · 新版设计",activity:"列出改版任务",time:"3 小时前",calls:84,icon:<GraphIcon name="linear"/>},
        {id:"docs",name:"Notion",access:"只读 · 设计规范",activity:"查阅站会纪要",time:"1 天前",calls:172,icon:<GraphIcon name="docs"/>},
        {id:"design",name:"Figma",access:"只读 · 团队文件",activity:"核对最新设计稿",time:"5 小时前",calls:58,icon:<GraphIcon name="design"/>},
        {id:"deploy",name:"Vercel",access:"部署 · 预览环境",activity:"发布预览版本",time:"2 天前",calls:19,icon:<GraphIcon name="deploy"/>},
        ...(connected ? [{ id: "tasks", name: "任务看板", access: "只读 · 示例项目", activity: "查看待办", time: "刚刚" }] : []),
      ]} />
    </div>
    {!preview && <div className="flex flex-wrap items-center justify-between gap-1 text-xs leading-[18px] text-fg-grey-700">
      <span>点选节点查看详情，点项目助手添加文件或工具。仅本地演示。</span>
      <div className="flex items-baseline gap-3" onClickCapture={()=>setManual(true)}>{tool && <button type="button" onClick={()=>{setTool(undefined);setManual(false);pause(false);}}>跟随演示</button>}{controls}</div>
    </div>}
  </div>;
}

const memories: MemoryItem[] = [
  { id: "a", text: "代码示例优先用 TypeScript，而非纯 JavaScript", category: "偏好", source: "对话 · 10 月 12 日" },
  { id: "b", text: "先给简短答复，需要时再展开细节", category: "偏好", source: "手动添加 · 10 月 2 日", paused: true },
  { id: "c", text: "设计使用 Inter 字体和 4 像素间距网格", category: "偏好", source: "Figma · 10 月 7 日" },
  { id: "d", text: "在小型工作室负责产品设计和前端开发", category: "工作", source: "对话 · 9 月 28 日" },
  { id: "e", text: "用 React、Vite 和 Tailwind 开发，部署到 Vercel", category: "工作", source: "对话 · 10 月 3 日" },
  { id: "f", text: "每周五给客户发送更新说明", category: "工作", source: "对话 · 10 月 9 日" },
  { id: "g", text: "为金融科技客户重新设计新手引导，10 月 24 日交付", category: "项目", source: "对话 · 10 月 11 日" },
  { id: "h", text: "与代码共用一份 tokens.json 管理设计变量", category: "项目", source: "对话 · 10 月 5 日" },
];

export function MemoryPanelDemo({ preview = false }: { preview?: boolean } = {}) {
  const [items, setItems] = useState(memories);
  const [enabled, setEnabled] = useState(true);
  const [revision, setRevision] = useState(0);
  const id = useRef(0);
  return <div inert={preview || undefined} className={preview ? "w-full min-w-0 max-w-[400px] [&_*]:animate-none! [&_*]:transition-none!" : "min-h-[590px] w-full min-w-0 max-w-[400px] space-y-2"}>
    <MemoryPanel key={revision} items={items} enabled={enabled} onEnabledChange={setEnabled} onChange={setItems}
      onAdd={(text, category) => {
        const item = { id: String(++id.current), text, category, source: "手动添加 · 刚刚" };
        setItems(prev => [item, ...prev]);
      }} />
    {!preview && <div className="flex flex-wrap items-center gap-2">
      <button type="button" className="min-h-8 cursor-pointer rounded-md px-2 text-[13px] font-medium tracking-[0.04em] text-foreground hover:bg-fg-grey-100 focus-visible:outline-accent" onClick={() => { setItems(memories); setEnabled(true); setRevision(n => n + 1); }}>重置示例</button>
      <span className="text-xs leading-[18px] text-fg-grey-600">仅管理本页样例，刷新后恢复。</span>
    </div>}
  </div>;
}

const tasks = [
  { id: "welcome", title: "欢迎页", member: "林晓", done: true },
  { id: "setup", title: "工作区设置", member: "方宁", done: true },
  { id: "invite", title: "邀请成员", member: "林晓", done: true },
  { id: "list", title: "首次使用清单", member: "陈悦", done: false },
  { id: "mail", title: "跟进邮件", member: "方宁", done: false },
];

export function ProjectTaskCardDemo({ preview=false }: { preview?: boolean } = {}) {
  const [rows, setRows] = useState(tasks);
  const [status, setStatus] = useState<ProjectTaskCardProps["status"]>("running");
  const [open, setOpen] = useState(false);
  return <div inert={preview} className="w-full max-w-[320px] space-y-3">
    <ProjectTaskCard defaultExpanded={preview} title="新用户引导流程" due="10 月 24 日到期" tasks={rows}
      status={status} onStatusChange={setStatus} onOpen={() => setOpen(!open)}
      onToggle={id => setRows(prev => prev.map(item => item.id === id ? { ...item, done: !item.done } : item))} />
    {open && <div className="space-y-2 rounded-xl bg-fg-grey-50 p-3 text-sm">
      <h4 className="flex items-center gap-2 font-medium"><ListCheckLinear size={16} />项目详情 · 已完成 {rows.filter(item => item.done).length}/{rows.length}</h4>
      {rows.map(item => <p key={item.id}>{item.title} · {item.member} · {item.done ? "已完成" : "待处理"}</p>)}
      <button type="button" className="cursor-pointer text-[13px] text-fg-grey-700 hover:underline" onClick={() => setOpen(false)}>关闭详情</button>
    </div>}
    <p className="sr-only">点击标题固定展开，点击成员筛选任务。</p>
  </div>;
}

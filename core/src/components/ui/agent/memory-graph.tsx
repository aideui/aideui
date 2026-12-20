"use client";

import { type ReactNode } from "react";
import { StarsLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import { pick, type AgentLocale } from "./agent-utils";

export type MemorySource = { id: string; fact: string; context: string; source: string; icon?: ReactNode };
export type MemoryTool = { id: string; name: string; access: string; activity: string; time: string; icon?: ReactNode };
export type MemoryGraphProps = {
  agent: string;
  memories: MemorySource[];
  tools: MemoryTool[];
  activeTool?: string;
  disabledMemories?: string[];
  disabledTools?: string[];
  onToggleMemory?: (id: string) => void;
  onToggleTool?: (id: string) => void;
  onForget?: (id: string) => void;
  onFiles?: (files: File[]) => void;
  onConnect?: () => void;
  onSelectTool?: (id: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function MemoryGraph({ agent, memories, tools, activeTool, onSelectTool, disabledMemories = [], disabledTools = [], onToggleMemory, onToggleTool, onForget, onFiles, onConnect, locale = "zh", className }: MemoryGraphProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const current = tools.find(tool => tool.id === activeTool && !disabledTools.includes(tool.id));
  const edges = [
    ...memories.filter(m => !disabledMemories.includes(m.id)).map(item => ({ from: "memory-" + item.id, to: "agent", color: "text-fg-grey-500" })),
    ...tools.filter(tool => !disabledTools.includes(tool.id)).map(tool => ({
      from: "agent", to: "tool-" + tool.id,
      color: tool === current ? "text-fg-blue-500" : "text-fg-grey-500",
      active: tool === current ? true : undefined,
      revision: tool === current ? tool.id : undefined,
    })),
  ];
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-xs text-fg-black [overflow-wrap:anywhere]", className)}>
    <header className="flex flex-wrap items-center gap-2">
      <h3 className="mr-auto text-sm font-medium">{t("助手的记忆与工具", "Memories and tools")}</h3>
      <span className="text-fg-grey-700">{t(memories.length + " 条记忆 · " + tools.length + " 个工具", memories.length + " memories · " + tools.length + " tools")}</span>
    </header>
    {(onFiles || onConnect) && <div className="flex flex-wrap items-center gap-3">
      {onFiles && <label className="cursor-pointer rounded-lg border border-dashed border-fg-grey-400 p-3 focus-within:outline"
        onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); onFiles(Array.from(e.dataTransfer.files)); }}>
        {t("拖入或选择文件", "Drop or choose files")}
        <input className="sr-only" type="file" multiple onChange={e => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </label>}
      {onConnect && <button type="button" onClick={onConnect}>{t("连接工具", "Connect tool")}</button>}
    </div>}
    <div className="overflow-x-auto pb-2">
      <div className="relative grid min-w-[38rem] grid-cols-[1fr_0.75fr_1fr] items-center gap-8">
        <AgentLinks horizontal edges={edges} />
        <ul className="space-y-3">
          {memories.map((item, i) => <li key={item.id} data-link-node={"memory-" + item.id}
            className={cn("space-y-1 rounded-xl border border-fg-grey-200 bg-background p-3", (i === 0 || i === memories.length - 1) && "ml-4")}>
            <strong className="font-medium">{item.fact}</strong>
            <p className="text-fg-grey-700">{item.context}</p>
            <p className="flex items-center gap-2 text-fg-grey-700">{item.icon}{item.source}</p>
            {onToggleMemory && <button type="button" aria-pressed={!disabledMemories.includes(item.id)} onClick={() => onToggleMemory(item.id)}>
              {disabledMemories.includes(item.id) ? t("启用", "Enable") : t("停用", "Disable")}</button>}
            {onForget && <button type="button" className="ml-3 text-fg-red" onClick={() => onForget(item.id)}>{t("忘记", "Forget")}</button>}
          </li>)}
        </ul>
        <div data-link-node="agent" className="space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3 shadow-sm">
          <h4 className="flex items-center gap-2 text-sm font-medium"><StarsLinear size={16} className="text-accent" />{agent}</h4>
          <p role="status">{current ? t("正在使用 ", "Using ") + current.name : t("空闲", "Idle")}</p>
          <div aria-hidden="true" className="flex flex-wrap gap-2">
            {tools.map(tool => <span key={tool.id} className={tool === current ? "text-accent" : "text-fg-grey-500"}>{tool.icon}</span>)}
          </div>
        </div>
        <ul className="space-y-3">
          {tools.map((tool, i) => {
            const selected = current === tool;
            const body = <>
              <span className="flex flex-wrap items-center gap-2 font-medium">{tool.icon}{tool.name}
                <span className="ml-auto text-fg-grey-700">{selected ? t("使用中", "In use") : tool.time}</span>
              </span>
              <span className="block text-fg-grey-700">{tool.access}</span>
              <span className="block">{tool.activity}</span>
            </>;
            return <li key={tool.id} data-link-node={"tool-" + tool.id}
              className={cn("rounded-xl border", selected ? "border-fg-blue-400 bg-fg-blue-50" : "border-fg-grey-200 bg-background", (i === 0 || i === tools.length - 1) && "mr-4")}>
              {onSelectTool ? <button type="button" className="block w-full space-y-1 rounded-xl p-3 text-left hover:bg-fg-grey-50" disabled={disabledTools.includes(tool.id)} aria-pressed={selected} onClick={() => onSelectTool(tool.id)}>{body}</button>
                : <div className="space-y-1 p-3">{body}</div>}
              {onToggleTool && <button type="button" className="px-3 pb-2" aria-pressed={!disabledTools.includes(tool.id)} onClick={() => onToggleTool(tool.id)}>
                {disabledTools.includes(tool.id) ? t("启用", "Enable") : t("停用", "Disable")}</button>}
            </li>;
          })}
        </ul>
      </div>
    </div>
  </section>;
}

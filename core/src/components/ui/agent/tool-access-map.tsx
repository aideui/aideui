"use client";

import { useState, type ReactNode } from "react";
import { AgentLinks } from "./agent-links";
import { cn } from "../../../lib/utils";
import { pick, type AgentLocale } from "./agent-utils";

export type AccessCall = {
  id: string;
  label: string;
  input?: string;
  status: "running" | "success" | "failed";
  durationMs?: number;
  result?: string;
};

export type AccessTool = {
  id: string;
  name: string;
  icon?: ReactNode;
  allowed: boolean;
  calls: AccessCall[];
};

export type ToolAccessMapProps = {
  agents: { id: string; name: string; model: string; task: string; tools: AccessTool[] }[];
  onReplay?: (agentId: string, toolId: string, callId: string, input?: string) => void;
  locale?: AgentLocale;
  className?: string;
};

export function ToolAccessMap({ agents, onReplay, locale = "zh", className }: ToolAccessMapProps) {
  const [agentId, setAgent] = useState<string>();
  const [toolId, setTool] = useState<string>();
  const [edit, setEdit] = useState<{ key: string; value: string }>();
  const agent = agents.find(a => a.id === agentId) ?? agents[0];
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!agent) return null;
  const available = agent.tools.filter(tool => tool.allowed);
  const selected = available.find(tool => tool.id === toolId);
  const calls = available.flatMap(tool => tool.calls);
  const running = calls.filter(c => c.status === "running").length;
  const split = Math.ceil(agent.tools.length / 2);
  const edges = agent.tools.flatMap((tool, i) => {
    if (!tool.allowed) return [];
    const live = tool.calls.find(call => call.status === "running");
    const node = "tool-" + tool.id;
    return [{
      from: i < split ? node : "agent", to: i < split ? "agent" : node,
      active: selected ? selected.id === tool.id : live ? true : undefined,
      color: live ? "text-fg-blue" : tool.calls.at(-1)?.status === "failed" ? "text-fg-red" : "text-fg-grey-500",
      revision: live?.id,
    }];
  });
  const label = (call: AccessCall) => call.status === "running" ? t("运行中", "Running")
    : call.status === "failed" ? t("失败", "Failed") : t("成功", "Done");
  const column = (tools: AccessTool[]) => <div className="space-y-2">
    {tools.map(tool => {
      const recent = tool.calls.find(call => call.status === "running") ?? tool.calls.at(-1);
      return <button key={tool.id} type="button" data-link-node={"tool-" + tool.id}
        disabled={!tool.allowed} aria-pressed={selected?.id === tool.id}
        onClick={() => setTool(selected?.id === tool.id ? undefined : tool.id)}
        className="block w-full rounded-xl border border-fg-grey-200 bg-background p-3 text-left enabled:hover:bg-fg-grey-50 disabled:border-dashed disabled:text-fg-grey-600 aria-pressed:border-fg-blue">
        <span className="flex items-center gap-2 font-medium">{tool.icon}{tool.name}
          {tool.allowed && tool.calls.length > 0 && <span className="ml-auto text-xs text-fg-grey-700">{tool.calls.length}×</span>}
        </span>
        <span className={cn("mt-1 block text-xs text-fg-grey-700", tool.allowed && recent?.status === "failed" && "text-fg-red", tool.allowed && recent?.status === "running" && "text-fg-blue")}>
          {!tool.allowed ? t("无权限", "No access") : !recent ? t("未使用", "Not used yet") : label(recent)}
          {tool.allowed && recent?.durationMs != null && ` · ${recent.durationMs} ms`}
        </span>
      </button>;
    })}
  </div>;
  return <section className={cn("forge-surface-card w-full min-w-0 space-y-4 text-sm text-fg-black wrap-anywhere", className)}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h4 className="font-semibold">{t("工具权限", "Tool access")}</h4>
      <span role="status" className="text-xs text-fg-grey-700">{running} {t("运行中", "running")} · {available.length}/{agent.tools.length} {t("可用", "available")} · {calls.length} {t("次调用", "calls")}</span>
    </div>
    <div className="flex flex-wrap gap-1">{agents.map(a =>
      <button type="button" key={a.id} aria-pressed={agent === a} onClick={() => { setAgent(a.id); setTool(undefined); }}
        className="rounded-lg px-3 py-2 hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100 aria-pressed:font-medium">{a.name}</button>)}</div>
    <div className="overflow-x-auto">
      <div key={agent.id} className="relative grid min-w-[36rem] grid-cols-3 items-center gap-12">
        {column(agent.tools.slice(0, split))}
        <div data-link-node="agent" className="space-y-1 rounded-xl border border-fg-grey-200 bg-background p-3">
          <strong>{agent.name}</strong>
          <p className="text-xs text-fg-grey-700">{agent.model}</p>
          <p>{agent.task}</p>
        </div>
        {column(agent.tools.slice(split))}
        <AgentLinks horizontal edges={edges} />
      </div>
    </div>
    {selected && <aside className="space-y-2 rounded-xl border border-fg-grey-200 p-3">
      <h5 className="font-medium">{selected.name} · {t("调用记录", "Call history")}</h5>
      {!selected.calls.length && <p>{t("暂无调用", "No calls yet")}</p>}
      {selected.calls.map(call => {
        const key = JSON.stringify([agent.id, selected.id, call.id]);
        return <div key={key} className="flex flex-wrap items-center justify-between gap-2 border-t border-fg-grey-200 pt-2">
        <div><p>{call.label}</p><p className="text-xs text-fg-grey-700">{label(call)} {call.result}</p></div>
        {onReplay && call.input !== undefined && <button type="button" disabled={call.status === "running"}
          onClick={() => setEdit({ key, value: call.input ?? "" })}>{t("修改输入", "Edit input")}</button>}
        {edit?.key === key && onReplay && <form className="order-last flex w-full gap-2" onSubmit={e => {
          e.preventDefault();
          if (!edit.value.trim() || call.status === "running") return;
          onReplay(agent.id, selected.id, call.id, edit.value);
          setEdit(undefined);
        }}>
          <input className="min-w-0 flex-1 rounded border border-fg-grey-200 p-2" aria-label={t("输入", "Input")} value={edit.value}
            onChange={e => setEdit({ key, value: e.target.value })} />
          <button disabled={!edit.value.trim() || call.status === "running"}>{t("按修改重放", "Replay changes")}</button>
        </form>}
        {onReplay && <button type="button" disabled={call.status === "running"} onClick={() => { setEdit(undefined); onReplay(agent.id, selected.id, call.id); }}
          className="shrink-0 rounded-lg border border-fg-grey-200 px-3 py-2 disabled:opacity-50">{t("重放", "Replay")}</button>}
      </div>;
      })}
    </aside>}
  </section>;
}

"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowLeftLinear, CheckCircleLinear, CloseCircleLinear, RefreshLinear, WidgetLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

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
  context?: string;
  allowed: boolean;
  calls: AccessCall[];
};

export type ToolAccessMapProps = {
  agents: { id: string; name: string; model: string; task: string; tools: AccessTool[]; icon?: ReactNode; running?: boolean }[];
  initialAgentId?: string;
  onReplay?: (agentId: string, toolId: string, callId: string, input?: string) => void;
  locale?: AgentLocale;
  className?: string;
};

const duration = (ms: number) => ms < 1000 ? ms + "ms" : Number((ms / 1000).toFixed(1)) + "s";

// The SVG spans only the flexible gap between a 130px tool and the 200px center card.
// Anchor each branch at the midpoint of a 46px row plus its 12px gap.
function AccessWires({ tools, right }: { tools: AccessTool[]; right: boolean }) {
  const reduced = useReducedMotion();
  if (!tools.length) return null;
  const half = (tools.length - 1) * 29 + 23;
  return <svg aria-hidden viewBox={`0 0 110 ${half * 2}`} height={half * 2} preserveAspectRatio="none" fill="none"
    className={cn("pointer-events-none absolute top-1/2 w-[calc(50%-230px)] -translate-y-1/2 overflow-visible", right ? "right-[130px] -scale-x-100" : "left-[130px]")}>
    {tools.map((tool, i) => {
      const y = 23 + i * 58;
      const r = Math.sign(half - y) * 8;
      const d = r ? `M0 ${y}H47Q55 ${y} 55 ${y + r}V${half - r}Q55 ${half} 63 ${half}H110` : `M0 ${y}H110`;
      const live = tool.allowed && tool.calls.some(call => call.status === "running");
      return <g key={tool.id} stroke="currentColor">
        <path d={d} vectorEffect="non-scaling-stroke" pathLength="1" className="text-fg-grey-300 motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-300" strokeDasharray={tool.allowed ? undefined : "0.01 0.02"} />
        {tool.allowed && <path d={d} pathLength="1" strokeWidth="1.4" strokeDasharray="1 1" style={{ transitionDelay: i * 45 + "ms" }}
          className={cn("motion-safe:starting:[stroke-dashoffset:-1] motion-safe:[stroke-dashoffset:0] motion-safe:transition-[stroke-dashoffset,color] motion-safe:duration-[460ms,200ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0.24,1)]", live ? "text-fg-black" : "text-fg-grey-500")} />}
        {live && !reduced && [0.05, 0.1, 0.15].map((length, j) => <path key={j} d={d} pathLength="1" strokeWidth="2" className="text-fg-black" strokeLinecap="round" opacity={1 - j * 0.3} strokeDasharray={length + " 2"} strokeDashoffset="-1">
          <animate attributeName="stroke-dashoffset" values="-1;0.3" dur="1.3s" begin="0.46s" repeatCount="indefinite" />
        </path>)}
      </g>;
    })}
    <circle cx="110" cy={half} r="3" stroke="currentColor" className="fill-background text-fg-grey-500" />
  </svg>;
}

export function ToolAccessMap({ agents, initialAgentId, onReplay, locale = "zh", className }: ToolAccessMapProps) {
  const tabs = useId();
  const [agentId, setAgent] = useState(initialAgentId);
  const [toolId, setTool] = useState<string>();
  const [callId, setCall] = useState<string>();
  const [editing, setEditing] = useState<{ key: string; value: string }>();
  const trigger = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const restoreEdit = useRef(false);
  const edit = useRef<HTMLButtonElement>(null);
  const agent = agents.find(a => a.id === agentId) ?? agents[0];
  const available = agent?.tools.filter(tool => tool.allowed) ?? [];
  const selected = available.find(tool => tool.id === toolId);
  const current = selected?.calls.find(call => call.id === callId) ?? selected?.calls.at(-1);
  const selectedId = selected?.id;
  const key = JSON.stringify([agent?.id, selectedId, current?.id]);
  const draft = editing?.key === key ? editing.value : undefined;
  const setDraft = (value?: string) => setEditing(value === undefined ? undefined : { key, value });
  const t = (zh: string, en: string) => pick(locale, zh, en);
  useLayoutEffect(() => {
    if (selectedId !== undefined) back.current?.focus();
    else if (trigger.current) {
      trigger.current.focus();
      trigger.current = null;
    }
  }, [selectedId]);
  useLayoutEffect(() => {
    if (restoreEdit.current && draft === undefined) {
      restoreEdit.current = false;
      edit.current?.focus();
    }
  }, [draft]);
  if (!agent) return null;
  const calls = available.flatMap(tool => tool.calls);
  const running = calls.filter(c => c.status === "running").length;
  const split = Math.ceil(agent.tools.length / 2);
  const label = (call: AccessCall) => call.status === "running" ? t("运行中", "Running")
    : call.status === "failed" ? t("失败", "Failed") : t("成功", "Done");
  const close = () => { setTool(undefined); setCall(undefined); setDraft(undefined); };
  const cancelEdit = () => { restoreEdit.current = true; setDraft(undefined); };
  const column = (tools: AccessTool[], right = false) => <div className="space-y-3">
    {tools.map((tool, index) => {
      const recent = tool.allowed ? tool.calls.find(call => call.status === "running") ?? tool.calls.at(-1) : undefined;
      const status = !tool.allowed ? t("无权限", "No access") : !recent ? t("未使用", "Not used yet")
        : recent.status === "success" && recent.durationMs != null ? t("上次 ", "Last call ") + duration(recent.durationMs) : label(recent);
      return <button key={tool.id} type="button" data-link-node={"tool-" + tool.id}
        style={{ transitionDelay: `0ms, 0ms, ${140 + 45 * index}ms, ${140 + 45 * index}ms` }}
        disabled={!tool.allowed} aria-expanded={selected?.id === tool.id}
        aria-label={tool.name + " · " + status + (tool.allowed ? t(` · ${tool.calls.length} 次调用，查看调用记录`, ` · ${tool.calls.length} calls, open calls`) : "")}
        onClick={event => { trigger.current = event.currentTarget; setTool(tool.id); setCall(tool.calls.at(-1)?.id); }}
        className={cn("block h-[46px] w-full rounded-[9px] bg-background pr-2.5 pl-2 text-left text-xs leading-4 shadow-xs ring-1 ring-inset ring-fg-grey-200 motion-safe:starting:opacity-0 motion-safe:transition-[background-color,box-shadow,translate,opacity] motion-safe:duration-[320ms,320ms,440ms,440ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0.24,1)] enabled:cursor-pointer enabled:hover:bg-fg-grey-50 enabled:hover:ring-fg-grey-400 focus-visible:outline-offset-[-2px] disabled:bg-transparent disabled:text-fg-grey-700 disabled:shadow-none disabled:opacity-60",
          right ? "motion-safe:starting:translate-x-3.5" : "motion-safe:starting:-translate-x-3.5")}>
        <span className="flex items-center gap-1.5">
          <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded bg-background">{tool.icon ?? <WidgetLinear size={14} />}</span>
          <span title={tool.name} className={cn("truncate font-medium", labelTracking(tool.name))}>{tool.name}</span>
          {recent && <span className="ml-auto text-fg-grey-700 tabular-nums">{tool.calls.length}×</span>}
        </span>
        <span className={cn("mt-0.5 ml-[22px] block w-fit max-w-[calc(100%-22px)] truncate text-xs leading-[18px] text-fg-grey-700 motion-safe:transition-colors motion-safe:duration-[320ms]", recent?.status === "failed" && "text-fg-red", recent?.status === "running" && "rounded bg-fg-grey-100 px-1.5 text-fg-black")}>{status}</span>
      </button>;
    })}
  </div>;
  return <section className={cn("forge-surface-card @container w-full min-w-0 max-w-[680px] text-[13px] leading-5 text-fg-black [overflow-wrap:anywhere]", className)}
    onKeyDown={event => {
      if (!selected || event.keyCode === 229 || event.key !== "Escape" || event.nativeEvent.isComposing || event.repeat || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      if (draft !== undefined) cancelEdit();
      else close();
    }}>
    <header className="flex min-h-[30px] flex-wrap items-start justify-between gap-x-3 px-0.5 pb-2.5">
      <h4 className={cn("flex items-center gap-2 font-medium", labelTracking(t("工具权限", "Tool access")))}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden className="fill-current text-fg-grey-700">
          <path d="M2 8h12M8 3v10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".45" />
          <rect x="5.2" y="5.2" width="5.6" height="5.6" rx="1.6" /><circle cx="2.2" cy="8" r="1.4" /><circle cx="13.8" cy="8" r="1.4" />
        </svg>{t("工具权限", "Tool access")}
      </h4>
      <span role="status" className="flex flex-wrap items-center gap-x-2 text-xs leading-[18px] text-fg-grey-700 tabular-nums">
        {!!running && <span className="inline-flex items-center gap-1 rounded bg-fg-grey-100 px-1.5 text-fg-black">
          <RefreshLinear size={10} className="motion-safe:animate-[spin_900ms_linear_infinite]" />{running} {t("运行中", "running")}
        </span>}
        {available.length}/{agent.tools.length} {t("可用", "tools")} · {calls.length} {t("次调用", "calls")}
      </span>
    </header>
    <div role="tablist" aria-label={t("选择助手", "Choose an agent")} className="flex min-h-[33px] flex-wrap gap-1.5 px-px pt-px pb-1">
      {agents.map((a, i) => <button type="button" role="tab" key={a.id} id={tabs + "-tab-" + i}
        aria-selected={agent === a} aria-controls={tabs + "-panel"} tabIndex={agent === a ? 0 : -1}
        onClick={() => { trigger.current = null; setAgent(a.id); close(); }}
        onKeyDown={event => {
          if (event.nativeEvent.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
          const next = event.key === "ArrowRight" ? (i + 1) % agents.length : event.key === "ArrowLeft" ? (i + agents.length - 1) % agents.length
            : event.key === "Home" ? 0 : event.key === "End" ? agents.length - 1 : -1;
          if (next < 0) return;
          event.preventDefault();
          trigger.current = null;
          setAgent(agents[next].id);
          close();
          event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
        }}
        className="inline-flex h-7 min-w-0 cursor-pointer items-center gap-1.5 rounded-[7px] bg-fg-grey-100 pr-2.5 pl-[5px] text-xs leading-[18px] text-fg-grey-700 hover:text-fg-black aria-selected:bg-background aria-selected:font-medium aria-selected:text-fg-black aria-selected:shadow-xs aria-selected:ring-1 aria-selected:ring-inset aria-selected:ring-fg-grey-200 motion-safe:transition-[color,background-color,box-shadow] motion-safe:duration-[160ms]">
        <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-[5px] bg-background">{a.icon ?? <WidgetLinear size={15} />}</span>
        <span title={a.name} className={cn("truncate", labelTracking(a.name))}>{a.name}</span>
      </button>)}
    </div>
    <div role="tabpanel" id={tabs + "-panel"} aria-labelledby={tabs + "-tab-" + agents.indexOf(agent)}>
      <div hidden={!!selected} className="overflow-x-auto" role="region" aria-label={t("工具权限图", "Tool access map")}>
        <div key={agent.id} className="relative grid min-w-max grid-cols-[130px_200px_130px] items-center justify-between gap-x-10 py-[14px]">
          {column(agent.tools.slice(0, split))}
          <div data-link-node="agent" className="relative min-h-[87px] rounded-[10px] bg-background px-2.5 py-1.5 shadow-sm ring-1 ring-inset ring-fg-grey-200 motion-safe:starting:scale-[0.96] motion-safe:starting:opacity-0 motion-safe:transition-[opacity,scale] motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.32,0.72,0.24,1)]">
            <div className="motion-safe:starting:translate-y-2.5 motion-safe:starting:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-[340ms] motion-safe:ease-[cubic-bezier(0.32,0.72,0.24,1)]">
              <div className="flex items-start gap-2 leading-4">
                <span aria-hidden className="grid size-[22px] shrink-0 place-items-center self-center rounded-md bg-fg-grey-50">{agent.icon ?? <WidgetLinear size={16} />}</span>
                <div className="min-w-0"><strong className={cn("block truncate font-medium", labelTracking(agent.name))}>{agent.name}</strong>
                  <p title={agent.model} className="mt-0.5 truncate text-xs leading-[18px] text-fg-grey-700">{agent.model}</p>
                </div>
                {(agent.running || running > 0) && <span className="ml-auto flex shrink-0 items-center gap-1 rounded bg-fg-grey-100 px-1.5 text-xs leading-[18px]">
                  <RefreshLinear size={10} className="motion-safe:animate-[spin_900ms_linear_infinite]" />{t("运行中", "Running")}
                </span>}
              </div>
              <p className="mt-0.5 text-xs leading-[18px] text-fg-grey-800">{agent.task}</p>
            </div>
          </div>
          {column(agent.tools.slice(split), true)}
          <AccessWires tools={agent.tools.slice(0, split)} right={false} />
          <AccessWires tools={agent.tools.slice(split)} right />
        </div>
      </div>
      {selected && <div className="min-h-[306px] rounded-xl bg-background p-3 shadow-sm ring-1 ring-inset ring-fg-grey-200 motion-safe:animate-[forge-fade-up_200ms_ease-out]">
        <header className="flex flex-wrap items-center gap-2">
          <button ref={back} type="button" className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100"
            aria-label={t("返回权限图", "Back to tool map")} onClick={close}><AltArrowLeftLinear size={16} /></button>
          {selected.icon}<h5 className={cn("font-medium", labelTracking(selected.name))}>{selected.name}</h5>
          <span className="text-fg-grey-700">{selected.context}</span>
          <span className="ml-auto shrink-0 text-fg-grey-700">{selected.calls.length} {t("次调用", "calls")}</span>
        </header>
        {!current ? <p className="p-6 text-center text-fg-grey-700">{t("暂无调用", "No calls yet")}</p> :
          <div className="mt-2 grid gap-3 @min-[520px]:grid-cols-[44%_1fr]">
            <div role="group" aria-label={t("调用记录", "Call history")} className="max-h-60 overflow-y-auto">
              {selected.calls.slice().reverse().map(call => <button key={call.id} type="button" aria-pressed={call.id === current.id}
                className="flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left hover:bg-fg-grey-50 focus-visible:outline-offset-[-2px] aria-pressed:bg-fg-grey-100"
                onClick={() => { setCall(call.id); setDraft(undefined); }}>
                <span className={cn("shrink-0", call.status === "failed" && "text-fg-red")}>
                  <span className="sr-only">{label(call)}</span>
                  {call.status === "failed" ? <CloseCircleLinear size={14} /> : call.status === "running" ? <RefreshLinear size={14} className="motion-safe:animate-spin" /> : <CheckCircleLinear size={14} />}
                </span>
                <span className="truncate font-mono">{call.label}</span>
                {call.durationMs != null && <span className="ml-auto shrink-0 tabular-nums text-fg-grey-700">{duration(call.durationMs)}</span>}
              </button>)}
            </div>
            <aside aria-label={current.label} className="flex min-h-60 min-w-0 flex-col gap-2">
              <p className="text-fg-grey-700">{t("输入", "Input")}</p>
              {draft !== undefined && onReplay ? <form className="space-y-2" onSubmit={event => {
                event.preventDefault();
                if (!draft.trim() || current.status === "running") return;
                onReplay(agent.id, selected.id, current.id, draft);
                cancelEdit();
              }}>
                <input autoFocus className="w-full min-w-0 rounded-md border border-fg-grey-200 bg-background p-2 font-mono" aria-label={t("输入", "Input")} value={draft} onChange={e => setDraft(e.target.value)} />
                <button className="cursor-pointer rounded-md bg-foreground px-3 py-1.5 text-background disabled:opacity-50" disabled={!draft.trim() || current.status === "running"}>{t("按修改重放", "Replay changes")}</button>
                <button type="button" className="ml-2 cursor-pointer p-1" onClick={cancelEdit}>{t("取消", "Cancel")}</button>
              </form> : <pre className="rounded-md bg-fg-grey-50 p-2 whitespace-pre-wrap">{current.input ?? "—"}</pre>}
              <p className="text-fg-grey-700">{t("输出", "Output")}</p>
              <p role="status" className={cn("rounded-md bg-fg-grey-50 p-2 whitespace-pre-wrap", current.status === "failed" && "text-fg-red")}>
                {current.result ?? label(current)}
              </p>
              {onReplay && draft === undefined && <div className="mt-auto flex flex-wrap justify-end gap-2">
                {current.input !== undefined && <button type="button" ref={edit} disabled={current.status === "running"} className="cursor-pointer rounded-md border border-fg-grey-200 px-3 py-1.5 disabled:opacity-50"
                  onClick={() => setDraft(current.input)}>{t("修改输入", "Edit input")}</button>}
                <button type="button" disabled={current.status === "running"} onClick={() => { setDraft(undefined); onReplay(agent.id, selected.id, current.id); }}
                  className="cursor-pointer rounded-md bg-foreground px-3 py-1.5 font-medium text-background disabled:opacity-50">{t("重放", "Replay")}</button>
              </div>}
            </aside>
          </div>}
      </div>}
    </div>
  </section>;
}

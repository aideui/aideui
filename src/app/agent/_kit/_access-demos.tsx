"use client";

import { useEffect, useRef, useState } from "react";
import { ModelMark } from "./_model-mark";
import { useReplay } from "./_use-replay";
import { ToolAccessMap, Tree, WorkflowRunTimeline, type AccessCall, type ToolAccessMapProps, type TreeNode, type WorkflowPhase, type WorkflowTrack } from "@aideui/core";
import { BoxLinear, ChatRoundLineLinear, CodeLinear, CommandLinear, DocumentTextLinear,
  FolderLinear, FolderOpenLinear, GalleryLinear, MagniferLinear, PenLinear, UsersGroupRoundedLinear, WalletLinear } from "@aideui/core/icons";

const catalog = ["代码仓库", "终端", "支付服务", "设计稿", "数据库", "网页搜索", "知识库", "团队消息", "客户系统"];
const operations = ["拉取分支", "运行检查", "读取价格", "获取设计稿", "读取方案", "检索文档", "查询规范", "读取消息", "查询客户"];
const toolIcons = [CodeLinear, CommandLinear, WalletLinear, PenLinear, BoxLinear, MagniferLinear, DocumentTextLinear, ChatRoundLineLinear, UsersGroupRoundedLinear];
const initial: ToolAccessMapProps["agents"] = ([
  { name: "调研助手", task: "整理本季市场反馈", access: [4, 5, 6, 8], logo: 0 },
  { name: "开发助手", task: "搭建价格页面，接入结算流程并检查支付状态。", access: [0, 1, 2, 3, 4, 5], logo: 1 },
  { name: "写作助手", task: "撰写发布说明", access: [0, 3, 5, 6, 7], logo: 0 },
  { name: "分析助手", task: "核对本月转化率", access: [2, 4, 8], logo: 2 },
]).map(({ name, task, access, logo }, a) => ({
  id: String(a), name, task, icon: <ModelMark index={logo} monochrome />, running: a === 1,
  model: ["Opus 5.5", "GPT-6 Sol", "Opus 5.5", "Gemini Pro"][a],
  tools: catalog.map((tool, i) => {
    const position = access.indexOf(i);
    const ToolIcon = toolIcons[i];
    const calls: AccessCall[] = [];
    if (position >= 0 && position < access.length - 1) {
      calls.push({ id: "first", label: operations[i], status: "success", durationMs: [450, 620, 730, 1200, 280][i] ?? 350, result: "已返回数据" });
      if (position === 0) calls.push({ id: "second", label: i === 0 ? "读取变更" : "刷新数据", status: "success", durationMs: 520, result: "已更新" });
      if (a === 1 && i === 1) {
        calls[0] = { ...calls[0], status: "failed", result: "检查超时，请重试" };
        calls.push({ id: "retry", label: "重试检查", status: "success", durationMs: 10000, result: "检查通过" });
      }
      if (a === 0 && position === 1) calls.push({ id: "live", label: "检查最新版本", status: "running" });
    }
    return { id: String(i), name: tool, icon: <ToolIcon size={14} />, context: i === 0 ? "shop/web" : undefined,
      allowed: position >= 0, calls: calls.map(c => ({ ...c, input: JSON.stringify({ action: c.label, task }) })) };
  }),
}));

const sequence = [
  { tool: "0", label: "提交结算页面", durationMs: 5200, result: "已提交 3 个文件" },
  { tool: "1", label: "重新运行检查", durationMs: 10000, result: "全部检查通过" },
  { tool: "5", label: "核对支付接口", durationMs: 730, result: "找到接口文档" },
  { tool: "0", label: "创建合并请求", durationMs: 1200, result: "已创建合并请求" },
];

export function ToolAccessMapDemo({ preview = false }: { preview?: boolean } = {}) {
  const [changes, setChanges] = useState<Record<string, Partial<AccessCall>>>({});
  const pending = useRef(new Set<number>());
  const { frame: step, controls, pause } = useReplay(sequence.length * 2, 1800, preview ? sequence.length * 2 : 0, reset);
  const frame = preview ? 0 : step;
  useEffect(() => {
    const timers = pending.current;
    return () => timers.forEach(id => window.clearTimeout(id));
  }, []);
  function reset() {
    pending.current.forEach(id => window.clearTimeout(id));
    pending.current.clear();
    setChanges({});
  }
  const agents = initial.map(agent => ({
    ...agent,
    running: agent.running && frame < sequence.length * 2,
    tools: agent.tools.map(tool => {
      const calls = [...tool.calls];
      if (agent.id === "1") sequence.forEach((step, i) => {
        if (step.tool !== tool.id || frame <= i * 2) return;
        const done = frame > i * 2 + 1;
        calls.push({
          id: "step-" + i, label: step.label, input: JSON.stringify({ action: step.label, task: agent.task }),
          status: done ? "success" : "running", durationMs: done ? step.durationMs : undefined,
          result: done ? step.result : undefined,
        });
      });
      return { ...tool, calls: calls.map(call => ({ ...call, ...changes[[agent.id, tool.id, call.id].join("/")] })) };
    }),
  }));
  function replay(agentId: string, toolId: string, callId: string, edited?: string) {
    const key = [agentId, toolId, callId].join("/");
    const original = agents.find(a => a.id === agentId)?.tools.find(t => t.id === toolId)?.calls.find(c => c.id === callId)?.input;
    const input = edited ?? original;
    const replace = (change: Partial<AccessCall>) => setChanges(old => ({ ...old, [key]: { input, ...change } }));
    replace({ status: "running", durationMs: undefined, result: "正在重放…" });
    const timer = window.setTimeout(() => {
      pending.current.delete(timer);
      replace({ status: "success", durationMs: 1200, result: "重放成功 · " + input });
    }, 1200);
    pending.current.add(timer);
  }
  return <div inert={preview} className="w-full min-w-0 max-w-[680px] inert:[&_*]:animate-none inert:[&_*]:transition-none">
    <div onClickCapture={() => pause(true)} onFocusCapture={() => pause(true)}>
      <ToolAccessMap initialAgentId="1" agents={agents} onReplay={replay} />
    </div>
    {!preview && controls}
  </div>;
}

function WorkspaceFile({ name }: { name: string }) {
  if (/\.(png|svg)$/.test(name)) return <GalleryLinear size={16} />;
  const csv = name.endsWith(".csv");
  const pdf = name.endsWith(".pdf");
  const yaml = name.endsWith(".yaml");
  return <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
    {csv || pdf || yaml ? <>
      <path d="M3 9V4q0-2.5 2.5-2.5H9L13 5.5V9M9 2v2q0 1.5 1.5 1.5H13" />
      {csv ? <path d="M5 11c0-1-2.5-1-2.5.5V13c0 1.5 2.5 1.5 2.5.5m4-2.5c0-1.2-2.5-1.2-2.5.1 0 1.4 2.5.7 2.5 2.1 0 1.3-2.5 1.3-2.5 0m4-3.1 1.5 4 1.5-4" /> :
        pdf ? <path d="M2.5 14v-4H4a1.1 1.1 0 0 1 0 2.2H2.5M6.5 10v4h1c2 0 2-4 0-4zM11 14v-4h2.5M11 12h2" /> :
          <path d="M5 10 3 12l2 2m6-4 2 2-2 2m-2-4-2 4" />}
    </> : <path d="M13 8V4q0-2.5-2.5-2.5h-5Q3 1.5 3 4v8q0 2.5 2.5 2.5H8L13 9H9.5Q8 9 8 10.5V14M5.5 5h5m-5 2.5H8" />}
  </svg>;
}

function file(id: string, meta?: string): TreeNode {
  return { id, label: id.split("/").at(-1), icon: <WorkspaceFile name={id} />, meta };
}
function folder(id: string, children: TreeNode[], meta?: string): TreeNode {
  return { id, label: id.split("/").at(-1), icon: <FolderLinear size={16} />, expandedIcon: <FolderOpenLinear size={16} />, children, meta };
}
const nodes = [
  folder("prompts", ["system.md", "tools.md", "style-guide.md"].map(name => file("prompts/" + name)), "3"),
  folder("runs", [
    folder("runs/run-418", [file("runs/run-418/report.md", "12 KB"), file("runs/run-418/sources.csv", "48 行"),
      folder("runs/run-418/charts", [file("runs/run-418/charts/revenue-by-region.png")])], "今天"),
    folder("runs/run-417", [file("runs/run-417/report.md", "9 KB")], "昨天"),
    { ...folder("runs/run-409", [file("runs/run-409/notes.md")]), label: "run-409 · 已归档", disabled: true },
  ]),
  { ...folder("memory", []), emptyContent: "空目录" },
  folder("knowledge", [file("knowledge/pricing-2026-competitor-analysis-final-v3-reviewed.pdf", "2.4 MB")]),
  file("agent.yaml"), file("README.md"),
];

const reportPath = "runs/run-418/report.md";
const reportFolders = ["runs", "runs/run-418"];

export function WorkspaceTreePreview() {
  return <WorkspaceTreeScene preview />;
}

export function WorkspaceTreeDemo({ preview = false }: { preview?: boolean } = {}) {
  return <WorkspaceTreeScene preview={preview} />;
}

function WorkspaceTreeScene({ preview }: { preview: boolean }) {
  const [selected, setSelected] = useState<string | null>(preview ? reportPath : null);
  const [expanded, setExpanded] = useState<string[]>(preview ? reportFolders : []);
  const panel = useRef<HTMLDivElement>(null);
  const interrupted = useRef(false);
  const stop = () => { interrupted.current = true; };
  useEffect(() => {
    if (preview) return;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches || panel.current?.closest("[inert]");
    const timer = window.setTimeout(() => {
      if (interrupted.current) return;
      setExpanded(reportFolders);
      setSelected(reportPath);
    }, instant ? 0 : 220);
    return () => window.clearTimeout(timer);
  }, [preview]);
  const path = selected?.split("/").join(" / ");
  return <div ref={panel} inert={preview || undefined} className="w-full min-w-0 max-w-[360px] rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-inset ring-foreground/[.08]"
    onPointerDownCapture={stop} onFocusCapture={stop} onKeyDownCapture={stop} onWheelCapture={stop}>
    <div className="flex h-11 min-w-0 items-baseline gap-2 px-3.5 pt-3">
      <h4 className="shrink-0 font-medium tracking-[0.04em]">工作区</h4>
      <span className="truncate text-xs leading-[18px] text-foreground/50">research-agent</span>
    </div>
    <div className="h-[300px] overflow-auto px-1.5 pt-0.5 pb-1.5">
      <Tree nodes={nodes} ariaLabel="工作区文件" guides size="sm" motion={preview ? "none" : "auto"} selectedId={selected}
        expandedIds={expanded} onExpandedChange={setExpanded}
        onSelect={(id, node) => {
          setSelected(id);
          if (node.children) setExpanded(prev => prev.includes(id) ? prev.filter(key => key !== id) : [...prev, id]);
        }} />
    </div>
    <p role="status" title={path} className="flex h-9 items-center border-t border-foreground/[.06] px-3.5 text-xs leading-[18px] text-foreground/55">
      <span dir="ltr" className="truncate">{path ?? "选择文件"}</span>
    </p>
  </div>;
}

const start = Date.UTC(2026, 11, 14);
const at = (hours: number) => start + hours * 3600000;
const phase = (kind: WorkflowPhase["kind"], label: string, from: number, to: number, needsReview = false): WorkflowPhase =>
  ({ id: kind, kind, label, start: at(from), end: at(to), needsReview });
const snapshotHour = 47 + 18 / 60;

function timelineTracks(hours: number, approved: Record<string, number> = {}): WorkflowTrack[] {
  const tracks: WorkflowTrack[] = [
    { id: "1281", title: "#1281 北岸设计", phases: [
      phase("agent", "准备邮件", 2, 3.2), phase("approval", "审批", 3.2, 9),
      phase("send", "发送", 9, 9.6), phase("waiting", "等待回复", 9.6, Math.min(hours, 38)),
      ...(hours > 38 ? [phase("crm", "更新资料", 38, Math.min(hours, 39.5))] : []),
    ] },
    { id: "1282", title: "#1282 恒星实验室", phases: [
      phase("agent", "整理报价", 14, 15.4), phase("approval", "审批", 15.4, 21),
      { ...phase("send", "发送失败", 21, 22.2), id: "first-send", failed: true },
      phase("send", "重新发送", 22.2, 23), phase("waiting", "等待回复", 23, Math.min(hours, 69.5)),
      ...(hours > 69.5 ? [phase("crm", "更新资料", 69.5, Math.min(hours, 71.5))] : []),
    ] },
  ];
  function addDraft(id: string, title: string, from: number, lookupEnd: number, reviewAt: number, plannedEnd: number) {
    if (hours <= from) return;
    const accepted = approved[id];
    const phases = [
      phase("lookup", "查询联系人", from, lookupEnd),
      phase("agent", "起草回访", lookupEnd, reviewAt),
      phase("approval", accepted ? "回访邮件已通过" : "审批", reviewAt, accepted ?? hours, !accepted),
    ];
    if (accepted) phases.push(phase("send", "模拟发送", accepted, accepted + .6), phase("waiting", "等待回复", accepted + .6, hours));
    tracks.push({ id, title, plannedEnd: at(plannedEnd), phases: phases
      .map(item => ({ ...item, end: Math.min(at(hours), item.end) }))
      .filter(item => item.end > item.start) });
  }
  addDraft("1283", "#1283 远航物流", 29.5, 30.4, 31.8, 88);
  addDraft("1284", "#1284 环宇供应", 46, 46.6, 47.2, 92);
  tracks.push({ id: "next", title: "下批 12 条线索", upcoming: true, phases: [
    phase("lookup", "获取线索", 82, 83), phase("agent", "撰写草稿", 83, 85), phase("approval", "审批", 85, 90),
  ] });
  return tracks;
}

export function WorkflowRunTimelinePreview() {
  return <WorkflowRunTimeline tracks={timelineTracks(snapshotHour)} start={start} end={at(96)} now={at(snapshotHour)} motion="none" />;
}

export function WorkflowRunTimelineDemo({ preview = false }: { preview?: boolean } = {}) {
  return preview ? <WorkflowRunTimelinePreview /> : <TimelineReplay />;
}

function TimelineReplay() {
  const [review, setReview] = useState("");
  const [approved, approve] = useState<Record<string, number>>({});
  const [round, setRound] = useState(0);
  const { frame, controls, pause, held, finished } = useReplay(160, 200, 56, () => {
    setReview("");
    approve({});
    setRound(value => value + 1);
  });
  const hours = snapshotHour + (frame - 56) / 4;
  return <div className="w-full min-w-0 max-w-[756px]" onKeyDownCapture={event => { if (event.key === "Escape") setReview(""); }}
    onClickCapture={event => { if (review && event.target instanceof Element && event.target.closest("section button")) setReview(""); }}>
    <WorkflowRunTimeline key={round} tracks={timelineTracks(hours, approved)} start={start} end={at(96)} now={at(hours)}
      motion={held || finished ? "none" : "auto"} onReview={id => { pause(true); setReview(id); }} />
    {review && <aside aria-label="待审批草稿" className="mt-3 space-y-2 rounded-[10px] border border-fg-grey-200 p-3 text-[13px] leading-5 text-fg-black">
      <strong className="font-medium">#{review} · 待审批草稿</strong>
      <p>{review === "1283" ? "您好，上次沟通的运输方案是否满足本月的配送安排？如需调整，我可以补充一份分区报价。" :
        "您好，想确认下一批物料的供货时间。方便的话，请回复预计交付日期。"}</p>
      <div className="flex items-center gap-3">
        <button type="button" className="cursor-pointer rounded-md bg-foreground px-3 py-1.5 font-medium tracking-[0.04em] text-background"
          onClick={() => { approve(previous => ({ ...previous, [review]: hours })); setReview(""); }}>模拟通过审批</button>
        <button type="button" className="cursor-pointer font-medium tracking-[0.04em]" onClick={() => setReview("")}>关闭预览</button>
      </div>
    </aside>}
    {Object.keys(approved).length > 0 && <p role="status" className="mt-2 text-xs leading-[18px] text-fg-grey-700">
      {Object.keys(approved).map(id => "#" + id).join("、")} 回访草稿已通过模拟审批，未发送邮件。
    </p>}
    {controls}
  </div>;
}

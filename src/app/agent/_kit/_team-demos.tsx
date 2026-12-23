"use client";

import { ChatRoundLineLinear, CodeLinear, DocumentTextLinear, FolderOpenLinear, ListCheckLinear, RefreshLinear, StarsLinear } from "@aideui/core/icons";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import {
  AgentActivityLog, AgentBoard, AgentCrew, type AgentLogEntry,
  type AgentBoardProject, type CrewProject, type CrewMember,
} from "@aideui/core";

const activity: AgentLogEntry[] = [
  { id: "brief", phase: "准备", lane: 0, agent: "项目助手", text: "读取需求", chip: { icon: <ChatRoundLineLinear size={13} />, label: "发布计划", href: "#launch-brief" }, time: "09:12" },
  { id: "design", lane: 0, agent: "项目助手", text: "调取设计稿", chip: { label: "定价页 / 桌面", icon: <FolderOpenLinear size={13} /> }, time: "09:13" },
  { id: "plan", lane: 0, agent: "项目助手", text: "分配计费检查和文案校对", time: "09:14" },
  { id: "pricing", phase: "并行核对", lane: 1, agent: "计费助手", text: "核对年度价格", chip: { label: "团队版", icon: <ListCheckLinear size={13} /> }, time: "09:15" },
  { id: "copy", parents: ["plan"], lane: 2, agent: "文案助手", text: "补全免费版使用说明", chip: { label: "定价文案", icon: <DocumentTextLinear size={13} /> }, time: "09:15" },
  { id: "table", parents: ["plan"], lane: 0, agent: "项目助手", text: "新增价格表", chip: { label: "PricingTable.tsx", icon: <CodeLinear size={13} /> }, result: "+184", time: "09:17" },
  { id: "code", parents: ["pricing"], lane: 1, agent: "计费助手", text: "在结算时按年费折扣重新计算应付金额", chip: { label: "checkout.ts", icon: <CodeLinear size={13} /> }, result: "+62 −8", time: "09:18" },
  { id: "note", parents: ["copy"], lane: 2, agent: "文案助手", text: "留下备注", quote: "按上周的讨论保留免费版入口，并在年付选项旁标明折后价格和节省金额。", time: "09:19" },
  { id: "merge", parents: ["table", "code", "note"], lane: 0, agent: "项目助手", text: "将修改合并到", chip: { label: "PR #482" }, time: "09:20" },
  { id: "test", phase: "测试", lane: 0, agent: "项目助手", text: "运行测试", status: "failed", result: "4 / 12 项", time: "09:21" },
  { id: "fix", lane: 0, agent: "项目助手", text: "修复货币格式", chip: { label: "format.ts", icon: <CodeLinear size={13} /> }, result: "+6 −2", time: "09:22" },
  { id: "retry", lane: 0, agent: "项目助手", text: "重新运行测试", status: "done", result: "12 项测试通过", time: "09:23" },
  { id: "ask", phase: "交付", lane: 0, agent: "项目助手", text: "请求分享预览稿", chip: { label: "pricing-v2", icon: <CodeLinear size={13} /> }, quote: "12 项测试全部通过，修改已合并。现在可以把修订稿交给设计师预览吗？", decision: "pending", time: "09:24" },
];

export function AgentActivityLogPreview() {
  return <div inert className="w-full max-w-[560px]"><AgentActivityLog motion="none" title="更新定价页" entries={activity.slice(0, 7)} /></div>;
}

// Test, fix and rerun each spend one second in progress before reporting a result.
const activityFrames = activity.flatMap((entry, i) => ["test", "fix", "retry"].includes(entry.id)
  ? [{ length: i + 1, working: true }, { length: i + 1, working: false }]
  : [{ length: i + 1, working: false }]);

export function AgentActivityLogDemo() {
  const [frame, setFrame] = useState(4);
  const { length, working } = activityFrames[frame];
  const [decision, setDecision] = useState<AgentLogEntry["decision"]>("pending");
  const [shared, setShared] = useState(false);
  useEffect(() => {
    if (length === activity.length && decision !== "approved") return;
    const timer = setTimeout(() => {
      if (decision === "approved") setShared(true);
      else setFrame(frame + 1);
    }, activity[length - 1].id === "note" ? 160 : 1000);
    return () => clearTimeout(timer);
  }, [frame, length, decision]);
  const entries = activity.slice(0, length).map(entry => entry.decision ? { ...entry, decision } : entry);
  if (working) entries[length - 1] = { ...entries[length - 1], status: "running", result: undefined };
  if (shared) entries.push({ id: "shared", agent: "项目助手", text: "预览稿已就绪", time: "09:25", lane: 0 });
  return (
    <div className="w-full max-w-[560px] sm:mt-12">
      <AgentActivityLog title="更新定价页" entries={entries} streaming={working}
        action={length === activity.length && <button type="button" className="-my-1 cursor-pointer rounded p-1 hover:bg-fg-grey-100 focus-visible:outline-2 motion-safe:transition-colors motion-safe:duration-150" aria-label="重播日志" onClick={event => {
          event.currentTarget.closest("section")?.querySelector<HTMLElement>('[role="region"]')?.focus({ preventScroll: true });
          setShared(false);
          setDecision("pending");
          setFrame(0);
        }}><RefreshLinear size={16} /></button>}
        onDecision={(_, choice) => setDecision(choice)} />
      <p id="launch-brief" className="hidden pt-2 text-xs text-fg-grey-700 target:block">发布计划 · 核对年费与免费额度，仅在本地演示。</p>
    </div>
  );
}

const agents = [
  { id: "support", title: "客服助手", icon: <StarsLinear size={20} />, subtitle: "2 条更新" },
  { id: "writer", title: "文案助手", icon: <DocumentTextLinear size={20} />, subtitle: "1 条更新" },
  { id: "engineer", title: "开发助手", icon: <CodeLinear size={20} />, subtitle: "1 条更新" },
  { id: "designer", title: "设计助手", icon: <FolderOpenLinear size={20} />, subtitle: "2 条更新" },
];
const projects: AgentBoardProject[] = [
  { id: "inbox", title: "退款咨询", subtitle: "服务台", icon: <ChatRoundLineLinear size={20} />, activity: ["support"], agentIds: ["support", "engineer"], outputIds: ["drafts", "checks"], update: "整理六条退款问题的回复草稿。" },
  { id: "billing", title: "计费接口", subtitle: "支付服务", icon: <CodeLinear size={20} />, activity: ["engineer","support"], agentIds: ["support", "engineer"], outputIds: ["checks"], needsReview: true, update: "已调整年度订阅续费规则，等待确认。" },
  { id: "guide", title: "入门指南", subtitle: "帮助中心", icon: <ListCheckLinear size={20} />, activity: ["writer","designer"], agentIds: ["writer", "designer"], outputIds: ["docs", "tokens"], update: "更新团队邀请步骤，增加权限说明。" },
  { id: "design", title: "设计系统", subtitle: "组件库", icon: <FolderOpenLinear size={20} />, activity: ["designer"], agentIds: ["engineer","designer"], outputIds: ["tokens","checks"], update: "补齐按钮组件的状态与配色说明。" },
];
const outputs = [
  { id: "drafts", title: "回复草稿", subtitle: "6 条 · 待发送" },
  { id: "checks", title: "回归记录", subtitle: "12 项 · 全部通过" },
  { id: "docs", title: "帮助文档", subtitle: "2 页 · 已更新" },
  { id: "tokens", title: "样式文档", subtitle: "2 页 · 已更新" },
];

export function AgentBoardPreview() {
  return <div inert className="w-full max-w-[772px]"><AgentBoard motion="none" agents={agents} projects={projects} outputs={outputs} /></div>;
}

const boardEvents = [
  { project: "inbox", author: "support", text: "补充两条退货运费说明。", output: "drafts", subtitle: "8 条 · 待发送" },
  { project: "guide", author: "writer", text: "新增管理员邀请成员的示例。", output: "docs", subtitle: "3 页 · 已更新" },
  { project: "design", author: "designer", text: "整理禁用与加载状态的示例。", output: "tokens", subtitle: "3 页 · 已更新" },
  { project: "inbox", author: "support", text: "两条退款回复已通过复核。", output: "drafts", subtitle: "6 条待审 · 2 条通过" },
  { project: "guide", author: "designer", text: "更新成员权限设置的截图。", output: "docs", subtitle: "4 页 · 已更新" },
];

export function AgentBoardDemo() {
  const root = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();
  const [review, setReview] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [selected, select] = useState<{ kind: "agent" | "project" | "output"; id: string }>();
  const [events, record] = useState<(typeof boardEvents[number] & { manual?: boolean })[]>([]);
  const step = events.filter(entry => !entry.manual).length;
  const [manualPause, pause] = useState<boolean>();
  const paused = manualPause ?? !!reduced;
  const revision = events.filter(entry => entry.manual).length;
  const finished = step === boardEvents.length;
  useEffect(() => {
    if (paused || finished || review || selected) return;
    const timer = window.setTimeout(() => record(list => [...list, boardEvents[step]]), 3000);
    return () => window.clearTimeout(timer);
  }, [paused, finished, step, review, selected]);
  const history = confirmed ? [...events, { project: "billing", author: "engineer", text: "已确认年度续费规则，回归记录已归档。", output: "checks", subtitle: "12 项 · 已归档" }] : events;
  const data = projects.map(project => {
    const updates = history.filter(entry => entry.project === project.id);
    const latest = updates.at(-1);
    if (!latest) return project;
    const activity = [...(project.activity ?? []), ...updates.map(entry => entry.author)];
    return { ...project, revision: updates.length, updateCount: activity.length,
      needsReview: false, update: latest.text, activity: activity.slice(-14) };
  });
  const contributors = agents.map(agent => {
    const count = projects.reduce((n, project) => n + (project.activity?.filter(author => author === agent.id).length ?? 0), 0);
    const added = history.filter(entry => entry.author === agent.id).length;
    return { ...agent, subtitle: (count + added) + " 条更新" };
  });
  const results = outputs.map(item => {
    const update = history.filter(event => event.output === item.id).at(-1);
    return update ? { ...item, subtitle: update.subtitle } : item;
  });
  const item = selected && { agent: contributors, project: data, output: results }[selected.kind].find(row => row.id === selected.id);
  const routes = selected && data.filter(row => selected.kind === "project" ? row.id === selected.id
    : selected.kind === "agent" ? row.agentIds.includes(selected.id) : row.outputIds.includes(selected.id));
  useEffect(() => {
    if (review || selected) back.current?.focus({ preventScroll: true });
  }, [review, selected]);
  function closePanel(confirmed = false) {
    const target = review && !confirmed ? "[data-board-review]" : "[data-board-card]";
    const owner = review ? "project/billing" : selected && selected.kind + "/" + selected.id;
    root.current?.querySelector<HTMLElement>('[data-link-node="' + owner + '"] ' + target)?.focus();
    setReview(false);
    select(undefined);
  }
  const button = "min-h-7 cursor-pointer rounded-md px-2 py-1 tracking-[0.04em] text-fg-grey-700 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2";
  return (
    <div ref={root} className="w-full min-w-0 max-w-[772px] space-y-3 text-[13px] leading-5 text-fg-black"
      onKeyDown={e => { if (e.key === "Escape" && (selected || review)) { e.stopPropagation(); closePanel(); } }}>
      <AgentBoard agents={contributors} projects={data} outputs={results}
        highlight={review ? { kind: "project", id: "billing" } : selected}
        onReview={() => { setReview(true); select(undefined); }}
        onOpen={(kind, id) => { setReview(false); select(selected?.kind === kind && selected.id === id ? undefined : { kind, id }); }} />
      {review && <div className="space-y-2 rounded-lg border border-fg-red-300 p-3">
        <p>计费接口 · 已核对 12 项用例，确认续费规则吗？仅更新演示状态。</p>
        <div className="flex gap-2">
          <button type="button" className="cursor-pointer rounded-md bg-foreground px-2.5 py-1 tracking-[0.04em] text-background" onClick={() => { setConfirmed(true); closePanel(true); }}>确认审阅</button>
          <button ref={back} type="button" className={button} onClick={() => closePanel()}>返回</button>
        </div>
      </div>}
      {item && <div role="status" className="rounded-lg bg-fg-grey-50 px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <strong className="font-medium">{item.title} · {item.subtitle}</strong>
          <button ref={back} type="button" className={button} onClick={() => closePanel()}>关闭</button>
        </div>
        {routes?.map(row => <p key={row.id} className="mt-0.5 text-xs leading-[18px] text-fg-grey-700">{row.title} · {row.update}</p>)}
      </div>}
      <div className="flex flex-wrap gap-1">
        <button type="button" className={button} onClick={() => {
          select(undefined); setReview(false);
          if (finished) { record([]); setConfirmed(false); pause(false); }
          else pause(!paused);
        }}>{finished ? "重播" : paused ? "继续" : "暂停"}</button>
        {!finished && <button type="button" className={button} onClick={() => { pause(true); select(undefined); setReview(false); record(list => [...list, boardEvents[step]]); }}>下一步</button>}
        <button type="button" className={button} onClick={() => {
          pause(true); select(undefined); setReview(false);
          record(list => [...list, { project: "guide", author: "writer", manual: true,
            text: "第 " + (revision + 1) + " 次修订 · 已同步团队邀请示例。", output: "docs", subtitle: "指南 · 第 " + (revision + 1) + " 版" }]);
        }}>模拟指南更新</button>
        {confirmed && <button type="button" className={button} onClick={() => { setConfirmed(false); select(undefined); }}>重置审阅</button>}
      </div>
    </div>
  );
}

const teams: CrewProject[] = [
  { id: "checkout", title: "排查结算异常", root: {
    id: "lead", name: "负责人", model: "Claude Opus", role: "任务调度", status: "running", activity: "规划修复步骤", used: 36000, limit: 200000, tools: ["任务分派", "日志"],
    children: [
      { id: "research", name: "排查员", model: "Claude Sonnet", role: "异常定位", status: "idle", activity: "等待分派", used: 8000, limit: 200000, tools: ["检索", "调用链"],
        children: [{ id: "logs", name: "日志助手", role: "查询异常记录", status: "idle", activity: "等待查询", used: 1000, limit: 64000, tools: ["日志检索"] }] },
      { id: "code", name: "开发者", model: "Claude Sonnet", role: "修复实现", status: "idle", activity: "等待复现步骤", used: 12000, limit: 200000, tools: ["代码检索", "测试"],
        children: [{ id: "lint", name: "检查助手", role: "静态分析", status: "idle", activity: "等待变更", used: 960, limit: 32000, tools: ["规范检查"] },
          { id: "tests", name: "测试助手", role: "回归测试", status: "idle", activity: "等待补丁", used: 3000, limit: 64000, tools: ["测试"] }] },
      { id: "review", name: "审阅员", model: "Claude Opus", role: "质量检查", status: "idle", activity: "等待修复方案", used: 6000, limit: 200000, tools: ["对比", "审阅"],
        children: [{ id: "docs", name: "文档助手", role: "更新文档", status: "idle", activity: "等待审阅", used: 6000, limit: 128000, tools: ["文档"] }] },
    ],
  } },
  { id: "report", title: "整理季度报告", root: {
    id: "lead", name: "报告负责人", role: "报告编排", status: "running", activity: "合并季度数据", used: 27800, limit: 128000, tools: ["目录", "文档"],
    children: [
      { id: "data", name: "数据助手", role: "整理明细", status: "running", activity: "核对收入构成", used: 35600, limit: 128000, tools: ["表格", "计算"] },
      { id: "review", name: "校对助手", role: "文字校对", status: "idle", activity: "等待数据汇总", used: 4500, limit: 64000, tools: ["文档"] },
    ],
  } },
];

function changeMember(node: CrewMember, id: string, change: (member: CrewMember) => CrewMember): CrewMember {
  if (node.id === id) return change(node);
  return { ...node, children: node.children?.map(child => changeMember(child, id, change)) };
}

type CrewStep = [seconds: number, source: string, target: string, updates: [string, CrewMember["status"], string, number][]];
const checkoutSteps: CrewStep[] = [
  [2, "lead", "research", [["lead","running","分派排查任务",44], ["research","running","复现空购物车异常",42]]],
  [2, "research", "logs", [["research","running","定位异常堆栈",62], ["logs","running","检索异常记录",14]]],
  [1, "logs", "research", [["logs","done","找到 3 条匹配记录",26], ["research","running","核对 cart.ts 第 142 行",88]]],
  [2, "research", "lead", [["research","done","定位到 cart.ts 第 142 行",104], ["lead","running","核对修复方案",52]]],
  [1, "lead", "code", [["lead","running","跟进补丁进度",58], ["code","running","为购物车补上空值判断",76]]],
  [2, "code", "lint", [["code","running","等待静态检查",108], ["lint","running","检查 3 个文件",8]]],
  [1, "lint", "code", [["lint","done","无异常",15], ["code","running","准备回归测试",120]]],
  [1, "code", "tests", [["code","running","等待测试结果",136], ["tests","running","182 / 214 项通过",37]]],
  [2, "tests", "code", [["tests","done","214 项全部通过",47], ["code","running","提交合并请求 #482",166]]],
  [1, "code", "lead", [["code","done","已提交 #482",170], ["lead","running","安排代码审阅",62]]],
  [1, "lead", "review", [["review","running","审阅合并请求 #482",34]]],
  [2, "review", "docs", [["docs","running","补充 2.4.1 版本说明",18]]],
  [1, "docs", "review", [["docs","done","版本说明已更新",24], ["review","running","核对版本说明",52]]],
  [1, "review", "lead", [["review","done","审阅通过，可以合并",62], ["lead","waiting","是否合并 #482？",66]]],
];
const reportSteps: CrewStep[] = [
  [2, "data", "lead", [["data","done","已核对收入明细",48], ["lead","running","汇总数据",45]]],
  [2, "lead", "review", [["review","running","核对报告结论",14]]],
  [2, "review", "lead", [["review","done","校对通过",23], ["lead","waiting","是否发布季度报告？",56]]],
];

function crewSnapshot(project: CrewProject, steps: CrewStep[], step: number) {
  let root = project.root;
  for (const [,,,updates] of steps.slice(0, step)) {
    for (const [id,status,activity,used] of updates) {
      root = changeMember(root, id, member => ({ ...member, status, activity, used: used * 1000 }));
    }
  }
  return { ...project, root };
}

export function AgentCrewPreview() {
  const snapshot = crewSnapshot(teams[0], checkoutSteps, 8);
  return <div inert className="w-full max-w-[760px]"><AgentCrew motion="none" projects={[snapshot]} value={snapshot.id} onChange={() => {}} /></div>;
}

export function AgentCrewDemo() {
  const [projects, setProjects] = useState(teams);
  const [value, setValue] = useState(teams[0].id);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const reduced = useReducedMotion();
  const [manualPause, setPaused] = useState<boolean>();
  const paused = manualPause ?? !!reduced;
  const steps = value === "checkout" ? checkoutSteps : reportSteps;
  const step = progress[value] ?? 0;
  const current = projects.find(project => project.id === value)!;
  const snapshot = crewSnapshot(current, steps, step);
  const event = steps[step-1];
  const next = steps[step];
  function blocked(member: CrewMember): boolean {
    return !!member.paused && (!next || next[1] === member.id || next[2] === member.id)
      || !!member.children?.some(blocked);
  }
  const waiting = blocked(snapshot.root);
  const control = "min-h-8 cursor-pointer rounded-md px-2 text-[13px] font-medium tracking-[0.04em] text-fg-grey-800 hover:bg-fg-grey-100 hover:text-fg-black focus-visible:outline-2 disabled:cursor-default disabled:opacity-50";
  useEffect(() => {
    if (paused || waiting) return;
    const timer = window.setTimeout(() => setProgress(prev => ({ ...prev, [value]: next ? step + 1 : 0 })), (next?.[0] ?? 6) * 1000);
    return () => window.clearTimeout(timer);
  }, [paused, waiting, step, value, next]);
  function update(project: string, id: string, change: (member: CrewMember) => CrewMember) {
    setProjects(rows => rows.map(row => row.id === project ? { ...row, root: changeMember(row.root, id, change) } : row));
  }
  return (
    <div className="relative w-full max-w-[760px]">
      <AgentCrew projects={projects.map(row => row === current ? snapshot : row)} value={value} onChange={setValue}
        handoff={event ? { id: String(step), source: event[1], target: event[2] } : undefined}
        onSteer={(project, id, command) => update(project, id, member => command.kind === "message"
          ? { ...member, detail: "已收到指令 · " + command.text }
          : { ...member, paused: command.kind === "pause" })} />
      <div className="mt-3 flex flex-wrap items-center gap-2 sm:absolute sm:top-full sm:left-0">
        <button type="button" className={control} onClick={() => setPaused(!paused)}>{paused ? "继续演示" : "暂停演示"}</button>
        <button type="button" className={control} disabled={waiting} onClick={() => setProgress(prev => ({ ...prev, [value]: next ? step+1 : 0 }))}>
          {next ? "模拟任务交接" : "重新演示"}
        </button>
        {waiting && <span role="status" className="text-xs leading-[18px] text-fg-grey-700">请先恢复已暂停的成员</span>}
      </div>
    </div>
  );
}

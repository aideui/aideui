"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  AgentMessage,
  AgentParts,
  ChatInputBar,
  Conversation,
  IconButton,
  LineChartStatCard,
  ProgressStatCard,
  ProgressBar,
  SmoothLineChart,
  StatusBadge,
  WheelChartStatCard,
} from "@forge-ui-official/core";
import type { AgentMessagePart, AgentToolPart } from "@forge-ui-official/core";
import { ArrowRightDownLinear, ArrowRightUpLinear, FolderBoldDuotone, PenNewSquareLinear, PlusLinear, StarsLinear, UserBoldDuotone, UsersGroupTwoRoundedBoldDuotone } from "@forge-ui-official/core/icons";
import { KpiMetrics } from "@/blocks/kpi-metrics/kpi-metrics";
import { RankingList } from "@/blocks/ranking-list/ranking-list";
import { TrendChart } from "@/blocks/trend-chart/trend-chart";

const MONTHS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];
const METRICS = ["全部", "收入", "支出", "利润"];
const RANGES = ["近 6 个月", "近 12 个月"];
const SERIES = [
  { label: "收入", up: true, color: "var(--fg-blue-500)", data: [420, 500, 610, 560, 720, 650, 700, 760, 820, 730, 680, 760] },
  { label: "支出", up: false, color: "var(--fg-red-500)", data: [500, 540, 590, 600, 560, 640, 600, 610, 650, 600, 560, 550] },
  { label: "利润", up: true, color: "var(--fg-green-500)", data: [180, 230, 310, 270, 380, 320, 360, 420, 470, 400, 380, 450] },
];

type Project = { id: string; name: string; owner: string; label: string; color: "purple" | "cyan" | "green" | "yellow"; progress: number; date: string };

const PROJECTS: Project[] = [
  { id: "web", name: "官网改版", owner: "林晓 · 设计组", label: "进行中", color: "purple", progress: 82, date: "12月6日" },
  { id: "app", name: "移动端 2.0", owner: "周航 · 客户端", label: "进行中", color: "cyan", progress: 64, date: "12月20日" },
  { id: "ads", name: "双十二投放", owner: "陈默 · 市场部", label: "已暂停", color: "yellow", progress: 30, date: "12月12日" },
];

type Board = { metric: number; range: number; shipped: boolean; archived: boolean };
type Step = { tool: string; target?: string; focus?: string; apply?: (board: Board) => Board };

const PROMPT = "单独看利润，时间改成近 6 个月；官网改版已经上线了，进度改成 100%；双十二投放归档。";

const STEPS: Step[] = [
  { tool: "read_page" },
  { tool: "click", target: "利润", focus: "chart", apply: board => ({ ...board, metric: 3 }) },
  { tool: "click", target: "近 6 个月", focus: "chart", apply: board => ({ ...board, range: 0 }) },
  { tool: "set_fields", target: "官网改版 · 进度 100%", focus: "web", apply: board => ({ ...board, shipped: true }) },
];

// Ticks of 400ms: type the prompt, send it, run each step, then wait for approval before archiving.
const TYPING = 14;
const SENT = TYPING + 2;
const STEP_TICKS = 4;
const ASK = SENT + STEPS.length * STEP_TICKS;
const END = ASK + 18;

const ARCHIVE: Step = { tool: "click", target: "归档 · 双十二投放", apply: board => ({ ...board, archived: true }) };
const DONE_REPLY = "已切到利润、近 6 个月，官网改版标为已完成，双十二投放已归档。";
const MODES = [{ id: "show", label: "演示给我看" }, { id: "direct", label: "直接帮我做" }];

const toolPart = (step: Step, index: number, state: AgentToolPart["state"], reason?: string): AgentToolPart => ({
  type: `tool-${step.tool}`,
  toolCallId: `call-${index}`,
  state,
  input: step.target ? { name: step.target } : undefined,
  ...(reason ? { approval: { id: `call-${index}`, requestReason: reason } } : {}),
});

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const prefersReducedMotion = () => window.matchMedia(MOTION_QUERY).matches;
function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function Segment({ items, active, label }: { items: string[]; active: number; label: string }) {
  return (
    <div className="inline-flex shrink-0 items-center gap-1 rounded-full bg-fg-grey-100 p-1 text-xs" role="group" aria-label={label}>
      {items.map((item, index) => (
        <span key={item} aria-current={index === active} className={index === active ? "rounded-full bg-background px-3 py-1.5 text-fg-black shadow-sm" : "px-3 py-1.5 text-fg-grey-500"}>{item}</span>
      ))}
    </div>
  );
}

const money = (value: number) => `¥${(value * 10).toLocaleString("en-US")}`;

function Dashboard({ board, focus }: { board: Board; focus?: string }) {
  const months = board.range === 0 ? 6 : 12;
  const labels = MONTHS.slice(-months);
  const visible = board.metric === 0 ? SERIES : [SERIES[board.metric - 1]];
  const active = months - 2;
  const projects = PROJECTS.filter(project => !(board.archived && project.id === "ads")).map(project => (
    project.id === "web" && board.shipped ? { ...project, label: "已完成", color: "green" as const, progress: 100 } : project
  ));
  const running = projects.filter(project => project.progress < 100).length;
  const focused = (id: string) => (focus === id ? "home-demo-focus" : undefined);

  return (
    <div className="home-demo-dashboard">
      <div className="home-demo-dashboard-head">
        <div>
          <h3>项目概览</h3>
          <p>12 月 · 产品部</p>
        </div>
        <Segment items={RANGES} active={board.range} label="时间范围" />
      </div>

      <KpiMetrics className="grid grid-cols-3 items-stretch gap-4 [&>*]:!w-full">
        <ProgressStatCard density="compact" size="wide" theme="purple" title="进行中项目" subtitle="本周 +2" value={String(45 + running)} trend="10%" trendDirection="up" progressValue={62} progressColor="red" icon={<FolderBoldDuotone size={20} />} />
        <LineChartStatCard density="compact" size="wide" title="活跃客户" subtitle="今日 +12" value="1,456" trend="8%" trendDirection="up" chartColor="green" icon={<UserBoldDuotone size={20} />} />
        <WheelChartStatCard density="compact" size="wide" title="团队投入" subtitle="本周 +5" value="324" trend="5%" trendDirection="up" wheelColor="red" wheelPercent={80} icon={<UsersGroupTwoRoundedBoldDuotone size={20} />} />
      </KpiMetrics>

      <div className="home-demo-dashboard-row">
        <TrendChart className={focused("chart")}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-medium text-fg-black">收支趋势</h3>
              <p className="text-sm text-fg-grey-500">{RANGES[board.range]}</p>
            </div>
            <Segment items={METRICS} active={board.metric} label="指标" />
          </div>
          <div className="flex items-center gap-6">
            {visible.map(series => (
              <div key={series.label}>
                <div className="flex items-center gap-2">
                  <div className="flex size-9 items-center justify-center rounded-full text-white" style={{ backgroundColor: series.color }}>
                    {series.up ? <ArrowRightUpLinear size={16} /> : <ArrowRightDownLinear size={16} />}
                  </div>
                  <div>
                    <div className="text-xs text-fg-grey-500">{series.label}</div>
                    <div className="text-base font-semibold text-fg-black tabular-nums">{money(series.data.slice(-months).reduce((total, value) => total + value, 0))}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <SmoothLineChart
            key={`${board.metric}-${board.range}`}
            series={visible.map(series => ({ data: series.data.slice(-months), color: series.color, label: series.label }))}
            accent="purple"
            activeIndex={active}
            showTooltip
            tooltipItems={visible.map(series => ({ label: series.label, value: money(series.data.slice(-months)[active]), trend: series.up ? "up" : "down", color: series.color }))}
            showYAxis
            yAxisLabels={["¥10k", "¥8k", "¥6k", "¥4k", "¥2k", "0"]}
            yDomain={[0, 1000]}
            xAxisLabels={labels}
            height="h-60"
          />
        </TrendChart>

        <RankingList
          density="compact"
          title="近期项目"
          subtitle={`${projects.length} 个项目`}
          items={
            <div className="home-demo-projects">
              {projects.map(project => (
                <div key={project.id} className={focused(project.id)}>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-fg-black">{project.name}</div>
                      <div className="truncate text-xs text-fg-grey-500">{project.owner} · 截止 {project.date}</div>
                    </div>
                    <StatusBadge label={project.label} color={project.color} />
                  </div>
                  <div className="flex items-center gap-3">
                    <ProgressBar value={project.progress} color={project.color} className="flex-1" />
                    <span className="w-10 text-right text-xs tabular-nums text-fg-grey-700">{project.progress}%</span>
                  </div>
                </div>
              ))}
            </div>
          }
        />
      </div>
    </div>
  );
}

export function HomeAgentDemo() {
  const reduced = useSyncExternalStore(subscribeMotion, prefersReducedMotion, () => false);
  const [paused, setPaused] = useState(false);
  const [approval, setApproval] = useState<"waiting" | "approved" | "denied">("waiting");
  const [rawTick, setTick] = useState(0);
  const [mode, setMode] = useState("show");
  useEffect(() => {
    if (reduced || paused) return;
    const timer = window.setInterval(() => setTick(current => {
      if (current < END) return current + 1;
      setApproval("waiting");
      return 0;
    }), 400);
    return () => window.clearInterval(timer);
  }, [reduced, paused]);
  const tick = reduced ? ASK : rawTick;

  const started = Math.min(STEPS.length, Math.floor((tick - SENT) / STEP_TICKS) + 1);
  const finished = Math.max(0, Math.min(STEPS.length, Math.floor((tick - SENT - 2) / STEP_TICKS) + 1));
  const board = STEPS.slice(0, finished).reduce<Board>((current, step) => step.apply?.(current) ?? current, { metric: 0, range: 1, shipped: false, archived: approval === "approved" });
  const focus = tick >= ASK ? (approval === "waiting" ? "ads" : undefined) : STEPS[finished - 1]?.focus;
  const typed = tick < SENT ? PROMPT.slice(0, Math.ceil((PROMPT.length * Math.min(tick, TYPING)) / TYPING)) : "";

  const scriptedParts: AgentMessagePart[] = STEPS.slice(0, Math.max(0, started)).map((step, index) => toolPart(step, index, index < finished ? "output-available" : "input-available"));
  if (tick >= ASK) {
    if (approval === "waiting") scriptedParts.push(toolPart(ARCHIVE, STEPS.length, "approval-requested", "归档后项目会从概览移走，需要你确认。"));
    else scriptedParts.push(toolPart(ARCHIVE, STEPS.length, approval === "approved" ? "output-available" : "output-denied"));
    if (approval !== "waiting") scriptedParts.push({ type: "text", text: approval === "approved" ? DONE_REPLY : "好的，双十二投放先保留，其余三项已改好。" });
  }

  const restart = () => { setApproval("waiting"); setTick(0); };

  return (
    <div className="home-demo" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="home-demo-board" aria-label="项目概览示例">
        <Dashboard board={board} focus={focus} />
      </div>

      <aside className="home-demo-agent" aria-label="Forge Agent">
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-fg-grey-200 pl-4 pr-2">
          <span className="flex items-center gap-1.5 text-sm font-medium tracking-fg text-fg-black"><StarsLinear size={16} color="var(--accent)" />Forge Agent</span>
          <div className="flex items-center">
            <IconButton variant="ghost" shape="square" size="sm" aria-label="新对话" title="新对话" onClick={restart}><PenNewSquareLinear size={16} /></IconButton>
            <IconButton variant="ghost" shape="square" size="sm" aria-label="关闭" title="关闭" tabIndex={-1}><PlusLinear size={18} className="rotate-45" /></IconButton>
          </div>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">
          <Conversation followKey={`${started}-${approval}`}>
            {tick >= SENT && (
              <>
                <AgentMessage role="user">{PROMPT}</AgentMessage>
                <div data-role="assistant" className="flex min-w-0 flex-col gap-1.5">
                  <AgentParts
                    size="sm"
                    parts={scriptedParts}
                    status={tick < ASK ? "streaming" : "ready"}
                    onToolApproval={response => setApproval(response.approved ? "approved" : "denied")}
                  />
                </div>
              </>
            )}
          </Conversation>
        </div>
        <div className="shrink-0 px-3 pb-3">
          <ChatInputBar
            multiline
            sendOnEnter
            density="compact"
            showAttachment={false}
            locale="zh"
            placeholder="问问题，或让我帮你操作页面…"
            value={typed}
            onChange={() => undefined}
            onSend={() => setTick(SENT)}
            hasMessages={tick >= SENT}
            permissions={MODES}
            permission={mode}
            onPermissionChange={setMode}
            permissionMenuLabel="操作页面的方式"
          />
        </div>
      </aside>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { DocumentTextLinear, FolderOpenLinear, ListCheckLinear, ChatRoundLineLinear } from "@aideui/core/icons";
import {
  AgentCheckpoints,
  type Checkpoint,
  AgentInbox,
  AgentLanes,
  BlockedOnYou,
  ChangeSummary,
  DecisionInbox,
  DecisionLoop,
  DecisionPipeline,
  DecisionTable,
  DecisionTree,
  type DecisionNode,
  type ReviewRequest,
  type ReviewResult,
  DiffTimeline,
  GuardrailFunnel,
  ProgressTracker,
  ScheduledRuns,
  SelfReviewLoop,
  ThreatModel,
  AIAnswer,
  AgentSteering,
  type SteeringNote,
  AgentRoadmap,
  PlanVsActual,
  ReviewCenter,
  DecisionCard,
  type DecisionPrompt,
  type InboxDecision,
  type LaneBlock,
  AgentPanel,
  AgentPlan,
  AgentTrail,
  AgentTree,
  AgentWelcome,
  Approval,
  ApprovalGates,
  type GateRequest,
  AttachmentList,
  AutonomySelector,
  AwaySummary,
  Button,
  ChangeLedger,
  ChatInputBar,
  Composer,
  ComposerAction,
  ComposerHeader,
  ComposerInput,
  ComposerModelMenu,
  ComposerSend,
  ComposerToolbar,
  ConversationList,
  InlineDiff,
  ChoiceCard,
  CitedAnswer,
  ConfirmCard,
  ContextUsage,
  PromptQueue,
  Question,
  Reasoning,
  RunControls,
  RunningNow,
  RunProgress,
  ThinkingIndicator,
  TraceWaterfall,
  type TraceSpan,
  type AgentPlanProps,
  type ChatInputBarQuickAction,
  type ConversationItem,
  CheckboxWithLabel,
  TextArea,
  type AutonomyLevel,
  type InboxTask,
  type LedgerEntry,
  type PlanStep,
  type QuestionAnswer,
  type QueuedPrompt,
  type RunStatus,
} from "@aideui/core";

/** Quick-action cards for an agent composer; the kinds pick ChatInputBar's built-in illustrations. */
export const AGENT_QUICK_ACTIONS: ChatInputBarQuickAction[] = [
  { id: "report", label: "生成报表", kind: "docs", placeholder: "要哪段时间、看哪些指标？" },
  { id: "todo", label: "记待办", kind: "note", placeholder: "记下要跟进的事…" },
  { id: "meeting", label: "约会议", kind: "event", placeholder: "和谁、什么时候、聊什么？" },
  { id: "voice", label: "语音提问", kind: "voice", placeholder: "说出你的问题…" },
  { id: "image", label: "识别票据", kind: "image", placeholder: "上传发票或单据照片…" },
];

const box = "w-full max-w-xl";

/* ── Process ── */

export function ReasoningDemo() {
  const [run, setRun] = useState(0);
  const [startedAt, setStartedAt] = useState<number>();
  const [stage, setStage] = useState(0);
  const [loop, setLoop] = useState(false);
  const [collapse, setCollapse] = useState(true);
  const done = stage === 3;
  useEffect(() => {
    const start = Date.now();
    const timers = [0, 2600, 5200, 7800].map((delay, index) => setTimeout(() => {
      if (!index) setStartedAt(start);
      setStage(index);
    }, delay));
    return () => timers.forEach(timer => clearTimeout(timer));
  }, [run]);
  useEffect(() => {
    if (!done || !loop) return;
    const timer = setTimeout(() => setRun(value => value + 1), 2500);
    return () => clearTimeout(timer);
  }, [done, loop]);
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <Reasoning key={run} status={done ? "done" : "thinking"} startedAt={startedAt} collapseOnDone={collapse}
        duration={done ? 7800 : undefined}
        steps={[
          { id: "1", label: "检索回答展示组件", sources: [
            { title: "流式回答的完整用法", domain: "流式回答", href: "/agent/streaming-answer" },
            { title: "将引用对应到原文", domain: "引用说明", href: "/agent/cited-answer" },
          ] },
          { id: "2", label: "核对来源和段落的对应方式" },
          { id: "3", label: "整理接入建议", detail: "回答逐段展示，引用保留原始编号。" },
        ].slice(0, stage + 1).map((step, index) => ({ ...step, status: index === stage ? "running" : "done" }))}
      />
      <div className="flex flex-wrap items-center gap-3 text-xs text-fg-grey-700">
        <Button size="sm" variant="tertiary" color="grey" onClick={() => setRun(value => value + 1)}>重新思考</Button>
        <label className="flex items-center gap-1"><input type="checkbox" checked={collapse} onChange={event => setCollapse(event.target.checked)} />完成后折叠</label>
        <label className="flex items-center gap-1"><input type="checkbox" checked={loop} onChange={event => setLoop(event.target.checked)} />循环演示</label>
      </div>
    </div>
  );
}

export function ThinkingIndicatorDemo() {
  const [done, setDone] = useState(false);
  return (
    <div className={`${box} flex flex-col items-start gap-4`}>
      <p className="self-end rounded-2xl bg-fg-grey-100 px-4 py-2 text-sm">查一下订单 1024 的配送进度</p>
      <ThinkingIndicator phases={["读取订单", "查询物流", "整理配送进度"]} loop done={done} doneLabel="已查到配送进度" />
      <Button size="sm" variant="tertiary" color="grey" onClick={() => setDone(value => !value)}>
        {done ? "重新演示" : "模拟完成"}
      </Button>
    </div>
  );
}

/* ── Asking ── */

export function QuestionDemo() {
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>();
  const [round, setRound] = useState(0);
  const questions = [
    { id: "range", title: "统计哪段时间？", options: [{ id: "week", label: "本周" }, { id: "month", label: "本月", recommended: true }, { id: "quarter", label: "本季度" }] },
    { id: "split", title: "按什么拆分？", multiple: true, options: [{ id: "region", label: "地区" }, { id: "channel", label: "渠道" }, { id: "product", label: "商品" }] },
    { id: "note", title: "还有要补充的吗？", options: [], allowText: true, textPlaceholder: "例如：只看华东" },
  ];
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <Question key={round} skippable questions={questions} answers={answers} onSubmit={setAnswers} />
      {answers && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => { setAnswers(undefined); setRound(value => value + 1); }}>重新回答</Button>}
    </div>
  );
}

export function ApprovalDemo() {
  const [request, setRequest] = useState(0);
  return <NewsletterApproval key={request} restart={() => setRequest(value => value + 1)} />;
}

function NewsletterApproval({ restart }: { restart: () => void }) {
  const [state, setState] = useState<"pending" | "approved" | "denied">("pending");
  const [message, setMessage] = useState("本月新增了批量导出和自定义看板。欢迎试用，期待你的反馈。");
  const [draft, setDraft] = useState<string>();
  const [always, setAlways] = useState(false);
  const [receipt, setReceipt] = useState("");
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <Approval
        requester="邮件助手"
        title="发送本月产品简报"
        description="仅模拟审批，不会发送邮件。"
        risk="medium"
        fields={[{ label: "收件人", after: "产品简报订阅组 · 128 人" }]}
        preview={draft === undefined ? (
          <div className="flex flex-col gap-3">
            <p className="whitespace-pre-wrap rounded-xl bg-fg-grey-100 p-3 text-sm [overflow-wrap:anywhere]">{message}</p>
            <CheckboxWithLabel label="总是允许向此订阅组发送产品简报" checked={always} onChange={setAlways} />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <TextArea label="简报正文" rows={3} value={draft} onChange={setDraft} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={!draft.trim()} onClick={() => { setMessage(draft.trim()); setDraft(undefined); setAlways(false); }}>保存修改</Button>
              <Button size="sm" variant="tertiary" color="grey" onClick={() => setDraft(undefined)}>取消编辑</Button>
            </div>
          </div>
        )}
        state={state}
        result={receipt}
        expiresIn={60}
        askDenyReason
        scopes={[always ? "always" : "once"]}
        approveLabel={always ? "总是允许" : "允许一次"}
        onEdit={draft === undefined ? () => setDraft(message) : undefined}
        onApprove={draft === undefined ? scope => { setReceipt(scope === "always" ? "已选择总是允许（演示）" : "仅本次有效"); setState("approved"); } : undefined}
        onDeny={reason => { setReceipt(reason ?? "已取消发送"); setState("denied"); }}
        onExpire={() => { setReceipt("审批超时，未发送"); setState("denied"); }}
      />
      {state !== "pending" && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={restart}>再看一次</Button>}
    </div>
  );
}

export function HarnessCardsDemo() {
  const [picked, setPicked] = useState<string>();
  const [confirm, setConfirm] = useState<"pending" | "working" | "done">("pending");
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <ChoiceCard title="找到两个张三，改哪一个？" options={[{ id: "u1", label: "张三", description: "销售部 · zhangsan@corp.cn" }, { id: "u2", label: "张三", description: "财务部 · zhang.san@corp.cn" }]} answered={picked} onAnswer={answer => setPicked("optionId" in answer ? (answer.optionId === "u1" ? "销售部的张三" : "财务部的张三") : undefined)} />
      <ConfirmCard title="修改张三的角色" fields={[{ label: "角色", before: "成员", after: "管理员" }]} state={confirm} result="已保存，记录版本 v7" onConfirm={() => { setConfirm("working"); setTimeout(() => setConfirm("done"), 900); }} onCancel={() => undefined} />
    </div>
  );
}

/* ── Answer ── */

export function CitedAnswerDemo() {
  return (
    <div className={box}>
      <CitedAnswer
        text={"本月退款 128 笔，比上月多 18%[1]。主要原因是尺码不符，占 41%[1][2]。\n\n建议先补充尺码对照表[3]。"}
        sources={[
          { id: 1, title: "11 月退款单汇总", domain: "订单中心", matches: ["128 笔", "18%", "尺码不符"], quote: "本月退款 128 笔，环比 +18%；尺码不符 52 笔。" },
          { id: 2, title: "客服工单分类", domain: "客服系统", matches: ["尺码不符", "41%"], quote: "退款原因分布：尺码不符 41%，质量问题 23%。" },
          { id: 3, title: "商品详情页规范", href: "https://aideui.com/docs", matches: ["尺码对照表"], quote: "服装类商品须提供尺码对照表。" },
        ]}
      />
    </div>
  );
}

/* ── Composer ── */

export function ComposerPartsDemo() {
  const [queue, setQueue] = useState<QueuedPrompt[]>([{ id: "a", text: "再按地区拆一下" }, { id: "b", text: "导出成 Excel 发给财务", attachments: 1 }]);
  const [status, setStatus] = useState<RunStatus>("running");
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const move = (id: string, direction: -1 | 1) => setQueue(items => {
    const index = items.findIndex(item => item.id === id);
    const next = [...items];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    return next;
  });
  return (
    <div className={`${box} flex flex-col gap-2`}>
      <RunControls
        status={status}
        activity="正在核对第 3 张发票"
        startedAt={startedAt}
        error="发票服务没有响应"
        onStop={() => { setStatus("stopping"); setTimeout(() => setStatus("stopped"), 600); }}
        onResume={() => { setStatus("running"); setStartedAt(Date.now()); }}
        onRetry={() => { setStatus("running"); setStartedAt(Date.now()); }}
        onDismiss={() => setStatus("done")}
        onSteer={() => undefined}
      />
      <PromptQueue items={queue} onMove={move} onRemove={id => setQueue(items => items.filter(item => item.id !== id))} onEdit={(id, text) => setQueue(items => items.map(item => (item.id === id ? { ...item, text } : item)))} onSendNow={id => setQueue(items => [...items.filter(item => item.id === id), ...items.filter(item => item.id !== id)])} />
      <AttachmentList
        onRemove={() => undefined}
        onRetry={() => undefined}
        items={[
          { id: "1", name: "11 月发票.pdf", size: 2_400_000, kind: "document" },
          { id: "2", name: "报销明细.xlsx", kind: "sheet", progress: 64 },
          { id: "3", name: "扫描件.heic", error: "格式不支持" },
        ]}
      />
    </div>
  );
}

export function WelcomeDemo() {
  return (
    <div className="w-full max-w-xl">
      <AgentWelcome
        title="你好，我是运营助手"
        description="能查订单和退款、生成报表，也能帮你处理审批。改数据前都会先问你。"
        footer={<p className="text-xs text-fg-grey-500">起手任务放在输入框的快捷卡片里，见上面的消息输入栏。</p>}
      />
    </div>
  );
}

export function AgentComposerDemo() {
  const [session, setSession] = useState(0);
  const [messages, setMessages] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      {messages.length === 0
        ? <AgentWelcome size="sm" title="你好，我是运营助手" description="选一张卡片开始，或者直接输入。改数据前都会先问你。" />
        : <div className="flex flex-col items-end gap-2">{messages.map((message, index) => <p key={index} className="forge-fade-up max-w-[80%] rounded-2xl rounded-br-md bg-fg-grey-100 px-4 py-2.5 text-sm text-fg-black">{message}</p>)}</div>}
      <ChatInputBar
        key={session}
        multiline
        sendOnEnter
        quickActions={AGENT_QUICK_ACTIONS}
        hasMessages={messages.length > 0}
        models={[{ id: "flash", label: "qwen3.8-flash" }, { id: "deep", label: "推理模型" }]}
        model="flash"
        modelMenuLabel="选择模型"
        placeholder="问运营助手…"
        onSend={message => setMessages(current => [...current, message])}
      />
      {messages.length > 0 && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => { setMessages([]); setSession(value => value + 1); }}>新会话</Button>}
    </div>
  );
}

export function PanelDemo() {
  const [open, setOpen] = useState(false);
  return (
    <div className={box}>
      <Button size="sm" onClick={() => setOpen(true)}>打开面板</Button>
      <AgentPanel
        title="AideUI Agent"
        open={open}
        onOpenChange={setOpen}
        launcher={false}
        onNewChat={() => undefined}
        sessions={[{ id: "1", title: "本周退款分析" }, { id: "2", title: "合同到期提醒" }]}
        currentSessionId="1"
        onSelectSession={() => undefined}
        empty={<AgentWelcome size="sm" title="有什么可以帮你？" description="面板打开时页面会让出右侧空间，关闭后恢复。" />}
        composer={{ placeholder: "问点什么…", quickActions: AGENT_QUICK_ACTIONS, onSend: () => undefined }}
      />
    </div>
  );
}

/* ── Runs ── */

export function AgentPlanDemo() {
  const [steps, setSteps] = useState<PlanStep[]>([
    { id: "1", title: "拉取 11 月全部退款单", detail: "订单中心，128 笔" },
    { id: "2", title: "按原因和地区归类" },
    { id: "3", title: "生成退款分析报表" },
    { id: "4", title: "发给财务和客服负责人" },
  ]);
  const [mode, setMode] = useState<AgentPlanProps["mode"]>("review");
  const [retried, setRetried] = useState(false);
  const finished = mode === "running" && steps.every(step => step.status === "done");
  useEffect(() => {
    if (mode !== "running") return;
    const index = steps.findIndex(step => step.status !== "done");
    if (index < 0 || steps[index].status === "failed") return;
    const fail = index === 2 && !retried;
    const timer = setTimeout(() => {
      const now = Date.now();
      setSteps(items => items.map((step, at) => {
        if (at === index) return { ...step, status: fail ? "failed" : "done", duration: 1400 };
        if (!fail && at === index + 1) return { ...step, status: "running", startedAt: now };
        return step;
      }));
    }, 1400);
    return () => clearTimeout(timer);
  }, [mode, steps, retried]);
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <AgentPlan
        title="11 月退款分析"
        description="确认后按顺序执行，可以先改步骤。"
        steps={steps}
        mode={finished ? "done" : mode}
        onChange={setSteps}
        onApprove={() => { setMode("running"); setSteps(items => items.map((step, index) => ({ ...step, status: index === 0 ? "running" : "pending", startedAt: index === 0 ? Date.now() : undefined }))); }}
        onRetryFrom={id => {
          const now = Date.now();
          setRetried(true);
          setSteps(items => items.map(step => step.id === id ? { ...step, status: "running", startedAt: now, duration: undefined } : step));
        }}
      />
      {mode !== "review" && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => { setMode("review"); setRetried(false); setSteps(items => items.map(({ id, title, detail }) => ({ id, title, detail }))); }}>重新开始</Button>}
    </div>
  );
}

export function AgentTrailDemo() {
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [phase, setPhase] = useState<"running" | "waiting" | "done" | "denied">("running");
  const [duration, setDuration] = useState(0);
  const running = phase === "running";
  const denied = phase === "denied";
  const done = phase === "done";
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <AgentTrail
        title="月末对账 · 11 月"
        steps={[
          { id: "1", icon: <FolderOpenLinear size={15} />, title: "下载银行流水", status: "done", duration: 3200 },
          { id: "2", icon: <ListCheckLinear size={15} />, title: "匹配发票", status: "done", duration: 12400 },
          { id: "3", icon: <DocumentTextLinear size={15} />, title: "核对差异", status: running ? "running" : "done", activity: "第 3 张发票金额差 ¥12", startedAt, duration: running ? undefined : duration,
            substeps: [
              { id: "a", title: "发票 FP-2201", status: "done", duration: 800 },
              { id: "b", title: "发票 FP-2202", status: "done", duration: 640 },
              { id: "c", title: "发票 FP-2203", status: running ? "running" : "done", duration: running ? undefined : duration - 1440 },
            ] },
          { id: "4", title: "提交对账结果", status: done ? "done" : denied ? "failed" : running ? "pending" : "waiting",
            error: denied ? "已拒绝提交，未通知主管" : undefined,
            waiting: <Approval size="sm" title="提交 11 月对账结果" risk="medium" onApprove={() => setPhase("done")} onDeny={() => setPhase("denied")} /> },
          { id: "5", icon: <ChatRoundLineLinear size={15} />, title: "通知财务主管", status: done ? "done" : denied ? "skipped" : "pending" },
        ]}
      />
      <div className="flex flex-wrap items-center gap-2">
        {running && <Button size="sm" variant="tertiary" onClick={() => { setDuration(Math.max(1440, Date.now() - startedAt)); setPhase("waiting"); }}>完成核对</Button>}
        <Button size="sm" variant="tertiary" onClick={() => { setStartedAt(Date.now()); setPhase("running"); }}>重新演示</Button>
        <span className="text-xs text-fg-grey-700">仅本地演示，不提交或发送。</span>
      </div>
      <RunProgress steps={[{ id: "1", title: "核对差异", status: running ? "running" : "completed" }, { id: "2", title: "提交对账结果", status: done ? "completed" : denied ? "cancelled" : running ? "waiting-external" : "waiting-user" }]} />
    </div>
  );
}

export function CheckpointsDemo() {
  const [points, setPoints] = useState<Checkpoint[]>([
    { id: "1", label: "读取需求", time: "10:02" },
    { id: "2", parentId: "1", label: "第一版报表", time: "10:05", detail: "按周汇总" },
    { id: "3", parentId: "2", label: "按地区汇总", time: "10:07" },
    { id: "4", parentId: "2", label: "按渠道汇总", time: "10:09" },
  ]);
  return (
    <div className={box}>
      <AgentCheckpoints checkpoints={points} onRewind={parentId => setPoints(history => [
        ...history,
        { id: String(history.length + 1), parentId, label: `报表草稿 #${history.length + 1}`, detail: `从「${history.find(point => point.id === parentId)?.label}」重新开始` },
      ])} />
    </div>
  );
}

/* ── Governance ── */

const ledgerEntries: LedgerEntry[] = [
  { id: "role", title: "张三改为管理员", target: "账号管理", actor: "运营助手", time: "10:12", fields: [{ label: "角色", before: "成员", after: "管理员" }] },
  { id: "perm", title: "给张三开财务模块", target: "权限", actor: "运营助手", time: "10:13", dependsOn: ["role"] },
  { id: "price", title: "外套 A12 调价", target: "商品", actor: "运营助手", time: "10:20", fields: [{ label: "售价", before: "¥399", after: "¥359" }] },
  { id: "mail", title: "发出调价通知邮件", target: "邮件", actor: "运营助手", time: "10:21", status: "irreversible", dependsOn: ["price"] },
];
export function LedgerDemo() {
  const [entries, setEntries] = useState<(LedgerEntry & { undoGroup?: string })[]>(ledgerEntries);
  return (
    <div className={`${box} space-y-3`}>
      <ChangeLedger title="本次对话的改动" entries={entries} onUndo={(id, also) => setEntries(items => items.map(item => item.id === id || also.includes(item.id) ? { ...item, status: "undone", undoGroup: id } : item))}
        onRedo={id => setEntries(items => items.map(item => item.undoGroup === id ? { ...item, status: "applied", undoGroup: undefined } : item))} />
      {entries.some(item => item.status === "undone") && <Button size="sm" variant="tertiary" onClick={() => setEntries(ledgerEntries)}>重置改动</Button>}
    </div>
  );
}

export function AutonomyDemo() {
  const [level, setLevel] = useState<AutonomyLevel>("balanced");
  return (
    <div className={box}>
      <AutonomySelector
        value={level}
        onChange={setLevel}
        actions={[
          { id: "a", label: "查询订单和报表", icon: <FolderOpenLinear size={15} />, risk: "low" },
          { id: "b", label: "生成草稿", icon: <DocumentTextLinear size={15} />, risk: "low" },
          { id: "c", label: "修改商品信息", icon: <ListCheckLinear size={15} />, risk: "medium" },
          { id: "d", label: "调整成员权限", icon: <ListCheckLinear size={15} />, risk: "medium" },
          { id: "e", label: "退款、付款", icon: <DocumentTextLinear size={15} />, risk: "high" },
        ]}
      />
    </div>
  );
}

/* ── Operations ── */

const inboxTasks: InboxTask[] = [
  { id: "1", title: "核对 11 月发票", agent: "财务助手", status: "running", startedAt: 0, summary: "第 3 张，共 46 张", recent: ["下载银行流水", "匹配 43 张发票"] },
  { id: "2", title: "退款审批 · 订单 1024", agent: "客服助手", status: "needs-you", summary: "金额 ¥860，超过自动处理上限", recent: ["核实物流已签收", "客户上传了质量问题照片"] },
  { id: "3", title: "导出季度销售报表", agent: "运营助手", status: "failed", summary: "报表服务超时", recent: ["汇总 3 个月订单", "导出失败：超时"] },
  { id: "4", title: "合同到期提醒", agent: "法务助手", status: "done", duration: 42_000, summary: "已提醒 6 位负责人" },
];

export function InboxDemo() {
  const [view, setView] = useState<"board" | "list">("board");
  const [tasks, setTasks] = useState(() => inboxTasks.map(task => task.status === "running" ? { ...task, startedAt: Date.now() - 95_000 } : task));
  const [selected, setSelected] = useState<string>();
  const detail = tasks.find(task => task.id === selected);
  function update(id: string, summary: string, status: InboxTask["status"]) {
    const startedAt = status === "running" ? Date.now() : undefined;
    setTasks(prev => prev.map(task => task.id === id ? { ...task, summary, startedAt, status, recent: [...(task.recent ?? []), summary] } : task));
    setSelected(id);
  }
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <RunningNow tasks={tasks} onOpen={setSelected} />
        <div className="ml-auto flex gap-1">
          {(["board", "list"] as const).map(mode => <Button key={mode} size="sm" aria-pressed={mode === view} variant={mode === view ? "primary" : "tertiary"} onClick={() => setView(mode)}>{mode === "board" ? "看板" : "列表"}</Button>)}
        </div>
      </div>
      <AgentInbox view={view} tasks={tasks} onApprove={id => update(id, "已批准，正在处理", "running")}
        onReject={id => update(id, "已驳回，任务结束", "done")} onRetry={id => update(id, "已重新开始导出", "running")} onOpen={setSelected} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-grey-700">
        <span role="status">{detail ? [detail.title, detail.agent, detail.summary].filter(Boolean).join(" · ") : "仅演示任务流转，不执行真实操作。"}</span>
        <Button size="sm" variant="tertiary" onClick={() => {
          setSelected(undefined);
          setTasks(inboxTasks.map(task => task.status === "running" ? { ...task, startedAt: Date.now() - 95_000 } : task));
        }}>重置任务</Button>
      </div>
    </div>
  );
}

export function AwayDemo() {
  const [shown, setShown] = useState(true);
  const [retried, setRetried] = useState(false);
  const [detail, setDetail] = useState("");
  if (!shown) return <Button size="sm" variant="tertiary" color="grey" onClick={() => setShown(true)}>再显示一次</Button>;
  return (
    <div className={`${box} space-y-3`}>
      <p className="ml-auto w-fit rounded-xl bg-fg-grey-50 px-3 py-2 text-sm">帮我核对月底的订单和报表。</p>
      <p className="text-sm">我会继续处理，把需要确认的事项留给你。</p>
      <AwaySummary
        awayFor={2 * 3600_000 + 15 * 60_000} limit={5}
        onDismiss={() => { setShown(false); setDetail(""); }}
        items={[
          { id: "1", title: "退款审批 · 订单 1024", kind: "needs-you", detail: "¥860，等你确认", actionLabel: "审阅", onAction: () => setDetail("订单 1024 · 已签收退货，退款尚未执行。") },
          { id: "2", title: "导出季度销售报表", kind: retried ? "done" : "failed", detail: retried ? "报表已生成" : "报表服务超时", actionLabel: retried ? "查看" : "重试", onAction: () => { setRetried(true); setDetail("季度销售报表 · 已汇总三个月的销售记录。"); } },
          { id: "3", title: "合同到期提醒", kind: "done", detail: "已提醒 6 位负责人", onAction: () => setDetail("提醒记录 · 本月到期 4 份，下月到期 2 份。") },
          { id: "4", title: "11 月发票核对", kind: "done", detail: "46 张全部匹配", onAction: () => setDetail("发票核对 · 匹配 46 张，差异 0 张。") },
          { id: "5", title: "周报收件人", kind: "needs-you", detail: "选择发给主管还是全组", actionLabel: "审阅", onAction: () => setDetail("周报草稿 · 收件人待定，尚未发送。") },
          { id: "6", title: "归档历史订单", kind: "done", detail: "已归档 28 笔", onAction: () => setDetail("归档记录 · 28 笔订单均已完成结算。") },
          { id: "7", title: "更新库存清单", kind: "done", detail: "核对 3 个仓库", onAction: () => setDetail("库存清单 · 3 个仓库共 84 类商品。") },
        ]}
      />
      {detail && <p role="status" className="text-sm">{detail}</p>}
      {retried && <Button size="sm" variant="tertiary" onClick={() => { setRetried(false); setDetail(""); }}>重置摘要</Button>}
    </div>
  );
}

/* ── Observability ── */

export function ContextDemo() {
  const [segments, setSegments] = useState([
    { id: "system", label: "系统提示", tokens: 4200, kind: "system" as const },
    { id: "tools", label: "18 个工具", tokens: 12800, kind: "tools" as const },
    { id: "memory", label: "部门和偏好", tokens: 3900, kind: "memory" as const },
    { id: "contract", label: "采购合同.pdf", tokens: 9400, kind: "files" as const, removable: true },
    { id: "report", label: "季度财报.xlsx", tokens: 21300, kind: "files" as const, removable: true },
    { id: "notes", label: "会议纪要.md", tokens: 15400, kind: "files" as const, removable: true },
    { id: "chat", label: "对话 24 轮", tokens: 108600, kind: "chat" as const },
  ]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => {
      setSegments(items => items.map(item => item.id === "chat" ? { ...item, label: "对话（已压缩）", tokens: 6000 } : item));
      setBusy(false);
    }, 1400);
    return () => clearTimeout(timer);
  }, [busy]);
  const remove = (id: string) => setSegments(items => items.filter(item => item.id !== id));
  const compact = segments.some(item => item.id === "chat" && item.tokens > 6000) ? () => setBusy(true) : undefined;
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <ContextUsage variant="matrix" model="Atlas" limit={200_000} segments={segments} onRemove={remove} onCompact={compact} compacting={busy}
        onNewChat={() => { setBusy(false); setSegments(items => items.filter(item => item.kind !== "files" && item.kind !== "chat")); }} />
      <div className="flex items-center gap-2 rounded-xl border border-fg-grey-200 px-3 py-2 text-xs text-fg-grey-700">输入框工具栏里用 inline：<ContextUsage variant="inline" limit={200_000} segments={segments} onRemove={remove} onCompact={busy ? undefined : compact} /></div>
    </div>
  );
}

const traceSpans: TraceSpan[] = [
  { id: "1", name: "规划", kind: "llm", start: 0, duration: 2100, tokens: 1800, cost: 0.004 },
  { id: "2", name: "search_orders", kind: "tool", start: 2100, duration: 1200, depth: 1 },
  { id: "3", name: "get_refunds", kind: "tool", start: 2100, duration: 2600, depth: 1 },
  { id: "4", name: "报表助手", kind: "agent", start: 4700, duration: 5200, depth: 1, cost: 0.012 },
  { id: "5", name: "生成图表", kind: "llm", start: 4900, duration: 3100, depth: 2, tokens: 4200, cost: 0.009 },
  { id: "6", name: "export_excel", kind: "tool", start: 8000, duration: 1900, depth: 2, status: "error" },
  { id: "7", name: "写总结", kind: "llm", start: 9900, duration: 2300, tokens: 2600, cost: 0.006 },
];

export function TraceDemo() {
  const [selected, setSelected] = useState<string>();
  const [now, setNow] = useState(5400);
  useEffect(() => {
    if (now >= 12200) return;
    const timer = setTimeout(() => setNow(time => Math.min(12200, time + 200)), 200);
    return () => clearTimeout(timer);
  }, [now]);
  const spans = traceSpans.filter(span => span.start <= now).map(span =>
    span.start + (span.duration ?? 0) <= now ? span : { ...span, duration: undefined, status: "running" as const });
  return <div className="grid w-full min-w-0 max-w-3xl grid-cols-1 gap-2">
    <TraceWaterfall spans={spans} now={now} windowMs={5000} selectedId={selected} onSelect={setSelected} />
    <button type="button" className="cursor-pointer justify-self-end text-sm text-fg-blue" onClick={() => {
      setSelected(undefined);
      setNow(now >= 12200 ? 0 : 12200);
    }}>{now >= 12200 ? "重播" : "查看完整记录"}</button>
  </div>;
}

export function TreeDemo() {
  const [selected, setSelected] = useState("lead");
  const [approved, approve] = useState<boolean>();
  const [retry, resolve] = useState<boolean>();
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <section className="forge-surface-card w-full min-w-0 rounded-2xl p-3">
        <div className="mb-3 flex justify-between text-sm"><strong>智能体分工</strong>
          <button type="button" className="cursor-pointer text-xs text-fg-blue" onClick={() => { setSelected("lead"); approve(undefined); resolve(undefined); }}>重置演示</button>
        </div>
        <AgentTree layout="tree" selectedId={selected} onSelect={setSelected}
          onAction={(_, action) => {
            if (action === "approve" || action === "reject") approve(action === "approve");
            else resolve(action === "retry");
          }}
          root={{
            id: "lead", name: "运营主管", model: "Opus", role: "编排", status: "running", activity: "协调周报", detail: "分派数据查询、图表绘制与通知任务。", cost: 0.02, duration: 48000,
            children: [
              { id: "data", name: "数据助手", model: "Gemini", role: "查询", status: "done", activity: "核对退款", detail: "已核对退款与渠道明细。", cost: 0.01, duration: 12000 },
              { id: "report", name: "报表助手", model: "Sonnet", role: "生成", status: "running", activity: "画渠道对比图", cost: 0.03, duration: 18000, children: [
                { id: "chart", name: "图表子任务", model: "Codex", cost: 0.01, duration: 4500, status: retry === undefined ? "failed" : retry ? "running" : "idle",
                  activity: retry === undefined ? "绘图超时" : retry ? "正在重试" : "已忽略", detail: retry === undefined ? "第 2 张图绘制超时。" : retry ? "重新绘制第 2 张图。" : "已跳过该图。" },
              ] },
              { id: "notify", name: "通知助手", model: "Haiku", role: "发送", cost: 0.01, duration: 3400, status: approved === undefined ? "waiting" : approved ? "done" : "idle",
                activity: approved === undefined ? "确认收件人" : approved ? "已批准" : "已拒绝", detail: "收件人为运营组，仅演示审批，不发送消息。" },
            ],
          }}
        />
      </section>
      <AgentLanes
        now={60_000}
        lanes={[{ id: "data", name: "数据助手" }, { id: "report", name: "报表助手" }, { id: "notify", name: "通知助手" }]}
        blocks={[
          { id: "a", laneId: "data", title: "查退款", start: 0, end: 12_000, status: "done" },
          { id: "b", laneId: "data", title: "查渠道", start: 14_000, end: 22_000, status: "done" },
          { id: "c", laneId: "report", title: "汇总", start: 12_000, end: 30_000, status: "done" },
          { id: "d", laneId: "report", title: "画图", start: 30_000, status: "running" },
          { id: "e", laneId: "notify", title: "等确认", start: 40_000, status: "waiting" },
        ]}
      />
    </div>
  );
}

/* ── Composer in parts, history, inline edits ── */

export function ComposerPartsBuildDemo() {
  const [sent, setSent] = useState<string[]>([]);
  const [model, setModel] = useState("flash");
  const [search, setSearch] = useState(false);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <Composer quickActions={AGENT_QUICK_ACTIONS} hasMessages={sent.length > 0} placeholder="问运营助手…" onSend={(text, action) => setSent(current => [...current, action ? `【${action.label}】${text}` : text])}>
        {sent.length > 0 && <ComposerHeader><AttachmentList items={[{ id: "1", name: "11 月发票.pdf", size: 2_400_000 }]} onRemove={() => undefined} /></ComposerHeader>}
        <ComposerInput />
        <ComposerToolbar>
          <ComposerAction label="快捷操作" toggleQuickActions />
          <ComposerAction label="联网搜索" showLabel active={search} onClick={() => setSearch(value => !value)} icon={<span aria-hidden="true" className="size-2 rounded-full bg-current" />} />
          <span className="ml-auto flex items-center gap-2">
            <ComposerModelMenu models={[{ id: "flash", label: "qwen3.8-flash" }, { id: "deep", label: "推理模型" }]} model={model} onModelChange={setModel} />
            <ComposerSend />
          </span>
        </ComposerToolbar>
      </Composer>
      {sent.length > 0 && <p className="text-xs text-fg-grey-500">已发送：{sent.join(" · ")}</p>}
    </div>
  );
}

const HOUR = 3600_000;

export function ConversationListDemo() {
  const [now] = useState(() => Date.now());
  const [current, setCurrent] = useState("a");
  const [items, setItems] = useState<ConversationItem[]>([
    { id: "a", title: "11 月退款分析", preview: "尺码不符占 41%", updatedAt: now - HOUR },
    { id: "b", title: "合同到期提醒", preview: "6 份合同 30 天内到期", updatedAt: now - 2 * HOUR, running: true },
    { id: "c", title: "调整成员权限", updatedAt: now - 26 * HOUR, unread: true },
    { id: "d", title: "季度销售报表", updatedAt: now - 40 * 24 * HOUR, pinned: true },
    { id: "e", title: "供应商对账", updatedAt: now - 4 * 24 * HOUR },
    { id: "f", title: "新员工入职清单", updatedAt: now - 20 * 24 * HOUR },
  ]);
  return (
    <div className="w-full max-w-xs rounded-2xl bg-background p-2 outline outline-1 outline-offset-[-1px] outline-fg-grey-200">
      <ConversationList
        now={now}
        items={items}
        currentId={current}
        searchAfter={5}
        onSelect={id => { setCurrent(id); setItems(list => list.map(item => (item.id === id ? { ...item, unread: false } : item))); }}
        onNew={() => { const id = `n${items.length}`; setItems(list => [{ id, title: "新对话", updatedAt: Date.now() }, ...list]); setCurrent(id); }}
        onRename={(id, title) => setItems(list => list.map(item => (item.id === id ? { ...item, title } : item)))}
        onDelete={id => setItems(list => list.filter(item => item.id !== id))}
        onPin={(id, pinned) => setItems(list => list.map(item => (item.id === id ? { ...item, pinned } : item)))}
      />
    </div>
  );
}

export const POLISH_SEGMENTS = [
  { type: "same" as const, text: "本月退款" },
  { type: "change" as const, id: "1", before: "比较多", after: "128 笔，环比增加 18%", reason: "用数字代替模糊说法" },
  { type: "same" as const, text: "。主要原因是" },
  { type: "change" as const, id: "2", before: "衣服尺码不太对", after: "尺码不符（占 41%）", reason: "统一口径并补充占比" },
  { type: "same" as const, text: "，" },
  { type: "change" as const, id: "3", before: "我们觉得应该", after: "建议", reason: "去掉主观表述" },
  { type: "same" as const, text: "在商品页补充尺码对照表" },
  { type: "change" as const, id: "4", before: "，越快越好", after: "", reason: "删去口语" },
  { type: "same" as const, text: "。" },
];

export function InlineDiffDemo() {
  const [round, setRound] = useState(0);
  const [result, setResult] = useState<string>();
  return (
    <div className={`${box} flex flex-col gap-3`}>
      <InlineDiff key={round} title="润色：退款周报第一段" segments={POLISH_SEGMENTS} onDecisionsChange={() => setResult(undefined)} onApply={setResult} />
      {result && <p className="forge-fade-up rounded-xl bg-fg-grey-50 px-3 py-2 text-sm leading-6 text-fg-black">{result}</p>}
      {result && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => { setResult(undefined); setRound(value => value + 1); }}>重新审</Button>}
    </div>
  );
}

const newsletterRequests: GateRequest[] = [
  { id: "mail", title: "发送试用邀请", requester: "增长助手", risk: "medium", blockedStep: "发送邮件",
    context: "收件人为主动订阅产品更新的 128 位试用客户。仅作演示，不会发送真实邮件。",
    message: "主题：邀请体验新版看板\n\n你好，新版看板已支持保存筛选条件。欢迎试用并告诉我们你的建议。" },
  { id: "access", title: "调整预览权限", requester: "站点助手", risk: "high", blockedStep: "开放预览",
    fields: [{ label: "访问范围", before: "仅团队", after: "持链接的试用客户" }], context: "页面包含未发布的界面截图。请先确认预览范围。" },
  { id: "copy", title: "更新落地页标题", decision: "approved", fields: [{ label: "标题", before: "产品看板", after: "你的团队看板" }] },
];

export function ApprovalGatesDemo() {
  const [requests, setRequests] = useState(newsletterRequests);
  return (
    <div className={`${box} flex flex-col gap-4`}>
      <ApprovalGates title="新版看板发布演练" requests={requests}
        onDecide={(id, decision, message) => setRequests(items => items.map(item =>
          item.id === id && !item.decision ? { ...item, decision, message } : item))} />
      {requests.every(item => item.decision) && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => setRequests(newsletterRequests)}>重新演示</Button>}
    </div>
  );
}

const workLanes = ["调研助手", "代码助手", "部署助手", "支持助手"].map((name, i) => ({ name, id: String(i) }));
const minute = 60000;
const workPeriods: LaneBlock[] = [
  ["市场调研", 0, 0, 36], ["确认样本范围", 0, 36, 59], ["起草简报", 0, 59, 117],
  ["同意在简报中引用客户访谈摘要吗？", 0, 117],
  ["修复结账页", 1, 6, 69], ["确认修改", 1, 69, 78], ["重构账单", 1, 78],
  ["构建新版", 2, 18, 43], ["确认部署", 2, 43, 110], ["发布", 2, 110],
  ["分类", 3, 0, 21], ["回复工单", 3, 21, 85], ["确认回复", 3, 85, 99], ["收件箱", 3, 99],
].map(([title, lane, start, end], i) => ({
  id: String(i), laneId: String(lane), title: String(title), start: Number(start) * minute,
  end: end === undefined ? undefined : Number(end) * minute,
  status: [1, 3, 5, 8, 12].includes(i) ? "waiting" : end === undefined ? "running" : "done",
}));

export function BlockedOnYouDemo() {
  const [now, setNow] = useState(126 * minute);
  const [blocks, setBlocks] = useState(workPeriods);
  const approved = blocks !== workPeriods;
  useEffect(() => {
    if (approved) return;
    const timer = setInterval(() => setNow(value => value + 1000), 1000);
    return () => clearInterval(timer);
  }, [approved]);
  return (
    <div className="flex w-full max-w-4xl flex-col gap-3">
      <BlockedOnYou lanes={workLanes} blocks={blocks} now={now} windowMs={180 * minute} startMinute={540}
        onApprove={id => setBlocks(items => items.map(item => item.id === id ? { ...item, end: now } : item))} />
      {approved && <Button size="sm" className="self-start" variant="tertiary" color="grey" onClick={() => { setNow(126 * minute); setBlocks(workPeriods); }}>重新演示</Button>}
    </div>
  );
}

export function ChangeSummaryDemo() {
  return <ChangeSummary period="本周" className="max-w-lg" items={[
    { id: "active", label: "活跃用户", direction: "up", impact: "positive", description: "增长 6.1%，达到 1.82 万人" },
    { id: "activation", label: "激活率", direction: "up", impact: "positive", description: "升至 41%，提高 3 个百分点" },
    { id: "churn", label: "流失率", direction: "down", impact: "positive", description: "从 2.6% 降至 2.1%" },
    { id: "tickets", label: "支持工单", direction: "up", impact: "negative", description: "增加 14%，共 312 份" },
  ]} />;
}

const initialDecisions: InboxDecision[] = [
  { id: "rollout", question: "向所有用户开放新版引导吗？", context: "近两周的测试中，新用户激活率提高了 6%。", options: ["全面开放", "继续测试"] },
  { id: "design", question: "设计团队的协作工具要续费吗？", context: "12 个席位，每年 1,800 元，5 天后到期。", options: ["保留现有席位", "调整席位"] },
];

export function DecisionInboxDemo() {
  const [items, setItems] = useState(initialDecisions);
  return <div className="flex w-full max-w-lg flex-col gap-3">
    <DecisionInbox items={items} onAnswer={(id, answer) => setItems(rows => rows.map(row => row.id === id ? { ...row, answer } : row))} />
    {items.every(item => item.answer !== undefined) && <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => setItems(initialDecisions)}>重新演示</Button>}
  </div>;
}

function EmptyPreview({ kind }: { kind: "image" | "steps" | "chart" }) {
  return <span aria-hidden="true" className="flex h-20 w-full items-center justify-center rounded-lg bg-fg-grey-50">
    {kind === "image" ? <span className="flex flex-col items-center gap-1"><span className="size-7 rounded-lg bg-fg-grey-200" /><span className="h-1 w-16 rounded bg-fg-grey-300" /><span className="h-1 w-9 rounded bg-fg-grey-200" /></span>
      : kind === "steps" ? <span className="flex flex-col gap-2">{[1,2,3].map(i => <span key={i} className="flex items-center gap-2"><span className="size-2 rounded-full bg-fg-grey-300" /><span className="h-1 w-14 rounded bg-fg-grey-200" /></span>)}</span>
      : <span className="flex h-12 items-end gap-2">{[45,80,60,95].map(height => <span key={height} className="w-3 rounded-t bg-fg-grey-200" style={{ height: height + "%" }} />)}</span>}
  </span>;
}

const dashboardDecisions: DecisionPrompt[] = [
  { id: "empty", title: "新用户第一次打开看板时，显示什么？", context: "客户看板", allowText: true, options: [
    { id: "image", label: "欢迎插图", preview: <EmptyPreview kind="image" /> },
    { id: "steps", label: "设置清单", recommended: true, preview: <EmptyPreview kind="steps" /> },
    { id: "chart", label: "示例数据", preview: <EmptyPreview kind="chart" /> },
  ] },
  { id: "share", title: "允许团队查看这份草稿吗？", context: "预览权限", preview: <p className="text-xs text-fg-grey-700">仅模拟选择，不会修改真实权限。</p>,
    options: [{ id: "allow", label: "批准" }, { id: "deny", label: "拒绝" }] },
];

export function DecisionCardDemo() {
  const [pending, setPending] = useState(dashboardDecisions);
  const [messages, setMessages] = useState<string[]>([]);
  const [reveal, setReveal] = useState(0);
  return <div className="flex w-full max-w-xl flex-col gap-3">
    <div role="log" className="flex flex-col gap-2 text-sm text-fg-grey-700 [overflow-wrap:anywhere]">
      {messages.map((line, i) => <p key={i}>{line}</p>)}
    </div>
    {pending.length ? <DecisionCard pending={pending} reveal={reveal} onAnswer={(id, answer) => {
      const prompt = pending.find(item => item.id === id);
      if (!prompt) return;
      const label = answer.text ?? prompt.options.find(option => option.id === answer.optionIds[0])?.label;
      setMessages(lines => [...lines, prompt.context + " · " + label]);
      setPending(items => items.filter(item => item.id !== id));
    }} /> : <Button className="self-start" size="sm" color="grey" variant="tertiary" onClick={() => { setPending(dashboardDecisions); setMessages([]); }}>重新演示</Button>}
    <ChatInputBar multiline sendOnEnter hasMessages placeholder="输入补充说明…" onSend={message => {
      setMessages(lines => [...lines, message]);
      setReveal(value => value + 1);
    }} />
  </div>;
}

const incidentOptions: DecisionNode[] = [
  { id: "incident", question: "新版上线后结账错误率升至 18%，如何处理？", detail: "过去 12 分钟共出现 2,140 次错误。仅作演练。", branches: [
    { id: "rollback", label: "回退上一版", consequence: "快速恢复结账，暂时下线新功能。", risk: "low", recommended: true, next: "notice" },
    { id: "patch", label: "在线修复", consequence: "保留新功能，预计还需 20 分钟。", risk: "high", next: "traffic" },
  ] },
  { id: "notice", question: "如何通知用户？", branches: [
    { id: "public", label: "更新状态页", consequence: "公开说明恢复情况。", recommended: true },
    { id: "internal", label: "仅通知客服", consequence: "由客服逐一回复受影响的用户。", risk: "medium" },
  ] },
  { id: "traffic", question: "如何控制流量？", branches: [
    { id: "partial", label: "分批发布", consequence: "先验证 5% 的请求。", recommended: true },
    { id: "all", label: "全量发布", consequence: "全部用户立即使用新版本。", risk: "high" },
  ] },
];

export function DecisionLoopDemo() {
  const [threshold, setThreshold] = useState(85);
  return <div className="flex w-full max-w-4xl flex-col gap-3">
    <label className="flex flex-wrap items-center gap-2 text-sm text-fg-black">
      自动处理阈值
      <input type="range" min={70} max={100} value={threshold} onChange={e => setThreshold(Number(e.target.value))} className="min-w-0 flex-1 accent-accent" />
      <output>{threshold}%</output>
    </label>
    <DecisionLoop title="工单分流" event="客户反馈月度订阅重复扣款 38 元，申请退回其中一笔。" model="工单分类模型"
      choices={[
        { label: "退款", score: 0.94, action: "发起退款", count: 41 },
        { label: "咨询", score: 0.04, action: "回复客户", count: 128 },
        { label: "故障", score: 0.02, action: "登记故障", count: 17 },
      ]} checks={[{ label: "金额 38 元 ≤ 50 元", passed: true }, { label: "历史退款 0 次 < 2 次", passed: true }]}
      threshold={threshold / 100} review="转人工复核" feedback={threshold > 94 ? "收集复核意见，校准分类阈值" : "记录处理结果，跟踪客户反馈"} />
  </div>;
}

export function DecisionPipelineDemo() {
  return <DecisionPipeline title="订阅工单处理" className="max-w-4xl" runs={[38, 260].map(amount => ({
    input: "客户申请退回重复扣款 " + amount + " 元",
    calls: [
      { label: "提取", question: "申请金额是多少？", value: amount + " 元", durationMs: 42, costUsd: 0.0002 },
      { label: "核对", question: "存在重复扣款吗？", value: "已重复", durationMs: 65, costUsd: 0.0003 },
      { label: "判断", question: "符合小额退款条件吗？", value: amount <= 50 ? "符合" : "超限", durationMs: 76, costUsd: 0.0003 },
      { label: "路由", question: "交给谁处理？", value: amount <= 50 ? "支付系统" : "客服主管", durationMs: 31, costUsd: 0.0001 },
    ],
    result: amount <= 50 ? "发起退款" : "等待人工审核",
  }))} />;
}

export function DecisionTableDemo() {
  return <DecisionTable title="退款审批" className="max-w-4xl" request="林晓 · 订单 #4821"
    inputs={[{ label: "金额（元）", value: 240 }, { label: "会员等级", value: "金卡" }, { label: "原因", value: "破损" }, { label: "天数", value: 12 }]}
    rules={[
      { conditions: [{ min: 500, excludeMin: true }, null, null, null], output: "复核", next: "客服主管" },
      { conditions: [{ max: 50 }, null, null, { max: 30 }], output: "通过", next: "原路退款" },
      { conditions: [{ min: 50, excludeMin: true, max: 500 }, ["金卡", "白金卡"], null, { max: 60 }], output: "通过", next: "原路退款" },
      { conditions: [null, null, ["破损", "丢失"], { max: 30 }], output: "通过", next: "补发或退款" },
      { conditions: [null, null, ["不再需要"], { min: 14, excludeMin: true }], output: "拒绝", next: "告知客户" },
      { conditions: [null, null, null, { min: 60, excludeMin: true }], output: "拒绝", next: "告知客户" },
      { conditions: [null, null, null, null], output: "复核", next: "创建工单" },
    ]} />;
}

export function DecisionTreeDemo() {
  const [result, setResult] = useState("");
  return <div className="w-full max-w-3xl">
    {result ? <div className="space-y-3">
      <p role="status" className="text-sm [overflow-wrap:anywhere]">已选方案 · {result}</p>
      <Button size="sm" onClick={() => setResult("")}>重新选择</Button>
    </div> : <DecisionTree title="结账故障处理" nodes={incidentOptions}
      onConfirm={(path, custom) => setResult(custom ?? path.map(id => incidentOptions.flatMap(node => node.branches).find(branch => branch.id === id)?.label).join(" → "))} />}
  </div>;
}

const releaseSchedule = [
  { id: "brief", label: "阅读需求", duration: 20, start: 0, end: 16 },
  { id: "copy", label: "撰写文案", duration: 32, start: 16, end: 60, dependsOn: ["brief"] },
  { id: "layout", label: "搭建布局", duration: 45, start: 16, end: 52, dependsOn: ["brief"] },
  { id: "tests", label: "验证交互", duration: 22, start: 60, end: 88, dependsOn: ["copy", "layout"] },
  { id: "review", label: "提交审阅", duration: 15, start: 88, end: 105, dependsOn: ["tests"] },
];

export function DiffTimelineDemo() {
  return <DiffTimeline title="前端助手 · PR #214" autoPlay className="max-w-2xl" edits={[
    { at: 12, file: "theme.ts", removed: [], added: ["export const brand = {", "  radius: 12,", "};"] },
    { at: 40, file: "page.tsx", removed: ["<h1>首页</h1>"], added: ["<header>", "  <h1>项目进度</h1>", "</header>"] },
    { at: 65, file: "summary.tsx", removed: ["return null;"], added: ["return (", "  <section>", "    <ProgressTracker items={tasks} />", "  </section>", ");"] },
    { at: 110, file: "page.tsx", removed: ["<p>暂无数据</p>"], added: ["<Summary />"] },
    { at: 156, file: "theme.ts", removed: ["  radius: 12,"], added: ["  radius: 16,", "  gap: 8,"] },
    { at: 208, file: "summary.test.tsx", removed: [], added: ["test('展示任务', () => {", "  render(<Summary />);", "  expect(screen.getByRole('progressbar')).toBeVisible();", "});"] },
    { at: 240, file: "README.md", removed: ["# 首页"], added: ["# 项目进度", "按空格键勾选任务。"] },
  ]} />;
}

export function GuardrailFunnelDemo() {
  return <GuardrailFunnel title="客服助手 · 护栏演示" className="max-w-2xl" onAllowOnce={() => new Promise<void>(resolve => setTimeout(resolve, 500))}
    ranges={[
      { id: "day", label: "24 小时", requests: 18244, counts: [1604, 2933, 913, 488] },
      { id: "hour", label: "1 小时", requests: 715, counts: [58, 109, 31, 19] },
      { id: "week", label: "7 天", requests: 124590, counts: [9840, 18390, 5290, 3190] },
    ].map(({ counts, ...range }) => ({ ...range, stages: [
      { id: "input", label: "输入检查", kind: "block", affected: counts[0], samples: [
        { id: "input-1", summary: "导出其他租户订单", reason: "请求超出当前租户范围" },
      ] },
      { id: "pii", label: "隐私脱敏", kind: "redact", affected: counts[1], samples: [
        { id: "pii-1", summary: "联系电话 138 **** 1234", reason: "隐藏号码中间四位后继续处理" },
      ] },
      { id: "tools", label: "工具白名单", kind: "tool", affected: counts[2], samples: [
        { id: "refund-481", summary: "退款申请 · 1,240 元", reason: "超过 500 元自动处理上限", allowOnce: true },
        { id: "erase-319", summary: "删除客户记录", reason: "仅有读取权限" },
      ] },
      { id: "output", label: "输出检查", kind: "block", affected: counts[3], samples: [
        { id: "output-1", summary: "对外回复包含内部备注", reason: "内部信息不可对外发送" },
      ] },
    ] }))} />;
}

export function ProgressTrackerDemo() {
  return <ProgressTracker className="max-w-md" autoPlay defaultCompleted={["connect", "create"]} items={[
    { id: "connect", label: "连接工作台" },
    { id: "notify", label: "开启消息通知" },
    { id: "review", label: "查看待处理事项" },
    { id: "sort", label: "整理今日优先级" },
    { id: "create", label: "创建第一个项目" },
  ]} />;
}

export function ScheduledRunsDemo() {
  return <ScheduledRuns className="max-w-5xl" days={["周一", "周二", "周三", "周四", "周五", "周六", "周日"]}
    tasks={[
      { id: "report", label: "项目周报", detail: "汇总本周项目进展", usage: 45 },
      { id: "risk", label: "风险巡检", detail: "核对风险清单", usage: 75 },
      { id: "news", label: "行业简讯", detail: "整理公开动态", usage: 20 },
      { id: "merge", label: "合并历史数据", detail: "按月合并四个季度的记录", usage: 160 },
      { id: "audit", label: "核对季报", detail: "标记异常指标", usage: 80 },
      { id: "summary", label: "会议纪要", detail: "提取会议待办", usage: 35 },
    ]}
    initial={[
      { taskId: "report", usage: 45, session: -1 },
      { taskId: "risk", usage: 75, session: 1 },
      { taskId: "news", usage: 20, session: -1 },
      { taskId: "merge", usage: 80, session: 3 },
      { taskId: "merge", usage: 80, session: 4 },
      { taskId: "audit", usage: 80, session: 6 },
      { taskId: "summary", usage: 35, session: 8 },
    ]} />;
}

export function SelfReviewLoopDemo() {
  return <SelfReviewLoop title="自审 · 项目周报" className="max-w-2xl" threshold={85} limit={3} rounds={[
    { draft: "本周项目取得了不错的进展。", critique: "缺少具体数据和后续行动。", score: 52 },
    { draft: "本周新增 12 个项目，其中 4 个进入复核。", critique: "补充复核期限和负责人。", score: 76 },
    { draft: "本周新增 12 个项目，4 个进入复核。项目组将在周五前提交复核意见。", critique: "数据、负责人和期限明确，可以提交。", score: 93 },
  ]} />;
}

export function ThreatModelDemo() {
  const [fixed, setFixed] = useState<string[]>([]);
  return <ThreatModel className="max-w-4xl" title="客服助手 · 数据流演示" zones={[
    { id: "client", label: "客户端", nodes: [{ id: "user", label: "客户", detail: "在线咨询" }] },
    { id: "internal", label: "企业内网", nodes: [
      { id: "docs", label: "知识库", detail: "帮助文档" },
      { id: "agent", label: "客服助手", detail: "工单分流" },
      { id: "store", label: "客户库", detail: "订单与联系方式" },
    ] },
    { id: "external", label: "第三方服务", nodes: [
      { id: "model", label: "语言模型", detail: "生成回复" },
      { id: "payment", label: "支付服务", detail: "交易核对" },
      { id: "chat", label: "群消息", detail: "协作通知" },
    ] },
  ]} flows={[
    { id: "ticket", from: "user", to: "agent", data: "工单", encrypted: true, personalData: "redacted" },
    { id: "policy", from: "docs", to: "agent", data: "政策", encrypted: true, personalData: "none" },
    { id: "record", from: "store", to: "agent", data: "订单", encrypted: true, personalData: "raw" },
    { id: "prompt", from: "agent", to: "model", data: "手机号", encrypted: true, personalData: "raw", fixed: fixed.includes("prompt"), mitigation: "发送给模型前移除手机号，用工单编号代替。" },
    { id: "pay", from: "agent", to: "payment", data: "交易号", encrypted: true, personalData: "none" },
    { id: "notice", from: "agent", to: "chat", data: "摘要", encrypted: false, personalData: "redacted", fixed: fixed.includes("notice") },
  ]} onMarkFixed={id => setFixed(previous => [...previous, id])} />;
}

const answerExamples = [
  { question: "11 月退款为什么增加了？", text: "11 月共有 128 笔退款，比 10 月增加 20 笔[1]。其中 54 笔与尺码不符有关，集中在新上架的秋冬外套[2][3]。\n\n建议先补充外套的实测尺寸，再观察下一周的退款原因[4]。", alt: "先检查新款外套的尺码说明[3]。11 月退款共 128 笔[1]，其中 54 笔涉及尺码[2]。可以按商品补齐尺寸表后再复盘[4]。" },
  { question: "哪些商品需要优先处理？", text: "先处理秋冬外套。该品类在尺码不符的退款中占比最高[2][3]。", alt: "优先核对秋冬外套的版型和详情页尺寸[3]，再对照退款原因表验证效果[2]。" },
  { question: "下周怎么验证效果？", text: "分别统计修改前后一周因尺码不符产生的退款笔数和订单量，比较退款率[4]。", alt: "按同一商品分组，对比修改前后各七天的尺码退款率[4]。" },
];
const answerSources = [
  { id: 1, domain: "订单中心", title: "月度退款汇总", quote: "10 月 108 笔，11 月 128 笔。" },
  { id: 2, domain: "客服工作台", title: "退款原因统计", quote: "11 月尺码不符共 54 笔。" },
  { id: 3, domain: "商品库", title: "秋冬外套明细", quote: "新款外套为尺码退款最多的品类。" },
  { id: 4, domain: "运营手册", title: "商品复盘指南", quote: "补全实测数据后，按周比较同款商品退款率。" },
];

export function AIAnswerDemo() {
  const [item, setItem] = useState(answerExamples[0]);
  const [alternate, setAlternate] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const answer = alternate ? item.alt : item.text;
  return <div className="w-full max-w-2xl">
    <AIAnswer question={item.question} text={answer} sources={answerSources.filter(source => answer.includes("[" + source.id + "]"))}
      followUps={answerExamples.filter(other => other !== item).map(other => other.question)}
      onFollowUp={question => { setItem(answerExamples.find(other => other.question === question)!); setAlternate(false); setFeedback(null); }}
      onRegenerate={() => { setAlternate(!alternate); setFeedback(null); }} onFeedback={setFeedback} />
    {feedback && <p role="status" className="mt-2 text-xs text-fg-grey-700">{feedback === "up" ? "已标记为有帮助" : "已标记为需要改进"}</p>}
  </div>;
}

const steeringLabels = ["读取季度报表", "核对财务口径", "汇总收入与成本", "复核异常项", "起草报告"];
function initialSteering() {
  return {
    current: 1, paused: false, seconds: 0, sequence: 1,
    queue: [{ id: "1", text: "使用 2025 年审计数据" }],
    steps: steeringLabels.map(label => ({ label, id: label, applied: [] as SteeringNote[] })),
  };
}

export function AgentSteeringDemo() {
  const [run, setRun] = useState(initialSteering);
  const finished = run.current === run.steps.length;
  useEffect(() => {
    if (run.paused || finished) return;
    const timer = setInterval(() => setRun(prev => {
      if (prev.paused || prev.current >= prev.steps.length) return prev;
      if (prev.seconds < 11) return { ...prev, seconds: prev.seconds + 1 };
      const current = prev.current + 1;
      return { ...prev, current, seconds: 0, queue: [], steps: prev.steps.map((step, i) => i === current ? { ...step, applied: prev.queue } : step) };
    }), 1000);
    return () => clearInterval(timer);
  }, [run.paused, finished]);
  return <div className="w-full max-w-lg">
    <AgentSteering title="编写季度经营报告" current={run.current} queue={run.queue} paused={run.paused}
      steps={run.steps.map((step, i) => ({ ...step, durationMs: (i < run.current ? 12 : run.seconds) * 1000 }))}
      onPauseChange={paused => setRun(prev => ({ ...prev, paused }))}
      onQueue={text => setRun(prev => ({ ...prev, sequence: prev.sequence + 1, queue: [...prev.queue, { id: String(prev.sequence + 1), text }] }))}
      onRemove={id => setRun(prev => ({ ...prev, queue: prev.queue.filter(note => note.id !== id) }))}
      onInterrupt={(text, id) => setRun(prev => ({
        ...prev, seconds: 0, sequence: prev.sequence + 1, queue: prev.queue.filter(note => note.id !== id),
        steps: prev.steps.map((step, i) => i !== prev.current ? step : { ...step, applied: [...step.applied, { id: id ?? String(prev.sequence + 1), text }] }),
      }))} />
    {finished && <Button className="mt-3" size="sm" onClick={() => setRun(initialSteering())}>重新演练</Button>}
  </div>;
}

export function AgentRoadmapDemo() {
  return <AgentRoadmap title="投后季度工作排期" className="max-w-4xl" today="2026-06-09" tasks={[
    { id: "reports", label: "提取季度财报", start: "2026-04-06", due: "2026-05-22", forecast: "2026-06-16", progress: 86, milestones: ["2026-04-20"] },
    { id: "metrics", label: "回填经营指标", start: "2026-06-17", due: "2026-07-08", progress: 0, dependsOn: ["reports"] },
    { id: "risk", label: "巡检经营风险", start: "2026-04-20", due: "2026-06-24", progress: 64, waitingFor: "确认两家企业的预警阈值", milestones: ["2026-05-11", "2026-06-17"] },
    { id: "review", label: "复核尽调材料", start: "2026-05-04", due: "2026-06-29", forecast: "2026-07-05", progress: 60 },
    { id: "brief", label: "生成投委会简报", start: "2026-07-09", due: "2026-07-24", progress: 0, dependsOn: ["risk", "review", "metrics"] },
    { id: "portfolio", label: "统计组合收益", start: "2026-04-06", due: "2026-06-08", progress: 100 },
  ]} />;
}

export function PlanVsActualDemo() {
  const [elapsed, setElapsed] = useState(35);
  const [running, setRunning] = useState(false);
  const finished = elapsed >= 105;
  useEffect(() => {
    if (!running || finished) return;
    const timer = setInterval(() => setElapsed(value => Math.min(105, value + 1)), 180);
    return () => clearInterval(timer);
  }, [running, finished]);
  return <div className="flex w-full max-w-3xl flex-col gap-3">
    <PlanVsActual title="上线定价页" now={elapsed * 1000} cost={`$ ${(elapsed * 0.02).toFixed(2)}`}
      steps={releaseSchedule.map(step => ({ ...step, duration: step.duration * 1000,
        start: elapsed >= step.start ? step.start * 1000 : undefined,
        end: elapsed >= step.end ? step.end * 1000 : undefined }))} />
    <Button size="sm" variant="tertiary" color="grey" className="self-start" onClick={() => {
      if (finished) { setElapsed(0); setRunning(true); } else setRunning(!running);
    }}>{finished ? "重新播放" : running ? "暂停" : "播放演练"}</Button>
  </div>;
}

const reviewRequests: ReviewRequest[] = [
  { id: "labels", title: "补充工单分类", source: "支持助手", risk: "low", content: "给 14 条工单添加“账单”标签。" },
  { id: "notice", title: "确认服务恢复公告", source: "值班助手", risk: "high", content: "结账服务已恢复，所有订单均已成功处理。", flag: { excerpt: "所有订单", note: "最后 12 笔仍在对账，建议先核实处理状态。" } },
  { id: "plan", title: "修改产品简报", source: "运营助手", risk: "medium", content: "新版看板将于周五上线。", flag: { excerpt: "周五", note: "产品日历暂未锁定上线日期。" } },
];

export function ReviewCenterDemo() {
  const [history, setHistory] = useState<ReviewResult[]>([]);
  const last = history[history.length - 1];
  return <div className="flex w-full max-w-4xl flex-col gap-3">
    <ReviewCenter title="内容审核演练" pending={reviewRequests.filter(row => !history.some(item => item.id === row.id))}
      reviewed={history.length} onReview={result => setHistory(items => [...items, result])}
      onUndo={last ? () => setHistory(items => items.slice(0, -1)) : undefined} />
    <p role="status" className="text-xs text-fg-grey-700 [overflow-wrap:anywhere]">{last ? last.action === "approve" ? "已批准 · " + last.content : "已拒绝 · " + last.reason : "本地演练，不会实际发布内容。"}</p>
  </div>;
}

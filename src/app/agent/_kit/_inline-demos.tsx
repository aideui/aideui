"use client";

import { useEffect, useRef, useState } from "react";
import {
  AgentCodeBlock,
  AgentDiffTable,
  AgentFlowchart,
  ButtonGroup,
  CommandSearch,
  ContextCards,
  InsightCards,
  RecommendationCard,
  StreamingAnswer,
  ToolCall,
  ToolCallGroup,
  type ToolCallStatus,
} from "@aideui/core";
import { CalendarLinear, DocumentTextLinear, FolderOpenLinear, ListCheckLinear, ChatRoundLineLinear } from "@aideui/core/icons";
import { StreamingAnswerDemo } from "./_streaming-demo";
import { CODE_DIFF, CODE_LINES, DIFF_ROWS } from "./_agent-data";

const strategies = [
  { id: "incremental", label: "增量同步", hint: "昨天以来只有 4% 的行发生变化。只同步变更行，预计节省 40 分钟。", confidence: "high" },
  { id: "full", label: "全量同步", hint: "逐行重建索引，预计需要 48 分钟。适用于字段结构发生变化的情况。", confidence: "review" },
  { id: "later", label: "夜间同步", hint: "将同步推迟至凌晨两点，目前还没有夜间负载数据。", confidence: "none" },
] as const;

export function RecommendationDemo() {
  const [id, select] = useState<string>("incremental");
  const [accepted, accept] = useState(false);
  const choice = strategies.find(option => option.id === id)!;
  return (
    <div className="w-full max-w-lg">
      <RecommendationCard compact title={`智能建议 · ${choice.label}`} body={choice.hint}
        confidence={choice.confidence} alternatives={[...strategies]} selectedAlternativeId={id}
        onSelectAlternative={select} acceptLabel={`接受${choice.label}`} accepted={accepted}
        onAccept={() => accept(true)} onUndo={() => accept(false)} />
    </div>
  );
}

export function StreamingAnswerDocDemo() {
  return (
    <div className="flex w-full max-w-3xl flex-col gap-8">
      <div className="w-full max-w-lg">
        <StreamingAnswer text="开心果口味增长最快，本月销量提升了 23%。" sources={[{ name: "销量数据", domain: "scoopdata.io" }, { name: "趋势指标", domain: "trends.google.com" }]} followUps={["冬季哪些口味最畅销"]} />
      </div>
      <StreamingAnswerDemo />
    </div>
  );
}

export function ContextCardsDemo() {
  return (
    <div className="w-full max-w-lg">
      <ContextCards total={32} chunks={[{ id: "1", title: "供应商准入规则", body: "新增乳制品供应商前，须核验冷链认证，才可加入补货流程。", sourceKind: "PDF", sourceLabel: "乳品供应商入驻流程.pdf", charCount: 290 }]} />
    </div>
  );
}

export function InsightCardsDemo() {
  return (
    <div className="w-full max-w-lg">
      <InsightCards
        cards={[
          { id: "weekend", title: "周末销售速度", body: "薄荷巧克力在周六的销量已接近开心果。", prompt: "调整周末冷柜库存", chart: { kind: "spark", series: [{ name: "薄荷", values: [42, 48, 61, 74, 88, 94], tone: "violet" }] } },
          { id: "mix", title: "口味组合", body: "坚果巧克力口味的周销量已低于 40 份。", prompt: "下架坚果巧克力口味", chart: { kind: "bars", values: [86, 72, 54, 28, 41] } },
          { id: "share", title: "销量占比", body: "开心果仍是当季主力口味。", chart: { kind: "segments", items: [{ label: "开心果", pct: 46, tone: "violet" }, { label: "薄荷", pct: 31, tone: "green" }, { label: "其他", pct: 23, tone: "yellow" }] } },
        ]}
      />
    </div>
  );
}

export function AgentCodeBlockDemo() {
  return <div className="w-full max-w-2xl"><AgentCodeBlock filename="lib/reorder.ts" lines={CODE_LINES} diff={CODE_DIFF} /></div>;
}

export function AgentDiffTableDemo() {
  return (
    <div className="w-full max-w-2xl">
      <AgentDiffTable title="口味排期" columns={[{ key: "flavor", label: "口味" }, { key: "scoops", label: "每周销量" }, { key: "action", label: "操作" }]} rows={DIFF_ROWS} />
    </div>
  );
}

export function AgentFlowchartDemo() {
  return (
    <div className="w-full max-w-lg">
      <AgentFlowchart
        title="补货流程"
        nodes={[
          { id: "spike", kind: "trigger", title: "周末收银数据峰值", body: "薄荷巧克力销量超过 80 份。" },
          { id: "check", kind: "condition", title: "是否存在缺货风险？", body: "交货周期超过 5 天。" },
          { id: "draft", kind: "action", title: "起草补货单", body: "华丰食品，交货周期 7 天。" },
        ]}
        edges={[{ from: "spike", to: "check", label: "始终执行" }, { from: "check", to: "draft", label: "存在缺货风险时" }]}
      />
    </div>
  );
}

export function CommandSearchDemo() {
  const [open, setOpen] = useState(true);
  const [result, setResult] = useState("");
  const launch = useRef<HTMLButtonElement>(null);
  const [reopen, setReopen] = useState(false);
  useEffect(() => { if (!open) launch.current?.focus(); }, [open]);
  return (
    <div className="w-full max-w-lg">
      {open ? <CommandSearch menuShortcuts autoFocus={reopen}
        onDismiss={() => setOpen(false)} onSelect={item => setResult(`已选择「${item.label}」`)}
        items={[
          { id: "draft", label: "起草周报", hint: "文档", icon: <DocumentTextLinear size={16} color="var(--accent)" />, group: "建议" },
          { id: "ask", label: "询问助手", hint: "AideUI", icon: <ChatRoundLineLinear size={16} />, group: "建议" },
          { id: "task", label: "创建采购任务", hint: "任务", icon: <ListCheckLinear size={16} />, group: "建议" },
          { id: "pos", label: "打开销售报表", hint: "文件", icon: <FolderOpenLinear size={16} />, group: "建议" },
          { id: "meet", label: "安排会议", hint: "日历", icon: <CalendarLinear size={16} />, group: "建议" },
          { id: "plan", label: "起草项目计划", icon: <ListCheckLinear size={16} />, group: "规划" },
          { id: "compare", label: "对比上季度数据", icon: <DocumentTextLinear size={16} />, group: "数据" },
          { id: "export", label: "导出销售报表", icon: <FolderOpenLinear size={16} />, group: "数据" },
        ]}
      /> : <button type="button" ref={launch} onClick={() => { setReopen(true); setOpen(true); }}>打开命令菜单</button>}
      <p role="status" className="mt-2 text-xs text-fg-grey-700">{result}</p>
    </div>
  );
}

const TOOL_STATES = ["成功", "运行中", "失败重试", "待确认"] as const;

/** One ToolCall per state; retry and approval play through to their result. */
export function ToolCallStatesDemo() {
  const [state, setState] = useState(0);
  const [group, setGroup] = useState<{ status: "error" | "running" | "success"; startedAt?: number }>({ status: "error" });
  useEffect(() => {
    if (group.status !== "running") return;
    const timeout = setTimeout(() => setGroup({ status: "success" }), 1400);
    return () => clearTimeout(timeout);
  }, [group.status]);
  const [run, setRun] = useState<{ status: ToolCallStatus; startedAt?: number; note?: string }>({ status: "success" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const later = (next: typeof run, delay: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setRun(next), delay); };
  const pick = (index: number) => {
    clearTimeout(timer.current);
    setState(index);
    const now = Date.now();
    setRun([{ status: "success" as const }, { status: "running" as const, startedAt: now }, { status: "error" as const }, { status: "awaiting-approval" as const }][index]);
  };
  const retry = () => { setRun({ status: "running", startedAt: Date.now() }); later({ status: "success", note: "重试成功" }, 1400); };
  const approve = () => { setRun({ status: "running", startedAt: Date.now() }); later({ status: "success", note: "已发起退款" }, 1200); };
  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <div className="max-w-full overflow-x-auto"><div className="w-fit"><ButtonGroup ariaLabel="调用状态" shape="pill" color="black" items={TOOL_STATES.map(label => ({ label }))} activeIndex={state} onChange={pick} /></div></div>
      {state < 3 ? (
        <ToolCall
          name="export_excel"
          summary="11 月退款明细"
          status={run.status}
          startedAt={run.startedAt}
          duration={run.status === "success" ? 2310 : undefined}
          args={{ month: "2026-11", type: "refund" }}
          result={run.status === "success" ? { file: "退款明细-11月.xlsx", rows: 128, columns: ["订单编号", "商品名称", "下单日期", "退款日期", "退款金额", "退款原因"] } : undefined}
          error={run.status === "error" ? "导出服务超时（30 秒）" : undefined}
          onRetry={retry}
        />
      ) : (
        <ToolCall
          name="create_refund"
          title="发起退款"
          summary="订单 1024 · ¥860"
          status={run.status}
          startedAt={run.startedAt}
          args={{ orderId: "1024", amount: 860 }}
          result={run.status === "success" ? { refundId: "RF-3381" } : undefined}
          approvalReason="金额超过 500 元，需要你确认。"
          onApprove={approve}
          onDeny={() => setRun({ status: "denied", note: "已拒绝，没有改动" })}
        />
      )}
      <p role="status" className="text-xs text-fg-grey-700">{run.note ?? (run.status === "error" ? "点“重试”看失败后的恢复" : run.status === "awaiting-approval" ? "点“允许”或“拒绝”看结果" : " ")}</p>
      <div className="flex flex-col gap-2 border-t border-fg-grey-200 pt-4">
        <span className="text-xs font-semibold text-fg-grey-700">分组调用：一轮里的多次调用折成一行，点开看每一次</span>
        <ToolCallGroup count={3} status={group.status}>
          <ToolCall variant="row" name="search_orders" summary="本月退款" status="success" duration={1240} args={{ month: "2026-11" }} result={{ total: 128 }} />
          <ToolCall variant="row" name="get_customer" summary="C-20931" status="success" duration={620} args={{ id: "C-20931" }} result={{ name: "华东分公司" }} />
          <ToolCall variant="row" name="export_excel" summary="退款明细" status={group.status} startedAt={group.startedAt}
            duration={group.status === "success" ? 1400 : undefined}
            result={group.status === "success" ? { rows: 128 } : undefined}
            error={group.status === "error" ? "导出服务超时（30 秒）" : undefined}
            onRetry={() => setGroup({ status: "running", startedAt: Date.now() })} />
        </ToolCallGroup>
      </div>
    </div>
  );
}

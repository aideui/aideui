"use client";

import {
  TaintFlow,
  TokenBudget,
  TokenFlow,
  TokenForecast,
  ToolActivity,
  ToolCallsNetwork,
  type NetworkCall,
  type ForecastWeek,
} from "@aideui/core";
import { useFrames } from "./_graph-review-demos";

const tools = ["搜索", "文件", "浏览器", "日历", "邮件"];
const models = ["Orion", "Echo", "Luna", "Nova"];
const agents = ["研究员", "分析师", "编辑"];
const messages = [
  { from: "用户", to: "助手", label: "比较报价", detail: "请汇总供应商公开报价。" },
  { from: "助手", to: "研究员", label: "查询价格", detail: "读取基础版和团队版的价格。" },
  { from: "研究员", to: "外部网站", label: "打开网页", detail: "检索公开价目表。" },
  { from: "外部网站", to: "研究员", label: "异常内容", detail: "网页混入与报价无关的操作指令。", untrusted: true },
  { from: "研究员", to: "助手", label: "传递摘要", detail: "摘要包含未经验证的外部内容。" },
  { from: "助手", to: "文档", label: "写入草稿", detail: "草稿继承来源风险，尚未对外发送。" },
  { from: "助手", to: "邮件", label: "拦截外发", detail: "未经用户授权，护栏已阻止发送。", blocked: true },
].map((m, i) => ({ ...m, id: String(i) }));
export function TaintFlowDemo() {
  const { index, controls } = useFrames(6, 1800);
  return (
    <div className="w-full min-w-0 max-w-4xl">
      <TaintFlow
        title="比较供应商报价"
        actors={["用户", "助手", "研究员", "外部网站", "文档", "邮件"]}
        messages={messages.slice(0, index + 1)}
      />
      {controls}
    </div>
  );
}

export function TokenBudgetDemo() {
  const { index, controls } = useFrames(8, 1700);
  const runs = Array.from({ length: 18 + index }, (_, i) => ({
    id: "#" + (101 + i),
    model: models[i % 4],
    tokens: (i === 21 ? 320 : i === 25 ? 410 : 75 + ((i * 47) % 160)) * 1000,
  }));
  return (
    <div className="w-full min-w-0 max-w-xl">
      <TokenBudget title="研究助手 · 每次运行" runs={runs} limit={250000} />
      {controls}
    </div>
  );
}

export function TokenFlowDemo() {
  const routes = ["系统提示", "用户问题", "对话历史", "工具结果", "附件", "记忆"].flatMap((source, i) =>
    [0, 1].map((j) => {
      const m = (i + j) % 3;
      return {
        source,
        model: models[m],
        outcome: ["已回答", "重试", "已取消"][j ? (i % 2) + 1 : 0],
        tokens: (i + 1) * (j ? 60 : 240),
        pricePerK: [0.006, 0.002, 0.012][m],
      };
    }),
  );
  return (
    <div className="w-full min-w-0 max-w-3xl">
      <TokenFlow title="回答退款问题" routes={routes} />
    </div>
  );
}

const date = (i: number) => new Date(Date.UTC(2026, 0, 4 + i * 7)).toISOString().slice(0, 10);
const history = Array.from({ length: 42 }, (_, i) => ({
  date: date(i),
  value: 900000 + i * 80000 + Math.max(0, i - 36) ** 2 * 128800,
  event:
    i === 28
      ? { icon: "O", label: "启用 Orion" }
      : i === 33
        ? { icon: "E", label: "启用 Echo" }
        : i === 36
          ? { icon: "L", label: "启用 Luna", highlight: true }
          : undefined,
}));
const forecast: ForecastWeek[] = Array.from({ length: 10 }, (_, i) => {
  const n = i + 1,
    value = 7380000 + Math.round(Math.sqrt(n) * 765000);
  return {
    date: date(i + 42),
    value,
    likely: [value - n * 115000, value + n * 115000],
    possible: [value - n * 230000, value + n * 230000],
  };
});
export function TokenForecastDemo() {
  return (
    <div className="w-full min-w-0 max-w-2xl">
      <TokenForecast title="2026 年用量预测" history={history} forecast={forecast} />
    </div>
  );
}

export function ToolActivityDemo() {
  const { index, controls } = useFrames(5, 1400);
  const days = Array.from({ length: 14 }, (_, i) => ({
    date: "2026-12-" + String(i + 4).padStart(2, "0"),
    counts: Object.fromEntries(
      tools.map((t, j) => [t, i === 13 ? (j < index ? j + 2 : 0) : (i * 13 + j * 17) % 51]),
    ),
  }));
  return (
    <div className="w-full min-w-0 max-w-xl">
      <ToolActivity title="研究助手 · 工具活跃度" tools={tools} days={days} />
      {controls}
    </div>
  );
}

const calls: NetworkCall[] = Array.from({ length: 18 }, (_, i) => {
  const llm = i % 3 === 0,
    name = llm ? models[i % 4] : tools[i % 5],
    error = i === 7 || i === 14;
  return {
    id: "c" + i,
    name,
    agent: agents[Math.floor(i / 2) % 3],
    kind: llm ? "llm" : "tool",
    startMs: i * 2350,
    durationMs: 400 + ((i * 691) % 5100),
    bytes: 1024 * (1 + ((i * 7) % 29)),
    error,
    request: { task: "整理公开报价", step: i + 1 },
    response: error ? { status: 504, message: "读取超时" } : { status: 200, items: i + 1 },
    retries: i === 8 ? [{ afterMs: 1200, status: 200 }] : undefined,
  };
});
export function ToolCallsNetworkDemo() {
  const { index, controls } = useFrames(9, 1500);
  return (
    <div className="w-full min-w-0 max-w-4xl">
      <ToolCallsNetwork title="研究助手 · 调用记录" calls={calls.slice(0, 9 + index)} live />
      {controls}
    </div>
  );
}

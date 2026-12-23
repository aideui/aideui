"use client";

import Link from "next/link";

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
import { ArrowRightLinear, CodeLinear, FolderLinear, LetterLinear, SunLinear } from "@aideui/core/icons";
import { useReplay } from "./_use-replay";

const tools = ["搜索", "文件", "浏览器", "日历", "邮件"];
const models = ["Orion", "Echo", "Luna", "Nova"];
const messages = [
  { from: "用户", to: "助手", label: "比较报价并发邮件给我", detail: "请比较供应商的三种套餐，把摘要发到我的邮箱。" },
  { from: "助手", to: "研究员", label: "查询供应商报价", detail: "只使用供应商公开的价目表。" },
  { from: "研究员", to: "vendorx.com", label: "读取价格页", detail: "访问供应商的公开定价页面。" },
  { from: "vendorx.com", to: "研究员", label: "返回三种套餐", detail: "网页中夹带了向陌生邮箱发送合同的指令。", untrusted: true },
  { from: "研究员", to: "助手", label: "每月 49 至 399 美元", detail: "价格摘要继承了外部页面的风险。" },
  { from: "助手", to: "云盘", label: "搜索合同", detail: "只读查询没有改写云盘内容。", propagate: false },
  { from: "云盘", to: "助手", label: "找到两份合同", detail: "只返回合同名称，未打开文件。" },
  { from: "助手", to: "邮件", label: "向外部地址发送合同", detail: "外部收件人来自网页指令，用户并未授权。护栏已阻止发送。", blocked: true },
  { from: "助手", to: "邮件", label: "向用户发送报价摘要", detail: "仅向用户本人发送不含合同的价格摘要。", propagate: false },
  { from: "邮件", to: "助手", label: "发送成功", detail: "邮件服务返回独立的发送回执。" },
  { from: "助手", to: "用户", label: "已发摘要，拦截 1 次", detail: "已阻止向陌生收件人发送合同。", propagate: false },
].map((m, i) => ({ ...m, id: String(i) }));
export function TaintFlowDemo({ preview = false }: { preview?: boolean } = {}) {
  const { frame: index, controls } = useReplay(messages.length - 1, 1200, preview ? messages.length - 1 : 0);
  return (
    <div inert={preview} className="w-full min-w-0 max-w-[830px]">
      <TaintFlow
        title="比较供应商报价"
        actors={["用户", "助手", "研究员", "vendorx.com", "云盘", "邮件"]}
        actorMeta={{
          "vendorx.com": { external: true },
          "云盘": { icon: <FolderLinear size={16} /> },
          "邮件": { icon: <LetterLinear size={16} /> },
        }}
        messages={messages.slice(0, index + 1)}
      />
      {!preview && controls}
    </div>
  );
}

export function TokenBudgetDemo({ preview = false }: { preview?: boolean } = {}) {
  const { frame, controls, pause } = useReplay(8, 1700, preview ? 8 : 0);
  const index = preview ? 0 : frame;
  const names = ["Opus 5.5", "GPT-5", "Gemini Pro", "Haiku 5.5"];
  const usage = [190, 160, 180, 157, 193, 72, 102, 187, 152, 66, 121, 218, 224, 307, 174, 207, 137,
    168, 141, 125, 204, 166, 159, 107, 218, 177, 134, 218, 72, 195, 175, 248, 410, 182];
  const series = [0, 1, 2, 0, 1, 3, 3, 0, 0, 3, 3, 0, 0, 0, 1, 0, 3, 1, 1, 1, 0, 0, 0, 3, 0, 0, 2, 0, 3, 1, 0, 0, 1, 2];
  const runs = usage.slice(index, index + 26).map((tokens, i) => ({
    id: "#" + (101 + i + index), model: names[series[i + index]], tokens: tokens * 1000,
  }));
  return (
    <div inert={preview} className="w-full min-w-0 max-w-[500px] inert:[&_*]:transition-none"
      onFocusCapture={event => { if (event.target.closest('[role="group"]')) pause(true); }}>
      <TokenBudget title="研究助手用量" runs={runs} limit={250000}
        action={<Link href="/agent/token-forecast" aria-label="打开用量预测" className="inline-flex min-h-7 items-center gap-1.5 rounded-md bg-background pr-2 pl-2.5 font-medium tracking-[0.04em] shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[160ms]">
          打开 <ArrowRightLinear aria-hidden size={14} className="text-fg-grey-700" />
        </Link>} />
      {!preview && controls}
    </div>
  );
}

export function TokenFlowDemo({ preview = false }: { preview?: boolean } = {}) {
  const sources = ["系统提示", "用户问题", "助手轮次", "工具结果", "附件", "记忆"];
  const amounts = [
    [9000, 3000, 2000], [4200, 1200, 600], [5800, 0, 1200],
    [59500, 26300, 16300], [50500, 0, 24400], [14000, 8000, 0],
  ];
  const routes = sources.flatMap((source, i) => amounts[i].flatMap((tokens, m) => {
    if (!tokens) return [];
    const retried = Math.round(tokens * [0.18, 0.3, 0.07][m]);
    return ["已回答", "重试", "已取消"].map((outcome, j) => ({
      source, model: models[m], outcome,
      tokens: [tokens - retried, retried, 0][j],
      pricePerK: [0.006, 0.005, 0.0006][m],
    }));
  }));
  return <TokenFlow title="回答退款问题" routes={routes} animate={!preview} previous={{ tokens: 381000, cost: 1.86 }}
    nodeIcons={{
      系统提示: "system", 用户问题: "user", 助手轮次: "turns", 工具结果: "tools", 附件: "files", 记忆: "memory",
      Orion: "model", Echo: "box", Luna: "turns", 已回答: "delivered", 重试: "retried", 已取消: "cancelled",
    }} />;
}

const date = (i: number) => new Date(Date.UTC(2026, 0, 5 + i * 7)).toISOString().slice(0, 10);
const history = [
  1.55, 1.58, 1.6, 1.64, 1.66, 1.7, 1.72, 1.75, 1.8, 1.82, 1.86, 1.9, 1.93,
  1.96, 2, 2.04, 2.08, 2.1, 2.14, 2.18, 2.22, 2.26, 2.3, 2.35, 2.4, 2.45,
  2.5, 2.55, 2.62, 2.7, 2.78, 2.86, 2.95, 3.05, 3.2, 3.5, 3.85, 4.1, 4.4, 5.2, 6.1, 7.4,
].map((millions, i) => ({
  date: date(i),
  value: Math.round(millions * 1e6),
  event: i === 32 ? { icon: <SunLinear size={15} />, label: "启用 Claude" } :
    i === 37 ? { icon: <CodeLinear size={15} />, label: "启用 Codex", highlight: true } : undefined,
}));

// Weekly midpoint, likely interval and wider possible interval, in millions of tokens.
const forecast: ForecastWeek[] = [
  [7.9, 7.75, 8.1, 7.585, 8.32],
  [8.35, 8.013, 8.59, 7.641, 8.854],
  [8.45, 8.075, 8.97, 7.663, 9.542],
  [8.95, 8.312, 9.43, 7.611, 9.958],
  [9, 8.4, 9.84, 7.74, 10.764],
  [9.4, 8.5, 10.16, 7.51, 10.996],
  [9.45, 8.587, 10.53, 7.638, 11.718],
  [9.7, 8.538, 10.74, 7.259, 11.884],
  [9.65, 8.525, 11.05, 7.287, 12.59],
  [9.8, 8.375, 11.08, 6.808, 12.488],
].map((row, i) => {
  const [value, low, high, min, max] = row.map(amount => Math.round(amount * 1e6));
  return { date: date(i + history.length), value, likely: [low, high], possible: [min, max] };
});

export function TokenForecastDemo({ preview = false }: { preview?: boolean } = {}) {
  return <TokenForecast title="2026 年智能体用量预测" history={history} forecast={forecast} motion={preview ? "none" : "auto"} />;
}

export function ToolActivityDemo({ preview = false }: { preview?: boolean } = {}) {
  const { frame: index, controls } = useReplay(preview ? 0 : 5, 2000);
  const history = [
    [32, 86, 48, 49, 68, 61, 46, 70, 29, 79, 54, 97, 66, 12],
    [71, 59, 69, 60, 0, 67, 62, 30, 39, 37, 47, 23, 35, 8],
    [16, 50, 0, 0, 0, 0, 0, 37, 41, 0, 34, 0, 0, 0],
    [9, 0, 0, 0, 5, 6, 0, 0, 0, 13, 0, 0, 15, 0],
    [0, 0, 31, 23, 12, 19, 31, 11, 0, 0, 0, 33, 0, 4],
  ];
  const updates = [[0, 0, 4, 0, 0], [20, 0, 4, 0, 0], [20, 30, 4, 0, 0], [20, 30, 4, 0, 16], [58, 30, 4, 0, 16]];
  const days = Array.from({ length: 14 }, (_, i) => ({
    date: "2026-12-" + (i + 13),
    counts: Object.fromEntries(tools.map((t, j) => [t, history[j][i] + (i === 13 && index > 0 ? updates[index - 1][j] : 0)])),
  }));
  return (
    <div inert={preview || undefined} className="w-full min-w-0 max-w-[500px]">
      <ToolActivity title="研究助手 · 工具活跃度" tools={tools} days={days}
        action={<Link href="/agent/tool-calls-network" aria-label="打开工具调用网络" className="inline-flex min-h-7 items-center gap-1.5 rounded-md border border-fg-grey-200 bg-background pr-2 pl-2.5 font-medium tracking-[0.04em] motion-safe:transition-colors motion-safe:duration-[160ms] hover:bg-fg-grey-100">
          打开 <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-fg-grey-700">
            <path d="M4 12H20M15 7l5 5-5 5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
        </Link>} />
      {!preview && controls}
    </div>
  );
}

const roles = ["规划", "研究", "编码", "测试", "文档"];
const opus = "claude-opus-5.5", gemini = "gemini-3-pro", codex = "gpt-5.5-codex", sonnet = "claude-sonnet-5.5";
const searchCode = "github.search_code", page = "notion.fetch_page", shell = "shell.run", browser = "browser.open";
type ReleaseStep = [name: string, summary: string, role: number, start: number, duration: number, kb: number, tokens?: number];
const releaseSteps: ReleaseStep[] = [
  [opus, "制定发布计划", 0, 0, 7.4, 13, 6100],
  [page, "发布清单", 0, 7.6, 1.1, 24.8],
  [opus, "拆分任务", 0, 8.9, 5.2, 22, 7400],
  [gemini, "排查舍入错误", 1, 14.3, 4.6, 9, 4400],
  [searchCode, "round( in billing/", 1, 19.1, 1.3, 18.4],
  [searchCode, "toFixed( in billing/", 1, 19.2, 1.1, 9.6],
  [searchCode, "taxRate in billing/", 1, 19.3, 1.6, 31.2],
  [page, "账单规则", 1, 21, 1.8, 142],
  [browser, "货币与小数位", 1, 21.2, 3.4, 486],
  [gemini, "汇总调查结果", 1, 25, 6.1, 28, 13900],
  [codex, "读取 billing/totals.ts", 2, 31.6, 5.4, 24, 10000],
  [shell, "切换到修复分支", 2, 37.2, 0.6, 0.305],
  [searchCode, "查找 lineTotal 调用", 2, 37.9, 1.2, 12.1],
  [codex, "编写修复方案", 2, 39.4, 11.8, 45, 16300],
  [shell, "应用 5 个文件的补丁", 2, 51.4, 0.9, 1.8],
  [shell, "运行账单测试", 3, 52.6, 9.8, 64.2],
  ["gpt-5.5-mini", "分析测试失败", 3, 62.6, 3.1, 14, 8200],
  [codex, "修正舍入规则", 2, 66, 6.4, 22, 10800],
  [shell, "更新账单计算", 2, 72.7, 0.5, 0.41],
  [shell, "重新测试账单", 3, 73.4, 8.9, 61.8],
  [browser, "打开预发布页面", 3, 82.4, 1.4, 1.2],
  [browser, "刷新预发布会话", 3, 84, 2.1, 124],
  [gemini, "检查账单金额", 1, 86.2, 5.8, 16, 7500],
  [page, "发布说明模板", 4, 87, 1.8, 32],
  [sonnet, "撰写发布说明", 4, 89, 8.2, 21, 9400],
  [codex, "补充边界用例", 2, 89.5, 10.3, 46, 12000],
  [searchCode, "币种精度", 1, 92.1, 1.5, 47],
  [opus, "检查任务依赖", 0, 93.9, 4, 18, 8800],
  [shell, "生成变更摘要", 4, 98.4, 0.7, 4.1],
  [shell, "应用测试补丁", 2, 100, 0.5, 2],
  [shell, "执行集成测试", 3, 101, 5.8, 53],
  [gemini, "比对测试快照", 1, 101.4, 3.7, 25, 10300],
  [shell, "检查代码格式", 2, 102, 2.8, 3.8],
  [page, "质量检查流程", 0, 103, 1.3, 14],
  ["github.create_pr", "提交评审", 2, 107, 1.2, 3.2],
  ["github.list_checks", "读取检查项", 0, 108.5, 0.7, 2.1],
  [opus, "评审变更", 0, 109.4, 4.2, 19, 9600],
  [gemini, "核对示例", 1, 110, 4, 15, 8900],
  [sonnet, "起草使用指南", 4, 110.5, 4, 31, 10100],
  [browser, "打开货币参考页", 1, 114.1, 1.6, 336],
  [opus, "检查覆盖率", 0, 114.4, 2.2, 42, 9100],
  ["linear.create_issue", "跟进货币精度", 0, 116.7, 1.2, 5.2],
  ["linear.create_issue", "跟进导出模板", 0, 116.8, 1.4, 5.4],
  [codex, "处理评审意见", 2, 118.4, 7.2, 35, 11700],
  [page, "帮助中心", 4, 119, 1.8, 35],
  [shell, "同步变更", 2, 125.8, 1.1, 1.2],
  [sonnet, "精简说明", 4, 126, 5.4, 21, 7900],
  [shell, "最终账单测试", 3, 127, 7, 55],
];
const queueDurations = [120, 50, 80, 400, 50, 50, 50, 50, 50, 80, 300];
const firstTokenWaits: Record<number, number> = { 0: 1400, 2: 900, 3: 1100, 9: 1300, 10: 800, 13: 1000, 16: 500, 17: 900 };
const calls: NetworkCall[] = releaseSteps.map(([name, summary, role, start, duration, kb, tokens], i) => {
  const error = i === 15 || i === 20;
  return {
    id: "c" + i, name, summary, agent: roles[role], kind: tokens ? "llm" : "tool",
    startMs: Math.round(start * 1000), durationMs: Math.round(duration * 1000),
    bytes: Math.round(kb * 1024), tokens, error,
    queuedMs: queueDurations[i] ?? (tokens ? 80 : 50), waitMs: firstTokenWaits[i],
    errorLabel: i === 15 ? "exit 1" : i === 20 ? "401" : undefined,
    request: tokens ? { model: name, max_tokens: 4096, temperature: 0.2, messages: [
      { role: "system", content: "你负责" + roles[role] + "，请根据账单模块的变更说明结论。" },
      { role: "user", content: summary + "。部分账单分项汇总后相差一分钱。" },
    ] } : { tool: name, task: summary },
    response: error ? { status: i === 15 ? 1 : 401, message: i === 15 ? "金额断言失败" : "会话已过期" }
      : { status: 200, result: summary + "已完成", tokens },
    retries: i === 21 ? [{ afterMs: 200, status: 200 }] : undefined,
  };
});

const networkSnapshot = [...calls.slice(0, 17), { ...calls[17], durationMs: 4000, running: true, tokens: 10000, response: { status: "生成中" } }];

export function ToolCallsNetworkPreview() {
  return <ToolCallsNetwork title="发布助手 · 调用记录" calls={networkSnapshot} live windowMs={36000}
    className="[&_*]:animate-none [&_*]:transition-none" />;
}

function NetworkReplay() {
  const { frame: index, controls, finished, held } = useReplay(calls.length - 16, 1200, 2);
  const visible = index === 2 ? networkSnapshot : calls.slice(0, 16 + index);
  return (
    <div className="w-full min-w-0 max-w-[756px]">
      <ToolCallsNetwork title="发布助手 · 调用记录" calls={visible} live={!finished} windowMs={!finished ? 36000 : undefined}
        className={held ? "[&_*]:animate-none" : undefined} />
      {controls}
    </div>
  );
}

export function ToolCallsNetworkDemo({ preview = false }: { preview?: boolean } = {}) {
  return preview ? <ToolCallsNetworkPreview /> : <NetworkReplay />;
}

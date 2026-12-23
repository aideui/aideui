"use client";

import { useEffect, useState } from "react";
import { AgentIsland, Avatar, CacheFlow, ConfidenceGate, MailCompose, ModelCascade, type MailComposeProps } from "@aideui/core";
import { CodeLinear, DocumentTextLinear, LetterLinear, ListCheckLinear, MagniferLinear, PenLinear, StarsLinear } from "@aideui/core/icons";

function useDemoClock(interval: number, paused = false) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (paused) return;
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const id = setInterval(() => {
      if (!media?.matches && !document.hidden) setTick(value => value + 1);
    }, interval);
    return () => clearInterval(id);
  }, [interval, paused]);
  return tick;
}

const tasks = [
  { id: "think", label: "正在分析退出登录后出现的异常", icon: <StarsLinear size={16} /> },
  { id: "search", label: "搜索“会话已过期”", detail: "7 处匹配", icon: <MagniferLinear size={16} /> },
  { id: "read", label: "读取 session.ts", detail: "212 行", icon: <DocumentTextLinear size={16} className="text-fg-cyan-700" /> },
  { id: "review", label: "检查会话缓存", detail: "2 处", icon: <CodeLinear size={16} /> },
  { id: "edit", label: "修复退出后的跳转", detail: "1 个文件", icon: <PenLinear size={16} /> },
  { id: "test", label: "运行登录测试", detail: "12 项", icon: <ListCheckLinear size={16} /> },
];

export function AgentIslandDemo({ preview = false }: { preview?: boolean } = {}) {
  const [paused, pause] = useState(false);
  const [stopped, stop] = useState(false);
  const tick = useDemoClock(500, preview || paused || stopped);
  const elapsed = preview ? 0 : tick % 42 / 2;
  const done = elapsed >= 16;
  return <div inert={preview} className={preview ? "w-full" : "h-[430px] w-full px-4 pt-10"}>
    <AgentIsland name="Aide" elapsed={Math.min(elapsed, 16)} progress={Math.min(1, (elapsed + .75) / 16.5)}
      motion={preview ? "none" : "auto"} steps={tasks.slice(0, [0, 2, 4, 7, 10, 13].filter(at => elapsed >= at).length)}
      status={stopped ? "stopped" : paused ? "paused" : done ? "done" : "working"}
      summary={stopped ? "已停止检查" : "退出登录已修复，12 项测试通过"}
      onPauseChange={pause} onStop={() => stop(true)} />
  </div>;
}

const periods = [
  ["24h", "24 小时", 0.56, 0.54, 1.2],
  ["7d", "7 天", 0.619, 0.606, 1],
  ["30d", "30 天", 0.677, 0.631, 0.79],
] as const;
const cacheIntercom = <svg aria-hidden width="14" height="14" viewBox="0 0 14 14">
  <rect width="14" height="14" rx="3" fill="#168bfa" />
  <path d="M3 4v4m2-5v5m2-5v5m2-5v5m2-4v4M3 9.5q4 2.5 8 0" stroke="white" fill="none" strokeLinecap="round"/>
</svg>;
const cacheSlack = <svg aria-hidden width="14" height="14" viewBox="0 0 24 24">
  {["#36c5f0", "#2eb67d", "#ecb22e", "#e01e5a"].map((fill, i) => <g key={fill} transform={"rotate(" + i * 90 + " 12 12)"} fill={fill}>
    <rect x="1" y="7" width="10" height="4.5" rx="2.25" /><circle cx="8.75" cy="3.75" r="2.25" />
  </g>)}
</svg>;

const ranges = periods.map(([id,label,hit,previousHitRate,scale]) => ({
  id, label, previousHitRate, description: "最近 " + label + " 由缓存直接回复",
  sources: [
    { id: "chat", label: "Intercom", icon: cacheIntercom, rate: 210 * scale, hitRate: hit + 0.123 },
    { id: "team", label: "Slack", icon: cacheSlack, rate: 58 * scale, hitRate: hit - 0.008 },
    { id: "api", label: "API", icon: <CodeLinear size={14} />, rate: 169 * scale, hitRate: hit - 0.151 },
  ],
  models: [
    { id: "fast", label: "快速模型", share: 0.72, errorRate: 0.006 },
    { id: "large", label: "大模型", share: 0.28, errorRate: 0.021 },
  ],
}));

export function CacheFlowDemo({ preview = false }: { preview?: boolean } = {}) {
  return <CacheFlow motion={preview ? "none" : "auto"} title="语义缓存" subtitle="客服助手" ranges={ranges} defaultRange="7d" />;
}

const messages = [
  ["修改收货地址", "上周刚搬家，请把订单 #5240 寄到梧桐路 14 号。", "update_address"],
  ["包裹到哪了？", "物流两天没有更新了，能帮我看一下吗？", "track_order"],
  ["重复扣款", "昨天同一笔订单扣了两次款，请退回多扣的一笔。", "refund"],
  ["换一个尺码", "刚下单的外套能换成大一号吗？", "exchange"],
];
// Keep the sample distribution stable on first paint, then slide an 80-item window.
const scores = [0, 4, 8, 3, 5, 7, 7, 14, 11, 21].flatMap((count, bin) =>
  Array.from({ length: count }, (_, i) => (51 + bin * 5 + i % 4) / 100));
const errors = new Set([0, 1, 3, 5, 8, 13, 16, 20, 24, 29, 32, 46]);

function GateSample({ tick, preview = false }: { tick: number; preview?: boolean }) {
  const decisions = Array.from({ length: 80 }, (_, i) => {
    const id = tick + i;
    const index = (id * 31 + 12) % scores.length;
    const [title, text, intent] = messages[(id + 2) % messages.length];
    return { id: String(id), source: id % 2 ? "Gmail" : "Intercom", title, text,
      output: "intent: " + intent, score: scores[index], correct: !errors.has(index) };
  });
  return <ConfidenceGate motion={preview ? "none" : "auto"} agent={{ name: "Aide", description: "识别来信意图" }} decisions={decisions} />;
}

export function ConfidenceGatePreview() {
  return <div inert className="w-full min-w-0"><GateSample tick={0} preview /></div>;
}

export function ConfidenceGateDemo() {
  const tick = useDemoClock(2200);
  return <div className="w-full max-w-[804px] sm:px-4"><GateSample tick={tick} /></div>;
}

const tiers = [
  { id: "fast", name: "Aide", description: "提取结构化字段", latencyMs: 0.4, costPer1k: 0.02 },
  { id: "large", name: "大模型", description: "解析复杂单据", latencyMs: 2100, costPer1k: 9 },
  { id: "finance", name: "财务团队", description: "复核剩余单据", latencyMs: 360000, costPer1k: 1400, human: true },
];
const invoices = [
  ["贷项通知单 CN-118", "退回座椅，发票 INV-1998 抵扣 $240.00。", "−$240.00", "Gmail"],
  ["北风货运 · 发票 7731", "柏林至维也纳，3 个托盘。应付金额 $2,960.00。", "$2,960.00", "发票文件夹"],
  ["你的 Figma 收据", "专业版，12 个席位，按年计费。合计 $1,728.00。", "$1,728.00", "Gmail"],
];

export function ModelCascadeDemo({ preview = false }: { preview?: boolean } = {}) {
  const tick = useDemoClock(1000, preview);
  const last = 116 + Math.floor(tick / 2);
  function invoice(id: number) {
    const index = id % 24 === 3 ? 2 : id % 11 === 1 ? 1 : 0;
    const [title,text,value,source] = invoices[(id + 1) % invoices.length];
    return { id: String(id), title, text, tier: tiers[index].id, source, output: "总额: " + value,
      icon: source === "Gmail" ? <LetterLinear size={16} /> : undefined };
  }
  const requests = Array.from({ length: Math.min(120,last + 1) }, (_,i) => invoice(i + Math.max(0,last - 119)));
  return <div className="w-full max-w-[804px] sm:px-4">
    <ModelCascade tiers={tiers} requests={requests} pending={tick % 2 ? invoice(last + 1) : undefined} preview={preview} modelCostsOnly />
  </div>;
}

const people = [
  ["林夏","lin-yue"], ["贺然","zhou-yuan"], ["马琳","jiang-yutong"], ["乔安","gu-chengze"], ["陈舟","shen-qinghe"],
].map(([name,photo],i) => ({
  id: String(i), name, email: "person" + i + "@example.com",
  avatar: <Avatar size="xs" src={"/images/blocks/people/" + photo + ".jpg"} initials={name[0]} />,
}));
const body: MailComposeProps["lines"] = [
  ["你好，", { variable: "联系人姓名" }, "："], [],
  ["看到 ", { variable: "公司名称" }, " 刚刚发布了新产品，想和你聊聊团队的推广计划。"],
  ["下周方便抽出 15 分钟吗？可以在", { chip: "日程表", href: "https://example.com/calendar" }, "里选个合适的时间。"],
  [], ["祝好，"], ["林夏"],
];

export function MailComposeDemo({ preview = false }: { preview?: boolean } = {}) {
  const [writing, write] = useState(!preview);
  const [request, setRequest] = useState("");
  const [receipt, setReceipt] = useState("");
  if (receipt) return <div role="status" className="max-w-[560px] rounded-xl bg-background p-4 text-[13px] leading-5 wrap-anywhere motion-safe:animate-[forge-ledger-fade_260ms_ease]">{receipt}</div>;
  return <div inert={preview} className={preview ? "w-[560px] [&_*]:animate-none! [&_*]:transition-none!" : "w-full min-w-0 max-w-[560px]"}>
    <MailCompose from={people[0]} to={people.slice(1,3)} contacts={people.slice(1)}
    subject={request || "简单认识一下，下周有 15 分钟吗？"} lines={body} models={["Sonnet","GPT-4.1","Gemini"]}
    activity="正在撰写开场白…" writing={writing} speed={54} onWritten={() => write(false)}
    onPrompt={value => { setRequest(value); write(true); }} onDiscard={() => write(false)}
    onSend={mail => setReceipt("已模拟发送给 " + mail.to.map(p => p.name).join("、") + "，未投递真实邮件。")} />
  </div>;
}

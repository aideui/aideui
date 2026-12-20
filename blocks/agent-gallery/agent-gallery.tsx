"use client";

import { useState } from "react";
import { cn } from "@aideui/core";

export interface GalleryAgent {
  id: string;
  name: string;
  trigger: string;
  runs: number;
  success: number;
  duration: string;
  escalations?: number;
  history?: Partial<Record<"runs" | "success" | "duration" | "escalations", number[]>>;
  tools: string[];
  context: string[];
  activity: string[];
}
export interface AgentGalleryProps {
  agents?: GalleryAgent[];
  initialId?: string;
  onSelect?: (id: string) => void;
}
const sample: GalleryAgent[] = [
  {
    id: "leads",
    name: "线索整理",
    trigger: "收到咨询表单时",
    runs: 126,
    success: 96,
    duration: "2 分钟",
    escalations: 3,
    history: {
      runs: [111, 118, 113, 122, 119, 126],
      success: [92, 95, 94, 97, 95, 96],
      duration: [4, 3, 5, 3, 3, 2],
      escalations: [4, 6, 4, 5, 3, 3],
    },
    tools: ["客户库", "企业邮箱"],
    context: ["线索评分规则", "客户分配表"],
    activity: ["合并重复线索", "分配负责人"],
  },
  {
    id: "meet",
    name: "会议纪要",
    trigger: "会议结束后",
    runs: 65,
    success: 98,
    duration: "4 分钟",
    escalations: 1,
    history: {
      runs: [50, 57, 52, 61, 58, 65],
      success: [94, 97, 96, 99, 97, 98],
      duration: [6, 5, 7, 5, 5, 4],
      escalations: [2, 4, 2, 3, 1, 1],
    },
    tools: ["会议", "文档"],
    context: ["纪要模板", "项目排期"],
    activity: ["提取行动项", "同步共享文档"],
  },
  {
    id: "risk",
    name: "流失预警",
    trigger: "近七天活跃度下降时",
    runs: 183,
    success: 97,
    duration: "3 分钟",
    escalations: 7,
    history: {
      runs: [168, 175, 170, 179, 176, 183],
      success: [93, 96, 95, 98, 96, 97],
      duration: [5, 4, 6, 4, 4, 3],
      escalations: [8, 10, 8, 9, 7, 7],
    },
    tools: ["客户库", "数据分析", "通知"],
    context: ["客户分层规则", "续约计划"],
    activity: ["分析活跃趋势", "提醒客户经理"],
  },
  {
    id: "invoice",
    name: "回款核对",
    trigger: "每个工作日 09:00",
    runs: 78,
    success: 99,
    duration: "5 分钟",
    escalations: 0,
    history: {
      runs: [63, 70, 65, 74, 71, 78],
      success: [95, 98, 97, 100, 98, 99],
      duration: [7, 6, 8, 6, 6, 5],
      escalations: [1, 3, 1, 2, 0, 0],
    },
    tools: ["账单", "银行流水"],
    context: ["回款计划", "客户合同"],
    activity: ["核对到账记录", "标记待查款项"],
  },
  {
    id: "weekly",
    name: "经营周报",
    trigger: "每周五 17:00",
    runs: 42,
    success: 95,
    duration: "8 分钟",
    escalations: 2,
    history: {
      runs: [27, 34, 29, 38, 35, 42],
      success: [91, 94, 93, 96, 94, 95],
      duration: [10, 9, 11, 9, 9, 8],
      escalations: [3, 5, 3, 4, 2, 2],
    },
    tools: ["报表", "文档"],
    context: ["经营目标", "周报模板"],
    activity: ["汇总关键指标", "生成周报草稿"],
  },
];
const tones = [
  "from-fg-blue-400/40",
  "from-fg-violet-400/40",
  "from-fg-yellow-400/50",
  "from-fg-green-400/40",
  "from-fg-red-400/40",
];
function Trend({ values }: { values?: number[] }) {
  if (!values || values.length < 2 || !values.every(Number.isFinite)) return null;
  const low = Math.min(...values);
  const range = Math.max(...values) - low;
  const points = values.map((value, index) => {
    const y = range ? 14 - ((value - low) / range) * 12 : 8;
    return [2 + (40 * index) / (values.length - 1), y].join(",");
  });
  return (
    <svg role="img" aria-label={"近期趋势 " + values.join("、")} viewBox="0 0 44 16" className="w-11 max-w-full text-fg-grey-500">
      <polyline points={points.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

const tabs = ["运行记录", "工具", "共享资料"];
export function AgentGallery({ agents = sample, initialId, onSelect }: AgentGalleryProps) {
  const [id, choose] = useState(initialId);
  const [tab, setTab] = useState(2);
  const middle = Math.floor(agents.length / 2);
  const current = agents.find((a) => a.id === id) ?? agents[middle];
  if (!current) return <p>暂无智能体</p>;
  const selected = agents.indexOf(current);
  return (
    <section aria-label="智能体展廊" className="mx-auto max-w-6xl space-y-6 rounded-xl bg-background py-6 text-sm">
      <header className="px-4 text-center">
        <h2 className="text-xl font-semibold">认识你的智能体团队</h2>
        <p className="mt-1 text-fg-grey-600">选择一个角色，查看触发条件、工具和共享资料。</p>
      </header>
      <div className="flex min-w-0 gap-1 overflow-x-auto px-1 sm:gap-2">
        {agents.map((a, i) => {
          const expanded = current === a;
          const order = (i - selected + middle + agents.length) % agents.length;
          return (
            <div
              key={a.id}
              style={{ order }}
              className={cn(
                "relative min-w-0 shrink-0 rounded-xl bg-linear-to-br via-fg-grey-50 to-fg-grey-100 motion-safe:transition-[flex-grow,flex-basis] motion-safe:duration-500",
                tones[i % tones.length],
                expanded ? "grow basis-48" : "basis-6 sm:basis-12 lg:basis-16",
              )}
            >
              <button
                type="button"
                aria-label={a.name}
                aria-expanded={expanded}
                className={cn(
                  "cursor-pointer rounded-xl text-xs font-medium focus-visible:outline-offset-[-3px]",
                  expanded
                    ? "w-full py-3"
                    : "absolute inset-0 flex size-full items-center justify-end pb-4 [writing-mode:vertical-rl]",
                )}
                onClick={() => {
                  if (expanded) return;
                  choose(a.id);
                  setTab(2);
                  onSelect?.(a.id);
                }}
              >
                {expanded ? "当前角色 · " : ""}
                {a.name}
              </button>
              {expanded && (
                <article className="mx-2 mb-3 min-h-80 rounded-xl bg-background p-3 shadow-sm motion-safe:animate-[forge-fade-up_280ms_ease-out_320ms_both] sm:mx-5 sm:mb-5 sm:p-5">
                  <div
                    className={cn(
                      "mb-3 size-8 rounded-lg bg-linear-to-br to-fg-grey-100",
                      tones[i % tones.length],
                    )}
                  />
                  <h3 className="text-lg font-semibold">{a.name}</h3>
                  <p className="text-xs text-fg-grey-600">{a.trigger}</p>
                  <dl className="my-5 grid grid-cols-2 gap-2 text-xs lg:grid-cols-4">
                    {([
                      ["运行次数", a.runs, a.history?.runs],
                      ["成功率", a.success + "%", a.history?.success],
                      ["平均用时", a.duration, a.history?.duration],
                      ["转人工", a.escalations ?? "—", a.history?.escalations],
                    ] as const).map(([key, value, values]) => (
                      <div key={key} className="min-w-0">
                        <dt className="text-fg-grey-600">{key}</dt>
                        <dd className="flex flex-wrap items-center gap-x-2 text-base font-semibold [overflow-wrap:anywhere]">
                          {value}
                          <Trend values={values} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="flex flex-wrap gap-1 border-b border-fg-grey-200 pb-2">
                    {tabs.map((t, j) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={j === tab}
                        onClick={() => setTab(j)}
                        className="cursor-pointer rounded-md px-2 py-1 text-xs aria-pressed:bg-fg-grey-100"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <ul aria-live="polite" className="mt-2 divide-y divide-fg-grey-100">
                    {[a.activity, a.tools, a.context][tab].map((item) => (
                      <li key={item} className="py-2">
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

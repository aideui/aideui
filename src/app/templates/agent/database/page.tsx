"use client";
import { Button } from "@aideui/core";
import { NativeSelect, NativeTable } from "@aideui/core/components/ui/native-controls";
import { useTemplateMobile } from "../../_shared/use-template-mobile";
import { useState } from "react";
import { cn } from "@aideui/core";
import { AgentScreen, Mark, colors } from "../_screen";
const signals = ["新一轮融资", "集中招聘", "新品发布", "团队扩张"];
const entries: [string, string, number, number, number, number, string][] = [
  ["青山科技", "企业服务", 0, 214, 24, 92, "完成 B 轮融资，计划扩大交付团队。"],
  ["松谷医疗", "医疗器械", 1, 486, 13, 86, "新增 18 个影像算法岗位。"],
  ["岩途物流", "供应链", 2, 1385, 7, 71, "上线跨仓调度平台。"],
  ["星澜能源", "新能源", 3, 89, 56, 88, "研发团队新增电芯测试小组。"],
  ["北辰零售", "消费", 1, 3210, 8, 64, "持续招聘门店运营负责人。"],
  ["栖木智能", "机器人", 0, 56, 62, 85, "种子轮完成，资金用于样机试产。"],
  ["安合支付", "金融科技", 0, 730, -3, 68, "完成战略投资，引入渠道合作方。"],
  ["光桥教育", "教育", 1, 342, 11, 77, "新增职业培训课程制作岗位。"],
  ["泊川设计", "设计工具", 2, 84, 9, 82, "发布多人协作设计工具。"],
  ["云屿数据", "云服务", 3, 1080, 28, 90, "新设华东客户服务中心。"],
  ["禾野食品", "食品", 2, 622, 14, 74, "推出首款植物饮品。"],
  ["恒川材料", "新材料", 3, 186, 32, 87, "检测中心扩建完成，新增两条产线。"],
];
const companies = entries.map(([name, sector, kind, size, growth, fit, description], i) => ({
  name,
  sector,
  kind,
  size,
  growth,
  fit,
  description,
  signal: signals[kind],
  days: i + 1,
}));
type Company = (typeof companies)[number];
const columns = [
  ["name", "公司"],
  ["signal", "发现信号"],
  ["size", "团队人数"],
  ["growth", "半年增长"],
  ["days", "发现时间"],
  ["fit", "匹配度"],
] as const;
type Field = (typeof columns)[number][0];
const pct = (n: number) => (n > 0 ? "+" : "") + n + "%";
export default function Database() {
  const [field, sort] = useState<Field>("days");
  const [desc, reverse] = useState(false);
  const [filter, set] = useState("");
  const mobile=useTemplateMobile();
  const [selection,pick]=useState<Company|null>();
  const selected=selection===undefined&&!mobile?companies[0]:selection;
  const rows = companies
    .filter((c) => !filter || c.signal === filter)
    .sort((a, b) => {
      const x = a[field],
        y = b[field];
      return (
        (desc ? -1 : 1) *
        (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "zh-CN"))
      );
    });
  return (
    <AgentScreen
      slug="database"
      tools={
        <NativeSelect
          aria-label="筛选信号"
          value={filter}
          onChange={(e) => {
            set(e.target.value);
            pick(null);
          }}
          className="rounded-lg border border-fg-grey-200 bg-background px-3 py-1"
        >
          <option value="">全部信号</option>
          {signals.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </NativeSelect>
      }
      detailLabel="公司详情"
      onClose={() => pick(null)}
      detail={
        selected && (
          <div className="space-y-5 leading-6">
            <Mark name={selected.name} tone={selected.kind} />
            <h3 className="text-lg font-semibold">{selected.name}</h3>
            <p>
              {selected.sector} · 匹配度 {selected.fit}%
            </p>
            <h4 className="font-medium">{selected.signal}</h4>
            <p>{selected.description}</p>
            <p>
              当前团队 {selected.size} 人，半年增长 {pct(selected.growth)}。
            </p>
            <p className="text-xs text-fg-grey-600">研究助手 · {selected.days} 天前发现 · 样本信息</p>
          </div>
        )
      }
    >
      <div className="px-5 pt-4 [scrollbar-gutter:stable] overflow-y-auto h-full">
        <div className="mb-4 flex flex-wrap justify-between gap-1 text-xs text-fg-grey-600">
          <span>跟踪 {rows.length} 家公司</span>
          <span>↑ ↓ 选择，Enter 查看详情</span>
        </div>
        <div role="region" aria-label="公司数据表" tabIndex={0} data-forge-table-scroll
          className="fg-scrollbar-thin overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg-blue">
          <NativeTable caption="数据记录" data-forge-table-content className="w-full whitespace-nowrap text-left text-xs tabular-nums">
            <thead className="bg-fg-grey-50">
              <tr>
                {columns.map(([key, title]) => (
                  <th
                    key={key}
                    aria-sort={key === field ? (desc ? "descending" : "ascending") : "none"}
                    className="font-medium text-fg-grey-700"
                  >
                    <Button variant="unstyled"
                      type="button"
                      className="h-9 cursor-pointer px-3"
                      onClick={() => {
                        reverse(key === field ? !desc : key !== "name" && key !== "signal" && key !== "days");
                        sort(key);
                      }}
                    >
                      {title}
                      {key === field && (desc ? " ↓" : " ↑")}
                    </Button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr
                  key={c.name}
                  tabIndex={0}
                  aria-selected={selected === c}
                  className="h-16 cursor-pointer border-b border-fg-grey-100 transition-colors hover:bg-fg-grey-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg-blue aria-selected:bg-fg-grey-100"
                  onClick={() => pick(c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      pick(c);
                    }
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const row =
                        e.key === "ArrowDown"
                          ? e.currentTarget.nextElementSibling
                          : e.currentTarget.previousElementSibling;
                      (row as HTMLElement | null)?.focus();
                    }
                  }}
                >
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Mark name={c.name} tone={c.kind} />
                      <div>
                        <strong className="text-sm">{c.name}</strong>
                        <p className="text-fg-grey-600">{c.sector}</p>
                      </div>
                    </div>
                  </td>
                  <td className={cn("px-3", colors[c.kind])}>{c.signal}</td>
                  <td className="px-3">{c.size.toLocaleString("zh-CN")}</td>
                  <td className="px-3">{pct(c.growth)}</td>
                  <td className="px-3 text-fg-grey-600">{c.days} 天前</td>
                  <td className="px-3">
                    <span className="inline-flex items-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden>
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          stroke="currentColor"
                          className="text-fg-grey-200"
                          strokeWidth="3"
                          fill="none"
                        />
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          stroke="currentColor"
                          className="text-fg-blue"
                          strokeWidth="3"
                          fill="none"
                          pathLength="100"
                          strokeDasharray={c.fit + " 100"}
                          transform="rotate(-90 10 10)"
                        />
                      </svg>
                      {c.fit}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </NativeTable>
        </div>
      </div>
    </AgentScreen>
  );
}

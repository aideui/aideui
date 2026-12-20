"use client";
import { Button } from "@aideui/core";
import { NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState } from "react";
import { cn } from "@aideui/core";
import { AgentScreen } from "../_screen";
import "./usage.css";
const models = ["Sonnet", "GPT", "Gemini", "Qwen", "Mistral", "DeepSeek"];
const colors = ["#438ddb", "#db8460", "#2caa96", "#a770ce", "#d4709b", "#8894ab"];
const metrics = ["Token", "运行次数", "费用"];
const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
const format = (n: number) => n.toLocaleString("en-US");
const windows = [7, 14, 30];
function Tabs({
  options,
  active,
  choose,
  label,
}: {
  options: string[];
  active: number;
  choose: (v: number) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1">
      {options.map((name, i) => (
        <Button variant="unstyled"
          key={name}
          aria-pressed={i === active}
          className="cursor-pointer rounded-lg px-2 py-1.5 text-sm aria-pressed:bg-fg-grey-100"
          onClick={() => choose(i)}
          onKeyDown={(e) => {
            if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
            e.preventDefault();
            const n = (i + (e.key === "ArrowRight" ? 1 : -1) + options.length) % options.length;
            (e.currentTarget.parentElement?.children[n] as HTMLElement)?.focus();
            choose(n);
          }}
        >
          {name}
        </Button>
      ))}
    </div>
  );
}
export default function ModelUsage() {
  const [period, range] = useState(0),
    [metric, tab] = useState(0),
    [selected, select] = useState<number>(),
    [hover, point] = useState<number>();
  const days = windows[period];
  const rows = models.map((name, i) => {
    const daily = Array.from({ length: days }, (_, j) => {
      const day = 30 - days + j,
        runs = 45 + (6 - i) * 48 + Math.round(42 * Math.sin(day / 2 + i * 2)),
        tokens = runs * (420 + ((day * 7 + i * 79) % 160)),
        cents = Math.round((tokens * (7 - i)) / 1800);
      return [tokens, runs, cents, Math.floor((runs * (91 + ((day + i) % 8))) / 100)];
    });
    const totals = [0, 1, 2, 3].map((k) => sum(daily.map((d) => d[k])));
    return {
      name,
      i,
      daily,
      totals,
      success: ((totals[3] * 100) / totals[1]).toFixed(1) + "%",
      last: i * 7 + 2 + " 分钟前",
    };
  });
  const visible = rows.filter((r) => selected === undefined || selected === r.i);
  const totals = [0, 1, 2, 3].map((k) => sum(visible.map((r) => r.totals[k])));
  const top = visible.reduce((a, b) => (a.totals[0] > b.totals[0] ? a : b));
  const max = Math.max(...visible.flatMap((r) => r.daily.map((day) => day[metric])));
  function toggle(i: number) {
    select(selected === i ? undefined : i);
    point(undefined);
  }
  const value = (n: number) => (metric === 2 ? "¥" + (n / 100).toFixed(2) : format(n));
  const csv = [
    ["模型", "Token", "运行", "成功", "费用（分）"],
    ...visible.map((r) => [r.name, r.totals[0], r.totals[1], r.totals[3], r.totals[2]]),
  ]
    .map((row) => row.join(","))
    .join("\r\n");
  return (
    <AgentScreen
      slug="model-usage"
      tools={
        <a
          className="text-fg-blue"
          download="models.csv"
          href={"data:text/csv;charset=utf-8," + encodeURIComponent(csv)}
        >
          导出 CSV
        </a>
      }
    >
      <div className="mx-auto max-w-6xl space-y-5 p-4 @2xl:p-7">
        <div className="flex flex-wrap justify-between gap-3">
          <Tabs label="时间范围" options={windows.map((n) => n + " 天")} active={period} choose={range} />
          <Tabs label="统计指标" options={metrics} active={metric} choose={tab} />
        </div>
        <div className="grid grid-cols-2 gap-5 rounded-xl border border-fg-grey-200 p-4 @2xl:grid-cols-4">
          {[
            ["运行次数", format(totals[1])],
            ["成功率", ((100 * totals[3]) / totals[1]).toFixed(1) + "%"],
            ["Token 总量", format(totals[0])],
            ["用量最高", top.name],
          ].map(([label, n]) => (
            <div key={label}>
              <p className="text-xs text-fg-grey-600">{label}</p>
              <output className="block text-lg font-semibold tabular-nums">{n}</output>
            </div>
          ))}
        </div>
        <section className="space-y-3">
          <h2 className="font-semibold">
            按模型查看{metrics[metric]} · {value(totals[metric])}
          </h2>
          <div className="flex flex-wrap gap-3">
            {rows.map((r) => (
              <Button variant="unstyled"
                key={r.name}
                aria-pressed={selected === r.i}
                className="flex cursor-pointer items-center gap-1 text-xs aria-pressed:font-bold"
                onMouseEnter={() => point(r.i)}
                onMouseLeave={() => point(undefined)}
                onClick={() => toggle(r.i)}
              >
                <span className="size-2 rounded-full" style={{ backgroundColor: colors[r.i] }} />
                {r.name}
              </Button>
            ))}
          </div>
          <svg
            className="block h-52 w-full @2xl:h-72"
            viewBox="0 0 800 240"
            preserveAspectRatio="none"
            aria-label="各模型每日趋势"
          >
            {[10, 65, 120, 175, 230].map((y) => (
              <path key={y} d={"M0 " + y + " H800"} className="stroke-fg-grey-100" />
            ))}
            {visible.map((r) => {
              const points = r.daily
                .map((d, j) => (j * 800) / (days - 1) + "," + (230 - (215 * d[metric]) / max))
                .join(" ");
              return (
                <g
                  key={r.name}
                  data-series={r.name}
                  opacity={hover !== undefined && hover !== r.i && selected === undefined ? 0.18 : 1}
                  className="motion-safe:transition-opacity"
                >
                  <polygon points={"0,230 " + points + " 800,230"} fill={colors[r.i]} opacity=".07" />
                  <polyline
                    points={points}
                    stroke={colors[r.i]}
                    fill="none"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}
          </svg>
          <div className="flex justify-between text-xs text-fg-grey-600">
            <span>{days - 1} 天前</span>
            <span>每日最高 · {value(max)}</span>
            <span>今天</span>
          </div>
        </section>
        <p className="text-xs text-fg-grey-600">
          本地样本 · 选择模型或在行上按 Enter 单独查看，再次选择恢复全部。
        </p>
        <div className="overflow-x-auto">
          <NativeTable caption="模型用量" className="w-full min-w-[710px] text-left tabular-nums">
            <thead>
              <tr className="text-xs text-fg-grey-600">
                {["模型", "运行", "Token", "费用", "成功率", "最近运行"].map((h) => (
                  <th className="py-3" key={h}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.name}
                  tabIndex={0}
                  aria-selected={selected === r.i}
                  onClick={() => toggle(r.i)}
                  onMouseEnter={() => point(r.i)}
                  onMouseLeave={() => point(undefined)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle(r.i);
                    }
                  }}
                  className={cn(
                    "cursor-pointer border-t border-fg-grey-100 hover:bg-fg-grey-50",
                    selected === r.i && "bg-fg-blue-50",
                  )}
                >
                  <td className="py-4">{r.name}</td>
                  {[1, 0].map((k) => (
                    <td key={k}>
                      <div className="flex items-center gap-2">
                        {format(r.totals[k])}
                        <span className="h-1 w-16 rounded bg-fg-grey-100">
                          <span
                            key={period}
                            className="agent-model-share block h-full rounded"
                            style={{
                              backgroundColor: colors[r.i],
                              width: (r.totals[k] * 100) / sum(rows.map((m) => m.totals[k])) + "%",
                            }}
                          />
                        </span>
                      </div>
                    </td>
                  ))}
                  <td>¥{(r.totals[2] / 100).toFixed(2)}</td>
                  <td>{r.success}</td>
                  <td>{r.last}</td>
                </tr>
              ))}
            </tbody>
          </NativeTable>
        </div>
      </div>
    </AgentScreen>
  );
}

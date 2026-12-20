"use client";
import { Button } from "@aideui/core";
import { NativeTable } from "@aideui/core/components/ui/native-controls";
import { useEffect, useState } from "react";
import { AgentScreen, Mark } from "../_screen";
import { cn } from "@aideui/core";
import "./workload.css";
const agents = ["研究助手", "客户支持", "数据分析", "合同审阅", "财务助手", "报告生成"];
const pad = (n: number) => String(n).padStart(2, "0");
const clock = (i: number) => pad(Math.floor(i / 2)) + ":" + (i % 2 ? "30" : "00");
const sum = (a: number[]) => a.reduce((n, b) => n + b, 0);
function busiest(slots: number[]) {
  const hours = Array.from({ length: 24 }, (_, i) => sum(slots.slice(i * 2, i * 2 + 2)));
  return pad(hours.indexOf(Math.max(...hours))) + ":00";
}
export default function Workload() {
  const [seconds, tick] = useState(0),
    [active, focus] = useState<number>(),
    [opened, expand] = useState<number>();
  useEffect(() => {
    const start = Date.now();
    const id = window.setInterval(() => tick(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, []);
  const time = (13 * 3600 + 15 * 60 + seconds) % 86400,
    now = Math.floor(time / 1800),
    fill = (time % 1800) / 1800;
  const rows = agents.map((name, i) => {
    const limit = 8 + 2 * i;
    const slots = Array.from({ length: 48 }, (_, j) => {
      const value = Math.round(
        limit * (0.08 + 0.12 * ((i * 11 + j * 17) % 4) + 0.49 * Math.exp(-(((j - 18 + i) / 4) ** 2))),
      );
      return j > now ? 0 : j === now ? Math.min(limit, Math.round(value * fill)) : value;
    });
    return {
      name,
      slots,
      limit,
      total: sum(slots),
      peak: busiest(slots),
      load: slots[now],
      wait: Math.max(...slots.map((n) => Math.max(0, Math.round((n / limit - 0.6) * 110)))),
    };
  });
  const slots = rows[0].slots.map((_, i) => sum(rows.map((r) => r.slots[i])));
  const hover = active === undefined ? null : rows[Math.floor(active / 48)];
  const slot = (active ?? 0) % 48;
  const agent = opened === undefined ? undefined : rows[opened];
  return (
    <AgentScreen
      slug="workload"
      detailLabel="负载详情"
      onClose={agent ? () => expand(undefined) : undefined}
      detail={
        agent && (
          <div data-load-detail className="space-y-5">
            <strong className="flex items-center gap-2">
              <Mark name={agent.name} />
              {agent.name}
            </strong>
            <p>最长等待 {agent.wait} 秒</p>
            <p>当前剩余并发 {agent.limit - agent.load}</p>
            <p>
              今日峰值 {Math.max(...agent.slots)} / {agent.limit}
            </p>
            <p>最忙时段 {agent.peak}</p>
            <div className="flex h-24 items-end gap-px">
              {agent.slots.map((n, i) => (
                <span key={i} className="flex-1 bg-fg-blue" style={{ height: (100 * n) / agent.limit + "%" }} />
              ))}
            </div>
          </div>
        )
      }
    >
      <div className="mx-auto max-w-5xl space-y-6 p-4 @2xl:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">今日负载</h2>
          <time className="text-xs tabular-nums text-fg-grey-600">
            演示时钟 · {pad(Math.floor(time / 3600))}:{pad(Math.floor(time / 60) % 60)}:{pad(time % 60)}
          </time>
        </div>
        <div className="grid grid-cols-3 divide-x divide-fg-grey-100 rounded-xl border border-fg-grey-200 py-4">
          {[
            ["运行总数", sum(slots)],
            ["最忙时段", busiest(slots)],
            ["最长等待", Math.max(...rows.map((r) => r.wait)) + " 秒"],
          ].map(([label, value]) => (
            <div key={label} className="px-3">
              <p className="text-xs text-fg-grey-600">{label}</p>
              <output className="mt-2 block text-lg font-semibold">{value}</output>
            </div>
          ))}
        </div>
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">并发热力图</h3>
            <div className="flex items-center gap-1 text-xs text-fg-grey-600">
              空闲
              {[0.1, 0.3, 0.5, 0.7, 1].map((n) => (
                <span key={n} className="size-3 rounded-sm bg-fg-blue" style={{ opacity: n }} />
              ))}
              满载
            </div>
          </div>
          <div className="overflow-x-auto py-2">
            <div className="min-w-[740px] space-y-1.5 px-1">
              {rows.map((r, i) => (
                <div key={r.name} className="grid grid-cols-[64px_repeat(48,minmax(0,1fr))] items-center gap-0.5">
                  <span className="text-xs">{r.name}</span>
                  {r.slots.map((n, j) => {
                    const id = i * 48 + j;
                    return (
                      <Button variant="unstyled"
                        key={id}
                        data-tile={id}
                        aria-label={r.name + " " + clock(j) + " " + (j > now ? "未开始" : n + " / " + r.limit)}
                        tabIndex={id === (active ?? now) ? 0 : -1}
                        onMouseEnter={() => focus(id)}
                        onMouseLeave={() => focus(undefined)}
                        onFocus={() => focus(id)}
                        onBlur={() => focus(undefined)}
                        onKeyDown={(e) => {
                          const step = (
                            { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -48, ArrowDown: 48 } as Record<string, number>
                          )[e.key];
                          if (!step) return;
                          e.preventDefault();
                          if ((step === 1 && j === 47) || (step === -1 && j === 0)) return;
                          const next = document.querySelector<HTMLElement>('[data-tile="' + (id + step) + '"]');
                          if (next) {
                            next.focus();
                            focus(id + step);
                          }
                        }}
                        className={cn(
                          "agent-load-cell relative aspect-square cursor-pointer rounded-sm bg-fg-grey-100",
                          id === active && "ring-2 ring-fg-blue",
                        )}
                        style={{ animationDelay: (i + j) * 11 + "ms" }}
                      >
                        {j <= now && (
                          <span
                            className="absolute inset-y-0 left-0 rounded-sm bg-fg-blue motion-safe:transition-all"
                            style={{ width: j === now ? fill * 100 + "%" : "100%", opacity: n / r.limit }}
                          />
                        )}
                      </Button>
                    );
                  })}
                </div>
              ))}
              <div className="ml-16 flex justify-between text-xs text-fg-grey-600">
                {["00:00", "06:00", "12:00", "18:00", "24:00"].map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </div>
          </div>
          <div className="min-h-10 text-xs leading-5 text-fg-grey-600">
            {hover ? (
              <p role="tooltip">
                {hover.name} · {clock(slot)} ·{" "}
                {slot > now
                  ? "未开始"
                  : hover.slots[slot] +
                    " / " +
                    hover.limit +
                    " · " +
                    Math.round((hover.slots[slot] * 100) / hover.limit) +
                    "%"}
              </p>
            ) : (
              "每格代表半小时，颜色表示并发占比。使用方向键查看相邻时段。当前格按时间填充。"
            )}
          </div>
        </section>
        <div className="overflow-x-auto">
          <NativeTable caption="智能体负载" className="w-full min-w-[540px] text-left tabular-nums">
            <thead>
              <tr>
                {["智能体", "当前负载", "并发", "峰值时段", "运行"].map((t) => (
                  <th key={t} className="py-3 text-xs text-fg-grey-600">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            {rows.map((r, i) => (
              <tbody key={r.name} className="border-t border-fg-grey-100">
                <tr
                  className="cursor-pointer hover:bg-fg-grey-50"
                  onClick={() => expand(opened === i ? undefined : i)}
                >
                  <td>
                    <Button variant="unstyled" aria-expanded={opened === i} className="flex cursor-pointer items-center gap-2 py-3">
                      <Mark name={r.name} tone={i % 4} />
                      {r.name}
                    </Button>
                  </td>
                  <td>
                    <progress value={r.load} max={r.limit} className="mr-2 h-1 w-16" />
                    {Math.round((r.load * 100) / r.limit)}%
                  </td>
                  <td>
                    {r.load} / {r.limit}
                  </td>
                  <td>{r.peak}</td>
                  <td>{r.total}</td>
                </tr>
              </tbody>
            ))}
          </NativeTable>
        </div>
      </div>
    </AgentScreen>
  );
}

"use client";
import { useState, useEffect } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { trace } from "../_review";
const limit = trace[trace.length - 1][5];
export default function RunDetail() {
  const mobile = useTemplateMobile(),
    reduced = useReducedMotion();
  const [time, tick] = useState(16),
    [run, count] = useState(1),
    [stopped, stop] = useState(false);
  const [selection, select] = useState<number | null>();
  const id = selection === undefined && !mobile ? 2 : selection;
  const active = time < limit && !stopped;
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => tick((t) => Math.min(limit, t + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [active, run]);
  const rows = trace.map(([agent, name, input, output, start, end, tokens], i) => {
    const seconds = Math.min(end - start, Math.max(0, time - start));
    const status =
      time >= end ? (i === 3 ? "失败" : "完成") : stopped ? "已停止" : time < start ? "未开始" : "执行中";
    return {
      agent,
      name,
      input,
      output,
      start,
      end,
      seconds,
      status,
      tokens: Math.round((tokens * seconds) / (end - start)),
    };
  });
  const total = rows.reduce((sum, r) => sum + r.tokens, 0);
  const item = id != null ? rows[id] : undefined;
  return (
    <AgentScreen
      slug="run-detail"
      tools={
        <>
          <span className="text-xs">
            #{run} · {active ? "执行中" : stopped ? "已停止" : "已完成"}
          </span>
          {active && (
            <Button size="sm" variant="secondary" onClick={() => stop(true)}>
              停止
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              tick(0);
              stop(false);
              count(run + 1);
            }}
          >
            重新运行
          </Button>
        </>
      }
      detailLabel="步骤详情"
      onClose={() => select(null)}
      detail={
        item && (
          <div className="space-y-4 leading-6">
            <h3 className="font-semibold">{item.name}</h3>
            <p>
              {item.agent} · {item.status}
            </p>
            <p>
              {item.seconds} 秒 · {item.tokens} tokens · ¥{(item.tokens * 0.0002).toFixed(4)}
            </p>
            <h4>输入</h4>
            <p className="rounded-lg bg-fg-grey-50 p-3">{item.input}</p>
            <h4>输出</h4>
            <p className={cn("rounded-lg bg-fg-grey-50 p-3", item.status === "失败" && "text-fg-red")}>
              {time >= item.end ? item.output : "暂无输出"}
            </p>
            {time >= item.end && (
              <Link href={"/templates/agent/step-inspector?step=" + id} className="block text-fg-blue">
                逐条检查
              </Link>
            )}
          </div>
        )
      }
    >
      <div className="space-y-5 p-4">
        <h2 className="font-semibold">经营月报核对</h2>
        <output className="flex flex-wrap justify-between gap-3 border-b border-fg-grey-100 pb-4 text-xs">
          <span>{time} 秒</span>
          <span>¥{(total * 0.0002).toFixed(4)}</span>
          <span>{total} tokens</span>
          <span className={time >= 11 ? "text-fg-red" : ""}>
            {rows.filter((r) => r.status === "失败").length} 步失败
          </span>
        </output>
        <div className="overflow-auto">
          <div className="relative min-w-[340px]">
            <div className="pointer-events-none absolute inset-y-0 right-3 left-32">
              {[0, 5, 10, 15, 20, 25].map((n) => (
                <div
                  key={n}
                  className="absolute inset-y-0 border-l border-fg-grey-100 text-xs text-fg-grey-600"
                  style={{ left: 4 * n + "%" }}
                >
                  {n}
                </div>
              ))}
              <div
                data-now=""
                className="absolute inset-y-0 z-10 border-l border-fg-blue motion-safe:transition-[left] motion-safe:duration-1000"
                style={{ left: 4 * time + "%" }}
              />
            </div>
            <div className="pt-7">
              {rows.map((r, i) => (
                <Button variant="unstyled"
                  type="button"
                  key={i}
                  data-trace={i}
                  onClick={() => select(i)}
                  aria-pressed={id === i}
                  className="relative flex w-full cursor-pointer items-center rounded-lg py-3 pr-3 text-left text-xs hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100/60"
                >
                  <span className="w-32 px-1">
                    {r.name}
                    <span className={cn("mt-1 block", r.status === "失败" ? "text-fg-red" : "text-fg-grey-600")}>
                      {r.status} · {r.seconds} 秒
                    </span>
                  </span>
                  <span className="relative h-4 flex-1">
                    <span
                      className="absolute h-full rounded bg-fg-grey-100"
                      style={{ left: 4 * r.start + "%", width: 4 * (r.end - r.start) + "%" }}
                    />
                    <motion.span
                      key={run}
                      initial={reduced ? false : { width: 0 }}
                      animate={{ width: 4 * r.seconds + "%" }}
                      transition={{ duration: reduced ? 0 : 0.45 }}
                      style={{ left: 4 * r.start + "%" }}
                      className={cn(
                        "absolute h-full overflow-hidden rounded",
                        r.status === "失败"
                          ? "bg-fg-red/50"
                          : r.agent === "工具调用"
                            ? "bg-fg-green-500/40"
                            : "bg-fg-blue/40",
                      )}
                    >
                      {r.status === "执行中" && !reduced && (
                        <motion.span
                          className="absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent"
                          animate={{ x: ["-100%", "100%"] }}
                          transition={{ duration: 1.2, repeat: Infinity }}
                        />
                      )}
                    </motion.span>
                  </span>
                </Button>
              ))}
            </div>
          </div>
        </div>
        <p className="text-xs text-fg-grey-600">本地运行回放。并行步骤共用时间轴，费用按样本用量估算。</p>
      </div>
    </AgentScreen>
  );
}

"use client";
import { useState, useEffect, useRef } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

const workers = [
  ["协调助手", "编制尽调报告", "项目任务书", 0, 120],
  ["资料研究", "提取项目要点", "商业计划书", 2, 39],
  ["财务分析", "核对收入与费用", "季度报表", 5, 60],
  ["行业对标", "比较同业增速", "行业样本", 10, 64],
  ["风险排查", "标记风险事项", "访谈纪要", 20, 85],
  ["报告撰写", "汇总来源和发现", "四份分析结果", 85, 115],
] as const;
const runId = "dd-sample-035";
export default function Orchestration() {
  const mobile = useTemplateMobile();
  const [selection, select] = useState<number | null>();
  const id = selection === undefined && !mobile ? 1 : selection;
  const [elapsed, tick] = useState(24),
    [paused, pause] = useState(false),
    [stopped, stop] = useState(false);
  const [zoom, scale] = useState(1),
    [menu, toggle] = useState(false),
    [compare, show] = useState(false),
    [notice, notify] = useState("");
  const done = elapsed >= 120;
  const canvas = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  useEffect(() => {
    if (paused || stopped || done) return;
    const timer = window.setInterval(() => tick((t) => Math.min(t + 1, 120)), 1000);
    return () => window.clearInterval(timer);
  }, [paused, stopped, done]);
  useEffect(() => {
    const el = canvas.current;
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [zoom, mobile]);
  const rows = workers.map(([name, task, context, start, end], i) => {
    const seconds = Math.max(0, Math.min(elapsed, end) - start);
    const state =
      elapsed >= end ? "已完成" : stopped ? "已停止" : elapsed < start ? "等待中" : paused ? "已暂停" : "执行中";
    const tokens = seconds * (i === 0 ? 6 : 18 + i);
    return {
      name,
      task,
      context,
      start,
      end,
      seconds,
      state,
      tokens,
      cost: tokens * 0.0002,
      calls: [
        ["工具 · 读取" + context, Math.min(6, seconds)],
        ["模型 · " + task, Math.max(0, seconds - 6)],
      ],
    };
  });
  const total = rows.reduce((n, row) => n + row.cost, 0);
  const current = id != null ? rows[id] : undefined;
  function node(i: number) {
    const row = rows[i];
    return (
      <Button variant="unstyled"
        key={row.name}
        data-node={i}
        type="button"
        aria-pressed={id === i}
        className="w-40 cursor-pointer space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3 text-left shadow-sm aria-pressed:border-fg-blue"
        onClick={() => select(i)}
      >
        <span className="flex items-center gap-2 font-medium">
          <Mark name={row.name} tone={i % 4} />
          {row.name}
        </span>
        <span className="block text-xs">{row.task}</span>
        <span className={cn("block text-xs", row.state === "执行中" ? "text-fg-blue" : "text-fg-grey-600")}>
          {row.state} · {row.seconds} 秒
        </span>
        <span className="block h-1 overflow-hidden rounded bg-fg-grey-100">
          <span
            className="block h-full bg-fg-blue motion-safe:transition-[width]"
            style={{ width: (100 * row.seconds) / (row.end - row.start) + "%" }}
          />
        </span>
      </Button>
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(runId);
      notify("已复制运行编号");
    } catch {
      notify("请手动复制 " + runId);
    }
  }
  return (
    <AgentScreen
      slug="orchestration"
      tools={
        <>
          <Button
            size="sm"
            variant="secondary"
            aria-label="运行菜单"
            aria-expanded={menu}
            onClick={() => toggle(!menu)}
          >
            <span className="sr-only sm:not-sr-only">运行菜单</span>
            <span aria-hidden className="sm:hidden">
              ···
            </span>
          </Button>
          {!done && !stopped ? (
            <>
              <Button size="sm" variant="secondary" onClick={() => pause(!paused)}>
                {paused ? "继续运行" : "暂停运行"}
              </Button>
              <Button size="sm" onClick={() => stop(true)}>
                停止运行
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => {
                tick(0);
                pause(false);
                stop(false);
              }}
            >
              重新运行
            </Button>
          )}
        </>
      }
      detailLabel="执行详情"
      onClose={() => select(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            <Mark name={current.name} />
            <h3 className="font-semibold">
              {current.name} · {current.state}
            </h3>
            <p>任务 · {current.task}</p>
            <p>上下文 · {current.context}</p>
            <p>
              {current.seconds} 秒 · {current.tokens} tokens
            </p>
            <p>估算费用 ¥{current.cost.toFixed(4)}</p>
            {current.calls.map(([name, seconds]) => (
              <p key={name}>
                {name} · {seconds} 秒
              </p>
            ))}
          </div>
        )
      }
    >
      <div className="space-y-3 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-medium">项目尽调 · {runId}</h2>
          <output>
            {rows[0].state} · {elapsed} 秒 · ¥{total.toFixed(4)}
          </output>
        </div>
        {menu && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-fg-grey-100 p-2">
            <Button size="sm" variant="secondary" onClick={() => show(!compare)}>
              {compare ? "关闭对比" : "对比上次"}
            </Button>
            <Button variant="secondary" size="sm" onClick={copy}>
              复制运行编号
            </Button>
            <a
              className="text-fg-blue"
              href={
                "data:application/json;charset=utf-8," +
                encodeURIComponent(JSON.stringify({ runId, elapsed, rows }, null, 2))
              }
              download={runId + ".json"}
            >
              下载调用记录
            </a>
            <span role="status">{notice}</span>
          </div>
        )}
        {compare && (
          <div className="rounded-lg bg-fg-grey-50 p-3">
            上次运行 · 132 秒 · ¥1.2600
            <br />
            本次累计 · {elapsed} 秒 · ¥{total.toFixed(4)}
          </div>
        )}
        <div
          ref={canvas}
          data-canvas=""
          className="h-80 cursor-grab touch-none overflow-auto rounded-xl bg-fg-grey-50 active:cursor-grabbing"
          onPointerDown={(e) => {
            if ((e.target as Element).closest("button") || e.button !== 0) return;
            const el = e.currentTarget;
            el.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, y: e.clientY, left: el.scrollLeft, top: el.scrollTop };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            e.currentTarget.scrollLeft = d.left + d.x - e.clientX;
            e.currentTarget.scrollTop = d.top + d.y - e.clientY;
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
        >
          <div className="mx-auto flex w-[920px] flex-col items-center py-5" style={{ zoom }}>
            {node(0)}
            <div className="h-6 w-px bg-fg-grey-300" />
            <div className="h-px w-[720px] bg-fg-grey-300" />
            <div className="flex">
              {rows.slice(1).map((r, i) => (
                <div className="flex w-[180px] flex-col items-center" key={r.name}>
                  <div
                    className={cn(
                      "h-7 w-px bg-fg-grey-300",
                      r.state === "执行中" && "bg-fg-blue motion-safe:animate-pulse",
                    )}
                  />
                  {node(i + 1)}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex justify-center gap-3">
          {[-1, 0, 1].map((n) => (
            <Button variant="unstyled"
              type="button"
              key={n}
              aria-label={n === 0 ? "重置缩放" : n < 0 ? "缩小" : "放大"}
              className="cursor-pointer rounded-lg bg-fg-grey-50 px-3 py-1"
              onClick={() => scale(n ? Math.min(1.6, Math.max(0.4, zoom + n * 0.2)) : 1)}
            >
              {n === 0 ? Math.round(zoom * 100) + "%" : n < 0 ? "−" : "+"}
            </Button>
          ))}
        </div>
        <h2 className="font-medium">调用追踪 · 本地模拟</h2>
        {rows.map((r, i) => (
          <details key={r.name} className="border-t border-fg-grey-100 py-2">
            <summary className="cursor-pointer">
              <span className="inline-block w-20">{r.name}</span>
              <span className="inline-block w-1/3 rounded bg-fg-grey-50">
                <span
                  className="block h-2 rounded bg-fg-blue/60"
                  style={{ marginLeft: (100 * r.start) / 120 + "%", width: (100 * r.seconds) / 120 + "%" }}
                />
              </span>{" "}
              {r.seconds} 秒
            </summary>
            <div className="space-y-2 p-3 text-xs">
              {r.calls.map(([name, seconds]) => (
                <p key={name}>
                  {name} · {seconds} 秒
                </p>
              ))}
              <Button variant="unstyled" type="button" className="cursor-pointer text-fg-blue" onClick={() => select(i)}>
                查看详情
              </Button>
            </div>
          </details>
        ))}
      </div>
    </AgentScreen>
  );
}

"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button, cn } from "@aideui/core";

export interface InspectedCall {
  id: string;
  name: string;
  kind: "模型" | "工具";
  start: number;
  duration: number;
  tokens: number;
  cost: number;
  result: string;
  error?: string;
}
export interface RunNode {
  id: string;
  name: string;
  model: string;
  task: string;
  calls: InspectedCall[];
  children?: RunNode[];
}
export interface RunInspectorProps {
  title?: string;
  root?: RunNode;
  initialSeconds?: number;
  autoPlay?: boolean;
  onInspect?: (agentId: string, callId: string) => void;
}
function call(
  id: string,
  name: string,
  start: number,
  duration: number,
  result: string,
  error?: string,
): InspectedCall {
  const model = id.startsWith("m");
  return {
    id,
    name,
    start,
    duration,
    kind: model ? "模型" : "工具",
    tokens: model ? duration * 320 : 0,
    cost: model ? duration * 0.009 : 0.002,
    result,
    error,
  };
}
const sample: RunNode = {
  id: "lead",
  name: "协调员",
  model: "Orion",
  task: "发布新版定价页",
  calls: [
    call("m1", "制定上线计划", 0, 3, "将调研、文案和开发拆给三个执行者。"),
    call("review", "汇总检查结果", 15, 3, "发现一项构建错误。"),
  ],
  children: [
    {
      id: "research",
      name: "研究员",
      model: "Nova",
      task: "对比同类产品价格",
      calls: [
        call("search", "检索公开报价", 3, 4, "找到 6 份价目表。"),
        call("read", "读取报价页", 7, 3, "确认三个套餐。"),
        call("m2", "汇总报价", 10, 3, "已整理可比价格。"),
      ],
    },
    {
      id: "writer",
      name: "编辑",
      model: "Echo",
      task: "撰写套餐说明",
      calls: [
        call("docs", "阅读品牌手册", 4, 3, "载入语气指南。"),
        call("m3", "生成套餐说明", 7, 5, "已生成三段说明。"),
      ],
    },
    {
      id: "dev",
      name: "开发助手",
      model: "Luna",
      task: "搭建价格页",
      calls: [
        call("branch", "创建分支", 3, 2, "已创建定价页开发分支。"),
        call("m4", "编写页面", 5, 5, "完成页面草稿。"),
        call("build", "构建页面", 10, 4, "构建退出码 1", "未找到套餐配置，无法生成价格表。"),
      ],
      children: [
        {
          id: "test",
          name: "检查员",
          model: "Nova",
          task: "检查断点",
          calls: [call("screen", "检查窄屏布局", 8, 4, "已检查 375 和 768 像素宽度。")],
        },
      ],
    },
  ],
};
function flatten(node: RunNode): InspectedCall[] {
  return [...node.calls, ...(node.children ?? []).flatMap(flatten)];
}
const money = (n: number) => "$" + n.toFixed(3);
export function RunInspector({
  title = "发布新版定价页",
  root = sample,
  initialSeconds = 9,
  autoPlay = true,
  onInspect,
}: RunInspectorProps) {
  const calls = flatten(root);
  const end = Math.max(0, ...calls.map((c) => c.start + c.duration));
  const [clock, seek] = useState(initialSeconds);
  const [paused, pause] = useState(!autoPlay);
  const [open, expand] = useState<string>();
  const now = Math.max(0, Math.min(end, clock));
  const finished = now >= end;
  useEffect(() => {
    if (paused || finished) return;
    const timer = setInterval(() => seek((t) => Math.min(end, t + 0.5)), 500);
    return () => clearInterval(timer);
  }, [paused, finished, end]);
  const visible = calls.filter((c) => c.start <= now);
  const viewport = useRef<HTMLDivElement>(null);
  const previousCenter = useRef(0);
  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    // Follow a widening tree only while the reader is still at its center.
    const center = (el.scrollWidth - el.clientWidth) / 2;
    // On backward seeks the browser clamps scrollLeft before layout effects run.
    const expected = Math.min(previousCenter.current, center * 2);
    if (Math.abs(el.scrollLeft - expected) < 2) el.scrollLeft = center;
    previousCenter.current = center;
  }, [root, visible.length]);
  const complete = (c: InspectedCall) => now >= c.start + c.duration;
  const errors = visible.filter((c) => complete(c) && c.error);
  const totals = [
    ["耗时", now + " 秒"],
    ["费用", money(visible.reduce((s, c) => s + (complete(c) ? c.cost : 0), 0))],
    ["Token", visible.reduce((s, c) => s + (complete(c) ? c.tokens : 0), 0)],
    ["模型调用", visible.filter((c) => c.kind === "模型").length],
    ["工具调用", visible.filter((c) => c.kind === "工具").length],
    ["错误", errors.length],
  ];
  function tree(node: RunNode): React.ReactNode {
    const list = node.calls.filter((c) => c.start <= now);
    const children = (node.children ?? []).filter((n) => flatten(n).some((c) => c.start <= now));
    const failed = list.some((c) => complete(c) && c.error);
    const done = flatten(node).every(complete);
    return (
      <div key={node.id} className="flex w-max flex-col items-center">
        <article className="w-64 rounded-xl border border-fg-grey-200 bg-background p-3 text-xs shadow-sm">
          <header className="flex items-center justify-between gap-2">
            <strong className="text-sm">{node.name}</strong>
            <span className={failed ? "text-fg-red" : done ? "text-fg-green-500" : "text-fg-blue"}>
              {failed ? "失败" : done ? "完成" : "运行中"}
            </span>
          </header>
          <p className="mt-1 text-fg-grey-600">
            {node.model} · {node.task}
          </p>
          {list.map((c) => {
            const key = node.id + "/" + c.id;
            const error = complete(c) && c.error;
            const width = c.duration ? 100 * Math.min(1, (now - c.start) / c.duration) : 100;
            return (
              <div
                key={key}
                className="grid motion-safe:starting:grid-rows-[0fr] grid-rows-[1fr] motion-safe:transition-[grid-template-rows] motion-safe:duration-300"
              >
                <div className="min-h-0 overflow-hidden">
                  <button
                    type="button"
                    aria-label={c.name}
                    aria-expanded={key === open}
                    onClick={() => {
                      if (open !== key) onInspect?.(node.id, c.id);
                      expand(open === key ? undefined : key);
                    }}
                    className={cn(
                      "mt-2 grid w-full cursor-pointer grid-cols-[1fr_4rem_2.75rem] items-center gap-1 rounded py-1 text-left hover:bg-fg-grey-50 focus-visible:outline-offset-[-2px]",
                      error && "text-fg-red",
                    )}
                  >
                    <span className="truncate">
                      {error ? "! " : c.kind === "模型" ? "◇ " : "· "}
                      {c.name}
                    </span>
                    <span className="h-1.5 rounded-full bg-fg-grey-100">
                      <span
                        className={cn(
                          "relative block h-full rounded-full motion-safe:transition-[width] motion-safe:duration-500",
                          error
                            ? "bg-fg-red"
                            : complete(c)
                              ? "bg-fg-blue-400"
                              : "bg-linear-to-r from-fg-blue via-fg-blue-400 to-fg-blue bg-size-[200%_100%] motion-safe:animate-[forge-shimmer_1.2s_linear_infinite]",
                        )}
                        style={{ width: width + "%" }}
                      >
                        {!complete(c) && (
                          <i className="absolute top-1/2 right-0 size-2 -translate-y-1/2 rounded-full bg-fg-blue shadow-sm shadow-fg-blue motion-safe:animate-pulse" />
                        )}
                      </span>
                    </span>
                    <span className="text-right">{Math.min(now - c.start, c.duration)}s</span>
                  </button>
                  <div
                    className={cn(
                      "grid motion-safe:transition-[grid-template-rows] motion-safe:duration-300",
                      key === open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                    aria-hidden={key !== open}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <div className="rounded-lg bg-fg-grey-50 p-2">
                        <strong>
                          {c.kind} · {c.start}s
                        </strong>
                        {complete(c) ? (
                          <>
                            <p>{c.result}</p>
                            {error && <p className="mt-1 text-fg-red">{error}</p>}
                          </>
                        ) : (
                          <p>等待调用结束</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <footer className="mt-2 text-fg-grey-600">
            {list.length} 次调用 · {money(list.reduce((sum, c) => sum + (complete(c) ? c.cost : 0), 0))}
          </footer>
        </article>
        {!!children.length && (
          <>
            <span className="h-4 border-l border-fg-blue-400" aria-hidden />
            <div className="flex items-start">
              {children.map((child, i) => (
                <div key={child.id} className="relative flex flex-col items-center px-2">
                  {i > 0 && (
                    <span aria-hidden className="absolute top-0 left-0 w-1/2 border-t border-fg-blue-400" />
                  )}
                  {i < children.length - 1 && (
                    <span aria-hidden className="absolute top-0 right-0 w-1/2 border-t border-fg-blue-400" />
                  )}
                  <span className="h-4 border-l border-fg-blue-400" aria-hidden />
                  {tree(child)}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }
  return (
    <section aria-label="智能体运行检查器" className="mx-auto min-w-0 max-w-6xl space-y-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">{title}</h2>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            if (finished) {
              seek(0);
              expand(undefined);
              pause(false);
            } else pause(!paused);
          }}
        >
          {finished ? "重播" : paused ? "继续" : "暂停"}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={finished}
          onClick={() => {
            pause(true);
            seek(end);
          }}
        >
          查看完整记录
        </Button>
      </div>
      <dl className="grid grid-cols-3 gap-3 rounded-xl bg-background p-4 md:grid-cols-6">
        {totals.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-fg-grey-600">{k}</dt>
            <dd className={k === "错误" && v ? "text-fg-red" : "tabular-nums"}>{v}</dd>
          </div>
        ))}
      </dl>
      <input
        className="w-full"
        type="range"
        min={0}
        max={end}
        step={0.5}
        aria-label="回放时间"
        value={now}
        onChange={(e) => {
          pause(true);
          seek(+e.target.value);
        }}
      />
      <div ref={viewport} tabIndex={0} aria-label="调用树" className="overflow-auto pb-3">
        <div className="mx-auto w-max">{tree(root)}</div>
      </div>
    </section>
  );
}

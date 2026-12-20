"use client";
import { NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, Toggle, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import { motion, useReducedMotion } from "motion/react";
const work = [
  ["财务助手", "复核季度报表", "两项收入跨期，已在结果中标记。"],
  ["研究助手", "检索项目资料", "找到 12 份公开资料，已按时间排序。"],
  ["写作助手", "整理投委会摘要", "已整理项目亮点和待核实事项。"],
  ["数据助手", "同步项目阶段", "项目阶段已更新到本地台账。"],
  ["审阅助手", "核对合同", "发现两处付款期限差异。"],
];
type State = "待批准" | "失败" | "执行中" | "已完成" | "已拒绝";
type Run = {
  id: number;
  task: number;
  start: number;
  duration: number;
  state: State;
  trigger: string;
  notes: string[];
  parent?: number;
  requested?: number;
};
const seed: Run[] = (["待批准", "失败", "执行中", "待批准", "已完成"] as State[]).map((state, i) => ({
  id: 5 - i,
  task: i,
  state,
  start: -[12, 21, 3, 31, 43][i],
  duration: [6, 9, 3, 12, 10][i],
  trigger: i % 2 ? "定时触发" : "任务分派",
  notes: [],
}));
function spawn(runs: Run[], now: number, task: number, trigger: string, parent?: number): Run {
  return { id: runs[0].id + 1, task, start: now, duration: 0, state: "执行中", trigger, notes: [], parent };
}
const stamp = (s: number) => new Date((36000 + s) * 1000).toISOString().slice(11, 19);
export default function Executions() {
  const mobile = useTemplateMobile(),
    reduced = useReducedMotion();
  const [live, toggle] = useState(true),
    [selection, select] = useState<number | null>(),
    [draft, edit] = useState("");
  const [{ now, runs }, set] = useState({ now: 0, runs: seed });
  const current = runs.find((r) => r.id === (selection === undefined && !mobile ? 5 : selection));
  const [task, choose] = useState(0);
  const [filter, change] = useState("全部");
  const list = runs.filter((r) => filter === "全部" || r.state === filter);
  const start = Math.floor(now / 20) * 20 - 60;
  const x = (t: number) => t - start;
  function view(id: number | null) {
    edit("");
    select(id);
  }
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(
      () =>
        set((prev) => {
          const now = prev.now + 1;
          const next = prev.runs.map((r): Run =>
            r.state !== "执行中"
              ? r
              : { ...r, duration: now - r.start, state: now - r.start >= 12 ? "已完成" : "执行中" },
          );
          if (now % 18 === 0) next.unshift(spawn(next, now, (now / 18) % work.length, "定时触发"));
          return { now, runs: next.filter((r, i) => i < 80 || r.state === "待批准" || r.id === selection) };
        }),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [live, selection]);
  function launch(parent?: Run) {
    const r = spawn(runs, now, parent?.task ?? task, parent ? "重试" : "手动触发", parent?.id);
    set({ now, runs: [r, ...runs] });
    view(r.id);
    change("全部");
    toggle(true);
  }
  function patch(r: Run, values: Partial<Run>) {
    set((prev) => ({ ...prev, runs: prev.runs.map((t) => (t.id === r.id ? { ...t, ...values } : t)) }));
  }
  return (
    <AgentScreen
      slug="executions"
      tools={
        <>
          <label className="flex items-center gap-2 text-xs">
            实时
            <Toggle ariaLabel="实时推进" checked={live} onChange={() => toggle(!live)} />
          </label>
          <NativeSelect
            className="max-w-32 rounded-lg bg-fg-grey-50 p-2 text-xs"
            aria-label="选择任务"
            value={task}
            onChange={(e) => choose(+e.target.value)}
          >
            {work.map(([, name], i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </NativeSelect>
          <Button size="sm" onClick={() => launch()}>
            立即运行
          </Button>
        </>
      }
      detailLabel="运行详情"
      onClose={() => view(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            <div className="flex items-center gap-2">
              <Mark name={work[current.task][0]} tone={current.task % 4} />
              {work[current.task][0]}
            </div>
            <h3 className="font-semibold">
              #{current.id} · {work[current.task][1]}
            </h3>
            <p className={current.state === "失败" ? "text-fg-red" : "text-fg-grey-600"}>
              {current.state} · {current.trigger}
              {current.parent && " #" + current.parent}
            </p>
            {current.requested !== undefined && <p>发起审批 {stamp(current.requested)}</p>}
            <p>
              开始 {stamp(current.start)}
              <br />
              执行 {current.duration} 秒 · ¥{(current.duration * 0.008).toFixed(3)}
            </p>
            {current.state === "待批准" && (
              <div className="space-y-3 rounded-lg bg-fg-grey-50 p-3">
                <p>允许把核对结果写入本地示例吗？</p>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => {
                      patch(current, { state: "执行中", requested: current.start, start: now, duration: 0 });
                      toggle(true);
                    }}
                  >
                    批准
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => patch(current, { state: "已拒绝" })}>
                    拒绝
                  </Button>
                </div>
              </div>
            )}
            {current.state === "失败" && (
              <>
                <p>读取资料超时，原记录保留。</p>
                <Button size="sm" onClick={() => launch(current)}>
                  重试
                </Button>
              </>
            )}
            <ol>
              {["读取资料", "核对内容", "保存结果"].map((step, i) => (
                <li key={step}>
                  {current.state === "已完成" || (current.duration >= 4 * (i + 1) && i < 2) ? "✓" : "○"} {step}
                </li>
              ))}
            </ol>
            {current.state === "已完成" && <p>{work[current.task][2]}</p>}
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                patch(current, { notes: [...current.notes, draft.trim()] });
                edit("");
              }}
            >
              <NativeTextArea
                aria-label="跟进内容"
                placeholder="记录跟进事项"
                className="w-full rounded-lg bg-fg-grey-50 p-2"
                value={draft}
                onChange={(e) => edit(e.target.value)}
              />
              <Button size="sm" variant="secondary" type="submit" disabled={!draft.trim()}>
                添加跟进
              </Button>
            </form>
            {current.notes.map((n, i) => (
              <p className="break-all" key={i}>
                {n}
              </p>
            ))}
          </div>
        )
      }
    >
      <div className="p-4">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <NativeSelect
            aria-label="运行状态"
            className="rounded-lg bg-fg-grey-50 p-2"
            value={filter}
            onChange={(e) => {
              change(e.target.value);
              view(null);
            }}
          >
            {["全部", "待批准", "失败", "执行中", "已完成", "已拒绝"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </NativeSelect>
          <output className="text-xs text-fg-grey-600">
            模拟时间 · {stamp(now)} {live ? "" : "已暂停"}
          </output>
        </div>
        <div className="overflow-auto">
          <div className="relative min-w-[320px]">
            <div className="absolute inset-y-0 right-0 left-36 @[560px]:left-44">
              {[0, 20, 40, 60, 80].map((t) => (
                <div key={t} style={{ left: t + "%" }} className="absolute inset-y-0 border-l border-fg-grey-100">
                  <span
                    className={cn(
                      "ml-1 whitespace-nowrap text-xs text-fg-grey-600",
                      t % 40 !== 0 && "hidden @[560px]:inline",
                    )}
                  >
                    <span className="hidden @[560px]:inline">{stamp(start + t).slice(0, 3)}</span>
                    {stamp(start + t).slice(3)}
                  </span>
                </div>
              ))}
              <div
                data-now=""
                style={{ left: x(now) + "%" }}
                className="pointer-events-none absolute inset-y-0 z-10 border-l border-fg-blue"
              />
            </div>
            <div className="pt-8">
              {list.map((r) => {
                const offset = x(r.start),
                  running = r.state === "执行中";
                return (
                  <Button variant="unstyled"
                    data-run={r.id}
                    key={r.id}
                    type="button"
                    aria-pressed={current?.id === r.id}
                    onClick={() => view(r.id)}
                    className="relative flex w-full cursor-pointer items-center rounded-lg py-3 text-left hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100/60"
                  >
                    <span className="w-36 shrink-0 px-1 text-xs @[560px]:w-44 @[560px]:px-2 @[560px]:text-sm">
                      #{r.id} {work[r.task][1]}
                      <span
                        className={cn("block text-xs", r.state === "失败" ? "text-fg-red" : "text-fg-grey-600")}
                      >
                        {work[r.task][0]} · {r.state}
                      </span>
                    </span>
                    <span className="relative h-5 flex-1">
                      {offset + r.duration < 0 ? (
                        <span className="text-xs text-fg-grey-600">
                          ← {stamp(r.start)} · {r.duration} 秒
                        </span>
                      ) : (
                        <>
                          <span
                            style={{
                              left: Math.max(0, offset) + "%",
                              width: Math.max(1, r.duration + Math.min(0, offset)) + "%",
                            }}
                            className={cn(
                              "absolute inset-y-0 overflow-hidden rounded-md",
                              running
                                ? "bg-fg-blue/30 ring-1 ring-fg-blue"
                                : r.state === "失败"
                                  ? "bg-fg-red/40"
                                  : r.state === "待批准"
                                    ? "bg-fg-yellow-500/40"
                                    : "bg-fg-grey-300",
                            )}
                          >
                            {running && live && !reduced && (
                              <motion.span
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/70 to-transparent"
                                animate={{ x: ["-100%", "100%"], opacity: [0.3, 1, 0.3] }}
                                transition={{ duration: 1.6, repeat: Infinity }}
                              />
                            )}
                          </span>
                          <span
                            className="absolute ml-1 whitespace-nowrap text-xs"
                            style={{ left: Math.max(1, offset + r.duration) + "%" }}
                          >
                            {r.duration} 秒
                          </span>
                        </>
                      )}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        </div>
        {!list.length && <p>没有符合条件的运行</p>}
      </div>
    </AgentScreen>
  );
}

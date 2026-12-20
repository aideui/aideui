"use client";
import { NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect, useRef } from "react";
import { Button, HandoffSwimlanes, type HandoffStep } from "@aideui/core";
import { AgentScreen } from "../_screen";

import { motion, useReducedMotion } from "motion/react";
const lanes = [
  ["负责人", "审批人"],
  ["协调助手", "分派任务"],
  ["财务助手", "核对金额"],
  ["资料库", "查询工具"],
  ["报告助手", "生成草稿"],
].map(([name, role], i) => ({ id: String(i), name, role }));
const flow = [
  [0, "提交需求", "整理青山科技本季度收入。"],
  [1, "拆解任务", "按合同和回款分别核对。"],
  [2, "检查报表", "找到两笔跨期回款。"],
  [3, "读取合同", "已获取合同编号与签署时间。"],
  [4, "生成草稿", "将跨期款项列为单独一项。"],
  [0, "确认归档", "将草稿归档到本地项目样本。"],
  [3, "归档报告", "本地样本已归档。"],
] as const;
const gate = 5;
export default function Handoffs() {
  const [step, advance] = useState(1),
    [paused, pause] = useState(false),
    [denied, reject] = useState(false);
  const [height, resize] = useState(488),
    [generation, restart] = useState(0);
  const drag = useRef<number | null>(null),
    chart = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion(),
    waiting = step === gate && !denied,
    finished = step === flow.length || denied;
  useEffect(() => {
    if (paused || waiting || finished) return;
    const timer = window.setTimeout(() => advance(step + 1), 1700);
    return () => window.clearTimeout(timer);
  }, [paused, waiting, finished, step, generation]);
  useEffect(() => {
    const scroll = chart.current?.querySelector(".overflow-x-auto");
    if (scroll) scroll.scrollLeft = Math.max(0, Math.min(step, flow.length - 1) * 110 + 180 - scroll.clientWidth);
    if (chart.current) chart.current.scrollTop = waiting ? chart.current.scrollHeight : 0;
  }, [step, waiting]);
  function decide(_: string, ok: boolean) {
    if (!waiting) return;
    if (ok) advance(gate + 1);
    else reject(true);
  }
  const steps: HandoffStep[] = flow.map(([lane, label], i) => ({
    id: String(i),
    label,
    lane: String(lane),
    column: i,
    after: i ? [String(i - 1)] : [],
    state: i < step ? "done" : i > step ? "pending" : denied ? "rejected" : "running",
    approval: i === gate,
  }));
  const clamp = (v: number) => resize(Math.max(170, Math.min(560, v)));
  return (
    <AgentScreen
      slug="handoffs"
      tools={
        <>
          {!finished && !waiting && (
            <Button size="sm" variant="secondary" onClick={() => pause(!paused)}>
              {paused ? "继续回放" : "暂停回放"}
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => {
              advance(1);
              reject(false);
              pause(false);
              restart(generation + 1);
            }}
          >
            重新回放
          </Button>
        </>
      }
    >
      <div className="flex h-full min-h-[465px] flex-col px-3 py-2">
        <div ref={chart} className="min-h-40 max-h-[72%] shrink-0 overflow-auto" style={{ height }}>
          <HandoffSwimlanes title="季度收入核对" lanes={lanes} steps={steps} onDecision={decide} />
        </div>
        <div
          role="separator"
          aria-label="调整泳道高度"
          aria-orientation="horizontal"
          tabIndex={0}
          aria-valuenow={height}
          aria-valuemin={170}
          aria-valuemax={560}
          onDoubleClick={() => resize(488)}
          onKeyDown={(e) => {
            if (["ArrowDown", "ArrowUp", "Enter"].includes(e.key)) {
              e.preventDefault();
              clamp(e.key === "Enter" ? 488 : height + (e.key === "ArrowDown" ? 20 : -20));
            }
          }}
          onPointerDown={(e) => {
            drag.current = e.clientY - height;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (drag.current !== null) clamp(e.clientY - drag.current);
          }}
          onPointerUp={() => (drag.current = null)}
          onLostPointerCapture={() => (drag.current = null)}
          className="grid h-5 shrink-0 cursor-row-resize touch-none place-items-center border-y border-fg-grey-100 hover:bg-fg-grey-50"
        >
          <span className="h-1 w-10 rounded-full bg-fg-grey-300" />
        </div>
        <div className="flex items-center justify-between py-2 text-xs">
          <h2 className="font-medium">交接记录 · 本地回放</h2>
          <output>
            {denied ? "已拒绝，未归档" : finished ? "已归档" : waiting ? "等待审批" : paused ? "已暂停" : "执行中"}
          </output>
        </div>
        <div className="min-h-0 flex-1 overflow-auto" key={generation}>
          <NativeTable caption="交接记录" className="w-full min-w-[350px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-background text-fg-grey-600">
              <tr>
                {["发起方", "接收方", "任务和详情", "状态"].map((t) => (
                  <th key={t} className="p-2 font-medium">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {steps
                .slice(1, step + 1)
                .reverse()
                .map((s) => {
                  const i = s.column;
                  return (
                    <motion.tr
                      key={s.id}
                      data-handoff={i}
                      initial={reduced ? false : { opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="border-t border-fg-grey-100"
                    >
                      <td className="p-1 @[500px]:p-2">{lanes[flow[i - 1][0]].name}</td>
                      <td className="p-1 @[500px]:p-2">{lanes[flow[i][0]].name}</td>
                      <td className="max-w-44 p-2">
                        <details>
                          <summary className="cursor-pointer">{s.label}</summary>
                          <p className="py-2 leading-5">{flow[i][2]}</p>
                        </details>
                      </td>
                      <td className="p-1 @[500px]:p-2">
                        {i === gate && waiting ? (
                          <div className="flex gap-2">
                            <Button size="sm" onClick={() => decide(s.id, true)}>
                              批准
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => decide(s.id, false)}>
                              拒绝
                            </Button>
                          </div>
                        ) : s.state === "rejected" ? (
                          <span className="text-fg-red">已拒绝</span>
                        ) : s.state === "done" ? (
                          i === gate ? (
                            "已批准"
                          ) : (
                            "已完成"
                          )
                        ) : (
                          "执行中"
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
            </tbody>
          </NativeTable>
        </div>
      </div>
    </AgentScreen>
  );
}

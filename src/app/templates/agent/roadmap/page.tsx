"use client";
import { NativeSelect } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect, useRef } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import { motion, useReducedMotion } from "motion/react";
const agents = ["研究助手", "财务助手", "审阅助手", "写作助手"];
const states = ["待确认", "执行中", "依赖中", "已延期", "已完成", "计划中"];
const names = [
  "确认收入统计口径",
  "汇总财务报表",
  "撰写尽调结论",
  "补充访谈记录",
  "核对持股结构",
  "梳理项目里程碑",
  "确认披露范围",
  "整理项目摘要",
  "复核回款明细",
  "检查数据授权",
  "更新竞品列表",
  "生成投委会材料",
  "核查合同条款",
  "对比行业估值",
  "收集经营指标",
  "草拟下月计划",
];
const initial = names.map((name, id) => ({
  name,
  id,
  agent: [1, 1, 3, 0, 2, 0, 2, 3, 1, 2, 0, 3, 2, 0, 1, 3][id],
  start: [-1, -3, 4, -5, -8, 6, 1, 4, -4, -2, 8, 13, 4, 9, 14, 17][id],
  days: [3, 6, 6, 4, 5, 4, 2, 5, 7, 3, 5, 6, 4, 7, 5, 5][id],
  status: [0, 1, 2, 3, 4, 5, 0, 2, 1, 0, 5, 2, 5, 5, 5, 5][id],
  parent: ({ 2: 0, 7: 6, 11: 2 } as Record<number, number>)[id],
}));
const cell = 40,
  days = Array.from({ length: 38 }, (_, i) => i - 12);
const pos = (day: number) => (day + 12) * cell;
export default function Roadmap() {
  const mobile = useTemplateMobile(),
    reduced = useReducedMotion();
  const board = useRef<HTMLDivElement>(null);
  const [today, setDate] = useState<Date>(),
    [tasks, set] = useState(initial),
    [agent, choose] = useState(""),
    [state, filter] = useState(""),
    [selection, select] = useState<number | null>();
  const id = selection === undefined && !mobile ? 0 : selection;
  const current = id != null ? tasks[id] : undefined;
  const visible = tasks.filter(
    (t) => (!agent || agents[t.agent] === agent) && (!state || states[t.status] === state),
  );
  function center() {
    const el = board.current;
    if (el) el.scrollLeft = pos(0) - el.clientWidth * 0.34;
  }
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDate(new Date());
      center();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [mobile]);
  function date(day: number) {
    if (!today) return "";
    const d = new Date(today);
    d.setDate(d.getDate() + day);
    return d.getMonth() + 1 + "/" + d.getDate();
  }
  function confirm(i: number) {
    set(
      tasks.map((t) =>
        t.id === i ? { ...t, status: 4 } : t.parent === i && t.status === 2 ? { ...t, status: 5 } : t,
      ),
    );
  }
  return (
    <AgentScreen
      slug="roadmap"
      tools={
        <>
          <NativeSelect
            className="rounded-lg bg-fg-grey-50 p-2 text-xs"
            aria-label="按助手筛选"
            value={agent}
            onChange={(e) => {
              choose(e.target.value);
              select(null);
            }}
          >
            <option value="">全部助手</option>
            {agents.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
          <NativeSelect
            className="rounded-lg bg-fg-grey-50 p-2 text-xs"
            aria-label="按状态筛选"
            value={state}
            onChange={(e) => {
              filter(e.target.value);
              select(null);
            }}
          >
            <option value="">全部状态</option>
            {states.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
          <Button size="sm" variant="secondary" onClick={center}>
            今天
          </Button>
        </>
      }
      detailLabel="交付详情"
      onClose={() => select(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            <Mark name={agents[current.agent]} tone={current.agent} />
            <h3 className="font-semibold">{current.name}</h3>
            <p>
              {agents[current.agent]} · {states[current.status]}
            </p>
            <p>
              {date(current.start)} 至 {date(current.start + current.days - 1)} · {current.days} 天
            </p>
            {current.status === 0 && (
              <>
                <p>资料已备齐。确认后将解除相关任务的等待状态。</p>
                <Button size="sm" onClick={() => confirm(current.id)}>
                  确认交付
                </Button>
              </>
            )}
            {current.parent !== undefined && (
              <Button variant="unstyled"
                type="button"
                className="cursor-pointer text-left text-fg-blue"
                onClick={() => select(current.parent)}
              >
                前置任务 · {tasks[current.parent].name}
              </Button>
            )}
            {current.status === 3 && <p className="text-fg-red">已超过计划交付日，仍缺少访谈附件。</p>}
            {tasks
              .filter((t) => t.parent === id)
              .map((t) => (
                <Button variant="unstyled"
                  type="button"
                  className="block cursor-pointer text-left text-fg-blue"
                  key={t.id}
                  onClick={() => select(t.id)}
                >
                  {t.name} · {states[t.status]}
                </Button>
              ))}
          </div>
        )
      }
    >
      <div className="flex h-full flex-col">
        <output className="p-3 text-xs text-fg-grey-600">
          {visible.length} 项交付 · {visible.filter((t) => t.status === 0).length} 项待确认
        </output>
        <div className="min-h-0 flex-1 overflow-auto" ref={board} data-roadmap="">
          {!visible.length ? (
            <p className="p-4">没有符合条件的任务</p>
          ) : (
            <div
              className="relative min-h-full"
              style={{
                width: days.length * cell,
                backgroundImage: "linear-gradient(to right,var(--fg-grey-100) 1px,transparent 1px)",
                backgroundSize: cell + "px 100%",
              }}
            >
              <div className="sticky top-0 z-20 flex border-b border-fg-grey-100 bg-background py-2 text-xs">
                {days.map((day) => (
                  <span
                    key={day}
                    data-today={day === 0 || undefined}
                    style={{ width: cell }}
                    className={cn(
                      "py-1 text-center",
                      day === 0 ? "rounded-md bg-fg-blue text-white" : "text-fg-grey-600",
                    )}
                  >
                    {day === 0 ? "今天" : date(day)}
                  </span>
                ))}
              </div>
              <div
                className="pointer-events-none absolute inset-y-0 border-l border-fg-blue/50"
                style={{ left: pos(0) + cell / 2 }}
              />
              {visible.map((t) => (
                <motion.div
                  layout={reduced ? false : "position"}
                  key={t.id}
                  className="relative h-16"
                  transition={{ duration: 0.24 }}
                >
                  <Button variant="unstyled"
                    type="button"
                    data-lane={t.id}
                    aria-pressed={id === t.id}
                    onClick={() => select(t.id)}
                    style={{ left: pos(t.start) }}
                    className="absolute top-1 cursor-pointer whitespace-nowrap text-left text-xs"
                  >
                    <span className="block pb-1 font-medium">
                      {t.name} · {states[t.status]}
                    </span>
                    <span
                      className={cn(
                        "block h-5 rounded-md border",
                        [
                          "border-fg-yellow-500 bg-fg-yellow-500/20",
                          "border-fg-blue/50 bg-fg-blue/15",
                          "border-dashed border-fg-grey-300 bg-fg-grey-100",
                          "border-fg-red bg-fg-red/10",
                          "border-fg-green-500 bg-fg-green-500/20",
                          "border-fg-grey-200 bg-fg-grey-100",
                        ][t.status],
                        id === t.id && "ring-2 ring-fg-blue/40",
                      )}
                      style={{ width: t.days * cell }}
                    >
                      <span className="sticky left-0 px-2">{agents[t.agent]}</span>
                    </span>
                  </Button>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AgentScreen>
  );
}

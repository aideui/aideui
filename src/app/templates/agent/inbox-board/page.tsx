"use client";
import { NativeSelect, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect, useRef, useCallback } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import { LayoutGroup, motion, useReducedMotion } from "motion/react";

const agents = ["研究助手", "审阅助手", "写作助手", "数据助手"];
const labels = {
  review: "待审批",
  failed: "运行失败",
  running: "进行中",
  approved: "已批准",
  rejected: "已拒绝",
  done: "已完成",
};
type Status = keyof typeof labels;
type Task = {
  id: number;
  title: string;
  agent: string;
  note: string;
  status: Status;
  lane: number;
  moving?: boolean;
};
const initial: Task[] = [
  {
    id: 1,
    title: "更新项目跟踪表",
    agent: agents[3],
    note: "需确认 3 家企业的最新融资阶段。",
    status: "review",
    lane: 0,
  },
  {
    id: 2,
    title: "整理访谈附件",
    agent: agents[0],
    note: "缺少一份访谈记录，等待重试。",
    status: "failed",
    lane: 0,
  },
  { id: 3, title: "复核合同条款", agent: agents[1], note: "逐条对照签署版和归档版。", status: "running", lane: 1 },
  {
    id: 4,
    title: "起草投后月报",
    agent: agents[2],
    note: "汇总本月经营指标和风险事项。",
    status: "running",
    lane: 1,
  },
  {
    id: 5,
    title: "整理周会纪要",
    agent: agents[2],
    note: "已提取 6 项行动和 3 项待确认事项。",
    status: "done",
    lane: 2,
  },
  {
    id: 6,
    title: "核对收入明细",
    agent: agents[3],
    note: "已核对 12 份报表，未发现差异。",
    status: "done",
    lane: 2,
  },
];
export default function Board() {
  const mobile = useTemplateMobile();
  const reduced = useReducedMotion();
  const [tasks, set] = useState(initial);
  const [selection, select] = useState<number | null>();
  const [creating, toggle] = useState(false);
  const [title, edit] = useState("");
  const [agent, assign] = useState(agents[0]);
  const [filter, choose] = useState("");
  const [result, open] = useState<Task>();
  const timers = useRef(new Set<number>());
  const visible = tasks.filter((t) => !filter || t.agent === filter);
  const current = visible.find((t) => t.id === (selection === undefined && !mobile ? 1 : selection));
  function after(ms: number, action: () => void) {
    const timer = window.setTimeout(() => {
      timers.current.delete(timer);
      action();
    }, ms);
    timers.current.add(timer);
  }
  const move = useCallback(
    (id: number, status: Status) => {
      set((prev) =>
        prev.map((t) =>
          t.id === id
            ? {
                ...t,
                status,
                note:
                  t.status === "failed"
                    ? "已补充访谈记录，重新整理附件。"
                    : status === "approved"
                      ? "已确认融资阶段。"
                      : t.note,
                moving: true,
              }
            : t,
        ),
      );
      after(reduced ? 0 : 480, () =>
        set((prev) =>
          prev.map((t) => (t.id === id ? { ...t, lane: status === "running" ? 1 : 2, moving: false } : t)),
        ),
      );
    },
    [reduced],
  );
  useEffect(() => {
    const running = timers.current;
    const ids = initial
      .filter((t) => t.status === "running")
      .map((t, i) => window.setTimeout(() => move(t.id, "done"), (i + 1) * 45000));
    return () => {
      ids.forEach((id) => window.clearTimeout(id));
      running.forEach((id) => window.clearTimeout(id));
      running.clear();
    };
  }, [move]);
  function run(id: number) {
    after(5500, () => move(id, "done"));
  }
  return (
    <AgentScreen
      slug="inbox-board"
      tools={
        <>
          <NativeSelect
            aria-label="筛选智能体"
            value={filter}
            onChange={(e) => {
              choose(e.target.value);
              select(null);
            }}
            className="rounded-lg bg-fg-grey-50 p-2"
          >
            <option value="">全部成员</option>
            {agents.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
          <Button
            size="sm"
            onClick={() => {
              assign(filter || agents[0]);
              edit("");
              toggle(true);
            }}
          >
            新建任务
          </Button>
        </>
      }
      detailLabel="任务详情"
      onClose={() => select(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            <h3 className="break-all text-lg font-semibold">{current.title}</h3>
            <p className="flex items-center gap-2">
              <Mark name={current.agent} />
              {current.agent}
            </p>
            <p>{current.note}</p>
            <output className="block">{labels[current.status]}</output>
            <div className="flex gap-2">
              {current.status === "review" ? (
                <>
                  <Button onClick={() => move(current.id, "approved")}>批准</Button>
                  <Button variant="secondary" onClick={() => move(current.id, "rejected")}>
                    拒绝
                  </Button>
                </>
              ) : current.status === "failed" ? (
                <Button
                  onClick={() => {
                    move(current.id, "running");
                    run(current.id);
                  }}
                >
                  重试
                </Button>
              ) : (
                <Button onClick={() => open(current)}>打开任务</Button>
              )}
            </div>
            <h4 className="border-t border-fg-grey-100 pt-4">执行记录</h4>
            <ol>
              <li>已指派给{current.agent}</li>
              <li>{current.id === 2 && current.status !== "failed" ? "已重新读取本地附件" : "已检查任务要求"}</li>
              <li>{labels[current.status]}</li>
            </ol>
            <p className="text-xs text-fg-grey-600">本地样本，不写入项目。</p>
          </div>
        )
      }
    >
      <LayoutGroup>
        <div className="grid grid-cols-1 items-start gap-3 p-4 @[610px]:grid-cols-3">
          {["需要你确认", "进行中", "已结束"].map((name, lane) => {
            const group = visible.filter((t) => t.lane === lane);
            return (
              <div key={name} data-lane={lane} className="min-w-0 space-y-3 rounded-xl bg-fg-grey-50 p-2">
                <h2 className="flex justify-between p-2 font-medium">
                  {name}
                  <span>{group.length}</span>
                </h2>
                {group.map((t) => (
                  <motion.button
                    layoutId={"task-" + t.id}
                    transition={{ duration: reduced ? 0 : 0.32 }}
                    type="button"
                    key={t.id}
                    data-task={t.id}
                    aria-pressed={current?.id === t.id}
                    className="w-full cursor-pointer space-y-3 rounded-xl border border-fg-grey-100 bg-background p-3 text-left shadow-sm hover:border-fg-grey-300 aria-pressed:border-fg-blue"
                    onClick={() => select(t.id)}
                  >
                    <span className="flex items-center gap-2">
                      <span className={cn(t.status === "running" && "motion-safe:animate-pulse")}>
                        <Mark name={t.agent} tone={agents.indexOf(t.agent)} />
                      </span>
                      <strong className="break-all">{t.title}</strong>
                    </span>
                    <span className="block text-xs leading-5 text-fg-grey-600">{t.note}</span>
                    <span className="flex flex-wrap justify-between gap-1 text-xs">
                      <span>{t.agent}</span>
                      <span
                        className={cn(
                          "flex items-center gap-1",
                          t.status === "failed"
                            ? "text-fg-red"
                            : t.moving || t.status === "running"
                              ? "text-fg-blue"
                              : "text-fg-grey-600",
                        )}
                      >
                        {t.status === "running" && (
                          <i className="size-3 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />
                        )}
                        {labels[t.status]}
                      </span>
                    </span>
                  </motion.button>
                ))}
                {!group.length && <p className="p-4 text-center text-xs text-fg-grey-600">暂无任务</p>}
              </div>
            );
          })}
        </div>
      </LayoutGroup>
      <Modal open={creating} onOpenChange={toggle} title="新建任务" mobileSheet>
        <form
          className="space-y-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            const id = tasks.length + 1;
            set([
              {
                id,
                title: title.trim(),
                agent,
                status: "running",
                lane: 1,
                note: "根据任务要求整理本地样本资料。",
              },
              ...tasks,
            ]);
            choose("");
            select(id);
            toggle(false);
            run(id);
          }}
        >
          <NativeTextArea
            aria-label="任务内容"
            placeholder="描述任务内容"
            value={title}
            onChange={(e) => edit(e.target.value)}
            className="w-full rounded-lg border border-fg-grey-200 p-3"
          />
          <NativeSelect
            aria-label="指定成员"
            className="block rounded-lg bg-fg-grey-50 p-2"
            value={agent}
            onChange={(e) => assign(e.target.value)}
          >
            {agents.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </NativeSelect>
          <Button type="submit" disabled={!title.trim()}>
            创建任务
          </Button>
        </form>
      </Modal>
      <Modal
        open={!!result}
        onOpenChange={(v) => {
          if (!v) open(undefined);
        }}
        title="任务记录"
        mobileSheet
      >
        <div className="space-y-4 p-5">
          <strong className="break-all">{result?.title}</strong>
          <p>
            {result?.agent} · {result && labels[result.status]}
          </p>
          <p>{result?.note}</p>
          <Button onClick={() => open(undefined)}>关闭记录</Button>
        </div>
      </Modal>
    </AgentScreen>
  );
}

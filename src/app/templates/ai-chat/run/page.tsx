"use client";
import { NativeTable } from "@aideui/core/components/ui/native-controls";
import { useEffect, useState, type ComponentProps } from "react";
import { AgentPlan, Button } from "@aideui/core";
import { ChatWorkspace, FileTabs, useFiles } from "../_workspace";

type Steps = ComponentProps<typeof AgentPlan>["steps"];
const initial: Steps = [
  { id: "sales", title: "读取第三季度收入", detail: "财务表 · 第三季度收入 1,266 万元" },
  { id: "renew", title: "核对本季续约情况", detail: "合同台账 · 103 家到期，89 家续约" },
  { id: "risk", title: "整理风险清单", detail: "客户跟踪表 · 14 家未续约" },
  { id: "review", title: "检查季度简报格式", detail: "董事会模板 · 金额和比例保留一位小数" },
];
const edits = [
  ["sales", "收入", "1,200 万元", "1,266 万元"],
  ["renew", "续约率", "85.0%", "86.4%"],
  ["risk", "待跟进客户", "10 家", "14 家"],
];
type Stage = "review" | "running" | "decision" | "approved" | "denied" | "stopped";
export default function Run() {
  const [steps, change] = useState<Steps>(initial);
  const [stage, set] = useState<Stage>("review");
  const [count, advance] = useState(0);
  const [panel, show] = useState(false);
  const [choices, update] = useState<Record<string, boolean>>({});
  const tabs = useFiles("待确认");
  const selectTab = tabs.select;
  const running = stage === "running";
  const waiting = stage === "decision";
  const ready = waiting || stage === "approved" || stage === "denied";
  const changes = edits.filter(([id]) => steps.some((s) => s.id === id));
  const complete = changes.every(([id]) => choices[id] !== undefined);
  const labels = {
    review: "待执行",
    running: "执行中",
    decision: "等待审批",
    approved: "已批准",
    denied: "已拒绝",
    stopped: "已停止",
  };
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => {
      advance(count + 1);
      if (count + 1 === steps.length) {
        set("decision");
        selectTab("待确认");
        show(true);
      }
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [running, count, steps.length, selectTab]);
  function reviewAll(value: boolean) {
    update(Object.fromEntries(changes.map(([id]) => [id, value])));
  }
  function restart() {
    set("review");
    advance(0);
    update({});
    show(false);
    selectTab("待确认");
  }
  const activity = steps.slice(0, count);
  const files = ready ? ["季度简报.md", "执行记录.csv"] : ["执行记录.csv"];
  return (
    <ChatWorkspace
      title="第三季度董事会简报"
      label="审阅"
      open={panel}
      toggle={show}
      panel={
        <>
          <FileTabs {...tabs} />
          {tabs.current === "执行记录.csv" ? (
            <NativeTable caption="任务结果" className="w-full text-left text-xs">
              <thead>
                <tr>
                  <th>任务</th>
                  <th>结果</th>
                </tr>
              </thead>
              <tbody>
                {activity.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3">{s.title}</td>
                    <td>{s.detail ?? "已记录"}</td>
                  </tr>
                ))}
              </tbody>
            </NativeTable>
          ) : tabs.current === "季度简报.md" ? (
            <article className="space-y-3 rounded-xl bg-background p-4">
              <h2 className="font-semibold">第三季度简报</h2>
              {ready
                ? changes.map(([id, label, before, after]) => (
                    <p key={id}>
                      {label} · {choices[id] === false ? before : after}
                    </p>
                  ))
                : "等待新一轮执行"}
              <p>{labels[stage]} · 本地草稿</p>
            </article>
          ) : (
            <div className="space-y-4">
              <h2 className="font-semibold">{labels[stage]}</h2>
              {ready ? (
                <>
                  <p>逐条审阅数据修订，审批仅保存在本页。</p>
                  {changes.map(([id, label, before, after]) => (
                    <div key={id} className="space-y-2 rounded-xl bg-background p-3">
                      <h3>{label}</h3>
                      <div className="flex flex-wrap gap-2">
                        <del className="text-fg-red">{before}</del>
                        <ins className="text-fg-green-500">{after}</ins>
                      </div>
                      <div className="flex gap-2">
                        {[true, false].map((v) => (
                          <Button variant="unstyled"
                            key={String(v)}
                            type="button"
                            aria-label={(v ? "接受" : "拒绝") + label}
                            aria-pressed={choices[id] === v}
                            disabled={!waiting}
                            className="cursor-pointer rounded-lg px-2 py-1 text-xs aria-pressed:bg-fg-grey-100 aria-pressed:text-fg-blue"
                            onClick={() => update({ ...choices, [id]: v })}
                          >
                            {v ? "接受" : "拒绝"}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {!changes.length && <p>没有数据修订，仅审批执行记录。</p>}
                  {waiting && (
                    <>
                      {!!changes.length && (
                        <div className="flex flex-wrap gap-3">
                          <Button size="sm" variant="secondary" onClick={() => reviewAll(false)}>
                            全部拒绝
                          </Button>
                          <Button size="sm" variant="secondary" onClick={() => reviewAll(true)}>
                            全部接受
                          </Button>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" onClick={() => set("denied")}>
                          拒绝审批
                        </Button>
                        <Button disabled={!complete} onClick={() => set("approved")}>
                          批准草稿
                        </Button>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <p className="text-fg-grey-600">执行完成后，可在这里核对简报中的数据变更。</p>
              )}
              <h3 className="border-t border-fg-grey-200 pt-4">文件</h3>
              {files.map((file) => (
                <Button variant="unstyled"
                  type="button"
                  className="block cursor-pointer text-fg-blue"
                  key={file}
                  onClick={() => tabs.open(file)}
                >
                  {file}
                </Button>
              ))}
            </div>
          )}
        </>
      }
    >
      <div className="min-h-0 flex-1 space-y-5 overflow-auto p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <output>
            {labels[stage]} · {count}/{steps.length} 步
            <span className="block text-xs text-fg-grey-700">样本耗时 {(count * 1.8).toFixed(1)} 秒 · 预计费用 ${(count * 0.03).toFixed(2)}</span>
          </output>
          {running || waiting ? (
            <Button variant="secondary" onClick={() => set("stopped")}>
              停止运行
            </Button>
          ) : (
            stage !== "review" && (
              <Button variant="secondary" onClick={restart}>
                重新编辑
              </Button>
            )
          )}
        </div>
        <AgentPlan
          title="执行计划"
          mode={stage === "review" ? "review" : stage === "stopped" || running ? "running" : "done"}
          steps={steps.map((s, i) => ({
            ...s,
            status: i < count ? "done" : i === count && running ? "running" : "pending",
          }))}
          onChange={(next) => change(next.map((s) => ({ id: s.id, title: s.title, detail: s.detail })))}
          onApprove={() => set("running")}
        />
        <h2 className="font-semibold">工具调用 · {count}</h2>
        {activity.map((s) => (
          <details className="rounded-xl border border-fg-grey-200 p-3" key={s.id}>
            <summary className="cursor-pointer">{s.title}</summary>
            <p className="mt-3">参数 · 第三季度，董事会简报</p>
            <p>结果 · {s.detail ?? "已添加至执行记录"}</p>
          </details>
        ))}
        {waiting && (
          <Button
            onClick={() => {
              show(true);
              selectTab("待确认");
            }}
          >
            审阅草稿
          </Button>
        )}
      </div>
    </ChatWorkspace>
  );
}

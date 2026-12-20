"use client";
import { NativeTable } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, Toggle, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

const tools = [
  ["项目库", "获取青山科技项目资料", "返回 12 项项目属性"],
  ["文档", "提取商业计划书摘要", "提取 4 段正文"],
  ["财务", "读取上季度报表", "读取 12 份报表"],
  ["台账", "更新项目阶段", "已更新本地样本"],
  ["邮件", "生成跟进草稿", "生成 1 份草稿"],
  ["日历", "读取本周安排", "返回 6 个日程"],
];
const modes = ["自动执行", "先询问", "已暂停", "未连接"];
type Status = "执行中" | "待审批" | "已完成" | "失败" | "已拒绝";
type Call = { id: number; tool: number; status: Status; elapsed: number };
const initial: Call[] = (["已完成", "执行中", "失败", "待审批", "待审批"] as const)
  .map((status, tool) => ({ id: tool + 1, tool, status, elapsed: [4, 1, 6, 0, 0][tool] }))
  .reverse();
type Selection = { kind: "agent" | "tool" | "call"; id: number };
export default function Calls() {
  const mobile = useTemplateMobile();
  const [state, set] = useState({ rules: [0, 0, 0, 1, 1, 3], calls: initial, tick: 0, live: true, paused: false });
  const { rules, calls, paused, live } = state;
  const [selection, select] = useState<Selection | null>();
  const [failed, filter] = useState(false);
  const current = selection === undefined && !mobile ? { kind: "call", id: 4 } : selection;
  const call = current?.kind === "call" ? calls.find((c) => c.id === current.id) : undefined;
  const tool = call?.tool ?? (current?.kind === "tool" ? current.id : undefined);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(
      () =>
        set((prev) => {
          const tick = prev.tick + 1;
          const calls = prev.calls.map((c): Call =>
            c.status !== "执行中" || prev.rules[c.tool] >= 2
              ? c
              : { ...c, elapsed: c.elapsed + 1, status: c.elapsed >= 7 ? "已完成" : "执行中" },
          );
          if (prev.live && tick % 8 === 0) {
            const index = (tick / 8 - 1) % tools.length;
            if (prev.rules[index] < 2 && !calls.some((c) => c.tool === index && c.status === "待审批"))
              calls.unshift({
                id: calls[0].id + 1,
                tool: index,
                status: prev.rules[index] ? "待审批" : "执行中",
                elapsed: 0,
              });
          }
          return {
            ...prev,
            tick,
            calls: calls.filter(
              (c, i) => i < 100 || c.status === "待审批" || c.status === "执行中" || c.status === "失败",
            ),
          };
        }),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [paused]);
  function rule(id: number, value: number) {
    set((prev) => ({
      ...prev,
      rules: prev.rules.map((v, i) => (i === id ? value : v)),
      calls: prev.calls.map((c): Call =>
        c.tool === id && c.status === "执行中" && value === 3 ? { ...c, status: "失败" } : c,
      ),
    }));
  }
  function action(id: number, reject = false) {
    set((prev) => ({
      ...prev,
      calls: prev.calls.map((c): Call => {
        if (c.id !== id || !(c.status === "失败" || c.status === "待审批")) return c;
        if (reject) return { ...c, status: "已拒绝" };
        if (prev.paused || prev.rules[c.tool] >= 2) return c;
        return { ...c, status: c.status === "失败" && prev.rules[c.tool] === 1 ? "待审批" : "执行中", elapsed: 0 };
      }),
    }));
  }
  const list = calls.filter((c) => !failed || c.status === "失败");
  const blocked = (i: number) => paused || rules[i] >= 2;
  const label = (c: Call) => (c.status === "执行中" && blocked(c.tool) ? "已暂停" : c.status);
  const pause = (
    <Button size="sm" variant="secondary" onClick={() => set((prev) => ({ ...prev, paused: !prev.paused }))}>
      {paused ? "恢复助手" : "暂停助手"}
    </Button>
  );
  return (
    <AgentScreen
      slug="tool-calls"
      tools={
        <>
          <label className="flex items-center gap-2 text-xs">
            实时
            <Toggle
              checked={live}
              ariaLabel="实时产生调用"
              onChange={() => set((prev) => ({ ...prev, live: !prev.live }))}
            />
          </label>
          {pause}
        </>
      }
      detailLabel="调用详情"
      onClose={() => select(null)}
      detail={
        current && (
          <div className="space-y-4 leading-6">
            {current.kind === "agent" ? (
              <>
                <h3 className="font-medium">研究助手</h3>
                <p>
                  已连接 {rules.filter((r) => r !== 3).length} 个工具 ·{" "}
                  {calls.filter((c) => c.status === "待审批").length} 项待审批
                </p>
                {pause}
              </>
            ) : tool === undefined ? (
              <p>此记录已移出最近调用。</p>
            ) : (
              <>
                <h3 className="font-semibold">{tools[tool][0]}</h3>
                {call && (
                  <>
                    <p>
                      调用 #{call.id} · {label(call)} · {call.elapsed} 秒
                    </p>
                    <p>输入 · {tools[tool][1]}</p>
                    <p>
                      结果 ·{" "}
                      {call.status === "已完成"
                        ? tools[tool][2]
                        : call.status === "失败"
                          ? "读取中断，请检查连接后重试"
                          : call.status === "已拒绝"
                            ? "未执行"
                            : "等待执行完成"}
                    </p>
                    {call.status === "待审批" && (
                      <div className="flex gap-2">
                        <Button size="sm" disabled={blocked(tool)} onClick={() => action(call.id)}>
                          批准
                        </Button>
                        <Button size="sm" variant="secondary" onClick={() => action(call.id, true)}>
                          拒绝
                        </Button>
                      </div>
                    )}
                    {call.status === "失败" && (
                      <Button size="sm" disabled={blocked(tool)} onClick={() => action(call.id)}>
                        重试
                      </Button>
                    )}
                  </>
                )}
                <h4>工具权限</h4>
                {rules[tool] === 3 ? (
                  <Button size="sm" onClick={() => rule(tool, 1)}>
                    连接工具
                  </Button>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {modes.slice(0, 3).map((mode, i) => (
                        <Button variant="unstyled"
                          type="button"
                          key={mode}
                          aria-pressed={rules[tool] === i}
                          className="cursor-pointer rounded-lg border border-fg-grey-100 p-2 aria-pressed:bg-fg-grey-100"
                          onClick={() => rule(tool, i)}
                        >
                          {mode}
                        </Button>
                      ))}
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => rule(tool, 3)}>
                      断开连接
                    </Button>
                  </>
                )}
                <p className="text-xs text-fg-grey-600">
                  本地样本。权限调整不会自动批准已有请求。重新连接后默认先询问。
                </p>
              </>
            )}
          </div>
        )
      }
    >
      <div
        className="overflow-auto border-b border-fg-grey-100 py-8"
        style={{
          backgroundImage: "radial-gradient(var(--color-fg-grey-100) 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      >
        <div className="mx-auto min-w-[510px] max-w-3xl px-4">
          <Button variant="unstyled"
            type="button"
            data-agent=""
            onClick={() => select({ kind: "agent", id: 0 })}
            className="mx-auto flex cursor-pointer items-center gap-2 rounded-xl border border-fg-grey-200 bg-background p-3 shadow-sm"
          >
            <Mark name="研究助手" />
            研究助手 · {paused ? "已暂停" : calls.filter((c) => c.status === "待审批").length + " 项待审批"}
          </Button>
          <div className="mx-auto h-6 w-px bg-fg-grey-300" />
          <div className="mx-auto h-px w-2/3 bg-fg-grey-300" />
          <div className="grid grid-cols-3">
            {tools.map(([name], i) => (
              <div key={name} className="px-1">
                <div className="mx-auto h-5 w-px bg-fg-grey-300" />
                <Button variant="unstyled"
                  type="button"
                  data-tool={i}
                  aria-pressed={tool === i}
                  onClick={() => select({ kind: "tool", id: i })}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-fg-grey-200 bg-background p-3 text-left aria-pressed:border-fg-blue"
                >
                  <Mark name={name} tone={i % 4} />
                  <span>
                    {name}
                    <span className="block text-xs text-fg-grey-600">
                      {modes[rules[i]]} · {calls.filter((c) => c.tool === i).length} 次
                    </span>
                  </span>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-4 p-4">
        <div className="flex items-center gap-3">
          <h2 className="font-semibold">最近调用 · {calls.length}</h2>
          <Button variant="unstyled"
            type="button"
            aria-pressed={failed}
            onClick={() => filter(!failed)}
            className="cursor-pointer rounded-md px-3 py-1 text-fg-red aria-pressed:bg-fg-grey-100"
          >
            仅失败
          </Button>
        </div>
        <div role="region" aria-label="工具调用记录" tabIndex={0} data-forge-table-scroll
          className="fg-scrollbar-thin overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-fg-blue">
          <NativeTable caption="工具调用记录" data-forge-table-content className="w-full min-w-[520px] text-left text-xs">
            <thead>
              <tr>
                {["编号", "工具", "输入", "状态", "耗时"].map((t) => (
                  <th key={t} className="p-2 font-medium text-fg-grey-600">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr
                  key={c.id}
                  data-call={c.id}
                  className={cn(
                    "cursor-pointer border-t border-fg-grey-100 hover:bg-fg-grey-50",
                    call === c && "bg-fg-grey-100",
                  )}
                  onClick={() => select({ kind: "call", id: c.id })}
                >
                  <td className="p-2">
                    <Button variant="unstyled" type="button" aria-label={"查看调用 " + c.id} className="cursor-pointer py-1">
                      #{c.id}
                    </Button>
                  </td>
                  <td className="p-2">{tools[c.tool][0]}</td>
                  <td className="p-2">{tools[c.tool][1]}</td>
                  <td
                    className={cn(
                      "p-2",
                      c.status === "失败" && "text-fg-red",
                      c.status === "待审批" && "text-fg-yellow-600",
                    )}
                  >
                    {label(c)}
                  </td>
                  <td className="p-2">{c.elapsed} 秒</td>
                </tr>
              ))}
            </tbody>
          </NativeTable>
        </div>
        {!list.length && <p>暂无失败调用</p>}
      </div>
    </AgentScreen>
  );
}

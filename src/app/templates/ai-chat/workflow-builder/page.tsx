"use client";
import { NativeTable, NativeTextArea } from "@aideui/core/components/ui/native-controls";
import { useEffect, useRef, useState } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { WorkspaceHeader } from "../_workspace";
const nodes = [
  ["定时触发", "每周一 09:00", "上海时区", "启动一次周报任务"],
  ["读取周报", "云盘 · 本周数据", "企业周报.csv", "读取 2 行，含企业名称和风险等级"],
  ["筛选风险", "风险等级为高", "2 行周报", "保留青山科技 1 行"],
  ["生成摘要", "合并重点风险", "1 条风险", "青山科技回款延迟，建议本周跟进"],
  ["准备提醒", "汇总到草稿箱", "周报摘要", "已生成本地草稿，未发送"],
];
type State = "idle" | "building" | "built" | "testing" | "error" | "passed" | "published";
const statuses = {
  idle: "等待需求",
  building: "正在搭建",
  built: "等待测试",
  testing: "样本运行中",
  error: "字段不匹配",
  passed: "测试通过",
  published: "已发布到本地预览",
};
const clamp = (w: number) => Math.max(240, Math.min(420, w));
export default function Workflow() {
  const [draft, edit] = useState("每周一汇总企业周报，筛出高风险项目并准备跟进提醒。");
  const [request, submit] = useState("");
  const [state, change] = useState<State>("idle");
  const [count, advance] = useState(0);
  const [visible, draw] = useState(0);
  const [focus, inspect] = useState(0);
  const [fixed, fix] = useState(false);
  const [input, select] = useState(false);
  const [table, preview] = useState(false);
  const [confirm, ask] = useState(false);
  const [width, resize] = useState(374);
  const drag = useRef<{ x: number; w: number; id: number } | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const busy = state === "building" || state === "testing";
  const schedule = (request.match(/每周[一二三四五六日天]|每天|每日/)?.[0] ?? "每周一") + " 09:00";
  const active = nodes[focus];
  useEffect(() => {
    if (state === "building") {
      const timer = window.setTimeout(() => {
        draw(visible + 1);
        inspect(visible);
        if (visible + 1 === nodes.length) change("built");
      }, 420);
      return () => window.clearTimeout(timer);
    }
    if (state === "testing") {
      const timer = window.setTimeout(() => {
        inspect(count);
        if (count === 2 && !fixed) {
          change("error");
          return;
        }
        advance(count + 1);
        if (count + 1 === nodes.length) change("passed");
      }, 650);
      return () => window.clearTimeout(timer);
    }
  }, [state, count, visible, fixed]);
  useEffect(() => {
    const area = track.current;
    if (!area) return;
    area.scrollTo({
      left: focus * 208 + 104 - area.clientWidth / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }, [focus, visible]);
  function test() {
    advance(0);
    inspect(0);
    select(false);
    change("testing");
  }
  const repair = (
    <Button
      size="sm"
      onClick={() => {
        fix(true);
        change("built");
        inspect(2);
        select(false);
      }}
    >
      修正字段
    </Button>
  );
  return (
    <section aria-label="流程搭建" className="@container flex min-w-0 flex-1 flex-col text-sm">
      <WorkspaceHeader title="流程搭建">
        <Button size="sm" disabled={state !== "passed"} onClick={() => ask(true)}>
          发布
        </Button>
      </WorkspaceHeader>
      <div className="flex min-h-0 flex-1 flex-col overflow-auto @[760px]:flex-row">
        <div
          className="flex shrink-0 flex-col gap-3 p-4 @[760px]:w-[var(--chat-width)]"
          style={{ "--chat-width": width + "px" } as React.CSSProperties}
        >
          <div className="max-h-48 space-y-3 overflow-y-auto leading-6 @[760px]:max-h-none @[760px]:flex-1">
            {request && <p className="break-all rounded-xl bg-fg-grey-100 p-3">{request}</p>}
            <p>
              {!request
                ? "告诉我想怎样处理每周风险提醒。"
                : state === "error"
                  ? "筛选步骤引用了不存在的“风险”列。样本中对应的列名是“风险等级”。"
                  : state === "published"
                    ? "本地流程已保存，没有连接生产数据，也没有发送提醒。"
                    : state === "passed"
                      ? "样本已通过全部步骤。发布前请核对输出。"
                      : fixed
                        ? "筛选字段已改为“风险等级”，请重新测试。"
                        : "我会先用两条样本测试流程，不会访问真实账户。"}
            </p>
            {state === "error" && repair}
          </div>
          <form
            className="rounded-xl border border-fg-grey-200 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim() || busy) return;
              submit(draft.trim());
              edit("");
              change("building");
              draw(0);
              advance(0);
              fix(false);
              inspect(0);
              select(false);
            }}
          >
            <NativeTextArea
              aria-label="流程需求"
              placeholder="输入周报需求"
              className="w-full resize-none"
              value={draft}
              onChange={(e) => edit(e.target.value)}
            />
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={!draft.trim() || busy}>
                搭建流程
              </Button>
            </div>
          </form>
        </div>
        <div
          role="separator"
          aria-label="调整对话宽度"
          tabIndex={0}
          aria-orientation="vertical"
          aria-valuenow={width}
          aria-valuemin={240}
          aria-valuemax={420}
          className="hidden w-1.5 shrink-0 touch-none cursor-col-resize bg-fg-grey-100 hover:bg-fg-blue @[760px]:block"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            drag.current = { x: e.clientX, w: width, id: e.pointerId };
            if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (d && d.id === e.pointerId) resize(clamp(d.w + e.clientX - d.x));
          }}
          onPointerUp={() => {
            drag.current = null;
          }}
          onPointerCancel={() => {
            drag.current = null;
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              resize(clamp(width + (e.key === "ArrowLeft" ? -20 : 20)));
            }
          }}
        />
        <div className="flex min-h-[430px] min-w-0 flex-1 flex-col">
          <div
            ref={track}
            className="flex min-h-48 flex-1 items-center overflow-x-auto bg-fg-grey-50 px-3"
            style={{
              backgroundImage: "radial-gradient(var(--fg-grey-200) 1px,transparent 1px)",
              backgroundSize: "16px 16px",
            }}
          >
            {!visible && <span className="mx-auto text-fg-grey-600">{statuses[state]}</span>}
            {nodes.slice(0, visible).map(([name, desc], i) => (
              <div
                key={name}
                className="flex shrink-0 items-center motion-safe:animate-[forge-fade-up_320ms_ease-out]"
              >
                {i > 0 && (
                  <svg aria-hidden width="32" height="4" className="text-fg-grey-400">
                    <path
                      d="M0 2H32"
                      stroke="currentColor"
                      pathLength={1}
                      strokeDasharray="1"
                      className="motion-safe:animate-[forge-check-draw_300ms_ease-out]"
                    />
                  </svg>
                )}
                <Button variant="unstyled"
                  type="button"
                  aria-pressed={focus === i}
                  className={cn(
                    "w-44 cursor-pointer space-y-2 rounded-xl border border-fg-grey-200 bg-background p-3 text-left shadow-sm aria-pressed:border-fg-blue",
                    fixed && i === 2 && "ring-2 ring-fg-blue/30 shadow-lg shadow-fg-blue/20",
                  )}
                  onClick={() => inspect(i)}
                >
                  <span
                    className={cn(
                      "block text-xs",
                      state === "error" && i === 2 ? "text-fg-red" : "text-fg-grey-600",
                    )}
                  >
                    {["触发", "数据", "数据", "处理", "处理"][i]} · {i + 1} ·{" "}
                    {i < count
                      ? "通过"
                      : i === 2 && state === "error"
                        ? "失败"
                        : i === count && state === "testing"
                          ? "执行中"
                          : fixed && i === 2
                            ? "已修正"
                            : "待测"}
                  </span>
                  <strong className="block">{name}</strong>
                  <span className="block text-xs text-fg-grey-600">
                    {i === 0 ? schedule : i === 2 && !fixed ? "风险为高" : desc}
                  </span>
                </Button>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-fg-grey-200 p-3">
            <output>
              {statuses[state]} · {count}/5
            </output>
            <Button size="sm" disabled={busy || visible !== 5 || state === "published"} onClick={test}>
              测试流程
            </Button>
          </div>
          <div className="min-h-40 space-y-3 overflow-auto p-4">
            <div className="flex items-center justify-between gap-2">
              <strong>日志{visible ? " · " + active[0] : ""}</strong>
              <div>
                {["输入", "输出"].map((name, i) => (
                  <Button variant="unstyled"
                    type="button"
                    className="cursor-pointer rounded-md px-3 py-1 aria-pressed:bg-fg-grey-100"
                    key={name}
                    aria-pressed={input === !i}
                    onClick={() => select(!i)}
                  >
                    {name}
                  </Button>
                ))}
              </div>
            </div>
            <p>
              {!visible
                ? "搭建后可逐步检查样本数据。"
                : input
                  ? focus === 0
                    ? schedule + " · 上海时区"
                    : active[2]
                  : focus < count
                    ? active[3]
                    : state === "error" && focus === 2
                      ? "找不到字段“风险”"
                      : "尚无输出"}
            </p>
            {visible >= 2 && (
              <Button size="sm" variant="secondary" onClick={() => preview(true)}>
                企业周报.csv
              </Button>
            )}
          </div>
        </div>
      </div>
      <Modal open={table} onOpenChange={preview} title="企业周报.csv">
        <div className="space-y-4 p-4">
          <NativeTable caption="企业风险等级" className="w-full text-left leading-8">
            <thead>
              <tr>
                <th>企业名称</th>
                <th>风险等级</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>青山科技</td>
                <td className="text-fg-red">高</td>
              </tr>
              <tr>
                <td>远帆软件</td>
                <td>低</td>
              </tr>
            </tbody>
          </NativeTable>
          <Button onClick={() => preview(false)}>关闭表格</Button>
        </div>
      </Modal>
      <Modal open={confirm} onOpenChange={ask} title="确认发布">
        <div className="space-y-4 p-4">
          <p>只在当前页面预览发布结果，不启用真实计划，不读写外部数据。</p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => ask(false)}>
              取消
            </Button>
            <Button
              onClick={() => {
                if (state === "passed") change("published");
                ask(false);
              }}
            >
              确认本地发布
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}

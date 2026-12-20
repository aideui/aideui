"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Button, Modal, cn } from "@aideui/core";
import { AgentScreen, Mark, colors } from "../_screen";

const staff = ["研究助手", "审阅助手", "写作助手", "数据助手"];
const projects = ["青山科技", "松谷医疗", "星澜能源"];
const files = ["尽调摘要", "风险清单", "访谈纪要", "季度报表"];
const routes = [
  [0, 0, 0],
  [1, 0, 1],
  [1, 1, 1],
  [2, 1, 2],
  [3, 2, 3],
  [0, 2, 0],
];
const centers = [
  [112, 336, 560, 784],
  [160, 448, 736],
  [112, 336, 560, 784],
];
const rows = [staff, projects, files];
const position = [30, 188, 370];
function track(a: number, b: number, y: number, end: number) {
  const mid = (y + end) / 2;
  return "M" + a + " " + y + " V" + mid + " H" + b + " V" + end;
}
function Metric({ value }: { value: number }) {
  return (
    <span className="inline-flex h-8 overflow-hidden text-2xl font-semibold tabular-nums">
      <span className="sr-only">{value}</span>
      {String(value)
        .split("")
        .map((d, i) => (
          <span
            aria-hidden
            key={i}
            className="flex h-8 flex-col motion-safe:transition-transform motion-safe:duration-500"
            style={{ transform: "translateY(-" + d + "00%)" }}
          >
            {Array.from("0123456789", (digit) => (
              <span key={digit} className="h-8 shrink-0 leading-8">
                {digit}
              </span>
            ))}
          </span>
        ))}
    </span>
  );
}
export default function HQ() {
  const [hover, highlight] = useState<[number, number]>();
  const [focused, focus] = useState<[number, number]>();
  const [detail, open] = useState<[number, number]>();
  const [visible, toggle] = useState(false);
  const [tick, advance] = useState(0);
  const [paused, pause] = useState(false);
  const [votes, vote] = useState(["待确认", "待确认", "已批准"]);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) advance((n) => n + 1);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused]);
  const active = hover ?? focused;
  const hit = (r: number[]) => !active || r[active[0]] === active[1];
  const selected = (level: number, i: number) => routes.some((r) => hit(r) && r[level] === i);
  const pending = votes.filter((v) => v === "待确认").length;
  function actions(i: number) {
    return votes[i] === "待确认" ? (
      <div className="flex justify-center gap-2">
        {["批准", "拒绝"].map((label) => (
          <Button
            size="sm"
            key={label}
            aria-label={label + projects[i]}
            variant={label === "批准" ? "primary" : "secondary"}
            onClick={() => vote(votes.map((v, j) => (j === i ? "已" + label : v)))}
          >
            {label}
          </Button>
        ))}
      </div>
    ) : (
      <p role="status" className="text-xs text-fg-grey-600">
        {votes[i]}
      </p>
    );
  }
  return (
    <AgentScreen
      slug="hq"
      tools={
        <>
          <Button size="sm" variant="secondary" onClick={() => pause(!paused)}>
            {paused ? "继续更新" : "暂停更新"}
          </Button>
          <Link href="/templates/agent/agents" className="text-fg-blue">
            管理成员
          </Link>
        </>
      }
    >
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3 @[620px]:grid-cols-4">
          {["今日更新", "工作中", "已交付", "待确认"].map((label, i) => (
            <div key={label} className="rounded-xl border border-fg-grey-200 p-3">
              <p className="mb-2 text-xs text-fg-grey-600">{label}</p>
              <Metric value={[195 + tick, staff.length, 181 + tick, pending][i]} />
            </div>
          ))}
        </div>
        <div className="overflow-x-auto rounded-xl bg-fg-grey-50">
          <div className="relative mx-auto h-[470px] w-[896px]">
            <svg aria-hidden width="896" height="470" className="pointer-events-none absolute inset-0">
              {routes.map(([a, b, c], i) => {
                const path =
                  track(centers[0][a], centers[1][b], 94, 188) +
                  " " +
                  track(centers[1][b], centers[2][c], 312, 370);
                return (
                  <g
                    key={i}
                    className={cn(colors[a], "transition-opacity", hit(routes[i]) ? "opacity-100" : "opacity-10")}
                  >
                    <path
                      d={path}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={active && hit(routes[i]) ? 2.5 : 1.25}
                      opacity={active ? 1 : 0.5}
                    />
                    {!paused && tick % routes.length === i && (
                      <circle key={tick} fill="currentColor" r="4" className="motion-reduce:hidden">
                        <animateMotion path={path} dur="2.5s" repeatCount="indefinite" />
                      </circle>
                    )}
                  </g>
                );
              })}
            </svg>
            {rows.map((items, level) =>
              items.map((title, i) => (
                <div
                  key={title}
                  data-level={level}
                  className={cn(
                    "absolute flex w-48 flex-col justify-center gap-2 rounded-xl border bg-background text-center shadow-sm transition-opacity",
                    level === 1 ? "h-[124px]" : "h-16",
                    selected(level, i) ? "border-fg-grey-200" : "border-fg-grey-100 opacity-35",
                  )}
                  style={{ top: position[level], left: centers[level][i] - 96 }}
                  onMouseEnter={() => highlight([level, i])}
                  onMouseLeave={() => highlight(undefined)}
                  onFocus={() => focus([level, i])}
                  onBlur={() => focus(undefined)}
                >
                  <Button variant="unstyled"
                    type="button"
                    onClick={() => {
                      open([level, i]);
                      toggle(true);
                    }}
                    className="flex cursor-pointer items-center justify-center gap-2 rounded-lg py-2"
                  >
                    <Mark name={title} tone={i} />
                    <span className="text-left">
                      <strong className="block">{title}</strong>
                      <span className="text-xs text-fg-grey-600">
                        {["成员", "项目", "产出"][level]} · {routes.filter((r) => r[level] === i).length} 条关联
                      </span>
                    </span>
                  </Button>
                  {level === 1 && actions(i)}
                </div>
              )),
            )}
          </div>
        </div>
        <div className="flex items-center justify-between">
          <h2 className="font-medium">最新动态</h2>
          <Button size="sm" variant="secondary" onClick={() => advance((n) => n + 1)}>
            刷新动态
          </Button>
        </div>
        <ol>
          {[0, 1, 2].map((offset) => {
            const n = tick - offset;
            const [a, b, c] = routes[(n + routes.length) % routes.length];
            return (
              <li
                key={n}
                className="flex items-center gap-2 border-b border-fg-grey-100 py-2 motion-safe:animate-[forge-fade-up_300ms_ease-out]"
              >
                <Mark name={staff[a]} tone={a} />
                {staff[a]} 更新了{projects[b]}的{files[c]}
              </li>
            );
          })}
        </ol>
      </div>
      <Modal
        open={visible}
        onOpenChange={(v) => {
          if (!v) toggle(false);
        }}
        mobileSheet
        title={detail ? rows[detail[0]][detail[1]] : "关联详情"}
      >
        {detail && (
          <div className="space-y-4 p-5 text-sm">
            {routes
              .filter((r) => r[detail[0]] === detail[1])
              .map(([a, b, c]) => (
                <p key={a + "-" + b}>
                  {staff[a]} → {projects[b]} → {files[c]}
                </p>
              ))}
            {detail[0] === 1 && actions(detail[1])}
            <p className="text-xs text-fg-grey-600">本地样本，不写入项目。</p>
            <Button onClick={() => toggle(false)}>关闭详情</Button>
          </div>
        )}
      </Modal>
    </AgentScreen>
  );
}

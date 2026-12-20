"use client";

import { useEffect, useState } from "react";
import { Button, cn } from "@aideui/core";

export interface WorkflowMonitorProps {
  agent?: string;
  workspace?: string;
  intervalMs?: number;
  onControlChange?: (manual: boolean) => void;
  onComplete?: (data: { workspace: string; digest: boolean }) => void;
}
const pages = ["空间设置", "通知偏好", "确认设置", "设置结果"];
const steps = [
  { page: 0, label: "填写空间名称", x: 37, y: 46 },
  { page: 0, label: "进入通知偏好", x: 76, y: 77 },
  { page: 1, label: "开启每周摘要", x: 29, y: 46 },
  { page: 1, label: "检查设置", x: 76, y: 77 },
  { page: 2, label: "保存设置", x: 76, y: 77 },
];
type Entry = { page: number; owner: string; label: string };

export function WorkflowMonitor({
  agent = "配置助手",
  workspace = "研究工作室",
  intervalMs = 1800,
  onControlChange,
  onComplete,
}: WorkflowMonitorProps) {
  const [index, advance] = useState(0);
  const [manual, control] = useState(false);
  const [press, click] = useState(false);
  const [name, edit] = useState("");
  const [digest, toggle] = useState(false);
  const [log, record] = useState<Entry[]>([]);
  const step = steps[index];
  const page = step?.page ?? 3;
  function add(label: string) {
    record((prev) => [...prev, { page, owner: manual ? "我" : agent, label }]);
  }
  function transfer() {
    if (manual) {
      // Resume after any input the person already completed.
      if (index === 1 && !name.trim()) advance(0);
      if (index === 0 && name.trim()) advance(1);
      if (index === 2 && log.some((e) => e.page === 1 && e.owner === "我")) advance(3);
    }
    click(false);
    control(!manual);
    onControlChange?.(!manual);
  }
  useEffect(() => {
    if (manual || !step) return;
    const delay = Math.max(600, intervalMs);
    const down = setTimeout(() => click(true), delay - 200);
    const timer = setTimeout(() => {
      if (index === 0) edit(workspace);
      if (index === 2) toggle(true);
      if (index === 4) onComplete?.({ workspace: name, digest });
      record((prev) => [...prev, { page: step.page, owner: agent, label: step.label }]);
      click(false);
      advance(index + 1);
    }, delay);
    return () => {
      clearTimeout(timer);
      clearTimeout(down);
    };
  }, [manual, index, step, workspace, intervalMs, agent, onComplete, name, digest]);
  function next() {
    if (!manual || !name.trim()) return;
    const i = page === 0 ? 1 : page === 1 ? 3 : 4;
    if (i === 4) onComplete?.({ workspace: name.trim(), digest });
    add(steps[i].label);
    advance(i + 1);
  }
  function reset() {
    advance(0);
    edit("");
    toggle(false);
    record([]);
    click(false);
    control(false);
    if (manual) onControlChange?.(false);
  }
  return (
    <section
      aria-label="工作流监视器"
      className="mx-auto max-w-4xl space-y-3 rounded-xl bg-background p-4 text-sm"
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <strong>{agent}</strong>
        <output className="text-fg-blue">{!step ? "已完成" : manual ? "由你操作" : "执行中"}</output>
      </header>
      <div className="overflow-hidden rounded-xl border border-fg-grey-200">
        <div className="flex items-center gap-1 bg-fg-grey-50 p-2 text-xs text-fg-grey-600">
          {[1, 2, 3].map((i) => (
            <i className="size-2 rounded-full bg-fg-grey-300" key={i} />
          ))}
          <span className="flex-1 text-center">workspace.example / {pages[page]}</span>
        </div>
        <div className="relative mx-auto h-72 max-w-lg">
          <div
            key={page}
            className="absolute inset-x-4 top-12 space-y-5 rounded-xl border border-fg-grey-200 bg-background p-5 motion-safe:animate-[forge-fade-up_240ms_ease-out] sm:inset-x-16"
          >
            <h3 className="font-semibold">{pages[page]}</h3>
            {page === 0 ? (
              <input
                aria-label="空间名称"
                className="w-full rounded-lg border border-fg-grey-200 p-2"
                placeholder="输入空间名称"
                readOnly={!manual}
                value={name}
                onChange={(e) => edit(e.target.value)}
                onBlur={() => {
                  if (manual && name.trim()) add("填写空间名称");
                }}
              />
            ) : page === 1 ? (
              <label className="flex h-10 items-center gap-2">
                <input
                  type="checkbox"
                  disabled={!manual}
                  checked={digest}
                  onChange={(e) => {
                    toggle(e.target.checked);
                    add(e.target.checked ? "开启每周摘要" : "关闭每周摘要");
                  }}
                />
                接收每周摘要
              </label>
            ) : (
              <p className="min-h-10 break-words">
                {name} · 每周摘要{digest ? "已开启" : "已关闭"}
              </p>
            )}
            {step ? (
              <div className="flex justify-end">
                <Button color="blue" disabled={!manual || !name.trim()} onClick={next}>
                  {page === 2 ? "保存设置" : "下一步"}
                </Button>
              </div>
            ) : (
              <p className="text-fg-green-500">配置已完成</p>
            )}
          </div>
          {!manual && step && (
            <div
              aria-hidden
              className="pointer-events-none absolute z-10 motion-safe:transition-all motion-safe:duration-500"
              style={{ left: step.x + "%", top: step.y + "%", transform: press ? "scale(.82)" : "scale(1)" }}
            >
              <svg viewBox="0 0 20 24" className="size-5 text-fg-black">
                <path d="M1 1L18 14H10L6 22Z" fill="currentColor" stroke="var(--background)" />
              </svg>
              <span className="absolute top-4 right-0 whitespace-nowrap rounded-md bg-fg-black px-2 py-1 text-xs text-background">
                {agent}
              </span>
            </div>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 p-3">
          <span className="text-xs text-fg-grey-600">
            {manual && step ? "修改后继续或交还控制权" : (step?.label ?? "所有步骤已完成")}
          </span>
          <Button variant="secondary" onClick={step ? transfer : reset}>
            {!step ? "重新运行" : manual ? "交还控制权" : "接管"}
          </Button>
        </div>
      </div>
      <div aria-live="polite" className="space-y-2 rounded-lg bg-fg-grey-50 p-3 text-xs">
        {pages.slice(0, page + 1).map((p, i) => (
          <div key={p} className="flex items-start gap-3">
            <strong className="w-16 shrink-0">{p}</strong>
            <div className="flex flex-wrap gap-2">
              {log
                .filter((l) => l.page === i)
                .map((l, j) => (
                  <span key={j} className="inline-flex items-center gap-1">
                    <i
                      className={cn("size-1.5 rounded-full", l.owner === "我" ? "bg-fg-violet-400" : "bg-fg-blue")}
                    />
                    {l.owner} · {l.label}
                  </span>
                ))}
              {i === page && <span>{step ? (manual ? "等待操作" : "执行中") : "完成"}</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

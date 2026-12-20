"use client";
import { useState, useEffect, useRef } from "react";
import { Button, cn } from "@aideui/core";
import { AgentScreen } from "../_screen";

import { items, trace } from "../_review";
const attachment = (step: number) => step === 3 || step === 4;
const actions = ["定位来源", "读取表头", "检查字段", "生成结果"];
export default function Inspector() {
  const [step, switchStep] = useState(2),
    [index, choose] = useState(1);
  const [history, save] = useState<Record<string, number>>({});
  const [phase, play] = useState<number>(),
    [compare, show] = useState(false),
    [length, reveal] = useState(0);
  const [width, resize] = useState(198),
    drag = useRef<number | undefined>(undefined);
  const [name, raw, before, after] = items[index];
  const key = step + "-" + index;
  const attempt = history[key] ?? 0;
  const failed = step === 3 && index === 0;
  const mismatch = [2, 5, 6].includes(step) && index === 1;
  const error = (failed || mismatch) && !attempt;
  const started = useRef(0);
  const reason =
    attempt && failed
      ? "已重新读取附件。此前读取超时，其他条目未受影响。"
      : attempt && mismatch
        ? "已按表头将元换算为万元，5,200,000 元对应 520 万元。"
        : mismatch
          ? "表头的金额单位为元，汇总模板按万元读取，导致金额放大一万倍。建议先按表头识别单位，再除以一万。"
          : failed
            ? "附件读取超过时限，原表未损坏。建议重新读取这一份附件。"
            : attachment(step)
              ? "已从项目附件中读取发票明细，可继续核对收入。"
              : "表头与原始数据一致，未发现单位差异。请保留来源和原始精度。";
  const running = phase !== undefined;
  const original = failed
    ? "读取超时"
    : step === 0
      ? "已列入核对清单"
      : step === 1
        ? raw
        : step === 3 || step === 4
          ? "附件已读取"
          : before;
  const result = attempt && failed ? "附件已读取" : attempt && mismatch ? after : original;
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const value = new URLSearchParams(window.location.search).get("step");
      if (value !== null && /^[0-6]$/.test(value)) {
        switchStep(+value);
        choose(attachment(+value) ? 0 : 1);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!length || length >= reason.length) return;
    const timer = window.setTimeout(
      () =>
        reveal(
          Math.min(
            reason.length,
            Math.max(length + 1, 1 + Math.floor((performance.now() - started.current) / 36)),
          ),
        ),
      36,
    );
    return () => window.clearTimeout(timer);
  }, [length, reason]);
  useEffect(() => {
    if (phase === undefined) return;
    const timer = window.setTimeout(() => {
      if (phase < 3) play(phase + 1);
      else {
        save((prev) => ({ ...prev, [key]: attempt + 1 }));
        play(undefined);
        show(true);
      }
    }, 750);
    return () => window.clearTimeout(timer);
  }, [phase, key, attempt]);
  function reset() {
    reveal(0);
    show(false);
  }
  const clamp = (n: number) => resize(Math.min(310, Math.max(155, n)));
  return (
    <AgentScreen
      slug="step-inspector"
      tools={
        <Button
          size="sm"
          disabled={running}
          onClick={() => {
            reset();
            play(0);
          }}
        >
          仅重跑此条
        </Button>
      }
    >
      <div className="flex h-full flex-col">
        <nav aria-label="切换步骤" className="flex shrink-0 gap-2 overflow-auto border-b border-fg-grey-100 p-3">
          {trace.map((t, i) => (
            <Button variant="unstyled"
              key={i}
              data-review={i}
              type="button"
              disabled={running}
              aria-pressed={step === i}
              className="shrink-0 cursor-pointer rounded-lg px-3 py-2 text-xs hover:bg-fg-grey-50 aria-pressed:bg-fg-grey-100"
              onClick={() => {
                switchStep(i);
                choose(attachment(i) ? 0 : 1);
                reset();
              }}
            >
              {i + 1} · {t[1]}
            </Button>
          ))}
        </nav>
        <div className="flex min-h-0 flex-1 flex-col @[660px]:flex-row">
          <div
            style={{ "--items-width": width + "px" } as React.CSSProperties}
            className="flex shrink-0 gap-1 overflow-auto p-2 @[660px]:w-[var(--items-width)] @[660px]:flex-col"
          >
            {(attachment(step) ? items.slice(0, 1) : items).map(([label], i) => (
              <Button variant="unstyled"
                type="button"
                disabled={running}
                data-row={i}
                key={label}
                aria-pressed={index === i}
                onClick={() => {
                  choose(i);
                  reset();
                }}
                className="shrink-0 cursor-pointer rounded-lg p-3 text-left aria-pressed:bg-fg-grey-100"
              >
                {label}
                <span className="block text-xs text-fg-grey-600">
                  {history[step + "-" + i]
                    ? "已重跑 " + history[step + "-" + i] + " 次"
                    : (step === 3 && i === 0) || ([2, 5, 6].includes(step) && i === 1)
                      ? "需修正"
                      : "已完成"}
                </span>
              </Button>
            ))}
          </div>
          <div
            role="separator"
            aria-label="调整条目列表"
            aria-orientation="vertical"
            aria-valuemin={155}
            aria-valuemax={310}
            aria-valuenow={width}
            tabIndex={0}
            className="hidden w-2 shrink-0 cursor-col-resize touch-none border-l border-fg-grey-100 hover:bg-fg-blue/20 @[660px]:block"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = e.clientX - width;
            }}
            onPointerMove={(e) => {
              if (drag.current !== undefined) clamp(e.clientX - drag.current);
            }}
            onLostPointerCapture={() => (drag.current = undefined)}
            onPointerUp={() => (drag.current = undefined)}
            onDoubleClick={() => resize(198)}
            onKeyDown={(e) => {
              if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
                e.preventDefault();
                clamp(width + (e.key === "ArrowLeft" ? -12 : 12));
              }
            }}
          />
          <article className="min-w-0 flex-1 space-y-4 overflow-auto p-4 leading-6">
            <h2 className="font-semibold">
              {name} · {trace[step][1]}
            </h2>
            <h3>输入</h3>
            <p className="rounded-lg bg-fg-grey-50 p-3">
              {trace[step][2]} · {attachment(step) ? "发票明细.pdf" : raw}
            </p>
            <h3>{trace[step][0]} · 处理过程</h3>
            <ol className="space-y-2">
              {(attachment(step) ? ["定位附件", "检查连接", "读取资料", "生成结果"] : actions).map((label, i) => (
                <li
                  key={label}
                  className={cn("flex justify-between gap-2 text-xs", phase === i && "text-fg-blue")}
                >
                  <span>{label}</span>
                  <span>
                    {phase === i
                      ? "运行中"
                      : phase !== undefined && phase < i
                        ? "等待"
                        : i === 3 && error && !running
                          ? "需修正"
                          : "✓ " + (i + 1) * 90 + " ms"}
                  </span>
                </li>
              ))}
            </ol>
            <h3>输出</h3>
            <output
              className={cn("block rounded-lg border border-fg-grey-100 p-3", error && !running && "text-fg-red")}
            >
              {running ? "重新核对中" : result}
            </output>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={running || (length > 0 && length < reason.length)}
                onClick={() => {
                  started.current = performance.now();
                  reveal(1);
                }}
              >
                询问原因
              </Button>
              {attempt > 0 && (
                <Button size="sm" variant="secondary" disabled={running} onClick={() => show(!compare)}>
                  {compare ? "收起对比" : "对比上次"}
                </Button>
              )}
            </div>
            {length > 0 && <p data-reason="">{reason.slice(0, length)}</p>}
            {compare && (
              <div className="rounded-lg bg-fg-grey-50 p-3">
                <p>上次 · {attempt === 1 ? original : result}</p>
                <p>本次 · {result}</p>
              </div>
            )}
            <p className="text-xs text-fg-grey-600">仅回放当前条目的样本处理过程，不会重新执行其他条目。</p>
          </article>
        </div>
      </div>
    </AgentScreen>
  );
}

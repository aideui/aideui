"use client";
import { NativeInput } from "@aideui/core/components/ui/native-controls";
import { useState, useEffect } from "react";
import { Button, Modal, cn } from "@aideui/core";
import { AgentScreen, Mark } from "../_screen";
import { useTemplateMobile } from "../../_shared/use-template-mobile";

import { useReducedMotion } from "motion/react";
const steps = [
  ["协调助手", "发现收入异常", "本期收入与上期相差 32%，启动三路核查。", 0, 2, 380, 5],
  ["财务助手", "核对回款", "两次导入使用了相同的交易流水号。", 2, 9, 1480, 28],
  ["研究助手", "检查公告", "未见影响收入确认的重大事项。", 2, 7, 750, 12],
  ["审阅助手", "检查合同", "合同条款及计价方式无变化。", 2, 11, 1830, 35],
  ["协调助手", "汇总证据", "确认重复导入，建议按流水号去重并重算。", 11, 14, 630, 10],
] as const;
const positions = [
  [12, 114],
  [242, 14],
  [242, 114],
  [242, 214],
  [472, 114],
];
const duration = 14;
const total = (k: 5 | 6) => steps.reduce((s, t) => s + t[k], 0);
export default function Investigation() {
  const mobile = useTemplateMobile(),
    reduced = useReducedMotion();
  const [selection, select] = useState<number | null>();
  const [elapsed, tick] = useState(duration),
    [decision, decide] = useState("待批准"),
    [sharing, share] = useState(false);
  const id = selection === undefined && !mobile ? 1 : selection;
  const item = id != null ? steps[id] : undefined;
  useEffect(() => {
    if (reduced && elapsed === duration) return;
    const timer = window.setTimeout(
      () => tick(elapsed >= duration ? 0 : elapsed + 1),
      elapsed === duration ? 6000 : 650,
    );
    return () => window.clearTimeout(timer);
  }, [elapsed, reduced]);
  const [link, setLink] = useState("");
  function openShare() {
    setLink(location.origin + location.pathname + "#finding");
    share(true);
  }
  return (
    <AgentScreen
      slug="investigation"
      tools={
        <>
          <Button size="sm" variant="secondary" onClick={() => tick(0)}>
            重播
          </Button>
          <Button size="sm" onClick={openShare}>
            分享
          </Button>
        </>
      }
      detailLabel="排查步骤"
      onClose={() => select(null)}
      detail={
        item && (
          <div className="space-y-4 leading-6">
            <Mark name={item[0]} tone={id! % 4} />
            <h3 className="font-semibold">{item[1]}</h3>
            <p>
              {item[0]} · 第 {id! + 1} 步
            </p>
            <p>{item[2]}</p>
            <p>
              执行位置 · {item[3]} 至 {item[4]} 秒
            </p>
            {(
              [
                ["总时长占比", item[4] - item[3], duration, "秒"],
                ["用量占比", item[5], total(5), "tokens"],
                ["成本占比", item[6], total(6), "分"],
              ] as const
            ).map(([name, value, max, unit]) => (
              <div key={name} className="space-y-1 text-xs">
                <p>
                  {name} · {value} {unit} · {Math.round((value / max) * 100)}%
                </p>
                <div className="h-1.5 rounded-full bg-fg-grey-100">
                  <div className="h-full rounded-full bg-fg-blue" style={{ width: (100 * value) / max + "%" }} />
                </div>
              </div>
            ))}
            <p className="text-xs text-fg-grey-600">分支并行执行，时长占比会重叠。</p>
          </div>
        )
      }
    >
      <div className="space-y-5 p-4">
        <h2 className="text-lg font-semibold">青山科技 · 收入异常</h2>
        <div className="flex flex-wrap justify-between gap-3 text-xs text-fg-grey-600">
          <span>
            运行 #214 · 14 秒 · {total(5)} tokens · ¥{(total(6) / 100).toFixed(2)}
          </span>
          <output>回放 {elapsed} / 14 秒</output>
        </div>
        <div className="overflow-auto rounded-xl border border-fg-grey-100">
          <div className="relative mx-auto h-[302px] w-[672px]">
            <svg width="672" height="302" className="absolute inset-0 text-fg-grey-300" fill="none">
              {[1, 2, 3].map((i) => {
                const y = positions[i][1] + 36;
                return (
                  <g key={i} strokeWidth="2">
                    {[
                      "M200 150 C224 150 218 " + y + " 242 " + y,
                      "M430 " + y + " C454 " + y + " 448 150 472 150",
                    ].map((d, j) => (
                      <path
                        key={d}
                        d={d}
                        pathLength="1"
                        stroke="currentColor"
                        className={elapsed >= (j ? steps[i][4] : 2) ? "text-fg-blue" : ""}
                        strokeDasharray={elapsed === (j ? steps[i][4] : 2) && !reduced ? ".12 .06" : undefined}
                      />
                    ))}
                  </g>
                );
              })}
            </svg>
            {steps.map(([agent, title, , start, end], i) => (
              <Button variant="unstyled"
                type="button"
                data-stage={i}
                key={title}
                onClick={() => select(i)}
                aria-pressed={id === i}
                className={cn(
                  "absolute flex h-[72px] w-[188px] cursor-pointer items-center gap-2 rounded-xl border border-fg-grey-200 bg-background p-2 text-left aria-pressed:border-fg-blue",
                  elapsed >= start && elapsed < end && "ring-2 ring-fg-blue/30",
                )}
                style={{ left: positions[i][0], top: positions[i][1] }}
              >
                <Mark name={agent} tone={i % 4} />
                <span className="flex-1">
                  {title}
                  <span className="block text-xs text-fg-grey-600">
                    {elapsed >= end ? "已完成" : elapsed >= start ? "执行中" : "等待中"} · {end - start} 秒
                  </span>
                </span>
                <span className="absolute inset-x-3 bottom-1 h-1 rounded bg-fg-grey-100">
                  <span
                    style={{ width: 100 * Math.min(1, Math.max(0, (elapsed - start) / (end - start))) + "%" }}
                    className="block h-full rounded bg-fg-blue motion-safe:transition-[width] motion-safe:duration-500"
                  />
                </span>
              </Button>
            ))}
          </div>
        </div>
        <div id="finding" className="space-y-3 leading-6">
          <h3 className="font-semibold">排查结论</h3>
          <p>同一笔回款被导入两次，导致收入虚增。公告与合同均无异常。</p>
          <div className="space-y-3 rounded-xl bg-fg-grey-50 p-4">
            <p>建议按交易流水号去重，再核算收入。</p>
            <output className="block">{decision}</output>
            {decision === "待批准" && (
              <div className="flex gap-2">
                <Button size="sm" onClick={() => decide("已批准 · 同意按流水号去重")}>
                  批准修复
                </Button>
                <Button size="sm" variant="secondary" onClick={() => decide("已拒绝 · 保留原记录")}>
                  拒绝修复
                </Button>
              </div>
            )}
            <p className="text-xs text-fg-grey-600">回放不改变决定，本页不会改写财务数据。</p>
          </div>
        </div>
        <Modal open={sharing} onOpenChange={share} title="分享排查结论" mobileSheet>
          <div className="space-y-3 p-4">
            <p>链接打开同一份示例，不包含审批决定。</p>
            <NativeInput
              readOnly
              aria-label="结论链接"
              className="w-full rounded-md bg-fg-grey-50 p-2"
              value={link}
              onFocus={(e) => e.target.select()}
            />
            <Button onClick={() => share(false)}>完成</Button>
          </div>
        </Modal>
      </div>
    </AgentScreen>
  );
}

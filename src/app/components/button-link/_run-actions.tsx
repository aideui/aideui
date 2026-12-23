"use client";
import { useState } from "react";
import { TooltipGroup, Tooltip, IconButton } from "@aideui/core";
import { MagniferLinear, FilterLinear, PenLinear, AddCircleLinear, CopyLinear, LikeLinear, RestartCircleLinear, MenuDotsLinear } from "@aideui/core/icons";

export function RunActionsDemo() {
  const [pressed, setPressed] = useState<string[]>([]);
  const [feedback, setFeedback] = useState("");
  const actions = [
    ["搜索", MagniferLinear], ["筛选", FilterLinear], ["编辑", PenLinear], ["新建运行", AddCircleLinear],
    ["复制摘要", CopyLinear], ["有帮助", LikeLinear], ["重新运行", RestartCircleLinear], ["更多操作", MenuDotsLinear],
  ] as const;
  function row(start: number) {
    return <div className={start ? "flex gap-0.5" : "flex gap-1.5"}>{actions.slice(start, start + 4).map(([label, Icon]) => {
      const toggle = label === "筛选" || label === "有帮助";
      const active = pressed.includes(label);
      return <Tooltip key={label} content={label}>
        <IconButton shape="square" color="black" size="sm" aria-label={label}
          className={start ? "size-6! p-0! pointer-coarse:size-9!" : "size-7! p-0! pointer-coarse:size-9!"}
          variant={label === "新建运行" ? "primary" : active ? "secondary" : start ? "ghost" : "tertiary"}
          active={toggle ? active : undefined} onClick={() => {
            if (toggle) setPressed(current => current.includes(label) ? current.filter(item => item !== label) : [...current, label]);
            setFeedback((active ? "取消" : "") + label);
          }}><Icon size={start ? 14 : 15} /></IconButton>
      </Tooltip>;
    })}</div>;
  }
  return <TooltipGroup><div className="w-full max-w-[400px] rounded-[10px] bg-background text-[13px] leading-5 text-foreground shadow-xs ring-1 ring-foreground/[.06]">
    <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-2 border-b border-foreground/[.06] pr-3.5 pl-4 py-2">
      <span className="text-xs leading-[18px] font-medium tracking-[.04em] text-fg-grey-700">运行记录 <span className="ml-1 tracking-normal tabular-nums">24</span></span>
      {row(0)}
    </div>
    <div className="px-4 pt-3.5 pb-2.5">
      <p className="min-h-10"><strong className="font-medium">客服工单摘要</strong> · 已整理 36 条工单，其中 8 条涉及导出超时。</p>
      <div className="mt-2 -ml-1 flex flex-wrap items-center justify-between gap-2">
        {row(4)}
        <span role="status" className="text-xs leading-[18px] text-fg-grey-700">{feedback}</span>
      </div>
    </div>
  </div></TooltipGroup>;
}

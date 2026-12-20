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
    return <div className="flex flex-wrap gap-1">{actions.slice(start, start + 4).map(([label, Icon]) => {
      const toggle = label === "筛选" || label === "有帮助";
      const active = pressed.includes(label);
      return <Tooltip key={label} content={label}>
        <IconButton shape="square" color="blue" size={start ? "sm" : "md"} aria-label={label}
          variant={label === "新建运行" ? "primary" : active || label === "编辑" ? "secondary" : "ghost"}
          active={toggle ? active : undefined} onClick={() => {
            if (toggle) setPressed(active ? pressed.filter(item => item !== label) : [...pressed, label]);
            setFeedback((active ? "取消" : "") + label);
          }}><Icon size={18} /></IconButton>
      </Tooltip>;
    })}</div>;
  }
  return <TooltipGroup><div className="grid w-full max-w-md gap-4 rounded-xl border border-fg-grey-200 p-4 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2"><strong>运行记录 · 24</strong>{row(0)}</div>
    <div><strong>客服工单摘要</strong><p className="mt-1 text-fg-grey-700">已整理 36 条工单，其中 8 条涉及导出超时。</p></div>
    <div className="flex flex-wrap items-center justify-between gap-2">{row(4)}<span role="status">{feedback}</span></div>
  </div></TooltipGroup>;
}

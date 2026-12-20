"use client";

import { useState } from "react";
import { ButtonGroup } from "@aideui/core";
import { ListCheckLinear, WidgetLinear, CalendarLinear } from "@aideui/core/icons";

export function SegmentDemo() {
  const [view, setView] = useState(2);
  const [layout, setLayout] = useState(1);
  const [plan, setPlan] = useState(1);
  return <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-fg-grey-200 bg-background p-3 text-xs text-fg-grey-800">
    <div className="space-y-2">
      <p>工作台</p>
      <ButtonGroup ariaLabel="工作台" color="black" draggable activeIndex={view} onChange={setView}
        items={[{ label: "概览" }, { label: "分析" }, { label: "报告" }, { label: "通知", count: 3 }]} />
    </div>
    <div className="space-y-2 border-t border-fg-grey-200 pt-3">
      <p>布局</p>
      <ButtonGroup ariaLabel="布局" draggable variant="raised" activeIndex={layout} onChange={setLayout}
        items={[{ label: "列表", icon: <ListCheckLinear /> }, { label: "看板", icon: <WidgetLinear /> }, { label: "日历", icon: <CalendarLinear /> }]} />
    </div>
    <div className="space-y-2 border-t border-fg-grey-200 pt-3">
      <p>计费周期</p>
      <ButtonGroup ariaLabel="计费周期" draggable variant="underline" activeIndex={plan} onChange={setPlan}
        items={[{ label: "按月" }, { label: "按年", badge: "节省 20%" }]} />
    </div>
  </div>;
}

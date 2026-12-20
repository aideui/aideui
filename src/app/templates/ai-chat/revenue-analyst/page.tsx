"use client";
import { RevenueChat } from "@/blocks/revenue-chat/revenue-chat";
import { WorkspaceHeader } from "../_workspace";
export default function RevenueAnalyst() {
  return (
    <section aria-label="营收分析" className="flex min-w-0 flex-1 flex-col text-sm">
      <WorkspaceHeader title="营收分析" />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-4xl p-4 pb-0">
          <p className="ml-auto w-fit rounded-xl bg-fg-grey-100 p-3">第三季度营收表现如何？和去年相比呢？</p>
        </div>
        <RevenueChat showSuggestions />
        <p className="mx-auto max-w-4xl px-6 pb-5 text-xs text-fg-grey-600">
          数据来源 · 第 27 至 39 周经营报表样本，金额单位为万元。
        </p>
      </div>
    </section>
  );
}

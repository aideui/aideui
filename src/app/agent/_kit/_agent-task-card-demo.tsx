"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AgentTaskCard } from "@aideui/core";
import { ModelMark } from "./_model-mark";

const agents = [
  { id: "writer", name: "Claude", color: "var(--fg-red-400)", logo: <ModelMark monochrome index={0} /> },
  { id: "dev", name: "Codex", logo: <ModelMark monochrome index={1} /> },
  { id: "research", name: "Gemini", color: "var(--fg-violet-600)", logo: <ModelMark monochrome index={2} /> },
];
const tasks = [
  { id: "compare", label: "调研竞品定价", agent: "research", activity: ["阅读 14 个定价页面", "比较按席位计费的方案"] },
  { id: "copy", label: "撰写套餐文案", agent: "writer", activity: ["起草三个套餐名称", "调整文案语气", "核对试用条款"] },
  { id: "build", label: "搭建定价页面", agent: "dev", activity: ["搭建套餐卡片", "生成价格对照表", "连接结算入口"] },
  { id: "qa", label: "检查页面质量", agent: "writer", activity: ["检查对比度与键盘焦点", "核对手机端排版"] },
];

function PricingTask({ copy, duplicate, archive, preview = false }: { copy: boolean; preview?: boolean; duplicate?: () => void; archive: () => void }) {
  const [tick, setTick] = useState(preview ? 23 : 0);
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (preview) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      clearInterval(timer);
      if (media.matches) setTick(40);
      else timer = setInterval(() => setTick(t => (t + 1) % 46), 500);
    };
    sync();
    media.addEventListener("change", sync);
    return () => { clearInterval(timer); media.removeEventListener("change", sync); };
  }, [preview]);
  const runtime = Math.min(20, Math.floor(tick / 2));
  return <div className="min-w-0">
    <AgentTaskCard title={copy ? "定价页面 · 副本" : "定价页面"} priority="urgent" motion={preview ? "none" : "auto"} defaultOpen agents={agents} runtime={runtime}
      subtasks={tasks.map((step, i) => ({
        ...step, activity: preview ? step.activity.slice(0, 1) : step.activity, done: tick >= (i + 1) * 10, working: Math.floor(tick / 10) === i, progress: preview ? .36 : tick % 10 / 10,
        ...(i === 1 && tick >= 13 ? { retry: "语气检查未通过", retries: tick >= 17 ? 2 : 1 } : {}),
      }))}
      menu={[
        { id: "link", label: "复制链接", onSelect: async () => {
          try { await navigator.clipboard.writeText(window.location.href); setMessage("已复制演示页链接"); }
          catch { setMessage("无法复制，请从地址栏复制演示页链接"); }
        } },
        ...(duplicate ? [{ id: "duplicate", label: "创建副本", onSelect: duplicate }] : []),
        { id: "archive", label: "归档", danger: true, onSelect: archive },
      ]} />
    <p role="status" className="empty:hidden mt-2 text-center text-xs leading-[18px] text-fg-grey-600">{message}</p>
  </div>;
}

export function AgentTaskCardPreview() {
  return <div inert className="w-full max-w-[360px]"><PricingTask preview copy={false} archive={() => {}} /></div>;
}

export function AgentTaskCardDemo() {
  const [archived, setArchived] = useState(false);
  const [copy, setCopy] = useState(false);
  const [copyArchived, setCopyArchived] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const focusIndex = useRef<number | undefined>(undefined);
  useLayoutEffect(() => {
    const index = focusIndex.current;
    if (index === undefined) return;
    focusIndex.current = undefined;
    list.current?.children[index]?.querySelector<HTMLButtonElement>("button")?.focus();
  }, [archived, copy, copyArchived]);
  const setArchive = (index: number, next: boolean) => {
    focusIndex.current = index;
    if (index === 0) setArchived(next);
    else setCopyArchived(next);
  };
  return <div ref={list} className="grid w-full max-w-[804px] grid-cols-[minmax(0,360px)] justify-center content-start gap-3 sm:min-h-[440px] sm:px-4 sm:pt-12 sm:pb-6">
    {archived ? <div className="flex items-center justify-between rounded-xl bg-background p-3 text-sm">
      定价页面已归档<button type="button" className="cursor-pointer underline" onClick={() => setArchive(0, false)}>恢复</button>
    </div> : <PricingTask copy={false} duplicate={copy ? undefined : () => { focusIndex.current = 1; setCopy(true); }} archive={() => setArchive(0, true)} />}
    {copy && (copyArchived ? <div className="flex items-center justify-between rounded-xl bg-background p-3 text-sm">
      副本已归档<button type="button" className="cursor-pointer underline" onClick={() => setArchive(1, false)}>恢复副本</button>
    </div> : <PricingTask copy archive={() => setArchive(1, true)} />)}
  </div>;
}

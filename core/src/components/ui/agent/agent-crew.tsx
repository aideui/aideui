"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { StarsLinear } from "../../../icons";
import { AgentCard, SoftBadge, fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import type { TreeAgent } from "./agent-observe";
import { formatTokens, pick, type AgentLocale } from "./agent-utils";

export type CrewMember = Omit<TreeAgent, "children"> & {
  used: number;
  limit: number;
  tools: string[];
  paused?: boolean;
  detail?: string;
  children?: CrewMember[];
};
export type CrewProject = { id: string; title: string; root: CrewMember };
export type CrewInstruction = { kind: "message"; text: string } | { kind: "pause" | "resume" };
export type AgentCrewProps = {
  projects: CrewProject[];
  value: string;
  onChange: (projectId: string) => void;
  onSteer?: (projectId: string, memberId: string, instruction: CrewInstruction) => void;
  /** A new ID replays the handoff along the target member's incoming edge. */
  handoff?: { id: string; target: string };
  locale?: AgentLocale;
  className?: string;
};

function flatten(member: CrewMember): CrewMember[] {
  return [member, ...(member.children ?? []).flatMap(flatten)];
}

/** Project-specific team hierarchy with a detail panel and scoped steering controls. */
export function AgentCrew({ projects, value, onChange, onSteer, handoff, locale = "zh", className }: AgentCrewProps) {
  const viewport = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<{ project: string; member: string }>();
  useLayoutEffect(() => {
    const node = viewport.current;
    if (node) node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
  }, [value]);
  const project = projects.find(item => item.id === value);
  if (!project) return null;
  const members = flatten(project.root);
  const working = members.filter(item => item.status === "running" && !item.paused).length;
  const selected = opened?.project === value ? members.find(member => member.id === opened.member) : undefined;
  const edges = members.flatMap(parent => (parent.children ?? []).map(child => ({
    from: parent.id, to: child.id, color: "text-fg-blue-400",
    revision: child.id === handoff?.target ? handoff.id : undefined,
  })));
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { running: t("进行中", "Working"), idle: t("空闲", "Idle"), waiting: t("等待", "Waiting"), failed: t("异常", "Failed"), done: t("完成", "Done") };
  function branch(member: CrewMember) {
    const active = selected?.id === member.id;
    const running = member.status === "running" && !member.paused;
    return (
      <div className="flex flex-col items-center gap-8" key={member.id}>
        <button type="button" data-link-node={member.id} aria-expanded={active} aria-label={member.name}
          onClick={() => setOpened(active ? undefined : { project: value, member: member.id })}
          className={cn("relative w-44 overflow-hidden rounded-xl border bg-background p-3 text-left text-xs text-fg-grey-700 hover:border-accent", active ? "border-accent" : "border-fg-grey-200")}>
          {handoff?.target === member.id && <span key={handoff.id} aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-fg-blue-100 to-transparent motion-safe:animate-[forge-fade-up_650ms_ease-out]" />}
          <span className="relative flex items-center justify-between gap-1">
            <span className="flex min-w-0 items-center gap-1 font-medium text-fg-black"><StarsLinear size={14} className="shrink-0 text-accent" /><span className="truncate">{member.name}</span></span>
            <SoftBadge tone={member.status === "failed" ? "red" : running ? "blue" : "grey"}>{member.paused ? t("已暂停", "Paused") : labels[member.status]}</SoftBadge>
          </span>
          <span className="relative my-2 block truncate">{member.activity ?? member.role}</span>
          <span className="relative flex items-center gap-2">
            <span className="h-1 flex-1 rounded-full bg-fg-grey-100"><span className="block h-full rounded-full bg-accent motion-safe:transition-[width]" style={{ width: Math.min(100, member.used / Math.max(1, member.limit) * 100) + "%" }} /></span>
            <span className="tabular-nums">{formatTokens(member.used)} / {formatTokens(member.limit)}</span>
          </span>
          <span className="relative mt-2 block truncate">{member.tools.join(" · ") || t("无工具", "No tools")}</span>
        </button>
        {!!member.children?.length && <div className="flex items-start gap-3">{member.children.map(branch)}</div>}
      </div>
    );
  }
  return (
    <AgentCard className={className} size="sm" title={<select className="max-w-full truncate rounded-md bg-background text-sm font-medium text-fg-black"
      aria-label={t("切换项目", "Project")} value={value} onChange={event => { setOpened(undefined); onChange(event.target.value); }}>
      {projects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
    </select>} action={<SoftBadge tone="blue">{working}/{members.length} {t("工作中", "working")}</SoftBadge>}>
      <div className="overflow-x-auto pb-2" ref={viewport}>
        <div className="forge-fade-up relative w-max min-w-full p-1" key={value}>
          <AgentLinks edges={edges} />
          {branch(project.root)}
        </div>
      </div>
      {selected && <div key={selected.id} className="mt-3 space-y-2 rounded-xl bg-fg-grey-50 p-3 text-sm text-fg-black">
        <p className="font-medium">{selected.name} · {selected.role ?? labels[selected.status]}</p>
        <p className="text-xs leading-5 text-fg-grey-700 [overflow-wrap:anywhere]">{selected.detail ?? selected.activity}</p>
        {onSteer && <form className="flex flex-wrap items-center gap-2" onSubmit={event => {
          event.preventDefault();
          const input = event.currentTarget.elements.namedItem("note") as HTMLInputElement;
          if (!input.value.trim()) return;
          onSteer(value, selected.id, { kind: "message", text: input.value.trim() });
          input.value = "";
        }}>
          <input name="note" aria-label={t("补充指令", "Instruction")} placeholder={t("补充指令", "Instruction")} className={cn(fieldInput, "flex-1 basis-40")} />
          <button type="submit" className={rowAction}>{t("发送", "Send")}</button>
          {(selected.paused || selected.status === "running") && <button type="button" className={rowAction}
            onClick={() => onSteer(value, selected.id, { kind: selected.paused ? "resume" : "pause" })}>
            {selected.paused ? t("继续", "Resume") : t("暂停", "Pause")}
          </button>}
        </form>}
      </div>}
    </AgentCard>
  );
}

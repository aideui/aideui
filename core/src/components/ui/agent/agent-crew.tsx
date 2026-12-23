"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AgentMark } from "./agent-mark";
import { AltArrowDownLinear, FolderLinear, ListCheckLinear, MagniferLinear, CodeLinear } from "../../../icons";
import { fieldInput, rowAction } from "../../../internal/agent-kit";
import { cn } from "../../../lib/utils";
import { AgentLinks } from "./agent-links";
import type { TreeAgent } from "./agent-observe";
import type { MotionPreference } from "../../../lib/motion";
import { useReducedMotion } from "../../../internal/motion";
import { formatTokens, labelTracking, pick, type AgentLocale } from "./agent-utils";

export type CrewMember = Omit<TreeAgent, "children"> & {
  used: number;
  limit: number;
  tools: string[];
  paused?: boolean;
  detail?: string;
  model?: string;
  children?: CrewMember[];
};
export type CrewProject = { id: string; title: string; root: CrewMember };
export type CrewInstruction = { kind: "message"; text: string } | { kind: "pause" | "resume" };
export type AgentCrewProps = {
  projects: CrewProject[];
  value: string;
  onChange: (projectId: string) => void;
  onSteer?: (projectId: string, memberId: string, instruction: CrewInstruction) => void;
  /** A new ID replays the handoff. Specify a child as source for a return trip. */
  handoff?: { id: string; target: string; source?: string };
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function flatten(member: CrewMember): CrewMember[] {
  return [member, ...(member.children ?? []).flatMap(flatten)];
}

/** Project-specific team hierarchy with a detail panel and scoped steering controls. */
export function AgentCrew({ projects, value, onChange, onSteer, handoff, locale = "zh", motion = "auto", className }: AgentCrewProps) {
  const reduced = useReducedMotion(motion);
  const [opened, setOpened] = useState<{ project: string; member: string }>();
  const [cursor, setCursor] = useState<string>();
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const dialogId = useId();
  const [notice, announce] = useState("");
  function dismiss() {
    root.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
    setOpened(undefined);
  }
  useEffect(() => {
    if (!opened || opened.project !== value) return;
    dialog.current?.focus({ preventScroll: true });
    function outside(e: PointerEvent) {
      if (e.target instanceof Node && !root.current?.contains(e.target)) setOpened(undefined);
    }
    document.addEventListener("pointerdown",outside);
    return () => document.removeEventListener("pointerdown",outside);
  },[opened,value]);
  const project = projects.find(item => item.id === value);
  if (!project) return null;
  const members = flatten(project.root);
  const working = members.filter(item => item.status === "running" && !item.paused).length;
  const pending = members.filter(item => item.status === "waiting" && !item.paused).length;
  const selected = opened?.project === value ? members.find(member => member.id === opened.member) : undefined;
  const focused = members.find(m => m.id === cursor) ?? project.root;
  const tones = ["text-fg-violet-500","text-fg-cyan-500","text-fg-green-500","text-fg-yellow-700"];
  const colors = new Map([[project.root.id,"text-fg-black"]]);
  project.root.children?.forEach((member,i) => flatten(member).forEach(child => colors.set(child.id,tones[i%tones.length])));
  const stacked = (project.root.children?.length ?? 0) > 3 || project.root.children?.some(m => m.children?.some(c => c.children?.length));
  const edges = members.flatMap(parent => (parent.children ?? []).map(child => ({
    from: parent.id, to: child.id, horizontal: !!stacked || parent !== project.root, color: colors.get(parent.id)!,
    reverse: parent.id === handoff?.target && child.id === handoff.source,
    revision: !reduced && handoff && (child.id === handoff.target && (!handoff.source || handoff.source === parent.id)
      || parent.id === handoff.target && child.id === handoff.source) ? handoff.id : undefined,
  })));
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const labels = { running: t("进行中", "Working"), idle: t("空闲", "Idle"), waiting: t("等待", "Waiting"), failed: t("异常", "Failed"), done: t("完成", "Done") };
  function branch(member: CrewMember, level: number, position = 1, siblings: CrewMember[] = [member], parent?: CrewMember) {
    const active = selected === member;
    const running = member.status === "running" && !member.paused;
    const compact = level > 1;
    const status = member.paused ? t("已暂停","Paused") : labels[member.status];
    const tone = colors.get(member.id);
    const activity = member.activity ?? member.role ?? status;
    const statusTone = member.paused ? "bg-fg-grey-100 text-fg-grey-700" :
      member.status === "failed" ? "bg-fg-red-50 text-fg-red-700" :
      member.status === "done" ? "bg-fg-green-50 text-fg-green-700" :
      member.status === "waiting" ? "bg-fg-yellow-100/50 text-fg-yellow-700" :
      running ? "bg-fg-black/[0.06] font-medium text-fg-black" : "bg-fg-grey-100 text-fg-grey-700";
    const percent = Math.max(0, Math.min(100, member.used / Math.max(1,member.limit) * 100));
    const result = member.children?.find(child => child.status === "done" && child.id === handoff?.source)
      ?? member.children?.slice().reverse().find(child => child.status === "done");
    const idx = members.indexOf(member);
    const info = dialogId+"-"+idx;
    return <div key={member.id} className={cn("flex min-w-0 flex-col gap-2.5", !level && "@min-[704px]:items-center @min-[704px]:gap-10", level === 1 && "@min-[704px]:w-full @min-[704px]:max-w-[236px]")}>
      <div className={cn("relative w-full @min-[704px]:max-w-52", !level && "@min-[704px]:mr-7")}>
        <button type="button" role="treeitem" aria-level={level+1} aria-posinset={position} aria-setsize={siblings.length}
          data-link-node={member.id} tabIndex={focused === member ? 0 : -1} aria-haspopup="dialog" aria-selected={active}
          aria-label={member.name} aria-describedby={info} aria-controls={active ? dialogId : undefined}
          onFocus={() => setCursor(member.id)}
          onClick={() => { setCursor(member.id); setOpened(active ? undefined : { project: value, member: member.id }); }}
          onKeyDown={event => {
            if (event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
            const right = siblings[position] ?? member.children?.[0];
            const left = siblings[position-2] ?? parent;
            const next = ({Home:0,End:members.length-1,ArrowDown:idx+1,ArrowRight:right && members.indexOf(right),ArrowUp:idx-1,ArrowLeft:left && members.indexOf(left)} as Record<string,number | undefined>)[event.key];
            if (next === undefined || !members[next]) return;
            event.preventDefault();
            setOpened(undefined);
            root.current?.querySelectorAll<HTMLButtonElement>("[data-link-node]")[next]?.focus();
          }}
          className={cn("relative flex w-full cursor-pointer flex-col justify-center gap-1.5 overflow-hidden rounded-lg bg-background px-2.5 text-left text-xs text-fg-grey-700 shadow-xs ring-1 ring-inset motion-safe:transition-shadow motion-safe:duration-200 hover:ring-fg-grey-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg-black",compact ? "h-[83px]" : "h-[115px]",active ? "ring-fg-black" : "ring-fg-grey-200")}>
          {!reduced && handoff?.target === member.id && <span key={handoff.id} aria-hidden="true" className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-current/25 to-transparent opacity-0 motion-safe:animate-[pulse_950ms_ease-in-out_600ms]", tone)} />}
          <span className="flex w-full items-center gap-2">
            <span aria-hidden="true" className={cn("grid size-[22px] shrink-0 place-items-center rounded-md bg-current/5",tone)}>
              <AgentMark className={cn("size-4",running && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} />
            </span>
            <span className="min-w-0 flex-1">
              <span title={member.name} className={cn("block truncate text-[13px] font-medium leading-4 text-fg-black",labelTracking(member.name))}>{member.name}</span>
              {!compact && <span title={member.model ?? member.role} className="mt-0.5 block truncate text-xs leading-[18px]">{member.model ?? member.role}</span>}
            </span>
            <span title={status} aria-hidden="true" className={cn("inline-flex h-[18px] shrink-0 items-center justify-center gap-1 rounded px-1 text-xs leading-[18px]", !compact && "self-start", compact && "w-[18px]", statusTone)}>
              {running ? <span className="size-3 rounded-full border-[1.5px] border-current border-r-transparent motion-safe:animate-[forge-spin_900ms_linear_infinite]" />
                : member.paused ? "Ⅱ" : member.status === "done" ? "✓" : member.status === "failed" ? "!" : <span className="size-1.5 rounded-full bg-current" />}
              {!compact && <span className={labelTracking(status)}>{status}</span>}
            </span>
          </span>
          <span id={info} className="block w-full">
            <span className="sr-only">{status} · </span>
            <span title={activity} className={cn("block truncate text-xs leading-[18px]", running && !reduced && "forge-text-shimmer [animation-duration:2s]!")}>{activity}</span>
            <span className="mt-1.5 flex items-center gap-2 text-[11px] leading-[14px]">
              <span className="h-[3px] flex-1 rounded-full bg-fg-black/[0.08]"><span className={cn("block h-full rounded-full bg-current motion-safe:transition-[width] motion-safe:duration-700",tone)} style={{width:percent+"%"}} /></span>
              <span className="tabular-nums">{formatTokens(member.used)} / {formatTokens(member.limit)}</span>
            </span>
          </span>
          {!compact && <span className="flex h-[18px] w-full -space-x-0.5 pt-0.5">{member.tools.slice(0,6).map((tool,i) => {
            const Icon = /检索|查询|日志/.test(tool) ? MagniferLinear : /检查|审阅|测试/.test(tool) ? ListCheckLinear : CodeLinear;
            return <span key={i} title={tool} className="grid size-4 shrink-0 place-items-center rounded bg-fg-grey-100"><Icon size={11} /><span className="sr-only">{tool}</span></span>;
          })}{result && <span className="truncate pl-2 text-xs leading-4" title={result.activity}>↳ {result.name} · {result.activity}</span>}</span>}
        </button>
        {!!member.children?.length && <span aria-hidden="true" className={cn(
          "pointer-events-none absolute bottom-0 left-2 size-1.5 -translate-x-1/2 translate-y-1/2 rounded-full border bg-background",
          !stacked && (!level ? "@min-[704px]:left-1/2" : "@min-[704px]:left-4"), tone
        )} />}
        {active && <div ref={dialog} id={dialogId} role="dialog" tabIndex={-1} aria-label={member.name}
          onKeyDown={event => { if (event.key === "Escape") { event.stopPropagation(); dismiss(); } }}
          className={cn("forge-fade-up absolute left-0 z-20 max-h-[min(22rem,72dvh)] w-full space-y-2 overflow-y-auto rounded-xl bg-background p-3 text-xs leading-[18px] wrap-anywhere text-fg-black shadow-lg ring-1 ring-fg-grey-200",compact ? "bottom-full mb-1" : "top-full mt-1")}>
          <div className="flex items-center justify-between gap-1 font-medium"><span>{member.name} · {member.role ?? status}</span><button type="button" className="size-6 shrink-0 rounded hover:bg-fg-grey-100 focus-visible:outline-2" aria-label={t("关闭","Close")} onClick={dismiss}>×</button></div>
          <p className="wrap-anywhere">{member.detail ?? member.activity}</p>
          <p className="text-fg-grey-700 wrap-anywhere">{member.tools.join(" · ") || t("无工具","No tools")}</p>
          {onSteer && <form className="flex flex-wrap gap-1.5" onSubmit={event => {
            event.preventDefault();
            const input = event.currentTarget.elements.namedItem("note") as HTMLInputElement;
            if (!input.value.trim()) return;
            onSteer(value, member.id, {kind:"message", text:input.value.trim()});
            announce(member.name + t(" 已收到指令"," received the instruction"));
            input.value = "";
          }}>
            <input name="note" aria-label={t("补充指令","Instruction")} placeholder={t("补充指令","Instruction")} className={cn(fieldInput,"w-full min-w-0")} />
            <button type="submit" className={cn(rowAction,locale === "zh" && "tracking-[0.04em]")}>{t("发送","Send")}</button>
            {(member.paused || running) && <button type="button" className={cn(rowAction,locale === "zh" && "tracking-[0.04em]")} onClick={() => {
              onSteer(value, member.id, {kind: member.paused ? "resume" : "pause"});
              announce(member.name + (member.paused ? t(" 已继续"," resumed") : t(" 已暂停"," paused")));
            }}>{member.paused ? t("继续","Resume") : t("暂停","Pause")}</button>}
          </form>}
        </div>}
      </div>
      {!!member.children?.length && <div className={cn("flex min-w-0 flex-col gap-2.5 pl-5",level === 0 ? "@min-[704px]:w-full @min-[704px]:flex-row @min-[704px]:justify-center @min-[704px]:gap-2 @min-[704px]:pl-0" : "@min-[704px]:pl-7")}>
        {member.children.map((child,i,siblings) => branch(child,level+1,i+1,siblings,member))}
      </div>}
    </div>;
  }
  return <section ref={root} data-motion={motion} aria-label={project.title} className={cn(!stacked && "@container", "forge-surface-card mx-auto w-full min-w-0 max-w-[760px] text-[13px] text-fg-black",className)}>
    <header className="mb-4 flex min-h-7 flex-wrap items-center gap-2">
      <div className="relative mr-auto flex min-w-0 max-w-full items-center rounded-md hover:bg-fg-grey-100 motion-safe:transition-colors motion-safe:duration-[140ms]">
      <FolderLinear aria-hidden className="pointer-events-none absolute left-0 text-fg-grey-700" size={14} />
      <AltArrowDownLinear aria-hidden className="pointer-events-none absolute right-1 text-fg-grey-700" size={12} />
      <select className={cn("h-7 min-w-0 max-w-full cursor-pointer appearance-none truncate rounded-md bg-transparent pr-6 pl-5 font-medium focus-visible:outline-2", labelTracking(project.title))} aria-label={t("切换项目","Project")} value={value}
        onChange={event => { setOpened(undefined); setCursor(undefined); announce(""); onChange(event.target.value); }}>
        {projects.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
      </select>
      </div>
      <span className="text-xs font-medium leading-[18px]">{working || !pending ? working + t(" 工作中"," working") : pending + t(" 待确认"," needs you")}</span>
      <span className="text-xs leading-[18px] text-fg-grey-700">{members.length} {t("名助手","agents")}</span>
    </header>
    <div key={value} role="tree" aria-label={project.title} className="relative motion-safe:animate-[forge-surface-in_380ms_cubic-bezier(.32,.72,.24,1)] motion-safe:[&>svg>g>path:not(:has(animate))]:[stroke-dasharray:1] motion-safe:[&>svg>g>path:not(:has(animate))]:animate-[forge-check-draw_520ms_cubic-bezier(.32,.72,.24,1)_120ms_both]">
      <AgentLinks edges={edges} durationMs={728} tree />
      {branch(project.root,0)}
    </div>
    <span role="status" className="sr-only">{notice}</span>
    {handoff && <span role="status" className="sr-only" key={handoff.id}>{t("任务已交接给 ","Handed to ")}{members.find(m => m.id === handoff.target)?.name}</span>}
  </section>;
}

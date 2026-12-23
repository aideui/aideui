"use client";

import { AnimatePresence, motion as animate, useIsPresent } from "motion/react";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { StarsLinear, CodeLinear, ListCheckLinear, MagniferLinear, CheckCircleLinear } from "../../../icons";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentCheck = { id: string; name: string; task: string; completed: number; total: number; icon?: ReactNode; model?: string };
export type AgentFinding = {
  id: string;
  agentId: string;
  severity: "critical" | "warning" | "info";
  title: string;
  source: string;
  time: string;
};
export type AgentFindingsProps = {
  agents: AgentCheck[];
  title?: string;
  /** Receive the opened finding in place of the default detail dialog. */
  onOpen?: (finding: AgentFinding) => void;
  /** Newest first. Counts include findings outside the visible feed. */
  findings: AgentFinding[];
  limit?: number;
  locale?: AgentLocale;
  className?: string;
  motion?: MotionPreference;
};

function FindingMark({ severity }: { severity: AgentFinding["severity"] }) {
  const count = { critical: 4, warning: 2, info: 1 }[severity];
  return <span aria-hidden className="grid size-2.5 shrink-0 grid-cols-2 gap-0.5">
    {[0,1,2,3].map(index => <span key={index} className={cn("rounded-xs bg-current", index >= count && "opacity-30")} />)}
  </span>;
}

function FindingProgress({ agent, reduced }: { agent: AgentCheck; reduced: boolean }) {
  const fill = useRef<HTMLSpanElement>(null);
  const sheen = useRef<HTMLSpanElement>(null);
  const complete = agent.total > 0 && agent.completed === agent.total;
  useLayoutEffect(() => {
    if (reduced || complete || !fill.current?.animate || !sheen.current?.animate) return;
    const breathe = fill.current.animate({ opacity: [.45, 1] },
      { duration: 1100, easing: "ease-in-out", direction: "alternate", iterations: Infinity });
    const sweep = sheen.current.animate({ transform: ["translateX(-40px)", "translateX(160px)"] },
      { duration: 1500, easing: "linear", iterations: Infinity });
    return () => { breathe.cancel(); sweep.cancel(); };
  }, [complete, reduced]);
  return <span role="progressbar" aria-label={agent.name} aria-valuenow={agent.completed} aria-valuemin={0} aria-valuemax={agent.total}
    className="h-1.5 w-[21%] max-w-32 overflow-hidden rounded-[3px] bg-fg-black/[0.08]">
    <span ref={fill} className={cn("relative block h-full overflow-hidden rounded-[3px]", complete ? "bg-foreground/10" : "bg-foreground/40",
      !reduced && "motion-safe:[transition:width_700ms_cubic-bezier(.22,1,.36,1),background-color_300ms_ease]")}
      style={{width:(agent.total ? 100*agent.completed/agent.total : 0)+"%"}}>
      {!complete && !reduced && <span ref={sheen} className="absolute inset-y-0 left-0 w-10 bg-linear-to-r from-transparent via-background/75 to-transparent" />}
    </span>
  </span>;
}

function enterFinding(node: HTMLButtonElement | null) {
  const animation = node?.animate?.([
    { opacity: 0, transform: "translateY(-10px)", filter: "blur(2px)" },
    { opacity: 1, transform: "none", filter: "none" },
  ], { duration: 560, easing: "cubic-bezier(.22,1,.36,1)" });
  if (animation) return () => animation.cancel();
}

function rollCount(node: HTMLSpanElement | null) {
  const animation = node?.animate?.([
    { opacity: 0, transform: "translateY(-5px)" }, { opacity: 1, transform: "none" },
  ], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
  if (animation) return () => animation.cancel();
}

function FindingRow({ index, reduced, children }: { index: number; reduced: boolean; children: ReactNode }) {
  const present = useIsPresent();
  return <animate.li inert={!present} exit={{ opacity: 0, transition: { duration: reduced ? 0 : .2 } }}
    className={cn("absolute inset-x-0 top-0", !reduced && "motion-safe:[transition:transform_520ms_cubic-bezier(.22,1,.36,1)]")}
    style={{ transform: "translateY(" + index * 100 + "%)" }}>{children}</animate.li>;
}

export function AgentFindings({ agents, findings, title, onOpen, limit = 4, locale = "zh", motion = "auto", className }: AgentFindingsProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(motion);
  const heading = title ?? t("联合检查","Verification");
  const [filter, setFilter] = useState<string>();
  const filterButton = useRef<HTMLButtonElement>(null);
  const clearFilter = () => {
    filterButton.current?.focus({ preventScroll: true });
    setFilter(undefined);
  };
  const [selection, open] = useState<{ finding: AgentFinding; task?: string }>();
  const opened = findings.find(item => item.id === selection?.finding.id) ?? selection?.finding;
  const agent = agents.find(a => a.id === filter);
  const feed = agent ? findings.filter(item => item.agentId === agent.id) : findings;
  const visible = feed.slice(0, Math.max(1,limit));
  const checks = agents.map(agent => {
    const total = Math.max(0, agent.total);
    return { ...agent, total, completed: Math.max(0, Math.min(total, agent.completed)) };
  });
  const labels = { critical: t("严重", "Critical"), warning: t("警告", "Warning"), info: t("提示", "Info") };
  const tones = { critical: "text-fg-red-500", warning: "text-fg-yellow-700", info: "text-fg-grey-700" };
  const done = checks.reduce((n,a) => n+a.completed,0);
  const total = checks.reduce((n,a) => n+a.total,0);
  function counts(items: AgentFinding[], compact = false) {
    return <span className={cn("flex shrink-0 gap-2 text-xs leading-[18px] tabular-nums", compact && "min-w-15 justify-end")}>
      {(["critical","warning"] as const).map(level => {
        const count = items.filter(item => item.severity === level).length;
        return <span key={level} className={cn("flex items-center gap-1",count ? tones[level] : "text-fg-grey-600")}>
          {compact ? <FindingMark severity={level} /> : <span className="size-1.5 rounded-full bg-current" />}
          <span><span className={compact ? "sr-only" : labelTracking(labels[level])}>{labels[level]} </span><span key={count} ref={reduced ? undefined : rollCount} className="inline-block">{count}</span></span>
        </span>;
      })}
    </span>;
  }
  return <section aria-label={heading} onKeyDown={event => {
    if (event.key === "Escape" && !event.nativeEvent.isComposing && agent && !opened) {
      event.stopPropagation();
      clearFilter();
    }
  }} className={cn("forge-surface-card @container mx-auto w-full min-w-0 max-w-[640px] overflow-hidden rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-xs ring-1 ring-fg-grey-200 dark:ring-fg-grey-300 [&_button]:cursor-pointer [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-foreground",className)}>
    <header className="flex min-h-[48.5px] flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-fg-black/[.06] px-4 py-2">
      {done === total && total > 0 ? <CheckCircleLinear size={16} /> : <StarsLinear size={16} />}
      <h3 className="mr-auto flex min-w-0 flex-wrap items-center gap-x-2.5 font-medium wrap-anywhere"><span className={labelTracking(heading)}>{heading}</span>
        <span role="status" className="text-xs leading-[18px] font-normal whitespace-nowrap text-fg-grey-700 tabular-nums"><span key={done} ref={reduced ? undefined : rollCount} className="inline-block">{done}</span> / {total} {t("项检查","checks")}</span>
      </h3>
      {counts(findings)}
    </header>
    <ul className="pb-1">
      {checks.map((a,i) => {
        const Icon = [StarsLinear,CodeLinear,ListCheckLinear,MagniferLinear][i%4];
        return <li key={a.id} className={cn("relative flex h-12 items-center gap-3 rounded-lg px-2.5 hover:bg-fg-black/[0.035] has-aria-pressed:bg-fg-black/[0.05] has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-inset has-[:focus-visible]:ring-foreground", !reduced && "motion-safe:[transition:background-color_160ms_ease,opacity_220ms_ease]",agent && a.id !== agent.id && "opacity-55 hover:opacity-100 focus-within:opacity-100")}>
          <button type="button" ref={a.id === agent?.id ? filterButton : undefined} title={a.model ? a.name+" · "+a.model : a.task} aria-pressed={a.id === agent?.id} className="flex min-w-0 flex-1 items-center gap-3 text-left after:absolute after:inset-0" onClick={() => setFilter(agent?.id === a.id ? undefined : a.id)}>
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-md bg-background shadow-xs ring-1 ring-fg-grey-200">{a.icon ?? <Icon size={15} />}</span>
            <span className="min-w-0">
              <strong className={cn("block truncate font-medium leading-[18px]",labelTracking(a.name))}>{a.name}</strong>
              <span key={a.task} className={cn("mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700", !reduced && "motion-safe:animate-[forge-comment-in_360ms_cubic-bezier(.22,1,.36,1)]")} title={a.task}>{a.task}</span>
            </span>
          </button>
          <FindingProgress agent={a} reduced={reduced} />
          <span className="w-[41px] text-right text-xs leading-[18px] text-fg-grey-700 tabular-nums @max-[480px]:sr-only">
            <span key={a.completed} ref={reduced ? undefined : rollCount} className="inline-block">{a.completed}</span>/{a.total}
          </span>
          {counts(findings.filter(item => item.agentId === a.id),true)}
        </li>;
      })}
    </ul>
    <div className="border-t border-fg-black/[.06] pb-2">
      <h4 className="flex h-[39px] items-center gap-2 px-4 text-xs leading-[18px] font-medium text-fg-grey-700">
        <span className={cn("shrink-0",locale === "zh" && "tracking-[0.04em]")}>{t("最新发现","Latest findings")}</span>
        {agent && <button type="button" aria-label={t("清除筛选","Clear filter") + " · " + agent.name}
          className="min-h-6 min-w-0 truncate rounded-md bg-fg-black/[0.06] px-2 text-fg-black hover:bg-fg-black/[.09]" onClick={clearFilter}>{agent.name} ×</button>}</h4>
      <ul aria-live="polite" aria-relevant="additions" className={cn("relative overflow-hidden",!reduced && "motion-safe:[transition:height_520ms_cubic-bezier(.22,1,.36,1)]")} style={{height:Math.max(1,visible.length)*40}}>
        {!feed.length && <li className="h-10 px-4 text-fg-grey-700">{t("暂无发现","No findings yet")}</li>}
        <AnimatePresence key={agent?.id ?? "all"} initial={false}>
          {visible.map((item,index) => <FindingRow key={item.id} index={index} reduced={reduced}>
          <button type="button" ref={reduced ? undefined : enterFinding} title={item.title + " · " + item.source} aria-haspopup={onOpen ? undefined : "dialog"} className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-left hover:bg-fg-black/[0.04] focus-visible:-outline-offset-2",!reduced && "motion-safe:transition-colors motion-safe:duration-[160ms]")} onClick={() => onOpen ? onOpen(item) : open({finding:item, task:agents.find(a => a.id === item.agentId)?.task})}>
            <span className={tones[item.severity]}><FindingMark severity={item.severity} /></span><span className="sr-only">{labels[item.severity]} </span>
            <span className="min-w-0 truncate">{item.title}</span>
            <span className="max-w-[42%] truncate text-xs leading-[18px] text-fg-grey-700 @max-[480px]:sr-only">{agents.find(a => a.id === item.agentId)?.name ?? item.agentId} · <code>{item.source}</code></span>
            <span className="ml-auto shrink-0 text-xs leading-[18px] whitespace-nowrap text-fg-grey-700 tabular-nums">{item.time}</span>
          </button>
          </FindingRow>)}
        </AnimatePresence>
      </ul>
    </div>
    <Modal motion={motion} open={!!opened} locale={locale} title={opened?.title ?? ""} onOpenChange={value => { if (!value) open(undefined); }}>
      {opened && <div className="space-y-2 text-sm wrap-anywhere"><p className={tones[opened.severity]}>{labels[opened.severity]} · {opened.time}</p>
        <p>{agents.find(a => a.id === opened.agentId)?.name} · {selection?.task}</p>
        <p>{t("依据", "Source")} · {opened.source}</p></div>}
    </Modal>
  </section>;
}

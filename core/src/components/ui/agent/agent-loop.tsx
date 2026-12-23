"use client";

import { useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { Modal } from "../modal";
import { Popover } from "../popover";
import { cn } from "../../../lib/utils";
import { AgentMark } from "./agent-mark";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type LoopVisit = {
  stageId: string;
  task: string;
  tokens: number;
  seconds: number;
  /** Fraction of this visit completed, from zero to one. */
  progress?: number;
};

export type AgentLoopProps = {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  stages: { id: string; name: string; icon?: ReactNode; model?: string; tools?: string[] }[];
  /** Ordered visits through the current stage, including repeated visits. */
  visits: LoopVisit[];
  returns: { from: string; to: string; reason: string }[];
  artifacts: { id: string; name: string; stageId: string; preview: ReactNode; detail: string; status?: "pending" | "pass" | "fail"; kind?: string; icon?: ReactNode }[];
  onInspect?: (opened: boolean) => void;
  complete?: boolean;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

// A stable callback keeps the entry sequence independent of progress updates.
function enterLoopItem(node: HTMLButtonElement | null) {
  if (!node?.animate) return;
  const chip = node.hasAttribute("data-route");
  const animation = node.animate([{ opacity:0, scale: chip ? ".85" : ".96" },{ opacity:1, scale:"1" }],
    { duration:chip ? 300 : 360, delay:Number(node.dataset.delay), easing:"cubic-bezier(.32,.72,.24,1)", fill:"backwards" });
  return () => animation.cancel();
}

export function AgentLoop({ title, subtitle, actions, stages, visits, returns, artifacts, onInspect, complete = false, locale = "zh", motion = "auto", className }: AgentLoopProps) {
  const reduced = useReducedMotion(motion);
  const [detail, show] = useState<{ title: string; body: string[] }>();
  const [hovered, hover] = useState<string[]>([]);
  const [focused, focus] = useState<string[]>([]);
  const related = hovered.length ? hovered : focused;
  const [opened, setOpened] = useState<string>();
  function inspect(key: string, title: string, body: string[]) {
    setOpened(key);
    onInspect?.(true);
    show({ title, body });
  }
  function emphasis(...ids: string[]) {
    return {
      onMouseEnter: () => hover(ids), onMouseLeave: () => hover([]),
      onFocus: () => focus(ids), onBlur: () => focus([]),
    };
  }
  const t = (zh: string, en: string) => pick(locale, zh, en);
  if (!stages.length) return null;
  const active = visits.at(-1);
  const stage = (id?: string) => stages.find(s => s.id === id);
  const order = (id: string) => stages.findIndex(s => s.id === id);
  // Reference coordinates include the 18px gutter between consecutive stages.
  const center = (id: string) => (order(id) + .5) * 808 / stages.length - 9;
  const arcPorts = (from: string, to: string, index: number) => ({
    x: center(from) + 14, end: center(to) - 14 - 10 * index,
  });
  const arcs = returns.filter(r => order(r.to) >= 0 && order(r.from) > order(r.to)).map(r => ({
    ...r, count: visits.filter((v, i) => v.stageId === r.to && visits[i - 1]?.stageId === r.from).length,
  }));
  function showArc(a: typeof arcs[number]) {
    inspect("route-" + a.from + ":" + a.to, stage(a.from)?.name + " → " + stage(a.to)?.name, [a.reason + " × " + a.count,
      ...visits.filter((v, i) => v.stageId === a.to && visits[i - 1]?.stageId === a.from).map(v => v.task)]);
  }
  const iteration = visits.reduce((n, visit, i) => n + Number(i > 0 && order(visit.stageId) < order(visits[i - 1].stageId)), 1);
  const seconds = visits.reduce((sum, v) => sum + v.seconds, 0);
  const tokens = visits.reduce((sum, v) => sum + v.tokens, 0);
  function trace(a: typeof arcs[number], d: string) {
    const live = !complete && active?.stageId === a.to && visits.at(-2)?.stageId === a.from;
    return <g key={a.from + ":" + a.to} className={cn("motion-safe:transition-[color,opacity] motion-safe:duration-[280ms]",live ? "text-fg-black" : a.count ? "text-fg-grey-600" : "text-fg-grey-300", faded(a.from, a.to) && "opacity-30")}>
      <path d={d} pathLength={1} strokeDasharray="1" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" fill="none"
        className={cn(!reduced && "motion-safe:animate-[forge-check-draw_560ms_cubic-bezier(.32,.72,.24,1)_360ms_both]")} />
      {!reduced && live && <path key={a.count} d={d} pathLength={1} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeDasharray="1" className="motion-safe:animate-[forge-check-draw_560ms_cubic-bezier(.32,.72,.24,1)]" />}
    </g>;
  }
  const height = arcs.length * 26 + 18;
  const stackedHeight = stages.length * 100 - 12;
  const colors = ["text-fg-violet-500", "text-fg-green-500", "text-fg-yellow-700", "text-fg-black", "text-fg-cyan-500"];
  const faded = (...ids: string[]) => related.length > 0 && !ids.some(id => related.includes(id));
  const format = (n: number) => n >= 1000 ? Number((n/1000).toFixed(1)) + "K" : n;
  return <section aria-label={title} data-motion={motion} className={cn("forge-surface-card @container mx-auto w-full max-w-[838px] min-w-0 rounded-[14px] bg-background text-sm text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <div className="space-y-6 p-3 @min-[560px]:px-6 @min-[560px]:pt-[22px] @min-[560px]:pb-6">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs leading-[18px] text-fg-grey-700 motion-safe:animate-[forge-tabs-content-in_240ms_ease_560ms_backwards]">
        <strong className="mr-auto flex min-w-0 items-center gap-2 text-[13px] leading-5 font-medium text-fg-black"><span className={cn("shrink-0 max-w-full wrap-anywhere",labelTracking(title))}>{title}</span>{subtitle && <span title={subtitle} className="truncate text-xs font-normal leading-[18px] text-fg-grey-700">{subtitle}</span>}</strong>
        <span>{t("轮次", "Iteration")} {iteration}</span>
        <span className="tabular-nums">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} · {format(tokens)} tokens</span>
        <span role="status" className="inline-flex min-h-5 items-center gap-[5px] rounded-[5px] bg-fg-black/[0.06] px-[7px] font-medium text-fg-black">
          <span aria-hidden className={cn("size-1.5 rounded-full bg-current",!complete && active && "motion-safe:animate-[pulse_1600ms_ease-in-out_infinite]")} />
          {complete ? t("已完成", "Complete") : active ? t("运行中 · ", "Running · ") + stage(active.stageId)?.name : t("等待开始", "Ready")}
        </span>
        {actions}
      </header>
      <div className="relative">
        <div className={cn("grid gap-y-3 @min-[560px]:grid-flow-col @min-[560px]:auto-cols-fr @min-[560px]:gap-x-3 @min-[740px]:gap-x-[18px]", !!arcs.length && "@max-[560px]:mr-24")}>
          {stages.map((s, i) => {
            const history = visits.filter(v => v.stageId === s.id);
            const current = !complete && active?.stageId === s.id;
            const pending = !current && (!history.length || (!complete && active != null && order(active.stageId) >= 0 && i > order(active.stageId)));
            const task = history.at(-1)?.task ?? t("等待执行", "Pending");
            const usage = history.reduce((n, v) => n + v.tokens, 0);
            const state = current ? t("运行中", "Running") : pending ? t("等待执行", "Pending") : t("已完成", "Done");
            return <div key={s.id} className="relative min-w-0">
              <button type="button" ref={reduced ? undefined : enterLoopItem} data-delay={(i+1)*60} data-status={current ? "running" : pending ? "queued" : "done"} aria-current={current ? "step" : undefined} aria-haspopup="dialog" aria-expanded={opened === "step-" + s.id}
                aria-label={[s.name, (i+1) + "/" + stages.length, state, s.model, task, usage + " tokens", history.length + t(" 次", " visits")].filter(Boolean).join(" · ")}
                {...emphasis(s.id)}
                onKeyDown={e => {
                  const keys = { Home: 0, End: stages.length - 1, ArrowLeft: i-1, ArrowRight: i+1, ArrowDown: i+1, ArrowUp: i-1 };
                  if (e.altKey || e.ctrlKey || e.metaKey || e.nativeEvent.isComposing || !Object.hasOwn(keys, e.key)) return;
                  e.preventDefault();
                  const index = keys[e.key as keyof typeof keys];
                  e.currentTarget.parentElement?.parentElement?.querySelectorAll("button")[Math.max(0, Math.min(stages.length - 1, index))]?.focus();
                }}
                onClick={() => inspect("step-" + s.id, s.name, [s.model ?? "", s.tools?.join(" · ") ?? "", ...(history.length ? history.map(v => v.task + " · " + v.seconds + "s · " + v.tokens + " tokens") : [task])].filter(Boolean))}
                className={cn("relative flex h-[88px] w-full min-w-0 cursor-pointer flex-col gap-0.5 overflow-hidden rounded-[10px] bg-background px-3 pt-[11px] text-left text-xs leading-[18px] ring-1 ring-inset ring-fg-grey-200 hover:ring-fg-grey-400 focus-visible:outline-2 motion-safe:transition-[background-color,opacity,box-shadow] motion-safe:duration-[300ms,280ms,200ms] @min-[560px]:h-[92px]", current ? "bg-linear-to-br from-fg-black/[0.06] via-background to-fg-black/[0.06] bg-size-[200%_100%] shadow-md motion-safe:animate-[forge-shimmer_1800ms_ease-in-out_infinite]" : pending && "bg-fg-black/[0.05]", faded(s.id) ? "opacity-40" : pending && "opacity-65")}>
                <span className="flex w-full items-center gap-1.5 text-[13px] leading-5 font-medium">
                  <AgentMark className={cn(colors[i%colors.length], current && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} />
                  <span className={cn("truncate",labelTracking(s.name))}>{s.name}</span>
                  {s.icon && <span title={s.model} className="grid size-4 shrink-0 place-items-center rounded bg-background ring-1 ring-fg-grey-200 [&_svg]:size-3">{s.icon}</span>}
                  {!current && <span aria-hidden className="ml-auto text-fg-grey-700">{pending ? "◌" : "✓"}</span>}
                </span>
                <span key={task} className="w-full truncate text-xs leading-[18px] text-fg-grey-800 motion-safe:animate-[forge-fade-up_360ms_ease-out]" title={task}>{task}</span>
                <span className="mt-0.5 flex w-full items-center justify-between gap-1 text-[11px] leading-[18px] text-fg-grey-700 tabular-nums">
                  <span className="truncate">{history.length ? format(usage) + " tokens" : "–"}</span>
                  <span className="hidden -space-x-0.5 @min-[740px]:flex">{s.tools?.map(tool => <span key={tool} className="grid size-4 place-items-center rounded bg-background font-medium ring-1 ring-fg-grey-200" title={tool}>{tool[0]}</span>)}</span>
                </span>
                {current && <span aria-hidden className="absolute right-3 bottom-2 left-3 h-1 overflow-hidden rounded bg-fg-black/10"><span className="block h-full rounded bg-fg-black motion-safe:transition-[width] motion-safe:duration-[600ms] motion-safe:ease-linear" style={{width:Math.max(0,Math.min(1,active?.progress ?? .6))*100+"%"}} /></span>}
              </button>
              {i < stages.length-1 && <span aria-hidden className="absolute top-full left-1/2 -translate-x-1/2 rotate-90 text-[10px] leading-3 text-fg-grey-600 @min-[560px]:top-1/2 @min-[560px]:left-full @min-[560px]:w-3 @min-[560px]:translate-x-0 @min-[560px]:-translate-y-1/2 @min-[560px]:rotate-0 @min-[560px]:text-center @min-[740px]:w-[18px]">▸</span>}
            </div>;
          })}
        </div>
        {!!arcs.length && <div className="relative @max-[560px]:absolute @max-[560px]:inset-y-0 @max-[560px]:right-0 @max-[560px]:w-24">
          <svg aria-hidden viewBox={`0 0 790 ${height}`} preserveAspectRatio="none" className="w-full @max-[560px]:hidden" style={{ height }}>
            {arcs.map((a, i) => {
              const {x,end} = arcPorts(a.from,a.to,i);
              const y = i * 26 + 30;
              return trace(a, `M${x} 6 V${y-5} q0 5 -5 5 H${end+5} q-5 0 -5 -5 V6 m-3.5 6 l3.5 -6 3.5 6`);
            })}
          </svg>
          <svg aria-hidden viewBox={`0 0 96 ${stackedHeight}`} className="absolute size-full @min-[560px]:hidden">
            {arcs.map((a, i) => {
              const y = order(a.from)*100+44, end = order(a.to)*100+44+i*7, x = (i+1)*90/(arcs.length+1);
              return trace(a, `M0 ${y} H${x} V${end} H1 l5 -4 m-5 4 l5 4`);
            })}
          </svg>
          {arcs.map((a, i) => <button type="button" ref={reduced ? undefined : enterLoopItem} data-route="" data-delay="760" onClick={() => showArc(a)} key={a.from + ":" + a.to}
            {...emphasis(a.from, a.to)} aria-haspopup="dialog" aria-expanded={opened === "route-" + a.from + ":" + a.to}
            aria-label={`${stage(a.from)?.name} → ${stage(a.to)?.name} · ${a.reason} × ${a.count}`}
            className={cn("absolute top-[var(--arc-top)] left-[var(--arc-mid)] max-w-full -translate-x-1/2 cursor-pointer truncate rounded-md bg-background px-[7px] text-xs leading-5 hover:bg-fg-grey-50 focus-visible:outline-2 ring-1 ring-inset ring-fg-grey-200 @max-[560px]:top-[var(--arc-side)] @max-[560px]:left-1/2", a.count ? "font-medium text-fg-black" : "text-fg-grey-700")}
            style={{ "--arc-mid": (center(a.from) + center(a.to) - 10 * i) / 15.8 + "%", "--arc-top": i*26 + 20 + "px", "--arc-side": order(a.from)*100 + 7 + "px" } as React.CSSProperties}><span className={labelTracking(a.reason)}>{a.reason}</span> × <span key={a.count} className="inline-block motion-safe:animate-[forge-fade-up_420ms_ease-out]">{a.count}</span></button>)}
        </div>}
      </div>
      <div className="border-t border-fg-grey-200 pt-[21px]">
        <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-medium leading-[18px]"><span className={labelTracking(t("交付物", "Artifacts"))}>{t("交付物", "Artifacts")}</span><span className="font-normal text-fg-grey-700 tabular-nums">{artifacts.length}</span></h4>
        <div className="grid grid-cols-2 gap-2.5 @min-[560px]:grid-cols-5">
          {artifacts.map((a,i) => <Popover key={a.id} motion={motion} side="top" width="22.5rem" className="gap-2 p-2.5"
            title={<span className="block pr-6"><span className="mb-1 flex gap-1.5 text-xs font-normal leading-[18px] text-fg-grey-700">
              {a.kind && <span className="rounded bg-fg-grey-100 px-1.5">{a.kind}</span>}
              {a.status && <span className={cn("rounded px-1.5",a.status === "fail" ? "bg-fg-red-50 text-fg-red-700" : a.status === "pass" ? "bg-fg-green-50 text-fg-green-700" : "bg-fg-grey-100")}>
                {a.status === "fail" ? t("失败","Fail") : a.status === "pass" ? t("通过","Pass") : t("待生成","Pending")}
              </span>}
            </span><span className={cn("wrap-anywhere",labelTracking(a.name))}>{a.name}</span></span>}
            onOpenChange={onInspect} trigger={<button type="button" ref={reduced ? undefined : enterLoopItem} data-delay={300+i*50} data-status={a.status} {...emphasis(a.stageId)}
            className={cn("h-[146px] min-w-0 cursor-pointer rounded-[10px] p-1 text-left text-xs leading-[18px] hover:bg-fg-grey-50 focus-visible:outline-2 motion-safe:transition-[background-color,opacity] motion-safe:duration-[160ms,280ms]", faded(a.stageId) && "opacity-40")}>
            <span className="relative mb-2.5 flex h-[90px] items-center justify-center overflow-hidden rounded-lg bg-fg-black/[0.05]">
              <span key={a.status} className="flex size-full items-end justify-center motion-safe:animate-[forge-fade-up_360ms_ease-out]">{a.preview}</span>
              {a.status && a.status !== "pending" && <span className={cn("absolute top-1.5 right-1.5 rounded-[5px] px-1.5 text-xs leading-[18px]", a.status === "fail" ? "bg-fg-red-50 text-fg-red-700" : "bg-fg-green-50 text-fg-green-700")}>{a.status === "fail" ? t("失败", "Fail") : t("通过", "Pass")}</span>}
            </span>
            <span className="flex items-center gap-1.5 font-medium">{a.icon ?? <AgentMark />}<span className={cn("truncate",labelTracking(a.name))} title={a.name}>{a.name}</span></span>
            <span className="mt-0.5 block truncate text-xs leading-[18px] text-fg-grey-700">{a.status === "pending" ? t("待生成 · ", "Pending · ") : a.kind && a.kind + " · "}{stage(a.stageId)?.name}</span>
          </button>}>
            {close => <>
              <button type="button" className="absolute top-2 right-2 size-6 rounded hover:bg-fg-grey-100" aria-label={t("关闭","Close")} onClick={close}>×</button>
              <p className={cn("text-xs leading-[18px] wrap-anywhere",a.status === "fail" ? "text-fg-red-700" : "text-fg-grey-700")}>{a.detail}</p>
              {a.preview && <div className="flex h-52 shrink-0 items-end justify-center overflow-hidden rounded-lg bg-fg-black/[0.04]"><div className="flex h-[90px] w-36 origin-bottom scale-[2.25] items-end justify-center">{a.preview}</div></div>}
            </>}
          </Popover>)}
        </div>
      </div>
    </div>
    <Modal motion={motion} locale={locale} open={!!detail} onOpenChange={v => { if (!v) { show(undefined); setOpened(undefined); onInspect?.(false); } }} title={detail?.title ?? ""}>
      {detail?.body.map((line, i) => <p key={i}>{line}</p>)}
    </Modal>
  </section>;
}

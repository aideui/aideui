"use client";

import { useEffect, useLayoutEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { StarsLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type DelegateTask = { id: string; name: string; minutes: number; agentId?: string; remainingMinutes?: number; tools?: ReactNode };
export type DelegateBoardProps = {
  tasks: DelegateTask[];
  agents: { id: string; name: string; model: string; perMinute: number; icon?: ReactNode }[];
  /** Minutes since midnight at the start of the queue. */
  startMinute: number;
  motion?: MotionPreference;
  actions?: ReactNode;
  onChange: (tasks: DelegateTask[]) => void;
  locale?: AgentLocale;
  className?: string;
};

function remaining(task: DelegateTask) {
  return Math.max(0, Math.min(task.minutes, task.remainingMinutes ?? task.minutes));
}

function clock(minute: number) {
  const value = Math.ceil(minute) % 1440;
  return [Math.floor(value / 60), value % 60].map(n => String(n).padStart(2, "0")).join(":");
}

export function DelegateBoard({ tasks, agents, startMinute, onChange, motion, actions, locale = "zh", className }: DelegateBoardProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [auto, toggle] = useState(false);
  const [selected, select] = useState<string>();
  const [over, hover] = useState<string>();
  const pending = tasks.filter(task => !agents.some(a => a.id === task.agentId));
  const hint = useId();
  const reduced = useReducedMotion(motion);
  const [announcement, announce] = useState("");
  const [drag, move] = useState<{ x: number; y: number }>();
  const origin = useRef<{ x: number; y: number } | undefined>(undefined);
  const suppress = useRef(false);
  const active = tasks.find(task => task.id === selected);
  const queues = agents.map(a => {
    const jobs = tasks.filter(task => task.agentId === a.id);
    return { ...a, jobs, minutes: jobs.reduce((sum, job) => sum + remaining(job), 0) };
  });
  const spend = queues.reduce((sum,a) => sum + a.minutes * a.perMinute, 0).toFixed(2);
  const enter = !reduced && "motion-safe:animate-[forge-delegate-in_260ms_cubic-bezier(.32,.72,.24,1)]";
  useEffect(() => {
    if (!auto || !agents.length) return;
    const loads = agents.map(a => ({ id: a.id, minutes: 0 }));
    const known = new Map(loads.map(a => [a.id, a]));
    for (const job of tasks) {
      const owner = known.get(job.agentId ?? "");
      if (owner) owner.minutes += remaining(job);
    }
    if (tasks.every(job => known.has(job.agentId ?? ""))) return;
    const queued = tasks.filter(job => known.has(job.agentId ?? ""));
    if (!reduced) {
      const job = tasks.find(job => !known.has(job.agentId ?? ""))!;
      const first = loads.reduce((a,b) => a.minutes <= b.minutes ? a : b);
      const timer = setTimeout(() => {
        announce(job.name + " → " + agents.find(a => a.id === first.id)?.name);
        onChange([...tasks.filter(item => item !== job),{ ...job, agentId:first.id }]);
      },1000);
      return () => clearTimeout(timer);
    }
    const additions = tasks.filter(job => !known.has(job.agentId ?? "")).map(job => {
      const first = loads.reduce((a, b) => a.minutes <= b.minutes ? a : b);
      first.minutes += remaining(job);
      return { ...job, agentId: first.id };
    });
    onChange([...queued,...additions]);
  }, [agents, auto, tasks, onChange, reduced]);

  function reset() { select(undefined); hover(undefined); move(undefined); origin.current = undefined; }
  const board = useRef<HTMLElement>(null);
  const positions = useRef(new Map<string, { left: number; top: number }>());
  useLayoutEffect(() => {
    if (reduced || !board.current) { positions.current.clear(); return; }
    const next = new Map<string, { left: number; top: number }>();
    const origin = board.current.getBoundingClientRect();
    board.current.querySelectorAll<HTMLButtonElement>("[data-delegate-task]").forEach(button => {
      const id = button.dataset.delegateTask!;
      const box = button.getBoundingClientRect();
      const bounds = { left: box.left - origin.left, top: box.top - origin.top };
      const rect = positions.current.get(id);
      next.set(id, bounds);
      if (!rect || !button.animate) return;
      const x = rect.left - bounds.left;
      const y = rect.top - bounds.top;
      if (x || y) button.animate([
        { transform: "translate(" + x + "px," + y + "px)", zIndex: 3 },
        { transform: "translate(0,0)", zIndex: 3 },
      ], { duration: 480, easing: "cubic-bezier(.32,.72,.24,1)" });
    });
    positions.current = next;
  }, [tasks, reduced]);
  function keys(event: KeyboardEvent<HTMLButtonElement>, task: DelegateTask | undefined, index = -1) {
    if (!task || auto || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    const targets = board.current?.querySelectorAll<HTMLButtonElement>("[data-delegate-agent]");
    if (!targets?.length) return;
    if (event.key === "Enter") {
      event.preventDefault();
      if (event.repeat) return;
      if (index >= 0) assign(agents[index].id,task);
      else {
        const first = agents.findIndex(agent => agent.id !== task.agentId);
        select(task.id);
        targets[Math.max(0,first)].focus();
      }
    } else if (/^[1-9]$/.test(event.key) && agents[Number(event.key) - 1]) {
      event.preventDefault();
      const i = Number(event.key) - 1;
      targets[i].focus();
      assign(agents[i].id, task);
    } else if (event.key === "Escape" && active) {
      event.preventDefault();
      board.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
      reset();
    } else if (active && /^Arrow(Left|Right|Up|Down)$/.test(event.key)) {
      event.preventDefault();
      const delta = /Left|Up/.test(event.key) ? -1 : 1;
      targets[((index < 0 && delta < 0 ? 0 : index) + delta + targets.length) % targets.length].focus();
    }
  }
  function assign(id: string, job = active) {
    if (!job || auto) return;
    if (id === job.agentId) { reset(); return; }
    announce(job.name + " → " + agents.find(a => a.id === id)?.name);
    onChange([...tasks.filter(task => task !== job), { ...job, agentId: id }]);
    reset();
  }
  const taskButton = (task: DelegateTask, queued = false, first = false) =>
    <button type="button" key={task.id} data-delegate-task={task.id} disabled={auto} aria-pressed={task === active} aria-describedby={hint}
      aria-label={task.name + " · " + task.minutes + " min"} onKeyDown={event => keys(event, task)}
      onClick={event => {
        if (suppress.current && event.detail !== 0) { suppress.current = false; return; }
        suppress.current = false;
        if (active === task) reset();
        else { select(task.id); hover(undefined); }
      }}
      onPointerDown={e => {
        if (auto || e.button !== 0) return;
        suppress.current = false;
        origin.current = { x: e.clientX, y: e.clientY };
        if (e.isTrusted) e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerCancel={reset}
      onLostPointerCapture={() => { if (origin.current && drag) reset(); }}
      onPointerMove={e => {
        if (auto || !origin.current || (e.isTrusted && !e.currentTarget.hasPointerCapture?.(e.pointerId))) return;
        if (!drag && Math.hypot(e.clientX-origin.current.x,e.clientY-origin.current.y)<5) return;
        select(task.id); move({ x: e.clientX, y: e.clientY });
        hover(document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-owner]")?.dataset.owner);
      }}
      onPointerUp={e => {
        origin.current = undefined;
        if (!drag) return;
        suppress.current = true;
        const target = document.elementFromPoint(e.clientX,e.clientY)?.closest<HTMLElement>("[data-owner]");
        if (target?.dataset.owner && board.current?.contains(target)) assign(target.dataset.owner,task);
        else reset();
      }}
      className={cn("relative min-w-0 cursor-grab rounded-md text-left outline-offset-2 focus-visible:outline-accent aria-pressed:ring-1 aria-pressed:ring-foreground aria-pressed:bg-fg-grey-100 disabled:cursor-default",
        !auto && "touch-none select-none", !reduced && "transition-[box-shadow,background-color] duration-[160ms]", drag && active === task && "opacity-50",
        queued ? "inline-flex min-h-[25.2px] max-w-full items-center gap-[5px] pl-1.5 pr-2" : "flex min-h-[56.7px] w-full items-start gap-[8.4px] rounded-lg bg-background py-2 pr-2.5 pl-1.5 shadow-sm ring-1 ring-fg-grey-200 hover:bg-fg-grey-50",
        queued && (first ? "bg-fg-grey-100 font-medium text-foreground" : "bg-background text-fg-grey-800 shadow-sm ring-1 ring-fg-grey-200"), queued && enter)}>
      {!queued && <svg aria-hidden viewBox="0 0 12 20" className="h-5 w-3 shrink-0 fill-fg-grey-400">
        {[7,10,13].map(y => <g key={y}><circle cx="4.5" cy={y} r="1"/><circle cx="7.5" cy={y} r="1"/></g>)}
      </svg>}
      {queued && first && <span className={cn("size-3 shrink-0 rounded-full border border-r-transparent", !reduced && "motion-safe:animate-[forge-action-spin_900ms_linear_infinite]")}/>}
      {queued && !first && task.tools && <span aria-hidden className="flex shrink-0 gap-1">{task.tools}</span>}
      <span className="min-w-0"><span title={task.name} className={cn("block truncate",labelTracking(task.name),!queued && "text-[13px] font-medium leading-5 text-fg-black")}>{task.name}</span>
        {!queued && <span className="mt-0.5 flex items-center gap-1.5 text-fg-grey-600 tabular-nums">{task.tools && <span aria-hidden className="flex gap-1 text-fg-grey-900">{task.tools}</span>}~{task.minutes} {t("分钟","min")}</span>}</span>
    </button>;
  return <section ref={board} data-motion={motion ?? "auto"} className={cn("@container relative w-full min-w-0 rounded-[10px] bg-background text-xs leading-4 text-fg-grey-700 shadow-sm ring-1 ring-fg-grey-200",className)}>
    <header className="flex min-h-[55.1px] flex-wrap items-center gap-2.5 border-b border-fg-grey-100 py-2 pr-3 pl-4">
      <StarsLinear size={16} className="text-foreground"/><strong className={cn("text-[13px] leading-5 font-medium text-fg-black",labelTracking(t("任务委派","Delegate")))}>{t("任务委派","Delegate")}</strong>
      <span className="hidden min-w-0 flex-1 truncate text-fg-grey-600 @[440px]:block">{auto ? t("优先分给最早空闲的助手","Assign to the first available agent") : active ? t("方向键选择，回车分派，Esc 取消","Arrows to choose, Enter to assign, Esc to cancel") : t("将任务拖到助手上","Drag a task onto an agent")}</span>
      <button type="button" role="switch" aria-checked={auto} onClick={() => { reset(); toggle(!auto); }}
        className={cn("ml-auto flex cursor-pointer items-center gap-2 rounded-md px-1 py-1.5 font-medium hover:bg-fg-grey-100", labelTracking(t("自动分派", "Auto")),auto && "text-fg-black",!reduced && "transition-colors duration-200")}>
        {t("自动分派", "Auto")}
        <span className={cn("flex w-7 rounded-full p-0.5",auto ? "bg-foreground" : "bg-fg-grey-300",!reduced && "transition-colors duration-[220ms]")}><span className={cn("size-3 rounded-full bg-background shadow-sm", auto && "translate-x-3", !reduced && "transition-transform duration-[240ms]")}/></span>
      </button>
      {actions}
    </header>
    <p className="sr-only" id={hint}>{t("点选或拖动任务。按数字直接指派，或用方向键选择助手，回车确认，Esc 取消。","Click or drag. Assign by number or choose with arrows, Enter to confirm, Escape to cancel.")}</p>
    <p className="sr-only" role="status">{auto && !pending.length ? t("自动分派完成", "Automatic assignment complete") : announcement}</p>
    <div className="grid gap-[12.6px] p-[12.6px] @[560px]:grid-cols-[minmax(0,235fr)_minmax(0,483fr)]">
      <section aria-label={t("待分派","Unassigned")} className={cn("min-w-0 rounded-[10px] bg-fg-grey-100/80 px-[6.3px] pt-[10.5px] pb-[6.3px]", !reduced && "transition-colors duration-200",active && "bg-fg-grey-100")}>
        <p className="flex h-[16.8px] items-center gap-1.5 px-1.5 text-fg-grey-600"><span className={labelTracking(t("待分派","Unassigned"))}>{t("待分派","Unassigned")}</span><span className="min-w-4 rounded bg-background px-1 text-center text-[11px] font-medium text-fg-grey-700 tabular-nums shadow-sm">{pending.length}</span></p>
        <div className="mt-[8.4px] grid gap-[4.2px]">{pending.length ? pending.map(task => taskButton(task)) : <p className="px-2.5 py-2">{t("任务已全部分派","Everything is handed out")}</p>}</div>
      </section>
      <section aria-label={t("助手","Agents")} className="min-w-0">
        <p className="flex h-[27.3px] items-start justify-between px-1 pt-0.5 text-fg-grey-600"><span className={labelTracking(t("助手","Agents"))}>{t("助手","Agents")}</span><span key={spend} className={cn("tabular-nums",enter)}>{t("队列费用","Queue cost")} · ${spend}</span></p>
        {queues.map((a,i) => {
          const preview = active && a.id !== active.agentId;
          return <div key={a.id} data-owner={a.id} className={cn("relative mt-[4.2px] min-h-[60.9px] first-of-type:mt-0 rounded-lg p-[8.4px]",!reduced && "transition-[background-color,box-shadow] duration-[180ms]",active && "hover:bg-fg-grey-100 focus-within:bg-fg-grey-100",over===a.id && "bg-fg-grey-100 ring-1 ring-foreground")}>
            <button data-delegate-agent={i} type="button" onKeyDown={event => keys(event,active,i)} aria-disabled={!active}
              onClick={() => assign(a.id)} className={cn("flex w-full items-start gap-[10.5px] text-left focus-visible:outline-accent",active && "cursor-pointer")}>
              <span aria-hidden className="grid size-[29.4px] shrink-0 place-items-center rounded-[7px] text-fg-black shadow-sm ring-1 ring-fg-grey-200">{a.icon ?? <StarsLinear size={16}/>}</span>
              <span className="min-w-0 flex-1 wrap-anywhere"><span className="block text-[13px] font-medium leading-5 text-fg-black"><span className={labelTracking(a.name)}>{a.name}</span> {active && i<9 && <kbd className="rounded bg-fg-grey-100 px-1 text-[11px]">{i+1}</kbd>}</span>
                <span className="mt-0.5 block text-xs leading-4 text-fg-grey-700">{a.model} <span className="ml-1 inline-block text-fg-grey-600 tabular-nums">${a.perMinute.toFixed(2)}/min</span></span></span>
              {preview ? <span key={active.id} className={cn("flex max-w-[45%] flex-wrap justify-end gap-x-2 gap-y-0.5 text-right text-[11px] font-medium leading-5 text-fg-black tabular-nums",enter)}>
                  <span>+${(remaining(active)*a.perMinute).toFixed(2)}</span>
                  <span className="rounded-[5px] bg-fg-grey-100 px-1.5">+{remaining(active)} min → {clock(startMinute+a.minutes+remaining(active))}</span>
                </span>
                : <span key={a.minutes} className={cn("rounded-[5px] px-[7px] text-[11px] font-medium leading-[21px] tabular-nums",enter, a.minutes ? "bg-fg-grey-100" : "bg-fg-green-50 text-fg-green-700")}>{a.minutes ? t("忙至 ","Busy until ")+clock(startMinute+a.minutes) : t("空闲","Free")}</span>}
            </button>
            <ul aria-label={a.name} className="flex flex-wrap gap-[4.2px] pl-[39.9px] [&:not(:empty)]:mt-1.5">
              {a.jobs.map((job,j) => <li key={job.id} className="flex min-w-0">{taskButton(job,true,j===0)}</li>)}
            </ul>
          </div>;
        })}
      </section>
    </div>
    {drag && active && <div aria-hidden="true" className="pointer-events-none fixed z-50 max-w-52 truncate rounded-lg bg-background p-3 text-fg-black shadow-lg ring-1 ring-accent" style={{left:drag.x,top:drag.y,transform:reduced ? "translate(-50%,-50%)" : "translate(-50%,-50%) rotate(-3deg)"}}>{active.name}</div>}
  </section>;
}

"use client";

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AltArrowRightLinear, ArrowRightLinear, CloseCircleLinear, PlayBoldDuotone, RefreshLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import { Popover } from "../popover";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type HandoffRelayProps = {
  title: string;
  agents: { id: string; name: string; role: string; mark: string; model?: string; activity?: string; tools?: ReactNode }[];
  /** Ordered events, each with the cumulative elapsed time and cost. */
  events: { agentId: string; label: string; seconds: number; cost: number; icon?: ReactNode; note?: string }[];
  /** Fixed step duration in milliseconds. Autoplay otherwise uses recorded timestamps. */
  intervalMs?: number;
  /** Start playback on mount unless the viewer requests reduced motion. */
  autoPlay?: boolean;
  /** Optional completion label, e.g. "Approved". */
  result?: string;
  /** Replay after five seconds in autoplay mode. */
  loop?: boolean;
  /** Inert thumbnail at a recorded second, without any playback timers. */
  previewAt?: number;
  locale?: AgentLocale;
  className?: string;
};

const colors = ["bg-fg-black", "bg-fg-violet-700", "bg-fg-yellow-700", "bg-fg-green-700"];
const money = (cost: number) => cost > 0 && cost < 0.01 ? "<$0.01" : "$" + cost.toFixed(2);
const seconds = (value: number) => value.toFixed(1) + "s";

function Mark({ mark, index, waiting, pulse, small }: { mark: string; index: number; waiting?: boolean; pulse?: boolean; small?: boolean }) {
  return <span aria-hidden="true" className={cn("grid shrink-0 grid-cols-3 grid-rows-3 p-px", small ? "size-3 gap-px" : "size-4 gap-[1.5px]")}>
    {Array.from({ length: 9 }, (_, i) => <span key={i} style={{animationDelay: (i % 3 + Math.floor(i / 3)) * 120 + "ms"}}
      className={cn("rounded-[0.8px] motion-safe:transition-colors", mark[i] !== "1" ? "bg-transparent" : waiting ? "bg-fg-grey-300" : colors[index % colors.length],
        pulse && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite_reverse]")} />)}
  </span>;
}

function RelaySpark() {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const light = ref.current;
    if (!light?.animate) return;
    const burst = light.animate([
      { left: "-20px", opacity: 0 }, { offset: .12, opacity: 1 }, { offset: .8, opacity: 1 }, { left: "100%", opacity: 0 },
    ], { duration: 700, easing: "cubic-bezier(.32,.72,.24,1)" });
    const shimmer = light.animate([
      { left: "-20px", opacity: 0 }, { offset: .04, opacity: 1 }, { offset: .24, opacity: 1 },
      { left: "100%", offset: .3, opacity: 0 }, { left: "100%", opacity: 0 },
    ], { duration: 3400, delay: 900, iterations: Infinity });
    return () => { burst.cancel(); shimmer.cancel(); };
  }, []);
  return <span ref={ref} className="pointer-events-none absolute inset-y-0 w-5 bg-linear-to-r from-transparent via-fg-black to-transparent opacity-0"/>;
}

export function HandoffRelay({ title, agents, events, intervalMs, autoPlay = false, previewAt, result, loop = false, locale = "zh", className }: HandoffRelayProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion();
  const [focusId, focusAgent] = useState<string>();
  const [playing, play] = useState<boolean>();
  const [cursor, setCursor] = useState(0);
  const [revision, reschedule] = useState(0);
  const [offset, setOffset] = useState(0);
  const resume = useRef(0);
  const seek = (position: number) => {
    resume.current = 0;
    setCursor(position);
    reschedule(n => n + 1);
    setOffset(0);
  };
  const log = useRef<HTMLOListElement>(null);
  const lane = useRef<HTMLDivElement>(null);
  const available = agents.filter(agent => events.some(event => event.agentId === agent.id));
  const tabStop = available.find(agent => agent.id === focusId) ?? available[0];
  const end = Math.max(0, events.length - 1);
  const preview = previewAt !== undefined;
  const next = preview ? events.findIndex(event => event.seconds > previewAt) : -1;
  const index = preview ? (next === -1 ? end : Math.max(0, next - 1)) : Math.min(cursor, end);
  const current = events[index];
  const running = !preview && (playing ?? (autoPlay && !reduced)) && index < end;
  const timestamp = current?.seconds ?? 0;
  const delta = (events[index + 1]?.seconds ?? timestamp) - timestamp;
  const delay = Math.max(100, intervalMs ?? (autoPlay ? delta * 1000 : 1400));
  const elapsed = preview ? Math.min(events[end]?.seconds ?? 0, Math.max(timestamp, previewAt))
    : timestamp + Math.max(0, delta) * Math.min(offset / delay, 1);
  useEffect(() => {
    if (!running) return;
    const started = Date.now() - resume.current;
    let handle: ReturnType<typeof setTimeout>;
    const tick = () => {
      const progress = Date.now() - started;
      if (progress >= delay) {
        seek(index + 1);
        return;
      }
      resume.current = progress;
      setOffset(progress);
      handle = setTimeout(tick, Math.min(100, delay - progress));
    };
    handle = setTimeout(tick, Math.min(100, delay - resume.current));
    return () => clearTimeout(handle);
  }, [running, index, delay, revision]);
  useLayoutEffect(() => {
    const list = log.current;
    if (!list) return;
    const smooth = running && !reduced && index > 0 && document.visibilityState === "visible";
    if (smooth && list.scrollTo) list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    else list.scrollTop = list.scrollHeight;
  }, [index, running, reduced]);

  const history = events.slice(0, index + 1);
  const activeIndex = agents.findIndex(a => a.id === current?.agentId);
  const name = (id: string) => agents.find(a => a.id === id)?.name ?? id;
  const complete = !!current && index === end;
  useEffect(() => {
    if (!loop || !autoPlay || !complete || preview || reduced || playing === false || !end) return;
    const timer = setTimeout(() => seek(0), 5000);
    return () => clearTimeout(timer);
  }, [loop, autoPlay, complete, preview, reduced, playing, end]);
  const handoffs = history.filter((event,i) => i > 0 && event.agentId !== history[i - 1].agentId).length;
  const activeId = complete ? undefined : current?.agentId;
  useLayoutEffect(() => {
    if (!activeId || reduced || preview) return;
    const node = lane.current?.querySelector<HTMLElement>('[aria-current="step"] [data-link-node]');
    if (!node?.animate) return;
    const easing = "cubic-bezier(.32,.72,.24,1)";
    const take = node.animate([
      { transform: "scale(1)", easing }, { transform: "scale(1.12)", offset: .45, easing }, { transform: "scale(1)" },
    ], { duration: 520 });
    return () => take.cancel();
  }, [activeId, reduced, preview]);
  const activity = agents[activeIndex]?.activity ?? current?.label;
  const showingPlayback = running || (preview && !complete);
  const control = "inline-flex cursor-pointer disabled:cursor-default h-7 min-w-7 shrink-0 items-center justify-center gap-1.5 rounded-md text-[13px] font-medium hover:bg-fg-grey-100 focus-visible:outline-accent disabled:opacity-40 motion-safe:transition-colors duration-[160ms]";
  return (
    <section data-handoff-relay="" data-motion={preview ? "none" : undefined} inert={preview || undefined} className={cn("forge-surface-card mx-auto w-full max-w-[400px] min-w-0 rounded-xl bg-background text-[13px] leading-5 text-fg-black shadow-sm outline outline-1 outline-fg-grey-200", preview && "[&_*]:animate-none! [&_*]:transition-none!", className)}>
      <header className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 px-4 pt-3.5">
        <div className="min-w-0 flex-1">
          <h3 className={cn("text-[13px] leading-[18px] font-medium", labelTracking(t("交接回放", "Handoff Relay")))}>{t("交接回放", "Handoff Relay")}</h3>
          <p className="mt-0.5 truncate text-xs leading-[18px] text-fg-grey-700" title={title}>{title}</p>
        </div>
        <div className="flex gap-2.5 pt-0.5 text-xs text-fg-grey-700 tabular-nums">
          <span>{seconds(elapsed)}</span><span>{money(current?.cost ?? 0)}</span>
        </div>
      </header>
      <div className="overflow-x-auto px-2 pt-[30px] pb-[26px] shadow-[inset_0_-1px_var(--fg-grey-200)]">
        <div ref={lane} role="group" aria-label={t("助手，方向键切换，回车查看详情","Agents – arrows move, Enter opens details")}
          className="relative grid auto-cols-fr grid-flow-col" style={{ minWidth: agents.length * 4 + "rem" }}
          onKeyDown={event => {
            if (!event.currentTarget.contains(event.target as Node)) return;
            const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
            const at = buttons.indexOf(event.target as HTMLButtonElement);
            if (at < 0) return;
            const destination = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
              event.key === "ArrowRight" ? (at + 1) % buttons.length :
              event.key === "ArrowLeft" ? (at + buttons.length - 1) % buttons.length : undefined;
            if (destination === undefined) return;
            event.preventDefault();
            buttons[destination].focus();
          }}>
          {agents.map((agent, position) => {
            const first = events.findIndex(e => e.agentId === agent.id);
            const steps = history.filter(e => e.agentId === agent.id);
            const actions = history.filter((e,i) => e.agentId === agent.id && history[i - 1]?.agentId === agent.id);
            const total = events.filter(e => e.agentId === agent.id).length;
            const active = position === activeIndex && index < end;
            const status = active ? t("进行中", "Working") : steps.length ? t("已完成", "Done") : t("等待中", "Waiting");
            const start = events[first];
            const previous = events[first - 1];
            const next = history.find((e, i) => i > first && e.agentId !== agent.id);
            const cost = history.reduce((sum, e, i) => e.agentId === agent.id ? sum + e.cost - (history[i - 1]?.cost ?? 0) : sum, 0);
            const held = history.reduce((sum, e, i) => e.agentId === agent.id ? sum + (history[i + 1]?.seconds ?? elapsed) - e.seconds : sum, 0);
            return (
              <Popover key={agent.id} width="264px" className="gap-2.5 rounded-[10px] p-2.5 text-xs leading-[18px]" trigger={
                <button type="button" disabled={!total} tabIndex={agent === tabStop ? 0 : -1} onFocus={() => focusAgent(agent.id)} aria-current={active ? "step" : undefined}
                  aria-label={[agent.name, agent.role, agent.model, status].filter(Boolean).join(" · ")}
                  className={cn("relative flex min-w-0 cursor-pointer flex-col items-center rounded-[7px] disabled:cursor-default px-0.5 text-center text-xs focus-visible:outline-accent motion-safe:transition-opacity duration-[320ms] hover:opacity-100 aria-expanded:opacity-100", !steps.length && "opacity-45")}>
                  {position > 0 && <span aria-hidden="true" className="pointer-events-none absolute top-[18.25px] right-[calc(50%+25px)] h-[1.5px] w-[calc(100%-50px)] overflow-hidden rounded-sm bg-fg-grey-300">
                    {!!steps.length && <span className="block size-full origin-left rounded-sm bg-fg-black/50 motion-safe:animate-[forge-meter-fill_700ms_cubic-bezier(.32,.72,.24,1)]"/>}
                    {running && active && !reduced && <RelaySpark/>}
                  </span>}
                  <span data-link-node={agent.id} className={cn("relative mb-1.5 grid size-[38px] place-items-center rounded-[9px] bg-background ring-1 ring-fg-grey-200 motion-safe:transition-shadow duration-[420ms]", active && "shadow-sm")}>
                    <Mark mark={agent.mark} index={position} waiting={!steps.length} pulse={running && active && !reduced} />
                  </span>
                  <span className={cn("max-w-full truncate", labelTracking(agent.name), active && running && !reduced && "forge-text-shimmer [animation-duration:1100ms]!")}>{agent.name}</span>
                  <span className={cn("mt-0.5 max-w-full truncate leading-[18px] text-fg-grey-700", labelTracking(agent.role))}>{agent.role}</span>
                </button>
              }>
                {close => <>
                  <div className="flex items-center gap-2">
                    <span className={cn("rounded-[5px] px-1.5", labelTracking(status), active ? "bg-fg-grey-100 text-fg-black" : steps.length ? "bg-fg-green-50 text-fg-green-800" : "bg-fg-grey-100 text-fg-grey-800")}>{status}</span>
                    <span className="text-fg-grey-700">{t("助手 ", "Agent ")}{position + 1} / {agents.length}</span>
                    <button type="button" aria-label={t("关闭", "Close")} className="ml-auto grid size-6 cursor-pointer place-items-center rounded-md text-fg-grey-700 hover:bg-fg-grey-100 focus-visible:outline-accent" onClick={close}><CloseCircleLinear size={14} /></button>
                  </div>
                  <div className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-lg ring-1 ring-fg-grey-200"><Mark mark={agent.mark} index={position} /></span>
                    <div className="min-w-0 wrap-anywhere"><strong className={cn("font-medium", labelTracking(agent.name))}>{agent.name}</strong><p className="mt-0.5 text-fg-grey-700">{[agent.role, agent.model].filter(Boolean).join(" · ")}</p></div>
                    {agent.tools && <span aria-hidden="true" className="ml-auto flex -space-x-1">{agent.tools}</span>}
                  </div>
                  {steps.length > 0 && <div className="space-y-1 border-t border-fg-grey-200 pt-2 wrap-anywhere">
                    {previous && <p className="text-fg-grey-700">{t("来自", "From")} <span className="text-fg-black">{name(previous.agentId)}</span> · {start.label}</p>}
                    {!next && (!previous || steps.length > 1) && <p>{steps[steps.length - 1].label}</p>}
                    {next && <p className="text-fg-grey-700">{t("交给", "To")} <span className="text-fg-black">{name(next.agentId)}</span> · {next.label}</p>}
                  </div>}
                  <dl className="grid grid-cols-3 border-t border-fg-grey-200 pt-2 tabular-nums">
                    {[[t("耗时", "Held it"), seconds(held)], [t("步骤", "Steps"), actions.length], [t("费用", "Cost"), money(cost)]].map(([label, value]) =>
                      <div key={label}><dt className={cn("text-[11px] leading-4 text-fg-grey-700", labelTracking(label))}>{label}</dt><dd className="font-medium">{steps.length ? value : "–"}</dd></div>)}
                  </dl>
                  {start && <button type="button" className={cn(control, "border border-fg-grey-200")} onClick={() => { play(running || (complete && autoPlay && !reduced && playing !== false)); seek(first); close(); }}>
                    <ArrowRightLinear size={14} />{t("跳转到", "Jump to")} {seconds(start.seconds)}
                  </button>}
                </>}
              </Popover>
            );
          })}
        </div>
      </div>
      <ol ref={log} aria-label={t("交接记录", "Handoff log")} tabIndex={preview ? -1 : 0} className="my-2 h-40 overflow-y-auto overscroll-contain focus-visible:-outline-offset-2 focus-visible:outline-accent [scrollbar-width:thin]">
        {history.map((event, i) => {
          const from = history[i - 1]?.agentId;
          const handoff = from && from !== event.agentId;
          const position = agents.findIndex(a => a.id === event.agentId);
          return <li key={i} aria-current={index === i ? "step" : undefined}
            className={cn("flex min-h-8 items-center gap-2.5 px-4 motion-safe:animate-[forge-change-in_220ms_cubic-bezier(.32,.72,.24,1)]", i > 0 && !handoff && i !== end && "text-fg-grey-700")}>
            <span aria-hidden="true" className="grid size-5 shrink-0 place-items-center rounded-md bg-background shadow-sm ring-1 ring-fg-grey-100">
              {event.icon ?? (position >= 0 && <Mark small mark={agents[position].mark} index={position} waiting={!handoff} />)}
            </span>
            <span className="min-w-0 flex-1 text-[13px] leading-5 wrap-anywhere">{handoff && <strong className="font-medium">{name(from)} → {name(event.agentId)} </strong>}{event.label}{event.note && <span className="text-xs leading-[18px] text-fg-grey-700"> {event.note}</span>}</span>
            <span className="w-[34px] shrink-0 text-right text-xs text-fg-grey-700 tabular-nums">{seconds(event.seconds)}</span>
          </li>;
        })}
      </ol>
      <footer className="flex min-h-11 items-center gap-1 border-t border-fg-grey-200 pr-2 pl-4">
        <div role="status" className="mr-auto min-w-0 pr-1">
          <div key={complete ? "done" : current?.agentId} className="flex items-center gap-2 motion-safe:animate-[forge-change-in_220ms_cubic-bezier(.32,.72,.24,1)]">
            {!complete && activeIndex >= 0 && <Mark small mark={agents[activeIndex].mark} index={activeIndex} pulse={running && !reduced} />}
            <span className="truncate text-fg-grey-700" title={activity}>
              {complete ? <><strong className="inline-block rounded bg-fg-green-600/10 px-1.5 text-xs font-medium text-fg-green-700 motion-safe:animate-[forge-rule-result_260ms_ease-out]">{result ?? t("已完成","Completed")}</strong> {seconds(elapsed)} · {handoffs} {t("次交接","handoffs")}</>
                : current ? <><span className={cn("text-fg-black", labelTracking(name(current.agentId)))}>{name(current.agentId)}</span> · {activity}</> : t("暂无记录", "No events")}
            </span>
          </div>
          <span className="sr-only">{history.length} / {events.length}</span>
        </div>
        <button type="button" className={cn(control,"text-fg-grey-700",complete && "sr-only focus:not-sr-only")} title={t("重置", "Reset")} onClick={() => { play(running); seek(0); }}><RefreshLinear size={16} /><span className="sr-only">{t("重置", "Reset")}</span></button>
        {!showingPlayback && !complete && <button type="button" className={control} title={t("下一步", "Next")} disabled={!end} onClick={() => seek(index + 1)}><AltArrowRightLinear size={16} /><span className="sr-only">{t("下一步", "Next")}</span></button>}
        <button type="button" className={cn(control, "pr-2.5 pl-1.5 shadow-sm ring-1 ring-fg-grey-200", labelTracking(t("播放", "Play")))} disabled={!end} onClick={() => {
          if (complete) seek(0);
          play(!running);
        }}>{showingPlayback ? <svg aria-hidden width="16" height="16" fill="currentColor"><rect x="4" y="3" width="3" height="10" rx="1"/><rect x="9" y="3" width="3" height="10" rx="1"/></svg> : complete ? <RefreshLinear size={16} /> : <PlayBoldDuotone size={16} />}
          {showingPlayback ? t("暂停", "Pause") : complete ? t("重播", "Replay") : t("播放", "Play")}
        </button>
      </footer>
    </section>
  );
}

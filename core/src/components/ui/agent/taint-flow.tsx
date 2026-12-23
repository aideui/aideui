"use client";

import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { useId, useState, type ReactNode } from "react";
import { ShieldCheckBold } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type FlowMessage = {
  id: string;
  from: string;
  to: string;
  label: string;
  detail: ReactNode;
  untrusted?: boolean;
  blocked?: boolean;
  /** Set to false for an isolated endpoint that cannot carry taint into its response. */
  propagate?: boolean;
};
export type TaintFlowProps = {
  title: ReactNode;
  actors: string[];
  /** Actor presentation only. Message flags determine propagation. */
  actorMeta?: Record<string, { icon?: ReactNode; external?: boolean }>;
  messages: FlowMessage[];
  locale?: AgentLocale;
  className?: string;
};

const ease = [0.32, 0.72, 0.24, 1] as const;

function ParticipantIcon({ external, index }: { external?: boolean; index: number }) {
  if (external) return <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" fill="none">
    <circle cx="8" cy="8" r="5.5" /><ellipse cx="8" cy="8" rx="2.5" ry="5.5" /><path d="M2.5 8h11" />
  </svg>;
  const marks = ["111111111", "010111101", "111010101"];
  return <span className="grid size-4 grid-cols-3 gap-[1.5px] p-px">
    {Array.from(marks[index % marks.length], (bit, i) => <i key={i} className={cn("rounded-[0.5px]", bit === "1" && "bg-current")} />)}
  </span>;
}

export function TaintFlow({ title, actors, actorMeta, messages, locale = "zh", className }: TaintFlowProps) {
  const [open, expand] = useState<string>();
  const prefix = useId();
  const reduced = useReducedMotion();
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const touched = new Map<string, number>();
  const events = messages.map((message, i) => {
    if (message.untrusted && !touched.has(message.from)) touched.set(message.from, i + 1);
    const danger = touched.has(message.from);
    if (danger && !message.blocked && message.propagate !== false && !touched.has(message.to)) {
      touched.set(message.to, i + 1);
    }
    return { ...message, danger };
  });
  // Match a request to the next return from its recipient, independent of the lane order.
  const pending = new Map<string, number>();
  const spans = new Map<number, number>();
  events.forEach(({ from, to, blocked }, i) => {
    if (blocked) return;
    const request = pending.get(from);
    if (request !== undefined && events[request].from === to) {
      spans.set(request, i - request);
      pending.delete(from);
    } else if (from !== to && !pending.has(to)) {
      pending.set(to, i);
    }
  });
  pending.forEach(i => spans.set(i, events.length - 1 - i + 0.5));
  const first = events.findIndex(event => event.danger) + 1;
  const blockedCount = events.filter(event => event.blocked).length;
  const taint = (step: number) => locale === "zh" ? `第 ${step} 步起存在风险` : `Tainted from step ${step}`;
  const width = 100 / Math.max(1, actors.length);
  const lanes = Array.from(spans, ([start, length]) => ({ start, end: start + length, actor: events[start].to }));
  return (
    <section aria-labelledby={prefix + "-title"} className={cn("@container w-full min-w-0 max-w-[830px] text-[13px] leading-5 text-fg-black", className)}>
      <header className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <div id={prefix + "-title"} className={cn("min-w-0 leading-6 font-medium wrap-anywhere", labelTracking(title))}>{title}</div>
        <output className="flex flex-wrap items-center gap-2 text-xs leading-5 font-medium">
          {first ? <span className="flex items-center gap-1.5 rounded-md bg-fg-red-50 px-[7px] text-fg-red motion-safe:animate-[forge-stream-in_300ms_ease]">
            <span aria-hidden className="size-1.5 rounded-full bg-current motion-safe:animate-[forge-pulse-dot_1600ms_ease-in-out_infinite]" />{taint(first)}
          </span> :
            !blockedCount && <span className="rounded-md bg-fg-grey-100 px-[7px] text-fg-grey-700">{text("安全", "Clean")}</span>}
          {blockedCount > 0 && <span className="flex items-center gap-1 text-fg-red">
            <ShieldCheckBold size={14} />{locale === "zh" ? `已拦截 ${blockedCount} 次` : `${blockedCount} blocked`}
          </span>}
        </output>
      </header>
      <div className="relative -mx-2 overflow-x-auto px-2 py-1.5">
        <div className="pl-7" style={{ minWidth: actors.length * 133 + 28 }}>
          <ul aria-label={text("参与者", "Participants")} className="flex">
            {actors.map((actor, index) => {
              const step = touched.get(actor);
              const meta = actorMeta?.[actor];
              return (
                <li key={actor} className="flex min-w-0 flex-1 justify-center px-1">
                  <span title={actor} className={cn("flex h-7 min-w-0 items-center gap-1.5 rounded-[7px] pr-2 pl-1.5 font-medium motion-safe:transition-colors motion-safe:duration-300",
                    meta?.external ? "bg-fg-red-50 text-fg-red" : "bg-background shadow-sm ring-1 ring-inset ring-fg-grey-200", step !== undefined && "text-fg-red")}>
                    <span aria-hidden className="shrink-0">{meta?.icon ?? <ParticipantIcon external={meta?.external} index={index} />}</span>
                    <span dir="auto" className={cn("truncate", labelTracking(actor))}>{actor}</span>
                    {meta?.external && <span className="sr-only">{text("，外部来源", ", external source")}</span>}
                    {step && <span className="sr-only">{taint(step)}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="relative pt-2.5">
            <div aria-hidden className="pointer-events-none absolute inset-0 flex justify-around">
              {actors.map(actor => <motion.span key={actor} className="w-px border-l border-dashed border-fg-grey-300"
                initial={reduced ? false : { clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 0% 0)" }} transition={{ duration: reduced ? 0 : 0.5, ease }} />)}
            </div>
            <ol aria-label={text("消息", "Messages")} className="pb-2">
              {events.map(({ id, label, from, to, detail, danger, blocked }, i) => {
                const a = actors.indexOf(from);
                const b = actors.indexOf(to);
                if (a < 0 || b < 0) return null;
                const visible = open === id;
                const forward = a <= b;
                const detailId = prefix + "-detail-" + i;
                const state = blocked ? text("已拦截", "Blocked") : danger ? text("不可信", "Untrusted") : text("正常", "Clean");
                const center = ((a + b + 1) / 2) * width;
                const risk = danger || blocked;
                return (
                  <li key={id} className="relative motion-safe:starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-300">
                    {actors.map((actor, index) => !actorMeta?.[actor]?.external && (touched.get(actor) ?? Infinity) <= i + 1 &&
                      <span key={actor} aria-hidden className="pointer-events-none absolute top-[29px] -translate-x-1/2 border-l border-dashed border-fg-red/50"
                        style={{ left: (index + 0.5) * width + "%", bottom: i === events.length - 1 ? -8 : -29 }} />)}
                    {/* Split each activation at message boundaries. The segment grows with an open detail. */}
                    {lanes.filter(lane => lane.start <= i && lane.end > i).map(lane => {
                      const red = (touched.get(lane.actor) ?? Infinity) <= i + 1;
                      const pendingReply = lane.end > events.length - 1 && i === events.length - 1;
                      return <span aria-hidden key={lane.start}
                        className={cn("pointer-events-none absolute top-[29px] w-1.5 origin-top -translate-x-1/2 border-x motion-safe:starting:scale-y-0 motion-safe:transition-[scale,background-color] motion-safe:duration-[420ms]",
                          lane.start === i && "rounded-t-[3px] border-t", lane.end === i + 1 && "rounded-b-[3px] border-b",
                          red ? "border-fg-red/40 bg-fg-red-50" : "border-fg-grey-300 bg-fg-grey-100")}
                        style={{ left: (actors.indexOf(lane.actor) + 0.5) * width + "%", bottom: pendingReply ? -8 : -29 }} />;
                    })}
                    <button
                      type="button"
                      aria-expanded={visible}
                      aria-label={from + " → " + to + " · " + label}
                      aria-describedby={prefix + "-step-" + i}
                      aria-controls={visible ? detailId : undefined}
                      onKeyDown={event => {
                        if (event.key === "Escape" && visible) { event.preventDefault(); expand(undefined); }
                      }}
                      onClick={() => expand(visible ? undefined : id)}
                      className="group relative block h-10 w-full cursor-pointer rounded-md text-left hover:bg-fg-grey-100/50 focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:starting:scale-y-0 motion-safe:origin-top motion-safe:transition-transform motion-safe:duration-[420ms]"
                    >
                      <span id={prefix + "-step-" + i} className={cn("absolute top-5 -left-7 w-[18px] text-center text-xs leading-4 tabular-nums", risk ? "text-fg-red" : "text-fg-grey-700")}>
                        {i + 1}<span className="sr-only"> · {state}</span>
                      </span>
                      <span className={cn("absolute top-1 -translate-x-1/2 truncate rounded-[5px] px-1.5 text-xs leading-[18px] motion-safe:transition-colors motion-safe:duration-[160ms]",
                        risk ? "bg-fg-red-50 text-fg-red" : "bg-fg-grey-100 group-hover:bg-fg-grey-200")}
                        style={{ left: center + "%", maxWidth: Math.min(2 * center, 200 - 2 * center) + "%" }} dir="auto" title={label}>
                        {risk && <span aria-hidden className="mr-1 inline-block size-1.5 rounded-full bg-current align-middle" />}{label}
                      </span>
                      <motion.span aria-hidden className={cn("absolute top-6 h-2.5", risk ? "text-fg-red" : "text-fg-grey-700")}
                        style={{ left: (Math.min(a, b) + (a === b ? 0 : 0.5)) * width + "%", width: Math.max(1, Math.abs(b - a)) * width + "%" }}
                        initial={reduced ? false : { clipPath: forward ? "inset(-8px 100% -8px 0%)" : "inset(-8px 0% -8px 100%)" }}
                        animate={{ clipPath: "inset(-8px 0% -8px 0%)" }} transition={{ duration: reduced ? 0 : 0.52, ease }}>
                        <span className={cn("absolute inset-x-0 top-[4.5px] border-t border-current/60", !forward && "border-dashed", blocked && (forward ? "right-4" : "left-4"))} />
                        {!reduced && <motion.span className="absolute top-[3px] h-1 w-[30px] rounded-sm bg-current"
                          initial={{ opacity: 0 }} animate={{ left: forward ? ["-30px", "calc(100% - 30px)"] : ["100%", "0%"], opacity: [0, 1, 1, 0] }}
                          transition={{ duration: 0.58, ease, opacity: { duration: 0.58, times: [0, 0.25, 0.85, 1] } }} />}
                        {!reduced && !blocked && <motion.span
                          className={cn("pointer-events-none absolute top-0 size-2.5 rounded-full border border-current", forward ? "-right-1" : "-left-1")}
                          initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: [0, 0.6, 0], scale: [0.4, 1, 2.2] }}
                          transition={{ delay: 0.4, duration: 0.6, ease }} />}
                        {blocked ? <motion.span className={cn("absolute -top-1.5 grid size-[22px] place-items-center rounded-[7px] bg-background shadow-xs ring-1 ring-inset ring-fg-red/40", forward ? "right-1" : "left-1")}
                          initial={reduced ? false : { scale: 0.6, opacity: 0 }}
                          animate={reduced ? undefined : { scale: [0.6, 1.18, 1], opacity: [0, 1, 1] }}
                          transition={{ duration: 0.52, times: [0, 0.55, 1], ease }}>
                          <ShieldCheckBold size={14} />
                        </motion.span> : <span className={cn("absolute top-0.5 size-1.5 rotate-45 border-t border-r", forward ? "right-0.5" : "left-0.5 rotate-[-135deg]")} />}
                      </motion.span>
                    </button>
                    {visible && (
                      <div id={detailId} role="status" className="sticky left-2 z-10 w-[min(100%,calc(100cqw-28px))] rounded-lg bg-background p-3 ring-1 ring-inset ring-fg-grey-200 motion-safe:animate-[forge-fade-up_300ms_ease-out]">
                        <strong className={cn("font-medium", risk && "text-fg-red")}>{from} → {to} · {state}</strong>
                        <div className="mt-0.5 text-xs leading-[18px] wrap-anywhere text-fg-grey-700">{detail}</div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

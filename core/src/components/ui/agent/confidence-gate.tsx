"use client";

import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import { LetterLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { percent, Pixels, type RoutingInput } from "./routing-parts";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type ConfidenceGateProps = {
  /** Oldest first. Unknown outcomes do not contribute to accuracy or caught errors. */
  decisions: (RoutingInput & { score: number; correct?: boolean })[];
  agent: { name: string; description: string };
  threshold?: number;
  defaultThreshold?: number;
  min?: number;
  onThresholdChange?: (value: number) => void;
  window?: number;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

export function ConfidenceGate({ decisions, agent, threshold, defaultThreshold = 0.85, min = 0.5, onThresholdChange, window = 80, locale = "zh", motion: preference = "auto", className }: ConfidenceGateProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const [local, setLocal] = useState(defaultThreshold);
  const low = Math.min(0.99, Math.max(0, min));
  const cut = Math.min(1, Math.max(low, threshold ?? local));
  const data = decisions.slice(-Math.max(1, window));
  const current = data.at(-1);
  const auto = data.filter(d => d.score >= cut);
  const known = auto.filter(d => d.correct !== undefined);
  const errors = data.filter(d => d.correct === false);
  const caught = errors.filter(d => d.score < cut).length;
  const reduced = useReducedMotion(preference);
  const bins = Array.from({ length: 10 }, () => [] as typeof data);
  for (const decision of data) {
    const index = Math.floor((decision.score - low) * 10 / (1 - low));
    bins[Math.max(0, Math.min(9, index || 0))].push(decision);
  }
  const rows = Math.max(10, ...bins.map(bin => Math.ceil(bin.length / 3)));
  const pitch = 90 / rows;
  const labels = [t("自动执行", "Automated"), t("人工复核", "Review")];
  const target = current && current.score >= cut ? 0 : 1;
  const ratio = percent(auto.length, data.length);
  const left = (cut - low) * 100 / (1 - low) + "%";
  const stats = [
    [t("自动化率", "Automated"), ratio],
    [t("准确率", "Accuracy"), percent(known.filter(d => d.correct).length, known.length)],
    [t("拦截错误", "Caught"), String(caught)],
  ];
  const signal = target ? "text-fg-red-700" : "text-fg-black";
  return <section data-motion={preference} className={cn("@container mx-auto w-full max-w-[772px] text-[13px] leading-5 text-fg-black", className)}>
    <div className="grid items-center gap-y-4 @min-[740px]:grid-cols-[214.5fr_36px_293.5fr_36px_192fr]">
      <div className={cn(panel, "flex flex-col gap-2")} data-link-node="input">
        <Swap id={current?.id} delay={0} reduced={reduced}>
          <Header icon={current?.icon ?? <LetterLinear size={17} />} title={current?.source ?? "—"} caption={t("刚刚收到", "Just came in")} />
        </Swap>
        <div className={cn(well, "h-24 overflow-hidden px-3 py-2.5 text-xs leading-[18px]")}>
          <Swap id={current?.id} delay={.07} reduced={reduced}>
            <p className={cn("truncate font-medium", labelTracking(current?.title))} title={current?.title}>{current?.title ?? "—"}</p>
          </Swap>
          <Swap id={current?.id} delay={.14} reduced={reduced}>
            <p className="mt-1 line-clamp-3 text-fg-grey-800">{current?.text}</p>
          </Swap>
        </div>
        <div className="flex h-9 items-center gap-2 rounded-lg px-2.5 ring-1 ring-inset ring-fg-grey-200">
          <Pixels busy={!!current && !reduced} />
          <div className="min-w-0 flex-1">
            <Swap id={current?.id} delay={.21} reduced={reduced}>
              <code className="line-clamp-2 text-[11px] leading-[15px] break-all" title={current?.output}>{current?.output}</code>
            </Swap>
          </div>
          <Swap id={current?.id} delay={.28} reduced={reduced}>
            <span className={cn("rounded-[5px] bg-current/5 px-[5px] text-[11px] leading-[18px] tabular-nums", signal)}>{current?.score.toFixed(2) ?? "—"}</span>
          </Swap>
        </div>
      </div>
      <Wires id={current?.id} reduced={reduced} />
      <div className={cn(panel, "flex flex-col gap-2")} data-link-node="gate">
        <Header icon={<Pixels busy={!!current && !reduced} />} title={agent.name} caption={agent.description}>
          <span className={cn(counter, "text-xs leading-[18px]")}>{data.length} {t("条决策", "decisions")}</span>
        </Header>
        <div className={cn(well, "grid gap-1.5 px-3 py-2 text-[11px] leading-4")} dir="ltr">
          <div className="flex flex-wrap justify-between gap-x-1 text-xs leading-[18px]">
            <span className={cn("text-fg-red-700", labelTracking(labels[1]))}>{labels[1]}</span>
            <span className={labelTracking(labels[0])}>{labels[0]}</span>
          </div>
          <div className="relative h-28 rounded has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-foreground">
            <div aria-hidden="true" className="absolute inset-0 flex items-end pt-[22px]">
              {bins.map((bin, i) => <div key={i} className="grid flex-1 grid-cols-3 place-items-center" style={{ gridAutoRows: pitch, rowGap: 0 }}>
                {bin.map(d => <motion.span key={d.id} initial={d === current && !reduced ? { x: 14, opacity: 0 } : false}
                  animate={{ x: 0, opacity: 1 }} transition={{ duration: reduced ? 0 : .42, ease }}
                  style={{ height: pitch * 7 / 9 }} className={cn("w-[80%] max-w-[7px] motion-safe:transition-colors motion-safe:duration-300",
                    d.correct === false ? "bg-fg-red-500" : d.score >= cut ? "bg-fg-black/45" : "bg-fg-red-500/45")} />)}
              </div>)}
            </div>
            <span aria-hidden="true" style={{ left }} className="absolute inset-y-0 w-[1.5px] -translate-x-1/2 bg-foreground" />
            <span aria-hidden="true" style={{ left: "clamp(18px," + left + ",100% - 18px)" }} className="absolute top-0 -translate-x-1/2 rounded-[5px] bg-foreground px-[5px] font-medium leading-[18px] text-background tabular-nums">{cut.toFixed(2)}</span>
            <input type="range" min={low} max="1" step="0.01" value={cut} aria-label={t("自动执行的最低置信度", "Automation threshold")} aria-valuetext={cut.toFixed(2) + " · " + labels[0] + " " + ratio}
              onChange={event => { const next = event.currentTarget.valueAsNumber; setLocal(next); onThresholdChange?.(next); }}
              className="absolute inset-0 m-0 h-full w-full cursor-ew-resize appearance-none rounded bg-transparent opacity-0" />
          </div>
          <div className="flex justify-between text-fg-grey-700 tabular-nums"><span>{low.toFixed(2)}</span><span>{((low + 1) / 2).toFixed(2)}</span><span>1.00</span></div>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {stats.map(([label,value], i) => <div key={label} className="flex min-h-[57.5px] min-w-0 flex-col justify-center gap-0.5 rounded-lg px-1.5 wrap-anywhere ring-1 ring-inset ring-fg-grey-100 @min-[280px]:px-2">
            <span className={cn("text-xs leading-[18px] text-fg-grey-700", labelTracking(label))}>{label}</span>
            <div className="flex flex-wrap items-baseline gap-x-1 text-[15px] font-medium leading-[22px] tabular-nums">
              <GateRoll value={value} reduced={reduced} />{i === 2 && <span className="text-xs font-normal text-fg-grey-700"> / {errors.length}</span>}
            </div>
          </div>)}
        </div>
      </div>
      <Wires id={current?.id} target={target} reduced={reduced} />
      <div className="grid gap-2 @min-[420px]:grid-cols-2 @min-[740px]:grid-cols-1 @min-[740px]:gap-7">
        {labels.map((label, i) => {
          const count = i ? data.length - auto.length : auto.length;
          return <div key={label} data-link-node={"out" + i} data-active={!!current && target === i}
            className={cn(panel, current && target === i && (i ? "@max-[740px]:ring-fg-red-500" : "@max-[740px]:ring-fg-black"))}>
            <Header icon={i ? <Pixels index={2} /> : <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 fill-current"><path d="M9 0 2 9h5l-1 7 8-10H9z" /></svg>}
              title={label} caption={i ? t("客服团队", "Support team") : t("退款、回复或转交", "Refund, reply or route")} tone={i ? "bg-fg-red-500/10" : "bg-fg-black/5"}>
              <motion.span key={count} initial={false} animate={reduced ? undefined : { scale: [1,1.18,1] }} transition={{ duration: .36, times: [0,.4,1], ease }} className={cn(counter, "flex flex-col items-center")}>
                {current && target === i && <span aria-hidden="true" className={cn("text-xs leading-[18px] @min-[740px]:hidden", signal)}>{t("当前", "Now")}</span>}{count}
              </motion.span>
            </Header>
          </div>;
        })}
      </div>
      <span role="status" className="sr-only">{current && [current.title, current.score.toFixed(2), labels[target]].join(" · ")}</span>
    </div>
  </section>;
}

const panel = "min-w-0 rounded-xl bg-background p-1.5 shadow-sm ring-1 ring-fg-black/[0.06]";
const well = "rounded-lg bg-fg-black/[0.03] ring-1 ring-inset ring-fg-black/[0.04]";
const counter = "shrink-0 rounded-[5px] bg-fg-black/5 px-[5px] text-[11px] leading-[18px] text-fg-grey-800 tabular-nums";
const ease = [.32,.72,.24,1] as const;

// Keep one readable value in the DOM. The decorative strips align from the units column.
function GateRoll({ value, reduced }: { value: string; reduced: boolean }) {
  if (reduced) return <span dir="ltr">{value}</span>;
  return <span dir="ltr" className="inline-flex">
    {Array.from(value, (digit, index) => {
      const column = value.length - index;
      if (!/\d/.test(digit)) return <span key={column}>{digit}</span>;
      return <span key={column} className="relative h-[22px] overflow-hidden">
        <span className="opacity-0">{digit}</span>
        <span aria-hidden="true" data-digits={"0\n1\n2\n3\n4\n5\n6\n7\n8\n9"}
          className="pointer-events-none absolute top-0 left-0 whitespace-pre before:content-[attr(data-digits)] motion-safe:transition-transform motion-safe:duration-[520ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]"
          style={{ transform: "translateY(" + (-Number(digit) * 22) + "px)" }} />
      </span>;
    })}
  </span>;
}

function Header({ icon, title, caption, tone, children }: { icon: ReactNode; title: string; caption: string; tone?: string; children?: ReactNode }) {
  return <div className={cn("flex min-h-10 min-w-0 items-center py-0.5", tone ? "gap-1.5 px-1" : "gap-2.5 px-1.5")}>
    <span aria-hidden="true" className={cn("grid size-7 shrink-0 place-items-center rounded-lg", tone ?? "shadow-xs ring-1 ring-fg-grey-100")}>{icon}</span>
    <div className="min-w-0 flex-1 leading-4">
      <div className={cn("wrap-anywhere font-medium", labelTracking(title))}>{title}</div>
      <div className="mt-0.5 text-xs leading-[18px] wrap-anywhere text-fg-grey-700">{caption}</div>
    </div>{children}
  </div>;
}

function Swap({ id, delay, reduced, children }: { id?: string; delay: number; reduced: boolean; children: ReactNode }) {
  if (reduced) return children;
  return <div className="relative"><AnimatePresence initial={false}>
    <motion.div key={id} initial={{ opacity: 0, y: 6, filter: "blur(3px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -6, filter: "blur(3px)", position: "absolute", inset: 0, transition: { duration: .26, delay } }}
      transition={{ duration: .46, delay: delay + .12, ease }}>{children}</motion.div>
  </AnimatePresence></div>;
}

function Wires({ id, target, reduced }: { id?: string; target?: number; reduced: boolean }) {
  const paths = target === undefined ? ["M0 40H36"] : ["M0 40H6Q18 40 18 28V12Q18 0 30 0H36","M0 40H6Q18 40 18 52V68Q18 80 30 80H36"];
  return <svg aria-hidden="true" width="36" height="80" viewBox="0 0 36 80" className="relative hidden overflow-visible @min-[740px]:block">
    {paths.map((d,i) => {
      const active = target === undefined || target === i;
      return <g key={i} className={cn("motion-safe:transition-colors motion-safe:duration-300", active ? i ? "text-fg-red-600" : "text-fg-black" : "text-fg-grey-500")}>
        <path d={d} stroke="currentColor" strokeOpacity=".35" strokeDasharray={active ? undefined : "4 3"} fill="none" />
        {id && active && !reduced && <motion.path key={id} d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none"
          pathLength={1} strokeDasharray=".17 2" initial={{ strokeDashoffset: .17 }} animate={{ strokeDashoffset: -1 }}
          transition={{ duration: .56, delay: target === undefined ? 0 : .56, ease: [.45,0,.25,1] }} />}
        <circle cx={36} cy={target === undefined ? 40 : i * 80} r="3.5" stroke="currentColor" strokeOpacity=".5" className="fill-background" />
      </g>;
    })}
    <circle cx={0} cy={40} r="3.5" className="fill-background stroke-fg-grey-500" />
  </svg>;
}

"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChatRoundLinear } from "../../../icons";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type HandoffAgent = {
  id: string;
  name: string;
  logo?: ReactNode;
  color?: string;
};

export type HandoffRequestProps = {
  customer: string;
  topic?: string;
  icon?: ReactNode;
  ticket?: string | number;
  channel?: string;
  channelIcon?: ReactNode;
  /** Escalation time as a Date or Unix timestamp in milliseconds. */
  waitingSince?: number | Date;
  /** Freeze elapsed time at this Unix timestamp (milliseconds) for static previews. */
  previewAt?: number;
  agents?: HandoffAgent[];
  taken?: boolean;
  defaultTaken?: boolean;
  onTakeOver?: () => void | Promise<void>;
  onHandBack?: () => void | Promise<void>;
  locale?: AgentLocale;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

function Clock({ taken, since, locale, previewAt }: { previewAt?: number; taken: boolean; since?: number | Date; locale: AgentLocale }) {
  const [elapsed, setSeconds] = useState(0);
  const start = since instanceof Date ? since.getTime() : since;
  useEffect(() => {
    if (previewAt !== undefined) return;
    const origin = start !== undefined && Number.isFinite(start) ? start : Date.now();
    const tick = () => setSeconds(Math.max(0, Math.floor((Date.now() - origin) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [start, previewAt]);
  const seconds = previewAt === undefined ? elapsed : Number.isFinite(previewAt) && start !== undefined && Number.isFinite(start)
    ? Math.max(0, Math.floor((previewAt - start) / 1000)) : 0;
  const minutes = Math.floor(seconds / 60);
  const clock = (minutes >= 60 ? Math.floor(minutes / 60) + ":" + pad(minutes % 60) : minutes) + ":" + pad(seconds % 60);
  const label = taken ? pick(locale, "已接管", "With you") : pick(locale, "等待", "Waiting");
  const duration = minutes ? pick(locale, minutes + " 分钟", minutes + (minutes === 1 ? " minute" : " minutes")) : pick(locale, "不足 1 分钟", "less than a minute");
  return <span className="shrink-0 whitespace-nowrap motion-safe:animate-[forge-glass-reveal_260ms_ease]">
    <span aria-hidden>{label} <bdi dir="ltr" className="tabular-nums">{clock}</bdi></span>
    <span className="sr-only">{label}{pick(locale, " ", " for ")}{duration}</span>
  </span>;
}

function PixelMark({ agent }: { agent?: HandoffAgent }) {
  const seed = Array.from(agent?.id ?? "").reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) >>> 0, 0);
  return <span className="grid size-3 grid-cols-3 gap-[1.5px]" style={{ color: agent?.color }}>
    {Array.from({ length: 9 }, (_, i) => (
      <i key={i} className={cn("rounded-[0.5px] bg-current", agent
        ? i % 2 === 1 && !(seed & (1 << i)) && "invisible"
        : "motion-safe:animate-[forge-pulse-dot_600ms_ease-in-out_1]")}
        style={{ animationDelay: (Math.floor(i / 3) + i % 3) * 120 + "ms" }} />
    ))}
  </span>;
}

function Face({ name, muted, children }: { name: string; muted?: boolean; children: ReactNode }) {
  return <span aria-hidden className="group/face relative grid size-6 shrink-0 place-items-center hover:z-10">
    <span className="grid size-6 place-items-center rounded-full bg-background text-fg-black shadow-sm ring-1 ring-fg-grey-200 motion-safe:transition-transform motion-safe:duration-[180ms] motion-safe:group-hover/face:-translate-y-0.5">
      <span className={cn("grid size-[13px] place-items-center motion-safe:transition-opacity motion-safe:duration-[400ms] [&>svg]:size-full [&>img]:size-full", muted && "opacity-40")}>{children}</span>
    </span>
    <span className="pointer-events-none absolute bottom-full left-1/2 mb-1 w-max max-w-32 -translate-x-1/2 translate-y-1 truncate rounded-md bg-foreground px-1.5 py-0.5 text-[11px] leading-4 text-background opacity-0 group-hover/face:translate-y-0 group-hover/face:opacity-100 motion-safe:transition-[opacity,translate] motion-safe:duration-[140ms,180ms]"><bdi>{name}</bdi></span>
  </span>;
}

function RequestCard({
  customer, topic, icon, ticket, channel, channelIcon, waitingSince, previewAt, agents = [],
  taken, defaultTaken = false, onTakeOver, onHandBack, locale = "zh", className,
}: HandoffRequestProps) {
  const titleId = useId();
  const [local, setLocal] = useState(defaultTaken);
  const mine = taken ?? local;
  const [pending, setPending] = useState<"joining" | "leaving" | null>(null);
  const [error, setError] = useState("");
  const locked = useRef(false);
  const [initialTime] = useState(() => Date.now());
  const [owner, setOwner] = useState({ mine, changed: false });
  if (owner.mine !== mine) setOwner({ mine, changed: true });
  const tag = topic ?? pick(locale, "支持", "Support");
  const medium = channel ?? pick(locale, "在线聊天", "Live chat");
  const names = new Intl.ListFormat(locale, { style: "long", type: "conjunction" }).format(agents.map(agent => agent.name));
  const action = mine ? pick(locale, "将" + customer + "交还给智能体", "Hand " + customer + " back to the agents")
    : pick(locale, "接管与" + customer + "的" + medium, "Take over the " + medium.toLowerCase() + " with " + customer);
  const label = pending === "joining" ? pick(locale, "接入中", "Joining") : pending === "leaving" ? pick(locale, "退出中", "Leaving")
    : mine ? pick(locale, "交还", "Hand back") : pick(locale, "接管", "Take over");

  async function changeOwner() {
    if (locked.current) return;
    locked.current = true;
    setError("");
    try {
      const result = mine ? onHandBack?.() : onTakeOver?.();
      if (result) {
        setPending(mine ? "leaving" : "joining");
        await result;
      }
      if (taken === undefined) setLocal(!mine);
    } catch {
      setError(mine ? pick(locale, "交还失败，请重试", "Could not hand back. Try again.") : pick(locale, "接管失败，请重试", "Could not take over. Try again."));
    } finally {
      locked.current = false;
      setPending(null);
    }
  }

  return <div role="group" aria-labelledby={titleId} data-state={pending ?? (mine ? "taken" : "waiting")}
    className={cn("forge-surface-card @container w-full min-w-0 max-w-[360px] rounded-2xl bg-background p-3 shadow-sm text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200", className)}>
    <div className="flex min-h-6 flex-wrap items-center justify-between gap-3">
      <span className="flex h-[22px] min-w-0 max-w-full flex-1 items-center">
        <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-fg-grey-100 ps-1.5 pe-2 text-xs font-medium leading-[22px]">
          <span aria-hidden className="grid size-3.5 shrink-0 place-items-center [&>svg]:size-full">{icon ?? <ChatRoundLinear size={14} />}</span>
          <span dir="auto" className={cn("truncate motion-safe:animate-[forge-glass-reveal_420ms_ease-out_both]", labelTracking(tag))}>{tag}</span>
        </span>
      </span>
      <span className="flex h-6 items-center pe-0.5">
        <span aria-hidden={!mine} className={cn("motion-safe:[transition:width_420ms_cubic-bezier(.32,.72,0,1),scale_420ms_cubic-bezier(.34,1.4,.64,1),opacity_260ms_ease]", mine ? "w-6" : "pointer-events-none w-0 scale-60 opacity-0")}>
          <Face name={pick(locale, "你", "You")}><PixelMark key={String(mine)} /></Face>
        </span>
        {agents.slice(0, 4).map((agent, index) => <span key={agent.id} className={cn(!index && "motion-safe:transition-[margin-inline-start] motion-safe:duration-[420ms] ease-[cubic-bezier(.32,.72,0,1)]", (index > 0 || mine) && "-ms-[5px]")}>
          <Face name={agent.name} muted={mine}>{agent.logo ?? <PixelMark agent={agent} />}</Face>
        </span>)}
        {agents.length > 4 && <span aria-hidden className="ms-1 text-xs text-fg-grey-700">+{agents.length - 4}</span>}
        {names && <span className="sr-only">{pick(locale, "已尝试处理：" + names, "Tried by " + names)}</span>}
      </span>
    </div>
    <h3 id={titleId} dir="auto" className={cn("mt-[18px] truncate text-[15px] font-medium leading-[22px] motion-safe:animate-[forge-glass-reveal_420ms_ease-out_both]", labelTracking(customer))}>{customer}</h3>
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
      <div className="flex min-w-0 flex-auto items-center gap-2.5 text-xs leading-[18px] text-fg-grey-700 @[208px]:flex-1">
        <Clock previewAt={previewAt} key={String(mine)} taken={mine} since={mine ? undefined : waitingSince ?? initialTime} locale={locale} />
        <span className="flex min-w-[13px] items-center gap-[5px] motion-safe:animate-[forge-glass-reveal_420ms_ease-out_60ms_both]">
          <span aria-hidden className="grid size-[13px] shrink-0 place-items-center [&>svg]:size-full">{channelIcon ?? <ChatRoundLinear size={13} />}</span>
          <span dir="auto" className={cn("sr-only @[250px]:not-sr-only @[250px]:truncate", labelTracking(medium))}>{medium}</span>
        </span>
        {ticket != null && <span dir="ltr" className="sr-only shrink-0 whitespace-nowrap tabular-nums motion-safe:animate-[forge-glass-reveal_420ms_ease-out_120ms_both] @[300px]:not-sr-only">
          <span className="sr-only">{pick(locale, "工单 ", "Ticket ")}</span>#{ticket}
        </span>}
      </div>
      <button type="button" aria-label={action} aria-busy={!!pending} disabled={!!pending} onClick={changeOwner}
        className={cn("relative ms-auto grid h-7 w-[92px] shrink-0 place-items-center rounded-lg font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:cursor-wait motion-safe:transition-colors motion-safe:duration-300 pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-2",
          mine ? "bg-background ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50" : "bg-foreground text-background hover:opacity-90")}>
        <span key={label} aria-hidden className={cn("flex items-center gap-1.5 motion-safe:animate-[forge-fade-up_260ms_cubic-bezier(.32,.72,0,1)]", labelTracking(label))}>
          {pending && <span className="size-3.5 rounded-full border-2 border-current border-e-transparent motion-safe:animate-[spin_800ms_linear_infinite]" />}{label}
        </span>
      </button>
    </div>
    <span role="status" aria-live="polite" className={error ? "mt-1 block text-xs leading-[18px] text-fg-red" : "sr-only"}>
      {error || (pending ? label : owner.changed && (mine ? pick(locale, "已接管", "You took over") : pick(locale, "已交还", "Handed back")))}
    </span>
  </div>;
}

/** A conversation awaiting human attention. A different ticket starts a fresh request. */
export function HandoffRequest(props: HandoffRequestProps) {
  return <RequestCard key={JSON.stringify([props.customer, props.ticket])} {...props} />;
}

"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { CheckCircleLinear, InboxBoldDuotone, ChatRoundLinear, ClockCircleLinear, DocumentTextLinear, LetterLinear, UserLinear } from "../../../icons";
import { AnchoredPanel } from "../../../internal/anchored-panel";
import { Modal } from "../modal";
import { cn } from "../../../lib/utils";
import { AgentMark } from "./agent-mark";
import { AgentLinks } from "./agent-links";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type MailroomItem = {
  id: string;
  subject: string;
  sender: string;
  channel: "mail" | "chat" | "ticket";
  status: "inbox" | "reading" | "review" | "assigned";
  teamId?: string;
  reason?: string;
  agent?: string;
  age?: string;
  message?: string;
  /** Set during the brief delivery stage while the item is still on the dispatcher. */
  delivering?: boolean;
};
export type AgentMailroomProps = {
  items: MailroomItem[];
  teams: { id: string; name: string; additionalCount?: number }[];
  controls?: ReactNode;
  onInspectChange?: (open: boolean) => void;
  /** Most recently moved item, used to animate the delivery path. */
  movedId?: string;
  onAssign?: (itemId: string, teamId: string) => void;
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

function MailList({ children, className, label, reduced }: { children: ReactNode; reduced: boolean; className?: string; label?: string }) {
  const ref = useRef<HTMLUListElement>(null);
  const positions = useRef<Map<string,number> | null>(null);
  useLayoutEffect(() => {
    const list = ref.current;
    if (!list) return;
    const previous = positions.current;
    const next = new Map<string,number>();
    for (const child of list.querySelectorAll<HTMLElement>("[data-mail]")) {
      const id = child.dataset.mail!;
      const top = child.offsetTop;
      next.set(id,top);
      if (!previous || reduced || child.closest("[inert]")) continue;
      const previousTop = previous.get(id);
      if (previousTop === top) continue;
      const entering = previousTop === undefined;
      const first = entering
        ? { transform:child.dataset.kind === "team" ? "translateY(-14px) scale(.98)" : "translateY(-6px)", filter:"blur(3px)", opacity:0 }
        : { transform:"translateY("+(previousTop-top)+"px)" };
      child.animate?.([first,{transform:"none",opacity:1,filter:"none"}],{
        duration: entering && child.dataset.kind !== "team" ? 380 : 460, easing:"cubic-bezier(.32,.72,.24,1)",
      });
    }
    positions.current = next;
  });
  return <ul ref={ref} className={className} aria-label={label}
    onScroll={e => e.currentTarget.closest("section")?.toggleAttribute("data-scrolled", e.currentTarget.scrollTop > 1)}>{children}</ul>;
}

function startDelivery(animation: SVGAnimationElement | null) {
  animation?.beginElement?.();
}

export function AgentMailroom({ items, teams, movedId, onAssign, controls, onInspectChange, motion = "auto", locale = "zh", className }: AgentMailroomProps) {
  const reduced = useReducedMotion(motion);
  const [selected, select] = useState<string>();
  const [controlsOpen, toggle] = useState(false);
  function inspect(id?: string) {
    select(id);
    onInspectChange?.(id !== undefined);
  }
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const teamOf = (item: MailroomItem) => teams.find(team => team.id === item.teamId);
  const needsReview = (item: MailroomItem) => item.status === "review" || (item.status === "assigned" && !teamOf(item));
  const inbox = items.filter(i => i.status === "inbox");
  const reading = items.filter(i => i.status === "reading");
  const review = items.filter(needsReview);
  const moved = items.find(i => i.id === movedId);
  const chosen = items.find(i => i.id === selected);
  const target = moved && (moved.delivering ? teamOf(moved) ? "team-" + moved.teamId : "review" :
    needsReview(moved) ? "review" : moved.status === "assigned" ? "team-" + moved.teamId : moved.status);
  const edge = (from: string, to: string, horizontal = false) => {
    const active = target === to;
    return { from, to, horizontal, color: active ? "text-fg-black" : "text-fg-grey-400", revision: active && !reduced ? movedId : undefined, active: active || undefined };
  };
  const edges = [edge("inbox", "reading", true), edge("reading", "review", true), ...teams.map(team => edge("reading", "team-" + team.id))];
  const groups = teams.map(team => ({ ...team, messages: items.filter(i => i.status === "assigned" && i.teamId === team.id).sort((a,b) => Number(b.id === movedId) - Number(a.id === movedId)) }));
  const routed = items.filter(i => i.status === "assigned" || needsReview(i));
  const recent = (moved && routed.includes(moved) ? [moved, ...routed.filter(item => item !== moved)] : routed).slice(0, 2);
  const destination = (item: MailroomItem) => needsReview(item) || !teamOf(item) ? t("你","You") : item.agent ?? teamOf(item)?.name;
  const state = (item: MailroomItem) => item.delivering ? t("正在分派","Delivering") : needsReview(item) ? t("待你判断", "Needs review") : item.status === "reading" ? t("读取中", "Reading") : item.status === "inbox" ? t("等待分派", "Queued") : t("已分派", "Assigned");
  const teamMark = (id?: string) => ["text-fg-violet-600", "text-fg-black", "text-fg-cyan-700"][teams.findIndex(team => team.id === id) % 3] ?? "text-fg-yellow-800";
  function request(item: MailroomItem, kind: "team" | "compact" | "recent" | "active") {
    const Icon = item.channel === "chat" ? ChatRoundLinear : item.channel === "mail" ? LetterLinear : DocumentTextLinear;
    const team = kind === "team";
    const active = kind === "active";
    const history = kind === "recent";
    return <li key={item.id} data-mail={item.id} data-kind={kind}
      className={cn(active && "motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0 motion-safe:starting:blur-[3px] motion-safe:transition-[translate,opacity,filter] motion-safe:duration-[320ms] motion-safe:ease-[cubic-bezier(.32,.72,.24,1)]")}>
      <button type="button" aria-haspopup="dialog" aria-expanded={chosen === item} aria-label={[item.subject, item.sender, state(item)].join(" · ")}
        onClick={() => inspect(item.id)}
        className={cn("flex w-full min-w-0 cursor-pointer gap-2 rounded-[6px] text-left text-xs leading-5 focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[150ms,200ms]",
          team ? "h-[76px] items-start rounded-[10px] bg-background py-[9px] pr-[11px] pl-2.5 shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50 hover:shadow-sm" : active ? "h-[30px] items-center rounded-lg bg-fg-black/[0.055] px-[9px] hover:bg-fg-black/10" : "h-6 items-center px-1 hover:bg-fg-black/5")}>
        {history ? <AgentMark className={teamMark(item.teamId)} /> : <span className={cn("flex shrink-0", item.channel === "mail" ? "text-fg-yellow-700" : item.channel === "ticket" ? "text-fg-grey-700" : "text-fg-green-500")}><Icon size={team ? 15 : 16} /></span>}
        {team ? <span className="min-w-0 flex-1">
          <span title={item.subject} className={cn("block truncate text-[12.5px] leading-[18px] font-medium", labelTracking(item.subject))}>{item.subject}</span>
          <span className="mt-0.5 block truncate leading-4 text-fg-grey-700">{item.sender}</span>
          <span className="mt-1.5 flex items-center gap-1.5 text-[11.5px] leading-4 text-fg-grey-700">
            <AgentMark className={teamMark(item.teamId)} />
            <span className={cn("truncate", labelTracking(item.agent ?? teamOf(item)?.name))}>{item.agent ?? teamOf(item)?.name}</span>
            {item.age && <span className="ml-auto flex shrink-0 items-center gap-1 tabular-nums"><ClockCircleLinear size={11}/>{item.age}</span>}
          </span>
        </span> : <>
          {history && <span className={cn("max-w-[38%] truncate", labelTracking(destination(item)))}>{destination(item)}</span>}
          <span className={cn("min-w-0 flex-1 truncate", history && "text-fg-grey-700", active && !item.delivering && !reduced && "forge-text-shimmer [animation-duration:1100ms]!")}>{item.subject}</span>
          {!history && <span className="max-w-2/5 truncate text-[11.5px] text-fg-grey-700 tabular-nums">{item.delivering ? destination(item) : active ? t("读取中…", "Reading…") : item.age}</span>}
        </>}
      </button>
    </li>;
  }
  function card(id: string, label: string, description: string, messages: MailroomItem[]) {
    const dispatcher = id === "reading";
    const sorting = !!reading.length;
    const indicator = <span className={cn("flex items-center gap-1", locale === "zh" && "tracking-[0.04em]")}>
      {sorting && <span aria-hidden className="size-[11px] rounded-full border border-current border-r-transparent motion-safe:animate-[spin_900ms_linear_infinite]" />}
      {sorting ? t("分派中", "Sorting") : t("空闲", "Idle")}
    </span>;
    const statusClass = "ml-auto min-w-5 shrink-0 rounded bg-fg-black/[0.055] px-1.5 text-center text-[11px] leading-[18px] motion-safe:transition-colors motion-safe:duration-300";
    return <section key={id} aria-label={label} data-link-node={id}
      className={cn("h-36 min-w-0 rounded-[14px] bg-background p-2.5 shadow-sm ring-1 ring-inset ring-fg-grey-200", dispatcher && "@max-[640px]:order-first")}>
      <div className="mb-2.5 flex h-7 items-center gap-[9px]">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg bg-fg-black/5", id === "review" ? "text-fg-yellow-700" : "text-fg-black")}>
          {id === "inbox" ? <InboxBoldDuotone size={16}/> : id === "review" ? <UserLinear size={16}/> : <AgentMark className={cn("size-4", dispatcher && !!reading.length && "motion-safe:animate-[pulse_1200ms_ease-in-out_infinite]")} />}
        </span>
        <div className="min-w-0 leading-[14px]"><h4 className={cn("truncate text-[13px] leading-4 font-medium", labelTracking(label))}>{label}</h4><p title={description} className="truncate text-[11.5px] leading-[14px] text-fg-grey-700">{description}</p></div>
        {dispatcher ? controls ? <AnchoredPanel open={controlsOpen} onOpenChange={toggle} className="flex flex-wrap items-center gap-1 p-1"
          trigger={<button type="button" data-dispatch-control="" title={t("分派控制","Dispatch controls")} className={cn(statusClass,"cursor-pointer hover:bg-fg-black/10 focus-visible:outline-2")}>{indicator}</button>}>{controls}</AnchoredPanel>
          : <span className={statusClass}>{indicator}</span> :
          <span key={messages.length} className={cn(statusClass,"tabular-nums motion-safe:starting:translate-y-1 motion-safe:starting:opacity-0 motion-safe:starting:blur-[3px] motion-safe:transition-[translate,opacity,filter,color,background-color] motion-safe:duration-300",id === "review" && messages.length > 0 && "bg-fg-yellow-500/10 text-fg-yellow-700")}>{messages.length}</span>}
      </div>
      <div className={cn("overflow-y-auto overscroll-contain",dispatcher ? "h-[86px]" : "h-[72px]")}>
        {!messages.length && <p className="flex h-[30px] items-center gap-2 truncate rounded-lg bg-fg-black/[0.055] px-2.5 text-xs text-fg-grey-700"><CheckCircleLinear size={13} />{id === "review" ? t("暂无待处理", "Nothing to review") : dispatcher ? t("等待新消息","Waiting for mail") : t("收件箱已清空", "Inbox zero")}</p>}
        {dispatcher ? <ul aria-label={label}>{messages.map(item => request(item, "active"))}</ul>
          : <MailList reduced={reduced} className="relative" label={label}>{messages.map(item => request(item, "compact"))}</MailList>}
        {dispatcher && <MailList reduced={reduced} className="relative mt-1" label={t("近期分派", "Recent assignments")}>{recent.map(item => request(item, "recent"))}</MailList>}
      </div>
    </section>;
  }
  return <section data-motion={motion} aria-label={t("消息分派", "Mailroom")} className={cn("@container relative mx-auto w-full max-w-[756px] min-w-0 text-sm text-fg-black", motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}>
    <span role="status" className="sr-only">{moved ? moved.subject + " · " + state(moved) + " " + (teamOf(moved)?.name ?? "") : reading[0]?.subject}</span>
    <div className="relative grid grid-cols-1 gap-4 @min-[640px]:gap-11">
      <div className="grid grid-cols-1 gap-3 @min-[640px]:grid-cols-[1fr_1.15fr_1fr] @min-[640px]:gap-8">
        {card("inbox", t("收件箱", "Inbox"), t("邮件、聊天和工单", "Mail, chat and tickets"), inbox)}
        {card("reading", t("分派助手", "Dispatcher"), t("为每条消息选择团队", "Sorts every request"), reading)}
        {card("review", t("待你判断", "Your review"), t("需要你确认的归属", "When it isn’t sure"), review)}
      </div>
      <div className="grid grid-cols-1 gap-4 @min-[640px]:grid-cols-[repeat(var(--columns),minmax(0,1fr))]" style={{ "--columns": Math.max(1, Math.min(teams.length, 3)) } as React.CSSProperties}>
        {groups.map(team => {
          const count = team.messages.length + Math.max(0,team.additionalCount ?? 0);
          return <section key={team.id} aria-label={team.name} data-link-node={"team-" + team.id} className="min-w-0 rounded-[14px] bg-fg-black/[0.045] px-1 pt-1 @min-[640px]:h-[252px] @min-[640px]:[mask-image:linear-gradient(black_65%,transparent)] @min-[640px]:hover:[mask-image:none] @min-[640px]:focus-within:[mask-image:none] @min-[640px]:data-[scrolled]:[mask-image:none]">
            <h4 className="grid h-[30px] grid-cols-[1fr_minmax(0,auto)_1fr] items-center pr-1.5 pl-2 text-[11px] leading-5 font-medium text-fg-grey-700">
              <span className={cn("flex gap-1",teamMark(team.id))}><AgentMark/><AgentMark className="opacity-60"/></span><span title={team.name} className={cn("truncate", labelTracking(team.name))}>{team.name}</span>
              <span key={count} title={team.additionalCount ? t("含历史消息 "+team.additionalCount+" 条","Includes "+team.additionalCount+" older messages") : undefined} className="justify-self-end rounded px-[3px] tabular-nums motion-safe:animate-[forge-heart-pop_420ms_ease-out]">{count}</span>
            </h4>
            <MailList reduced={reduced} className="relative max-h-[218px] space-y-1 overflow-y-auto overscroll-contain pb-1" label={team.name}>
              {team.messages.map(item => request(item, "team"))}
            </MailList>
          </section>;
        })}
      </div>
      {teams.length === 3 ? <svg aria-hidden viewBox="0 0 756 440" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 hidden size-full overflow-visible @min-[640px]:block">
        {["M220 26H252","M504 26H536","M313 144V158Q313 166 305 166H129Q121 166 121 174V188","M378 144V188","M445 144V158Q445 166 453 166H628Q636 166 636 174V188"].map((path,index) => {
          const route = edges[index];
          const [x,y,x2,y2] = [[220,26,252,26],[504,26,536,26],[313,144,121,188],[378,144,378,188],[445,144,636,188]][index];
          return <g key={route.to} stroke="currentColor" strokeWidth="1.4" className={cn("motion-safe:transition-colors motion-safe:duration-300",route.active ? "text-fg-grey-700" : "text-fg-grey-300")}>
            <path d={path} fill="none" />
            {route.active && !reduced && <path key={route.revision} d={path} pathLength="1" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeDasharray=".24 1" strokeDashoffset=".24" className="text-fg-black motion-reduce:hidden">
              <animate attributeName="stroke-dashoffset" from=".24" to="-1" dur="1s" calcMode="spline" keyTimes="0;1" keySplines=".45 0 .55 1" begin="indefinite" ref={startDelivery}/>
            </path>}
            <circle cx={x} cy={y} r="3.25" fill="var(--background)" />
            <circle cx={x2} cy={y2} r="3.25" fill="var(--background)" />
          </g>;
        })}
      </svg> : <AgentLinks edges={teams.length > 3 ? edges.slice(0,2) : edges} elbows ports />}
    </div>
    <Modal motion={motion} open={!!chosen} onOpenChange={open => { if (!open) inspect(); }} locale={locale} title="" ariaLabel={chosen?.subject}
      className="[&_[data-forge-modal-scroll]]:gap-2 [&_[data-forge-modal-scroll]]:p-4">
      {chosen && <div className="@container space-y-4 text-[13px] leading-5 text-fg-black">
        <div className="rounded-xl bg-fg-black/[0.04] p-3">
          <span className="flex items-center gap-1 text-xs text-fg-grey-700"><ClockCircleLinear size={12}/>{chosen.age ?? t("刚刚","Now")}</span>
          <strong className={cn("block py-0.5 text-sm leading-5 font-medium wrap-anywhere", labelTracking(chosen.subject))}>{chosen.subject}</strong>
          {chosen.message && <p className="text-[12px] leading-[18px] text-fg-grey-700 wrap-anywhere">{chosen.message}</p>}
        </div>
        <div className="grid gap-2 @min-[400px]:grid-cols-2">
          <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-4 gap-y-1 [&_dd]:wrap-anywhere [&_dt]:text-fg-grey-700">
            <dt>{t("发件人","From")}</dt><dd>{chosen.sender}</dd>
            <dt>{t("来源","Source")}</dt><dd>{chosen.channel === "mail" ? t("邮件","Mail") : chosen.channel === "chat" ? t("聊天","Chat") : t("工单","Ticket")}</dd>
            <dt>{t("收到时间","Received")}</dt><dd>{chosen.age ?? t("刚刚","Now")}</dd>
          </dl>
          <dl className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] content-start gap-x-4 gap-y-1 [&_dd]:wrap-anywhere [&_dt]:text-fg-grey-700">
            <dt>{t("状态","Status")}</dt><dd>{state(chosen)}</dd>
            <dt>{t("接收方","Destination")}</dt><dd>{needsReview(chosen) ? t("你","You") : [teamOf(chosen)?.name,chosen.agent].filter(Boolean).join(" · ") || "—"}</dd>
            <dt>{t("分派依据","Routing reason")}</dt><dd>{chosen.reason ?? t("等待读取消息","Awaiting classification")}</dd>
            <dt>{t("分派人","Sorted by")}</dt><dd>{t("分派助手","Dispatcher")}</dd>
          </dl>
        </div>
        {needsReview(chosen) && onAssign && <div className="flex flex-wrap gap-2">
          {teams.map(team => <button key={team.id} type="button" className="cursor-pointer rounded-md border border-fg-grey-200 px-2 py-1.5 text-[13px] hover:bg-fg-grey-50 focus-visible:outline-2 motion-safe:transition-colors"
            onClick={() => { onAssign(chosen.id, team.id); inspect(); }}>{t("分给", "Assign to")} {team.name}</button>)}
        </div>}
      </div>}
    </Modal>
  </section>;
}

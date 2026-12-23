"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useIsPresent, type HTMLMotionProps } from "motion/react";
import { AltArrowLeftLinear, AltArrowRightLinear, UsersGroupRoundedLinear, LockKeyholeLinear, CodeLinear, DocumentTextLinear, CardBold, BillListBoldDuotone, RefreshLinear, ShareLinear } from "../../../icons";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type AgentIssue = {
  id: string;
  kind: string;
  title: string;
  description: string;
  priority: string;
  users: number;
  agent: string;
  status: string;
  time: string;
  pullRequest?: { label: string; href: string };
  diff?: { added: number; removed: number };
};

export type AgentIssueStackProps = {
  issues: AgentIssue[];
  variant?: "stack" | "cycle";
  /** Start rotating automatically. Users can also start or stop rotation manually. */
  defaultAutoPlay?: boolean;
  onChange?: (id: string) => void;
  /** Show local change details instead of navigating to the pull request. */
  onOpen?: (issue: AgentIssue) => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

function watchVisibility(notify: () => void) {
  document.addEventListener("visibilitychange", notify);
  return () => document.removeEventListener("visibilitychange", notify);
}

function IssueCard(props: HTMLMotionProps<"article">) {
  const present = useIsPresent();
  return <motion.article {...props} aria-hidden={!present} inert={!present} />;
}

const patterns = ["000101111", "101101010", "101000111", "111010111", "101111000", "111111101"];

function IssueMark({ index, reduced, urgent }: { index: number; reduced: boolean; urgent: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  const present = useIsPresent();
  useEffect(() => {
    if (!present || reduced || !mark.current) return;
    const animations = Array.from(mark.current.children, (pixel, i) => {
      if (!pixel.hasAttribute("data-on")) return;
      return pixel.animate?.([{opacity:1,easing:"ease-in-out"},{opacity:.2,easing:"ease-in-out"},{opacity:1}],
        {duration:1200, delay:(Math.floor(i/3) + i%3)*120, iterations:Infinity, fill:"both"});
    });
    return () => animations.forEach(animation => animation?.cancel());
  },[index,present,reduced]);
  return <span ref={mark} aria-hidden="true" className={cn("grid size-4 shrink-0 grid-cols-3 gap-[1.5px]",urgent ? "text-fg-red-700" : "text-fg-black")}>
    {Array.from(patterns[index % patterns.length],(bit,i) => <span key={i} data-on={bit === "1" ? "" : undefined}
      className={cn("rounded-[1px] bg-current",bit !== "1" && "opacity-15")} />)}
  </span>;
}

export function AgentIssueStack({ issues, variant = "stack", defaultAutoPlay = true, onChange, onOpen, locale = "zh", motion: preference = "auto", className }: AgentIssueStackProps) {
  const [id, setId] = useState<string>();
  const [hovered, hover] = useState(false);
  const [focused, focus] = useState(false);
  const [paused, pause] = useState(!defaultAutoPlay);
  const [manualPlay, setManualPlay] = useState(false);
  const [direction, setDirection] = useState(1);
  const visible = useSyncExternalStore(watchVisibility, () => document.visibilityState === "visible", () => false);
  const reduced = useReducedMotion(preference) || !visible;
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const index = Math.max(0, issues.findIndex(item => item.id === id));
  const issue = issues[index];
  const cycle = variant === "cycle";
  const count = issues.length;
  const swipe = useRef<{ id: number; x: number; y: number } | null>(null);
  const [drag, setDrag] = useState(0);
  const urgent = /紧急|urgent/i.test(issue?.priority ?? "");
  const priority = /低|low/i.test(issue?.priority ?? "") ? 1 : /中|medium/i.test(issue?.priority ?? "") ? 2 : 3;
  const control = "grid size-7 cursor-pointer place-items-center rounded-md bg-background motion-safe:transition-colors motion-safe:duration-[140ms] focus-visible:outline-2 text-fg-grey-700 ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-100 disabled:opacity-40";
  const reference = issue?.pullRequest && <><ShareLinear size={12} /><span className="truncate">{issue.pullRequest.label}</span></>;
  const tile = (item: AgentIssue) => {
    const Icon = ({登录: LockKeyholeLinear, 账单: CardBold, 文档: DocumentTextLinear, 计费: BillListBoldDuotone, 限流: RefreshLinear} as Record<string, typeof CodeLinear>)[item.kind] ?? CodeLinear;
    const tone = /紧急|urgent/i.test(item.priority) ? "bg-fg-red-500/10 text-fg-red-500"
      : Icon === LockKeyholeLinear ? "bg-fg-violet-500/10 text-fg-violet-600"
      : Icon === CardBold ? "bg-fg-yellow-500/10 text-fg-yellow-700"
      : Icon === BillListBoldDuotone ? "bg-fg-green-500/10 text-fg-green-700"
      : "bg-fg-black/[0.05]";
    return <span title={item.kind} className={cn("grid size-6 shrink-0 place-items-center rounded-[7px]", tone)}>
      <Icon size={14} /><span className="sr-only">{item.kind}</span>
    </span>;
  };
  function move(delta: number) {
    if (count < 2 || !delta) return;
    const next = issues[(index + delta + count) % count];
    setDirection(Math.sign(delta));
    setId(next.id);
    onChange?.(next.id);
  }
  useEffect(() => {
    if (reduced || paused || drag || (!manualPlay && (hovered || focused)) || count < 2) return;
    const timer = setTimeout(() => {
      const next = issues[(index + 1) % count];
      setDirection(1);
      setId(next.id);
      onChange?.(next.id);
    }, 3200);
    return () => clearTimeout(timer);
  }, [count, index, issues, onChange, reduced, paused, hovered, focused, manualPlay, drag]);
  return <section data-motion={preference} data-variant={variant} onMouseEnter={() => { hover(true); setManualPlay(false); }} onMouseLeave={() => hover(false)}
    onFocus={() => focus(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) focus(false); }}
    tabIndex={0} aria-roledescription={t("轮播", "Carousel")} aria-label={t("问题卡片", "Issues")} className={cn("forge-surface-card @container group relative mx-auto w-full max-w-[360px] min-w-0 rounded-xl text-sm text-fg-black", className)}
    onKeyDown={e => {
      if (e.nativeEvent.isComposing || e.altKey || e.ctrlKey || e.metaKey || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      if (e.target instanceof Element && e.target.closest("article")) e.currentTarget.focus({preventScroll:true});
      move(e.key === "Home" ? -index : e.key === "End" ? count - 1 - index : e.key === "ArrowLeft" ? -1 : 1);
    }}>
    {issue ? <>
      <div className={cn("relative isolate motion-safe:transition-[padding] motion-safe:duration-[420ms]", cycle ? "py-[52px]" : "pt-[30px]")}>
        {count > 1 && (cycle ? [-1, 1].map(side => {
          const adjacent = issues[(index + count - side) % count];
          return <button key={side} type="button" aria-label={t("切换至", "Go to") + " " + adjacent.title}
            onClick={() => move(-side)}
            className={cn("absolute inset-x-[4%] flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-background px-2.5 text-xs leading-[18px] shadow-xs ring-1 ring-inset ring-fg-grey-200 hover:bg-fg-grey-50", side < 0 ? "top-0" : "bottom-0")}>
            {tile(adjacent)}<span key={adjacent.id} className="truncate motion-safe:animate-[sd-forge-answer-blur_240ms_ease-out]">{adjacent.title}</span>
            {adjacent.pullRequest && <span className="ml-auto flex max-w-[32%] shrink-0 items-center gap-1 text-fg-grey-700 @max-[300px]:hidden"><ShareLinear size={12} /><span className="truncate">{adjacent.pullRequest.label}</span></span>}
          </button>;
        }) : [3, 2, 1].map(depth => depth < count && <motion.div key={issues[(index+depth)%count].id} aria-hidden="true" className="absolute inset-x-0 top-[30px] h-41 origin-top rounded-[14px] bg-background ring-1 ring-inset ring-fg-grey-200"
          initial={false} animate={{y:-10*depth, scale:1-.05*depth, opacity:1-depth*.25}} transition={{duration:reduced ? 0 : .42}} />))}
        <div className="relative h-[164px] touch-pan-y"
          onPointerDown={e => {
            if (!e.isPrimary || e.button !== 0 || count < 2 || (e.target as Element).closest("a,button")) return;
            swipe.current = {id:e.pointerId,x:e.clientX,y:e.clientY};
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={e => {
            const start = swipe.current;
            if (!start || start.id !== e.pointerId || reduced) return;
            const dx = e.clientX - start.x;
            if (Math.abs(dx) > Math.abs(e.clientY-start.y)) setDrag(Math.max(-30,Math.min(30,dx*.4)));
          }}
          onLostPointerCapture={() => { swipe.current = null; setDrag(0); }}
          onPointerCancel={() => { swipe.current = null; setDrag(0); }}
          onPointerUp={e => {
            const start = swipe.current;
            if (!start || start.id !== e.pointerId) return;
            swipe.current = null;
            setDrag(0);
            const dx = e.clientX - start.x;
            if (Math.abs(dx) > Math.max(36,Math.abs(e.clientY-start.y))) move(dx < 0 ? 1 : -1);
          }}>
          <AnimatePresence key={reduced ? "still-" + issue.id : variant} initial={false} custom={direction}>
            <IssueCard key={issue.id} custom={direction} role="group" aria-roledescription={t("幻灯片","Slide")}
              aria-label={t("第 " + (index + 1) + " 项，共 " + count + " 项", (index + 1) + " of " + count) + " · " + issue.title}
              variants={{
                enter: (dir: number) => cycle ? { y: dir * -112, scaleY: .27, scaleX: .92, opacity: 0 } : { y: dir > 0 ? -14 : 36, scale: .95, opacity: .5 },
                leave: (dir: number) => cycle ? { y: dir * 112, scaleY: .27, scaleX: .92, opacity: 0 } : { y: dir > 0 ? 36 : -14, scale: .95, opacity: 0 },
              }}
              initial={reduced ? false : "enter"} exit={reduced ? undefined : "leave"}
              animate={{ x: drag, y: 0, opacity: 1, scale: 1, scaleX: 1, scaleY: 1 }} transition={{ x: {duration: reduced || drag ? 0 : .24}, duration: reduced ? 0 : .42, ease: [.22,1,.36,1], opacity:{duration:reduced ? 0 : .32} }}
              className="absolute inset-0 flex flex-col rounded-[14px] bg-background px-4 py-3.5 shadow-lg ring-1 ring-inset ring-fg-grey-200">
              <header className="flex items-center gap-2 text-xs leading-[18px] text-fg-grey-700">
                {tile(issue)}
                {issue.pullRequest && (onOpen
                  ? <button type="button" data-issue-open="" className="flex min-w-0 cursor-pointer items-center gap-1 hover:underline focus-visible:outline-2" onClick={() => { pause(true); onOpen(issue); }}>{reference}</button>
                  : <a className="flex min-w-0 items-center gap-1 hover:underline" href={issue.pullRequest.href}>{reference}</a>)}
                <span className="ml-auto shrink-0">{issue.time}</span>
              </header>
              <h3 className={cn("mt-2.5 line-clamp-2 text-sm font-medium leading-5 wrap-anywhere",labelTracking(issue.title))} title={issue.title}>{issue.title}</h3>
              <p className="mt-0.5 line-clamp-2 text-xs leading-[18px] text-fg-grey-700 wrap-anywhere" title={issue.description}>{issue.description}</p>
              <footer className="mt-auto flex h-5 shrink-0 items-center gap-2.5 text-xs leading-[18px] text-fg-grey-700 @max-[300px]:gap-1.5">
                <strong className={cn("flex shrink-0 items-center gap-1.5 font-medium", labelTracking(issue.priority), urgent && "text-fg-red-700")} title={t("优先级", "Priority")}>
                  <span aria-hidden className="flex size-3.5 items-end justify-center gap-px pb-px">{[4,7,10].map((h,i) => <span key={h} className={cn("w-[3px] rounded-[1px] bg-current", i >= priority && "opacity-25")} style={{height:h}} />)}</span>{issue.priority}
                </strong>
                {issue.diff ? <span className="flex shrink-0 gap-1.5 tabular-nums"><span className="text-fg-green-700">+{issue.diff.added}</span><span className="text-fg-red-700">−{issue.diff.removed}</span></span>
                  : issue.users > 0 && <span className="flex shrink-0 items-center gap-1" title={t("影响人数","Affected users")}><UsersGroupRoundedLinear size={14} /><span className="sr-only">{t("影响人数","Affected users")} </span>{issue.users}</span>}
                <span className="ml-auto flex min-w-0 items-center gap-1.5">
                  <span className="truncate" title={issue.agent + " · " + issue.status}>{issue.agent} · {issue.status}</span>
                  <IssueMark index={index} reduced={reduced} urgent={urgent} />
                </span>
              </footer>
            </IssueCard>
          </AnimatePresence>
        </div>
      </div>
      <div className={cn("mt-3.5 flex h-7 items-center justify-center gap-2 text-xs leading-[18px] text-fg-grey-700", cycle ? "absolute right-0 -bottom-9 left-0" : "relative")}>
        <button type="button" className={cn(control, cycle && "sr-only focus:not-sr-only")} disabled={count < 2} aria-label={t("上一项", "Previous")} onClick={() => move(-1)}><AltArrowLeftLinear size={16} /></button>
        <span aria-live={paused || focused || hovered || reduced ? "polite" : "off"} className={cycle ? "sr-only" : "min-w-11 text-center tabular-nums"}>{index + 1} / {count}<span className="sr-only"> · {issue.title}</span></span>
        <button type="button" className={cn(control, cycle && "sr-only focus:not-sr-only")} disabled={count < 2} aria-label={t("下一项", "Next")} onClick={() => move(1)}><AltArrowRightLinear size={16} /></button>
        {count > 1 && !reduced && <button type="button" className={cn("absolute right-0 cursor-pointer rounded-md px-2 py-1 hover:bg-fg-grey-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-within:opacity-100",locale==="zh" && "tracking-[0.04em]", !cycle && "@max-[250px]:top-full")} onClick={() => { setManualPlay(paused); pause(!paused); }}>{paused ? t("继续轮播", "Resume") : t("暂停轮播", "Pause")}</button>}
      </div>
    </> : <p className="p-4 text-center">{t("暂无问题", "No issues")}</p>}
  </section>;
}

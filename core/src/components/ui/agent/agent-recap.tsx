"use client";

import { useId, useRef, useLayoutEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { CheckCircleLinear, DangerTriangleLinear, UserLinear, RefreshLinear } from "../../../icons";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type RecapEvent = {
  id: string;
  title: string;
  detail: string;
  icon?: ReactNode;
  time: string;
  dateTime?: string;
  /** Optional condensed result for the closed card. */
  summary?: string;
  count?: number;
  /** Keep an acted-on event in its original lane until the next recap. */
  lane?: "needs-you" | "failed" | "done";
  result?: string;
  /** Relative position in the displayed period, from 0 to 1. */
  position: number;
  status: "needs-you" | "failed" | "done";
  actionLabel?: string;
  canUndo?: boolean;
};
export type AgentRecapProps = {
  start: string;
  end: string;
  events: RecapEvent[];
  onAction?: (id: string, action: "approve" | "retry" | "undo") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const order = ["needs-you", "failed", "done"] as const;
const pageSize = 3;
const icons = { "needs-you": UserLinear, failed: DangerTriangleLinear, done: CheckCircleLinear };
function minutes(time: string) {
  const pair = /^([01]?[0-9]|2[0-3]):([0-5][0-9])$/.exec(time);
  return pair ? Number(pair[1])*60+Number(pair[2]) : NaN;
}
const colors = { "needs-you": "text-fg-yellow-800", failed: "text-fg-red-500", done: "text-fg-green-700" };

export function AgentRecap({ start, end, events, onAction, motion, locale = "zh", className }: AgentRecapProps) {
  const t = (zh: string, en: string) => pick(locale, zh, en);
  const tracking = locale === "zh" ? "tracking-[0.04em]" : undefined;
  const [active, setActive] = useState<string>();
  const [pages, setPages] = useState({ "needs-you": 0, failed: 0, done: 0 });
  const [replay, setReplay] = useState(0);
  const reduced = useReducedMotion(motion);
  const gradient = useId();
  const pending = useRef<string | undefined>(undefined);
  const chart = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const [hover, point] = useState<string>();
  const [cursor, move] = useState<number>();
  const [focus, light] = useState<string>();
  const elapsed = (minutes(end)-minutes(start)+1440)%1440;
  const highlighted = hover ?? focus ?? active;
  useLayoutEffect(() => {
    if (!pending.current) return;
    const item = Array.from(board.current?.querySelectorAll<HTMLElement>("[data-event]") ?? []).find(el => el.dataset.event === pending.current);
    (item?.querySelector<HTMLElement>("[data-action]") ?? item ?? board.current)?.focus({preventScroll:true});
    pending.current = undefined;
  }, [events]);
  // Align the reveal with the 1.4s chart sweep, without remounting focused cards.
  useLayoutEffect(() => {
    if (reduced || !board.current) return;
    const animations: Animation[] = [];
    const easing = "cubic-bezier(.32,.72,.24,1)";
    for (const dot of chart.current?.querySelectorAll<HTMLElement>(".forge-recap-point") ?? []) {
      if (!dot.animate || dot.parentElement?.matches(":focus")) continue;
      animations.push(dot.animate({ transform: ["scale(0)", "scale(1)"] }, {
        delay: Number(dot.dataset.delay), duration: 360, easing, fill: "backwards",
      }));
    }
    for (const row of board.current.querySelectorAll<HTMLElement>("[data-event]")) {
      if (!row.animate || row.matches(":focus-within")) continue;
      const options = { delay: Number(row.dataset.delay), fill: "backwards" as const };
      animations.push(
        row.animate({ opacity: [0,1], filter: ["blur(2px)", "blur(0)"] }, { ...options, duration: 320, easing: "ease" }),
        row.animate({ transform: ["translateY(8px)", "translateY(0)"] }, { ...options, duration: 420, easing }),
      );
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [reduced, replay]);
  const selected = events.find(e => e.id === active);
  const labels = { "needs-you": t("待你处理", "Needs you"), failed: t("失败", "Failed"), done: t("已完成", "Done") };
  const counts = { "needs-you": 0, failed: 0, done: 0 };
  events.forEach(e => counts[e.status]++);
  const regrouped = events.some(e => e.lane && e.lane !== e.status);
  const groups = order.map(status => {
    const rows = events.filter(e => (e.lane ?? e.status) === status);
    const count = Math.ceil(rows.length / pageSize);
    const index = rows.findIndex(e => e.id === active);
    const page = index >= 0 ? Math.floor(index / pageSize) : Math.max(0, Math.min(count - 1, pages[status]));
    return { status, rows, count, page };
  });
  const points = [...events].sort((a,b) => a.position-b.position).map(e => ({
    ...e, x: Math.max(2,Math.min(98,Number.isFinite(e.position) ? e.position*100 : 2)),
  }));
  // Sample overlapping pulses so close events share a valley rather than a vertical seam.
  const height = (x: number) => Math.max(7,92-points.reduce((v,e,i) => v+(i===0 ? 79 : i%3===2 ? 70 : 60)*Math.exp(-Math.pow((x-e.x)/3.1,2)),0));
  const curve = Array.from({length:301},(_,i) => (i ? "L" : "M")+(i/3).toFixed(2)+" "+height(i/3).toFixed(2)).join(" ");
  const snap = points.find(e => e.id === highlighted);
  const button = cn("min-h-6 max-w-full cursor-pointer rounded-md text-xs leading-5 wrap-anywhere hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-foreground pointer-coarse:min-h-8",
    !reduced && "motion-safe:transition-colors motion-safe:duration-[160ms]");
  const quietAction = cn(button, "px-2 text-fg-grey-700 hover:text-fg-black");
  const rowAction = cn(button, "bg-background px-[9px] shadow-xs ring-1 ring-inset ring-fg-grey-200 dark:ring-fg-grey-300");
  return <section onKeyDown={event=>{if(event.key==="Escape")setActive(undefined);}} aria-labelledby={gradient+"-title"} className={cn("@container relative mx-auto flex w-full min-w-0 max-w-[804px] flex-col gap-3.5 rounded-[14px] bg-background px-4 pt-4 pb-3 text-xs text-fg-black ring-1 ring-fg-grey-200",className)}>
    <header className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h3 id={gradient+"-title"} className={cn("text-[15px] leading-6 font-medium",tracking)}>{t("离开期间","While you were away")}</h3>
        <div className="mt-0.5 flex min-h-[18px] flex-wrap items-center gap-1.5 leading-[18px] text-fg-grey-700">
          {t("自 ","Since ")}{start}
          {Number.isFinite(elapsed) && <span className="rounded bg-fg-black/[0.07] px-1.5 text-xs leading-[18px] whitespace-nowrap tabular-nums">{Math.floor(elapsed/60)}{t(" 小时 ","h ")}{elapsed%60}{t(" 分钟","m")}</span>}
          {!!points.length && <button type="button" className="-my-[3px] grid size-6 cursor-pointer place-items-center rounded-md hover:bg-fg-grey-100 focus-visible:outline-2 focus-visible:outline-foreground" aria-label={t("回放","Replay")} onClick={() => setReplay(n=>n+1)}><RefreshLinear size={13}/></button>}
        </div>
      </div>
      <div className="flex flex-wrap gap-3 pt-1 text-fg-grey-700">
        {(["done","needs-you","failed"] as const).map(status => {
          const Icon = icons[status];
          return <span key={status} className="flex items-center gap-1"><Icon size={14}/><strong className="font-medium text-fg-black tabular-nums">{counts[status]}</strong> <span className={tracking}>{labels[status]}</span></span>;
        })}
      </div>
    </header>
    <div>
      <div ref={chart} role="group" aria-label={t("活动时间轴", "Activity timeline")} className="relative h-24" onPointerLeave={() => {point(undefined);move(undefined);}}
        onPointerMove={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          if (!rect.width) return;
          const x = Math.max(0,Math.min(100,(event.clientX-rect.left)*100/rect.width));
          move(x);
          const nearest = points.reduce<typeof points[number] | undefined>((near,e) => !near || Math.abs(e.x-x)<Math.abs(near.x-x) ? e : near,undefined);
          point(nearest && Math.abs(nearest.x-x)*rect.width/100 < 18 ? nearest.id : undefined);
        }}>
        <svg key={replay} style={reduced ? { animation:"none" } : undefined} className="forge-recap-curve size-full text-fg-grey-500" aria-hidden viewBox="0 0 100 96" preserveAspectRatio="none">
          <defs><linearGradient id={gradient} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".22"/><stop offset="1" stopColor="currentColor" stopOpacity=".02"/></linearGradient></defs>
          {Array.from({length:14},(_,i) => <path key={i} d={`M${i*100/13.5} 0v96`} vectorEffect="non-scaling-stroke" stroke="currentColor" opacity=".12"/>)}
          {[0,24,48,72,95].map(y => <path key={y} d={`M0 ${y}h100`} vectorEffect="non-scaling-stroke" stroke="currentColor" opacity=".19"/>)}
          <path d={curve+" L100 96 H0 Z"} fill={`url(#${gradient})`}/>
          <path d={curve} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
        </svg>
        {cursor !== undefined && <span aria-hidden className="pointer-events-none absolute inset-y-0 border-l border-fg-grey-500" style={{left:(snap?.x ?? cursor)+"%"}}/>}
        {points.map((e, index) => <button key={e.id} type="button" aria-label={e.time+" · "+e.title} aria-pressed={active===e.id}
          onKeyDown={event => {
            if (event.ctrlKey || event.altKey || event.metaKey || event.nativeEvent.isComposing) return;
            const next = { Home: 0, End: points.length - 1, ArrowLeft: index - 1, ArrowRight: index + 1 }[event.key];
            if (next === undefined) return;
            event.preventDefault();
            chart.current?.querySelectorAll("button")[next]?.focus();
          }}
          onFocus={event => {
            event.currentTarget.firstElementChild?.getAnimations?.().forEach(animation => animation.cancel());
            point(undefined); move(undefined); light(e.id);
          }} onBlur={() => light(undefined)} onClick={() => {
            const lane = e.lane ?? e.status;
            const index = groups.find(group => group.status === lane)!.rows.findIndex(row => row.id === e.id);
            setPages(prev => ({ ...prev, [lane]: Math.floor(index / pageSize) }));
            setActive(active===e.id ? undefined : e.id);
          }}
          style={{left:e.x+"%",top:height(e.x)}} className={cn("absolute grid size-6 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-foreground",e.status==="done" ? "text-fg-grey-700" : colors[e.status])}>
          <span key={replay} data-delay={e.x*14} style={{animation:"none"}} className={cn("forge-recap-point rounded-full bg-current ring-2 ring-background",e.id===highlighted ? "size-3" : "size-1.5")}/>
        </button>)}
        {snap && (cursor !== undefined || focus === snap.id && !active) && <span className="pointer-events-none absolute -top-5 z-10 max-w-[50%] [--tip-edge:25%] @max-[508px]:top-auto @max-[508px]:bottom-2 @max-[508px]:max-w-[80%] @max-[508px]:[--tip-edge:40%] -translate-x-1/2 truncate rounded-md bg-foreground px-2 py-1 text-background" style={{left:`clamp(var(--tip-edge), ${snap.x}%, calc(100% - var(--tip-edge)))`}}>{snap.time} · {snap.title}</span>}
      </div>
      <div className="flex justify-between gap-2 text-xs leading-[18px] text-fg-grey-700 tabular-nums"><span>{start}</span><span className="truncate" role="status">{selected && selected.time+" · "+selected.title}</span><span>{end}</span></div>
    </div>
    {!events.length && <p>{t("暂无活动","No activity")}</p>}
    {!!events.length && <div ref={board} tabIndex={-1} className="grid grid-cols-1 gap-2 @min-[608px]:grid-cols-3">
      {groups.map(({status,rows,count,page}) => {
        const Icon = icons[status];
        return <section key={status} aria-label={labels[status]} className="min-w-0 rounded-[14px] bg-fg-black/[0.045] dark:bg-fg-grey-50 p-1 @min-[608px]:min-h-[318px]">
          <h4 className="flex min-h-8 items-center gap-2 pr-2.5 pl-[9px] leading-[18px] text-fg-grey-700"><Icon size={14}/><span className={tracking}>{labels[status]}</span><span className="ml-auto rounded bg-fg-black/[0.07] px-1.5 text-xs leading-[18px] whitespace-nowrap tabular-nums" title={t("按初始状态分组，顶部统计当前状态","Grouped by initial status. Header counts reflect current status.")}>{regrouped && t("本列 ","In lane ")}{rows.length}</span></h4>
          {!rows.length && <p className="p-3 text-center text-fg-grey-600">{t("暂无记录","No events")}</p>}
          <ul className="space-y-1">{rows.slice(page*pageSize,(page+1)*pageSize).map(e => {
            const EventIcon = icons[e.status];
            const detailId = gradient + "-detail-" + encodeURIComponent(e.id);
            const resolved = !!e.result && e.status==="done";
            const action = e.status === "needs-you" ? "approve" : e.status === "failed" ? "retry" : "undo";
            const label = action === "approve" ? e.actionLabel ?? t("批准","Approve") : action === "retry" ? t("重试","Retry") : t("撤销","Undo");
            return <li key={e.id} data-event={e.id} data-delay={(points.find(p=>p.id===e.id)?.x ?? 0)*14} tabIndex={-1}
              onMouseEnter={() => point(e.id)} onMouseLeave={() => point(undefined)}
              onFocus={event => {
                event.currentTarget.getAnimations?.().forEach(animation=>animation.cancel());
                light(e.id);
              }} onBlur={() => light(undefined)}
              className={cn("relative min-h-[90px] rounded-[10px] bg-background pr-2.5 pl-[9px] py-[9px] shadow-xs ring-1", !reduced && "motion-safe:transition-[background-color,box-shadow] motion-safe:duration-[160ms]",highlighted===e.id ? "ring-foreground" : "ring-fg-black/5")}>
              <div className="flex items-center gap-2 text-[13px] leading-5"><span className={cn("grid size-[18px] shrink-0 place-items-center rounded-[5px] shadow-xs ring-1 ring-fg-black/5", !reduced && "motion-safe:transition-colors motion-safe:duration-200",resolved && "bg-fg-green-500/10 text-fg-green-700")}>{resolved ? <CheckCircleLinear size={13}/> : e.icon ?? <EventIcon size={13}/>}</span><strong className={cn("truncate font-medium",labelTracking(e.title),resolved && "text-fg-grey-600")} title={e.title}>{e.title}</strong></div>
              <div className="mt-0.5 flex min-h-[18px] items-center gap-2 pl-[26px] text-xs leading-[18px] text-fg-grey-700">
                <span className={cn("truncate", e.status==="failed" && "text-fg-red-500")} title={e.detail}>{e.summary ?? (e.status==="needs-you" ? labels[e.status] : e.detail)}</span>
                <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs whitespace-nowrap tabular-nums">
                  {e.count != null && <span className="rounded bg-fg-black/5 px-1.5 leading-4 text-fg-grey-700">{e.count}</span>}
                  <time dateTime={e.dateTime ?? e.time}>{e.time}</time>
                </span>
              </div>
              <p id={detailId} hidden={active!==e.id} className={cn("mt-2 border-t border-fg-grey-200 pt-2 text-xs leading-[18px] wrap-anywhere text-fg-grey-700",!reduced && "motion-safe:animate-[forge-comment-in_220ms_ease-out]")}>{active===e.id && e.detail}</p>
              <div className="mt-2 flex min-h-6 flex-wrap items-center justify-end gap-1">
                {(e.result || e.status==="done") && <span className={cn("mr-auto rounded px-1.5 leading-5 wrap-anywhere",labelTracking(e.result ?? labels[e.status]),e.status==="done" && "bg-fg-green-500/10",colors[e.status])}>{e.result ?? labels[e.status]}</span>}
                {e.status==="needs-you" && <button type="button" className={cn(quietAction, tracking)} aria-controls={detailId} aria-expanded={active===e.id} aria-label={(active===e.id ? t("收起","Hide") : t("审阅","Review"))+" · "+e.title} onClick={()=>setActive(active===e.id ? undefined : e.id)}>{active===e.id ? t("收起","Hide") : t("审阅","Review")}</button>}
                {onAction && (action!=="undo" || e.canUndo) && <button type="button" data-action aria-label={label+" · "+e.title}
                  className={cn(action==="undo" ? quietAction : rowAction, labelTracking(label))}
                  onClick={()=>{pending.current=e.id;setActive(undefined);onAction(e.id,action);}}>{label}</button>}
              </div>
            </li>;
          })}</ul>
        {count > 1 && <div className="mt-2 flex items-center justify-between gap-1">
          <span role="status">{page + 1} / {count}</span>
          <button type="button" className={cn(rowAction, tracking)} aria-label={labels[status] + " · " + t("下一组", "Next group")}
            onClick={() => {
              if ((selected?.lane ?? selected?.status) === status) setActive(undefined);
              setPages(prev => ({ ...prev, [status]: (page + 1) % count }));
            }}>{t("下一组", "Next group")}</button>
        </div>}
      </section>;})}
    </div>}
  </section>;
}

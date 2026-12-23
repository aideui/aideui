"use client";

import { useLayoutEffect, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "../../../internal/motion";
import type { MotionPreference } from "../../../lib/motion";
import { cn } from "../../../lib/utils";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type OverlapAgent = { id: string; name: string; model: string; logo?: ReactNode; side: "left" | "right" };
export type AgentConflict = {
  id: string;
  label: string;
  agents: string[];
  severity: "decision" | "warning" | "info";
  detail: string;
};
export type AgentOverlapMapProps = {
  title: ReactNode;
  agents: OverlapAgent[];
  conflicts: AgentConflict[];
  motion?: MotionPreference;
  locale?: AgentLocale;
  className?: string;
};

const priority = { decision: 0, warning: 1, info: 2 };
const tones = {
  decision: "bg-fg-red/10 text-fg-red-700",
  warning: "bg-fg-yellow-500/15 text-fg-yellow-700",
  info: "bg-fg-grey-100 text-fg-grey-800",
};
const colors = ["text-fg-violet-500", "text-fg-blue-500", "text-fg-red-500", "text-fg-violet-600", "text-fg-green-600", "text-fg-yellow-600", "text-fg-cyan-600", "text-fg-cyan-500", "text-fg-blue-500"];
const strokes = { decision:"text-fg-red", warning:"text-fg-yellow-600", info:"text-fg-grey-600" };
const patterns = ["0123568","03578","012467","04678","012357","01247","02468","024678","0134578"];
type Target = { kind: "agent" | "conflict"; id: string };

function PersonMark({ index, active }: { index:number; active:boolean }) {
  return <span aria-hidden className={cn("grid size-4 shrink-0 grid-cols-3 place-items-center",colors[index%colors.length])}>
    {Array.from({length:9}, (_,i) => <i key={i} className={cn("size-[3px] rounded-[0.5px] bg-current", !patterns[index%patterns.length].includes(String(i)) && "invisible",active && "animate-pulse")}
      style={{animationDelay:(Math.floor(i/3)+i%3)*100+"ms"}} />)}
  </span>;
}

export function AgentOverlapMap({ title, agents, conflicts, locale = "zh", motion:preference, className }: AgentOverlapMapProps) {
  const text = (zh: string, en: string) => pick(locale, zh, en);
  const reduced = useReducedMotion(preference);
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const origin = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const [width, resize] = useState(684);
  const compact = width < 524;
  const [hover, point] = useState<Target>();
  const [focus, highlight] = useState<Target>();
  const [chosen, choose] = useState<Target>();
  const active = chosen ?? hover ?? focus;
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      if (el.clientWidth > 36) resize(el.clientWidth - 36);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    const map = root.current, panel = dialog.current;
    if (!chosen || !map || !panel) return;
    const anchor = Array.from(map.querySelectorAll<HTMLButtonElement>("button[data-target]"))
      .find(button => button.dataset.target === chosen.kind+":"+chosen.id);
    if (!anchor) return;
    origin.current = anchor;
    function position() {
      if (!anchor || !map || !panel) return;
      const box = map.getBoundingClientRect(), rect = anchor.getBoundingClientRect();
      const scale = box.width/map.offsetWidth || 1;
      const center = (rect.left+rect.width/2-box.left)/scale;
      const below = (rect.bottom-box.top)/scale+6;
      const above = (rect.top-box.top)/scale-panel.offsetHeight-6;
      panel.style.left = Math.max(8, Math.min(map.offsetWidth-panel.offsetWidth-8,center-panel.offsetWidth/2))+"px";
      panel.style.top = Math.max(8, Math.min(map.offsetHeight-panel.offsetHeight-8, below+panel.offsetHeight+8<=map.offsetHeight ? below : above))+"px";
    }
    position();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(position);
    observer.observe(map);
    observer.observe(panel);
    return () => observer.disconnect();
  },[chosen,compact,agents,conflicts]);
  useEffect(() => {
    if (!chosen) return;
    function outside(e: PointerEvent) {
      if (!(e.target instanceof Element && root.current?.contains(e.target) && e.target.closest("button,[role=dialog]"))) choose(undefined);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [chosen]);
  const close = () => { choose(undefined); point(undefined); origin.current?.focus({preventScroll:true}); };
  const trigger = (kind: Target["kind"], itemId: string) => {
    const target = { kind, id:itemId };
    const open = chosen?.kind === kind && chosen.id === itemId;
    return {
      "aria-expanded": open, "aria-haspopup": "dialog" as const, "aria-controls": open ? id : undefined,
      "data-target":kind+":"+itemId,
      onMouseEnter: () => point(target), onMouseLeave: () => point(undefined),
      onFocus: () => highlight(target), onBlur: () => highlight(undefined),
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => { origin.current = e.currentTarget; choose(open ? undefined : target); },
    };
  };
  const related = (id: string) => conflicts.filter(c => c.agents.includes(id));
  const matches = (target: Target) => target.kind === "agent" ? related(target.id) : conflicts.filter(c => c.id === target.id);
  const lit = active && matches(active);
  const person = chosen?.kind === "agent" && agents.find(a => a.id === chosen.id);
  const ranked = [...conflicts].sort((a, b) => priority[a.severity] - priority[b.severity]);
  const idle = agents.filter(a => !related(a.id).length);
  const busy = agents.filter(a => !idle.includes(a));
  const sides = compact ? [busy] : (["left", "right"] as const).map(side => busy.filter(a => a.side === side));
  const height = Math.max(40 * conflicts.length, ...sides.map(side => side.length * 44), 44) + 28;
  const y = (i: number, n: number, gap: number) => height / 2 + (i - (n - 1) / 2) * gap;
  const levels = { decision: text("待决策", "Decision"), warning: text("提醒", "Warning"), info: text("提示", "Minor") };
  // Visual order follows the supplied routing. Keyboard navigation starts with decisions.
  const order = conflicts;
  const row = (c: AgentConflict) => y(order.indexOf(c), order.length, 40);
  return <section ref={root} aria-labelledby={id+"-heading"} className={cn("relative mx-auto flex w-full max-w-[720px] flex-col gap-1 rounded-[14px] bg-background px-[18px] pt-4 pb-3.5 text-[13px] leading-5 text-fg-black ring-1 ring-inset ring-fg-grey-200",className)}
    onKeyDown={e => { if (chosen && e.key === "Escape" && !e.nativeEvent.isComposing) { e.stopPropagation(); close(); } }}>
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <h3 id={id+"-heading"} className="flex min-w-0 items-center gap-2 font-medium wrap-anywhere"><span className={labelTracking(title)}>{title}</span><span className="min-w-[18px] shrink-0 rounded bg-fg-grey-100 px-[5px] text-center text-[11px] leading-[18px] tabular-nums">{conflicts.length}</span></h3>
      <ul aria-label={text("严重程度","Severity")} className="flex flex-wrap gap-3 text-xs text-fg-grey-700">{Object.entries(levels).map(([key,label]) =>
        <li key={key} className={cn("flex items-center gap-1.5",labelTracking(label))}><i aria-hidden className={cn("size-1.5 rounded-full",key === "decision" ? "bg-fg-red-500" : key === "warning" ? "bg-fg-yellow-500" : "bg-fg-grey-500")} />{label}</li>)}</ul>
    </header>
    <div className="relative" style={{ height }}>
      <svg aria-hidden className="pointer-events-none absolute size-full" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        {order.map(c => sides.map((side,k) => side.map((a,j) => {
          if (!c.agents.includes(a.id)) return null;
          const start = y(j,side.length,44), end = row(c);
          const x = width * (compact ? .41 : k ? .7135 : .2865);
          const u = width * (compact ? .84 : .5);
          const c1 = x+(u-x)*.55, c2 = x+(u-x)*.45;
          const dotted = c.severity === "info";
          const draw = !reduced && !dotted;
          return <motion.path key={c.id+":"+a.id+":"+draw} d={`M${x} ${start} C${c1} ${start} ${c2} ${end} ${u} ${end}`}
            initial={draw ? {pathLength:0} : false} animate={draw ? {pathLength:1} : undefined}
            transition={{duration:.72,delay:.12,ease:[.32,.72,.24,1]}}
            opacity={lit ? lit.includes(c) ? 1 : .09 : .32}
            fill="none" stroke="currentColor" strokeWidth={1.25}
            strokeDasharray={dotted ? "3 3" : undefined}
            className={cn(strokes[c.severity],!reduced && "transition-[opacity,stroke] duration-[280ms]",!reduced && dotted && "animate-[sd-forge-answer-in_480ms_ease-out_200ms_backwards]")}/>;
        })))}
      </svg>
      {ranked.map(c => <motion.button key={c.id} type="button" {...trigger("conflict",c.id)} style={{top:row(c)-10}}
        initial={reduced ? false : {opacity:0,scale:.9}} animate={{scale:1,opacity:1}}
        transition={{duration:reduced ? 0 : .36,ease:[.32,.72,.24,1],delay:reduced ? 0 : .16+order.indexOf(c)*.05}} aria-label={[c.label,levels[c.severity],c.detail].join(" · ")}
        className={cn("absolute max-w-[38%] cursor-pointer rounded-md bg-background focus-visible:outline-2 aria-expanded:ring-1",compact ? "right-0 min-w-[32%]" : "left-1/2 -translate-x-1/2")}>
        <span className={cn("relative block truncate rounded-md px-2", labelTracking(c.label), tones[c.severity],lit && !lit.includes(c) && "opacity-40",!reduced && "transition-opacity duration-[280ms]")}>
          {c.label}
        </span>
        {c.severity === "decision" && !reduced && <motion.span aria-hidden className="pointer-events-none absolute inset-0 rounded-md text-fg-red"
          initial={{opacity:.4,boxShadow:"0 0 0 0px currentColor"}}
          animate={{opacity:[.4,0,.4],boxShadow:["0 0 0 0px currentColor","0 0 0 4px currentColor","0 0 0 0px currentColor"]}}
          transition={{duration:2.4,ease:"easeInOut",repeat:Infinity}} />}
      </motion.button>)}
      {sides.map((side,k) => side.map((a,j) => <button key={a.id} type="button" {...trigger("agent",a.id)} style={{top:y(j,side.length,44)-16,animationDelay:busy.indexOf(a)*40+"ms"}}
        aria-label={a.name+" · "+a.model+" · "+related(a.id).length+text(" 项冲突"," overlaps")}
        className={cn("absolute flex h-8 cursor-pointer items-center gap-2 rounded-lg bg-background pr-2.5 pl-2 shadow-xs ring-1 ring-fg-grey-200 hover:bg-fg-grey-100 hover:shadow-sm focus-visible:outline-2 aria-expanded:bg-fg-grey-100 aria-expanded:ring-fg-grey-300",compact ? "w-[41%]" : "w-[28.65%]",k ? "right-0" : "left-0",lit && !lit.some(c => c.agents.includes(a.id)) && "opacity-40",!reduced && "animate-[sd-forge-answer-in_360ms_ease-out_backwards] transition-[opacity,box-shadow,background-color] duration-200")}>
        <PersonMark index={agents.indexOf(a)} active={!reduced && !!lit?.some(c => c.agents.includes(a.id))} />
        <span className={cn("truncate font-medium",labelTracking(a.name))}>{a.name}</span>
        <span className="flex min-w-0 items-center gap-1 text-fg-grey-700 [&_svg]:shrink-0">{a.logo}{!compact && <span className="truncate">{a.model}</span>}</span>
      </button>))}
    </div>
    {chosen && <div key={chosen.kind+":"+chosen.id} id={id} ref={dialog} role="dialog" aria-label={text("冲突详情","Overlap details")} className={cn("absolute z-10 max-h-[90%] max-w-[calc(100%-16px)] space-y-2 overflow-auto rounded-[10px] bg-background p-3 shadow-lg ring-1 ring-fg-grey-200", person ? "w-[272px]" : "w-72",!reduced && "animate-[sd-forge-answer-in_180ms_ease-out]")}>
      <button type="button" autoFocus className="float-end size-5 cursor-pointer rounded hover:bg-fg-grey-100 focus-visible:outline-2" aria-label={text("关闭","Close")} onClick={close}>×</button>
      {person && <h4 className="flex min-w-0 items-center gap-2">
        <PersonMark index={agents.indexOf(person)} active={false} />
        <span className="min-w-0 wrap-anywhere">
          <span className={cn("block font-medium",labelTracking(person.name))}>{person.name}</span>
          <span className="flex items-center gap-1 text-xs leading-[18px] text-fg-grey-700">{person.logo}{person.model}</span>
        </span>
      </h4>}
      {matches(chosen).map(c => <div key={c.id} className={person ? "flex items-start gap-2 border-t border-fg-grey-200 pt-2" : "space-y-1"}>
        <p className={cn("flex min-w-0 items-center gap-2",person && "max-w-[44%] shrink-0")}>
          <strong className={cn("font-medium wrap-anywhere",labelTracking(c.label),person && "rounded px-1.5 text-xs leading-[18px]",person && tones[c.severity])}>{c.label}</strong>
          <span className={cn("shrink-0 rounded px-1.5 text-xs",labelTracking(levels[c.severity]),tones[c.severity],person && "sr-only")}>{levels[c.severity]}</span>
        </p>
        <p className="min-w-0 text-xs leading-[18px] wrap-anywhere text-fg-grey-800">{c.detail}</p>
        {!person && <ul className="mt-2 space-y-1 border-t border-fg-grey-200 pt-2">{agents.filter(a => c.agents.includes(a.id)).map(a =>
          <li key={a.id} className="flex items-center gap-1.5"><PersonMark index={agents.indexOf(a)} active={false} />
            <span className={cn("truncate font-medium",labelTracking(a.name))}>{a.name}</span>{a.logo}<span className="truncate text-fg-grey-700">{a.model}</span>
          </li>)}</ul>}
      </div>)}
    </div>}
    {!!idle.length && <p className="flex items-center gap-2 border-t border-fg-grey-200 pt-2.5 text-xs text-fg-grey-700"><span aria-hidden className="grid size-4 shrink-0 grid-cols-3 place-items-center">{Array.from({length:9},(_,i) => <i key={i} className="size-[3px] rounded-[0.5px] bg-current" />)}</span>{idle.map(a=>a.name).join("、")} · {text("无冲突","In sync")}</p>}
  </section>;
}

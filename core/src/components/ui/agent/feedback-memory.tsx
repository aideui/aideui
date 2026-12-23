"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";
import type { MotionPreference } from "../../../lib/motion";
import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type MemoryFeedback = { id: string; ruleId: string; author: string; text: string; time?: string; source?: string; sourceIcon?: ReactNode; learning?: boolean };
export type FeedbackRule = { id: string; text: string; category?: string; uses?: number; state: "pending" | "kept" | "forgotten" };
export type FeedbackMemoryProps = {
  /** Oldest first. Multiple corrections can contribute to the same rule. */
  feedback: MemoryFeedback[];
  rules: FeedbackRule[];
  limit?: number;
  /** Show all corrections initially, retaining the option to collapse to limit. */
  defaultExpanded?: boolean;
  onDecide: (ruleId: string, decision: "kept" | "forgotten") => void;
  locale?: AgentLocale;
  motion?: MotionPreference;
  className?: string;
};

const tones = [
  { wire: "text-fg-black", topic: "bg-fg-grey-200 text-fg-black" },
  { wire: "text-fg-violet-600", topic: "bg-fg-violet-600/10 text-fg-violet-700" },
  { wire: "text-fg-cyan-600", topic: "bg-fg-cyan-600/10 text-fg-cyan-800" },
];
function startSpark(animation: SVGAnimationElement | null) {
  animation?.beginElement?.();
}

function PixelMark({ learning = false, large = false }: { learning?: boolean; large?: boolean }) {
  return <span aria-hidden="true" className={cn("grid shrink-0 grid-cols-3 text-fg-black", large ? "size-4 gap-[1.5px]" : "size-3 gap-px")}>
    {Array.from({ length: 9 }, (_, i) => <span key={i} className={cn("rounded-[0.5px] bg-current", learning && "motion-safe:animate-[forge-pulse-dot_1200ms_ease-in-out_infinite]")} style={{ animationDelay: (Math.floor(i / 3) + i % 3) * 120 + "ms" }}/>)}
  </span>;
}

/** Show the provenance of a proposed rule before the host remembers it. */
export function FeedbackMemory({ feedback, rules, limit = 4, defaultExpanded = false, onDecide, locale = "zh", motion = "auto", className }: FeedbackMemoryProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const reduced = useReducedMotion(motion);
  const learning = feedback.some(item => item.learning);
  const [active, setActive] = useState<string>();
  const [paths, setPaths] = useState<{ id: string; rule: string; d: string; x: number; y: number; u: number; v: number }[]>([]);
  const grid = useRef<HTMLDivElement>(null);
  const lastHeight = useRef<number>(0);
  const earlier = Math.max(0, feedback.length - Math.max(1, Math.floor(limit)));
  const shown = feedback.slice(expanded ? 0 : earlier);
  const visible = rules.filter(rule => shown.some(item => !item.learning && item.ruleId === rule.id));
  const t = (zh: string, en: string) => pick(locale, zh, en);

  const feedbackTitle = t("你的反馈", "Your feedback");
  const ruleTitle = learning ? t("写作助手正在学习","Writer is learning") : t("写作助手学到的规则","What Writer learned");
  const collapseLabel = expanded ? t("收起","Show less") : t(`更早的 ${earlier} 条`, `+${earlier} earlier`);
  const keepLabel = t("记住","Keep");
  const forgetLabel = t("忽略","Forget");
  const newLabel = t("新增","New");

  useLayoutEffect(() => {
    const root = grid.current;
    if (!root) return;
    // Animate the outer frame only. Link coordinates are measured in the unscaled grid.
    const height = root.offsetHeight;
    const frame = root.parentElement;
    const resize = !reduced && frame?.animate && lastHeight.current && lastHeight.current !== height
      ? frame.animate([{ height: lastHeight.current + "px" }, { height: height + "px" }], {
          duration: 300, easing: "cubic-bezier(.32,.72,.24,1)",
        }) : null;
    lastHeight.current = height;
    const left = [...root.querySelectorAll<HTMLElement>("[data-feedback]")];
    const right = [...root.querySelectorAll<HTMLElement>("[data-rule]")];
    const draw = () => {
      const base = root.getBoundingClientRect();
      // Convert viewport distances back to SVG units inside scaled catalog previews.
      const scaleX = base.width / root.offsetWidth || 1;
      const scaleY = base.height / root.offsetHeight || 1;
      const targets = new Map(right.map(node => [node.dataset.rule, node.getBoundingClientRect()]));
      setPaths(left.flatMap(node => {
        if (node.dataset.reading === "true") return [];
        const rule = node.dataset.target!;
        const target = targets.get(rule);
        if (!target) return [];
        const rect = node.getBoundingClientRect();
        const x = (rect.right - base.left) / scaleX, y = (rect.top - base.top + rect.height / 2) / scaleY;
        const u = (target.left - base.left) / scaleX, v = (target.top - base.top + target.height / 2) / scaleY;
        const mid = (x + u) / 2;
        return [{ id: node.dataset.feedback!, rule, x, y, u, v, d: `M${x} ${y} C${mid} ${y} ${mid} ${v} ${u} ${v}` }];
      }));
    };
    draw();
    if (typeof ResizeObserver === "undefined") return () => resize?.cancel();
    const observer = new ResizeObserver(draw);
    [root, ...left, ...right].forEach(node => observer.observe(node));
    return () => { observer.disconnect(); resize?.cancel(); };
  }, [expanded, feedback, limit, rules, learning, reduced]);

  const [pinned, pin] = useState<string>();
  const selected = visible.find(rule=>rule.id === (active ?? pinned))?.id;
  const pending = visible.filter(rule => rule.state === "pending").length;
  function decide(button: HTMLButtonElement, id: string, decision: "kept" | "forgotten") {
    button.closest("[data-rule]")?.querySelector("button")?.focus({preventScroll:true});
    onDecide(id, decision);
  }
  const toggle = (id: string) => pin(prev => prev === id ? undefined : id);
  const tone = (id: string) => tones[rules.findIndex(rule => rule.id === id) % tones.length] ?? tones[0];
  const entry = "motion-safe:starting:opacity-0 motion-safe:starting:blur-[5px] motion-safe:transition-[opacity,filter,box-shadow,background-color] motion-safe:duration-[320ms]";
  const board = "grid grid-cols-2 gap-x-[14.2%] @max-[480px]:gap-x-[10%] [overflow-wrap:anywhere]";
  return <section data-motion={motion} className={cn("forge-surface-card @container w-full max-w-[680px] rounded-[12px] bg-background p-4 text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200",
    motion === "none" && "[&_*]:animate-none! [&_*]:transition-none!", className)}
    aria-label={t("反馈记忆","Feedback memory")} data-learning={!!learning} onKeyDown={event => { if (event.key === "Escape") { pin(undefined); setActive(undefined); } }}>
    <header className={cn(board,"mb-2.5 items-start text-xs font-medium leading-[18px] text-fg-grey-700")}>
      <div className="flex min-w-0 flex-wrap justify-between gap-x-1 gap-y-0.5">
        <span className={labelTracking(feedbackTitle)}>{feedbackTitle}</span>
        {earlier > 0 && !learning && <button type="button" className={cn("cursor-pointer rounded text-fg-grey-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-foreground", labelTracking(collapseLabel))} aria-expanded={expanded}
          onClick={() => { setExpanded(!expanded); pin(undefined); setActive(undefined); }}>
          {collapseLabel}
        </button>}
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-1 gap-y-0.5">
        <span className="flex min-w-0 items-center gap-1.5"><PixelMark large learning={learning}/>
          <span key={String(learning)} className={cn(labelTracking(ruleTitle), "min-w-0 motion-safe:animate-[forge-change-in_300ms_cubic-bezier(.32,.72,.24,1)]", learning && "forge-text-shimmer [animation-duration:1100ms]!")}>
            {ruleTitle}
          </span>
        </span>
        <span role="status" className={cn("rounded-[5px] bg-fg-grey-100 px-1.5 text-xs leading-[18px] font-normal tabular-nums text-fg-black motion-safe:animate-[forge-change-in_300ms_cubic-bezier(.32,.72,.24,1)]",!pending && "sr-only")}>
          {pending > 0 ? t(`${pending} 条待确认`, `${pending} new`) : t("已处理","Reviewed")}
        </span>
      </div>
    </header>
    <div className="overflow-clip [overflow-clip-margin:6px]">
      <div ref={grid} className={cn(board,"relative")} onMouseLeave={() => setActive(undefined)}>
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible">
          {paths.map(path => <g key={path.id} className={cn(tone(path.rule).wire,"motion-safe:transition-opacity duration-[260ms]")} opacity={!selected || selected === path.rule ? 1 : .14}>
            <path d={path.d} stroke="currentColor" strokeOpacity={selected === path.rule ? 1 : .65} fill="none" strokeWidth={selected === path.rule ? 2 : 1.4}
              pathLength="1" strokeDasharray="1" className="motion-safe:animate-[forge-evidence-line_560ms_linear]"/>
            {!reduced && <circle opacity="0" r="2.5" fill="currentColor">
              <animate ref={startSpark} begin="indefinite" attributeName="opacity" values="0;1;1;0" dur="740ms" />
              <animateMotion ref={startSpark} begin="indefinite" path={path.d} dur="740ms" />
            </circle>}
            <circle cx={path.x} cy={path.y} r="3.75" stroke="var(--background)" strokeWidth="1.5" fill="currentColor"/>
            <circle cx={path.u} cy={path.v} r="3.75" stroke="var(--background)" strokeWidth="1.5" fill="currentColor"/>
          </g>)}
        </svg>
        <div className="flex min-w-0 flex-col justify-center gap-2">{shown.map(item => <button key={item.id} type="button"
          data-feedback={item.id} data-reading={!!item.learning} data-target={item.ruleId} aria-pressed={pinned === item.ruleId}
          onMouseEnter={() => setActive(item.ruleId)} onFocus={() => setActive(item.ruleId)} onBlur={() => setActive(undefined)}
          onClick={() => toggle(item.ruleId)}
          className={cn("relative min-h-[60px] min-w-0 cursor-pointer rounded-[10px] bg-fg-grey-100 px-3 py-2.5 text-left ring-inset focus-visible:outline-2 focus-visible:outline-foreground @max-[480px]:px-2", entry,
            selected === item.ruleId && "ring-1 ring-fg-grey-400", selected && selected !== item.ruleId && "opacity-50")}>
          <span className="mb-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs leading-[18px] text-fg-grey-700">
            <PixelMark /><span className={cn("font-medium text-fg-black", labelTracking(item.author))}>{item.author}</span>
            {item.source && <span className="inline-flex min-w-0 items-center gap-1">
              {item.sourceIcon && <span aria-hidden="true" className="size-3 shrink-0">{item.sourceIcon}</span>}
              <span className={cn("min-w-0", labelTracking(item.source))}>{item.source}</span>
            </span>}<span className={cn("ml-auto text-fg-grey-700 tabular-nums", labelTracking(item.time))}>{item.time}</span>
          </span>
          <span className={cn("block text-[13px] leading-5",item.learning && "forge-text-shimmer [animation-duration:1100ms]!")}>“{item.text}”</span>
          {item.learning && <span aria-hidden="true" className="absolute top-1/2 right-0 size-1.5 -translate-y-1/2 rounded-full bg-foreground">
            {[0,900].map(delay => <span key={delay} style={{animationDelay:delay+"ms"}} className="absolute inset-0 rounded-full bg-foreground motion-safe:animate-[ping_1800ms_ease-out_infinite]"/>)}
          </span>}
          <span className="sr-only">{item.learning ? t("正在学习", "Learning") : t("，归纳为规则：", ", became the rule: ") + (rules.find(rule => rule.id === item.ruleId)?.text ?? "")}</span>
        </button>)}</div>
        <div className="flex min-w-0 flex-col justify-center gap-2">{visible.map(rule => {
          const count = feedback.filter(item => !item.learning && item.ruleId === rule.id).length;
          return <div key={rule.id} data-rule={rule.id} onMouseEnter={() => setActive(rule.id)}
            onFocus={() => setActive(rule.id)} onBlur={() => setActive(undefined)}
            className={cn("flex min-h-[60px] min-w-0 flex-col justify-center rounded-[10px] bg-background py-2 pr-3 pl-3.5 shadow-sm ring-1 @max-[480px]:px-2",entry,
              selected === rule.id ? "ring-fg-grey-500" : "ring-fg-grey-200", selected && selected !== rule.id && "opacity-50")}>
            <button type="button" className="flex w-full min-w-0 cursor-pointer items-start justify-between gap-2 rounded text-left text-[13px] font-medium leading-5 focus-visible:outline-2 focus-visible:outline-foreground"
              aria-pressed={pinned === rule.id} onClick={() => toggle(rule.id)}>
              <span className="min-w-0">{rule.text}</span>
              <span aria-hidden="true" className={cn("mt-[3px] flex shrink-0 gap-0.5",tone(rule.id).wire)}>
                {[1,2,3,4,5].map(i => <span key={i} className={cn("h-3.5 w-[3px] rounded-sm bg-current motion-safe:transition-opacity duration-[420ms]",i>count && "opacity-15")}/>)}
              </span>
            </button>
            <div key={rule.state} className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs leading-[18px] text-fg-grey-700 motion-safe:animate-[forge-change-in_300ms_cubic-bezier(.32,.72,.24,1)]">
              {rule.category && <span className={cn("rounded-[5px] px-1.5 font-medium",labelTracking(rule.category),tone(rule.id).topic)}>{rule.category}</span>}
              {rule.state === "pending" ? <>
                <span className={labelTracking(newLabel)}>{newLabel}</span>
                <div className="ml-auto flex flex-wrap gap-1" role="group" aria-label={rule.text}>
                  {(["kept", "forgotten"] as const).map(choice => <button key={choice} type="button"
                    className={cn("min-h-6 cursor-pointer rounded-md px-2 text-xs leading-[18px] font-medium focus-visible:outline-2 focus-visible:outline-foreground pointer-coarse:min-h-9 motion-safe:transition-[background-color,opacity] motion-safe:duration-150", labelTracking(choice === "kept" ? keepLabel : forgetLabel), choice === "kept" ? "bg-foreground text-background hover:opacity-85" : "bg-fg-grey-100 text-fg-black hover:bg-fg-grey-200")}
                    onClick={event => decide(event.currentTarget, rule.id, choice)}>
                    {choice === "kept" ? keepLabel : forgetLabel}
                  </button>)}
                </div>
              </> : <>
                <span key={count} className="motion-safe:animate-[forge-change-in_300ms_cubic-bezier(.32,.72,.24,1)_476ms_backwards]">{t(`${count} 条反馈`, `${count} correction${count === 1 ? "" : "s"}`)}</span>
                <span role="status" className={cn("ml-auto inline-flex items-center gap-1 tabular-nums", locale === "zh" && (rule.state === "forgotten" || !rule.uses) && "tracking-[0.04em]")}>
                  {rule.state === "kept" && rule.uses != null && <svg aria-hidden="true" width="14" height="14" className="shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" opacity=".7">
                    <path d="M2 9V8a4 4 0 0 1 4-4h6l-2-2m2 2-2 2M14 7v1a4 4 0 0 1-4 4H4l2-2m-2 2 2 2" />
                  </svg>}
                  {rule.state === "forgotten" ? t("已忽略","Forgotten") :
                    rule.uses === 0 ? t("尚未使用","Not used yet") : rule.uses != null ? t(`已用 ${rule.uses} 次`,`Used ${rule.uses}×`) : t("已记住","Kept")}
                </span>
              </>}
            </div>
          </div>;
        })}</div>
      </div>
    </div>
  </section>;
}

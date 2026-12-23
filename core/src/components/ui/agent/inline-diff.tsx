"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { RestartCircleLinear, AltArrowLeftLinear, AltArrowRightLinear } from "../../../icons";

import { useReducedMotion } from "../../../internal/motion";
import { cn } from "../../../lib/utils";

import { labelTracking, pick, type AgentLocale } from "./agent-utils";

export type InlineDiffSegment =
  | { type: "same"; text: string }
  | { type: "change"; id: string; before: string; after: string; /** Why the agent changed it; shown on hover. */ reason?: string };

export type InlineDiffDecision = "pending" | "accepted" | "rejected";

export type InlineDiffProps = {
  segments: InlineDiffSegment[];
  title?: ReactNode;
  /** Called with the text that results from the current decisions. */
  onApply?: (text: string, decisions: Record<string, InlineDiffDecision>) => void;
  onDecisionsChange?: (decisions: Record<string, InlineDiffDecision>) => void;
  applyLabel?: string;
  /** Show one suggestion's actions on mount without moving keyboard focus. */
  defaultOpenId?: string;
  /** Optional demonstration sequence. Stops on interaction and never calls change or apply callbacks. */
  previewDecisions?: readonly ("accepted" | "rejected")[];
  locale?: AgentLocale;
  size?: "md" | "sm";
  className?: string;
};

/** The text the decisions produce: accepted changes take the new wording, the rest keep the old. */
export function resolveInlineDiff(segments: InlineDiffSegment[], decisions: Record<string, InlineDiffDecision>) {
  return segments.map(segment => (segment.type === "same" ? segment.text : decisions[segment.id] === "accepted" ? segment.after : segment.before)).join("");
}

/**
 * AI edits to prose shown in place: struck old words and new ones, each accepted or rejected on its
 * own (click, or Y / N and A / R when focused), or all at once, then applied as the final text.
 */
export function InlineDiff({ segments, title, onApply, onDecisionsChange, applyLabel, defaultOpenId, previewDecisions, locale = "zh", size = "md", className }: InlineDiffProps) {
  const changes = segments.filter((segment): segment is Extract<InlineDiffSegment, { type: "change" }> => segment.type === "change");
  const [decisions, setDecisions] = useState<Record<string, InlineDiffDecision>>({});
  const [history, setHistory] = useState<Record<string, InlineDiffDecision>[]>([]);
  const [announcement, announce] = useState("");
  const targets = useRef(new Map<string, HTMLSpanElement>());
  const cursor = useRef(changes.findIndex(change => change.id === defaultOpenId));
  const [open, show] = useState<string | undefined>(defaultOpenId);
  const focusAction = useRef<string | null>(null);
  const nextButton = useRef<HTMLButtonElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);
  const restoreFooter = useRef<"next" | "undo" | null>(null);
  useLayoutEffect(() => {
    if (!restoreFooter.current) return;
    const button = restoreFooter.current === "undo" ? undoButton : nextButton;
    restoreFooter.current = null;
    button.current?.focus({ preventScroll: true });
  }, [history]);
  const paragraph = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const [interacted, stop] = useState(false);
  const replaying = !!previewDecisions?.length && !interacted && !reduced;
  useEffect(() => {
    if (!replaying || !changes.length) return;
    const index = history.length;
    const change = changes[index];
    const decision = previewDecisions[index];
    const timer = setTimeout(() => {
      if (!change || !decision) {
        setDecisions({});
        setHistory([]);
        cursor.current = 0;
        show(changes[0].id);
        return;
      }
      setHistory(previous => [...previous, decisions]);
      setDecisions({ ...decisions, [change.id]: decision });
      cursor.current = index + 1;
      show(changes[index + 1]?.id);
    }, change && decision ? 2000 : 3000);
    return () => clearTimeout(timer);
  }, [replaying, changes, history.length, decisions, previewDecisions]);
  useLayoutEffect(() => {
    const root = paragraph.current;
    const target = open === undefined ? null : targets.current.get(open);
    const popup = target?.nextElementSibling as HTMLElement | null;
    if (!root || !target || !popup) return;
    const place = () => {
      const bounds = root.getBoundingClientRect();
      // Client rectangles include ancestor scaling. The positioned child uses local CSS pixels.
      const scale = root.offsetWidth && bounds.width ? bounds.width / root.offsetWidth : 1;
      const fragments = Array.from(target.getClientRects()).filter(item => item.width > 0 && item.height > 0);
      const last = fragments.at(-1) ?? target.getBoundingClientRect();
      const first = fragments[0] ?? last;
      const space = (popup.offsetHeight + 6) * scale;
      const below = window.innerHeight - last.bottom;
      const above = below < space && first.top > below;
      const rect = above ? first : last;
      const center = (rect.left + rect.width / 2 - bounds.left) / scale;
      const left = Math.max(0, Math.min(center - popup.offsetWidth / 2, root.offsetWidth - popup.offsetWidth));
      const top = above ? (rect.top - bounds.top) / scale - popup.offsetHeight - 6 : (rect.bottom - bounds.top) / scale + 6;
      popup.style.left = left + "px";
      popup.style.top = top + "px";
      popup.dataset.side = above ? "top" : "bottom";
    };
    place();
    if (focusAction.current === open) {
      focusAction.current = null;
      popup.querySelector("button")?.focus({ preventScroll: true });
    }
    // A preceding edit may shrink while the paragraph retains the same line count.
    const frame = !reduced ? setTimeout(place, 470) : undefined;
    const dismiss = (event: Event) => {
      if (!target.parentElement?.contains(event.target as Node)) show(undefined);
    };
    document.addEventListener("pointerdown", dismiss);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    observer?.observe(root);
    observer?.observe(popup);
    return () => {
      clearTimeout(frame);
      observer?.disconnect();
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [open, decisions, segments, locale, reduced]);
  const jump = (step: number) => {
    if (!changes.length) return;
    const start = cursor.current < 0 && step < 0 ? 0 : cursor.current;
    let position = start;
    for (let i = 0; i < changes.length; i++) {
      position = (position + step + changes.length) % changes.length;
      if ((decisions[changes[position].id] ?? "pending") === "pending") break;
    }
    // A background tab can move activeElement without dispatching a focus event.
    cursor.current = position;
    targets.current.get(changes[position].id)?.focus();
    show(changes[position].id);
  };
  const decide = (next: Record<string, InlineDiffDecision>, message: string) => {
    setHistory(items => [...items, decisions]);
    setDecisions(next);
    onDecisionsChange?.(next);
    announce(message);
  };
  const undo = () => {
    const previous = history.at(-1);
    if (!previous) return;
    if (history.length === 1) restoreFooter.current = "next";
    setHistory(items => items.slice(0, -1));
    setDecisions(previous);
    onDecisionsChange?.(previous);
    announce(pick(locale, "已撤销上一步", "Last action undone"));
  };
  const set = (id: string, decision: InlineDiffDecision) => {
    const position = changes.findIndex(item => item.id === id) + 1;
    const next = decisions[id] === decision ? "pending" : decision;
    const label = next === "accepted" ? pick(locale, "已接受", "accepted") : next === "rejected" ? pick(locale, "已拒绝", "rejected") : pick(locale, "已撤回", "undone");
    decide({ ...decisions, [id]: next }, pick(locale, `第 ${position} 处${label}`, `Change ${position} ${label}`));
    cursor.current = position - 1;
    targets.current.get(id)?.focus();
    show(undefined);
  };
  const all = (decision: InlineDiffDecision) => {
    restoreFooter.current = "undo";
    show(undefined);
    const next = { ...decisions };
    for (const change of changes) {
      if ((next[change.id] ?? "pending") === "pending") next[change.id] = decision;
    }
    decide(next,
      decision === "accepted" ? pick(locale, "已全部接受", "All accepted") : pick(locale, "已全部拒绝", "All rejected"));
  };
  const handled = changes.filter(change => (decisions[change.id] ?? "pending") !== "pending").length;
  const accepted = changes.filter(change => decisions[change.id] === "accepted").length;

  const enterActions = (id: string) => {
    if (open === id) {
      targets.current.get(id)?.nextElementSibling?.querySelector("button")?.focus({ preventScroll: true });
    } else {
      focusAction.current = id;
      show(id);
    }
  };
  const onKeyDown = (event: KeyboardEvent, id: string) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.nativeEvent.isComposing || event.repeat) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      enterActions(id);
      return;
    }
    const key = event.key.toLowerCase();
    if (key === "a" || key === "y") { event.preventDefault(); set(id, "accepted"); }
    else if (key === "r" || key === "n") { event.preventDefault(); set(id, "rejected"); }
  };

  const action = cn("inline-flex h-7 min-w-7 items-center justify-center gap-1.5 rounded-md text-[13px] font-medium hover:bg-fg-grey-100 disabled:opacity-50 focus-visible:outline-accent motion-safe:transition-colors duration-[160ms]", locale === "zh" && "tracking-[0.04em]");
  const secondary = cn(action,"px-2.5 shadow-sm ring-1 ring-fg-grey-200");
  const primary = cn(action,"bg-foreground px-2.5 text-background hover:bg-foreground hover:opacity-85");
  const remaining = changes.length - handled;
  const compact = size === "sm";
  return (
    <section data-inline-diff="" onPointerDownCapture={() => stop(true)} onFocusCapture={() => stop(true)} onClickCapture={() => stop(true)}
      className={cn("forge-surface-card w-full min-w-0 rounded-[10px] bg-background text-[13px] leading-5 text-fg-black shadow-sm ring-1 ring-fg-grey-200", className)}>
      <header className={cn("flex items-center gap-1.5 px-4 text-xs leading-[18px] wrap-anywhere text-fg-grey-700",labelTracking(title ?? pick(locale, "修改建议", "Suggested edits")),compact?"pt-2":"pt-4")}>
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" className="shrink-0 text-fg-black"><path d="M8 1q.5 4.5 5 5-4.5.5-5 5-.5-4.5-5-5 4.5-.5 5-5Zm4.5 9q.3 2.2 2.5 2.5-2.2.3-2.5 2.5-.3-2.2-2.5-2.5 2.2-.3 2.5-2.5Z"/></svg>
        {title ?? pick(locale, "修改建议", "Suggested edits")}
      </header>
      <span className="sr-only">{pick(locale, `${handled}/${changes.length} 已处理`, `${handled}/${changes.length} reviewed`)}</span>
      <span role="status" aria-atomic="true" className="sr-only">{announcement} {handled}/{changes.length}</span>
      <p ref={paragraph} className={cn("relative mx-4 text-[13px] leading-[22px] whitespace-pre-wrap [overflow-wrap:anywhere]",compact?"my-2":"mt-1.5 mb-[18px]",remaining === 0 && !compact && "leading-[27px]")}>
        {segments.map((segment, index) => {
          if (segment.type === "same") return <span key={`same-${index}`}>{segment.text}</span>;
          const decision = decisions[segment.id] ?? "pending";
          const selected = open === segment.id;
          const highlight = "box-decoration-clone rounded motion-safe:transition-[color,background-color,opacity,font-size,padding,margin-left,text-decoration-color] motion-safe:duration-[360ms,360ms,300ms,460ms,460ms,460ms,300ms] ease-[ease,ease,ease,cubic-bezier(.22,1,.36,1),cubic-bezier(.22,1,.36,1),cubic-bezier(.22,1,.36,1),ease]";
          const hidden = "text-[0px] opacity-0 select-none";
          const invisible = decision === "accepted" && !segment.after || decision === "rejected" && !segment.before;
          return (
            <span key={`change-${segment.id}`} className="inline"
              onMouseEnter={() => {
                const focused = document.activeElement;
                if (focused?.closest('[role="group"]') && paragraph.current?.contains(focused)) return;
                stop(true);
                show(segment.id);
              }}
              onMouseLeave={event => { if (selected && !event.currentTarget.contains(document.activeElement)) show(undefined); }}
              onFocus={() => show(segment.id)}
              onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) show(undefined); }}
              onKeyDown={event => {
                if (event.key === "Escape" && open === segment.id) {
                  event.preventDefault();
                  targets.current.get(segment.id)?.focus();
                  show(undefined);
                }
              }}>
              <span
                ref={node => { if (node) targets.current.set(segment.id, node); else targets.current.delete(segment.id); }}
                onFocus={() => { cursor.current = changes.indexOf(segment); }}
                data-change={segment.id}
                aria-expanded={open === segment.id}
                aria-keyshortcuts="A R Y N"
                role="button"
                tabIndex={0}
                aria-label={pick(locale, `修改：${segment.before || "（新增）"} 改为 ${segment.after || "（删除）"}，${decision === "accepted" ? "已接受" : decision === "rejected" ? "已拒绝" : "待处理"}`, `Change ${segment.before} to ${segment.after}, ${decision}`)}
                onClick={() => enterActions(segment.id)}
                onKeyDown={event => onKeyDown(event, segment.id)}
                title={segment.reason}
                className={cn("cursor-pointer rounded outline-none focus-visible:ring-1 focus-visible:ring-fg-black",invisible && "after:inline-block after:w-px after:align-middle focus-visible:after:h-4")}
              >
                {invisible && <span aria-hidden className="sr-only">↶</span>}
                {segment.before && <span aria-hidden={decision === "accepted"} className={cn(highlight, decision === "accepted" && hidden,
                  decision === "pending" && "px-0.5 py-px text-fg-grey-700 line-through decoration-fg-red",
                  decision === "pending" && (selected ? "bg-fg-red/20" : "bg-fg-red/10"))}>{segment.before}</span>}
                {segment.after && <span aria-hidden={decision === "rejected"} className={cn(highlight, decision === "rejected" && hidden, decision === "pending" && "px-0.5 py-px",
                  decision === "pending" && segment.before && "ml-[3px]",
                  decision === "pending" && (selected ? "bg-fg-green-500/20" : "bg-fg-green-500/10"))}>{segment.after}</span>}
              </span>
              <span role="group" aria-label={pick(locale,"审核修改","Review suggestion")} aria-hidden={!selected} inert={!selected}
                onKeyDown={event => { if (["y","n","a","r"].includes(event.key.toLowerCase())) onKeyDown(event,segment.id); }}
                className={cn("absolute top-0 left-0 z-20 inline-flex w-max max-w-full flex-wrap items-center gap-1 rounded-[10px] bg-background p-1 shadow-md ring-1 ring-fg-grey-200 before:absolute before:inset-x-0 before:h-2 data-[side=bottom]:before:bottom-full data-[side=top]:before:top-full motion-safe:transition-[opacity,scale,left,top] motion-safe:duration-[160ms,280ms,90ms,90ms]",
                  !selected && "pointer-events-none scale-95 opacity-0")}>
                {decision === "pending" ? (
                  <>
                    <button type="button" tabIndex={selected ? 0 : -1} aria-label={pick(locale, "接受", "Accept")} onClick={() => set(segment.id, "accepted")} className={cn(primary,"min-w-[99px] px-1.5 pl-2")}>
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="m3 7 3 3 6-6" stroke="currentColor" strokeWidth="1.25" fill="none"/></svg>{pick(locale, "接受", "Accept")}<kbd className="grid size-4 place-items-center rounded tracking-normal bg-background/15 font-sans text-[11px] leading-4">Y</kbd>
                    </button>
                    <button type="button" tabIndex={selected ? 0 : -1} aria-label={pick(locale, "拒绝", "Reject")} onClick={() => set(segment.id, "rejected")} className={cn(secondary,"min-w-[95px] px-1.5 pl-2")}>
                      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" className="text-fg-grey-700"><path d="m3 3 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.25"/></svg>{pick(locale, "拒绝", "Reject")}<kbd className="grid size-4 place-items-center rounded tracking-normal bg-fg-grey-100 font-sans text-[11px] leading-4 text-fg-grey-700">N</kbd>
                    </button>
                  </>
                ) : (
                  <button type="button" tabIndex={open === segment.id ? 0 : -1} aria-label={pick(locale, "撤回决定", "Undo")} onClick={() => set(segment.id, decision)} className={cn(action,"px-2")}><RestartCircleLinear size={14} />{pick(locale, "撤回", "Undo")}</button>
                )}
              </span>
            </span>
          );
        })}
      </p>
      <footer className="flex min-h-11 flex-wrap items-center gap-2 py-2 pr-2 pl-4 shadow-[inset_0_1px_var(--fg-grey-200)]">
        {remaining ? <>
          <span className={cn("mr-auto flex items-center gap-2 text-fg-grey-700", labelTracking(pick(locale, "处建议", "suggestions")))}>
            <span key={remaining} className="grid h-5 min-w-5 place-items-center rounded-[5px] bg-fg-grey-100 px-1.5 text-xs font-medium tracking-normal tabular-nums text-fg-black motion-safe:animate-[forge-delegate-in_300ms_ease-out]">{remaining}</span>
            {pick(locale, "处建议",remaining === 1 ? "suggestion" : "suggestions")}
          </span>
          <span className="inline-flex gap-0.5 text-fg-grey-700">
            <button type="button" aria-label={pick(locale, "上一处", "Previous change")} onClick={() => jump(-1)} className={action}><AltArrowLeftLinear size={16}/></button>
            <button ref={nextButton} type="button" aria-label={pick(locale, "下一处", "Next change")} onClick={() => jump(1)} className={action}><AltArrowRightLinear size={16}/></button>
          </span>
          <button type="button" className={secondary} onClick={() => all("rejected")}>{pick(locale, "全部拒绝", "Reject all")}</button>
          <button type="button" className={primary} onClick={() => all("accepted")}>{pick(locale, "全部接受", "Accept all")}</button>
        </> : <span className="mr-auto flex items-center gap-1.5 motion-safe:animate-[forge-fade-up_320ms_ease-out]">
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className="text-fg-green-700"><path d="m3 8 3 3 7-7" pathLength="1" strokeDasharray="1" className="motion-safe:animate-[forge-check-draw_420ms_cubic-bezier(.22,1,.36,1)]" stroke="currentColor" strokeWidth="1.5" fill="none"/></svg>
          {pick(locale,"已审完全部修改","All changes reviewed")}
        </span>}
        {!!history.length && <div className={cn("flex flex-wrap items-center justify-end gap-2",remaining > 0 && "w-full",replaying && remaining > 0 && "hidden")}>
          <button ref={undoButton} type="button" className={secondary} onClick={undo}><RestartCircleLinear size={14}/>{pick(locale, "撤销上一步", "Undo last")}</button>
          {onApply && !replaying && <button type="button" className={cn(primary, "tracking-normal", labelTracking(applyLabel))} disabled={!handled} onClick={() => onApply(resolveInlineDiff(segments, decisions), decisions)}>{applyLabel ?? pick(locale, `应用 ${accepted} 处修改`, `Apply ${accepted}`)}</button>}
        </div>}
      </footer>
    </section>
  );
}
